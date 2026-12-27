// A friend in a ride. Each phone runs its own vehicles, so without help
// he would float along an empty track. On your screen the vehicle of his
// ride keeps his time and he sits on a real cushion. If you are in that
// ride as well he sits beside or behind you, in yours.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import {doingOf} from '../mates_say.js';
import {seat,rolling,clamp} from '../../places/park_rides.js';
import {stations} from '../../places/park.js';
import {rows} from './seats.js';
import {lapHands} from './occupant.js';

const point=new T.Vector3(),ahead=new T.Vector3(),scratch={x:0,y:0,z:0,f:[0,0,1],u:[0,1,0]};

// Every cushion: the car, left or right, the row. The left front one is yours.
export function cushions(c,riding,walk){
  const [first,second]=rows(c.g),list=[];
  if(!riding)list.push([c.group,-1,first]);
  if(!riding||!walk)list.push([c.group,1,first]);
  if(second)for(const s of [1,-1])list.push([c.group,s,second]);
  c.other.forEach((car,j)=>list.push([car,j%2?-1:1,first]));
  return list;
}
// How far his ride is, from where he sits. His phone may be slow and its
// rides with it, so the seconds he says are only the first guess.
const STEPS=[0,-.05,.05,-.2,.2,-.6,.6,-1.5,1.5];
const away=(g,e,o)=>{seat(g,e,0,scratch);return Math.hypot(scratch.x-o.x,scratch.y+.7-o.y,scratch.z-o.z);};
export function progress(g,guess,o){
  let e=clamp(guess/g.seconds)*g.seconds,d=away(g,e,o);
  if(d>4)for(let q=0;q<=g.seconds;q+=.4){const n=away(g,q,o);if(n<d-.01){d=n;e=q;}}
  const from=e;
  for(const s of STEPS){
    const q=Math.max(0,Math.min(g.seconds,from+s)),n=away(g,q,o);
    if(n<d-.004){d=n;e=q;}
  }
  return e;
}
export function mates(X,cars){
  const on=new Map();
  function free(r){
    if(r.F.spot===r.spot)r.F.spot=null;
    on.delete(r.F.P.id);
    r.c.mates=r.c.mates.filter(q=>q!==r);
    if(!r.c.mates.length)r.c.lead=null;
  }
  const taken=(c,car,side,row)=>!!c.mates?.some(q=>q.car===car&&q.side===side&&q.row===row);
  function station(e,o){
    let best=stations[0],d=Infinity;
    for(const g of stations){
      seat(g,e,0,scratch);
      const q=Math.hypot(scratch.x-o.x,scratch.z-o.z);
      if(q<d){d=q;best=g;}
    }
    return best;
  }
  function mate(F,V,dt,t,active){
    const said=doingOf(F.P),sits=F.o.anim==='sit'&&!F.fight;
    const c=sits&&cars.find(q=>q.g.id===said.what&&rolling(q.g));
    let r=on.get(F.P.id);
    if(!c){if(r)free(r);return;}
    const riding=active?.g.id===c.g.id,walk=riding&&X.store.state.team.walk.length>0;
    if(r&&(r.c!==c||r.riding!==riding||r.walk!==walk)){free(r);r=null;}
    // He says how long he has been sitting. Boarding took a moment before.
    const said_=said.for/1000+.4;
    if(!r){
      const free_=cushions(c,riding,walk).find(q=>!taken(c,...q));
      if(!free_)return;
      const [car,side,row]=free_;
      r={F,c,car,side,row,riding,walk,at:0,spot:{x:0,y:0,z:0,yaw:0,low:true},late:0};
      on.set(F.P.id,r);(c.mates||=[]).push(r);
      if(!c.lead&&!riding)c.lead=r;
      r.g=c.g.kind==='train'?station(said_,F.o):c.g;
      r.at=progress(r.g,said_,F.o)-t;
    }
    r.F=F;r.late=0;
    // Follow without a jolt.
    const off=progress(r.g,t+r.at,F.o)-t-r.at;
    r.at+=Math.abs(off)>4?off:off*Math.min(1,dt*3);
    const {car,side,row,spot}=r;
    if(!c.lead&&!riding)c.lead=c.mates[0];
    point.set(side*row.x,row.y-.42,row.z+.06).applyQuaternion(car.quaternion).add(car.position);
    ahead.set(0,0,1).applyQuaternion(car.quaternion);
    Object.assign(spot,{x:point.x,y:point.y,z:point.z,yaw:Math.atan2(ahead.x,ahead.z)});
    F.spot=spot;V.anim='sit';V.look=undefined;
  }
  // After he is drawn: he leans along with the car, his hands in his lap.
  function lay(){
    for(const {F,car} of on.values()){
      const c=F.c;
      if(!c?.root.visible)continue;
      c.root.quaternion.copy(car.quaternion);
      lapHands(c.bones,1);
      c.root.updateMatrixWorld(true);
    }
  }
  function update(dt){for(const r of [...on.values()])if((r.late+=dt)>.6)free(r);}
  function dispose(){for(const r of [...on.values()])free(r);}
  return {mate,lay,update,taken,dispose,on};
}
