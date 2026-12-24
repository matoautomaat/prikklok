// The real ride controller, Three camera and profile. As in fair_play, leave out the renderer.
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import {makeCourse,visits,walk,ramps,byId} from '../../web/sky/places/park.js';
import {rides,landing} from '../../web/sky/places/park_rides.js';
import {createProfile} from '../../web/sky/profile.js';

const omitted={
  './park/kit.js':'export const kit=()=>({refresh(){},dispose(){}})',
  './park/town.js':'export const town=()=>({rotation:{}})',
  './park/machines.js':'export const machines=()=>({update(){}})',
  './park/festival.js':'export const festival=()=>({note(){},update(){},wake(){},dispose(){}})',
  './park/guide.js':'export const guide=X=>({t:s=>s,name:g=>g.nl,paint(){},barFor(){},close(){},on:()=>X.save.told("park.passport"),dispose(){}})'
};
const hooks=registerHooks({resolve:(s,c,next)=>omitted[s]?{url:'data:text/javascript,'+encodeURIComponent(omitted[s]),shortCircuit:true}:next(s,c)});
const {createPark}=await import('../../web/sky/echo/park.js');
hooks.deregister();
const C=makeCourse();
function visit(calm=false,resume){
  globalThis.matchMedia=()=>({matches:calm});
  const camera=new T.PerspectiveCamera(57,390/844,.08,1400),W={t:0},me={...C.start},cam={yaw:1,pitch:.16};
  const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},save=createProfile('visitor',storage);
  if(resume){
    save.tell('park.glow');
    if(resume.migrated)save.tell('park.layout2');
    Object.assign(me,resume);save.stand('park',me,1250);
  }
  let frame,quiet=false,friend;
  const root={visible:true},pack={at:()=>({place:(...a)=>friend=a}),calm:b=>quiet=b,greet(){}};
  const R=createPark({w:{camera},C,me,cam,W,save,pack:()=>pack,you:{root},X:{},store:{state:{team:{walk:['buddy']}}},
    root:{classList:{add(){},remove(){}}},hop:q=>Object.assign(me,q),ui:{say(){},each:f=>{frame=f;return ()=>frame=null;}}});
  function tick(dt=1/60){
    W.t+=dt;R.update(dt);R.pose(me,{});frame(dt);assert(Number.isFinite(camera.position.length()+camera.quaternion.w));
  }
  function board(g){
    Object.assign(me,{x:g.x,y:0,z:g.z+1,yaw:Math.PI});tick(.6);assert.equal(R.near?.id,g.id);R.near.use();
  }
  return {R,board,tick,cam,camera,me,save,storage,root,get quiet(){return quiet;},get friend(){return friend;},get detached(){return !frame;}};
}
test('an old park save moves to the new quay once and keeps its stamps',()=>{
  const first=visit(false,{x:14,z:194});
  assert.equal(first.me.x,C.start.x);assert.equal(first.me.z,C.start.z);
  assert(first.save.told('park.glow'));assert(first.save.told('park.layout2'));
  assert.equal(first.save.at.z,C.start.z);first.R.dispose();
  const next=visit(false,{x:0,z:93,migrated:true});
  assert.equal(next.me.z,93);next.R.dispose();
});
test('all gates, every rail platform and the finale finish and award a local stamp only when enabled',()=>{
  const {R,board,tick,me,save}=visit();
  board(byId.glow);R.seek(55);tick();assert(!save.told('park.glow'));save.tell('park.passport');
  for(const g of visits){
    board(g);
    if(walk[g.id]){
      for(const [x,z] of walk[g.id].slice(1)){Object.assign(me,{x:g.x+x,y:ramps[g.id]||0,z:g.z+z});tick();}
    }else if(g.seconds){
      R.seek(g.seconds*.42);tick();R.seek(g.seconds);tick();
    }else{
      const notes=/^\d/.test(g.kind)?Array.from(g.kind,Number):g.kind==='aim'?[1,4,2,5,3,1]:g.kind==='lens'?[3,3,1]:[1,1,1];
      for(const [i,n] of notes.entries()){
        if(g.kind==='aim')R.seek(i*1.35+.2);
        if(g.kind==='pan')R.seek((i+1)*Math.PI/2.35);
        tick();R.hit(n);
      }
      assert(R.ride.score.solved,g.id);for(let n=0;n<110;n++)tick();
    }
    assert.equal(R.busy,false,g.id);assert(save.told('park.'+g.id),g.id);
  }
  R.dispose();
});
test('a meteor or sluice window can award one point only, even after rapid taps',()=>{
  const {R,board,tick}=visit();
  for(const g of [byId.meteor,byId.wash]){
    board(g);tick();
    R.hit(2);assert.equal(R.ride.score.n,0);
    R.hit(1);R.hit(1);tick();R.hit(1);
    assert.equal(R.ride.score.n,1);
    assert.equal(R.ride.score.highlight,0);
    R.seek(.7);tick();R.hit(1);assert.equal(R.ride.score.n,1);
    R.seek(1.38);tick();R.hit(g===byId.meteor?4:1);
    assert.equal(R.ride.score.n,2);R.leave();
  }
  R.dispose();
});
for(const g of rides)test(g.id+' lens, companion, interrupt, restart, skip and restoration',()=>{
  const h=visit(),{board,R,cam,camera,save,tick,me,root}=h;
  save.tell('park.passport');board(g);
  let max=0,prev;
  for(let i=0;i<g.seconds*60-65;i++){
    R.hands({x:(i%90)<45?1:-1});tick();
    if(prev&&i>67)max=Math.max(max,camera.quaternion.angleTo(prev)*180/Math.PI);
    prev=camera.quaternion.clone();
    if(i===90){
      assert(!root.visible&&h.quiet);
      assert(Math.hypot(me.x-h.friend[0],me.z-h.friend[2])>.86);
    }
  }
  if(process.argv.includes('--show'))console.log(g.id,max.toFixed(3));
  assert(max<5.5,g.id+' degrees/frame '+max);
  R.turn();for(let j=0;j<52;j++)tick();assert(root.visible);
  R.near.use();assert(!R.busy&&!h.quiet&&root.visible);
  assert.equal(cam.yaw,1);assert.equal(cam.pitch,.16);assert.equal(camera.fov,57);assert.equal(me.x,g.x);
  board(g);R.leave(true,true);assert.equal(me.z,landing(g,true).z);assert(!save.told('park.'+g.id));
  R.dispose();assert(h.detached);
});
test('a late second press buffers the rooftop jump and an early press never resets it in air',()=>{
  const {R,board,tick,me}=visit();board(byId.parcel);R.seek(2);tick();
  for(let i=0;i<75;i++){
    R.hands({x:1,jump:[0,14,39].includes(i)});tick();
    if(i===18||i===65){assert(me.y>9);assert(me.x>byId.parcel.x+1);}
    if(i===43)assert(me.y<7.7);
  }
  R.stop();assert(!R.busy);
});
test('five visits restore a safe ground position and release camera observers in reduced motion',()=>{
  for(let i=0;i<5;i++){
    const h=visit(true),{R,board,tick,root,save,storage,me}=h;
    board(byId.forge);save.stand('park',me,1);
    for(let n=0;n<150;n++)tick(1/12);
    assert(root.visible);R.stop();R.dispose();assert(h.detached&&!h.quiet);
    const q=createProfile('visitor',storage).at;assert.equal(q.place,'park');assert.equal(q.y,0);
  }
});
test('tower chase views stay in front of the mast on the way up and down',()=>{
  for(const g of [byId.lift,byId.astro]){
    const {R,board,tick,camera}=visit();board(g);
    for(let i=0;i<g.seconds*20-1;i++){
      if(i===40||i===g.seconds*12)R.turn();
      tick(.05);
      if(i>60)assert(camera.position.z>g.z-6.54,g.id+' crossed the mast');
    }
    R.dispose();
  }
});
test('switches move along with the car, even during a tight coaster turn',()=>{
  for(const g of [byId.cinder,byId.forge]){
    const {R,board,tick,camera,me}=visit();board(g);
    let far=0;
    for(let i=0;i<g.seconds*30-1;i++){
      if(i%51===50)R.turn();
      tick(1/30);
      if(i>45)far=Math.max(far,camera.position.distanceTo(me));
    }
    assert(far<10,g.id+' drifted '+far+' metres');R.dispose();
  }
});
test('stable cup horizon, reduced motion grandstand and rightward skiff steering',()=>{
  for(const calm of [false,true]){
    const {R,board,tick,camera}=visit(calm);board(byId.cups);
    let turn=0,prev;
    for(let i=0;i<420;i++){
      R.hands({x:i%60<30?1:-1});tick(.05);
      if(i>40)turn=Math.max(turn,prev.angleTo(camera.quaternion));
      prev=camera.quaternion.clone();
    }
    assert(turn<(calm?.00001:.12),'cup camera turned '+turn);
    R.dispose();
  }
  const {R,board,tick}=visit();board(byId.skiff);
  R.seek(10);tick();const at=R.ride.seat,{x,z,f}=at;
  R.hands({x:1});R.seek(10);tick();
  assert((at.x-x)*-f[2]+(at.z-z)*f[0]>0);R.dispose();
});
test('a rooftop jump keeps the route visible and the takeoff immediate',()=>{
  const {R,board,tick,camera,me}=visit();board(byId.parcel);
  for(let i=0;i<120;i++)tick();
  const floor=me.y,eye=camera.position.y;R.hands({jump:true});tick();assert(me.y>floor);
  for(let i=0;i<21;i++)tick();
  assert(me.y-floor>1.6);assert(camera.position.y-eye<.27);R.dispose();
});

