// The fair, the park and the beach: lighter to draw, and nothing of it to see.   node --test tests/sky/lands_light.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createHerds, DOT } from '../../web/sky/herd.js';
import { createThinner } from '../../web/sky/echo/thin.js';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'data:text/javascript,' + encodeURIComponent("import { readFileSync } from 'node:fs'; export const bytes = async u => readFileSync(new URL(u)), picture = async () => ({ width: 4, height: 4 }), once = () => {}, sheet = u => ({ url: u, q: 1 });"), shortCircuit: true } : n(s, c); }`));

const wait = async (R, done) => { for (let i = 0; i < 4000 && !done(); i++) { R.step([], 5); await null; } assert.ok(done(), 'the simpler forms came'); };

test('people further off have fewer corners, the nearest of a kind decides, and near by or without help they are whole', async () => {
  const { createDrawing } = await import('../../web/sky/echo/folk_draw.js'), camera = new T.PerspectiveCamera(57, 2, .1, 300), look = { tier: 'low', shades: new Set(), toon: () => new T.MeshLambertMaterial() }, D = await createDrawing({ w: { look, camera }, look, kinds: ['visitor0', 'princess'] });
  const one = (kindKey, d) => ({ kindKey, d, on: true, seen: true, shown: 1, slot: D.slot() }), far = k => { const [o] = D.lot(k).meshes.find(q => q[1] === 'far'); return o.geometry; }, count = g => Math.min(g.index.count, g.drawRange.count);
  const full = far('visitor0').index.count, a = one('visitor0', 30), show = (...l) => { D.frame(l, null); return count(far('visitor0')); }; assert.equal(show(a), full, 'no simpler forms yet: whole'); assert.equal(D.stat.tris, full / 3);
  const R = look.thinner = createThinner({ spawn: () => null }); assert.equal(show(a), full); await wait(R, () => D.lot('visitor0').forms); const L = D.lot('visitor0'); for (let i = 0; i < 5; i++) await null;
  const at = [5, 12, 20, 30].map(d => { a.d = d; return show(a); }); assert.equal(at[0], full, 'beside you'); for (let i = 1; i < 4; i++) assert.ok(at[i] <= at[i - 1], at.join(' ')); assert.ok(at[3] < full * .75, at.join(' of ')); assert.equal(D.stat.tris, at[3] / 3);
  a.d = 30; const b = one('visitor0', 12); assert.equal(show(a, b), at[1], 'the nearest one says it'); b.seen = false; assert.equal(show(a, b), at[3], 'who is not in the picture does not count');
  const dot = DOT.low * 2 * Math.tan(57 * Math.PI / 360) / 390; for (const f of L.forms) { a.d = f.cell / dot - .1; const n = show(a); a.d += .2; if (a.d < 40) assert.ok(show(a) < n, 'not before it is too small to see'); }
  const p = one('princess', 30); D.frame([p], null); await null; assert.equal(D.lot('princess').forms, undefined, 'a princess keeps her face'); D.dispose();
});
