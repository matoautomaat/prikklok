import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse, gates, byId, stations, visits, walk, dist, TAU, ring, loop} from '../../web/sky/places/park.js';
import {rides,seat,landing,linear,track} from '../../web/sky/places/park_rides.js';
import {createRace,DT,newRunner,floorAt} from '../../web/sky/sim.js';
import {createCamera,heading,turn,clear} from '../../web/sky/camera.js';
import {LANDS,openPlace,placeOf} from '../../web/sky/courses.js';
import {createProfile} from '../../web/sky/profile.js';

function setup(){
  const C=makeCourse(),p=newRunner('me');
  const W=createRace({seed:1,level:2,runners:[p],countdown:0,course:C});
  function step(x=0,z=0,jump=false){
    W.step({me:{x,z,jump,slide:false,use:false}});W.ev.length=0;
  }
  function put(x,z){
    Object.assign(p,newRunner('me'),{x,z,y:.09,yaw:Math.PI});
    for(let i=0;i<32;i++)step();
  }
  function go(x,z){
    const limit=1.5+Math.hypot(p.x-x,p.z-z)/4.3;
    for(let t=0;t<limit;t+=DT){
      const dx=x-p.x,dz=z-p.z,D=Math.hypot(dx,dz);
      if(D<.6)return true;
      step(dx/D,dz/D);
    }
    return false;
  }
  return {C,p,W,step,go,put};
}
test('park registration, existing profile, repeatable passport and safe jetty',async()=>{
  assert.equal(LANDS.filter(k=>k==='park').length,1);
  assert.equal((await openPlace(placeOf('park'))).makeCourse,makeCourse);
  assert.equal(new Set(gates.map(g=>g.id)).size,30);
  const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
  const s=createProfile('test',storage);s.tell('boat');s.tell('park.glow');s.tell('park.glow');
  const q=createProfile('test',storage);assert(q.told('boat')&&q.told('park.glow'));
  const {C,p,put,go}=setup();
  for(const g of visits){
    put(g.x,g.z+1.55);
    assert.ok(p.ground&&p.y===0&&dist(g,p)<2,g.id+' gate');
    for(const done of [false,true]){
      const a=landing(g,done);put(a.x,a.z);assert(p.ground&&p.y===0,g.id+' exit');
    }
  }
  put(C.start.x,C.start.z);assert(go(C.jetty.x,C.jetty.z));assert(go(0,30));assert(p.ground);
  assert.equal(floorAt(C,0,350,2),-Infinity);
});
test('jump to the right, turn, stop and repeat without sinking or drift',()=>{
  const {put,step,p}=setup();put(0,211);
  for(let n=0;n<10;n++){
    const s=n%2?-1:1,from=p.x;
    let height=0;
    for(let i=0;i<90;i++){
      step(i<23?s:0,0,i<10);height=Math.max(height,p.y);
      assert(Number.isFinite(p.x+p.y+p.z));
    }
    assert(height>1.3&&height<2.8);
    assert((p.x-from)*s>1.4);assert(p.ground);assert.equal(p.y,0);assert(Math.abs(p.vx)<.05);
  }
  assert(Math.abs(p.x)<.1);
});
const lens=()=>createCamera({aspect:16/9,position:{set(x,y,z){Object.assign(this,{x,y,z});}},lookAt(){},updateProjectionMatrix(){}});
test('a held side run stays straight across the screen through a jump and a reversal',()=>{
  const {C,p,put,step}=setup(),cam=lens(),dir={};
  put(0,208);cam.follow(p,DT,{C,snap:true});
  let high=0;
  for(let i=0;i<235;i++){
    const yaw=p.yaw;
    heading(cam.yaw,i<105?1:i<210?-1:0,0,dir);
    step(dir.x,dir.z,i>=22&&i<54);cam.follow(p,DT,{C});
    high=Math.max(high,p.y);
    assert(Math.abs(turn(p.yaw-yaw))<0.29);
    assert(Math.abs(p.z-208)<0.01);
    assert(Math.abs(cam.now.y)<0.01);
    if(i===104)assert(p.x>11);
  }
  assert(high>1.8&&p.x<1&&p.ground);
  assert.equal(p.vx,0);
  cam.follow(p,DT,{C,lookX:50});
  assert(Math.abs(turn(cam.yaw-Math.PI))>.2);
});
test('a tapped jump releases gradually, lands early and can immediately jump again',()=>{
  const {p,put,step}=setup();put(0,194);step(0,0,true);
  let high=p.y;
  for(let i=0;i<36;i++){
    const v=p.vy;step();
    assert(v-p.vy<2.3);high=Math.max(high,p.y);
  }
  assert(p.ground&&high>.5&&high<1);step(0,0,true);assert(p.vy>9);
});
test('hard landings have the same camera dip on fast and slow frames',()=>{
  const {p,put}=setup();put(0,194);
  function dip(n){
    const c=lens();c.follow(p,DT,{snap:true});c.kick(24);
    for(let i=0;i<n;i++)c.follow(p,.1/n);
    return c.dip;
  }
  const d=dip(1);assert(d<-.01&&d>-.1);
  assert(Math.abs(d-dip(12))<1e-8);
});
test('walk all eight stops and stay inside the shell on the full outer loop',()=>{
  const {C,put,go,p}=setup();put(...ring(0,8));
  for(let i=1;i<=96;i++){
    const [x,z]=loop(i/96);assert(C.park.ground.sd(x,z)<-3);assert(go(x,z),'segment '+i);
  }
  assert.equal(p.falls,0);
});
for(const [id,path] of Object.entries(walk))test('walk '+id+' to its final bell',()=>{
  const {put,go,p}=setup(),g=byId[id];put(g.x,g.z+1);
  for(const [a,b] of path)assert(go(g.x+a,g.z+b),id+' '+[a,b,p.x,p.z]);
  if(id!=='maze')assert(p.y>1.4);
});
for(const g of [...rides,...stations.slice(1)])test(g.id+' '+(g.index??'')+' continuous at 60 and 12 Hz',()=>{
  let speed=0,turn=0;
  for(const hz of [60,12]){
    let prev=seat(g,-.1);
    for(let i=0;i<=g.seconds*hz;i++){
      const a=seat(g,i/hz);
      assert(Number.isFinite(a.x+a.y+a.z+a.f[0]+a.u[0]));
      assert(Math.abs(Math.hypot(...a.f)-1)<.01&&Math.abs(Math.hypot(...a.u)-1)<.01);
      assert(Math.abs(a.f.reduce((v,f,j)=>v+f*a.u[j],0))<.01);
      assert(a.u[1]>.5&&a.y>.15);
      speed=Math.max(speed,hz*Math.hypot(a.x-prev.x,a.y-prev.y,a.z-prev.z));
      turn=Math.max(turn,Math.hypot(...a.f.map((v,j)=>v-prev.f[j]))*hz);
      prev=a;
    }
  }
  if(process.argv.includes('--show'))console.log(g.id,g.index??'',speed.toFixed(2),turn.toFixed(2));
  assert(speed<32,'speed '+speed);assert(turn<3.8,'turn '+turn);
  assert.deepEqual(seat(g,g.seconds+1).f,seat(g,g.seconds).f);
  if(linear(g))assert(track(g.id).L>50);
});
test('walk every marked spoke and district shortcut from end to end',()=>{
  const {C,put,go,p}=setup();
  for(const [i,{pts}] of C.park.routes.entries()){
    put(...pts[0]);
    for(const [x,z] of pts.slice(1))assert(go(x,z),'path '+i+' blocked at '+[p.x,p.z]);
    for(const [x,z] of pts.slice(0,-1).reverse())assert(go(x,z),'return path '+i+' blocked at '+[p.x,p.z]);
    assert.equal(p.falls,0);
  }
});
test('a running jump to either shop keeps the lens outside the awning',()=>{
  const {C,p,put,step}=setup();
  for(const sign of [-1,1]){
    const camera={aspect:16/9,position:{set(x,y,z){Object.assign(this,{x,y,z});}},lookAt(){},updateProjectionMatrix(){}};
    const cam=createCamera(camera);
    put(0,194);cam.follow(p,DT,{C,snap:true});
    for(let i=0;i<145;i++){
      step(i<105?sign:0,0,i>=22&&i<35);cam.follow(p,DT,{C});
      assert(Math.abs(camera.position.x)<6.16);
    }
    assert(Math.abs(p.x)>9);assert.equal(p.z,194);
  }
});

