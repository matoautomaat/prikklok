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

test('the light under a lantern: fewer triangles further on for the same round, and never where the ground is not flat', async () => {
  const { RINGS, SEGS, fewer } = await import(new URL('../../web/sky/herd.js', import.meta.url));
  const cloth = high => { const p = [0, high(0, 0), 0]; for (let r = 1; r <= RINGS; r++) for (let s = 0; s < SEGS; s++) { const a = s / SEGS * Math.PI * 2, d = 3.4 * r / RINGS, x = Math.cos(a) * d, z = Math.sin(a) * d; p.push(x, high(x, z), z); } return p; };
  const flat = cloth(() => .045), two = [...cloth((x, z) => .1 * x), ...cloth(x => x > 1 ? .4 : 0)], l = fewer(flat, 0);
  assert.equal(l.length / 3, SEGS / 2 * 3, 'a sixth of the triangles');
  let area = 0; for (let i = 0; i < l.length; i += 3) { const [a, b, c] = [l[i] * 3, l[i + 1] * 3, l[i + 2] * 3], v = (flat[b + 2] - flat[a + 2]) * (flat[c] - flat[a]) - (flat[b] - flat[a]) * (flat[c + 2] - flat[a + 2]); assert.ok(v > 0, 'every triangle looks up'); area += v / 2; }
  assert.ok(area > Math.PI * 3.4 ** 2 * .9, 'it covers the same round');
  assert.ok(fewer(two, 0), 'a slope is flat too'); assert.equal(fewer(two, 1), null, 'a step keeps every corner');
});

test('the station of the coaster in squares: every triangle once, with its own corners and the same numbers', async () => {
  const { pieces_ } = await import(new URL('../../web/sky/echo/fair_scene.js', import.meta.url)); const g = new T.BoxGeometry(12, 4, 20, 6, 2, 10), m = {}, l = pieces_([{ geometry: g, material: m }]).flat(); assert.ok(l.length > 8);
  const key = (q, i) => [0, 1, 2].map(j => ['position', 'normal', 'uv'].map(n => { const a = q.attributes[n], v = q.index.array[i + j]; return Array.from(a.array.slice(v * a.itemSize, (v + 1) * a.itemSize)).map(x => x.toFixed(3)); })).join(';'), all = q => { const o = []; for (let i = 0; i < q.index.count; i += 3) o.push(key(q, i)); return o; };
  assert.deepEqual(l.flatMap(q => all(q.geometry)).sort(), all(g).sort()); for (const q of l) { assert.equal(q.material, m); assert.ok(q.geometry.attributes.position.count < g.attributes.position.count / 2); }
});

test('a princess on a simple phone: whole within five metres, her light form from there on, in your arms too', async () => {
  const any = () => new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : any()), apply: () => any(), set: () => true }), had = globalThis.document; globalThis.document = { createElement: () => ({ width: 4, height: 4, getContext: () => any() }) }; globalThis.Image = class { decode() { return Promise.resolve(); } }; // her eyelids are painted on a canvas: nothing to see here
  const { createDrawing } = await import('../../web/sky/echo/folk_draw.js'), camera = new T.PerspectiveCamera(57, 2, .1, 300);
  for (const [tier, kind, near, far] of [['low', 'sable', 4.9, 5.8], ['low', 'samira', 6.4, 7.3], ['low', 'princess', 7.9, 8.8], ['medium', 'sable', 10.9, 11.8]]) {
    const look = { tier, shades: new Set(), toon: () => new T.MeshLambertMaterial() }, D = await createDrawing({ w: { look, camera }, look, kinds: [kind], pack: kind === 'princess' ? 'folk' : 'tales_' + kind }), [whole, light] = D.lot(kind).tris, a = { kindKey: kind, d: 30, on: true, seen: true, shown: 1, slot: D.slot() }, show = d => { a.d = d; D.frame([a], null); return D.stat.tris; };
    assert.equal(show(far), light, `${tier} ${kind}`); assert.equal(show(near), whole); assert.equal(show(near + .5), whole, 'it does not sway on the border'); assert.equal(show(far), light);
    a.cradle = {}; assert.equal(show(far), kind === 'sable' && tier === 'low' ? light : whole, 'in your arms'); a.cradle = null; a.far = true; assert.equal(show(2), light, 'asked by who made it: always light'); D.dispose();
  } if (had) globalThis.document = had; else delete globalThis.document; delete globalThis.Image;
});

