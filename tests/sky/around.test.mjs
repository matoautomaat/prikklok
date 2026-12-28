// A few of one thing know where they are (echo/around.js): left out beside the picture, never when a copy is in it, also after it moved.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js'; import { around, createAround, EVERY, FEW } from '../../web/sky/echo/around.js';
let a = 7; const rnd = (l, h) => { a = (a * 16807) % 2147483647; return l + (h - l) * a / 2147483647; }, inst = (n, g = new T.BoxGeometry(1, 2, 1).translate(.5, 1, 0), m = new T.MeshBasicMaterial()) => { const o = new T.InstancedMesh(g, m, n); o.frustumCulled = false; return o; };

test('every corner of every copy is inside the round, after every move', () => {
  const o = inst(7), M = new T.Matrix4(), v = new T.Vector3(); assert.equal(around(o), true); assert.equal(o.frustumCulled, true); const P = o.geometry.attributes.position;
  for (let k = 0; k < 200; k++) { o.count = 1 + k % 7; for (let i = 0; i < 7; i++) o.setMatrixAt(i, M.compose(new T.Vector3(rnd(-50, 50), rnd(-5, 5), rnd(-50, 50)), new T.Quaternion().setFromEuler(new T.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))), new T.Vector3(rnd(.1, 3), rnd(.1, 3), rnd(.1, 3)))); o.instanceMatrix.needsUpdate = true;
    const B = o.boundingSphere; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); for (let j = 0; j < P.count; j++) assert.ok(v.fromBufferAttribute(P, j).applyMatrix4(M).distanceTo(B.center) <= B.radius); } }
});

test('three.js asks it: beside the picture out, in the picture in, also after the copy or the whole thing walked', () => {
  const o = inst(3), c = new T.PerspectiveCamera(57, 2, .1, 500), F = new T.Frustum(), put = z => { for (let i = 0; i < 3; i++) o.setMatrixAt(i, new T.Matrix4().makeTranslation(i, 0, z)); o.instanceMatrix.needsUpdate = true; }, seen = () => { o.updateMatrixWorld(true); return F.intersectsObject(o); }; c.updateMatrixWorld(); F.setFromProjectionMatrix(c.projectionMatrix.clone().multiply(c.matrixWorldInverse));
  put(-20); assert.equal(seen(), true); around(o); assert.equal(seen(), true); put(20); assert.equal(seen(), false); o.position.z = -60; assert.equal(seen(), true); o.position.z = 0; assert.equal(seen(), false); put(-20); assert.equal(seen(), true); o.count = 0; assert.equal(seen(), false); o.count = 3; assert.equal(seen(), true);
  for (let i = 0; i < 3; i++) o.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); o.instanceMatrix.needsUpdate = true; assert.equal(seen(), false, 'all blown out: nothing to draw');
});

test('it keeps off what it cannot know, looks for new ones now and then, and only when wanted', () => {
  const g = new T.BoxGeometry(); g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(9), 3)); assert.equal(around(inst(3, g)), false); assert.equal(around(inst(3, undefined, new T.ShaderMaterial())), false); assert.equal(around(inst(FEW + 1)), false); assert.equal(around(new T.Mesh()), false); const own = inst(2); own.frustumCulled = true; assert.equal(around(own), false, 'who looks after it himself stays as he is');
  const scene = new T.Scene(), o = inst(2); let on = false; scene.add(o); const A = createAround({ scene, on: () => on }); A.step(1); A.step(1); assert.equal(o.frustumCulled, false); on = true; A.step(.1); assert.equal(o.frustumCulled, true); const late = inst(2); scene.add(late); A.step(EVERY / 2); assert.equal(late.frustumCulled, false); A.step(EVERY); assert.equal(late.frustumCulled, true);
});
