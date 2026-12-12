// One high-resolution ink mask for the live page and the film. All particle
// positions are functions of elapsed time, including during fixed-step export.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
function surface(w,h,d){
 const c=document.createElement('canvas');c.width=w*d;c.height=h*d;
 const ctx=c.getContext('2d');ctx.scale(d,d);return ctx
}
function glint(g,x,y,r){
 g.beginPath();g.moveTo(x-r,y);
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2;
  g.quadraticCurveTo(x,y,x+r*Math.sin(a),y-r*Math.cos(a))
 }
 g.fill()
}
function word(g,text,x,y,width,height){
 g.font='100px Script,Latin,serif';
 const m=g.measureText(text);
 const s=Math.min(width/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),height/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
 g.save();g.translate(x,y);g.scale(s,s);
 g.fillText(text,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
 g.restore()
}
export function greeting(wide,ink){
 const W=wide?480:540,H=wide?280:164,D=3;
 const mask=surface(W,H,D),g=surface(W,H,D);
 const gold=mask.createLinearGradient(0,H*.2,0,H*.9);
 gold.addColorStop(0,'#fff9ea');gold.addColorStop(.55,ink);gold.addColorStop(.78,'#fff9ef');gold.addColorStop(1,ink);
 mask.fillStyle=gold;
 mask.save();mask.translate(W/2,H/2);mask.rotate(wide?-.085:-.052);mask.translate(-W/2,-H/2);
 if(wide){
  word(mask,'Merry',206,79,233,111);
  word(mask,'Christmas',239,172,390,106);
 }else word(mask,'Merry Christmas',270,74,458,87);
 // A tapering pen stroke, with a pinpoint of light at the end.
 const x=wide?162:224,y=wide?237:128;
 mask.beginPath();mask.moveTo(x-20,y+8);mask.bezierCurveTo(x+32,y-8,x+110,y-7,x+176,y);
 mask.bezierCurveTo(x+96,y-4,x+38,y-4,x-20,y+8);mask.fill();
 glint(mask,x+186,y+1,5.4);mask.restore();
 let seed=1958;
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const pixels=mask.getImageData(0,0,W*D,H*D).data,dots=[];
 for(let j=0;j<H*D;j+=4)for(let i=0;i<W*D;i+=4){
  if(pixels[(j*W*D+i)*4+3]<90)continue;
  const x=i/D,y=j/D,k=rand(),s=rand();
  dots.push({x,y,dx:(rand()-.28)*140,dy:(rand()-.5)*H*.76,
   delay:.47*x/W+.11*k,duration:.29+.2*s,size:.5+1.24*rand(),phase:rand()*6.28,spark:rand()<.035})
 }
 let settled=false;
 function draw(t){
  if(settled&&t>=1.55)return g.canvas;
  settled=t>=1.55;
  g.clearRect(0,0,W,H);
  if(t<=0)return g.canvas;
  g.drawImage(mask.canvas,0,0,W,H);
  if(settled)return g.canvas;
  // The moving edge of the ink follows the grains as they land.
  const edge=(t-.425)/.49*W;
  const fade=g.createLinearGradient(edge-80,0,edge+18,0);
  fade.addColorStop(0,'white');fade.addColorStop(1,'#fff0');
  g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,W,H);
  g.globalCompositeOperation='lighter';
  g.fillStyle=ink;
  for(const p of dots){
   const u=(t-p.delay)/p.duration;
   if(u<=0||u>=1.9)continue;
   const drift=(1-clamp(u))**2,arc=Math.sin(Math.PI*clamp(u));
   const x=p.x+p.dx*drift+9*arc*Math.sin(p.phase+u*4),y=p.y+p.dy*drift-arc*(8+10*Math.cos(p.phase));
   const a=ease(u*3.2)*(1-ease((u-.82)/.9));
   g.globalAlpha=a*(.58+.36*Math.sin(17*t+p.phase));
   g.fillRect(x,y,p.size,p.size);
   if(p.spark){
    g.globalAlpha=a;
    glint(g,x,y,2+4*Math.sin(p.phase+9*t)**4)
   }
  }
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  return g.canvas
 }
 return {draw,width:W,height:H}
}

export function liveGreeting(canvas){
 const ctx=canvas.getContext('2d');
 let mark,lastWide,lastColor,last=-1;
 return (t,wide,color)=>{
  if(!mark||wide!==lastWide||color!==lastColor){
   mark=greeting(wide,color);lastWide=wide;lastColor=color;last=-1;
   canvas.width=mark.width*3;canvas.height=mark.height*3;
  }
  if(t>=1.55&&last>=1.55)return;
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(mark.draw(t),0,0);last=t
 }
}
