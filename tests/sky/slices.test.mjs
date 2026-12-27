// Of something wide only the squares in view are drawn (web/sky/echo/lighter.js), and the herds take a coarser form from afar (web/sky/herd.js)
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createHoles } from '../../web/sky/echo/lighter.js'; import { simplify, coarse, pick } from '../../web/sky/echo/lighter.js'; import { createSlicer, wide, GAP } from '../../web/sky/echo/lighter.js'; import { createHerds, FORMS, DOT } from '../../web/sky/herd.js'; import { createUnseen } from '../../web/sky/echo/unseen.js';

const field = (n = 100, size = 40) => new THREE.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2), run = (g, ...a) => { for (const _ of simplify(g, ...a)); return g.userData.lite; };
const key = (a, i) => { const [p, q, r] = [a[i], a[i + 1], a[i + 2]]; return p < q && p < r ? `${p},${q},${r}` : q < r ? `${q},${r},${p}` : `${r},${p},${q}`; }, bag = (a, from, n) => { const l = []; for (let i = from; i < from + n; i += 3) l.push(key(a, i)); return l.sort(); };
const card = () => { const calls = [], gl = { UNSIGNED_INT: 5125, drawElements(mode, count, type, offset) { calls.push([offset, count]); }, getExtension: () => null }; return { calls, gl, renderer: { getContext: () => gl, info: { render: { triangles: 0 } } } }; };
const camera = (x, y, z, tx, ty, tz, fov = 50) => { const c = new THREE.PerspectiveCamera(fov, 2, .1, 500); c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.updateMatrixWorld(); return c; };

