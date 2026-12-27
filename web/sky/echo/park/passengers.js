// Riders use the same animated adults, costume palettes and instance batches
// as pedestrians. Only the vehicle frame moves at full rate in the distance.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import {ROW,DATA} from '../folk_draw.js';
import {rows} from './seats.js';
import {clamp,ease} from '../../places/park_rides.js';

const suits=[1,12,17,7,9,16,5,0,13,19,3,20,8,11,4,21];
const point=new T.Vector3(),world=new T.Matrix4(),bone=new T.Matrix4();
const once={once:true};

// A fresh folk pose is upright. Preserve the local pose between animation
// samples, then place it on the vehicle every frame, including its bank.
// Keep the colour and expression channels at the end of each row untouched.
export function mountPose(p,buffer){
  const {a,car,local}=p,base=a.slot*ROW*4;
  if(a.age===0){
    local.set(buffer.subarray(base,base+DATA));
    for(let i=0;i<DATA;i+=16){
      local[i+12]-=a.x;local[i+13]-=a.y;local[i+14]-=a.z;
    }
  }
  world.makeRotationFromQuaternion(car.quaternion).setPosition(a.x,a.y,a.z);
  for(let i=0;i<DATA;i+=16){
    bone.fromArray(local,i).premultiply(world).toArray(buffer,base+i);
  }
}

// A front rider steps in from the loading side while the ride is stopped.
// Their feet meet the platform first, then they lower onto the cushion.
function exchange(p,time){
  const {carriage:{g},side}=p,door=g.id==='forge'?-1:1;
  const entry=time<0;
  const phase=entry?(time+3.45-(side===door?1.18:0))/1.78:
    (time-g.seconds-(side===door?0:1.04)) / 1.65;
  const u=clamp(entry?phase:1-phase);
  p.alpha=ease(u*4);
  p.step=1-ease(u/.84);
  const sitting=u>.72;
  if(sitting!==p.a.seated){
    p.a.stay(sitting).play(sitting?'sit':'walk');
    p.a.mood(sitting?'happy':'open');
  }
  return door;
}

export function passengers(X,F,cars){
  const list=[];
  const low=X.w.tier==='low',range=low?42:66;
  function rider(carriage,car,row,side,front){
    const n=list.length,variant=suits[(n*5+Math.floor(n/5))%suits.length];
    const a=F.make('visitor',{variant,size:.94+.016*(n%4)});
    a.stay().play('sit').mood('happy').show(false);
    // Keep the knees apart over the carved saddle, inside the car elsewhere.
    a.knees=carriage.g.id==='bloom'?.14:.015;
    a.dangle=false;
    a.seat=.46;
    a.reach=Math.max(a.reach,low?1.73:1.55);
    list.push({a,carriage,car,row,side,front,phase:n*.791,local:new Float32Array(DATA),step:0,alpha:1});
  }
  for(const c of cars){
    const [first,second]=rows(c.g);
    for(const s of [-1,1]){
      rider(c,c.group,first,s,true);
      if(second)rider(c,c.group,second,s,false);
    }
    for(const [j,car] of c.other.entries()){
      rider(c,car,first,j%2?-1:1,false);
      if(j%2===0)rider(c,car,first,-1,false);
    }
  }
  function place(t,active){
    const walk=X.store.state.team.walk;
    const eye=X.w.camera.position;
    for(const p of list){
      const {carriage:c,car,a,side,row,front,phase}=p;
      const riding=c.g.id===active?.g.id;
      // The left seat belongs to the player. The right seat always has
      // priority for their own pack, including pets that are still loading.
      if(!car.visible||front&&riding&&(side<0||walk.length)||
        c.mates?.some(q=>q.car===car&&q.side===side&&q.row===row)||
        eye.distanceToSquared(car.position)>range*range){
        a.show(false);continue;
      }
      const d=eye.distanceTo(car.position);
      let door=0;
      const atStop=front&&!riding&&c.platform&&(c.time<0||c.time>c.g.seconds);
      if(atStop)door=exchange(p,c.time);
      else{
        p.alpha=1;p.step=0;
        if(!a.seated)a.stay().play('sit').mood('happy');
      }
      if(!a.on||a.age>.22){a.fresh=true;a.hy=undefined;}
      const k=p.step,hop=4*k*(1-k);
      point.set(side*row.x*(1-k)+door*1.85*k,row.y-a.seat+.35*hop,row.z+.05*k);
      point.applyQuaternion(car.quaternion).add(car.position);
      // The rig is animated about a stationary seat. Do not feed the
      // velocity of a train or the spin of a cup into the walk cycle.
      a.set(point.x,point.y,point.z,k?(c.time<0?-1:1)*door*Math.PI*.5*ease(k*5):0);
      if(!k){a.px=a.x;a.pz=a.z;a.vx=a.vz=0;}
      a.show(true).fade(p.alpha*clamp((range-d)/6));
      const beat=Math.floor((t+phase*3.71)/5.5);
      if(d<26&&!atStop&&a.seated&&beat!==p.beat){
        const fast=c.g.id==='cinder'||c.g.id==='forge'||c.g.id==='wing';
        const motion=(beat+Math.floor(phase*9))%5;
        if(!a.end&&motion<3)a.play(motion===0?'laugh':fast?'cheer':motion===1?'wave':'clap',once);
        p.beat=beat;
      }
    }
  }
  function attach(){
    const buffer=F.D.rows;
    for(const p of list)if(p.a.on)mountPose(p,buffer);
  }
  return {place,attach};
}
