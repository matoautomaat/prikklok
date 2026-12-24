import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import {makeCourse} from '../../web/sky/places/park.js';
import {seat} from '../../web/sky/places/park_rides.js';
import {kit} from '../../web/sky/echo/park/kit.js';
import {machines} from '../../web/sky/echo/park/machines.js';
import {rows} from '../../web/sky/echo/park/seats.js';
import {passengers,mountPose} from '../../web/sky/echo/park/passengers.js';
import {DATA,ROW} from '../../web/sky/echo/folk_draw.js';

function setup(t){
  const mat=new T.MeshBasicMaterial(),camera=new T.PerspectiveCamera(),walk=['c1'];
  const X={C:makeCourse(),me:{x:0,z:0},store:{state:{team:{walk}}},
    w:{tier:'low',scene:new T.Scene(),camera,look:{toon:()=>mat}}};
  const K=kit(X);K.sign=()=>{};
  const rides=machines(X,K);
  t.after(()=>K.dispose());
  const actors=[];
  const F={make(kind,props){
    const a={kind,...props,slot:actors.length,age:0,reach:1,
      set(x,y,z,yaw){Object.assign(this,{x,y,z,yaw});return this;},
      stay(v=true){this.seated=v;return this;},play(move){this.move=move;return this;},
      show(on){this.on=on;return this;},fade(alpha){this.alpha=alpha;return this;},mood(){return this;}};
    actors.push(a);return a;
  }};
  const guests=passengers(X,F,rides.cars);
  function seated(group){
    const q=group.quaternion.clone().invert();
    return actors.filter(a=>a.on&&a.seated&&a.alpha>.99)
      .map(a=>new T.Vector3(a.x,a.y,a.z).sub(group.position).applyQuaternion(q))
      .filter(v=>v.lengthSq()<2.3);
  }
  return {rides,camera,guests,walk,actors,seated,X};
}

test('all 14 vehicles reserve the player and pet positions while carrying visitors',t=>{
  const {rides,camera,guests,walk,seated}=setup(t);
  let paired=0;
  assert.equal(rides.cars.length,14);
  for(const {g,group,other} of rides.cars){
    const elapsed=g.seconds*.32,r={g,elapsed,seat:seat(g,elapsed)};
    rides.update(20,r);
    camera.position.copy(group.position);
    walk.length=0;walk.push('c1');
    guests.place(20,r);
    const [front,rear]=rows(g),riders=seated(group);
    assert.equal(riders.length,rear?2:0,g.id);
    if(rear){
      paired++;
      for(const sign of [-1,1])assert.ok(riders.some(p=>p.distanceTo(new T.Vector3(sign*rear.x,rear.y-.46,rear.z))<1e-5),g.id);
    }else{
      assert.ok(other.length>0,g.id);
      for(const car of other)assert.ok(seated(car).length>0,g.id);
    }
    walk.length=0;guests.place(20,r);
    const noPack=seated(group);
    assert.equal(noPack.length,riders.length+1,g.id);
    assert.ok(noPack.some(p=>p.distanceTo(new T.Vector3(front.x,front.y-.46,front.z))<1e-5),g.id);
  }
  assert.equal(paired,9);
});

test('both coaster stations take on guests and depart while watched from the gate',t=>{
  const {rides,camera,guests,actors,seated,X}=setup(t);
  for(const id of ['forge','cinder']){
    const c=rides.cars.find(c=>c.g.id===id);
    X.me=c.g;camera.position.set(c.g.x,1.65,c.g.z);
    const wait=3.5-c.offset+c.g.seconds+7;
    rides.update(wait-2.6);guests.place(wait-2.6);
    assert.ok(actors.some(a=>a.on&&a.move==='walk'&&a.alpha>.8&&camera.position.distanceTo(a)<5),id);
    const platform=c.group.position.clone();
    rides.update(wait);guests.place(wait);
    assert.equal(seated(c.group).length,4,id);
    rides.update(wait+4.5);guests.place(wait+4.5);
    assert.ok(platform.distanceTo(c.group.position)>5,id);
    assert.equal(seated(c.group).length,4,id);
  }
});

test('between crowd animation ticks the bones stay attached without banking twice or changing colour',()=>{
  const base=ROW*4,buf=new Float32Array(2*base).fill(17);
  const a={slot:1,x:4,y:3,z:-7,age:0};
  const car=new T.Object3D(),p={a,car,local:new Float32Array(DATA)};
  car.rotation.set(.16,-.5,.87);
  for(let i=0;i<DATA;i+=16)new T.Matrix4().makeTranslation(4,4,-7).toArray(buf,base+i);
  for(let i=0;i<4;i++){
    car.rotation.y+=.34;
    mountPose(p,buf);
    const head=new T.Vector3().fromArray(buf,base+12);
    const target=new T.Vector3(0,1,0).applyQuaternion(car.quaternion).add(a);
    assert.ok(head.distanceTo(target)<1e-5);
    assert.ok(buf.subarray(base+DATA).every(v=>v===17));
    assert.ok(buf.subarray(0,base).every(v=>v===17));
    a.age+=.02;a.x+=.7;
  }
});

test('the river boat glides between its two docks after a completed trip',t=>{
  const {rides,X}=setup(t);
  const {g,group}=rides.cars.find(c=>c.g.id==='glow');
  X.me=g;
  rides.update(491,{g,elapsed:g.seconds,seat:seat(g,g.seconds)});
  const last=group.position.clone(),departure=seat(g,0);
  assert.ok(last.distanceTo(departure)>5.9);
  for(let i=1;i<=180;i++){
    rides.update(491+i/60);
    assert.ok(last.distanceTo(group.position)<.06);
    last.copy(group.position);
  }
  assert.ok(last.distanceTo(departure)<.01);
});
