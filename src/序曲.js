// Round the turn at the waterline. The light, filament and GPU dust must
// all sample the same curve even when opposite ends span the turn.
export function starPath(out,f,offset=0){
 const bend=Math.max(0,.042-Math.abs(f));
 const u=Math.min(1,Math.max(0,f)+bend*bend/.168),down=Math.max(0,u-f);
 const a=.91+down*9.9-u*29.2168+.12*Math.sin(u*9.5)+offset;
 const b=Math.min(1,u/.29);
 const r=(1.97*(1-u)**.88+.036+down*3.8)*(.76+.24*b*b*(3-2*b));
 const y=.42+down*9+.15*Math.sin(down*12)+u*4.28+.072*Math.sin(a+.45)*(1-u);
 return out.set(Math.cos(a)*r,y,Math.sin(a)*r)
}

// A constellation is already crossing the camera at t=0. It closes into a
// helix, shedding motes in world space, then discharges from the tree tip.
export function overture(T,scene,tree) {
 const clock={value:0},accent={value:new T.Vector3()},px={value:1};
 const group=new T.Group();tree.add(group);
 let seed=971;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const geo=new T.BufferGeometry(),points=[],traits=[];
 for(let i=0;i<14400;i++){
   const mode=i<7400?0:i<10000?1:i<13000?2:3;
   points.push(rand(),rand(),rand());traits.push(mode,rand(),rand())
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('traits',new T.Float32BufferAttribute(traits,3));
 const mat=new T.ShaderMaterial({
  uniforms:{clock,accent,px},blending:T.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true,
  vertexShader:`
   uniform float clock,px;
   uniform vec3 accent;
   attribute vec3 traits;
   varying vec3 tint;
   varying float light,flare;
   vec3 path(float f) {
    float bend=max(0.,.042-abs(f));
    float u=min(1.,max(0.,f)+bend*bend/.168),down=max(0.,u-f);
    float a=.91+down*9.9-u*29.2168+.12*sin(u*9.5);
    float r=1.97*pow(max(0.,1.-u),.88)+.036+down*3.8;
    float y=.42+down*9.+.15*sin(down*12.)+u*4.28+.072*sin(a+.45)*(1.-u);
    vec3 pos=vec3(cos(a)*r,y,sin(a)*r);
    pos.xz*=.76+.24*smoothstep(.0,.29,u);
    return pos;
   }
   void main(){
    float n=position.x,b=position.y,c=position.z,k=traits.y,v=traits.z;
    float t=clock,mode=traits.x;
    float f=(t-.23)/2.17;
    vec3 p;
    float radius=.022,alpha=1.;
    flare=0.;
    tint=mix(accent*vec3(1.,.86,.73),vec3(1.,.985,.92),pow(b,3.));
    if(mode==0.){
     float lag=pow(n,1.5)*.45;
     float s=f-lag;
     p=path(s);
     float width=.003+lag*(.028+pow(c,6.)*.65);
     vec3 jitter=vec3(sin(v*108.),cos(k*82.),sin(c*96.));
     p+=jitter*width*(1.+lag);
     p.y-=lag*lag*k;
     radius=.011+.026*pow(b,3.)+.12*pow(k,50.);
     alpha=smoothstep(-.28,-.14,s)*(.36+.64*b)*(1.-smoothstep(.18,.45,lag))*(1.-smoothstep(1.,1.06,s));
     if(c<.17){p.y=-.07-p.y*.21+.013*sin(t*10.+b*57.);alpha*=.22;}
     if(k>.979)flare=1.;
    }else if(mode==1.){
     // Wide ribbons of ice lifted off the lake, rising into the lens.
     float a=b*6.28319+t*(.5+v),r=(.55+2.5*c)*(1.+.45*t);
     p=vec3(r*cos(a),.035+k*.10+pow(n,5.)*(.24+t*1.8),r*sin(a));
     alpha=(.2+.7*k)*(1.-smoothstep(.15,1.65,t));
     tint=mix(accent,vec3(.5,.78,1.),v);
     radius=.013+.085*pow(v,8.);
    }else if(mode==2.){
     float age=max(0.,t-2.39);
     float a=b*6.28319,z=2.*k-1.;
     vec3 d=vec3(cos(a)*sqrt(1.-z*z),sin(a)*sqrt(1.-z*z),z);
     float travel=(1.-exp(-age*2.75))*(.36+v*2.84);
     p=vec3(0.,4.69-age*age*.65,0.)+d*travel;
     radius=.018+.072*pow(c,6.);
     alpha=smoothstep(0.,.12,age)*(1.-smoothstep(.22,1.34,age))*(.35+.6*sin(13.*t+v*190.));
     flare=step(.9,c);
    }else{
     // Out-of-focus foreground flecks pass the lens during the pull-back.
     float a=v*6.28319,r=.2+4.*b;
     p=vec3(r*cos(a),1.7+r*sin(a)+t*.4,1.+8.*c+t*2.1);
     radius=.017+.10*pow(k,5.);
     alpha=(.14+.6*n)*(1.-smoothstep(.14,1.32,t));
     flare=step(.90,n);
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    light=max(0.,alpha)*smoothstep(.3,1.4,-mv.z);
    gl_PointSize=light<.003?1.:clamp(radius*px/max(.1,-mv.z),1.,78.);
   }`,
   fragmentShader:`varying vec3 tint;varying float light,flare;
   void main(){
    vec2 p=2.*gl_PointCoord-1.;float d=dot(p,p);if(d>1.||light<.002)discard;
    float a=.86*exp(-5.*d)+.14*(1.-d);
    if(flare>.5)a+=.9*(exp(-abs(p.x)*28.)+exp(-abs(p.y)*28.))*(1.-d);
    gl_FragColor=vec4(tint,a*light);
   }`
 });
 const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;cloud.renderOrder=16;group.add(cloud);
 // Two continuous filaments keep the high-speed streak unbroken on large screens.
 const dust=new T.Group(),point=new T.Vector3();tree.add(dust);
 for(let j=0;j<2;j++){
  const g=new T.BufferGeometry(),path=new Float32Array(1200*3),colors=new Float32Array(path.length);
  g.setAttribute('position',new T.BufferAttribute(path,3));g.setAttribute('color',new T.BufferAttribute(colors,3));
  const line=new T.Line(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}));
  line.renderOrder=17;line.frustumCulled=false;dust.add(line)
 }
 function update(t,camera,renderer,color){
  group.visible=dust.visible=t<3.95;
  if(!group.visible)return;
  accent.value.copy(color);clock.value=t;px.value=renderer.domElement.height*.5*camera.projectionMatrix.elements[5];
  dust.children.forEach((line,j)=>{
   const {position:p,color:c}=line.geometry.attributes;
   for(let i=0;i<p.count;i++){
    const lag=.38*i/p.count,f=(t-.23)/2.17-lag;
    starPath(point,f,j*.08*Math.sin(i*.012));
    p.setXYZ(i,point.x,point.y+j*.024,point.z);
    const v=Math.min(1,Math.max(0,(f+.28)/.14))*(f>1?0:1)*(1-lag/.38)**2*(1-.60*j);
    c.setXYZ(i,v*color.x,v*color.y,v*color.z);
   }
   c.needsUpdate=p.needsUpdate=true;
  });
 }
 return update
}
