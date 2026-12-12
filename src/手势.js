import {createDetector} from './手部识别/推理.js';
import {readPose,makeRecognizer} from './手部识别/手形.js';

const links=[[0,1,2,3,4],[0,5,6,7,8],[5,9,13,17,0],[9,10,11,12],[13,14,15,16],[17,18,19,20]];
const labels={pinch:'捏合',palm:'张掌收起',next:'V · 下一张',previous:'三指 · 上一张'};

export function setupHands({onPoint,onPinch,onOpenPalm,onNext,onPrev,onStatus}){
  const button=document.querySelector('#hands'),video=document.querySelector('#handview');
  const panel=document.createElement('div'),skeleton=document.createElement('canvas');
  const state=document.createElement('div'),hint=document.createElement('div'),cursor=document.createElement('div');
  const style=document.createElement('style');
  style.textContent=`
  .hands-panel{position:fixed;z-index:8;right:max(12px,3vw);top:max(68px,12vh);width:154px;padding:5px;border:1px solid #b9d5eb50;border-radius:10px;background:#0a1124ee;color:#edf5ff;box-shadow:0 8px 25px #0006;pointer-events:none;font:11px/1.52 var(--serif)}
  .hands-panel #handview{display:block;position:static;width:100%;height:auto;aspect-ratio:4/3;object-fit:fill;margin:0;transform:scaleX(-1);border:0;border-radius:6px;opacity:.72}
  .hands-panel canvas{position:absolute;top:5px;left:5px;width:calc(100% - 10px);height:auto;aspect-ratio:4/3;border-radius:6px;transform:scaleX(-1)}
  .hands-status{display:block;padding:4px 4px 1px;letter-spacing:.05em;color:#ffe1a9}
  .hands-keys{padding:1px 4px 3px;color:#c8d7e9;font-size:10px;white-space:pre-line}
  .hands-pointer{--sweep:0deg;z-index:100;position:fixed;left:0;top:0;width:27px;height:27px;transform:translate(-50%,-50%);border:1px solid #ffe3a6b3;border-radius:50%;background:conic-gradient(#ffe7ac var(--sweep),transparent 0);box-shadow:0 0 14px #fbe6bc7a;pointer-events:none}
  .hands-pointer:after{position:absolute;content:"";inset:10px;border-radius:50%;background:#fff5cf;box-shadow:0 0 4px #fff}
  .hands-panel[hidden],.hands-pointer[hidden]{display:none!important}
  @media(max-width:700px){.hands-panel{width:108px;right:8px;top:62px;font-size:10px}.hands-keys{font-size:9px}}
  `;
  document.head.append(style);
  panel.className='hands-panel';state.className='hands-status';hint.className='hands-keys';cursor.className='hands-pointer';
  hint.textContent='食指瞄准 · 捏合打开\n张掌收起 · V 下一张 · 三指上一张';
  panel.hidden=cursor.hidden=true;skeleton.width=256;skeleton.height=192;
  panel.append(video,skeleton,state,hint);document.body.append(panel,cursor);
  const ink=skeleton.getContext('2d'),recognizer=makeRecognizer();
  let active=null,raf=0,hasPoint=false;
  const resetLabel=button.textContent;
  function clearPoint(){
    cursor.hidden=true;if(hasPoint){hasPoint=false;onPoint?.(null,null)}
  }
  function stop(){
    const current=active;active=null;cancelAnimationFrame(raf);
    if(current){
      current.controller.abort();
      for(const track of current.stream?.getTracks()||[])track.stop();
    }
    video.pause();video.srcObject=null;video.hidden=true;panel.hidden=true;
    recognizer.reset();clearPoint();button.textContent=resetLabel;button.setAttribute('aria-pressed','false');
  }
  function skeletonFor(hand){
    const w=skeleton.width,h=skeleton.height;ink.clearRect(0,0,w,h);
    if(!hand)return;
    ink.lineWidth=2;ink.strokeStyle='#a9dfe6';ink.beginPath();
    for(const chain of links)chain.forEach((i,j)=>{ink[j?'lineTo':'moveTo'](hand[i].x*w,hand[i].y*h)});
    ink.stroke();
    hand.forEach((p,i)=>{ink.fillStyle=i===4||i===8?'#ffe3a3':'#dafcff';ink.beginPath();ink.arc(p.x*w,p.y*h,i===4||i===8?3.5:1.8,0,Math.PI*2);ink.fill()});
  }
  async function start(){
    const current={controller:new AbortController(),stream:null};
    active=current;button.textContent='取消手势';button.setAttribute('aria-pressed','true');
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error('请在支持摄像头的浏览器中打开礼物');
      onStatus?.('请允许摄像头，然后把一只手放进画面');
      const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}});
      if(active!==current){stream.getTracks().forEach(t=>t.stop());return}
      current.stream=stream;stream.getVideoTracks()[0].addEventListener('ended',()=>{if(current===active){stop();onStatus?.('摄像头连接已结束')}},{once:true});
      video.muted=true;video.playsInline=true;video.srcObject=stream;await video.play();
      if(active!==current)return;
      video.hidden=false;panel.hidden=false;state.textContent='正在载入离线手部模型…';
      const detector=await createDetector(current.controller.signal);
      if(active!==current)return;
      button.textContent='关闭手势';state.textContent='请将一只手放入画面';
      onStatus?.('食指瞄准，捏合选中。保持手形片刻即可操作。');
      let prevTime=-1,lastCheck=-1000;
      async function sample(now){
        if(active!==current)return;
        if(!document.hidden&&!document.querySelector('dialog[open]')&&video.readyState>=2&&video.currentTime!==prevTime&&now-lastCheck>=48){
          lastCheck=now;prevTime=video.currentTime;
          try{
            const observation=await detector.detect(video,now);if(active!==current)return;
            const hand=observation.landmarks;
            const reading=recognizer.update(hand?readPose(hand,observation.world,video.videoWidth,video.videoHeight):null,now);
            skeletonFor(hand);
            if(reading){
              const {x,y,pose,action,progress}=reading;
              onPoint?.(x,y);hasPoint=true;cursor.hidden=false;
              cursor.style.left=(x*100)+'vw';cursor.style.top=(y*100)+'vh';cursor.style.setProperty('--sweep',(pose?progress*360:0)+'deg');
              state.textContent=labels[pose]||'正在瞄准';
              if(action==='pinch')onPinch?.(x,y);
              else if(action==='palm')onOpenPalm?.();
              else if(action==='next')onNext?.();
              else if(action==='previous')onPrev?.();
            }else{clearPoint();state.textContent='等待手掌入镜'}
          }catch(e){if(active===current){stop();onStatus?.('手部追踪中断，请重新开启。')}return}
        }else if(document.querySelector('dialog[open]')){recognizer.reset();clearPoint()}
        if(active===current)raf=requestAnimationFrame(sample);
      }
      raf=requestAnimationFrame(sample);
    }catch(e){
      if(active!==current)return;stop();
      const reason=e.name==='NotAllowedError'?'请允许浏览器使用摄像头':e.name==='NotFoundError'?'没有找到可用摄像头':String(e.message||e);
      onStatus?.('手势未开启 · '+reason);
    }
  }
  button.onclick=()=>active?stop():start();
  addEventListener('pagehide',stop);
  return {stop};
}
