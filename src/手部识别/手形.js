const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
const clamp=v=>Math.max(0,Math.min(1,v));
function extended(p,base) {
  const mcp=p[base],pip=p[base+1],tip=p[base+3];
  const a=distance(mcp,pip),b=distance(pip,tip),c=distance(mcp,tip);
  const bend=(a*a+b*b-c*c)/(2*a*b||1);
  return bend<-.55 && distance(tip,p[0])>distance(pip,p[0])*1.12;
}
export function readPose(hand,world,width,height) {
  // World coordinates preserve distances when the palm rolls or tilts.
  const p=world?.length===21?world:hand.map(v=>({x:v.x,y:v.y*height/width,z:v.z}));
  const span=Math.max(.0001,(distance(p[0],p[9])+distance(p[5],p[17]))*.5);
  // A single camera estimates depth poorly at fingertip contact. Confirm overlap in
  // the image plane and reject projection-only overlaps with the world-space gap.
  const imageDist=(a,b)=>Math.hypot(hand[a].x-hand[b].x,(hand[a].y-hand[b].y)*height/width);
  const imageSpan=Math.max(.0001,(imageDist(0,9)+imageDist(5,17))*.5);
  const gap=Math.max(imageDist(4,8)/imageSpan,.54*distance(p[4],p[8])/span);
  const [index,middle,ring,pinky]=[5,9,13,17].map(base=>extended(p,base));
  let pose='';
  if(index&&middle&&ring&&pinky&&gap>.60)pose='palm';
  else if(index&&middle&&ring&&!pinky)pose='previous';
  else if(index&&middle&&!ring&&!pinky)pose='next';
  return {pose,gap,
    canPinch:distance(p[8],p[5])/span>.43,
    x:clamp((.89-hand[8].x)/.78),y:clamp((hand[8].y-.10)/.76)};
}

export function makeRecognizer() {
  let x=null,y=null,last=0,hover=null,pose='',since=0,latched='',absent=0;
  function reset(){x=y=null;hover=null;pose=latched='';since=last=absent=0}
  function update(observation,time) {
    if(!observation){if(!absent)absent=time;if(time-absent>160)reset();return null}
    absent=0;
    const dt=Math.min(100,time-last);last=time;
    if(x===null){x=observation.x;y=observation.y}
    // Stabilize slow aiming, respond more quickly to deliberate movement.
    const delta=Math.hypot(observation.x-x,observation.y-y),alpha=1-Math.exp(-dt/(delta>.045?30:73));
    x+=(observation.x-x)*alpha;y+=(observation.y-y)*alpha;
    const {gap,canPinch}=observation;
    let candidate=observation.pose;
    if(gap>.57){hover={x,y,time}}
    const contact=gap<(pose==='pinch'||latched==='pinch'?.43:.31)&&canPinch;
    if(contact)candidate='pinch';
    if(candidate!==pose){pose=candidate;since=time}
    const hold=pose==='pinch'?95:pose?330:145;
    const progress=clamp((time-since)/hold);
    let action='';
    if(progress>=1&&latched!==pose){latched=pose;action=pose}
    // Pinching moves the index tip. Keep the last open-finger target briefly.
    const anchored=contact&&hover&&time-hover.time<470;
    return {x:anchored?hover.x:x,y:anchored?hover.y:y,pose,progress,action};
  }
  return {update,reset};
}
