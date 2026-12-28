// The first drawing of what is new, and the walls of the room you are in (web/sky/echo/gather.js, unseen.js): what stands behind a wall is not drawn, but it must be made ready like everything else, and it keeps its shadow
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createGather } from '../../web/sky/echo/gather.js'; import { createUnseen } from '../../web/sky/echo/unseen.js';
const wait = () => new Promise(r => setTimeout(r)), TRY = 1 << 30; // look.js: the layer of the first drawing
async function joined() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 2, .1, 500), lamp = new THREE.OrthographicCamera(-50, 50, 50, -50, .1, 200), m = new THREE.MeshLambertMaterial(), list = Array.from({ length: 6 }, (_, i) => { const o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); o.position.set(i - 3, 0, i < 3 ? -10 : -30); o.castShadow = i % 3 > 0; scene.add(o); return o; }); // three in your room, three behind its wall; of each three one that throws no shadow
  lamp.position.set(0, 60, -20); lamp.lookAt(0, 0, -20); scene.updateMatrixWorld(true); camera.updateMatrixWorld(); lamp.updateMatrixWorld();
  const A = createGather({ scene, camera, renderer: { shadowMap: { enabled: true }, compileAsync: () => Promise.resolve() }, kin: () => 'one', mixed: () => m, dress: q => q.clone(), past: (x, y, z) => z < -20 }); for (let i = 0; i < 60; i++) { A.step(.1); await wait(); }
  const b = scene.children.find(o => o.name === 'gathered'); assert.ok(b); assert.equal(b.items.length, 6); const r = {}, picture = () => { b.onBeforeRender(r, scene, camera, b.geometry, b.material); return b._multiDrawCount; }, shadow = () => { b.onBeforeShadow(r, b, camera, lamp, b.geometry, b.material); return b._multiDrawCount; };
  return { camera, picture, shadow };
}
test('joined pieces behind the wall: not in the picture, but all of them in the first drawing, so nothing is left to do when you walk round the corner', async () => {
  const S = await joined(); assert.equal(S.picture(), 3); S.camera.layers.mask = TRY; assert.equal(S.picture(), 6, 'the first drawing'); S.camera.layers.mask = 1; assert.equal(S.picture(), 3);
});
test('joined pieces behind the wall throw their shadow, and who throws none does not begin to because of the wall', async () => {
  const S = await joined(); for (let i = 0; i < 3; i++) { assert.equal(S.shadow(), 4, 'shadow ' + i); assert.equal(S.picture(), 3, 'picture ' + i); }
});
test('after the lamp has looked for the shadows the walls of your room still stand', () => {
  const gl = { ANY_SAMPLES_PASSED_CONSERVATIVE: 1, createQuery: () => ({}), beginQuery() {}, endQuery() {}, deleteQuery() {}, getQueryParameter: () => false, drawElements() {} }, r = { getContext: () => gl, renderBufferDirect() {}, setOpaqueSort() {}, info: { render: { triangles: 0, calls: 0 } } }, N = createUnseen(r), cam = new THREE.PerspectiveCamera(60, 2, .1, 500), lamp = new THREE.OrthographicCamera(-50, 50, 50, -50, .1, 200); cam.position.set(0, 1.5, 0); cam.updateMatrixWorld(); lamp.position.set(0, 60, 0); lamp.lookAt(0, 0, 0); lamp.updateMatrixWorld();
  N.room = [{ name: 'room', box: [-5, -1, -5, 5, 3, 5], holes: [] }]; assert.ok(N.walls(cam)); assert.ok(N.ball(0, 1, -20, 1), 'before the picture'); N.begin(cam);
  const g = new THREE.BoxGeometry(60, 1, 60, 4, 1, 4), o = new THREE.Mesh(g, new THREE.MeshLambertMaterial()), full = g.index.count; g.setDrawRange(0, full); g.userData.lite = { full, forms: [], cuts: [{ box: new THREE.Box3(new THREE.Vector3(-30, -1, -30), new THREE.Vector3(30, 1, 30)), from: [0], count: [full] }] }; o.updateMatrixWorld(); r.renderBufferDirect(lamp, null, g, new THREE.MeshDepthMaterial(), o, null); // a floor in squares, for the shadows
  assert.ok(N.ball(0, 1, -20, 1), 'and in it'); assert.ok(!N.ball(0, 1, -3, .5), 'what is in the room is seen'); N.end();
});