test('both edges of the bridge are solid through every turn and the ramp stays flush',()=>{
  const {C}=setup();
  for(const [id,h] of [['wind',1.6],['canopy',1.8]]){
    const g=byId[id],path=walk[id];
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i];
      for(const side of [-1.4,0,1.4])for(let n=0;n<=40;n++){
        const a=g.x+x+(u-x)*n/40+(x===u?side:0);
        const b=g.z+z+(v-z)*n/40+(z===v?side:0);
        const want=i===1?h*Math.min(1,(g.z-b)/(-v-1.7)):h;
        assert(Math.abs(floorAt(C,a,b,h,1e-5)-want)<1e-6,id+' deck mismatch at '+[a,b]);
      }
    }
  }
});
test('the maze route stays clear of hedge corners and the overhead view never catches a hedge',()=>{
  const {C,p,put,step}=setup(),g=byId.maze;
  const eye={aspect:16/9,position:{set(x,y,z){Object.assign(this,{x,y,z});}},lookAt(){},updateProjectionMatrix(){}};
  const cam=createCamera(eye);
  put(g.x,g.z+2);cam.follow(p,DT,{C,snap:true});cam.hands=30;
  for(const [a,b] of walk.maze){
    for(let i=0;i<180;i++){
      const dx=g.x+a-p.x,dz=g.z+b-p.z,d=Math.hypot(dx,dz);
      if(d<.5)break;
      const {x,y,z}=eye.position;
      step(dx/d,dz/d);cam.follow(p,DT,{C});
      assert(Math.hypot(x-eye.position.x,y-eye.position.y,z-eye.position.z)<.2);
      assert(eye.position.y>5&&p.ground);
      for(const wall of C.park.walls)if(wall.style==='hedge'){
        const gap=Math.hypot(Math.max(0,Math.abs(wall.x-p.x)-wall.w/2),Math.max(0,Math.abs(wall.z-p.z)-wall.b/2));
        assert(gap>1.1,'hedge pinches route at '+[p.x,p.z]);
      }
    }
    assert(Math.hypot(g.x+a-p.x,g.z+b-p.z)<.5);
  }
});
test('a turning beam blocks the camera along its current axis only',()=>{
  const beam={kind:'box',cx:0,cy:3,cz:0,hx:7,hz:.7,h:.5,turns:true,cyaw:Math.PI/2};
  const C={near:()=>[beam]};
  assert(clear(C,-3,2.8,5,3,2.8,5)<1);
  assert.equal(clear(C,5,2.8,-3,5,2.8,3),1);
});

test('the compact main avenue is at most 185 metres and each vehicle misses every building',()=>{
  const {C}=setup();
  assert(dist(C.start,C.areas[5])<=185);
  for(const g of rides){
    for(let i=0;i<500;i++){
      const a=seat(g,i/500*g.seconds);
      for(const {x,z,w,b,h,style} of C.park.walls){
        if(a.y>h+.2)continue;
        const gap=Math.hypot(Math.max(0,Math.abs(a.x-x)-w/2),Math.max(0,Math.abs(a.z-z)-b/2));
        assert(gap>=2,g.id+' meets '+style+' at '+[x,z]);
      }
    }
  }
});
