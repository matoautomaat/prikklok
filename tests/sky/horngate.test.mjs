// THE HORNED GATE on the dark mountain: the way into 牛肉面's yard. It is shut while its three guards stand, and nobody is ever locked in or out for good.
import test from 'node:test';
import assert from 'node:assert/strict';
import { C, shut, reach, stand } from './horngate_walker.mjs';
import { YARD as LAST, inside, homeCourse } from './bull_home.mjs'; import { view } from '../../web/sky/places/peak_turn.js'; // everything here in the numbers of home
import { FORE as YARD, MOVED } from '../../web/sky/places/peak_road.js'; // behind the gate lies the old Slag Yard, the beginning of the long road to him
import { GATE, POSTS, FLOORS, STAKES, beside } from '../../web/sky/places/peak_gate.js';
import { createRule, KEEP, AWAY } from '../../web/sky/echo/peak_gate.js';
import { makeCourse as serverCourse } from '../../supabase/functions/echo/sky/places/peak.js';
import { big, clear } from '../../web/sky/camera.js';
import { combatGround } from '../../web/sky/combat/profile_ground.js';
import { floorAt, createRace, newRunner, DT } from '../../web/sky/sim.js';
import { createWild } from '../../web/sky/echo/wild.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
const { hypot, sin, cos } = Math, H = C.horn, doors = [...H.leaves, H.wicket], home = C.raw.homes.find(h => h.id === 'pk_horngate'), road = [-46, 21], yard = `${YARD.x},${YARD.z}`, court = '-60,12';

test('shut: from the road you reach the camp and the court but not the yard, on foot or with two jumps and the umbrella', () => {
  shut(true); for (const jump of [false, true]) { const s = reach(...road, { jump }); assert.ok(s.has('-61,28'), 'no way into the camp'); assert.ok(s.has(court), 'no way to the gate'); assert.ok(![...s].some(k => { const [x, z] = k.split(',').map(Number); return inside({ x, y: 0, z }); }), 'somebody got past the gate' + (jump ? ' with jumps' : '')); }
});
test('shut: no crack in the palisade beside the road either, every ten centimetres of it, straight on and slanting', () => { // the walker above only tries whole metres: beside the right pier there was a gap of seventy centimetres
  shut(true); const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C });
  for (let z = -19; z <= 20; z += .1) for (const lean of [-.7, 0, .7]) { Object.assign(p, newRunner('me'), { x: -50.6, y: .02, z }); p.last = { x: p.x, y: 0, z }; for (let t = 0; t < .7; t += DT) { W.step({ me: { x: -1 / hypot(1, lean), z: lean / hypot(1, lean) } }); W.ev.length = 0; } assert.ok(!inside(p), `through the palisade at z ${z.toFixed(1)}, now at ${p.x.toFixed(1)},${p.z.toFixed(1)}`); }
});
test('open: the way goes on through the gate to the road, and from there back out, also by the old path along the wicket', () => {
  shut(false); const s = reach(...road); assert.ok(s.has(yard) && s.has('-57,-3')); const b = reach(YARD.x, YARD.z); assert.ok(b.has(road.join()) && b.has(court)); assert.ok(b.has('-49,-13'), 'the old path');
});
test('the old yard and the start of the path are where they were; he and his stand went to the end of the road', () => {
  assert.deepEqual([YARD.x, YARD.z, YARD.r], [-68, -14, 15]); const g = C.guards.find(q => q.id === 'ashyoke'); assert.deepEqual([LAST.x, LAST.z, LAST.r], [YARD.x + MOVED[0], YARD.z + MOVED[1], 15]); assert.ok(hypot(g.x - LAST.x, g.z - LAST.z) < 9); assert.ok(C.trails.some(t => JSON.stringify(t).includes('-49.2')) || JSON.stringify(C.paths || C.trails).includes('-49.2'));
  for (let a = 0; a < 6.28; a += .1) for (const r of [0, 4, 8, 12]) assert.ok(Math.abs(floorAt(C, YARD.x + r * sin(a), YARD.z + r * cos(a), 1)) < .1 && Math.abs(floorAt(C, LAST.x + r * sin(a), LAST.z + r * cos(a), 1)) < .1, 'the floor of the yard'); for (const [x, z, r] of FLOORS) assert.ok(hypot(x - YARD.x, z - YARD.z) > r + 7, 'new ground in the middle of the yard');
});
test('the guards stand before the gate, on free ground, left, right and between', () => {
  assert.equal(POSTS.length, home.slots); for (const [x, z] of POSTS) { assert.ok(stand(x, z) !== null && Math.abs(stand(x, z)) < .1); assert.ok(!inside({ x, y: 0, z })); assert.ok(hypot(x - GATE.x, z - GATE.z) < 6); } for (let i = 0; i < 3; i++) for (let k = 0; k < i; k++) assert.ok(hypot(POSTS[i][0] - POSTS[k][0], POSTS[i][1] - POSTS[k][1]) > 2.3);
});
test('in a fight the shut gate, its piers and the palisade are walls for everybody: nobody walks, strikes or looks through them, and the open gate lets you through', () => {
  const { visible, floor } = combatGround(C), at = (r, f) => { const [x, z] = beside(r, f); return { x, y: 0, z }; };
  const walk = () => { const s = new Set(['-60,12']), todo = [[-60, 12]]; let through = 0, over = 0; while (todo.length) { const [x, z] = todo.pop(); for (const [dx, dz] of [[.25, 0], [-.25, 0], [0, .25], [0, -.25]]) { const X = x + dx, Z = z + dz, k = X + ',' + Z; if (s.has(k) || X < -74 || X > -48 || Z < -14 || Z > 20 || !(Math.abs(floor(X, Z, 0)) < .42) || !visible({ x, y: 0, z }, { x: X, y: 0, z: Z })) continue; s.add(k); todo.push([X, Z]); if (inside({ x: X, y: 0, z: Z })) through++; if (X > -51.8) over++; } } return { through, over, all: s.size }; };
  shut(true); const a = walk(); assert.ok(a.all > 1500, a.all + ' places in the court'); assert.equal(a.through, 0, 'through the shut gate'); assert.equal(a.over, 0, 'through the palisade');
  for (let r = -5; r <= 5; r += .1) for (const q of [-1.5, 0, 1.5]) assert.ok(!visible(at(r, 2.2), at(r + q, -2.4)), 'seen through at ' + r.toFixed(1));
  shut(false); const b = walk(); assert.ok(b.through > 500, b.through + ' places in the yard'); assert.ok(visible(at(0, 3), at(0, -3))); for (const s of doors) assert.ok(big(s));
  const far = serverCourse({ level: 1 }); far.late(); const S = homeCourse(far); assert.equal(S.seed, C.seed); assert.equal(S.solids.length, C.solids.length); assert.deepEqual(far.homes, C.raw.homes.map(h => { const { closed, ...q } = h; return q; }));
});

