import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { ready } from '../../web/sky/combat/view_ready.js';
import { createMarks } from '../../web/sky/combat/view_marks.js';
import { createInk } from '../../web/sky/combat/view_ink.js';
import { createHud } from '../../web/sky/combat/interface.js';

function world() {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 844 / 390, .2, 400), waiting = new Set();
  camera.position.set(0, 1, 6);
  camera.updateMatrixWorld();
  const look = { get waiting() { return waiting.size; }, isWaiting: root => waiting.has(root) };
  function rig(x) {
    const root = new T.Object3D(), mesh = new T.Object3D();
    root.add(mesh); scene.add(root);
    root.position.x = x; root.updateMatrixWorld();
    return { root, body: { mesh }, h: 1, size: 1, tall: 1, fresh: false };
  }
  return { scene, camera, look, waiting, rig };
}

test('the first pose, a visible body and a finished upload are required for combat', () => {
  const w = world(), B = w.rig(0), mesh = B.body.mesh;
  assert.equal(ready(null, w), false);
  assert.equal(ready({ root: B.root }, w), false);
  B.fresh = true; assert.equal(ready(B, w), false);
  B.fresh = false; B.root.visible = false; assert.equal(ready(B, w), false);
  B.root.visible = true; mesh.visible = false; assert.equal(ready(B, w), false);
  mesh.visible = true; mesh.layers.mask = 0; assert.equal(ready(B, w), false);
  assert.equal(mesh.layers.mask, 0, 'only the renderer restores the layer mask');
  mesh.layers.set(0); w.waiting.add(B.root); assert.equal(ready(B, w), false);
  w.waiting.clear(); assert.equal(ready(B, w), true);
  mesh.removeFromParent(); assert.equal(ready(B, w), false);
  B.root.add(mesh); B.root.removeFromParent(); assert.equal(ready(B, w), false);
});

// Use the game's camera projection with a minimal DOM. No browser, GPU or clock needed.
test('844 × 390 demo labels follow the first visible frame of each creature and reuse their nodes', t => {
  const labels = [];
  const node = () => ({
    style: { setProperty() {}, removeProperty() {} }, dataset: {}, firstChild: {}, lastChild: { firstChild: { style: {} }, lastChild: { style: {} } },
    classList: { toggle() {}, remove() {}, add() {}, contains: () => false }, querySelector: node, children: [{}, {}], setAttribute() {},
    append(el) { if (el.className === 'rt-label') labels.push(el); },
    remove() { this.removed = true; },
  });
  const doc = globalThis.document, resize = globalThis.ResizeObserver;
  t.after(() => { globalThis.document = doc; globalThis.ResizeObserver = resize; });
  globalThis.document = { createElement: node };
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  const root = Object.assign(node(), { clientWidth: 844, clientHeight: 390 }), w = world();
  const hud = createHud({ root, w, word: nl => nl });
  const wild = { id: 'visitor', hp: 100, max: 100, level: 1, species: 'vonkel' };
  const F = { enemies: [wild, { ...wild, id: 'echo' }], target: wild };
  const first = w.rig(-1), echo = w.rig(1), models = new Map([['visitor', first], ['echo', echo]]);
  const project = () => hud.project(F, models);
  w.waiting.add(first.root); echo.body.mesh.layers.mask = 0;
  for (let i = 0; i < 10; i++) project();
  assert.equal(labels.length, 0);
  w.waiting.clear(); project();
  assert.equal(labels.length, 1);
  echo.body.mesh.layers.set(0); project();
  assert.equal(labels.length, 2);
  assert.ok(labels.every(el => !el.hidden));
  const before = labels[0].style.transform;
  w.camera.rotation.y = .3; w.camera.updateMatrixWorld(); project();
  assert.notEqual(labels[0].style.transform, before);
  w.camera.rotation.y = Math.PI; w.camera.updateMatrixWorld(); project();
  assert.ok(labels.every(el => el.hidden));
  w.camera.rotation.y = 0; w.camera.updateMatrixWorld();
  first.body.mesh.layers.mask = 0; models.delete('echo'); project();
  assert.ok(labels.every(el => el.hidden));
  first.body.mesh.layers.set(0); project();
  assert.equal(labels.length, 2);
  assert.ok(!labels[0].hidden && labels[1].hidden);
  assert.equal(labels[0].style.transform, before);
  hud.end(); hud.dispose();
  assert.ok(labels.every(el => el.removed));
});

test('the ground marks and ribbons go to the graphics card before the scenery, and say so while they are not there yet', () => {
  const { scene, camera, look, waiting } = world(), marks = createMarks(scene, () => 0), ink = createInk(scene, camera);
  const meshes = scene.children.filter(o => o.name === 'combat-mark' || o.name === 'combat-ribbons');
  assert.equal(meshes.length, 4);
  assert.ok(meshes.every(o => o.userData.first));
  const hidden = () => ink.waiting(look) || marks.waiting(look);
  assert.equal(hidden(), false);
  for (const o of meshes) { waiting.add(o); assert.equal(hidden(), true); waiting.clear(); }
  assert.equal(ink.waiting(undefined) || marks.waiting(undefined), false);
  marks.dispose(); ink.dispose();
});
