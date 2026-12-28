// The back of a large thing is not drawn (web/sky/echo/turned.js): nothing that looks towards you may ever be missing.
import test from 'node:test'; import assert from 'node:assert/strict';
import { sides, away, lensIn, STROKES } from '../../web/sky/echo/turned.js';
const at = P => ({ count: P.length / 3, getX: i => P[i * 3], getY: i => P[i * 3 + 1], getZ: i => P[i * 3 + 2], getComponent: (i, c) => P[i * 3 + c] });
function tower(R = 6, H = 14, n = 40, rows = 12) { const P = [], I = []; for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = R * (1 + .15 * Math.sin(j * 1.3)); P.push(Math.sin(a) * r, j / rows * H, Math.cos(a) * r); } for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } return [at(P), Uint32Array.from(I)]; }
const front = (P, I, i, e) => { const v = k => [P.getX(I[i + k]), P.getY(I[i + k]), P.getZ(I[i + k])], [a, b, c] = [v(0), v(1), v(2)], u = b.map((x, k) => x - a[k]), w = c.map((x, k) => x - a[k]); return (u[1] * w[2] - u[2] * w[1]) * (e[0] - a[0]) + (u[2] * w[0] - u[0] * w[2]) * (e[1] - a[1]) + (u[0] * w[1] - u[1] * w[0]) * (e[2] - a[2]) > 0; };
const key = l => l.join();

test('the list only changes order, and the groups follow on each other', () => {
  const [P, I] = tower(), was = [...I], g = sides(P, I, 0, I.length); const sets = l => { const o = []; for (let i = 0; i < l.length; i += 3) o.push(key(l.slice(i, i + 3))); return o.sort().join('|'); };
  assert.ok(g.length > 8); assert.equal(sets(was), sets([...I])); let to = 0; for (const q of g) { assert.equal(q.off, to); assert.equal(q.count % 3, 0); to += q.count; } assert.equal(to, I.length);
});
test('from every side: what looks towards you is always there, and most of the back is not', () => {
  const [P, I] = tower(), g = sides(P, I, 0, I.length); let backs = 0, left = 0;
  for (let k = 0; k < 200; k++) { const a = k * 2.4, d = 6.5 + k * .4, e = [Math.sin(a) * d, (k % 17) * 1.4 - 3, Math.cos(a) * d]; for (const q of g) { const gone = away(q, e); for (let i = q.off; i < q.off + q.count; i += 3) { const f = front(P, I, i, e); assert.ok(!(gone && f), 'a side you see was left out'); if (!f) { backs++; if (gone) left++; } } } }
  assert.ok(left / backs > .5, `only ${left} of ${backs} backs left out`);
});
test('the lens as the thing itself sees it, turned, larger and moved; a mirrored one is left whole', () => {
  const c = Math.cos(.7) * 2, s = Math.sin(.7) * 2, m = [c, 0, -s, 0, 0, 2, 0, 0, s, 0, c, 0, 5, 1, -3, 1], out = [0, 0, 0], p = [1.5, 2, -4]; const e = { x: c * p[0] + s * p[2] + 5, y: 2 * p[1] + 1, z: -s * p[0] + c * p[2] - 3 };
  assert.ok(lensIn(m, 0, e, out)); out.forEach((v, i) => assert.ok(Math.abs(v - p[i]) < 1e-9)); m[0] *= -1; m[2] *= -1; assert.equal(lensIn(m, 0, e, out), false); assert.ok(STROKES >= 8);
});
