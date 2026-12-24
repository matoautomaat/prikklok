// The same fair spline, arc-length lookup and seat axes as the other turtle.
// One local departure is anchored at a simulation time. Never accumulate wheel angles per frame.
import { makeTrack, rail, along, place } from './fair_rides.js';
import { S, gates, ring, TAU, stations, byId } from './park.js';
export const clamp = n=>Math.min(1,Math.max(0,n));
export const ease = n=>{const t=clamp(n);return t*t*(3-2*t);};
const {cos,sin,PI}=Math;
const courses={
  glow:[[-156,.38,-123],[-166,.38,-123],[-185,.38,-131],[-205,.38,-139],[-224,.38,-158],[-236,.38,-183],[-228,.38,-201],[-204,.38,-199],[-192,.38,-176],[-182,.38,-155],[-161,.38,-149],[-138,.38,-148],[-130,.38,-129],[-140,.38,-123],[-149,.38,-123]],
  cinder:[[-220,1,62],[-237,1,62],[-259,8,59],[-288,29,53],[-300,31,34],[-290,22,17],[-254,2,27],[-232,3,41],[-219,9,24],[-260,16,-2],[-282,12,-30],[-236,4,-43],[-216,6,-18],[-199,17,13],[-183,11,45],[-190,1,62],[-207,1,62]],
  forge:[[225,1,66],[240,1,66],[272,1,66],[286,8,61],[286,16,43],[270,17,24],[254,4,43],[239,3,19],[219,12,25],[212,5,49],[215,1,66]],
  wing:[[142,1,-150],[123,1,-150],[95,8,-161],[94,20,-202],[131,14,-213],[162,8,-196],[188,16,-187],[187,12,-163],[166,1,-150],[151,1,-150]],
  bell:[[-5,.62,264],[-5,.62,250],[-5,.62,167],[-5,.62,114],[0,.62,108],[5,.62,114],[5,.62,172],[5,.62,267],[5,.62,286],[0,.62,292],[-5,.62,286]]
};
const tracks = new Map();
export function track(id){
  if(tracks.has(id))return tracks.get(id);
  const g=byId[id];
  const points=courses[id]?.map(([x,y,z])=>[id==='bell'?x:x*S,y,z*S])||Array.from({length:18},(_,i)=>{
    const a=TAU*i/18;
    return [g.x+Math.sin(a)*17,.38,g.z+14-Math.cos(a)*12];
  });
  const fast=id==='forge'||id==='cinder';
  const T=makeTrack(points,{stay:1.6,home:0,spin:id==='bell'?.76:fast?1.13:1.7,bank:id==='forge'?.48:fast?.64:.1,go:id==='forge'?10:2.5,stop:3.8,
    speed:t=>t.p.map((p,i)=>id==='cinder'?Math.min(22,Math.sqrt(Math.max(28,470-18*p[1]))):id==='forge'?(i<t.N*.4?22:14):id==='wing'?7:id==='bell'?(t.p[i][2]<125*S||t.p[i][2]>271*S?2.45:7):4.7)});
  tracks.set(id,T);return T;
}
export const rolling=g=>['train','spin','lift','boat','steer','ride'].includes(g.kind);
export const linear=g=>['ride','boat','steer'].includes(g.kind);
export const destination=g=>g.id==='rail'?stations[((g.index||0)+1)%8]:g;
export function seat(g,t,control=0,o=place()){
  const u=clamp(t/g.seconds), k=ease((t-1.1)/(g.seconds-2.2));
  if(linear(g)){
    const T=track(g.id);
    // Finish Glowriver six metres upstream at a second landing.
    const d=along(T,clamp((t-1.25)/(g.seconds-2.45))*T.ride)*(g.id==='glow'?1-6/T.L:1);
    rail(T,d,o);
    if(g.kind==='steer'){
      const offset=control*1.65*sin(PI*u);
      o.x-=o.f[2]*offset;o.z+=o.f[0]*offset;
    }
    if(g.kind==='boat'||g.kind==='steer')o.y+=sin(t*2.7)*.043;
  } else {
    let a=0;
    if(g.kind==='train'){
      const q=((g.index||0)+k)/8, [x,z]=ring(q),[x1,z1]=ring(q+.0001);
      o.x=x;o.y=10.4;o.z=z;a=Math.atan2(x1-x,z1-z);
    }else if(g.kind==='lift'){
      const rise=g.id==='lift'?ease(k*2)*ease((1-k)*2):ease(k*2.25)*ease((1-k)*3.2);
      o.x=g.x;o.z=g.z-5;o.y=.55+(g.id==='lift'?26:36)*rise;
      a=.8*sin(k*TAU);
    }else{
      const orbit=g.id==='orbit', angle=k*TAU*2,r=orbit?7:5;
      o.x=g.x+r*sin(angle);o.z=g.z-9+r*cos(angle);
      o.y=.6+(orbit?(6+control*4)*sin(k*PI):g.id==='bloom'?.45*(1-cos(angle*2)):0);
      a=angle+PI/2+(g.id==='cups'?k*TAU*(2+control):0);
    }
    o.f=[sin(a),0,cos(a)];o.u=[0,1,0];
  }
  return o;
}
export function landing(g,done){
  const to=done?destination(g):g;
  return {x:to.x+(done&&g.id==='glow'?6:0),y:0,z:to.z+1,yaw:Math.PI};
}
export const rides=gates.filter(rolling);