test('in squares, not one triangle is lost or made twice, and every square knows its box', () => {
  const g = field(), before = bag(g.index.array, 0, g.index.count), l = run(g); assert.ok(wide(g)); assert.ok(l.cuts.length > 20); assert.deepEqual(bag(g.index.array, 0, l.full), before);
  let sum = 0; const v = new THREE.Vector3(); for (const c of l.cuts) { sum += c.count[0]; for (let i = c.from[0]; i < c.from[0] + c.count[0]; i++) assert.ok(c.box.containsPoint(v.fromBufferAttribute(g.attributes.position, g.index.array[i]))); } assert.equal(sum, l.full); assert.ok(!wide(field(10)), 'few triangles: leave it whole'); assert.ok(!wide(field(100, 2)), 'something small: leave it whole');
});
test('everything that is in the picture is drawn; what is beside or behind you is not', () => {
  const g = field(); run(g, []); const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial()); o.position.set(3, 1, -2); o.rotation.y = .7; o.scale.setScalar(1.5); o.updateMatrixWorld(); const { calls, renderer, gl } = card(), S = createSlicer(renderer), F = new THREE.Frustum(), v = new THREE.Vector3(); let less = 0;
  for (const c of [camera(0, 3, 0, 9, 2, 9), camera(20, 8, 20, 0, 0, 0), camera(0, 3, 0, -9, 0, 3, 25)]) {
    calls.length = 0; S.view(c); renderer.info.render.triangles = g.index.count / 3; S.draw(o, g, 0, 0, () => gl.drawElements(4, g.index.count, 5125, 0)); const has = new Uint8Array(g.index.count); let n = 0; for (const [at, count] of calls) { has.fill(1, at / 4, at / 4 + count); n += count; } assert.ok(n < g.index.count); less = Math.max(less, 1 - n / g.index.count);
    F.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); for (let i = 0; i < g.index.count; i++) if (!has[i]) assert.ok(!F.containsPoint(v.fromBufferAttribute(g.attributes.position, g.index.array[i]).applyMatrix4(o.matrixWorld)), 'a corner in the picture was left out');
    assert.equal(Math.round(renderer.info.render.triangles), n / 3, 'the count says what was really drawn');
  }
  assert.ok(less > .5); gl.drawElements(4, 30, 5125, 0); assert.deepEqual(calls.at(-1), [0, 30], 'of all others the card gets what three.js asks');
});
test('an owner who draws a piece of its list at a time keeps that: only squares of that piece', () => {
  const g = field(), n = g.index.count, a = 12000; g.userData.sections = [a, n - a]; g.setDrawRange(0, a); const first = bag(g.index.array, 0, a), l = run(g); assert.deepEqual(bag(g.index.array, 0, a), first, 'no triangle goes to another piece'); assert.equal(g.drawRange.count, a, 'its own range stays'); assert.equal(pick(g, 9), null);
  const o = new THREE.Mesh(g), { calls, renderer, gl } = card(), S = createSlicer(renderer); S.view(camera(0, 90, .1, 0, 0, 0, 60)); S.draw(o, g, 0, 0, () => gl.drawElements(4, a, 5125, 0)); assert.equal(calls.reduce((s, c) => s + c[1], 0), a); assert.ok(calls.every(([at, k]) => at / 4 + k <= a)); assert.ok(l.cuts && GAP > 0);
});
test('the card gets its own function back', () => { const { gl, renderer } = card(), was = gl.drawElements; const S = createSlicer(renderer); assert.notEqual(gl.drawElements, was); S.dispose(); assert.equal(gl.drawElements, was); });
test('unseen: a wide thing is cut, and nothing of it is drawn when no square is in view', () => {
  const { calls, gl, renderer } = card(); Object.assign(gl, { ANY_SAMPLES_PASSED_CONSERVATIVE: 1, QUERY_RESULT: 2, QUERY_RESULT_AVAILABLE: 3, createQuery: () => ({}), beginQuery() {}, endQuery() {}, deleteQuery() {}, getQueryParameter: () => true });
  Object.assign(renderer, { setOpaqueSort() {}, renderBufferDirect: (c, s, g) => gl.drawElements(4, g.drawRange.count === Infinity ? g.index.count : g.drawRange.count, 5125, g.drawRange.start * 4) }); const N = createUnseen(renderer), g = field(), o = new THREE.Mesh(g, new THREE.MeshLambertMaterial()); o.updateMatrixWorld();
  const c = camera(0, 3, 0, 9, 2, 9), one = () => { calls.length = 0; N.begin(c, 390, true); renderer.renderBufferDirect(c, null, g, o.material, o, null); N.end(); return calls.reduce((s, q) => s + q[1], 0); }; const all = one(); assert.equal(all, g.userData.lite?.full || g.index.count); N.hurry(); assert.ok(one() < all * .6); N.dispose();
});
test('the herds: from afar a coarser form of the same model, near by its own, never for cut-out leaves', () => {
  const M = new THREE.MeshLambertMaterial(), leaf = new THREE.MeshLambertMaterial({ alphaTest: .5 }), ball = new THREE.SphereGeometry(1, 40, 30), H = createHerds(new THREE.Group(), { dress: m => m.clone(), holed: m => m.clone() }), P = H.add([{ geometry: ball, material: M }], 1), L = H.add([{ geometry: ball.clone(), material: leaf }], 1); H.finish();
  const see = (z, k, dot) => { for (const q of [P, L]) q.set(0, new THREE.Matrix4().makeScale(k, k, k).setPosition(0, 0, -z)); H.cull({ e: new THREE.Vector3(), me: new THREE.Vector3(0, 0, 5), seen: () => true, T: { tiny: 0, far: 0, near: 0, sees: 900 }, open: false, dot }); return [H.flock.get(M).near.lit.counts[0], H.flock.get(leaf).near.lit.counts[0]]; };
  const dot = DOT.low / 400, full = ball.index.count; assert.deepEqual(see(5, 1, dot), [full, full]); assert.equal(see(100, 1, 0)[0], full); const far = see(100, 1, dot); assert.ok(far[0] < full * .6 && far[0] > 0); assert.equal(far[1], full); assert.ok(see(100, 8, dot)[0] > far[0], 'a big one keeps more'); assert.ok(FORMS[0] / dot > 15, 'not nearer than fifteen metres');
});
test('at once or in small pieces: the same forms', () => { const g = new THREE.SphereGeometry(1, 48, 32), c = coarse(g, [.06, .14, .3]), n = g.index.count, l = run(g); assert.deepEqual(l.forms.map(f => f.count), c.map(f => f.list.length)); assert.equal(l.full, n); assert.deepEqual([...g.index.array.slice(l.forms[0].start, l.forms[0].start + 9)], c[0].list.slice(0, 9)); });
test('in a room with walls: only what lies behind its door or window is drawn, and never too little', () => {
  const room = { box: [-5, 0, -5, 5, 3, 5], holes: [[5, 0, -1, 5, 2, 1], [-1, 1, -5, 1, 2, -5]] }, H = createHoles(), eye = new THREE.Vector3(-1, 1.5, 0), box = (x, y, z, r = .5) => new THREE.Box3(new THREE.Vector3(x - r, y - r, z - r), new THREE.Vector3(x + r, y + r, z + r));
  assert.ok(H.look(room, eye)); assert.ok(H.sees(box(2, 1, 3)), 'in the room itself'); assert.ok(H.sees(box(20, 1, 0))); assert.ok(H.sees(box(0, 1.5, -20))); assert.ok(!H.sees(box(20, 1, 15))); assert.ok(!H.sees(box(-20, 1, 0)));
  const ray = new THREE.Ray(), hit = new THREE.Vector3(); let through = 0; for (let i = 0; i < 4000; i++) { const p = new THREE.Vector3(Math.sin(i * 7.1) * 30, 1.5 + Math.sin(i * 3.3) * 6, Math.cos(i * 1.7) * 30); if (Math.abs(p.x) < 6 && Math.abs(p.z) < 6) continue; ray.set(eye, p.clone().sub(eye).normalize()); const open = room.holes.some(h => ray.intersectBox(new THREE.Box3(new THREE.Vector3(h[0], h[1], h[2]), new THREE.Vector3(h[3], h[4], h[5])), hit)); if (open) { through++; assert.ok(H.sees(box(p.x, p.y, p.z, .1)), p.toArray().join()); } } assert.ok(through > 20);
  assert.ok(!H.look(room, new THREE.Vector3(5.2, 1, 0)) && H.sees(box(20, 1, 15)), 'outside, or in the door: everything'); assert.ok(!H.look(null, eye));
});
