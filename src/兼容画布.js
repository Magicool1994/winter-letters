// Project the original tree, ornaments, parcel edges and photo cards using Canvas 2D.
export function createCanvasScene(T,canvas){
 const ctx=canvas.getContext('2d'),matrix=new T.Matrix4(),view=new T.Matrix4();
 const p=new T.Vector3(),q=new T.Vector3();
 let width=0,height=0,sky;
 function screen(x,y,z,target=p){
   target.set(x,y,z).applyMatrix4(matrix);
   target.x=(target.x+1)*width/2;target.y=(1-target.y)*height/2;
   return target;
 }
 function resize(w,h,outputRatio){
   width=w;height=h;
   const ratio=outputRatio||Math.min(devicePixelRatio||1,1.5);
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
   canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(ratio,0,0,ratio,0,0);
   sky=ctx.createLinearGradient(0,0,w*.35,h);
   [[0,'#060b1c'],[.24,'#15333e'],[.39,'#171b33'],[.78,'#080e1b'],[1,'#10202c']].forEach(([y,c])=>sky.addColorStop(y,c));
 }
 function render(scene,camera,tree,tip,parcels,cards,t,reveal){
   scene.updateMatrixWorld();view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
   ctx.fillStyle='#99acc9';
   for(let i=1;i<105;i++)ctx.fillRect(width*((i*.618034)%1),height*((i*i*.024392)%1),1,1);
   // Use the live firework events for both the automatic show and taps on the sky.
   scene.traverseVisible(obj=>{
     const u=obj.material?.uniforms;
     if(!obj.isPoints||!u?.ignite)return;
     const x=u.center.value.x*width,y=(1-u.center.value.y)*height,age=u.sec.value-u.ignite.value;
     if(age<0||age>1.8)return;
     const r=Math.min(width,height)*u.radius.value*(1-Math.exp(-2.5*age));
     ctx.strokeStyle=['#ffc874','#8fdcff','#ff9fc0'][u.mode.value];
     ctx.globalAlpha=Math.max(0,1-age/1.8);ctx.lineWidth=1;
     ctx.beginPath();
     for(let i=0;i<46;i++){
       const a=i*2.39996+u.rotation.value,d=r*(.45+.55*((i*.618)%1));
       const dx=d*Math.cos(a),dy=d*Math.sin(a);
       ctx.moveTo(x+dx*.78,y+dy*.78+age*age*8);ctx.lineTo(x+dx,y+dy+age*age*9);
     }
     ctx.stroke();ctx.globalAlpha=1;
   });
   if(!tree.parent.visible)return;
   for(const obj of tree.children){
     const mode=obj.material?.uniforms?.mode?.value;
     if(![1,2,8,9].includes(mode))continue;
     const {position,meta,palette}=obj.geometry.attributes;
     const colors=obj.userData.beadColors??=(mode===9?Array.from({length:position.count},(_,i)=>
       'rgb('+[palette.getX(i),palette.getY(i),palette.getZ(i)].map(x=>Math.round(255*x)).join(',')+')'):[]);
     matrix.multiplyMatrices(view,obj.matrixWorld);
     const stride=mode===1?5:mode===9?2:1;
     ctx.fillStyle=mode===8?'#ffe2a7':mode===2?'#ffebc5':'#b0daff';
     for(let i=0;i<position.count;i+=stride){
       const y=position.getY(i);if(y>reveal*4.8)continue;
       screen(position.getX(i),y,position.getZ(i));
       const seed=meta.getZ(i),size=Math.max(.7,meta.getX(i)*Math.min(width,height)*.085);
       ctx.globalAlpha=(.64+.33*Math.sin(t*(1+seed)+seed*48))*(mode===1?.75:1);
       if(mode===9)ctx.fillStyle=document.body.dataset.theme==='classic'?colors[i]:({ice:'#b6e3ff',rose:'#ffbacc',gold:'#ffda96'}[document.body.dataset.theme]||'#ffda96');
       if(mode===2){
         ctx.fillRect(p.x-size/2,p.y,size,.65);ctx.fillRect(p.x,p.y-size/2,.65,size);
       }else ctx.fillRect(p.x,p.y,size,size);
     }
   }
   ctx.globalAlpha=1;
   for(const parcel of parcels)if(parcel.visible)parcel.traverse(obj=>{
     if(!obj.isLine)return;
     matrix.multiplyMatrices(view,obj.matrixWorld);
     const pos=obj.geometry.attributes.position;
     ctx.beginPath();ctx.strokeStyle='#edcf9e';ctx.lineWidth=.85;
     for(let i=0;i<pos.count;i++){
       screen(pos.getX(i),pos.getY(i),pos.getZ(i));
       if(i===0||(obj.isLineSegments&&i%2===0))ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
     }
     ctx.stroke();
   });
   matrix.multiplyMatrices(view,tip.matrixWorld);screen(0,0,0);
   const r=(.9+.16*Math.sin(t*2))*Math.min(width,height)*.045;
   const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*1.8);
   glow.addColorStop(0,'#fff2ca');glow.addColorStop(.18,'#ffe0a975');glow.addColorStop(1,'#ffe0a900');
   ctx.fillStyle=glow;ctx.fillRect(p.x-r*2,p.y-r*2,4*r,4*r);
   ctx.beginPath();for(let i=0;i<16;i++){
     const a=i*Math.PI/8,d=i%2?.12*r:i%4===0?r:r*.52;
     ctx.lineTo(p.x+d*Math.cos(a),p.y+d*Math.sin(a));
   }ctx.closePath();ctx.fillStyle='#fff7df';ctx.fill();
   for(const card of cards){
     if(!card.visible)continue;
     matrix.multiplyMatrices(view,card.matrixWorld);
     const {width:w,height:h}=card.geometry.parameters;
     screen(-w/2,h/2,0);screen(w/2,h/2,0,q);
     const dx=q.x-p.x,dy=q.y-p.y,size=Math.hypot(dx,dy);
     ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(dy,dx));ctx.drawImage(card.material.map.image,0,0,size,size*h/w);ctx.restore();
   }
 }
 return {resize,render};
}
