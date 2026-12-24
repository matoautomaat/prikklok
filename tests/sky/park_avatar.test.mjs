import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import {byId} from '../../web/sky/places/park.js';
import {rides,seat} from '../../web/sky/places/park_rides.js';
import {rows,riderPoint} from '../../web/sky/echo/park/seats.js';
import {sitPlayer,bankPlayer,portrait} from '../../web/sky/echo/park/occupant.js';

test('the sit clip stays on its own cushion through banks, crests and spinning seats',()=>{
  const root=new T.Group(),touch=new T.Vector3(),forward=new T.Vector3();
  for(const g of rides){
    const from={x:g.x,y:0,z:g.z,yaw:Math.PI};
    for(let i=0;i<120;i++){
      const elapsed=1.6+(g.seconds-1.6)*i/120;
      const r={g,from,seat:seat(g,elapsed,Math.sin(i*.07)),elapsed},at={},motion={};
      sitPlayer(r,at,motion);
      assert.equal(motion.anim,'sit');
      root.position.copy(at);root.rotation.set(0,at.yaw,0);
      bankPlayer(r,root);
      const row=rows(g)[0],cushion=riderPoint(r.seat,-row.x,row.y,row.z);
      root.localToWorld(touch.set(0,.42,-.06));
      assert(touch.distanceTo(cushion)<1e-5,g.id+' lost contact at '+elapsed);
      root.getWorldDirection(forward);
      assert(forward.distanceTo(new T.Vector3().fromArray(r.seat.f).normalize())<1e-5);
    }
    assert.deepEqual(from,{x:g.x,y:0,z:g.z,yaw:Math.PI});
  }
});

test('the railway boarding arc starts at the gate and clears the platform before crossing it',()=>{
  const g=byId.rail,from={x:g.x,y:0,z:g.z+1.55,yaw:Math.PI};
  const at={},motion={};
  for(let i=0;i<=100;i++){
    const elapsed=i/60;
    sitPlayer({g,from,seat:seat(g,elapsed),elapsed},at,motion);
    if(!i){assert.equal(at.x,from.x);assert.equal(at.y,0);assert.equal(at.z,from.z);}
    if(at.z>=g.z+3.75)assert(at.y>9.85);
  }
  assert.equal(motion.anim,'sit');
});

test('the photo view fits both sides of each row on phones and wide screens',()=>{
  const target=new T.Vector3(),v=new T.Vector3();
  for(const aspect of [.44,1.9]){
    const c=new T.PerspectiveCamera(aspect<.87?72:62,aspect,.08,1400);
    for(const g of rides)for(let i=0;i<36;i++){
      const car=seat(g,g.seconds*i/36,Math.sin(i));
      portrait({g,seat:car},c.position,target,c.up,aspect,0,0);
      c.lookAt(target);c.updateMatrixWorld();
      for(const row of rows(g))for(const side of [-1,1])for(const y of [.04,1.08]){
        riderPoint(car,side*(row.x+.31),row.y+y,row.z,v).project(c);
        assert(Math.abs(v.x)<.94&&Math.abs(v.y)<.94&&v.z<1,g.id+' cropped at aspect '+aspect);
      }
    }
  }
});
