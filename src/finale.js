import {letterFont} from './letters.js';
// Sample glyphs once, then lift individual points from the tree into the lettering.
export function nameInSnow(canvas,name,ink,still,pixelRatio){
 const g=canvas.getContext('2d'),w=innerWidth,h=innerHeight,d=pixelRatio||Math.min(devicePixelRatio,2);
 canvas.width=w*d;canvas.height=h*d;g.scale(d,d);
 const mask=document.createElement('canvas'),m=mask.getContext('2d');
 mask.width=1400;mask.height=320;
 m.font=letterFont(226);m.textAlign='center';m.textBaseline='middle';
 const tw=m.measureText(name).width;
 const shrink=Math.min(1,1340/tw);m.translate(700,160);m.scale(shrink,shrink);m.fillStyle=ink;m.fillText(name,0,0);
 const data=m.getImageData(0,0,1400,320).data;
 const size=Math.min(w*.78/Math.min(tw,1340),h*.15/230, .71);
 const dots=[],rand=Math.random;
 for(let y=0;y<320;y+=3)for(let x=0;x<1400;x+=3){
  if(data[(y*1400+x)*4+3]<90)continue;
  const j=rand()<.16?14:2;
  const v=rand(),r=v*w*.26,a=v*42+rand();
  dots.push([(x-700+(rand()-.5)*j)*size,(y-160+(rand()-.5)*j)*size,r*Math.sin(a),h*(v*.56-.18),rand(),rand()]);
 }
 const stroke=Math.min(w*.72,Math.max(170,Math.min(tw,1340)*size*1.02));
 const base=110*size*shrink+16;
 for(let i=0;i<460;i++){
  const v=rand()-.5;
  dots.push([stroke*v,base+Math.sin(7*v)*7+4*(rand()+rand()-1),stroke*v,h*.19,rand(),rand()])
 }
 const snow=Array.from({length:180},()=>[rand()*w,rand()*h,.4+rand()*1.5]);
 const stride=Math.max(1,Math.floor(dots.length/8200));
 return time=>{
  const t=still?4:time;
  g.clearRect(0,0,w,h);g.fillStyle='#fff';
  for(const [x,y,s] of snow){g.globalAlpha=.14+s*.23;g.fillRect(x+Math.sin(t+s+y)*8,(y+t*s*19)%h,s,s)}
  g.save();g.translate(w*.5,h*.315);
  if(t>1){
   g.globalAlpha=Math.min(1,t-1)*.34;g.shadowColor=ink;g.shadowBlur=12;
   g.drawImage(mask,-700*size,-160*size,1400*size,320*size);g.shadowBlur=0
  }
  for(let i=0;i<dots.length;i+=stride){
   const [x,y,sx,sy,k,z]=dots[i],p=Math.min(1,Math.max(0,(t-.55*k)/1.75)),u=(1-p)**3;
   const a=x+(sx-x)*u+Math.sin(7*p+z*6)*u*55,b=y+(sy-y)*u-Math.sin(p*Math.PI)*h*.09;
   const twinkle=Math.sin(t*(1+k*2)+z*80),s=.82+k*1.35;
   g.fillStyle=k>.8?'white':ink;g.globalAlpha=.66+.32*twinkle;
   g.fillRect(a,b,s,s);
   if(z>.97&&twinkle>.87){g.globalAlpha=.76;g.shadowColor=ink;g.shadowBlur=5;g.fillRect(a-6,b,13,1);g.fillRect(a,b-6,1,13);g.shadowBlur=0}
  }
  g.restore();g.globalAlpha=1;
 }
}
