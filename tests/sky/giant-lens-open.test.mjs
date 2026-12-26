// The lens in a fight with a giant under the open sky: all round the edge of its ground, with rock, a claw or nothing behind you, you are
// whole in the picture, nothing stands before you, and the giant is in it as well. It used to look down on your crown from 3 metres.
// node --test tests/sky/giant-lens-open.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera, clear } from '../../web/sky/camera.js';
import { hit } from '../../web/sky/lens.js';
import { floorAt } from '../../web/sky/sim.js';
import { giantLens } from '../../web/sky/combat/view_giant_cam.js';
import { combatFraming, steer } from '../../web/sky/combat/framing.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';
import { makeCourse as bellwater } from '../../web/sky/places/bellwater.js';
import { makeCourse as skerry } from '../../web/sky/places/skerry.js';
const L = { peak: peak({ level: 2 }), bellwater: bellwater({ level: 2 }), skerry: skerry({ level: 2 }) }; for (const c of Object.values(L)) c.late?.();
const {sin,cos,atan2,hypot,PI,min,max,abs,exp}=Math, DT=1/60;
const LAND={nian:'peak',donderwiek:'peak',bellhart:'bellwater',skerrok:'skerry'}, TALL={nian:7.3,donderwiek:10.4,bellhart:8,skerrok:7};
function run(id,aspect,k,near,out=0.9,secs=4){ const C=L[LAND[id]],g=C.guards.find(q=>q.id===id),a=k/24*PI*2,W=id==='nian'?[C.walls.ring]:id==='donderwiek'?C.walls.claws:null; let at=null;
 for(let r=3;r<(id==='nian'||id==='donderwiek'?30:g.r);r+=.25){const x=g.x+sin(a)*r,z=g.z+cos(a)*r,y=floorAt(C,x,z,g.y+1.5); if(!(abs(y-g.y)<1.6)||[...C.near(x,z)].some(s=>!s.gone&&s.wall&&s.cy>y+1&&s.cy-s.h<y+1&&(s.kind==='cyl'?hypot(x-s.cx,z-s.cz)-s.r:s.sd?s.sd(x,z,y+1):9)<out)||W?.some(s=>s.cy>y+1&&s.cy-s.h<y+1&&(s.kind==='cyl'?hypot(x-s.cx,z-s.cz)-s.r:s.sd?s.sd(x,z,y+1):9)<out))break; at={x,y,z,r};}
 if(!at)return null; const n=min(near,at.r),e={boss:true,x:at.x-sin(a)*n,y:g.y,z:at.z-cos(a)*n},me={x:at.x,y:at.y,z:at.z,vx:0,vy:0,vz:0,ground:{},yaw:0};
 const camera=new PerspectiveCamera(50,aspect,.2,900),cam=createCamera(camera),lens=giantLens(camera,cam),view=combatFraming(),to=atan2(e.x-me.x,e.z-me.z);let spin=0;const d=hypot(e.x-me.x,e.z-me.z);
 cam.walls=W;cam.yaw=to;cam.pitch=.3;cam.follow(me,DT,{C,snap:true,still:true});cam.yaw=to;let first=null;
 for(let i=0;i<secs*60;i++){ lens.round?.(view,DT,C,me,to,d,false); const t=steer({e,me,yaw:cam.yaw-(lens.side||0),now:cam.now,fov:50,aspect,tight:true});spin+=(max(-3,min(3,t*4))-spin)*(1-exp(-8*DT));cam.yaw+=spin*DT;lens.aim(view,DT,d,TALL[id],false,me);view.through=false;cam.view=view;const w=cam.walls;if(lens.round)cam.walls=null;cam.follow(me,DT,{C,still:true});cam.walls=w;}
 camera.updateMatrixWorld(true);const P=(x,y,z)=>new Vector3(x,y,z).project(camera),E=camera.position; clear.firm=clear.tight=true;const u=clear(C,me.x,me.y+1.35,me.z,E.x,E.y,E.z);clear.firm=clear.tight=false;let hid=u<.97; {const dx=E.x-me.x,dz=E.z-me.z,l=hypot(dx,dz);for(const s of W||[])if(s.kind==='cyl'&&s.cy>me.y+1.2&&s.cy-s.h<E.y&&hit(s,me.x,me.z,dx/l,dz/l,l,0)<l-.05)hid=true;}
 const f=P(me.x,me.y,me.z),c=P(me.x,me.y+1.75,me.z),h=P(e.x,e.y+TALL[id]*.8,e.z),m=P(e.x,e.y+TALL[id]*.4,e.z); return {k,r:at.r,d,hid,side:lens.side,dist:cam.now.dist,pitch:cam.now.pitch,feet:f.y,fx:f.x,head:[h.x,h.y],mid:[m.x,m.y,m.z],ok:!hid&&f.y>-.9&&abs(f.x)<.9&&c.y<.95&&m.z<1&&abs(m.x)<.95&&abs(m.y)<1}; }

// near: as close as it is ever drawn (view_giant_*.js, room), and a few steps away. lost: spots in a corner of the rock where only you are in the picture
for (const [id, near] of [['nian', 5], ['donderwiek', 4], ['bellhart', 4], ['skerrok', 5]]) for (const [name, aspect, lost] of [['lying', 844 / 390, 2], ['upright', 390 / 844, 3]]) test(`${id}, phone ${name}: you whole and the giant in the picture, all round`, () => {
  for (const d of [near, 7]) {
    let n = 0, out = 0; for (let k = 0; k < 24; k++) { const q = run(id, aspect, k, d); if (!q) continue; n++; const at = `${d} m, place ${k}`; assert.ok(!q.hid, at + ': something stands before you'); assert.ok(q.feet > -.9 && Math.abs(q.fx) < .9, at + ': you are at the edge'); assert.ok(q.pitch < .9, at + ': it looks down on your crown'); if (!q.ok) out++; }
    assert.ok(n > 20, n + ' places'); assert.ok(out <= (id === 'nian' || id === 'donderwiek' ? lost : 0), `${d} m: the giant is out of the picture at ${out} places`);
  }
});
