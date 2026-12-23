// THE WIDE LANDS: K.wide and K.wood of kit.js, on a trial land as large as the west and the south of the isles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createKit, rng } from '../../web/sky/kit.js';

const BLOBS = [[-108, 8, 13], [-112, -22, 13], [-112, 38, 13], [-124, 16, 12], [-126, 46, 12], [-150, 15, 30], [-150, -25, 28], [-172, 45, 30], [-185, 5, 32], [-205, 40, 24], [-180, -30, 24], [-150, 55, 24], [-130, -110, 34], [-170, -100, 34], [-100, -125, 26], [-150, -140, 30], [-125, -75, 20], [-155, -65, 20], [-212, -95, 24], [-215, -120, 20], [-205, -68, 18], [-120, 125, 40], [-165, 120, 36], [-85, 135, 34], [-130, 165, 32], [-190, 140, 26], [-90, 100, 22], [-160, 90, 20], [-50, 175, 28], [-10, 180, 26], [30, 182, 26], [70, 172, 26], [100, 150, 24], [60, 195, 22], [-20, 200, 20]];
const HILLS = [[-140, -100, 40, 12], [-150, -110, 22, 14], [-120, 120, 30, 3], [-170, 125, 28, 4], [-80, 140, 26, 2.5]];
const WAYS = [{ pts: [[-112, 60, -1.1], [-114, 0, -1.1], [-110, -34, -1.1]], r: 4, soft: 5 }, { pts: [[-96, 13, 0.2], [-135, 38, 1], [-165, 50, 2], [-196, 38, 1], [-160, -12, 0], [-200, -56, 2]], r: 2, soft: 4 }, { pts: [[-212, -97, 2]], r: 12, soft: 9 }];
const make = (o = {}) => { const K = createKit({ seed: 3, level: 2 }); return { K, s: K.wide({ x: -108, y: 0, z: 8, blobs: BLOBS.map(([x, z, r]) => [x + 108, z - 8, r]), hills: HILLS.map(([x, z, r, h]) => [x + 108, z - 8, r, h]), ways: WAYS.map(w => ({ ...w, pts: w.pts.map(([x, z, y]) => [x + 108, z - 8, y]) })), bays: 2, roll: 0.15, ...o }) }; };

