// SPEED: the ground of a great land is asked only about the circles and the hills near the place (kit.js: nearOnes, nearHills). The answer has to be the same as the sum
// over all of them, to a thousandth of a millimetre (measured on 28-12: at most 0.00000001 m, only on skerry; the page and the service run the same code, so they always agree): the picture, your feet and the service stand on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nearHills, nearOnes } from '../../../web/sky/kit.js';
import { openPlace, placeOf } from '../../../web/sky/courses.js';

const edge = (B, melt, x, z) => { let d = 1e9; for (let i = 0; i < B.length; i += 4) { const e = Math.sqrt((x - B[i]) * (x - B[i]) + (z - B[i + 1]) * (z - B[i + 1])) - B[i + 2], u = melt - Math.abs(d - e); if (e < d) d = e; if (u > 0) d -= u * u / melt / 4; } return d; };
const lift = (l, x, z) => { let v = 0; for (const h of l) { const a = x - h[0], b = z - h[1], q = a * a + b * b, r = h[2] * h[2]; if (q >= r) continue; const u = 1 - q / r; if (u > 0) v += h[3] * u * u * (3 - 2 * u); } return v; };

for (const k of ['skerry', 'bellwater', 'peak', 'castle', 'isles']) test(k + ': near circles and near hills give the same sum as all of them', async () => {
  const C = (await openPlace(placeOf(k))).makeCourse({ level: 2 }); let asked = 0;
  for (const s of C.solids) { if (s.kind !== 'land' || s.blobs.length < 8 && s.hills.length < 6) continue;
    const B = Float64Array.from(s.blobs.flatMap(b => [b[0], b[1], b[2], b[3] ?? 0])), few = nearOnes(B, B.length, 3), hills = nearHills(s.hills), step = Math.max(1.37, Math.sqrt((s.x1 - s.x0) * (s.z1 - s.z0) / 12000));
    for (let x = s.x0 - s.x - 20; x < s.x1 - s.x + 20; x += step) for (let z = s.z0 - s.z - 20; z < s.z1 - s.z + 20; z += step) { asked++;
      const a = edge(B, 3, x, z), b = edge(few(x, z), 3, x, z); if (!(Math.abs(a - b) < 1e-6)) assert.fail(`edge at ${x}, ${z}: ${a} is not ${b}`);
      const c = lift(s.hills, x, z), d = lift(hills(x, z), x, z); if (c !== d) assert.fail(`height at ${x}, ${z}: ${c} is not ${d}`); } }
  if (['skerry', 'bellwater', 'peak'].includes(k)) assert.ok(asked > 5000, 'a great land has many of them');
});

test('a hill that is added later counts at once', () => { const l = [[0, 0, 10, 2]], f = nearHills(l); assert.equal(f(1, 1).length, 1); l.push([3, 0, 10, 1]); assert.equal(f(1, 1).length, 2); });

test('the heights of the younger turtle: only what is near is asked, and nothing of it changed', async () => {
  const { heightOf } = await import('../../../web/sky/places/peak_east.js'); const b = new DataView(new ArrayBuffer(8)); let h = 0n; // the sum over every corner of its net as it was before that, in one number
  for (let j = 0; j < 189; j++) for (let i = 0; i < 249; i++) { b.setFloat64(0, heightOf(40 + i, -110 + j)); h = (h * 1099511628211n + b.getBigUint64(0)) & 0xffffffffffffffffn; }
  assert.equal(h.toString(16), 'ea8193addd1841af', 'the ground moved: when that was meant, write the new number here');
});

test('the ground of the great coast: only what is near is asked, and nothing of it changed', async () => {
  const { heightOf } = await import('../../../web/sky/places/skerry_ground.js'); const b = new DataView(new ArrayBuffer(8)); let h = 0n;
  for (let z = -300; z < 120; z += 2.25) for (let x = -200; x < 345; x += 2.25) { b.setFloat64(0, heightOf(x, z)); h = (h * 1099511628211n + b.getBigUint64(0)) & 0xffffffffffffffffn; }
  assert.equal(h.toString(16), 'b19632b71d9d4732' /* W31: the floor of the Mirror Court exactly .7, it was .7 to the last digit but one */, 'the ground moved: when that was meant, write the new number here');
});
