// WOLKENTUIN: whoever is hit is pushed, no more. You keep the stick, a jump in the air and the umbrella.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/castle.js';
import { createRace, newRunner, DT } from '../../web/sky/sim.js';

test('hit at the first tower: you are pushed off, steer, jump once more and glide back', () => {
  const C = makeCourse({ level: 1 }), p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }, step = () => { W.step({ me: I }); const e = W.ev.map(q => q.type); W.ev.length = 0; return e; };
  const [x, y, z] = [C.plan.A.x, C.plan.A.y + 0.1, C.plan.A.z + 4.5]; Object.assign(p, { x, y, z }); for (let i = 0; i < 30; i++) step(); assert.ok(p.ground);
  assert.equal(W.knock(p, 0, 5.5, 7.5, 'ice'), true); assert.equal(p.stun, 0, 'never helpless'); let far = 0, seen = []; for (let t = 0; t < 0.35; t += DT) { step(); far = Math.max(far, p.z - z); } assert.ok(far > 1.2, `it does push: ${far.toFixed(2)}`); assert.equal(p.ground, null);
  I.z = -1; I.jump = true; for (let t = 0; t < 2.2 && !(p.ground && p.z < z + 1); t += DT) { seen.push(...step()); if (p.glide) seen.push('glide'); } assert.ok(seen.includes('jump2'), 'one more jump'); assert.ok(seen.includes('glide'), 'the umbrella opens'); assert.ok(p.ground && Math.abs(p.y - y) < 0.3, `back on the tower: ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`);
});