test('the sightline to the ride stays clear at the cave, station, canopy and suspended rail', async () => {
  const {kit}=await import('../../web/sky/echo/park/kit.js');
  const {town}=await import('../../web/sky/echo/park/town.js');
  const {machines}=await import('../../web/sky/echo/park/machines.js');
  const mat=new T.MeshBasicMaterial(),scene=new T.Scene();
  const X={C,lang:'nl',w:{tier:'low',scene,look:{toon:()=>mat}}},K=kit(X);
  K.sign=()=>{};
  town(X,K);machines(X,K);
  const ray=new T.Raycaster(),direction=new T.Vector3();
  for(const [id,times] of [['glow',[23.9,25.4]],['rail',[2.7,3.1]],['wing',[14.65]],['bloom',[11.7,16.3]]]){
    const {R,board,tick,camera}=visit(),g=byId[id];
    board(g);
    if(id!=='rail')R.turn();
    for(const seconds of times){
      while(R.ride.elapsed+1e-5<seconds)tick(.05);
      K.refresh(camera.position.x,camera.position.z,camera);
      K.root.updateMatrixWorld(true);
      const fixed=K.root.children.filter(o=>o.isInstancedMesh&&o.visible);
      for(const m of fixed)m.computeBoundingSphere();
      ray.set(camera.position,camera.getWorldDirection(direction));ray.far=3;
      const hit=ray.intersectObjects(fixed,false);
      assert.equal(hit.length,0,id+' at '+seconds+' s');
    }
    R.dispose();
  }
  K.dispose();mat.dispose();
});

test('both outer notes and the whole stage fit in a narrow portrait view',()=>{
  for(const [id,half,y,depth] of [['guardian',3.13,1.55,4.2],['paper',4.4,2.4,6],['cove',4.4,2.4,6]]){
    const {R,board,tick,camera}=visit(),g=byId[id];
    camera.aspect=390/844;board(g);
    for(let i=0;i<80;i++)tick(.05);
    for(const side of [-1,1]){
      const p=new T.Vector3(g.x+side*half,y,g.z-depth).project(camera);
      assert(Math.abs(p.x)<1&&Math.abs(p.y)<1,id+' '+side);
    }
    R.dispose();
  }
});

test('first-person eyes stay above the lap bar even on the steepest climbs',()=>{
  const up=new T.Vector3(),delta=new T.Vector3();
  for(const id of ['cinder','forge','wing']){
    const {R,board,tick,camera}=visit(),g=byId[id];
    board(g);
    for(let i=1;i<g.seconds*30-1;i++){
      tick(1/30);
      if(i<45)continue;
      const o=R.ride.seat;
      up.fromArray(o.u);
      assert.ok(delta.copy(camera.position).sub(o).dot(up)>1.65,id+' at '+i);
    }
    R.dispose();
  }
});
