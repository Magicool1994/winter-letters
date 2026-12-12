import {PEAK} from './timing.js';
// Screen-space effects live behind the transparent tree, at the same depth as the distant lake.
export function createFireworks({T,scene}) {
  const skyLayer=new T.Group();
  scene.add(skyLayer);
  const cycle=17, starts=[0,1.28,6.92,11.48,13.00], firstLaunch=PEAK-.82;
  const aspect=new T.Vector2(1,1);
  const types=[
    {color:[1,.64,.22],tip:[1,.94,.68],radius:.158,launch:1.23,fall:1.10},
    {color:[.24,.64,1],tip:[.81,.95,1],radius:.128,launch:1.05,fall:.67},
    {color:[1,.32,.56],tip:[1,.81,.84],radius:.142,launch:1.12,fall:.85},
  ];
  // x and y are normalized from the lower-left shore; mobile composition has a different safe area.
  const compositions=[
    [.829,.71,.21,.717,0], [.409,.75,.795,.757,1],
    [.412,.65,.19,.586,2], [.855,.649,.81,.644,0], [.393,.78,.26,.777,2],
  ];
  let seed=887023;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const renderUniform=(value)=>({value});
  // A shared point sprite describes launch dust, three-dimensional burst spokes, delayed
  // satellite sparks and a faint reflection. Each spoke is sampled back along its own flight.
  const vertices=[],motion=[],traits=[];
  function particle(x,y,z,kind,life,trail,noise,mirror) {
    vertices.push(x,y,z);motion.push(kind,life,trail,noise);traits.push(mirror);
  }
  function addSpeck(x,y,z,kind,life,trail,noise) {
    particle(x,y,z,kind,life,trail,noise,0);
    if(rand()<.49||kind===0||kind===3)particle(x,y,z,kind,life,trail,noise,1);
  }
  for(let i=0;i<136;i++){
    const z=1-2*(i+.5)/136, phi=i*2.399963+rand()*.09,r=Math.sqrt(1-z*z);
    const radial=(i%7===0?.55:1)*(.85+.30*rand()), life=.96+.52*rand(), jitter=rand();
    const dx=Math.cos(phi)*r*radial,dy=Math.sin(phi)*r*radial,dz=z*radial;
    for(let j=0;j<32;j++)addSpeck(dx,dy,dz,1,life,(j+jitter*.30)/31,jitter);
    for(let j=0;j<3;j++)addSpeck(dx,dy,dz,2,life,rand(),rand());
  }
  for(let i=0;i<210;i++)addSpeck(rand()-.5,rand()-.5,rand()-.5,0,1,i/209,rand());
  for(let i=0;i<13;i++)addSpeck(rand()-.5,rand()-.5,0,3,1,rand(),rand());
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('motion',new T.Float32BufferAttribute(motion,4));
  geometry.setAttribute('mirror',new T.Float32BufferAttribute(traits,1));
  const vertexShader=`
    precision highp float;
    attribute vec4 motion;attribute float mirror;
    uniform vec2 center,shape,resolution;
    uniform float sec,ignite,yaw,radius,gravity,rotation,mode,alpha,pixelScale;
    uniform vec3 shell,tips;
    varying vec3 dye;varying float intensity,soft,reflected,modeOut;
    vec2 flying(vec3 v,float t){
      float expand=1.09*(1.-exp(-2.35*t));
      float droop=(mode<.5?.196:.111)*gravity*t*t;
      return vec2(v.x*expand+.035*t*t,v.y*expand-droop);
    }
    void main(){
      float kind=motion.x,life=motion.y,trail=motion.z,n=motion.w;
      float age=sec-ignite,bright=0.,size=1.,spread=radius;
      float phase=rotation+position.z*.09;
      vec3 dir=vec3(mat2(cos(phase),-sin(phase),sin(phase),cos(phase))*position.xy,position.z);
      vec2 at=center;
      at.x+=yaw;
      vec2 off=vec2(0.);
      vec3 tint=mix(shell,tips,.23+.45*n);
      soft=.0;modeOut=kind;reflected=mirror;
      if(kind==0.){ // Ascending comet; braking at the apex makes the burst readable.
        float tick=sec-trail*.34, k=clamp(tick/ignite,0.,1.);
        float ascent=1.-pow(1.-k,1.38);
        at.y=mix(.309,center.y,ascent);
        at.x+=(1.-ascent)*(.034*sin(rotation+1.)+.012*sin(k*9.+rotation));
        off=position.xy*.012*trail;
        float heat=1.-trail;
        bright=step(0.,tick)*(1.-smoothstep(ignite-.015,ignite+.08,tick))*(.28+.72*heat*heat);
        size=(1.+3.6*heat*heat*heat)*(1.-.25*abs(position.z));tint=mix(shell,tips,heat);
      } else if(kind==1.){
        float t=max(0.,age-trail*(mode<.5?.69:.33));
        off=flying(dir,t)*spread;
        float coal=clamp(1.-age/(life*(mode<.5?2.8:2.15)),0.,1.);
        bright=step(.013,t)*smoothstep(.0,.11,age)*(1.-smoothstep(life*(mode<.5?1.17:.99),life*(mode<.5?2.23:2.10),age));
        bright*=mix(1.28,.29,trail)*(.72+.32*n)*(.78+.25*max(0.,dir.z));
        float twinkle=(mode<.5?.83:.70)+(mode<.5?.17:.30)*sin(n*61.+age*19.+trail*5.);
        bright*=mix(1.,twinkle,smoothstep(.45,1.6,age));
        size=(1.64+2.1*(1.-trail)*coal+1.12*n)*(.86+coal*.19);
        tint=mix(shell*.90,tips,clamp(.08+.48*coal+.17*(1.-trail)+.30*n,0.,1.));
        if(mode<.5)tint=mix(vec3(1.,.47,.11),tint,coal*.73+.22);
        if(mode>.5&&mode<1.5)tint=mix(shell,tips,.16+.49*coal*(1.-trail)+.11*n);
      } else if(kind==2.){ // Cracking stars ignite a little beyond the original chrysanthemum.
        float crack=.68+.62*trail+.19*n,dt=age-crack;
        vec2 secondary=vec2(cos(n*166.),sin(n*166.))*.17*(1.-exp(-3.*max(0.,dt)));
        off=(flying(dir,max(0.,age))+secondary)*spread;
        bright=step(0.,dt)*exp(-3.7*max(0.,dt))*(.58+.42*sin(dt*30.+n*11.))*(.54+.70*n);
        tint=mix(shell,tips,.81);size=2.3+2.7*n;
      } else { // A short local ignition bloom; the sky never flashes as a full frame.
        off=position.xy*.008;
        bright=step(0.,age)*exp(-max(0.,age)*6.8)*(.13+.18*n);
        size=(25.+36.*n)*min(1.4,max(.72,resolution.y/760.));tint=mix(shell,tips,.69);soft=1.;
      }
      at+=off*shape;
      if(mirror>.5){
        float depth=max(0.,at.y-.307);
        at.y=.304-depth*.47;
        at.x+=shape.x*(.0025+.013*depth)*sin(at.y*131.+n*2.+sec*3.);
        bright*=.25*(.40+.60*pow(.5+.5*sin(at.y*930.+sec*.78),2.));
        size*=1.28;
      } else {
        bright*=smoothstep(.316,.399,at.y);
      }
      intensity=bright*alpha;
      dye=tint;
      gl_Position=vec4(at*2.-1.,.99994,1.);
      gl_PointSize=bright<.0005?1.:clamp(size*pixelScale,1.,125.);
    }`;
  const fragmentShader=`
    precision mediump float;
    varying vec3 dye;varying float intensity,soft,reflected,modeOut;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      if(reflected>.5)p.y*=1.67;
      float d=dot(p,p);if(d>1.||intensity<.0005)discard;
      float a=mix(exp(-3.0*d)*(1.-smoothstep(.65,1.,d)),exp(-4.3*d)*(1.-smoothstep(.45,1.,d)),soft);
      gl_FragColor=vec4(dye,a*intensity);
    }`;
  // Local atmospheric bloom and a streak of reflected light along the water.
  const haloGeometry=new T.PlaneGeometry(2,2);
  const haloVertex=`
    varying vec2 local;uniform vec2 center,shape;uniform float yaw,radius,water;
    void main(){
      local=position.xy;vec2 focus=center+vec2(yaw,0.);
      vec2 ext=vec2(radius*1.8)*shape;
      if(water>.5){focus.y=.22;ext=vec2(radius*.92*shape.x,.085);}
      gl_Position=vec4((focus+local*ext)*2.-1.,.99995,1.);
    }`;
  const haloFragment=`
    varying vec2 local;uniform vec3 shell;uniform float sec,ignite,alpha,water;
    void main(){
      float t=sec-ignite,r=dot(local,local);
      float light=exp(-max(t,0.)*2.8)*.48+.15*exp(-max(t-.48,0.)*1.6);
      light*=smoothstep(-.035,.022,t)*(1.-smoothstep(2.0,2.7,t));
      float mask=exp(-r*4.5)*(1.-smoothstep(.35,1.,r));
      if(water>.5){float waves=.5+.5*sin(local.y*137.+sin(local.x*11.+sec)*.65+sec*.64);
        mask=exp(-local.x*local.x*5.)*pow(waves,6.)*(1.-smoothstep(.23,1.,r))*.53;}
      gl_FragColor=vec4(shell,light*mask*alpha);
    }`;
  const groups=[];
  function slot(){
    const u={center:renderUniform(new T.Vector2()),shape:renderUniform(aspect),resolution:renderUniform(new T.Vector2()),
      sec:renderUniform(0),ignite:renderUniform(1),yaw:renderUniform(0),radius:renderUniform(0),gravity:renderUniform(0),rotation:renderUniform(0),
      mode:renderUniform(0),alpha:renderUniform(1),pixelScale:renderUniform(1),shell:renderUniform(new T.Vector3()),tips:renderUniform(new T.Vector3())};
    const g=new T.Group();skyLayer.add(g);
    const base={transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false};
    const p=new T.Points(geometry,new T.ShaderMaterial({...base,uniforms:u,vertexShader,fragmentShader}));
    p.frustumCulled=false;p.renderOrder=-60;g.add(p);
    for(const water of [0,1]){
      const q=new T.Mesh(haloGeometry,new T.ShaderMaterial({...base,uniforms:{...u,water:renderUniform(water)},vertexShader:haloVertex,fragmentShader:haloFragment}));
      q.frustumCulled=false;q.renderOrder=-61;g.add(q);
    }
    g.visible=false;return {g,u}
  }
  const custom=[];
  let launchId=0,lastAge=-1;
  function launch(x,y,age=lastAge){
    if(!Number.isFinite(x)||!Number.isFinite(y)||age<0)return;
    const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
    custom.push({x:clamp(x,.08,.92),y:clamp(1-y,.44,.84),id:launchId++,start:age});
    if(custom.length>5)custom.shift()
  }
  function update(t,{age,camera,reducedMotion=false,reading=false,ending=false}={}){
    if(!Number.isFinite(age))age=t;
    if(age<lastAge-.15)custom.length=0;
    lastAge=age;
    skyLayer.visible=!reducedMotion;
    if(reducedMotion)return;
    const w=innerWidth,h=innerHeight,small=w<700||w/h<.84;
    const short=Math.min(w,h),dpr=(document.querySelector('#stage canvas')?.width||w)/Math.max(1,w);
    aspect.set(short/w,short/h);
    const yaw=camera?Math.sin(Math.atan2(camera.position.x,camera.position.z))*.012:0;
    const events=[];
    for(let i=0;!ending&&i<starts.length;i++){
      const elapsed=age-firstLaunch-starts[i];if(elapsed<0)continue;
      const turn=Math.floor(elapsed/cycle),sec=elapsed-turn*cycle;
      if(sec>4.45)continue;
      const ref=compositions[i],type=ref[4],x=(small?ref[2]:ref[0]),y=(small?ref[3]:ref[1]);
      events.push({sec,x,y,type,rotation:i*1.3+turn*2.399,size:i===0?1.06:1});
    }
    for(let i=custom.length-1;i>=0;i--){
      const c=custom[i],sec=age-c.start;
      if(sec>4.5){custom.splice(i,1);continue}
      events.push({sec,x:c.x,y:c.y,type:c.id%3,rotation:c.id*1.53,size:1.04});
    }
    for(let i=groups.length;i<events.length;i++)groups.push(slot());
    groups.forEach(({g,u},i)=>{
      const e=events[i];g.visible=!!e;if(!e)return;
      const s=types[e.type];u.center.value.set(e.x,e.y);u.resolution.value.set(w,h);
      u.sec.value=e.sec;u.yaw.value=yaw;u.ignite.value=s.launch;u.radius.value=s.radius*e.size*(small?1.02:1);
      u.rotation.value=e.rotation;u.mode.value=e.type;u.gravity.value=s.fall;
      u.alpha.value=reading?.25:1;u.pixelScale.value=Math.min(2,dpr)*Math.max(.76,Math.min(1.32,short/760));
      u.shell.value.fromArray(s.color);u.tips.value.fromArray(s.tip);
    });
  }
  return {update,launch};
}