test('squares give what the whole list gives, also far outside and on the borders', () => {
  const { s } = make({ ragged: 0, bays: 0, roll: 0 }), R = rng(4);
  const sd = (x, z) => { let d = 1e9; for (const [bx, bz, r] of BLOBS) { const e = Math.hypot(x - bx, z - bz) - r, u = Math.max(8 - Math.abs(d - e), 0) / 8; d = Math.min(d, e) - u * u * 2; } return d; };
  const bump = (x, z) => { let v = 0; for (const [bx, bz, r, h] of HILLS) { const u = 1 - ((x - bx) ** 2 + (z - bz) ** 2) / (r * r); if (u > 0) v += h * u * u * (3 - 2 * u); }
    for (const { pts, r, soft } of WAYS) { let d = 1e9, y = 0; for (let i = 0; i < Math.max(1, pts.length - 1); i++) { const a = pts[i], b = pts[i + 1] || a, u = b[0] - a[0], w = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * w) / (u * u + w * w || 1))), e = Math.hypot(x - a[0] - u * t, z - a[1] - w * t); if (e < d) { d = e; y = a[2] + (b[2] - a[2]) * t; } } if (d < r + soft) { const t = Math.min(1, 1 - (d - r) / soft); v += (y - v) * t * t * (3 - 2 * t); } } return v; };
  for (let i = 0; i < 60000; i++) { const x = s.x0 - 20 + R() * (s.x1 - s.x0 + 40), z = s.z0 - 20 + R() * (s.z1 - s.z0 + 40), a = s.sd(x, z), b = sd(x, z); assert.ok(Math.abs(a - b) < (Math.abs(a) < 16 ? 1e-6 : 0.01), `sd ${x} ${z}: ${a} ${b}`); if (a < 1) assert.ok(Math.abs(s.top(x, z) - bump(x, z)) < 1e-6, `top ${x} ${z}: ${s.top(x, z)} ${bump(x, z)}`); }
});
test('the ground and the coast have no step anywhere', () => {
  const { s } = make(), R = rng(8), e = 1e-4; for (let i = 0; i < 200000; i++) { const x = s.x0 + R() * (s.x1 - s.x0), z = s.z0 + R() * (s.z1 - s.z0), a = R() * 6.3, x2 = x + Math.cos(a) * e, z2 = z + Math.sin(a) * e; assert.ok(Math.abs(s.sd(x, z) - s.sd(x2, z2)) < e * 4, `coast ${x} ${z}`); if (s.sd(x, z) < 0) assert.ok(Math.abs(s.top(x, z) - s.top(x2, z2)) < e * 4, `ground ${x} ${z}`); }
});
test('its box holds all of it, and nobody far away has to ask it', () => {
  const { K, s } = make(), R = rng(2), S = K.box(150, 0, 0, 1, 1); K.seal({ finish: { x: 0, y: 1e9, z: -500 } }); assert.ok(K.C.near(150, 0).includes(S) && !K.C.near(0, 0).includes(s));
  for (let i = 0; i < 80000; i++) { const x = s.x0 - 12 + R() * (s.x1 - s.x0 + 24), z = s.z0 - 12 + R() * (s.z1 - s.z0 + 24), d = s.sd(x, z); if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) assert.ok(d > 0, `outside its box ${x} ${z}`); if (d < 1) assert.ok(K.C.near(x, z).includes(s), `not near ${x} ${z}`); }
});
test('it throws no dice: what is made after it is the same', () => {
  const a = createKit({ seed: 9 }), b = createKit({ seed: 9 }); b.wide({ x: 0, y: 0, z: 0, blobs: BLOBS }); b.wood(-150, 15, 25); assert.equal(a.R(), b.R()); assert.equal(b.C.tiled, true); assert.equal(a.C.tiled, undefined);
});
test('a wood: whole trees on the ground, nothing on a road, in the water or in an open place', () => {
  const { K, s } = make(); K.C.paths.push({ w: 3, pts: [[-190, 10], [-120, 10]] }); K.water(-150, 0, -10, [[0, 0, 4]]); const n0 = K.C.solids.length, l = K.wood(-155, 12, 32, { kinds: ['tree_round', 'tree_gold', 'bush'], every: 6, keep: [[-150, 30, 7]] });
  assert.ok(l.length > 40, l.length + ' trees'); assert.equal(K.C.solids.length - n0, l.filter(d => d.name !== 'bush').length);
  for (const d of l) { assert.ok(s.sd(d.x, d.z) < -2); assert.ok(Math.abs(d.y - s.top(d.x, d.z)) < 0.2); assert.ok(Math.abs(d.z - 10) > 3.6); assert.ok(Math.hypot(d.x + 150, d.z - 30) >= 7); assert.ok(Math.hypot(d.x + 150, d.z + 10) >= 5); }
  const { K: K2 } = make(); K2.C.paths.push({ w: 3, pts: [[-190, 10], [-120, 10]] }); K2.water(-150, 0, -10, [[0, 0, 4]]); assert.deepEqual(K2.wood(-155, 12, 32, { kinds: ['tree_round', 'tree_gold', 'bush'], every: 6, keep: [[-150, 30, 7]] }), l, 'the same wood every time');
});
test('it is quick', () => {
  const { s } = make(), R = rng(5), N = 40000, X = new Float64Array(N), Z = new Float64Array(N); for (let i = 0; i < N;) { const x = s.x0 + R() * (s.x1 - s.x0), z = s.z0 + R() * (s.z1 - s.z0); if (s.sd(x, z) < 1) { X[i] = x; Z[i++] = z; } }
  const time = f => { let best = 1e9, k = 0; for (let n = 0; n < 40; n++) { const t = performance.now(); for (let i = 0; i < N; i++) k += f(X[i], Z[i]); best = Math.min(best, (performance.now() - t) / N * 1e6); } assert.ok(k === k); return best; };
  const a = time(s.sd), b = time(s.top); const old = createKit({ seed: 3 }).land({ x: -120, y: 0, z: 60, blobs: BLOBS.slice(3, 14).map(([x, z, r]) => [x + 120, z - 60, r]) }), c = time(old.sd);
  console.log(`sd ${a.toFixed(0)} ns, top ${b.toFixed(0)} ns, an old isle of 11 circles ${c.toFixed(0)} ns`); assert.ok(a < c * 0.5 && b < c, 'the wide land has 35 circles and must cost less than half of an old isle with 11'); // next to each other, so a busy machine does not matter; alone on a quiet one sd is under 150 ns
});
