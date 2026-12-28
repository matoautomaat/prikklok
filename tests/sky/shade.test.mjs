// A simpler form keeps the shade of the thing (web/sky/echo/shade.js, used by thin.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { thin } from '../../web/sky/echo/thin.js'; import { shade, FAR } from '../../web/sky/echo/shade.js';
// a leaf of 20 by 20 squares: pale veins, one row in four, on a dark sheet that hardly bends
const N = 20, pos = [], col = [], idx = []; for (let z = 0; z <= N; z++) for (let x = 0; x <= N; x++) { pos.push(x * .1, Math.sin(x * .3) * .02, z * .1); const c = x % 4 ? .2 : .9; col.push(c, c, c); } for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const a = z * (N + 1) + x; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
const P = Float32Array.from(pos), I = Uint32Array.from(idx), forms = tone => { const g = thin(P, I, [{ a: Float32Array.from(col), size: 3, w: .02, tone, far: FAR }], [.1, .2, .4, .8]); let r = g.next(); while (!r.done) r = g.next(); return r.value; };
const mean = I => { let s = 0, A = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], w = Math.abs((P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]) - (P[c * 3] - P[a * 3]) * (P[b * 3 + 2] - P[a * 3 + 2])); s += w * (col[a * 3] + col[b * 3] + col[c * 3]) / 3; A += w; } return s / A; };
test('a form that would be paler or darker is not made; one of the same shade is', () => {
  const was = mean(I), all = forms(0), ok = forms(.05); assert.ok(all.some(f => Math.abs(mean(f.idx) - was) > .05), 'without the rule some change colour'); assert.ok(all.length > ok.length);
  for (const f of ok) assert.ok(Math.abs(mean(f.idx) - was) <= .0501, `${f.cell}: ${mean(f.idx)} was ${was}`);
});
test('very coarse, seen from far away: then it may', () => { const S = shade(P, I, [{ a: Float32Array.from(col), size: 3, w: 1, tone: .05, far: FAR }]), pale = I.subarray(0, 6); assert.equal(S.same(pale, .2), false); assert.equal(S.same(pale, .8), true); assert.equal(S.same(I, .2), true); assert.equal(shade(P, I, []).same(pale), true); });
