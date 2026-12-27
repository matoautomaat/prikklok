// The fair, the park and the beach: lighter to draw, and nothing of it to see.   node --test tests/sky/lands_light.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createHerds, DOT } from '../../web/sky/herd.js';
import { createThinner } from '../../web/sky/echo/thin.js';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'data:text/javascript,' + encodeURIComponent("import { readFileSync } from 'node:fs'; export const bytes = async u => readFileSync(new URL(u)), picture = async () => ({ width: 4, height: 4 }), once = () => {}, sheet = u => ({ url: u, q: 1 });"), shortCircuit: true } : n(s, c); }`));

const wait = async (R, done) => { for (let i = 0; i < 4000 && !done(); i++) { R.step([], 5); await null; } assert.ok(done(), 'the simpler forms came'); };

test('the rides get finer steps too, and a paint you ask care for keeps its form so much longer', async () => {
  const lists = []; for (const by of [1, 3]) {
    const group = new T.Group(), H = createHerds(group, { dress: m => m.clone(), holed: m => m.clone() }), lamp = new T.MeshLambertMaterial(), g = new T.SphereGeometry(1, 32, 24); g.deleteAttribute('uv'); const P = H.add([{ geometry: g, material: lamp }], 1); P.set(0, new T.Matrix4()); H.finish(); const [b] = H.flock.values(), r = P.near[0], old = r.forms;
    const R = createThinner({ spawn: () => null }); let paint = null; const all = R.crowd(H, m => { paint = m; return by; }); await wait(R, () => !b.held); await all; assert.equal(paint, lamp); assert.notEqual(r.forms, old); assert.ok(r.forms.length > 2); lists.push(r.forms); H.dispose(); R.dispose();
  }
  const [a, c] = lists; assert.deepEqual(c.map(f => f.count), a.map(f => f.count)); a.forEach((f, i) => assert.ok(Math.abs(c[i].cell - f.cell * 3) < 1e-9)); for (let i = 1; i < a.length; i++) assert.ok(a[i].cell > a[i - 1].cell && a[i].count < a[i - 1].count);
});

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

test('the park: a turned shape has no triangles without width, and what is in the picture is always there', async () => {
  const { craft, lean } = await import('../../web/sky/echo/park/craft.js'), { kit } = await import('../../web/sky/echo/park/kit.js');
  const g = {}, far = {}, v = [0, 1, 2].map(() => new T.Vector3()), size = (o, i) => { const P = o.attributes.position; v.forEach((q, k) => q.fromBufferAttribute(P, o.index.array[i + k])); return v[1].sub(v[0]).cross(v[2].sub(v[0])).length() / 2; }; craft(g, { tier: 'low' }, new Set(), far);
  for (const o of [g.bell, g.turret, far.bell, far.turret]) for (let i = 0; i < o.index.count; i += 3) assert.ok(size(o, i) > 1e-9); const area = o => { let s = 0; for (let i = 0; i < o.index.count; i += 3) s += size(o, i); return s; }, cone = new T.LatheGeometry([[0, 0], [1, 0], [.4, 1], [0, 1.2]].map(p => new T.Vector2(...p)), 12), was = [cone.index.count, area(cone)]; lean(cone); assert.equal(cone.index.count, was[0] - 24 * 3); assert.ok(Math.abs(area(cone) - was[1]) < 1e-9);

  const camera = new T.PerspectiveCamera(57, 844 / 390, .1, 1800), K = kit({ w: { scene: new T.Scene(), camera, tier: 'low', look: { toon: () => new T.MeshBasicMaterial() } } }), spots = []; for (let i = 0; i < 900; i++) { const x = Math.sin(i * 12.9898) * 90, z = Math.cos(i * 78.233) * 90, s = .4 + i % 5 * .5; spots.push(new T.Sphere(new T.Vector3(x, s, z), s)); if (i % 2) K.shape('ball', 0x88aa66, x, s, z, s); else K.box(0x88aa66, x, s, z, s, s, s); }
  const F = new T.Frustum(), M = new T.Matrix4(), key = (x, z) => x.toFixed(2) + ',' + z.toFixed(2); let most = 0; for (let t = 0; t < 60; t++) { // you walk and look round
    camera.position.set(t * .7 - 20, 2, Math.sin(t) * 5); camera.lookAt(camera.position.x + Math.sin(t * .31) * 9, 1.4, camera.position.z + Math.cos(t * .31) * 9); K.refresh(camera.position.x, camera.position.z, camera); camera.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const there = new Set(); let n = 0; for (const m of K.root.children) if (m.isInstancedMesh && m.visible) for (let i = 0; i < m.count; i++) { there.add(key(m.instanceMatrix.array[i * 16 + 12], m.instanceMatrix.array[i * 16 + 14])); n++; } assert.equal(there.size, n, 'nothing twice'); most = Math.max(most, n);
    for (const s of spots) if (F.intersectsSphere(s) && s.center.distanceTo(camera.position) < 70) assert.ok(there.has(key(s.center.x, s.center.z)), 'in the picture and not drawn: ' + key(s.center.x, s.center.z) + ' at step ' + t);
  } assert.ok(most < spots.length * .55, 'what lies beside the picture is left out: ' + most); K.dispose();
});

test('the light under a lantern: whole near by, fewer triangles further on, nothing behind you, and never where the ground is not flat', async () => {
  const { RINGS, SEGS, fewer, pick } = await import(new URL('../../web/sky/herd.js', import.meta.url));
  const cloth = high => { const p = [0, high(0, 0), 0]; for (let r = 1; r <= RINGS; r++) for (let s = 0; s < SEGS; s++) { const a = s / SEGS * Math.PI * 2, d = 3.4 * r / RINGS, x = Math.cos(a) * d, z = Math.sin(a) * d; p.push(x, high(x, z), z); } return p; };
  const flat = cloth(() => .045), two = [...cloth((x, z) => .1 * x), ...cloth(x => x > 1 ? .4 : 0)], l = fewer(flat, 0);
  assert.equal(l.length / 3, SEGS / 2 * 3, 'a sixth of the triangles');
  let area = 0; for (let i = 0; i < l.length; i += 3) { const [a, b, c] = [l[i] * 3, l[i + 1] * 3, l[i + 2] * 3], v = (flat[b + 2] - flat[a + 2]) * (flat[c] - flat[a]) - (flat[b] - flat[a]) * (flat[c + 2] - flat[a + 2]); assert.ok(v > 0, 'every triangle looks up'); area += v / 2; }
  assert.ok(area > Math.PI * 3.4 ** 2 * .9, 'it covers the same round');
  assert.ok(fewer(two, 0), 'a slope is flat too'); assert.equal(fewer(two, 1), null, 'a step keeps every corner');
  const at = [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 30 }, { x: 0, y: 0, z: 31 }, { x: 0, y: 0, z: -30 }, { x: 0, y: 0, z: 300 }], off = new Uint8Array(5), eye = { x: 0, y: 0, z: 0 }, seen = (x, y, z) => z > 0;
  assert.equal(pick(at, eye, 100, seen, [l, l, null, l, l], off), true); assert.deepEqual([...off], [0, 2, 0, 1, 1]); assert.equal(pick(at, eye, 100, seen, [l, l, null, l, l], off), false, 'nothing changed, nothing sent');
});

test('the station of the coaster in squares: every triangle once, with its own corners and the same numbers', async () => {
  const { pieces_ } = await import(new URL('../../web/sky/echo/fair_scene.js', import.meta.url)); const g = new T.BoxGeometry(12, 4, 20, 6, 2, 10), m = {}, l = pieces_([{ geometry: g, material: m }]).flat(); assert.ok(l.length > 8);
  const key = (q, i) => [0, 1, 2].map(j => ['position', 'normal', 'uv'].map(n => { const a = q.attributes[n], v = q.index.array[i + j]; return Array.from(a.array.slice(v * a.itemSize, (v + 1) * a.itemSize)).map(x => x.toFixed(3)); })).join(';'), all = q => { const o = []; for (let i = 0; i < q.index.count; i += 3) o.push(key(q, i)); return o; };
  assert.deepEqual(l.flatMap(q => all(q.geometry)).sort(), all(g).sort()); for (const q of l) { assert.equal(q.material, m); assert.ok(q.geometry.attributes.position.count < g.attributes.position.count / 2); }
});
