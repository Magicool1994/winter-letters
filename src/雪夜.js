import {liveGreeting} from './greeting.js';
import {introTime,PEAK,OPEN,PHOTOS,CARD} from './timing.js';
import {letterFont,letteringReady} from './letters.js';
import {createCanvasScene} from './兼容画布.js';
import * as T from 'three';
import {createDream} from './星尘.js';
import {createFireworks} from './冬夜烟花.js';
import {setupEditor} from './editor.js';
import {overture} from './序曲.js';
import {makeFilm,exportMovie,busyMovie} from './movie.js';
import {musicBox} from './music.js';
import {nameInSnow} from './finale.js';
import valley from './海登山谷.jpg';
import falls from './冬日瀑布.jpg';

const $=s=>document.querySelector(s), original=document.documentElement.cloneNode(true);
let gift=JSON.parse($('#gift').textContent);
const themeAudio=$('#themeAudio');
if(themeAudio)themeAudio.autoplay=false;
const stage=$('#stage'), reduced=matchMedia('(prefers-reduced-motion:reduce)');
const scene=new T.Scene(), camera=new T.PerspectiveCamera(37,1,.06,170);
let renderer,canvasScene,needFallback=false,verified=false;
function useCanvas(){
 if(canvasScene)return;
 const canvas=document.createElement('canvas');
 canvasScene=createCanvasScene(T,canvas);
 canvasScene.resize(innerWidth,innerHeight);
 stage.replaceChildren(canvas);
 if(renderer){renderer.dispose();renderer=null}
}
try{
 const mobile=matchMedia('(pointer:coarse)').matches;
 renderer=new T.WebGLRenderer({antialias:!mobile,alpha:false});
 renderer.setClearColor(0x030710,1);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.debug.onShaderError=()=>{needFallback=true};
 renderer.domElement.addEventListener('webglcontextlost',()=>{needFallback=true});
 renderer.domElement.style.opacity='0';stage.append(renderer.domElement);
}catch{useCanvas()}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
function group(parent){const g=new T.Group();parent.add(g);return g}
const world=group(scene),tree=group(world),dream=createDream({T,scene,world,tree});
const fireworks=createFireworks({T,world,scene});
const TAU=Math.PI*2,clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
const ease=v=>{const k=clamp(v,0,1);return k*k*(3-2*k)};
let virtualTime=null;
const now=()=>virtualTime??performance.now()/1000;
const introEffect=overture(T,scene,tree);
let seed=1225;const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
function mesh(geo,material,x,y,z,parent){const o=new T.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);return o}
function stroke(curve,material,parent){const geometry=new T.BufferGeometry().setFromPoints(curve);const line=new T.Line(geometry,material);parent.add(line);return line}
function sparkTexture(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
r.addColorStop(0,'white');r.addColorStop(.13,'rgba(255,255,255,.98)');r.addColorStop(.33,'rgba(255,255,255,.27)');r.addColorStop(1,'transparent');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
const soft=sparkTexture();
function stardust(points,size,color,parent){const g=new T.BufferGeometry().setFromPoints(points),m=new T.PointsMaterial({map:soft,color,size,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const p=new T.Points(g,m);p.frustumCulled=false;parent.add(p);return p}
const parcels=[],lids=[],giftTargets=[],giftHalos=[];
function crystalParcel(x,z,rotation,scale,color){
 const root=group(world);root.position.set(x,.115,z);root.rotation.y=rotation;root.scale.setScalar(scale);
 const lid=group(root);lid.position.y=.67;
 const ink=new T.LineBasicMaterial({color,transparent:true,opacity:.62,blending:T.AdditiveBlending});
 const ribbon=new T.LineBasicMaterial({color:0xffedc6,transparent:true,opacity:.93,blending:T.AdditiveBlending});
 function contour(w,h,d,y,p){
  const geo=new T.BoxGeometry(w,h,d),edge=new T.LineSegments(new T.EdgesGeometry(geo),ink);edge.position.y=y;p.add(edge);
  const glass=new T.MeshBasicMaterial({color,transparent:true,opacity:.127,depthWrite:false,blending:T.AdditiveBlending});
  mesh(geo,glass,0,y,0,p);
 }
 contour(1,.65,.8,.33,root);contour(1.035,.12,.84,.04,lid);
 const dust=[];
 for(let i=0;i<1800;i++){
  const side=i%3,sign=rand()>.5?1:-1,u=rand()-.5,v=rand();
  const point=side===0?V(sign*.5,v*.65,u*.8):side===1?V(u,v*.65,sign*.4):V(u,.65,(v-.5)*.8);
  if(side===2||rand()>.6||Math.abs(point.x)<.07||Math.abs(point.z)<.058)dust.push(point)
 }
 stardust(dust,.028,color,root);
 const glow=stardust([V(0,.29,0)],.94,color,root);glow.material.opacity=.34;giftHalos.push(glow);
 // Embroider a six-point snow crystal on the front of each parcel.
 const flake=[],reflection=[];
 for(let n=0;n<6;n++){
  const a=n*Math.PI/3;
  for(let j=0;j<28;j++){const r=j*.006;flake.push(V(.24+r*Math.cos(a),.38+r*Math.sin(a),.408));
   if(j<12)for(const wing of [-1,1])flake.push(V(.24+.087*Math.cos(a)+r*Math.cos(a+wing*.72),.38+.087*Math.sin(a)+r*Math.sin(a+wing*.72),.408))}
 }
 stardust(flake,.017,0xffeccd,root);
 for(let j=0;j<100;j++){const a=rand()*TAU,r=Math.sqrt(rand());reflection.push(V(Math.cos(a)*.72*r,-.17,Math.sin(a)*.53*r))}
 stardust(reflection,.023,color,root).material.opacity=.36;
 const specks=[];
 for(const s of [-1,1]){
  for(const d of [-.04,.04]){
   stroke([V(d,0,s*.401),V(d,.65,s*.401)],ribbon,root);
   stroke([V(s*.501,0,d),V(s*.501,.65,d)],ribbon,root);
   stroke([V(d,.105,-.42),V(d,.105,.42)],ribbon,lid);
   stroke([V(-.52,.105,d),V(.52,.105,d)],ribbon,lid)
  }
  const curve=new T.CatmullRomCurve3([V(0,.12,0),V(s*.17,.38,-.04),V(s*.36,.32,-.04),V(s*.30,.19,0),V(0,.12,0)]);
  stroke(curve.getPoints(34),ribbon,lid);
  for(let i=0;i<170;i++){const p=curve.getPoint(rand());p.z+=(rand()-.5)*.08;specks.push(p)}
 }
 stardust(specks,.027,0xffe2af,lid);
 const target=mesh(new T.BoxGeometry(1.1,1,.94),new T.MeshBasicMaterial({visible:false}),0,.5,0,root);target.userData.gift=parcels.length;giftTargets.push(target);
 parcels.push(root);lids.push(lid)
}
crystalParcel(-.79,1.51,-.28,.65,0xffcbae);crystalParcel(.82,1.60,.24,.51,0xb2ebff);crystalParcel(1.48,.97,-.18,.37,0xffbbd4);
const burst=stardust(Array.from({length:240},()=>V()),.08,0xffe2b9,world);
const sparks=Array.from({length:240},()=>V((rand()-.5)*3,1+rand()*3,(rand()-.5)*2.6));
function postcard(i){
 const c=document.createElement('canvas');c.width=680;c.height=480;const g=c.getContext('2d');
 const shades=[['#26374f','#d9a69a','#e5cfbf'],['#142e37','#8bb8ab','#e2eee0'],['#4a3645','#d19b89','#f9e2c3']][i];
 const sky=g.createLinearGradient(0,0,0,480);sky.addColorStop(0,shades[0]);sky.addColorStop(.7,shades[1]);sky.addColorStop(1,shades[2]);g.fillStyle=sky;g.fillRect(0,0,680,480);
 g.fillStyle='#ffebc4';g.beginPath();g.arc(130+i*150,120,34,0,TAU);g.fill();
 for(let k=0;k<4;k++){g.fillStyle=['#a8b5b4','#819a99','#647f7c','#375b57'][k];g.beginPath();g.moveTo(0,480);for(let x=0;x<=680;x+=4){const y=230+40*k+34*Math.sin(x*.01+k+i)+16*Math.cos(x*.024+i+k);g.lineTo(x,y)}g.lineTo(680,480);g.fill()}
 for(let j=0;j<52;j++){const x=rand()*680,y=345+rand()*100,h=14+(y-330)*.53;g.fillStyle=j%2?'#233d3c':'#324e47';for(let k=0;k<3;k++){const yy=y-h+k*h*.2,w=h*(.16+k*.04);g.beginPath();g.moveTo(x,yy);g.lineTo(x-w,yy+h*.52);g.lineTo(x+w,yy+h*.52);g.fill()}}
 g.fillStyle='#fff2d8';for(let j=0;j<135;j++){const s=rand()*2+.6;g.fillRect(rand()*680,rand()*480,s,s)}
 return c.toDataURL('image/jpeg',.86)
}
const defaults=[valley,falls,postcard(2)], cards=[],cardData=()=>gift.photos?.length?gift.photos.map(a=>typeof a==="number"?defaults[a]:a):defaults;
function loadImage(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('图片未能读取'));im.src=src})}
async function makeTexture(src,i){
 await letteringReady;
 const im=await loadImage(src),c=document.createElement('canvas');c.width=512;c.height=550;const g=c.getContext('2d');g.fillStyle='#fff6e1';g.fillRect(0,0,512,550);
 const scale=Math.min(474/im.width,450/im.height);
 const w=im.width*scale,h=im.height*scale;
 c.width=Math.ceil(w)+38;c.height=Math.ceil(h)+82;
 g.fillStyle='#fff6e1';g.fillRect(0,0,c.width,c.height);
 g.drawImage(im,19,19,w,h);
 g.fillStyle='#625441';g.font=letterFont(30);g.fillText(gift.photos?.length?'December memories':['First snow','Winter light','December skies'][i],18,c.height-22,c.width-65);g.font=letterFont(21);g.fillText('0'+(i+1),c.width-41,c.height-23);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
let generation=0;
async function refreshCards(){
 const gen=++generation, textures=await Promise.all(cardData().map(makeTexture));
 if(gen!==generation){textures.forEach(t=>t.dispose());return}
 for(const c of cards){scene.remove(c);c.geometry.dispose();c.material.map.dispose();c.material.dispose()}cards.length=0;
 textures.forEach((map,i)=>{const o=mesh(new T.PlaneGeometry(map.image.width*.0019,map.image.height*.0019),new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false,transparent:true,depthTest:false,depthWrite:false}),0,0,0,scene);o.renderOrder=30;o.visible=false;cards.push(o)})
}
let messageTimer;
function notice(s,ms=3800){$('#hint').textContent=s;clearTimeout(messageTimer);if(ms)messageTimer=setTimeout(()=>$('#hint').textContent='',ms)}
const viewer=$('#cardview'),editor=$('#editor');
let start=now()-PEAK-2,opened=false,openedAt=0,closedAt=-10,openFraction=0,closingFraction=0,activeGift=0;
let selected=0,hover=-1,yawOffset=0,angle=-.75,tourStart=null,tourStep=0;
let photoAnimation=null,pictureAnimation=null,closing=false,drag=null,focusBefore=null;
const isViewing=()=>!viewer.hidden;
function setGallery(on,which=0){
 if(on===opened)return;
 const t=now();
 if(on){activeGift=which;openedAt=t;if(t-start<PEAK+.25)start=t-PEAK-.8;yawOffset=0}
 else{closedAt=t;closingFraction=openFraction;hover=-1}
 opened=on;
 document.body.classList.toggle('gallery',on);
 $('#open').textContent=on?'读照片里的信':'✧　拆开你的礼物';$('#pack').hidden=!on;
 $('#guide').textContent=on?'点照片读信 · 拖动环绕':'拖动环绕 · 点夜空放烟花'
}
function cardScreen(i){
 const o=cards[i];if(!o||!o.visible)return null;
 const p=o.position.clone().project(camera);
 return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2}
}
function photoTransform(i){
 const p=cardScreen(i)??{x:innerWidth/2,y:innerHeight*.58};
 return 'translate(calc(-50% + '+Math.round(p.x-innerWidth/2)+'px),calc(-50% + '+Math.round(p.y-innerHeight/2)+'px)) scale(.15) rotate(-5deg)'
}
const centerTransform='translate(-50%,-50%) scale(1) rotate(0deg)';
function showCard(i){
 if(!opened)setGallery(true);const already=isViewing()&&!closing;
 closing=false;photoAnimation?.cancel();pictureAnimation?.cancel();
 const data=cardData(),prior=selected;selected=(i%data.length+data.length)%data.length;
 $('#picture').src=data[selected];$('#cardtitle').textContent='致 '+gift.to;$('#count').textContent=String(selected+1).padStart(2,'0')+' / '+String(data.length).padStart(2,'0');
 viewer.scrollTop=0;$('#wish').textContent=gift.lines[selected]||'';$('#sign').textContent='—— '+gift.from;
 $('#prev').disabled=selected===0;
 $('#next').textContent=selected===data.length-1?'看祝福 ✧':'下一张 →';
 if(!already)focusBefore=document.activeElement;
 viewer.hidden=false;$('#shade').hidden=false;document.body.classList.add('reading');hover=-1;
 if(!reduced.matches){
  if(already){pictureAnimation=$('#picture').animate([{opacity:.25,transform:'translateX('+(i<prior?-15:15)+'px)'},{opacity:1,transform:'none'}],{duration:290,easing:'ease-out'})}
  else photoAnimation=viewer.animate([{opacity:0,transform:photoTransform(selected)},{opacity:1,transform:centerTransform}],{duration:500,easing:'cubic-bezier(.16,.78,.22,1)'})
 }
 if(!already&&tourStart===null)$('#back').focus({preventScroll:true})
}
function closePhoto(instant=false){
 if(!isViewing()||(closing&&!instant))return;
 closing=true;photoAnimation?.cancel();pictureAnimation?.cancel();$('#shade').hidden=true;
 const finish=()=>{viewer.hidden=true;closing=false;document.body.classList.remove('reading');if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true})};
 if(instant||reduced.matches){finish();return}
 photoAnimation=viewer.animate([{opacity:1,transform:centerTransform},{opacity:0,transform:photoTransform(selected)}],{duration:370,easing:'cubic-bezier(.55,.02,.85,.5)'});
 photoAnimation.onfinish=finish
}
const boxPlayer=musicBox(),music=$('#music');
let playing=false,muted=false,hands=null,ending=null,cinema=null;
const example={to:'小满',from:'阿远',note:'愿下一场雪，我们一起看。',color:'gold',photos:[],lines:['你说南方不下雪。\n我就把那天的雪，存到了今天。','隔着两千公里的风，\n想让你也听听这条河。','太阳快落山了。\n雪地上，还差一行你的脚印。'],track:themeAudio?'opening':'bell'};
const role=gift.mode||'public',encoding=role==='encode';
let soundId=0,chimed=false,penReady=false,penInk;
const drawGreeting=liveGreeting($('#greeting'));
letteringReady.then(()=>{penReady=true});
function begin(){
 reset();chimed=false;start=now();angle=-.46;tree.rotation.y=0;closedAt=-10;closingFraction=0;
 sound(false);sound(true);
}
$('#intro').onclick=begin;
$('#listenIntro').onclick=()=>{muted=false;sound(true)};
let draft=role==='gift'?example:gift;
function sync(){
 music.hidden=gift.track==='none';
 music.title=playing?'暂停音乐':'播放音乐';music.setAttribute('aria-label',music.title);music.setAttribute('aria-pressed',String(playing));
}
async function sound(on){
 if(!on){soundId++;playing=false;boxPlayer.stop();sync();$('#listenIntro').hidden=true;return}
 if(encoding||role==='film'||playing||muted||gift.track==='none')return;
 const id=++soundId;
 try{const ok=await boxPlayer.play(gift.track,gift.audio);if(id!==soundId)return;playing=ok}
 catch{if(id!==soundId)return;playing=false}
 $('#listenIntro').hidden=playing||muted;
 sync()
}
music.onclick=()=>{muted=playing;sound(!playing)};
// Retry on a user gesture only if the initial request was blocked.
function unlock(){if(!playing&&!muted&&!$('#listenIntro').hidden)sound(true)}
stage.addEventListener('pointerdown',unlock);
stage.addEventListener('click',unlock);
$('#more').addEventListener('click',unlock);
function theme(color){
 document.body.dataset.theme=color;dream.setColor(color);
 penInk=getComputedStyle(document.body).getPropertyValue('--gold').trim()
}
function apply(){
 theme(gift.color);sync();
 $('#recipient').textContent='致 '+gift.to;$('#recipient').classList.toggle('long',gift.to.length>7);
 $('#edit').hidden=gift.mode==='gift';$('#edit').textContent=gift.mode==='preview'?'继续编辑':'制作同款';
 return refreshCards().catch(()=>notice('无法读取照片，请重新选择。'))
}
function menu(open){$('#menu').hidden=!open;$('#more').setAttribute('aria-expanded',String(open))}
$('#more').onclick=()=>menu($('#menu').hidden);
document.addEventListener('click',e=>{if(!e.target.closest('#more'))menu(false)});
$('#help').onclick=()=>$('#tips').showModal();
$('#ok').onclick=()=>$('#tips').close();
function stopTour(){tourStart=null;document.body.classList.remove('touring')}
function finish(){
 if(ending)return;
 hands?.stop();closePhoto(true);setGallery(false);
 $('#finale').hidden=false;document.body.classList.add('ending');
 $('#endName').textContent=gift.to;$('#blessing').textContent=gift.note;$('#signature').textContent='—— '+gift.from;
 ending={at:now(),render:lettering(),burst:0};$('#finale').scrollTop=0;$('#restart').focus({preventScroll:true});
}
function lettering(){return nameInSnow($('#spark'),gift.to,getComputedStyle(document.body).getPropertyValue('--gold'),reduced.matches)}
function reset(){
 stopTour();closePhoto(true);setGallery(false);ending=null;$('#finale').hidden=true;
 document.body.classList.remove('ending');world.visible=true;selected=0;start=now()-PEAK-3.4;yawOffset=0
}
$('#restart').onclick=()=>{begin();$('#music').focus()};
function next(){
 if(selected+1>=cardData().length)finish();else showCard(selected+1)
}
$('#open').onclick=()=>{sound(true);opened?showCard(selected):setGallery(true)};
$('#pack').onclick=()=>setGallery(false);
$('#back').onclick=()=>closePhoto();$('#shade').onclick=()=>closePhoto();
$('#next').onclick=next;$('#prev').onclick=()=>showCard(selected-1);
let swipe;
viewer.addEventListener('touchstart',e=>{swipe=e.touches[0]},{passive:true});
viewer.addEventListener('touchend',e=>{
 if(!swipe||tourStart!==null)return;
 const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY;
 if(Math.abs(dx)>50&&Math.abs(dx)>1.6*Math.abs(dy)){if(dx<0)next();else if(selected>0)showCard(selected-1)}
 swipe=null
},{passive:true});
function replay(){
 hands?.stop();begin();tourStart=now();tourStep=0;document.body.classList.add('touring');notice('');
}
function tour(t){
 if(tourStart===null)return;
 const age=t-tourStart;
 if(tourStep===0&&age>OPEN){setGallery(true);tourStep++;return}
 if(tourStep>0&&tourStep<=cardData().length&&age>PHOTOS+(tourStep-1)*CARD){showCard(tourStep-1);tourStep++;return}
 if(!ending&&age>PHOTOS+cardData().length*CARD)finish();
 if(ending&&t-ending.at>6.8&&role!=='film')stopTour()
}
$('#replay').onclick=replay;
function documentFor(data,mode){
 // Only the parent plays or mixes audio. Avoid copying large data URLs into scene frames.
 if(mode==='film'||mode==='encode')data={...data,audio:undefined};
 const doc=original.cloneNode(true);
 if(mode!=='gift'||data.track!=='opening'){
  doc.querySelector('#themeAudio')?.remove();doc.querySelector('#startAudio')?.remove();
  doc.querySelector('option[value="opening"]')?.remove()
 }
 doc.querySelector('#gift').textContent=JSON.stringify({...data,mode}).replace(/</g,'\\u003c');
 if(mode==='film'||mode==='encode')doc.querySelector('#hand-code')?.remove();
 return '<!doctype html>\n'+doc.outerHTML
}
function exitFilm(){sound(false);cinema?.remove();cinema=null;resize()}
function record(){
 hands?.stop();reset();sound(false);
 const frame=document.createElement('iframe');
 cinema=document.createElement('div');cinema.id='cinema';cinema.append(frame);
 frame.title='竖屏录屏模式';frame.allow='autoplay';frame.srcdoc=documentFor(gift,'film');
 frame.onload=()=>{frame.contentWindow.focus();sound(false);sound(true)};
 document.body.append(cinema)
}
$('#record').onclick=record;
window.addEventListener('message',e=>{
 if(!cinema||e.source!==cinema.firstChild.contentWindow)return;
 if(e.data==='winter-close')exitFilm();
 if(e.data==='winter-chime'&&playing)boxPlayer.chime(gift.track)
});
function exitShow(){
 if(role==='film'){parent.postMessage('winter-close','*');return}
 reset()
}
document.addEventListener('pointerdown',e=>{
 if(tourStart!==null){e.preventDefault();e.stopImmediatePropagation();exitShow()}
},true);
document.addEventListener('keydown',e=>{
 if(editor.open||$('#tips').open||$('#exporting').open)return;
 if(e.key==='Escape'){
  menu(false);if(cinema)exitFilm();else if(tourStart!==null)exitShow();else if(ending)reset();else if(isViewing())closePhoto();else if(opened)setGallery(false);return
 }
 if(!isViewing()||tourStart!==null)return;
 if(e.key==='ArrowRight'){e.preventDefault();next()}
 if(e.key==='ArrowLeft'&&selected>0){e.preventDefault();showCard(selected-1)}
 if(e.key==='Tab'){
  const items=[...viewer.querySelectorAll('button:not([hidden]):not(:disabled)')],last=items.at(-1);
  if(!e.shiftKey&&document.activeElement===last){e.preventDefault();items[0].focus()}
  else if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();last.focus()}
 }
});
const caster=new T.Raycaster();
function hit(x,y,forHand=false){
 if(editor.open)return null;
 const element=document.elementFromPoint(x,y)?.closest('button');
 if(element&&element.getClientRects().length&&!element.disabled)return {button:element};
 if(isViewing())return null;
 caster.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),camera);
 const match=caster.intersectObjects(cards.filter(o=>o.visible))[0];
 if(match)return {card:cards.indexOf(match.object)};
 if(forHand&&opened){let dist=Math.min(48,innerWidth*.074),candidate=-1;
 cards.forEach((o,i)=>{const p=cardScreen(i);if(!p)return;const d=Math.hypot(p.x-x,p.y-y);if(d<dist){candidate=i;dist=d}});
 if(candidate>=0)return {card:candidate}}
 const parcel=caster.intersectObjects(giftTargets)[0];if(parcel)return {parcel:parcel.object.userData.gift};
 const tip=V(0,4.7,0).project(camera);
 if(!opened&&Math.hypot(x-(tip.x+1)*innerWidth/2,y-(1-tip.y)*innerHeight/2)<34)return {parcel:0};
 return null
}
let highlighted=null;
function aim(target){hover=target?.card??-1;if(highlighted!==target?.button){highlighted?.classList.remove('hand-over');highlighted=target?.button;highlighted?.classList.add('hand-over')}}
function selectTarget(target){
 if(!target)return;
 if(target.button){target.button.click();return}
 sound(true);stopTour();if(target.card!=null)showCard(target.card);
 else if(target.parcel!=null){if(opened)showCard(target.parcel);else setGallery(true,target.parcel)}
}
stage.onpointerdown=e=>{stopTour();drag={startX:e.clientX,lastX:e.clientX,y:e.clientY,moved:false};stage.setPointerCapture(e.pointerId)};
stage.onpointermove=e=>{if(!drag){const target=hit(e.clientX,e.clientY);hover=target?.card??-1;stage.style.cursor=target?'pointer':'grab';return}
 if(Math.abs(e.clientX-drag.startX)+Math.abs(e.clientY-drag.y)>6)drag.moved=true;
 if(drag.moved){yawOffset-=(e.clientX-drag.lastX)*.008;start=Math.min(start,now()-PEAK-3.6)}drag.lastX=e.clientX};
