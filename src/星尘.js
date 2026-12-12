import {starPath} from './序曲.js';
import {hangOrnaments} from './挂饰.js';
// A winter landscape in four planes: upper atmosphere, mountains, lake, then crystal branches.
// Coordinates are in tree space. A single time source drives every particle and its reflection.
export function createDream({T,scene,world,tree}) {
  const TAU=Math.PI*2, sin=Math.sin, cos=Math.cos;
  let seed=0x7712026;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const span=(a,b)=>a+(b-a)*random();
  const norm=()=>random()+random()+random()-1.5;
  const time={value:0}, reveal={value:1}, energy={value:0};
  const intro={value:6},festive={value:0},tint={value:new T.Vector3(1,.80,.65)}, px={value:680}, heading={value:0}, screen={value:new T.Vector2(1280,720)};
  // The sky plane is opaque and drawn first. Additive particles can then illuminate the same framebuffer.
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:{intro,accent:tint,clock:time,view:screen,yaw:heading},
    vertexShader:`varying vec2 uvv;void main(){uvv=uv;gl_Position=vec4(position.xy,0.99999,1.);}`,
    fragmentShader:`
      precision highp float;
      varying vec2 uvv;uniform float clock,yaw,intro;uniform vec3 accent;uniform vec2 view;
      float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float ridge(float x,float k){
        float h=.49*sin(x*4.8+k)+.34*(1.-2.*abs(sin(x*11.3-k+.39*sin(x*7.1))))+.15*(1.-2.*abs(sin(33.3*x+2.1*k)))+.073*sin(77.*x+k)+.034*sin(155.*x)+.013*sin(379.*x);
        return h;
      }
      vec3 aurora(vec2 p){
        float x=p.x,t=clock*.075;
        vec3 col=vec3(0.);
        for(int i=0;i<4;i++){
          float k=float(i),w=x+.034*k;
          float arch=.714+.049*k+.075*sin(3.5*w+.3*sin(t)+.37*k)+.046*sin(w*7.5-.23*t+.49*k)+.019*sin(w*12.+k*.8+t*.2);
          float d=p.y-arch;
          float fold=.78+.22*sin(8.8*w+sin(w*16.+.3*t)+k);
          float ray=.56+.38*noise(vec2(w*103.+sin(w*11.+t)*2.4,k*13.+t*.38))+.12*noise(vec2(w*364.+t,k));
          float gauze=exp(-max(0.,d)*(18.-k*2.7))*exp(-max(0.,-d)*(66.-k*4.))*ray;
          float edge=exp(-abs(d)*126.);
          float green=.5+.5*sin(w*4.4+.65*k+.16*t);
          vec3 dye=mix(vec3(.43,.21,.62),vec3(.025,.70,.52),green);
          dye=mix(dye,vec3(.25,.23,.48),smoothstep(.015,.12,d)*.60);
          col+=dye*(.30*gauze+.075*edge*fold)*fold;
        }
        return col;
      }
      float stars(vec2 p,float cells,float threshold){
        vec2 q=p*cells, i=floor(q), f=fract(q)-.5;
        float v=hash(i),s=step(threshold,v);
        f-=vec2(hash(i+31.),hash(i+46.))*.66-.33;
        float rad=length(f),aa=max(.012,cells/view.y);
        return s*(1.-smoothstep(.009,.018+aa,rad))*(.19+.60*hash(i+9.))*(.86+.14*sin(clock*.63+v*85.));
      }
      void main(){
        vec2 uv=uvv;float aspect=view.x/view.y;
        vec2 p=vec2((uv.x-.5)*aspect+.5+yaw*.05,uv.y);
        float horizon=.305;
        vec3 color=mix(vec3(.045,.079,.139),vec3(.009,.018,.057),smoothstep(horizon,1.,p.y));
        float milky=exp(-pow((p.y-.70-.24*p.x)*5.1,2.));
        color+=vec3(.019,.020,.051)*milky*noise(p*vec2(10.,18.));
        color+=aurora(p)*.69; color+=max(0.,accent.b-.54)*vec3(accent.r*.09,.015,.084)*p.y;
        color+=vec3(.73,.81,1.)*(stars(p,64.,.946)*.66+stars(p+2.1,116.,.97)*.31);
        float farR=horizon+.044+.068*ridge(p.x,1.04),midR=horizon+.013+.036*ridge(p.x+3.1,3.32);
        float slope=(farR-(horizon+.044+.068*ridge(p.x-.0015,1.04)))*190.;
        vec3 rock=mix(vec3(.061,.10,.151),vec3(.136,.207,.267),clamp(slope*3.+.53,0.,1.));
        rock+=vec3(.083,.12,.15)*(1.-smoothstep(.0,.014,abs(p.y-farR)))*clamp(slope*3.+.54,0.,1.);
        float cut=max(0.,farR-p.y);
        float couloir=noise(vec2(p.x*185.+cut*148.,p.y*33.));
        rock+=vec3(.092,.113,.145)*(couloir-.36)*exp(-cut*24.);
        rock+=vec3(.10,.13,.16)*(1.-smoothstep(.0005,.0025,cut))*(.45+.55*couloir);
        color=mix(color,rock,1.-smoothstep(farR-.002,farR+.0005,p.y));
        color=mix(color,vec3(.036,.071,.116),1.-smoothstep(midR-.0015,midR+.001,p.y));
        // Individual spruce silhouettes along the distant moraine.
        float q=p.x*230.,id=floor(q),peak=hash(vec2(id,3.));
        float forest=horizon+.003+.006*ridge(p.x*3.,.3)+(.002+.010*peak)*(1.-abs(fract(q)-.5)*2.);
        color=mix(color,vec3(.023,.053,.078),1.-smoothstep(forest-.0005,forest+.0017,p.y));
        if(p.y<horizon){
          float depth=(horizon-p.y)/horizon;
          float ripple=noise(vec2(p.x*(75.-45.*depth),p.y*360.-clock*.29))-.5;
          float warp=.011*sin(p.y*105.+clock*.48)+ripple*.035;
          vec2 reflected=vec2(p.x+warp,2.*horizon-p.y+.025+.12*depth+ripple*.011);
          vec3 water=mix(vec3(.048,.090,.134),vec3(.016,.036,.073),depth);
          water+=aurora(reflected)*(.22+.60*depth);
          float light=exp(-pow((p.x-.55)*2.9,2.))*(.5+.5*noise(vec2(p.x*4.,p.y*22.)));
          float slices=pow(smoothstep(.42,.92,noise(vec2(p.x*(90.-depth*45.),p.y*420.-clock*.31))),3.);
          water+=vec3(.10,.16,.22)*light*slices*(1.-.40*depth);
          water+=vec3(.032,.062,.086)*(1.-smoothstep(.0,.25,abs(p.x-.6+warp)))*slices;
          float flash=exp(-abs(intro-2.4)*3.5);
          float gleam=exp(-abs(p.x-.5)*13.)*(.04+.47*slices)*exp(-depth*3.);
          color=water+accent*gleam*(.48+flash+.66*exp(-intro*2.))+vec3(.035,.058,.075)*exp(-depth*42.);
        }
        float v=length((uv-.5)*vec2(.82,.64));color*=1.-.64*v*v;
        color+=(hash(gl_FragCoord.xy)-.5)*.006;
        gl_FragColor=vec4(max(color,vec3(0.)),1.);
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky);
  function cloud(){return {positions:[],meta:[],palette:[]}}
  function push(buf,x,y,z,size,brightness,cold,warm,seedValue=random(),accent=0){
    buf.positions.push(x,y,z);buf.meta.push(size,brightness,seedValue);
    buf.palette.push(cold,warm,accent);
  }
  const commonUniforms={intro,festive,clock:time,progress:reveal,pulse:energy,accent:tint,pixels:px};
  function makeCloud(buf,parent,mode,priority){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(buf.positions,3));
    geo.setAttribute('meta',new T.Float32BufferAttribute(buf.meta,3));
    geo.setAttribute('palette',new T.Float32BufferAttribute(buf.palette,3));
    const u={...commonUniforms,mode:{value:mode}};
    const mat=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
      vertexShader:`attribute vec3 meta,palette;uniform float clock,progress,pulse,pixels,mode,festive,intro;uniform vec3 accent;
      varying float shine,alive,kind,randv;varying vec3 dye;
      void main(){vec3 p=position;randv=meta.z;
        float h=clamp((p.y-.21)/4.3,0.,1.);float unveiled=smoothstep(h-.05,h+.035,progress*1.035);
        float tw=.78+.22*sin(meta.z*93.+clock*(.64+.83*meta.z));if(mode==1.||mode==2.||mode==8.||mode==9.){
          float beat=.5+.5*sin(clock*(1.7+meta.z*1.5)+meta.z*83.+p.y*3.);
          tw=.54+.38*beat+1.25*pow(beat,8.);
        }
        float sweep=exp(-abs((1.-h)*.84+2.39-intro)*14.);float ignition=exp(-abs(progress-h)*24.)*(1.-smoothstep(.94,1.,progress));
        alive=unveiled;kind=mode;
        if(mode==1.||mode==2.||mode==5.||mode==8.){ // diffusion into a branch as the writing star passes
          float forming=1.-unveiled;
          p.xz+=vec2(cos(meta.z*42.+clock),sin(meta.z*42.+clock))*.40*forming;
          p.y-=forming*.17;
          // A gift lifts individual branch tips into a halo around the photographs.
          float swell=pulse*(.17+.30*meta.z)*(1.-.56*h);
          float twist=swell*(.33+.47*meta.z);
          p.xz=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*p.xz*(1.+swell);
          p.y+=pulse*(.08+.17*meta.z)*sin(8.*h+meta.z*2.);
          p.xz+=.012*vec2(sin(clock*.39+12.*h),cos(clock*.35+14.*h))*(.28+h);
        }
        if(mode==3.){alive=1.;p.x+=sin(clock*.16+meta.z*30.)*.14;p.y=mod(position.y+10.-clock*(.10+meta.z*.13),9.)-2.;p.z+=sin(clock*.13+meta.z*12.)*.1;}
        if(mode==4.){alive=.36+.64*progress;p.y+=.013*sin(clock*.45+meta.z*35.);}
        if(mode==7.){
          // Each packet is one travelling light: a sharp leading pearl fades into a loose wake.
          float behind=position.x, path=position.z, streamTime=mod(clock*.061+path*.47-behind*.046+2.,1.);
          float az=streamTime*13.8+path*2.55+.4,rad=(1.-streamTime)*1.75+.14+.23*sin(streamTime*3.14159);
          vec3 head=vec3(cos(az)*rad,.27+streamTime*4.40,sin(az)*rad);
          vec3 scatter=vec3(sin(meta.z*83.),cos(meta.z*46.),sin(meta.z*111.))*behind*behind*.085;
          p=head+scatter;alive=progress*smoothstep(.0,.045,streamTime)*(1.-smoothstep(.92,1.,streamTime));
          tw*=1.-.66*behind;
        }
        if(mode==6.){alive=unveiled;p.y=-.24*position.y-.105;p.x+=.068*sin(15.*p.y+clock*.8+meta.z*5.);tw*=.62+.38*sin(meta.z*120.+clock*.7);}
        if(mode==1.||mode==2.||mode==5.||mode==8.||mode==9.){
          float lift=1.-smoothstep(-.09,.28,progress-h);
          float a=lift*(.51+meta.z*1.72);
          p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz*(1.+lift*.49);
          p.y+=lift*(.12+.45*meta.z);
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
        float sz=meta.x*pixels/max(.1,-mv.z);gl_PointSize=clamp(sz,1.,100.);
        vec3 sil=mix(vec3(.31,.52,.64),vec3(.81,.91,1.),palette.x);
        dye=mix(sil,accent,palette.y);dye=mix(dye,vec3(.98,.99,1.),palette.z);
        shine=meta.y*tw*(1.+pulse*.17+ignition*.58);
        if(mode==1.||mode==2.||mode==8.){
          // Distant needles stay blue and subdued. Foreground points retain their individual edges.
          float axisZ=(modelViewMatrix*vec4(0.,p.y,0.,1.)).z;
          float nearSide=smoothstep(-.55,.66,(mv.z-axisZ)/max(.20,1.65*(1.-h)));
          dye=mix(dye,accent,smoothstep(.62,.93,meta.z)*.94);shine*=mix(.18,.86,nearSide)*(1.-.24*smoothstep(.68,1.,h));
          dye=mix(dye*vec3(.72,.85,.99),dye,nearSide);
        }
        if(mode==8.){
          float w=fract(clock*.12-h*1.4+.21);
          float glint=exp(-pow((w-.5)*10.,2.));
          shine*=.64+.76*glint;
        }
        if(mode==9.){
          dye=mix(mix(accent*vec3(1.,.64,.55),mix(accent,vec3(1.),.38),palette.g),palette,festive);
          float depth=(mv.z-(modelViewMatrix*vec4(0.,p.y,0.,1.)).z)/max(.2,1.7*(1.-h));
          float rhythm=dot(palette,vec3(1.1,.64,.32));
          float glow=.5+.5*sin(clock*(1.5+rhythm)+meta.z*14.);
          shine=meta.y*(.31+.35*glow*glow)*(1.+.64*festive)*smoothstep(-1.25,.42,depth);
        }
        if(mode!=3.&&mode!=4.){
          dye=mix(dye,accent,min(1.,sweep+.42*ignition));
          shine*=1.+sweep*2.6+ignition*.45;
        }
        if(mode==6.){shine*=.19;dye*=vec3(.66,.85,.99);}
      }`,
      fragmentShader:`varying float shine,alive,kind,randv;varying vec3 dye;
      void main(){vec2 p=(gl_PointCoord-.5)*2.;float d=dot(p,p);if(d>1.)discard;
        float a=exp(-d*5.2)*(.6+.4*(1.-d));
        if(kind==1.||kind==8.){
          float r=sqrt(d),aa=clamp(fwidth(r)*.58,.07,.30);
          float core=1.-smoothstep(.48-aa,.48+aa,r);
          a=.94*core+.10*exp(-4.8*d);
        }
        if(kind==2.){float beam=exp(-abs(p.x)*37.)*exp(-abs(p.y)*4.)+exp(-abs(p.y)*37.)*exp(-abs(p.x)*4.);a=.60*exp(-d*30.)+.25*exp(-d*4.2)+beam*.54;}
        if(kind==3.)a=exp(-d*3.8);
        if(kind==5.)a=exp(-d*3.0)*.60;
        gl_FragColor=vec4(dye,min(1.,a*shine*alive));
      }`
    });
    const obj=new T.Points(geo,mat);obj.frustumCulled=false;obj.renderOrder=priority;parent.add(obj);return obj
  }
  const chain=cloud(),body=cloud(),cores=cloud(),gauze=cloud(),silver=cloud(),foot=cloud(),snow=cloud(),mirror=cloud();
  const radiusAt=h=>1.73*(1-h)**.86+.025;
  // Build boughs, secondary twigs and needles directly from particles. Air between branches
  // preserves each tier when the camera circles all the way around the tree.
  const tiers=15;
  for(let layer=0;layer<tiers;layer++){
    const h=layer/tiers, yy=.43+4.06*h, radial=radiusAt(h);
    const count=Math.floor(13*(1-h)**.62+6);
    for(let j=0;j<count;j++){
      const a=TAU*(j+span(-.12,.12))/count+layer*2.399963;
      const len=radial*span(.87,1.03),drop=span(.15,.24)*(1-h)+.028;
      const c=cos(a),s=sin(a), shade=random(),tipLift=span(-.065,.114), boughY=yy+span(-.045,.045);
      const buds=Math.round(22*(1-h)**.48+7);
      for(let k=0;k<buds;k++){
        const t=(k+.48)/buds,r=len*(.06+.94*t);
        const by=boughY+.14*(1-h)*(1-t)-drop*sin(Math.PI*.80*t)+(.08+tipLift)*t**2;
        const twig=(.19*(1-h)+.046)*(.33+.72*sin(Math.PI*t*.94));
        const side=k%2===0?1:-1, grains=Math.round(2+3*sin(t*Math.PI));
        for(let u=0;u<grains;u++){
          const f=(u+span(.28,.72))/grains,rw=r+twig*f*.8,wing=side*twig*f;
          const x=c*rw-s*wing+norm()*.009,z=s*rw+c*wing+norm()*.009;
          const y=by+twig*f*(.31+shade*.09)+norm()*.009;
          const edge=.18+.45*f+.37*t;
          const warm=shade>.83?span(.30,.72):span(.02,.12);
          // Small dark grains describe the skeleton; only a fraction carry frost or catch a specular glint.
          const pearl=random(),size=pearl<.72?span(.014,.032):pearl<.96?span(.036,.056):span(.060,.083);
          const brightness=pearl<.72?span(.24,.49):span(.52,.95);
          push(body,x,y,z,size,brightness*(.57+.55*edge),span(.24,.83),warm);
          if(u===grains-1&&k%7===0){
            push(silver,x,y,z,span(.047,.082),span(.60,.98),.94,span(.19,.57));
            if(random()<.09)push(cores,x,y,z,span(.13,.20),.64,.97,.40,random(),.30);
          }
        }
      }
    }
  }
  // A sparse central leader links the top whorls to the finial; each side shoot has a different pitch.
  for(let shoot=0;shoot<34;shoot++){
    const f=shoot/34,a=shoot*2.39996,rootY=3.08+1.5*f,r=(1-f)**1.15*.39;
    for(let j=0;j<19;j++){
      const q=(j+random())/19,spread=.018+.013*q;
      const x=cos(a)*q*r+norm()*spread,z=sin(a)*q*r+norm()*spread;
      push(body,x,rootY+.12*q**1.35+norm()*.017,z,span(.017,.043),span(.40,.75),span(.44,.9),.26);
    }
  }
  // Two tight threads catch and cross the light on one graceful, tilted spiral.
  function swirl(f,phase=0,offset=0){
    const a=-f*TAU*4.65+.91+phase+sin(f*9.5)*.12;
    const r=radiusAt(f)*1.045+offset+.014*sin(a*4.5);
    return [cos(a)*r,.42+f*4.18+.072*sin(a+.45)*(1-f),sin(a)*r]
  }
  // Integrate a constant distance along the helix. Beads near the tip stay separated on screen.
  let strandIndex=0;
  for(let f=.001;f<1;){
    const p=swirl(f),r=radiusAt(f),size=strandIndex%6===0?.071:span(.032,.056);
    push(chain,...p,size,span(.75,1.12),span(.64,.94),span(.65,.96));
    if(strandIndex%3===0){const secondary=swirl(f,.08+.043*sin(f*28.),.031);push(chain,...secondary,.029,.50,.89,.47)}
    if(strandIndex%7===0){push(mirror,...p,span(.066,.12),span(.37,.74),.78,.55)}
    if(strandIndex%18===0){push(cores,...p,span(.16,.23),span(.52,.77),.88,.70,random(),.30);push(gauze,...p,.18,.058,.82,.72)}
    f+=span(.045,.064)/Math.hypot(r*TAU*4.65,4.18);
    strandIndex++;
  }
  // Tiny pendant lights read at several distances: a warm corona, bright pearl, then a pin sharp flare.
  for(let i=0;i<64;i++){
    const h=1-Math.sqrt(random())*.96,a=TAU*(i*.61803399+span(-.022,.022)),r=radiusAt(h)*span(.86,1.03);
    const x=r*cos(a),y=.36+4.13*h,z=r*sin(a),s=span(.068,.155);
    push(cores,x,y,z,s*1.65,span(.66,1.),.60,.98,random(),.07);
    push(gauze,x,y,z,s*3.1,.115,.38,.98);
    push(silver,x,y,z,s*.48,.87,.46,.94);
  }
  hangOrnaments({push,cloud,radiusAt,makeCloud,tree,random});
  // A thin veil of motes above the branch tips softens the outline, while retaining the bough silhouette.
  for(let i=0;i<730;i++){
    const h=1-Math.sqrt(random()),a=random()*TAU,r=radiusAt(h)*span(.32,1.07);
    push(body,r*cos(a),.39+4.20*h,r*sin(a),span(.014,.060),span(.2,.73),.72,span(.05,.33));
  }
  // Reflected pinpricks and elongated brush marks break the base into crystal on the lake.
  for(let i=0;i<2700;i++){
    const a=random()*TAU,r=i<1400?span(.25,2.5):span(1.69,2.8);
    const shape=i%5===0?1+.09*sin(a*3.+.7):1;
    push(foot,r*cos(a)*shape,-.015+span(-.016,.016),r*sin(a),span(.012,.055),span(.085,.44)*Math.exp(-Math.max(0,r-1.75)*1.5),.72,span(.08,.64));
  }
  for(let i=0;i<1100;i++){
    const a=TAU*random(),r=1.61+.52*(a/TAU)+.12*sin(2*a);
    push(foot,r*cos(a)+norm()*.023,.028,r*sin(a)+norm()*.023,span(.025,.052),span(.14,.55),.78,.53)
  }
  for(let i=0;i<460;i++)push(snow,span(-10,10),span(-2,7),span(-11,9),span(.008,.05),span(.14,.62),span(.45,.91),span(.05,.32));
  const tracers=cloud();
  for(let strand=0;strand<2;strand++)for(let i=0;i<154;i++){
    const lag=i/153;
    push(tracers,lag,0,strand,span(.022,.055)*(1.-.6*lag),span(.35,.8),.8,strand?.48:.94);
  }
  makeCloud(tracers,tree,7,8);makeCloud(chain,tree,8,7);
  makeCloud(body,tree,1,5);makeCloud(gauze,tree,5,4);makeCloud(silver,tree,1,6);makeCloud(cores,tree,2,7);
  makeCloud(snow,world,3,9);makeCloud(foot,world,4,1);makeCloud(mirror,tree,6,0);
  // Authored diffraction profile on a billboard; it also becomes the pen that reveals the tree.
  const star=new T.Group();tree.add(star);
  const breath={value:0},impact={value:0};
  const starMat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,toneMapped:false,blending:T.AdditiveBlending,
    uniforms:{clock:time,accent:tint,pulse:energy,breath,impact},
    vertexShader:`varying vec2 tex;void main(){tex=uv;vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);center.xy+=position.xy*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*center;}`,
    fragmentShader:`varying vec2 tex;uniform float clock,pulse,breath,impact;uniform vec3 accent;
    void main(){vec2 q=(tex-.5)*2.;float r=length(q);
      if(r>=.98)discard;
      float falloff=1.-smoothstep(.54,.98,r);
      float ang=atan(q.y,q.x);
      float halo=.32*exp(-r*5.)+.80*exp(-r*15.);
      float anamorphic=exp(-abs(q.y)*240.)*exp(-abs(q.x)*4.);
      halo+=(.63+impact)*anamorphic+.23*exp(-abs(q.y)*35.)*exp(-abs(q.x)*5.);
      float cross=exp(-abs(q.x)*104.)*exp(-abs(q.y)*4.9)+exp(-abs(q.y)*112.)*exp(-abs(q.x)*5.6);
      vec2 diag=vec2(q.x+q.y,q.y-q.x)*.707;
      cross+=.42*(exp(-abs(diag.x)*130.)*exp(-abs(diag.y)*9.)+exp(-abs(diag.y)*130.)*exp(-abs(diag.x)*9.));
      float diamond=abs(q.x)+abs(q.y);float core=1.-smoothstep(.045,.097,diamond);
      float rays=pow(abs(cos(ang*3.+clock*.27)),36.)*exp(-r*6.5)*(.38+.58*breath);
      vec3 col=mix(accent,vec3(.98,.99,1.),.23+core*.77);
      gl_FragColor=vec4(col,clamp((halo+cross+core+rays+impact*.28*exp(-r*4.))*(.80+.43*breath+pulse*.15)*falloff,0.,1.));
    }`
  });
  const starLight=new T.Mesh(new T.PlaneGeometry(1.62,1.62),starMat);starLight.frustumCulled=false;starLight.renderOrder=14;star.add(starLight);
  const palettes={gold:[1,.73,.54],ice:[.59,.83,1],rose:[1,.46,.72]};
  function setColor(name){festive.value=name==="classic"?1:0;tint.value.fromArray(palettes[name]||palettes.gold)}
  let canvas;
  function update(t,{reveal:draw=1,energy:power=0,camera,reducedMotion=false,age=6}={}){
    intro.value=age;time.value=reducedMotion?2.8:t;energy.value=power;reveal.value=Math.max(0,Math.min(1,draw));
    if(camera){const azimuth=Math.atan2(camera.position.x,camera.position.z);heading.value=sin(azimuth);canvas||=document.querySelector('#stage canvas')||document.querySelector('canvas');if(canvas){screen.value.set(canvas.width||1280,canvas.height||720);px.value=.5*screen.value.y*camera.projectionMatrix.elements[5]}}
    if(age<2.4)starPath(star.position,(age-.23)/2.17);
    else star.position.set(0,4.7,0);
    // Expand the billboard with the bloom so the radial fade always ends
    // inside its edges, including at peak brightness.
    breath.value=.5+.5*sin(time.value*2.15+.45*sin(time.value*.8));
    impact.value=Math.exp(-Math.abs(age-2.4)*6);
    const bloom=.83+.32*breath.value+.53*impact.value;
    const size=1+.8*Math.max(0,1-age/2.5)+.52*Math.exp(-age*2)+1.25*Math.exp(-Math.abs(age-2.4)*5.6);
    starLight.scale.setScalar(size*bloom);
  }
  setColor('gold');update(0);
  return {update,setColor,star,tint}
}
