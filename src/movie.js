import {greeting} from './greeting.js';
import {PEAK,OPEN,PHOTOS,CARD} from './timing.js';
import {letterFont,letteringReady} from './letters.js';
// All compositing is local. The same 3D scene is advanced in fixed steps,
// independent of monitor refresh rate or encoder throughput.
import {Output,BufferTarget,Mp4OutputFormat,WebMOutputFormat,CanvasSource,AudioBufferSource,canEncodeVideo,canEncodeAudio} from 'mediabunny';
import {soundtrack} from './music.js';
import {nameInSnow} from './finale.js';
const $=s=>document.querySelector(s);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const paper={gold:'#fff4dc',rose:'#fff0f2',ice:'#ebf6ff',classic:'#fff2d7'};
function wrap(g,text,width){
 const lines=[];
 for(const para of text.split('\n')){
  let line='';
  for(const ch of para){
   if(line&&g.measureText(line+ch).width>width){lines.push(line);line=''}
   line+=ch
  }
  lines.push(line)
 }
 return lines
}
function title(g,t,data,ink,wide,mark){
 const age=t-PEAK;
 g.save();g.globalAlpha=1-ease((t-OPEN+.3)/.42);
 g.shadowColor='#030815';g.shadowBlur=9;
 if(wide)g.drawImage(mark.draw(age),34,149,388,226.33);
 else g.drawImage(mark.draw(age),0,708,540,164);
 g.globalAlpha*=ease(age/.62);g.fillStyle=ink;
 if(wide){
  g.textAlign='left';
  g.font=letterFont(19);g.fillText('致  '+data.to,79,149,300);
  g.fillRect(79,393,32,.75);g.font=letterFont(17);g.fillText('December 25',123,398);
 }else{
  g.textAlign='center';g.font=letterFont(28);g.fillText('致  '+data.to,270,110,452);
 }
 g.restore()
}
function photo(g,image,x,y,w,h,elapsed){
 const zoom=1+.042*ease(elapsed/CARD);
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 g.drawImage(image,x+w*(1-zoom)/2,y+h*(1-zoom)/2,w*zoom,h*zoom);g.restore()
}
function postcard(g,data,image,i,k,elapsed){
 const fit=Math.min(400/image.width,332/image.height),iw=image.width*fit,ih=image.height*fit;
 const w=Math.max(246,iw)+408,left=22-w/2,x=w/2-350,right=w/2-30;
 g.save();g.translate(480,270+32*(1-k));g.scale(.94+.06*k,.94+.06*k);
 g.rotate((1-k)*-.04);g.globalAlpha=k;g.translate(0,-188);
 g.shadowColor='#0009';g.shadowBlur=40;g.fillStyle=paper[data.color];g.fillRect(-w/2,0,w,376);g.shadowBlur=0;
 photo(g,image,left+(Math.max(246,iw)-iw)/2,(376-ih)/2,iw,ih,elapsed);
 g.strokeStyle='#94704b55';g.beginPath();g.moveTo(x,88);g.lineTo(right,88);g.stroke();
 g.fillStyle='#392d27';g.font=letterFont(23);g.textAlign='left';g.fillText('致  '+data.to,x,63,239);
 g.textAlign='right';g.font=letterFont(17);g.fillText('0'+(i+1)+'   /   0'+data.lines.length,right,62);
 g.font=letterFont(19);g.fillText('—  '+data.from,right,331,320);
 let text=data.lines[i].trim().replace(/\n{3,}/g,'\n\n'),font=22,lines;
 if(text.split('\n').length>7)text=text.replace(/\n/g,' ');
 do{
  g.font=letterFont(font);lines=wrap(g,text,320);
  if(lines.length*font*1.55<=196)break;
  if(font===16){lines=wrap(g,text.replace(/\n/g,' '),320);break}
  font--;
 }while(true);
 g.textAlign='left';
 lines.forEach((line,j)=>g.fillText(line,x,202+(j-(lines.length-1)/2)*font*1.55,320));
 g.restore()
}
function letter(g,data,image,i,k,elapsed){
 const ink='#392d27',color=paper[data.color],w=434;
 g.save();g.translate(270,469+46*(1-k));g.scale(.91+.09*k,.91+.09*k);
 g.rotate((1-k)*-.07);g.globalAlpha=k;
 let font=24,lines=[];
 let content=data.lines[i].trim().replace(/\n{3,}/g,'\n\n');
 if(content.split('\n').length>8)content=content.replace(/\n/g,' ');
 do{
  g.font=letterFont(font);lines=wrap(g,content,w-64);
  if(lines.length*font<155||font<=17)break;
  font--;
 }while(true);
 const textH=content?lines.length*font*1.55:0;
 const scale=Math.min((w-36)/image.width,Math.max(160,Math.min(470,594-textH))/image.height);
 const iw=image.width*scale,ih=image.height*scale,h=ih+textH+158;
 g.translate(0,-h/2);g.shadowColor='#0009';g.shadowBlur=40;
 g.fillStyle=color;g.fillRect(-w/2,0,w,h);g.shadowBlur=0;
 photo(g,image,-iw/2,18,iw,ih,elapsed);
 g.fillStyle=ink;g.textAlign='left';g.font=letterFont(25);
 g.fillText('致  '+data.to,-w/2+28,ih+65,274);
 g.textAlign='right';g.font=letterFont(20);g.fillText('0'+(i+1)+'   /   0'+data.lines.length,w/2-28,ih+63);
 g.textAlign='left';g.font=letterFont(font);
 if(content)lines.forEach((line,j)=>g.fillText(line,-w/2+28,ih+106+j*font*1.55,w-56));
 g.textAlign='right';g.font=letterFont(21);g.fillText('—  '+data.from,w/2-26,h-31,w-52);
 g.restore()
}
export async function makeFilm({data,images,render,open,finish,source,ink}){
 const frames=await Promise.all(images);
 await letteringReady;
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{alpha:false});
 const W=innerWidth,H=innerHeight,wide=W>H,ratio=data.width/W;
 canvas.width=data.width;canvas.height=data.height;g.scale(ratio,ratio);
 const mark=greeting(wide,ink);
 const frozen=document.createElement('canvas');frozen.width=W;frozen.height=H;
 const blur=frozen.getContext('2d');
 const fireworksAt=PHOTOS+frames.length*CARD;
 let opened=false,held=false,closed=false,snow;
 const name=document.createElement('canvas');
 function draw(t){
  if(t>=OPEN&&!opened){open(t);opened=true}
  const elapsed=t-fireworksAt;
  if(elapsed>=0&&!closed){
   finish(t);closed=true;snow=nameInSnow(name,data.to,ink,false,ratio)
  }
  if(!held||closed){
   render(t);
   g.drawImage(source(),0,0,W,H);
   if(held&&closed&&elapsed<.45){g.save();g.globalAlpha=1-ease(elapsed/.45);g.drawImage(frozen,0,0);g.restore()}
  }
  if(t>=PEAK&&t<OPEN+.2)title(g,t,data,ink,wide,mark);
  if(t>=PHOTOS&&elapsed<0){
   if(!held){
    blur.filter='blur(8px)';blur.drawImage(canvas,-24,-24,W+48,H+48);
    blur.fillStyle='#02081596';blur.fillRect(0,0,W,H);held=true;
   }
   g.save();g.globalAlpha=ease((t-PHOTOS)/.27);g.drawImage(frozen,0,0);g.restore();
   const i=Math.min(frames.length-1,Math.floor((t-PHOTOS)/CARD)),age=t-PHOTOS-CARD*i;
   (wide?postcard:letter)(g,data,frames[i],i,ease(age/.35)*ease((CARD-age)/.28),age)
  }
  if(elapsed>=0){
   snow(elapsed);g.drawImage(name,0,0,W,H);
   g.save();g.globalAlpha=ease((elapsed-1.35)/.9);g.fillStyle=ink;g.textAlign='center';
   const max=wide?650:454,baseline=wide?289:485,leading=wide?34:44;
   g.font=letterFont(wide?23:28);
   const text=data.note.trim().replace(/\n{2,}/g,'\n');
   let lines=wrap(g,text,max);
   if(lines.length>(wide?4:7)){g.font=letterFont(22);lines=wrap(g,text.replace(/\n/g,' '),max)}
   lines.forEach((line,j)=>g.fillText(line,W/2,baseline+leading*j,max));
   g.font=letterFont(wide?19:21);g.fillText('—   '+data.from,W/2,baseline+(wide?30:51)+leading*lines.length,420);
   g.restore();
   if(elapsed>4.85){g.fillStyle='rgba(3,6,17,'+ease((elapsed-4.85)/.55)+')';g.fillRect(0,0,W,H)}
  }
 }
 return {canvas,draw,duration:fireworksAt+5.4}
}
let active=null,downloadURL,shareFile;
export function cancelMovie(){if(active)active.abort()}
export const busyMovie=()=>!!active;
export async function exportMovie(data,documentFor){
 if(active)return;
 const scope=new AbortController();active=scope;
 const dialog=$('#exporting'),label=$('#videoStatus'),bar=$('#progress'),save=$('#saveVideo'),share=$('#shareVideo'),close=$('#stopVideo');
 const short=Number($('#quality').value),long=short*16/9,fps=30;
 const wide=$('#aspect').value==='landscape',width=wide?long:short,height=wide?short:long;
 const check=()=>scope.signal.throwIfAborted();
 if(downloadURL)URL.revokeObjectURL(downloadURL);shareFile=null;
 bar.value=0;save.hidden=share.hidden=true;close.textContent='取消导出';
 label.textContent='正在检查视频格式…';dialog.showModal();
 close.onclick=()=>active?cancelMovie():dialog.close();
 dialog.oncancel=e=>{if(active){e.preventDefault();cancelMovie()}};
 const frame=document.createElement('iframe');
 let output,wake;
 try{
  const audio=data.track!=='none';
  if(!window.VideoEncoder)throw Error('此浏览器不能直接编码视频。请用新版桌面 Chrome 打开，或使用竖屏录屏模式。');
  const supported=async(v,a)=>await canEncodeVideo(v,{width,height,frameRate:fps})&&(!audio||await canEncodeAudio(a,{sampleRate:48000,numberOfChannels:2}));
  const mp4=await supported('avc','aac');
  if(!mp4&&!await supported('vp9','opus'))throw Error('本机缺少可用的视频编码器。请用桌面 Chrome 打开文件，或使用竖屏录屏模式。');
  const type=mp4?'mp4':'webm';
  label.textContent='正在准备 '+type.toUpperCase()+' · '+width+' × '+height;
  frame.style.cssText=`position:fixed;left:-1000px;top:0;width:${wide?960:540}px;height:${wide?540:960}px;border:0;pointer-events:none`;
  frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
  const loaded=new Promise((resolve,reject)=>{
   frame.onload=()=>resolve(frame.contentWindow.movie||Promise.reject(Error('视频场景加载失败')));
   frame.onerror=()=>reject(Error('视频场景加载失败'))
  });
  frame.srcdoc=documentFor({...data,width,height},'encode');document.body.append(frame);
  const film=await Promise.race([loaded,new Promise((_,reject)=>scope.signal.addEventListener('abort',()=>reject(scope.signal.reason),{once:true}))]);check();
  wake=await navigator.wakeLock?.request('screen').catch(()=>null);
  const target=new BufferTarget();
  output=new Output({target,format:mp4?new Mp4OutputFormat({fastStart:'in-memory'}):new WebMOutputFormat()});
  // CanvasSource checks the realm of its input. Keep the encoder surface
  // in the host document and copy the isolated scene without pixel readback.
  const surface=document.createElement('canvas');surface.width=width;surface.height=height;
  const paint=surface.getContext('2d',{alpha:false});
  const video=new CanvasSource(surface,{codec:mp4?'avc':'vp9',bitrate:short===1080?11000000:6200000,keyFrameInterval:2});
  output.addVideoTrack(video,{frameRate:fps});
  const sound=audio?new AudioBufferSource({codec:mp4?'aac':'opus',bitrate:160000}):null;
  if(sound)output.addAudioTrack(sound);
  await output.start();
  if(sound){
   label.textContent='正在混合音乐…';
   let track;
   try{track=await soundtrack(data,film.duration)}
   catch{throw Error('音频解码失败，请换用 MP3 或内置音乐。')}
   check();await sound.add(track);sound.close()
  }
  const count=Math.round(film.duration*fps);
  let start=performance.now();
  for(let i=0;i<count;i++){
   check();film.draw(i/fps);paint.drawImage(film.canvas,0,0);await video.add(i/fps,1/fps);
   if(i%4===0){
    bar.value=i/count;
    label.textContent=type.toUpperCase()+' · '+(wide?'横屏 ':'竖屏 ')+short+'p   '+Math.floor(bar.value*100)+'%　'+Math.floor(i/fps)+' / '+Math.ceil(film.duration)+' 秒';
    if(performance.now()-start>65){await wait(8);start=performance.now()}
   }
  }
  check();video.close();label.textContent='正在封装视频…';await output.finalize();check();
  const name='冬夜星笺-给'+data.to.replace(/[^\p{Letter}\p{Number}_-]/gu,'')+(wide?'-横屏':'-竖屏')+'.'+type;
  shareFile=new File([target.buffer],name,{type:'video/'+type});
  downloadURL=URL.createObjectURL(shareFile);
  save.href=downloadURL;save.download=name;save.textContent='保存 '+type.toUpperCase();save.hidden=false;
  share.hidden=!navigator.canShare?.({files:[shareFile]});
  share.onclick=()=>navigator.share({files:[shareFile]}).catch(()=>{});
  bar.value=1;label.textContent=width+' × '+height+' · '+film.duration.toFixed(1)+' 秒 · '+(shareFile.size/1e6).toFixed(1)+' MB';
 }catch(e){
  if(output&&output.state==='started')await output.cancel().catch(()=>{});
  if(scope.signal.aborted){dialog.close();return}
  console.error(e);label.textContent='未能导出。'+(e.message||'请切换到 720p 重试。');
 }finally{
  await wake?.release().catch(()=>{});frame.remove();close.textContent='返回编辑';active=null
 }
}
