// All three object URLs and the neural network originate in the gift itself.
import { sdk, loader, binary, model } from './离线资源.js';

async function unpack(encoded) {
  const bytes = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).blob();
}
const workerProgram = `
let engine;
self.onmessage = async ({data}) => {
  try {
    if(data.type === 'start'){
      self.Module={wasmBinary:new Uint8Array(await data.binary.arrayBuffer())};
      engine=await self.handSDK.HandLandmarker.createFromOptions({wasmBinaryPath:'offline.wasm'}, {
        canvas:new OffscreenCanvas(1,1),runningMode:'VIDEO',numHands:1,
        minHandDetectionConfidence:.55,minTrackingConfidence:.55,minHandPresenceConfidence:.58,
        baseOptions:{delegate:'CPU',modelAssetBuffer:data.model}
      });
      self.postMessage({type:'ready'});
    } else {
      try {
        const r=engine.detectForVideo(data.image,data.time);
        self.postMessage({type:'result',landmarks:r.landmarks[0],world:r.worldLandmarks[0]});
      } finally {data.image.close()}
    }
  } catch(e) { self.postMessage({type:'error',message:String(e?.message || e)}) }
};`;
function loadScript(url) {
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');tag.onload=()=>{tag.remove();resolve()};
    tag.onerror=()=>{tag.remove();reject(Error('无法加载本地识别程序'))};
    tag.src=url;document.head.append(tag);
  });
}

export async function createDetector(signal) {
  if(!globalThis.DecompressionStream) throw Error('当前浏览器缺少离线模型解压功能');
  const blobs=await Promise.all([sdk,loader,binary,model].map(unpack));
  signal.throwIfAborted();
  const urls=[];
  function localURL(parts,type){
    const url=URL.createObjectURL(new Blob(parts,{type}));urls.push(url);return url;
  }
  const sdkURL=localURL([blobs[0]],'text/javascript');
  const files={wasmLoaderPath:localURL([blobs[1]],'text/javascript'), wasmBinaryPath:localURL([blobs[2]],'application/wasm')};
  let worker,mainEngine,pending;
  function dispose() {
    worker?.terminate();mainEngine?.close();mainEngine=null;
    pending?.reject(Error('识别已关闭'));pending=null;
    for(const url of urls.splice(0))URL.revokeObjectURL(url);
  }
  signal.addEventListener('abort',dispose,{once:true});
  try {
    const bytes=new Uint8Array(await blobs[3].arrayBuffer());signal.throwIfAborted();
    if(typeof OffscreenCanvas!=='undefined'&&typeof createImageBitmap==='function'){
      try{
        worker=new Worker(localURL([blobs[0],'\n',blobs[1],'\n',workerProgram],'text/javascript'));
        const send=(data,transfer=[])=>new Promise((resolve,reject)=>{
          pending={resolve,reject};worker.postMessage(data,transfer);
        });
        worker.onerror=e=>{pending?.reject(Error(e.message));pending=null};
        worker.onmessage=({data})=>{
          if(data.type==='error')pending?.reject(Error(data.message));
          else pending?.resolve(data);
          pending=null;
        };
        await send({type:'start',binary:blobs[2],model:bytes});
        return {async detect(video,time){
          const image=await createImageBitmap(video);
          if(signal.aborted){image.close();signal.throwIfAborted()}
          return send({type:'image',image,time},[image]);
        }};
      }catch(e){console.debug('Hand tracker main-thread fallback:',e.message);worker?.terminate();worker=null;signal.throwIfAborted()}
    }
    // Browsers lacking worker-side WebGL can still run the same CPU model.
    await loadScript(sdkURL);signal.throwIfAborted();
    const handSDK=globalThis.handSDK;delete globalThis.handSDK;
    mainEngine=await handSDK.HandLandmarker.createFromOptions(files,{
      runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.55,minTrackingConfidence:.55,
      minHandPresenceConfidence:.58,baseOptions:{delegate:'CPU',modelAssetBuffer:bytes}
    });
    if(signal.aborted){mainEngine.close();mainEngine=null;signal.throwIfAborted()}
    return {detect(video,time){
      const r=mainEngine.detectForVideo(video,time);
      return {landmarks:r.landmarks[0],world:r.worldLandmarks[0]};
    }};
  }catch(e){dispose();throw e}
}
