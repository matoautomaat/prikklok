// A few of one thing know where they are (echo/around.js): left out beside the picture, never when a copy is in it, also after it moved.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js'; import { around, createAround, reachOf, stretch, EVERY, FEW, PIECE } from '../../web/sky/echo/around.js';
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

test('a paint that moves its points on the graphics card stays as it is, unless its maker says how far', () => {
  class Sk extends T.MeshLambertMaterial { constructor(sway = 0) { super(); this.sk = { sway: sway > 0, u: { skSway: { value: sway } } }; } customProgramCacheKey() { return 'skl'; } onBeforeCompile() {} } // like the paints of look.js
  const own = (key, m = new Sk()) => { m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => key; return inst(2, undefined, m); }, take = o => [reachOf(o), around(o)];
  assert.deepEqual(take(inst(2)), [0, true]); assert.deepEqual(take(inst(2, undefined, new Sk())), [0, true]); for (const k of ['skl|home', 'sk|hole1|thin4.6ea', 'skMETALl|hole|thin2.9', 'skl|hole0']) assert.deepEqual(take(own(k)), [0, true], k);
  for (const k of ['skl', 'skl|swim', 'skLEAFl|cards', 'skLEAFl|cards|hole1|thin4.6ea', 'skLEAFl|nature|leaf|painted|thin4.6', 'skl|slide']) assert.deepEqual(take(own(k)), [-1, false], k); assert.deepEqual(take(own('x', new T.MeshLambertMaterial())), [-1, false]);
  const said = own('skl|cats'); said.material.userData.reach = 2; assert.deepEqual(take(said), [2, true]); const plain = inst(2); around(plain); assert.ok(Math.abs(said.boundingSphere.radius - plain.boundingSphere.radius - 2) < 1e-9); const w = inst(2, undefined, new Sk(1)); around(w); assert.ok(w.boundingSphere.radius > plain.boundingSphere.radius + .55 * 1.7, 'the wind of a storm');
  const line = inst(2); line.onBeforeRender = () => {}; assert.equal(around(line), false, 'an outline learns its number while it is drawn'); const cast = inst(2); cast.onBeforeShadow = () => {}; assert.equal(around(cast), false, 'and so does a shadow'); const shade = inst(2); shade.customDepthMaterial = new T.MeshDepthMaterial(); assert.equal(around(shade), false);
});

test('another paint, another shape, or corners that move: from then on it is drawn wherever you look', () => {
  const far = o => o.boundingSphere.radius >= 1e9, a = inst(2), b = inst(2), c = inst(2), d = inst(2); for (const o of [a, b, c, d]) { around(o); assert.equal(far(o), false); }
  const was = a.material; a.material = new T.ShaderMaterial(); assert.equal(far(a), true); a.material = was; assert.equal(far(a), false); b.geometry = new T.BoxGeometry(9, 9, 9); assert.equal(far(b), true); c.geometry.attributes.position.needsUpdate = true; assert.equal(far(c), true); d.onBeforeRender = () => {}; assert.equal(far(d), true);
});

test('how much longer a line becomes: exact for turn and size, never too short when it is slanted', () => {
  const M = new T.Matrix4(), Q = () => new T.Quaternion().setFromEuler(new T.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))), size = () => new T.Vector3(rnd(.1, 3), rnd(.1, 3), rnd(.1, 3)), O = new T.Vector3(), v = new T.Vector3();
  for (let i = 0; i < 400; i++) { const s = size(); M.compose(O, Q(), s); assert.ok(Math.abs(stretch(M.elements) - Math.max(s.x, s.y, s.z)) < 1e-6); M.multiply(new T.Matrix4().compose(O, Q(), size())); for (let j = 0; j < 40; j++) { v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); assert.ok(v.applyMatrix4(M).length() <= stretch(M.elements) + 1e-9); } }
});

test('a large land is looked at in pieces: never more than a few things in one picture, and nothing is forgotten', () => {
  const scene = new T.Scene(), l = []; for (let i = 0; i < 300; i++) { const g = new T.Group(), o = inst(1); g.add(o); scene.add(g); l.push(o); }
  const A = createAround({ scene }), done = () => l.filter(o => o.frustumCulled).length; let was = done(), n = 0; assert.equal(was, 0); for (; n < 60 && was < 300; n++) { A.step(n ? 1 / 30 : EVERY); const now = done(); assert.ok(now - was <= PIECE); was = now; } assert.equal(was, 300); assert.ok(n >= 600 / PIECE && n < 20, String(n));
});
