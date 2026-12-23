// WOLKENTUIN, the travel boat: with the real rules of sim.js you walk along the jetty, over the stern and into the boat, in every land; you do not
// go through the mast or the sides, and you can walk out again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, newRunner, DT } from '../../web/sky/sim.js';
import { DECK } from '../../web/sky/echo/travel.js';

for (const key of ['isles', 'castle', 'haunt', 'fair', 'peak', 'park']) test(`${key}: you stand in the boat`, async () => {
  const { makeCourse } = await import(`../../web/sky/places/${key}.js`), C = makeCourse({ level: 1 }); C.late?.(); const J = C.jetty || { x: 0, y: 2, z: 26, yaw: 0 }; assert.ok(C.jetty || key === 'isles', key);
  const s = Math.sin(J.yaw), c = Math.cos(J.yaw), dock = C.more({ kind: 'box', x: J.x + s * 2.2, y: J.y, z: J.z + c * 2.2, hx: 1.55, hz: 2.9, h: 0.3, yaw: J.yaw, look: 'none' }), D = DECK(J).map(q => C.more(q)); void dock;
  const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }, at = () => [(p.x - J.x) * s + (p.z - J.z) * c, (p.x - J.x) * c - (p.z - J.z) * s];
  const go = (m, o, sec) => { for (let t = 0; t < sec; t += DT) { const [a, b] = at(), dm = m - a, d = o - b, l = Math.max(0.6, Math.hypot(dm, d)); I.x = (s * dm + c * d) / l; I.z = (c * dm - s * d) / l; W.step({ me: I }); W.ev.length = 0; assert.ok(!(p.dead > 0), `fell at ${at().map(v => v.toFixed(2))}`); } };
  Object.assign(p, { x: J.x + s * 1, y: J.y + 0.1, z: J.z + c * 1 }); go(4, 0.45, 1.5); go(7, 0.45, 2.5);
  assert.ok(D.includes(p.ground), `not in the boat but at ${at().map(v => v.toFixed(2))}, y ${(p.y - J.y).toFixed(2)}`); assert.ok(Math.abs(p.y - J.y + 0.52) < 0.05, 'on its floor');
  for (const q of [-1, 1]) { go(8.6, q * 0.5, 1); go(8.6, q * 4, 1.5); assert.ok(Math.abs(at()[1]) < 1.1, `through the side: ${at()[1].toFixed(2)}`); } // the sides hold you
  go(8.6, 0, 1); go(5.5, 0, 1); assert.ok(at()[0] > 7.55, `through the mast: ${at()[0].toFixed(2)}`); go(8, 0.5, 0.8); go(6, 0.5, 1.2); go(3, 0.5, 2.5); assert.ok(at()[0] < 4 && Math.abs(p.y - J.y) < 0.2, `and out again: ${at().map(v => v.toFixed(2))}`);
});
