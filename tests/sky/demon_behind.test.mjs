// The demon castle: the green island behind you is not drawn while you look into the castle, and it is there again before you have turned to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createBehind, LAND } from '../../web/sky/echo/demon/behind.js';

const world = () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 844 / 390, .1, 3000), turtle = new THREE.Group(), body = new THREE.Group(), box = (name, x, z, to) => { const o = new THREE.Mesh(new THREE.BoxGeometry(20, 4, 20)); o.name = name; o.position.set(x, 0, z); to.add(o); return o; };
  turtle.name = 'turtle'; body.name = 'body'; scene.add(turtle); turtle.add(body); const shell = box('lt_shell', 0, 0, turtle), other = box('jetty', 0, 60, turtle); camera.position.set(-74, 1, -8);
  const w = { scene, camera }, B = createBehind(w), look = yaw => { camera.lookAt(-74 + 10 * Math.sin(yaw), 1, -8 + 10 * Math.cos(yaw)); return B.step(true); }; return { B, look, shell, other };
};
test('looking west nothing of the island is in the picture, looking back all of it is', () => {
  const { look, shell, other } = world(); assert.equal(look(-Math.PI / 2), true); assert.equal(shell.layers.mask, 0); assert.equal(look(Math.PI / 2), false); assert.equal(shell.layers.mask, 1); assert.equal(other.layers.mask, 1, 'only the named parts are touched');
});
test('whatever a corner of the island comes into the picture, it was given back earlier: never a turn in which it is missing', () => {
  const { look } = world(), real = new THREE.PerspectiveCamera(58, 844 / 390, .1, 3000), F = new THREE.Frustum(), land = []; let hidden = 0; // points all over the island, 4 m apart
  for (let x = LAND[0]; x <= LAND[3]; x += 4) for (let y = LAND[1]; y <= LAND[4]; y += 8) for (let z = LAND[2]; z <= LAND[5]; z += 4) land.push(new THREE.Vector3(x, y, z));
  for (let a = 0; a < 6.28; a += .05) { const gone = look(a); real.position.set(-74, 1, -8); real.lookAt(-74 + 10 * Math.sin(a - .08), 1, -8 + 10 * Math.cos(a - .08)); real.updateMatrixWorld(); F.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(real.projectionMatrix, real.matrixWorldInverse)); if (gone) { hidden++; assert.ok(!land.some(q => F.containsPoint(q)), a.toFixed(2)); } }
  assert.ok(hidden > 20, 'hidden ' + hidden);
});
test('back at the gate, or when the castle goes away, everything is as it was; what somebody else had hidden stays hidden', () => {
  const { B, look, shell } = world(); look(-Math.PI / 2); assert.equal(B.gone, 1); assert.equal(B.step(false), false); assert.equal(shell.layers.mask, 1); assert.equal(B.gone, 0);
  shell.layers.mask = 0; look(-Math.PI / 2); B.back(); assert.equal(shell.layers.mask, 0);
});
