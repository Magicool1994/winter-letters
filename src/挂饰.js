// Local coordinates span roughly one ornament. Each sample is a coloured glass bead.
export function hangOrnaments({push,cloud,radiusAt,makeCloud,tree,random}){
  const ornaments=cloud(), tau=2*Math.PI;
  const emerald=[.05,.86,.32], lime=[.52,1,.42], gold=[1,.64,.06],
    honey=[1,.88,.38], ruby=[1,.055,.095], pearl=[1,.89,.76];
  let dot;
  function line(count,curve,color,weight=1){
    for(let j=0;j<=count;j++)dot(...curve(j/count),color,weight);
  }
  function sphere(x,y,z,r,color){
    const n=Math.ceil(1250*r*r);
    for(let j=0;j<n;j++){
      const v=1-2*(j+.5)/n, ring=r*Math.sqrt(1-v*v), a=j*2.39996;
      dot(x+ring*Math.cos(a),y+r*v,z+ring*Math.sin(a),color,.83);
    }
  }
  function bauble(){
    sphere(0,-.04,0,.38,ruby);
    for(let k=-1;k<=1;k++)line(66,t=>{
      const a=t*tau,y=.045*Math.cos(8*a)+k*.05,r=Math.sqrt(.38**2-y*y);
      return [r*Math.cos(a),y-.04,r*Math.sin(a)];
    },k===0?pearl:gold,.78);
    line(18,t=>[.10*Math.cos(t*tau),.36,.10*Math.sin(t*tau)],gold);
  }
  function cane(){
    for(let j=0;j<42;j++){
      const u=j/41, bend=Math.max(0,(u-.60)/.40)*Math.PI;
      const x=-.18+.23*(1-Math.cos(bend)),y=-.48+Math.min(1,u/.60)*.67+.23*Math.sin(bend);
      for(let k=0;k<9;k++){
        const a=k*tau/9, r=.067*Math.cos(a);
        dot(x+r*Math.cos(bend),y-r*Math.sin(bend),.067*Math.sin(a),
          Math.sin(u*38+a)>.05?ruby:pearl);
      }
    }
  }
  function bell(){
    for(let j=0;j<=18;j++){
      const t=j/18,r=.045+.19*Math.sin(Math.min(1,t*3)*Math.PI/2)+.17*t**4;
      line(Math.ceil(90*r),u=>[r*Math.cos(u*tau),.36-.66*t,r*Math.sin(u*tau)],j===18?honey:gold,.84);
    }
    sphere(0,-.35,0,.10,honey);
  }
  function star(){
    const corner=j=>{const a=j*Math.PI/5,r=j%2?.195:.49;return [r*Math.sin(a),r*Math.cos(a)]};
    for(let j=0;j<10;j++){
      const [x,y]=corner(j),[xx,yy]=corner(j+1);
      for(let k=1;k<=5;k++){
        const f=k/5;
        line(12,t=>[f*(x+(xx-x)*t),f*(y+(yy-y)*t),.14*(1-f)],j%2?gold:honey,.86);
      }
    }
  }
  function holly(){
    for(const angle of [-1.12,.07,1.06]){
      for(let j=0;j<20;j++){
        const t=j/19,y=t*.64,w=Math.sin(t*Math.PI)*(.09+.078*Math.abs(Math.sin(t*11)));
        for(let k=-3;k<=3;k++){
          const x=w*k/3;
          dot(x*Math.cos(angle)+y*Math.sin(angle),y*Math.cos(angle)-x*Math.sin(angle)-.21,.05*(1-Math.abs(k)/3),k===0?lime:emerald);
        }
      }
    }
    for(const [x,y] of [[-.09,-.19],[.095,-.17],[.025,-.30]])sphere(x,y,.065,.092,ruby);
  }
  function wreath(){
    for(let j=0;j<58;j++){
      const a=j*tau/58;
      for(let k=0;k<7;k++){
        const t=k/6,b=a+.28*t,r=.24+.158*t;
        dot(r*Math.cos(b),r*Math.sin(b),.055*Math.sin(j),k===6?lime:emerald);
      }
      if(j%13===0)sphere(.32*Math.cos(a),.32*Math.sin(a),.07,.047,gold);
    }
    for(const side of [-1,1])line(25,t=>[side*.10*(1-Math.cos(t*tau)),.30+.08*Math.sin(t*tau),.1],ruby);
  }
  function parcel(){
    for(const side of [-.31,.31]){
      for(const edge of [-.31,.31]){
        line(15,t=>[.62*t-.31,side,edge],emerald);
        line(15,t=>[side,.62*t-.31,edge],emerald);
        line(15,t=>[edge,side,.62*t-.31],emerald);
      }
      line(16,t=>[0,.62*t-.31,side],honey);
      line(24,t=>[side*.42*(1-Math.cos(t*tau)),.34+.12*(1-Math.cos(t*tau))+.08*Math.sin(t*tau),0],gold);
    }
  }
  const designs=[bauble,star,bell,cane,bauble,star,wreath];
  for(let i=0;i<15;i++){
    const h=.09+.76*i/14,angle=i*2.39996+.43,r=radiusAt(h)*1.015;
    const size=(.31-.09*h)*(.94+.14*random()),tilt=(random()-.5)*.54,phase=random();
    const cs=Math.cos(angle),sn=Math.sin(angle);
    dot=(x,y,z,color,weight=1)=>{
      const u=size*(x*Math.cos(tilt)-y*Math.sin(tilt)),v=size*(x*Math.sin(tilt)+y*Math.cos(tilt));
      push(ornaments,(r+size*z)*cs-u*sn,.36+4.13*h+v,(r+size*z)*sn+u*cs,
        .035*size/.34,weight*(.78+.3*random()),color[0],color[1],phase+.047*random(),color[2]);
    };
    designs[i%designs.length]();
  }
  makeCloud(ornaments,tree,9,8);
}
