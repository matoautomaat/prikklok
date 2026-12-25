// A thumb held down in a fight never walks you off the island; a jump still does, and a low step is no edge.
import assert from 'node:assert/strict';
import test from 'node:test';
import { brink, BRINK } from '../../web/sky/combat/rt_brink.js';
import { fightPath, HUNT_VERSION } from '../../web/sky/combat/profile_path.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { floorAt, newRunner } from '../../web/sky/sim.js';

const C = makeCourse(); C.late?.();
const stats = { level: 10, hp: 9999, power: 10, defense: 0, speed: 1, energy: 100, family: 'sword', skills: [1, 16, 38], perks: {} };
function walk(h, yaw, seconds, input = () => ({})) {
  const y = floorAt(C, h.x, h.z, h.y + 1), me = newRunner('me');
  const { F, advance } = fightPath(C, { version: HUNT_VERSION, map: C.seed, seed: 5, stats, companions: [], clock: 0, start: { x: h.x, y, z: h.z, yaw, vx: 0, vz: 0 }, enemies: [{ id: 'a', species: 'porsela', level: 1, x: h.x + 2, y, z: h.z, yaw: 0, dummy: true }] }, me);
  let low = y, way = 0, wind = false, px = me.x, pz = me.z; for (let i = 0; i < seconds * 60 && !F.result; i++) { advance({ x: Math.sin(yaw), z: Math.cos(yaw), ...input(i, me) }); if (me.ground) low = Math.min(low, me.y); else if (me.y < y - 12) return { fell: !wind, wind, way }; if (!me.ground && me.vy > .3) wind = true; way += Math.hypot(me.x - px, me.z - pz); px = me.x; pz = me.z; }
  return { fell: false, low, way, me };
}
test('from every home, in twelve directions, four seconds of walking: nobody goes over the edge', () => {
  const out = []; let far = 0, n = 0, up = 0;
  for (const h of C.homes) for (let k = 0; k < 12; k += 1) { const q = walk(h, k * Math.PI / 6 + .13, 4); n++; far += q.way; if (q.wind) up++; if (q.fell) out.push(h.id + ' ' + k); }
  assert.ok(n > 300); assert.deepEqual(out, []); /* without it: 212 of 468 */ assert.ok(up < 9, 'the wind that lifts you to another island still does: ' + up); assert.ok(far / n > 5, 'and you still get about: ' + (far / n).toFixed(1) + ' m in four seconds');
});
test('a jump goes where you want, a terrace is no edge, along the edge you keep moving', () => {
  const cliff = (x, z, y) => x > 5 ? -Infinity : 0, step = (x, z) => x > 5 ? -2 : 0, p = { x: 4.2, y: 0, z: 0, ground: {} }, o = {};
  assert.deepEqual(brink(cliff, { ...p, x: 0 }, 1, 0, o), { x: 1, z: 0 }); assert.deepEqual(brink(step, p, 1, 0, o), { x: 1, z: 0 }); assert.deepEqual(brink(cliff, { ...p, ground: null, jumps: 1 }, 1, 0, o), { x: 1, z: 0 });
  brink(cliff, p, .8, .6, o); assert.ok(o.z > .4 && o.x < .3, 'aslant: along it'); brink(cliff, p, -1, 0, o); assert.equal(o.x, -1, 'and back is free');
  const nook = (x, z) => x > 5 || Math.abs(z) > .4 ? -Infinity : 0; assert.deepEqual(brink(nook, p, 1, 0, o), { x: 0, z: 0 });
  brink(cliff, { ...p, x: 5.2 }, -1, 0, o); assert.equal(o.x, -1, 'half a foot over it: back is free'); brink(cliff, { ...p, x: 5.2 }, 1, 0, o); assert.ok(o.x <= 0, 'and further out it does not go'); assert.ok(BRINK.deep < 4);
});