test('the light form of a carried dress is cut in fewer rows than the whole one, and still bends', async () => {
  const { readFileSync } = await import('node:fs'), { gunzipSync } = await import('node:zlib'), { read } = await import('../../web/sky/echo/folk_draw.js'), { createDrape } = await import('../../web/sky/echo/drape.js');
  let b = readFileSync(new URL('../../web/sky/assets/tales_sable.pack', import.meta.url)); if (b[0] === 0x1f) b = gunzipSync(b); const { extras, parts } = read(new Uint8Array(b)), I = Object.fromEntries(extras.bones.human.map((q, i) => [q[0], i])), REST = extras.folk.sable.rest;
  const make = p => { const g = new T.BufferGeometry(); for (const [k, a, s, n] of [['position', p.P, 3], ['normal', p.N, 4, true], ['skinIndex', p.J, 4], ['skinWeight', p.W, 4, true]]) g.setAttribute(k, new T.BufferAttribute(a.slice(), s, n)); g.setIndex(new T.BufferAttribute(p.I.slice(), 1)); return g; }, one = l => { const g = l.map(k => ({ part: parts[k], g: make(parts[k]) })), D = createDrape(g.map(q => ({ part: q.part, all: [{ g: q.g }] })), T, I, REST); D.set(1); return g.map(q => q.g.index.count / 3); };
  const [whole, light] = one(['sable', 'sable~']), [asWhole] = one(['sable~']); assert.ok(light < asWhole * .85, `${light} of ${asWhole}`); assert.ok(light > parts['sable~'].I.length / 3, 'it has rows to bend at'); assert.ok(light < whole * .45);
});

test('the turtle under the land, and a house behind a house: after many times not seen it is asked now and then, never drawn while waiting, and back at once when seen', async () => {
  const { decide, RULE } = await import('../../web/sky/echo/unseen.js'), count = nap => { const s = { last: 0, at: 0, no: 0, gone: false, id: 0 }; let drawn = 0, wait = 0; for (let n = 1; n < 400; n++) { const w = wait > 0, d = decide(s, n, true, w, nap); if (d !== 'skip' && n > 100) drawn++; if (d === 'ask') wait = 2; else if (w && !--wait) { if (++s.no >= RULE.sure) s.gone = true; } } return drawn; };
  const was = count(0), now = count(RULE.nap[0]); assert.ok(was > 290, 'while you walk it was drawn in every picture: ' + was); assert.ok(now < was / 4, `${now} of ${was}`); const house = count(RULE.nap[1]); assert.ok(house > now && house < was / 2, `${house} of ${was}`);
  const s = { last: 9, at: 0, no: 0, gone: false, id: 0 }; for (let n = 10; n < 30; n++) assert.notEqual(decide(s, n, true, n % 2 === 0, 6), 'skip', 'it is seen: always drawn'); s.no = RULE.deep; s.gone = true; s.at = 29; s.last = 40; assert.notEqual(decide(s, 50, true, false, 6), 'skip', 'it was out of the picture');
});

test('a heavy picture makes what is far coarser, a light one finer again, and in between it stays', async () => {
  const { createReach, HEAVY } = await import('../../web/sky/echo/reach.js'), R = createReach(), run = (t, s) => { for (let i = 0; i < s * 30; i++) R.step(1 / 30, { calls: 70, triangles: t }); return R.thrift; };
  assert.equal(run(90000, 5), 0); assert.equal(run(125000, 3), 1); assert.equal(run((HEAVY[0] + HEAVY[1]) / 2, 20), 1, 'it does not sway'); assert.ok(HEAVY[1] - HEAVY[0] > 11000 * 1.3, 'more room than it saves'); const a = run(90000, 1); assert.ok(a < 1 && a > .8, 'softly'); assert.equal(run(90000, 12), 0); run(125000, 3); R.clear(); assert.equal(R.thrift, 0);
});