stage.onpointercancel=()=>{drag=null};stage.onpointerleave=()=>{if(!drag)hover=-1};
stage.onpointerup=e=>{if(!drag)return;const tap=!drag.moved;drag=null;if(tap){
 const target=hit(e.clientX,e.clientY);
 if(target)selectTarget(target);else if(!opened&&!reduced.matches&&e.clientY<innerHeight*.67)fireworks.launch?.(e.clientX/innerWidth,e.clientY/innerHeight,now()-start)
 }};
const edit=setupEditor({
 defaults,decode:loadImage,example,apply:color=>theme(color||gift.color),
 preview(data){
  draft=data;gift={...data,mode:'preview'};muted=false;apply();begin();

 },
 movie(data){draft=data;return exportMovie(data,documentFor)},
 save(data){
  draft=data;
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([documentFor(data,'gift')],{type:'text/html;charset=utf-8'}));
  link.href=url;link.download='冬夜星笺-给'+data.to.replace(/[^\p{Letter}\p{Number}_-]/gu,'')+'.html';
  link.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
});
$('#make').onclick=$('#edit').onclick=()=>{
 hands?.stop();reset();sound(false);edit(draft)
};
function attachHands(){
 hands=window.WinterHands.setupHands({
 onPoint(x,y){if(x==null||y==null){aim(null);return}aim(hit(x*innerWidth,y*innerHeight,true))},
 onPinch(x,y){if(x==null||editor.open)return;selectTarget(hit(x*innerWidth,y*innerHeight,true))},
 onOpenPalm(){if(editor.open)return;if(isViewing())closePhoto();else if(opened)setGallery(false)},
 onNext(){if(editor.open)return;if(isViewing())next();else showCard(0)},
 onPrev(){if(editor.open)return;showCard(isViewing()?Math.max(0,selected-1):cardData().length-1)},
 onStatus:notice
 });
}
const handButton=$('#hands');
if(window.WinterHands){handButton.hidden=false;attachHands()}
else if(/^https?:$/.test(location.protocol)&&role==='public'){
 handButton.hidden=false;
 handButton.onclick=()=>{
  handButton.disabled=true;notice('正在加载手势模型…');
  const script=document.createElement('script');script.src='./hands.js';
  script.onload=()=>{handButton.disabled=false;attachHands();handButton.click()};
  script.onerror=()=>{handButton.disabled=false;notice('未找到手势组件，请使用手势离线版。')};
  document.head.append(script)
 }
}
$('#handtip').hidden=handButton.hidden;
function resize(){const w=innerWidth,h=innerHeight;
 // Match Retina pixels for fine points, with a drawing-buffer budget for large screens.
 renderer?.setPixelRatio(encoding?gift.width/w:Math.min(devicePixelRatio,w<=700?1.5:2.5,Math.sqrt(8500000/(w*h))));
 camera.aspect=w/h;
 camera.setViewOffset(w,h,w<=h?0:-w*.112,w<=h?h*.027:0,w,h);camera.updateProjectionMatrix();renderer?.setSize(w,h);canvasScene?.resize(w,h,encoding?gift.width/w:undefined);if(ending)ending.render=lettering()}
