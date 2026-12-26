// THE HORNED GATE on the dark mountain: the way into Warlord Ashyoke's yard. It is shut while its three guards stand, and nobody is ever locked in or out for good.
import test from 'node:test';
import assert from 'node:assert/strict';
import { C, shut, reach, stand } from './horngate_walker.mjs';
import { YARD } from '../../web/sky/places/peak.js';
import { GATE, POSTS, FLOORS, beside } from '../../web/sky/places/peak_gate.js';
import { createRule, inside, KEEP, AWAY } from '../../web/sky/echo/peak_gate.js';
import { makeCourse as serverCourse } from '../../supabase/functions/echo/sky/places/peak.js';
import { big } from '../../web/sky/camera.js';
import { floorAt } from '../../web/sky/sim.js';
const { hypot, sin, cos } = Math, H = C.horn, doors = [...H.leaves, H.wicket], home = C.homes.find(h => h.id === 'pk_horngate'), road = [-46, 21], yard = `${YARD.x},${YARD.z}`, court = '-60,12';

test('shut: from the road you reach the camp and the court but not the yard, on foot or with two jumps and the umbrella', () => {
  shut(true); for (const jump of [false, true]) { const s = reach(...road, { jump }); assert.ok(s.has('-61,28'), 'no way into the camp'); assert.ok(s.has(court), 'no way to the gate'); assert.ok(![...s].some(k => { const [x, z] = k.split(',').map(Number); return inside({ x, y: 0, z }); }), 'somebody got past the gate' + (jump ? ' with jumps' : '')); }
});
test('open: the way goes on through the gate to him, and from his yard back out, also by the old path along the wicket', () => {
  shut(false); const s = reach(...road); assert.ok(s.has(yard) && s.has('-57,-3')); const b = reach(YARD.x, YARD.z); assert.ok(b.has(road.join()) && b.has(court)); assert.ok(b.has('-49,-13'), 'the old path');
});
test('the yard, the floor, his stand and the start of the path are where they were', () => {
  assert.deepEqual([YARD.x, YARD.z, YARD.r], [-68, -14, 15]); const g = C.guards.find(q => q.id === 'ashyoke'); assert.ok(hypot(g.x - YARD.x, g.z - YARD.z) < 9); assert.ok(C.trails.some(t => JSON.stringify(t).includes('-49.2')) || JSON.stringify(C.paths || C.trails).includes('-49.2'));
  for (let a = 0; a < 6.28; a += .1) for (const r of [0, 4, 8, 12]) assert.ok(Math.abs(floorAt(C, YARD.x + r * sin(a), YARD.z + r * cos(a), 1)) < .1, 'the floor of the yard'); for (const [x, z, r] of FLOORS) assert.ok(hypot(x - YARD.x, z - YARD.z) > r + 7, 'new ground in the middle of the yard');
});
test('the guards stand before the gate, on free ground, left, right and between', () => {
  assert.equal(POSTS.length, home.slots); for (const [x, z] of POSTS) { assert.ok(stand(x, z) !== null && Math.abs(stand(x, z)) < .1); assert.ok(!inside({ x, y: 0, z })); assert.ok(hypot(x - GATE.x, z - GATE.z) < 6); } for (let i = 0; i < 3; i++) for (let k = 0; k < i; k++) assert.ok(hypot(POSTS[i][0] - POSTS[k][0], POSTS[i][1] - POSTS[k][1]) > 2.4);
});
test('a fight has the same walls with the gate open or shut, here and on the server', () => {
  for (const s of doors) assert.ok(!big(s)); const S = serverCourse({ level: 1 }); S.late(); assert.equal(S.seed, C.seed); assert.equal(S.solids.length, C.solids.length); assert.deepEqual(S.homes, C.homes.map(h => { const { closed, ...q } = h; return q; }));
});