test('in a fight the low stakes are a wall too, every one of them: a dash took you through a short one, out to the edge above the lava', () => { // only what is wider than 1.3 counts in a fight (camera.js: big)
  const { visible } = combatGround(C); for (const [x, z, yaw, k] of STAKES) for (const u of [-.9, 0, .9]) { const c = Math.cos(yaw), s = Math.sin(yaw), at = f => ({ x: x + u * k * c + f * s, y: 0, z: z - u * k * s + f * c }); assert.ok(!visible(at(-.9), at(.9)) && !visible(at(.9), at(-.9)), `through the stakes at ${x.toFixed(1)},${z.toFixed(1)}`); }
});
const rig = (o = {}) => { const me = view({ ...{ x: 386, y: 0, z: -21 } }), list = new Map(), t = { beaten: false, friend: false, fight: false }, put = k => list.set('g' + k, { id: 'g' + k, home, wild: { slot: k } }); C.raw.wilds = () => list; if (!o.none) for (let k = 0; k < 3; k++) put(k); const R = createRule(C.raw, { me: me.raw, beaten: () => t.beaten, friend: () => t.friend, fighting: () => t.fight }); const run = s => { for (let i = 0; i < s * 10; i++) R.update(.1); }; list.set('else', { home: C.raw.homes[0], wild: { slot: 0 } }); return { me, list, t, put, R, run }; };
test('the lens of a fight looks through the shut gate, so with your back against it you still see the fight; the rules never do', () => {
  shut(true); const look = r => { const [ax, az] = beside(r, 3), [bx, bz] = beside(r, -4); return clear(C, ax, 1, az, bx, 3, bz); };
  for (const r of [-1.9, -.6, .6, 1.9]) { assert.ok(look(r) < 1, `a blow goes through at ${r}`); clear.tight = true; const free = look(r); clear.tight = false; assert.equal(free, 1, `the lens stops at ${r}`); } shut(false);
});
test('it is shut while they stand and opens when the last has fallen; one by one is good too', () => {
  const g = rig(); g.run(60); assert.ok(!g.R.open && doors.every(s => !s.gone)); g.list.delete('g0'); g.run(5); assert.ok(!g.R.open); g.list.delete('g1'); g.run(5); assert.ok(!g.R.open); assert.equal(g.R.fallen, 2); g.list.delete('g2'); g.run(1); assert.ok(g.R.open && doors.every(s => s.gone)); assert.equal(g.R.why, 'fallen'); g.R.free();
  const q = rig(); q.run(1); q.list.delete('g0'); q.run(100); q.put(0); q.run(1); q.list.delete('g1'); q.run(100); q.put(1); q.list.delete('g2'); q.run(1); assert.ok(q.R.open, 'one that came back meanwhile has fallen all the same'); q.R.free();
  const n = rig(); n.run(1); for (let k = 0; k < 3; k++) { n.put(k); n.list.get('g' + k).rest = 15; } n.run(1); assert.ok(n.R.open, 'their next life is on the list at once, but not there yet'); n.R.free();
  const w = rig(); w.run(1); w.list.delete('g0'); w.run(1); w.put(0); w.run(KEEP + 5); w.list.delete('g1'); w.run(1); w.put(1); w.run(1); w.list.delete('g2'); w.run(1); assert.ok(!w.R.open, 'too long ago'); w.R.free();
});
test('the next six minutes begin in the middle of the fight: who has fallen has fallen, and who got away with his life still stands', () => {
  const o = k => ({ id: 'n' + k, home, wild: { slot: k }, B: null, rest: 0 }), begin = () => { const g = rig(); g.run(1); for (let k = 0; k < 3; k++) { g.list.get('g' + k).inCombat = true; g.list.get('g' + k).B = {}; } g.run(5); for (let k = 0; k < 3; k++) g.list.set('n' + k, o(k)); g.run(5); assert.ok(!g.R.open); return g; };
  const g = begin(); for (let k = 0; k < 3; k++) g.list.delete('g' + k); g.run(.2); assert.ok(g.R.open); assert.equal(g.R.why, 'fallen'); assert.ok(home.closed()); g.R.free();
  const l = begin(); l.list.delete('g0'); for (const k of ['g1', 'g2']) l.list.get(k).inCombat = false; l.run(1); assert.equal(l.R.fallen, 1); l.list.delete('g1'); l.list.delete('g2'); l.run(20); assert.ok(!l.R.open, 'two only walked home'); assert.equal(l.R.fallen, 1); l.R.free();
});
test('the real animals of the land: their places are taken again only after a rest, also when the next six minutes began in the fight', () => {
  const B = () => ({ r: .6, h: 2, root: { position: {}, rotation: {}, visible: true }, place() { return this; }, walk() {}, do() {}, mood() {}, lookAt() { return this; }, glow() { return this; }, fade() { return this; }, scale() {} }), me = view({ x: 396, y: 0, z: -13, vx: 0, vz: 0 });
  let now = 20000 * 86400000; while (wildsAt(now, C.homes).find(w => w.home === home.id).id.split('.').pop() === wildsAt(now + 12000, C.homes).find(w => w.home === home.id).id.split('.').pop()) now += 1000; // twelve seconds before the next six minutes
  const W = createWild({ C: C.raw, W: { ev: [] }, w: { tier: 'low', camera: null, fx: { burst() {} }, scene: { add() {}, remove() {} } }, beasts: { ready: () => true, load: () => Promise.resolve(), free() {}, make: B }, me: me.raw, sky: () => ({ phase: 'noon', weather: 'clear' }) }), R = createRule(C.raw, { me: me.raw });
  const run = s => { for (let i = 0; i < s * 30; i++) { now += 1000 / 30; if (i % 30 === 0) W.set(wildsAt(now, C.homes)); W.update(1 / 30, now / 1000); R.update(1 / 30); } }, there = () => [...W.list.values()].filter(o => o.home === home && o.B);
  const real = Date.now; Date.now = () => now; try {
    run(6); const l = there(); assert.equal(l.length, 3); const window = () => wildsAt(now, C.homes).find(w => w.home === home.id).id.split('.').pop(), was = window(); for (const o of l) { o.inCombat = true; o.held = true; } run(20); assert.notEqual(window(), was); assert.ok(!R.open); assert.equal([...W.list.values()].filter(o => o.home === home).length, 3, 'a guard keeps his post when the next six minutes begin: nobody stands beside him'); assert.equal(there().length, 3);
    for (const o of l) W.fell(o.wild.id); run(.1); assert.ok(R.open); assert.equal(R.why, 'fallen'); for (const o of W.list.values()) if (o.home === home) assert.ok(o.rest > 10); run(60); assert.equal(there().length, 0, 'they stand there again at once');
  } finally { Date.now = real; R.free(); W.dispose(); }
});
test('whoever of the three has fallen stays away while it counts, also when you went down yourself: the next try meets fewer of them, and the last one opens it', () => {
  const g = rig(), at = k => ({ wild: { slot: k } }); g.run(1); g.list.delete('g0'); g.run(20); g.put(0); g.run(1); assert.ok(home.closed(at(0))); assert.ok(!home.closed(at(1)) && !home.closed(at(2))); assert.equal(g.R.fallen, 1);
  g.run(200); assert.ok(home.closed(at(0)), 'back before the next try'); g.list.delete('g1'); g.run(1); g.put(1); g.run(1); assert.ok(home.closed(at(1)) && !g.R.open); g.run(KEEP - 190); assert.ok(!home.closed(at(0)) && home.closed(at(1)), 'in the end he comes back'); g.R.free();
  const q = rig(); q.run(1); for (let k = 0; k < 3; k++) { q.list.delete('g' + k); q.run(60); q.put(k); q.run(1); } assert.ok(q.R.open); assert.equal(q.R.why, 'fallen'); q.R.free();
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
