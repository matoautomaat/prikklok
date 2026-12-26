// What stands still in a land, in as few drawings as there are paints (web/sky/echo/cells.js): nothing gets lost, nothing out of sight is drawn, and a giant gets its full form back.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { afar, createCells, restful, squares } from '../../web/sky/echo/cells.js';

const piece = (x, z, n = 6, wide = 40) => { const g = new THREE.PlaneGeometry(wide, wide, n, n).rotateX(-Math.PI / 2).translate(x, 0, z); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const world = () => { const camera = new THREE.PerspectiveCamera(50, 844 / 390, .1, 200); camera.position.set(0, 2, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); return { camera, look: { shades: new Set(), sun: { shadow: { camera: { right: 21 } } } } }; };
const corners = (o, all = false) => { const g = o.geometry, l = [], P = g.attributes.position, I = g.index.array, n = all ? I.length : g.drawRange.count; for (let i = 0; i < n; i += 3) l.push([0, 1, 2].map(j => [P.getX(I[i + j]), P.getY(I[i + j]), P.getZ(I[i + j])].map(v => v.toFixed(3)).join()).join('|')); return l; };

test('every triangle lies in one square, and in its box', () => {
  const g = piece(3, -7), P = g.attributes.position.array, I = g.index.array, l = squares(P, I, 0, I.length); assert.equal(l.reduce((s, c) => s + c.l.length, 0), I.length); assert.ok(l.length > 4);
  for (const c of l) for (const i of c.l) assert.ok(c.box.containsPoint(new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])));
});

test('one drawing for each paint; all that is in the picture is in it, what is behind you is not', () => {
  const w = world(), root = new THREE.Group(), S = createCells({ w, root, name: 't' }), m = new THREE.MeshBasicMaterial(); S.add(piece(0, -50)); S.add(piece(0, 50)); S.done(m, 'a'); assert.equal(root.children.length, 2, 'what you see and its shadow');
  const o = S.sets[0].lit.o; S.update({ x: 0, y: 0, z: 0 }); assert.ok(o.visible); const got = new Set(corners(o)); assert.equal(got.size, corners(o).length, 'none twice');
  const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(w.camera.projectionMatrix, w.camera.matrixWorldInverse)); let seen = 0;
  for (const g of [piece(0, -50), piece(0, 50)]) { const P = g.attributes.position, I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(P, I[i + j])), k = t.map(v => v.toArray().map(q => q.toFixed(3)).join()).join('|'); if (t.some(v => f.containsPoint(v))) { seen++; assert.ok(got.has(k), k); } if (t.every(v => v.z > 20)) assert.ok(!got.has(k)); } } assert.ok(seen > 10);
  w.camera.rotation.y = Math.PI; w.camera.updateMatrixWorld(); S.update({ x: 0, y: 0, z: 0 }); assert.ok(corners(o).every(k => !got.has(k)) && corners(o).length > 10, 'turned round: the other piece');
  w.camera.rotation.set(Math.PI / 2, 0, 0); w.camera.updateMatrixWorld(); S.update({ x: 0, y: 0, z: 0 }); assert.equal(o.visible, false, 'only the sky: no drawing at all');
});

test('a shadow only from what stands near, never drawn in the picture itself; a small thing far away is left out', () => {
  const w = world(), root = new THREE.Group(), S = createCells({ w, root, name: 't' }); S.add(piece(0, -50, 6, 20)); S.add(piece(0, -30, 2, 4), { shade: false, far: 20 }); const s = S.done(new THREE.MeshBasicMaterial(), 'a'), d = s.dark.o;
  assert.ok(w.look.shades.has(d) && d.castShadow && !d.visible); S.update({ x: 0, y: 0, z: 0 }); assert.equal(d.count, 0); const far = corners(s.lit.o).length; S.update({ x: 0, y: 0, z: -40 }); assert.equal(d.count, 1); assert.ok(corners(d).length > 0 && corners(d).length <= 72); assert.equal(corners(s.lit.o).length, far + 8, 'now the small one too');
  S.dispose(); assert.equal(w.look.shades.size, 0);
});

test('a giant that rests far away takes a simple form, and gets its own back', () => {
  let k = 0; const seen = [], old = function () { seen.push([body.level, body.line]); }, body = { level: 0, line: true, mesh: { onBeforeRender: old } }, undo = afar({ body }, () => k);
  for (const q of [0, 1, 1.5, 2]) { k = q; body.mesh.onBeforeRender(); assert.deepEqual([body.level, body.line], [0, true]); } assert.deepEqual(seen, [[0, true], [1, true], [1, false], [2, false]]); undo(); assert.equal(body.mesh.onBeforeRender, old);
  assert.doesNotThrow(() => afar({ body: {} }, () => 2)(), 'a giant without a drawing');
  assert.equal(restful(10), 0); assert.ok(restful(25) >= 1 && restful(60) === 2);
});
