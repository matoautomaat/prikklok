// In and out of the old Slag Yard: neither the golden drop nor the light sends you through the black palisade.
// node --test tests/sky/yard_door.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPlace, placeOf } from '../../web/sky/courses.js';
import { poseCourse } from '../../web/sky/kit.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';
import { shipOf } from '../../web/sky/echo/quest_place.js';
import { createRoad } from '../../web/sky/echo/quest_road.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { doorTo, inCamp, inYard } from '../../web/sky/echo/peak_door.js';
import { FORE, LIFT } from '../../web/sky/places/peak_road.js';
import { homeCourse } from './bull_home.mjs'; // everything here is in the numbers of his gate as at home: places/peak_turn.js
import { outAt } from '../../web/sky/places/peak_turn.js';
import { CAMP, FENCE, GATE, WICKET } from '../../web/sky/places/peak_gate.js';

const make = async () => { const C = homeCourse((await openPlace(placeOf('peak'))).makeCourse({ level: 0 })); C.late?.(); poseCourse(C, 0); return C; }, shut = (C, on) => { for (const s of [...C.horn.leaves, C.horn.wicket]) s.gone = !on; };
const cross = (a, b) => FENCE.some(([x, z, yaw, k]) => { const c = Math.cos(yaw), s = Math.sin(yaw), side = p => { const dx = p.x - x, dz = p.z - z; return [dx * c - dz * s, dx * s + dz * c]; }, [u, v] = side(a), [q, w] = side(b); if (v * w > 0) return false; const m = u + (q - u) * v / (v - w); return Math.abs(m) < 1.5 * k; }); // does this line go through a piece of the palisade
// a real runner with the real rules. see(p): where the drop hangs or the light flies
function walk(C, from, see, done, most) {
  const p = newRunner('me'), W = createRace({ seed: 1, level: 0, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }; Object.assign(p, { x: from.x, y: .05, z: from.z }); let t = 0; const cut = [];
  for (; t < most && !done(p); t += DT) { const o = see(p, t), dx = o.x - p.x, dz = o.z - p.z, l = Math.hypot(dx, dz) || 1; if (l < 9 && cross(p, o)) cut.push([p.x, p.z, o.x, o.z].map(v => +v.toFixed(1))); I.x = dx / l; I.z = dz / l; W.step({ me: I }); W.ev.length = 0; }
  return { ok: done(p), t, cut, p };
}

test('out: from the lower plate of the lift straight at the drop, through the side door, and the light goes the same way and on to the ship', async () => {
  const C = await make(), ship = shipOf(C), first = doorTo(LIFT.low, ship, true); assert.equal(first.at, 'door'); assert.ok(cross(LIFT.low, ship), 'the straight line runs through the palisade'); assert.ok(!cross(LIFT.low, { x: WICKET.x + 1, z: WICKET.z }));
  const a = walk(C, LIFT.low, p => doorTo(p, ship, true) || ship, p => p.x > WICKET.x + .5, 12); assert.ok(a.ok, `the drop: stuck at ${a.p.x} ${a.p.z}`);
  const R = createRoad(C), o = {}, to = {}; const b = walk(C, LIFT.low, (p, t) => { const q = doorTo(p, ship, true) || ship; Object.assign(to, { x: q.x, y: 0, z: q.z }); R.next(p, to, o, t); while (R.busy) R.work(20); R.next(p, to, o, t); return o; }, p => Math.hypot(p.x - C.harbour.gate.x, p.z - C.harbour.gate.z) < 9, 90); assert.ok(b.ok, `the light: stuck at ${b.p.x} ${b.p.z}`); assert.deepEqual(b.cut, []);
});

test('in: the side door is barred from the outside, so with the gate shut the light goes round by the camp, and the drop hangs there', async () => {
  const C = await make(), nav = createNav(C), low = { ...LIFT.low }; shut(C, true); const R = createRoad(C.raw) /* the light knows the roads of the world; it lays one stretch at a time, here the last one: from the road of his kingdom (the whole way from the ship: quest_mark) */, o = {}, from = { x: 376, y: 6, z: -28, ground: true }; from.y = floorAt(C.raw, from.x, from.z, 9); R.next(from, outAt(low), o, 0); while (R.busy) R.work(20); assert.ok(R.path, 'there is a road'); const l = R.path.map(([x, y, z]) => { const q = outAt({ x, z }); return [q.x, y, q.z]; });
  for (let i = 1; i < l.length; i++) assert.ok(!cross({ x: l[i - 1][0], z: l[i - 1][2] }, { x: l[i][0], z: l[i][2] }), 'through the palisade at ' + l[i]); assert.ok(l.some(q => Math.hypot(q[0] - GATE.x, q[2] - GATE.z) < 3), 'by the Horned Gate'); assert.ok(!l.some(q => Math.hypot(q[0] - WICKET.x, q[2] - WICKET.z) < 1.5), 'not by the barred door'); assert.ok(C.horn.wicket.gone === false && nav);
  assert.equal(doorTo({ x: -46, z: 8 }, low, false).at, 'mouth'); assert.equal(doorTo({ x: CAMP.x, z: CAMP.z }, low, false).at, 'gate'); assert.equal(doorTo({ x: -46, z: 8 }, low, true).at, 'door'); assert.equal(doorTo({ x: CAMP.x, z: CAMP.z }, shipOf(C), true).at, 'mouth');
});

test('where the straight line is good there is no door: in the yard to the lift, on the lawn to the ship, up in the cage, on the long road', async () => {
  const C = await make(), ship = shipOf(C); assert.equal(doorTo({ x: FORE.x, z: FORE.z }, LIFT.low, true), null); assert.equal(doorTo({ x: -40, z: 10 }, ship, true), null); assert.equal(doorTo({ x: -60, y: 12, z: -14 }, ship, true), null); assert.equal(doorTo({ x: -120, z: -8 }, ship, true), null); assert.equal(doorTo({ x: 0, z: 60 }, { x: -240, z: -30 }, true), null);
  assert.ok(inYard(LIFT.low) && !inYard(CAMP) && inCamp(CAMP) && !inCamp(LIFT.low));
});

test('who looks for a way over the ground sees a wall as it stands: no gap in any piece of the palisade', async () => {
  const C = await make(), nav = createNav(C), body = { r: .3, h: 1.6, wet: true }; shut(C, true);
  for (const [x, z, yaw, k] of FENCE) for (let u = -1.4 * k; u <= 1.4 * k; u += .2) assert.ok(!nav.free(x + Math.cos(yaw) * u, .8, z - Math.sin(yaw) * u, .3, body) || nav.F < -4 /* no ground there */, `a gap at ${x} ${z}`);
});
