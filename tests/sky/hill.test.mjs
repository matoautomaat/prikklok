// WOLKENTUIN, steep slopes: where a rock leans on the wall of a mountain it pushes you aside, into ground that rises faster than you do. You then walked on inside the hill, up to
// 8.7 seconds, with the picture full of rock. With the real rules of sim.js: at the places where that happened you stay on the ground, and there is always a way out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/peak.js';
import { heightOf } from '../../web/sky/places/peak_east.js';
import { createRace, newRunner } from '../../web/sky/sim.js';

const C = makeCourse({ level: 2 }); C.late(); const { sin, cos, hypot, PI } = Math, E = C.east;
const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), step = I => { C.tend(p); W.step({ me: I }); W.ev.length = 0; };
let seed = 11; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const put = (x, y, z) => { C.off = null; Object.assign(p, newRunner('me'), { x, y: y + .02, z, last: { x, y, z } }); W.t = 10; };
const under = () => E.sd(p.x, p.z) < -.3 && p.y > 0 && p.y < heightOf(p.x, p.z) - .7;
// around each of these you went into the hill, and beside the last one my first repair held you for good
const SPOTS = [[225.4, .3], [229.2, -.3], [199.9, -42.7], [197.9, -45.1], [151.4, -56.8], [183.5, -52], [145.1, -66], [223.7, -20.9], [227.9, .1]];

test('beside a rock on a steep slope you never get inside the hill', () => {
  const bad = []; let steps = 0;
  for (const [X, Z] of SPOTS) for (let n = 0; n < 70; n++) {
    const a = rnd() * 2 * PI, r = 1 + 7 * rnd(), x = X + sin(a) * r, z = Z + cos(a) * r, to = a + PI + (rnd() - .5); put(x, heightOf(x, z), z); const I = { x: sin(to), z: cos(to), jump: false, slide: false }; let long = 0;
    for (let k = 0; k < 300; k++) { if (k % 8 === 0) I.jump = rnd() < .5; if (k % 90 === 89) { const b = rnd() * 2 * PI; I.x = sin(b); I.z = cos(b); } step(I); steps++; if (p.dead > 0) break; if (under()) { if (++long === 20) { bad.push([p.x, p.y, p.z].map(v => v.toFixed(1)).join()); break; } } else long = 0; }
  }
  assert.ok(steps > 1e5, 'steps ' + steps); assert.deepEqual(bad, []);
});

test('and nowhere there you are held: from every place there is a way out', () => {
  const held = [];
  for (const [X, Z] of SPOTS) for (let n = 0; n < 24; n++) {
    const a = n / 24 * 2 * PI, r = 1 + n % 4; put(X + sin(a) * r, heightOf(X + sin(a) * r, Z + cos(a) * r), Z + cos(a) * r); for (let k = 0; k < 90; k++) step({ x: -sin(a), z: -cos(a), jump: k % 30 < 9, slide: false }); if (p.dead > 0) continue;
    const at = { ...p }; let out = false; for (let e = 0; e < 8 && !out; e++) { Object.assign(p, at); for (let k = 0; k < 90; k++) step({ x: sin(e * PI / 4), z: cos(e * PI / 4), jump: k > 20 && k < 40, slide: false }); out = hypot(p.x - at.x, p.z - at.z) > 1.5 || p.dead > 0; }
    if (!out) held.push([at.x, at.y, at.z].map(v => v.toFixed(1)).join());
  }
  assert.deepEqual(held, []);
});