addEventListener('resize',resize);resize();
let lastFrame=now(),cameraRight=V(),cameraForward=V(),projected=V();
function frame(ms){
 if(!encoding){requestAnimationFrame(frame);if(document.hidden||cinema||busyMovie())return}
 if((editor.open||$('#tips').open)&&verified&&ms/1000-lastFrame<.085)return;
 const t=ms/1000,dt=clamp(t-lastFrame,0,.08);lastFrame=t;tour(t);
 const still=!encoding&&reduced.matches&&tourStart===null,small=innerWidth<=innerHeight;
 const seconds=still?PEAK+7.6:Math.max(0,t-start),age=introTime(seconds);
 const elapsed=opened?(still?10:t-openedAt):0, sinceClose=still?10:t-closedAt;
 const openEase=opened?ease(elapsed/1.85):closingFraction*(1-ease(sinceClose/1.25));
 openFraction=openEase;
 const flyout=opened&&!still?ease(elapsed/.8)*(1-ease((elapsed-.95)/1.75)):0;
 const orbit=ease(age/2.68),reveal=clamp((age-.23)/2.17,0,1);
 const hide=seconds<PEAK;
 if(!encoding&&!hide){
  if(penReady)drawGreeting(seconds-PEAK,!small,penInk);
  if(!chimed&&seconds<PEAK+.3&&!opened&&!still){
   if(role==='film'){parent.postMessage('winter-chime','*');chimed=true}
   else if(playing){boxPlayer.chime(gift.track);chimed=true}
  }
 }
 document.body.classList.toggle('drawing',hide);
 document.body.classList.toggle('presenting',tourStart!==null&&seconds>=PEAK&&seconds<OPEN);
 const pulse=Math.exp(-Math.abs(age-2.4)*4.7);
 const rise=ease((age-.05)/1.68);
 const lift=ease((age-.12)/1.84);
 if(!still&&!drag)tree.rotation.y+=dt*.16*orbit;
 const targetYaw=lerp(-.46,.30,orbit)+yawOffset+(still?0:.095*Math.sin(t*.18));
 angle=still?targetYaw:lerp(angle,targetYaw,1-Math.exp(-dt*5));
 const dist=(small?Math.max(14.75,7.05/camera.aspect):Math.max(10.3,8.4/camera.aspect))*((small?Math.min(.98,.72+.5*Math.max(0,.58-camera.aspect)):.68)*(1.-rise)+rise-.056*pulse)*(1-.19*flyout)*(1+openEase*.10);
 const finaleWide=ease((age-20)/2)*(1-ease((age-26)/4));
 const aimY=lerp(1.36,2.22,lift)-flyout*.74+finaleWide*.08;
 camera.position.set(Math.sin(angle)*dist*(1+finaleWide*.045),lerp(2.94,3.02,orbit)-flyout*.72,Math.cos(angle)*dist*(1+finaleWide*.045));
 const box=parcels[activeGift].position;
 camera.lookAt(box.x*flyout*.45,aimY,box.z*flyout*.45+dream.star.position.z*(1-orbit)*.29);camera.updateMatrixWorld();
 dream.update(still?6:t,{reveal,energy:flyout,camera,reducedMotion:still,age});
 if(renderer)introEffect(age,camera,renderer,dream.tint.value);
 parcels.forEach((parcel,i)=>{
   const s=ease((age-1.68-i*.085)/.78);
   parcel.visible=s>0;parcel.scale.setScalar([.65,.51,.37][i]*Math.max(.00001,s))
 });
 if(ending){
   const elapsed=t-ending.at;
   const k=still?1:ease(elapsed/1.05);
   world.scale.setScalar(1-.96*k);world.visible=k<1;
   if(!ending.burst&&elapsed>.12){fireworks.launch(.145,.16,seconds);ending.burst=1}
   if(ending.burst===1&&elapsed>.95){fireworks.launch(.865,.19,seconds);ending.burst=2}
   if(!encoding)ending.render(elapsed);
 }else world.scale.setScalar(1);
 fireworks.update(t,{age:seconds,camera,reducedMotion:still,reading:isViewing(),ending:!!ending});
 for(let i=0;i<lids.length;i++){
 const k=opened?ease((elapsed-i*.09)/.83):openEase;
 giftHalos[i].material.opacity=.24+(still?0:.07*Math.sin(2*t+i))+k*.13;
 lids[i].position.set(-.13*k,.67+k*(.55+(still?0:.032*Math.sin(2*t+i))),0);lids[i].rotation.z=-.39*k
 }
 // Spread the photos into a constellation at arm's reach on either side of the tree.
 cameraRight.setFromMatrixColumn(camera.matrixWorld,0);cameraForward.set(Math.sin(angle),0,Math.cos(angle));
 const count=cards.length,rows=Math.ceil(count/2);
 cards.forEach((o,i)=>{
  const k=opened?ease((elapsed-.20-i*.11)/1.55):openEase;
  o.visible=k>.003;if(!o.visible)return;
  const row=Math.floor(i/2),side=i%2===0?-1:1,evenLast=count%2===1&&i===count-1&&count>1;
  const height=rows===1?2.36:lerp(3.45,1.15,row/(rows-1));
  const radius=count===1?0:evenLast?.2:(small?1.29:1.94)+(row%2)*.16;
  projected.copy(cameraRight).multiplyScalar(side*radius).addScaledVector(cameraForward,1.44);
  projected.y=height+(still?0:.048*Math.sin(t*1.25+i));
  const b=parcels[(activeGift+i)%3].position;
  o.position.set(lerp(b.x,projected.x,k)+Math.sin(k*Math.PI)*side*.45,lerp(.47,projected.y,k)+Math.sin(k*Math.PI)*.85,lerp(b.z,projected.z,k));
  o.quaternion.copy(camera.quaternion);o.rotateZ((i%2===0?.07:-.07)+Math.sin(k*Math.PI)*side*1.2);
  const focus=i===hover?1.17:1,scale=(small?1.04:1.14)*(.035+k*.965)*focus;o.scale.lerp(V(scale,scale,scale),still?1:.35);
  o.material.color.setHex(hover<0||hover===i?0xffffff:0xabaeb6);
 });
 burst.visible=opened&&elapsed<2&&!still;
 if(burst.visible){const pos=burst.geometry.attributes.position;sparks.forEach((v,i)=>pos.setXYZ(i,box.x+v.x*elapsed,.48+v.y*elapsed-1.55*elapsed*elapsed,box.z+v.z*elapsed));
 pos.needsUpdate=true;burst.material.opacity=1-ease(elapsed/2)}
 if(!canvasScene&&!needFallback){
   try{
     renderer.render(scene,camera);
     if(!verified&&!needFallback){
       const gl=renderer.getContext(),sample=new Uint8Array(4);
       // The sky shader paints the whole buffer. A clear-only first frame indicates a failed draw.
       gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
       if((sample[0]===3&&sample[1]===7&&sample[2]===16)||Math.max(...sample.subarray(0,3))<3)needFallback=true;
       else{verified=true;renderer.domElement.style.opacity='1'}
     }
   }catch{needFallback=true}
 }
 if(needFallback&&!canvasScene)useCanvas();
 canvasScene?.render(scene,camera,tree,dream.star,parcels,cards,still?6:t,reveal);
}
if(encoding){
 virtualTime=0;start=0;lastFrame=0;angle=-.46;
 window.movie=apply().then(()=>makeFilm({data:gift,images:cardData().map(loadImage),ink:getComputedStyle(document.body).getPropertyValue('--gold').trim(),
  render:t=>{virtualTime=t;frame(t*1000)},source:()=>stage.querySelector('canvas'),
  open:t=>{virtualTime=t;setGallery(true);start=0},
  finish:t=>{virtualTime=t;setGallery(false);ending={at:t,burst:0};closedAt=-5;closingFraction=0}
 }));
}else{
 if(role!=='film')sound(true);
 apply();requestAnimationFrame(ts=>{
   start=ts/1000;angle=-.46;
   if(role==='film')replay();
   frame(ts)
 })
}