test('a board right before the lens goes wholly, and comes back a little further off', async () => {
  const { blocks, CLEAR } = await import('../../web/sky/echo/beach/sign.js'), board = { x: -40.2, y: 5, z: 41.3, half: 1.7, yaw: -.95 }, at = (a, d, up = 0) => ({ x: board.x + a * Math.cos(board.yaw) + d * Math.sin(board.yaw), y: board.y + up, z: board.z - a * Math.sin(board.yaw) + d * Math.cos(board.yaw) });
  for (const s of [-1, 1]) { assert.ok(blocks(at(0, s * 2.4), board)); assert.ok(!blocks(at(0, s * 2.6), board)); assert.ok(blocks(at(0, s * 2.6), board, true), 'it does not flicker'); assert.ok(!blocks(at(0, s * (CLEAR[1] + .1)), board, true)); assert.ok(blocks(at(s * 3.5, 1), board), 'beside its end'); assert.ok(!blocks(at(s * 4.4, 0), board)); }
  assert.ok(!blocks(at(0, 0, 4), board), 'high above it');
});

test('a large house you stand under: only its rooms in view are drawn, and never a triangle in view is left out', async () => {
  const { createHerds, rooms, ROOMS } = await import('../../web/sky/herd.js'), g = new T.SphereGeometry(8, 60, 40), before = [...g.index.array], q = rooms(g), key = a => { const l = []; for (let i = 0; i < a.length; i += 3) l.push([a[i], a[i + 1], a[i + 2]].join()); return l.sort().join(' '); };
  assert.equal(q.rooms.length, 2 ** ROOMS.deep); assert.equal(key(q.g.index.array), key(before), 'every triangle once'); assert.deepEqual([...g.index.array], before, 'the shape itself is not touched'); let at = 0; for (const r of q.rooms) { assert.equal(r.start, at); at += r.count; } assert.equal(at, before.length);
  const H = createHerds(new T.Group(), { dress: m => m.clone(), holed: m => m.clone() }), far = new T.SphereGeometry(8, 8, 6), m = new T.MeshLambertMaterial(), P = H.add([{ geometry: g, material: m }], 1, { lo: [{ geometry: far, material: m }] }); P.set(0, new T.Matrix4().makeRotationY(.7).setPosition(3, 0, -2)); H.finish();
  const b = [...H.flock.values()][0], draw = (x, z, tx, tz, old) => { const c = new T.PerspectiveCamera(57, 2, .1, 300); c.position.set(x, 1, z); c.lookAt(tx, 1, tz); c.updateMatrixWorld(); const F = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); H.cull({ e: c.position, me: { x: tx, y: 0, z: tz }, planes: old ? null : F.planes, seen: (x, y, z, r) => F.intersectsSphere(new T.Sphere(new T.Vector3(x, y, z), r)), T: { tiny: 0, far: .05, near: 0, sees: 300 }, open: false, every: false }); const L = b.near.lit, w = b.near.geometry.index.array.BYTES_PER_ELEMENT || 2, set = new Set(); let n = 0; for (let i = 0; i < L.n; i++) { n += L.counts[i]; set.add([L.starts[i], L.counts[i]].join()); } return { n, L: [...Array(L.n).keys()].map(i => [L.starts[i], L.counts[i]]), F }; };
  const r = [...b.geo.values()].find(r => r.rooms), M = new T.Matrix4().makeRotationY(.7).setPosition(3, 0, -2), v = new T.Vector3(); assert.ok(r, 'it has rooms'); let less = 0;
  for (const [x, z, tx, tz] of [[3, -2, 20, -2], [0, 0, -20, 4], [9, 2, 3, -20], [3, 40, 3, 0]]) { const now = draw(x, z, tx, tz), all = draw(x, z, tx, tz, true); assert.equal(all.n, before.length); assert.ok(now.n <= all.n); if (now.n < all.n) less++;
    const I = q.g.index.array; for (let t = 0; t < I.length; t += 3) { let seen = false; for (let k = 0; k < 3; k++) seen ||= now.F.containsPoint(v.fromBufferAttribute(g.attributes.position, I[t + k]).applyMatrix4(M)); if (seen) assert.ok(now.L.some(([s, n]) => { const from = (s - r.start) / r.wide; return t >= from && t < from + n; }), 'a corner in view is drawn'); } }
  assert.equal(less, 2, 'from the middle of it a part is out of sight; from its edge, looking in, every room is in view'); assert.equal(draw(3, 40, 3, 0).L.length, 1, 'wholly in view: one go, as before');
});
