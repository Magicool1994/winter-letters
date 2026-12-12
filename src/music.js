import {EIGHTH,ACCENT,PEAK} from './timing.js';
// A quieter two-bar prelude leads into the upward run and the G major bloom.
const prelude=[[76,null,79,83,86,null,83,79],[74,78,81,null,83,81,78,74]];
const notes=[
 [76,79,83,86,88,86,83,78],[91,86,83,81,79,null,74,78],
 [76,79,83,86,88,null,86,83],[81,78,74,null,76,78,79,null],
 [83,86,91,null,90,86,83,79],[81,83,86,90,88,null,86,83],
 [79,76,74,71,72,74,76,79],[78,null,74,71,67,null,74,null]
];
const chords=[[48,55,59,64],[43,50,59,62],[45,52,60,64],[38,50,57,66],[40,47,55,62],[47,54,59,62],[48,55,59,64],[43,50,59,62]];
function orchestra(ctx,out){
 const verb=ctx.createDelay(.8),feedback=ctx.createGain(),wet=ctx.createGain();
 verb.delayTime.value=.45;feedback.gain.value=.24;wet.gain.value=.21;
 verb.connect(feedback).connect(verb);verb.connect(wet).connect(out);
 const bus=ctx.createGain();bus.gain.value=1.06;bus.connect(verb);bus.connect(out);
 function note(key,at,volume,duration,attack=.006,ratio=1,pan=0){
  const osc=ctx.createOscillator(),amp=ctx.createGain(),stage=ctx.createStereoPanner();
  stage.pan.value=pan;osc.frequency.value=440*2**((key-69)/12)*ratio;
  amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(volume,at+attack);
  amp.gain.exponentialRampToValueAtTime(.00001,at+duration);
  osc.connect(amp).connect(stage).connect(bus);osc.start(at);osc.stop(at+duration+.02)
 }
 // Short stereo reflections, with different lengths on each side.
 const hall=ctx.createConvolver(),tail=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*1.8),ctx.sampleRate);
 for(let side=0;side<2;side++){
  const d=tail.getChannelData(side);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)
 }
 hall.buffer=tail;const room=ctx.createGain();room.gain.value=.23;
 bus.connect(hall).connect(room).connect(out);
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
 let seed=412;const samples=noise.getChannelData(0);
 for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[i]=seed/2147483648-1}
 function air(t,len,vol,start,end,peak){
  const source=ctx.createBufferSource(),band=ctx.createBiquadFilter(),env=ctx.createGain();
  source.buffer=noise;band.type='bandpass';band.frequency.setValueAtTime(start,t);
  band.frequency.exponentialRampToValueAtTime(end,t+len);
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+peak);env.gain.exponentialRampToValueAtTime(.0001,t+len);
  source.connect(band).connect(env).connect(bus);source.start(t,0,len)
 }
 return (index,t)=>{
  const k=index%8,measure=Math.floor(index/8),bar=measure<2?[0,3][measure]:(measure-2)%8;
  const keys=chords[bar],mel=(prelude[measure]||notes[bar])[k];
  if(mel){
   const volume=(k%2?.088:.126)*(mel>=90?.7:1),pan=.22*Math.sin(index*1.3);
   note(mel,t,volume,2.8,.006,1,pan);
   note(mel,t,.32*volume,1.25,.003,2.004,-pan);
   note(mel,t,.12*volume,.75,.002,4.006,pan);
   if(k===0)note(mel-12,t,.078,3.6,.013)
  }
  if(k===0){
   // A bowed fifth under the glassy upper voices.
   for(const j of [1,2,3]){
    for(const ratio of [1.002,.998]){
     note(keys[j],t,.045,5.7,.63,ratio,ratio>1?.7:-.7);
     note(keys[j],t,.011,4.4,.45,ratio*2,ratio>1?.6:-.6)
    }
   }
   for(let j=0;j<keys.length;j++){
    note(keys[j],t+j*.017,.106,5.2,.085,.999,j*.32-.5);
    note(keys[j],t+j*.017,.056,4.9,.15,1.003,.5-j*.32)
   }
   note(keys[0]-12,t,.153,3.5,.026);
  }
  if(index===0){air(t,.8,.082,5800,520,.045);air(t+PEAK-1.32,1.34,.057,320,5100,1.24)}
  if(index===ACCENT){
   air(t,1.6,.13,8300,370,.035);
   [67,74,79,83,86,91,95].forEach((key,i)=>note(key,t+i*.039,.043,2.6,.003,1,i*.2-.6))
  }
  if(index>=ACCENT){
   if(k===0||k===4){
    const kick=ctx.createOscillator(),env=ctx.createGain();
    kick.frequency.setValueAtTime(116,t);kick.frequency.exponentialRampToValueAtTime(46,t+.095);
    env.gain.setValueAtTime(.16,t);env.gain.exponentialRampToValueAtTime(.0001,t+.43);
    kick.connect(env).connect(out);kick.start(t);kick.stop(t+.45)
   }
   if(k===2||k===6)air(t,.24,.07,2700,1150,.012);
   if(k%2)air(t,.115,.023,9200,6200,.004)
  }
 }
}
// A short glass-bell glissando timed to the gathering points of ink.
// OfflineAudioContext and the live player use the same oscillators.
function sparkle(ctx,out,at,track){
 const notes=track==='opening'?[79,82,87,91,94,99]:[79,83,86,91,95,98];
 const pan=ctx.createStereoPanner();
 pan.pan.setValueAtTime(-.48,at);pan.pan.linearRampToValueAtTime(.48,at+.85);pan.connect(out);
 const delay=ctx.createDelay(),echo=ctx.createGain();
 delay.delayTime.value=.165;echo.gain.value=.16;pan.connect(delay).connect(echo).connect(out);
 notes.forEach((key,i)=>{
  const start=at+[.04,.16,.27,.395,.55,.82][i];
  const hz=440*2**((key-69)/12),vol=[.073,.063,.066,.058,.052,.089][i];
  for(const [ratio,level,length] of [[1,1,i===5?1.44:1.04],[2.007,.29,.48],[2.71,.115,.17],[4.09,.046,.09]]){
   const osc=ctx.createOscillator(),amp=ctx.createGain();
   osc.frequency.value=hz*ratio;
   amp.gain.setValueAtTime(0,start);
   amp.gain.linearRampToValueAtTime(vol*level,start+.004);
   amp.gain.exponentialRampToValueAtTime(.00001,start+length);
   osc.connect(amp).connect(pan);osc.start(start);osc.stop(start+length+.01)
  }
 })
}
export function musicBox(){
 let context,timer,master,preview,effect,seq=0;
 function chime(track){
  if(!context||context.state!=='running'||track==='none')return;
  effect=context.createGain();effect.connect(context.destination);
  sparkle(context,effect,context.currentTime,track)
 }
 function stop(){
  seq++;clearInterval(timer);
  if(effect){effect.disconnect();effect=null}
  if(master){const old=master;old.gain.setTargetAtTime(0,context.currentTime,.04);setTimeout(()=>old.disconnect(),260);master=null}
  if(preview){preview.pause();preview.currentTime=0;preview=null}
 }
 async function play(track,audio){
  stop();const current=seq;
  if(track==='none')return false;
  if(track==='custom'||track==='opening'){
   preview=track==='opening'?document.getElementById('themeAudio'):new Audio(audio);
   preview.volume=track==='opening'?.72:.62;preview.loop=true;
   const started=preview.play();
   if(window.AudioContext){
    context??=new AudioContext();
    if(context.state!=='running')context.resume().catch(()=>{});
   }
   await started;return current===seq
  }
  context??=new AudioContext();
  if(context.state!=='running'){
   await Promise.race([context.resume(),new Promise(r=>setTimeout(r,260))]);
   if(current!==seq)return false;
   if(context.state!=='running')throw Error('tap')
  }
  master=context.createGain();master.connect(context.destination);
  const beat=orchestra(context,master);
  let index=0,when=context.currentTime+.012;
  function tick(){
   if(document.hidden){when=context.currentTime+.04;return}
   if(when<context.currentTime-.12)when=context.currentTime+.03;
   while(when<context.currentTime+.65){beat(index++,when);when+=EIGHTH}
  }
  tick();timer=setInterval(tick,170);return true
 }
 return {play,stop,chime}
}
export async function soundtrack(data,duration){
 const ctx=new OfflineAudioContext(2,Math.ceil(duration*48000),48000),master=ctx.createGain();
 master.connect(ctx.destination);
 if(data.track==='opening'||data.track==='custom'){
  const source=ctx.createBufferSource();
  const raw=await (await fetch(data.track==='opening'?document.getElementById('themeAudio').src:data.audio)).arrayBuffer();
  source.buffer=await ctx.decodeAudioData(raw);source.loop=true;
  source.connect(master);source.start(0);master.gain.value=data.track==='opening'?.72:.62
 }else{
  const beat=orchestra(ctx,master);for(let i=0;i*EIGHTH<duration;i++)beat(i,i*EIGHTH)
 }
 sparkle(ctx,ctx.destination,PEAK,data.track);
 master.gain.setValueAtTime(master.gain.value,duration-1.15);
 master.gain.linearRampToValueAtTime(0,duration);
 return ctx.startRendering()
}