const rig = (o = {}) => { const me = { x: -46, y: 0, z: 21 }, list = new Map(), t = { beaten: false, friend: false, fight: false }, put = k => list.set('g' + k, { id: 'g' + k, home, wild: { slot: k } }); C.wilds = () => list; if (!o.none) for (let k = 0; k < 3; k++) put(k); const R = createRule(C, { me, beaten: () => t.beaten, friend: () => t.friend, fighting: () => t.fight }); const run = s => { for (let i = 0; i < s * 10; i++) R.update(.1); }; list.set('else', { home: C.homes[0], wild: { slot: 0 } }); return { me, list, t, put, R, run }; };
test('it is shut while they stand and opens when the last has fallen; one by one is good too', () => {
  const g = rig(); g.run(60); assert.ok(!g.R.open && doors.every(s => !s.gone)); g.list.delete('g0'); g.run(5); assert.ok(!g.R.open); g.list.delete('g1'); g.run(5); assert.ok(!g.R.open); assert.equal(g.R.fallen, 2); g.list.delete('g2'); g.run(1); assert.ok(g.R.open && doors.every(s => s.gone)); assert.equal(g.R.why, 'fallen'); g.R.free();
  const q = rig(); q.run(1); q.list.delete('g0'); q.run(100); q.put(0); q.run(1); q.list.delete('g1'); q.run(100); q.put(1); q.list.delete('g2'); q.run(1); assert.ok(q.R.open, 'one that came back meanwhile has fallen all the same'); q.R.free();
  const n = rig(); n.run(1); for (let k = 0; k < 3; k++) { n.put(k); n.list.get('g' + k).rest = 15; } n.run(1); assert.ok(n.R.open, 'their next life is on the list at once, but not there yet'); n.R.free();
  const w = rig(); w.run(1); w.list.delete('g0'); w.run(1); w.put(0); w.run(KEEP + 5); w.list.delete('g1'); w.run(1); w.put(1); w.run(1); w.list.delete('g2'); w.run(1); assert.ok(!w.R.open, 'too long ago'); w.R.free();
});
test('once open it stays open, and they come back later, but never into the back of who is inside', () => {
  const g = rig(); assert.ok(!home.closed()); g.run(1); for (let k = 0; k < 3; k++) g.list.delete('g' + k); g.run(1); assert.ok(home.closed()); g.run(AWAY + 5); assert.ok(!home.closed()); Object.assign(g.me, { x: YARD.x, z: YARD.z }); assert.ok(home.closed()); Object.assign(g.me, { x: -46, z: 21 }); g.t.fight = true; assert.ok(home.closed()); g.t.fight = false; for (let k = 0; k < 3; k++) g.put(k); g.run(60); assert.ok(g.R.open); g.R.free(); assert.equal(home.closed, undefined);
});
test('nobody is locked in or out: from inside, who beat him before, for a friend\'s fight, and when the guards are not there', () => {
  for (const [x, z] of [[YARD.x, YARD.z], [-54, -12.5], [-56, -4], beside(0, -2)]) { const g = rig(); Object.assign(g.me, { x, z }); g.run(.2); assert.ok(g.R.open, `locked in at ${x} ${z}`); assert.equal(g.R.why, 'inside'); g.R.free(); }
  const b = rig(); b.me.x = -30; b.t.beaten = true; b.run(1); assert.ok(!b.R.open, 'not before he comes near'); [b.me.x, b.me.z] = beside(0, 12); b.run(.2); assert.ok(b.R.open); b.R.free();
  const f = rig(); f.t.friend = true; f.run(.2); assert.ok(f.R.open); f.R.free(); const n = rig({ none: true }); n.run(4); assert.ok(n.R.open); n.R.free();
  const far = rig(); [far.me.x, far.me.z] = beside(0, 5); far.run(30); assert.ok(!far.R.open, 'only standing before it opens nothing'); far.R.free(); assert.ok(doors.every(s => s.gone), 'without its picture it stands open');
});
