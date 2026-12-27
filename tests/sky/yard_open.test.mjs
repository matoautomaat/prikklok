// The way in to the Slag Yard: what you see of its rim stands only where something stops you, and what can stand between you and the lens there opens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stoneOf } from '../../web/sky/echo/peak_yard_art.js';
import { makeCourse, YARD } from '../../web/sky/places/peak.js';
import { inTheWay } from '../../web/sky/echo/snow/cage.js';

const S = .25, heights = low => {
  const g = stoneOf(low), P = g.attributes.position.array, H = new Map();
  for (let t = 0; t < P.length; t += 9) {
    const [a, b, c] = [0, 3, 6].map(k => [P[t + k] + YARD.x, P[t + k + 1], P[t + k + 2] + YARD.z]), D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(D) < 1e-6) continue;
    for (let i = Math.floor(Math.min(a[0], b[0], c[0]) / S); i <= Math.max(a[0], b[0], c[0]) / S; i++) for (let j = Math.floor(Math.min(a[2], b[2], c[2]) / S); j <= Math.max(a[2], b[2], c[2]) / S; j++) {
      const x = i * S, z = j * S, u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
      const y = u * a[1] + v * b[1] + w * c[1], k = i + ',' + j; if (y > (H.get(k) ?? -9)) H.set(k, y);
    }
  }
  return H;
};
const C = makeCourse({}), body = (x, z) => C.near(x, z).some(s => { if (s.gone || s.kind === 'land' || s.cy < .5) return false; if (s.kind === 'cyl') return Math.hypot(x - s.cx, z - s.cz) < s.r + .35; const c = Math.cos(s.cyaw || 0), n = Math.sin(s.cyaw || 0), dx = x - s.cx, dz = z - s.cz; return Math.abs(dx * c - dz * n) < s.hx + .35 && Math.abs(dx * n + dz * c) < s.hz + .35; });

for (const low of [true, false]) test(`no block of the rim stands in the way in over the last bridge, ${low ? 'phone' : 'full'}`, () => {
  const H = heights(low), bad = []; let rim = 0;
  for (const [k, y] of H) { const [i, j] = k.split(',').map(Number), x = i * S, z = j * S; if (y > .6) rim++; if (y > .6 && x > YARD.x + 8 && x < YARD.x + 18 && Math.abs(z - YARD.z) < 8.3 && !body(x, z)) bad.push([x, z, +y.toFixed(1)]); }
  assert.ok(rim > 1000, 'the rim itself is still there: ' + rim); assert.deepEqual(bad, []);
});

test('the two horns of the cage and the rim open when they stand between you and the lens', () => {
  const at = inTheWay(); assert.equal(at.length, 4); for (const p of at) { const d = Math.hypot(p.x - YARD.x, p.z - YARD.z); assert.ok(d > YARD.r - .5 && d < YARD.r + 2.5, 'on the rim: ' + d); }
  assert.match(readFileSync(new URL('../../web/sky/echo/snow/cage.js', import.meta.url), 'utf8'), /w\.opens\?\.\(o, inTheWay\(\)\)/);
  assert.match(readFileSync(new URL('../../web/sky/echo/snow/cage.js', import.meta.url), 'utf8'), /w\.opens\?\.\(shields\)/); // their chains hang right before her door
  assert.match(readFileSync(new URL('../../web/sky/echo/peak_yard.js', import.meta.url), 'utf8'), /w\.opens\?\.\(stone, /);
});
