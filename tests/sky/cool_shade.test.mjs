// Whose shadow can not fall in the picture (web/sky/echo/shade_seen.js). Dot for dot in the real game: tests/sky/tools/cool-shade.cjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createShadeSeen, reachOf, FAR } from '../../web/sky/echo/shade_seen.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), cam = new THREE.PerspectiveCamera(50, .46, .1, 500); cam.position.set(0, 2, 0); cam.lookAt(0, 1, -10); cam.updateMatrixWorld(); // it looks to -z
const F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), D = createShadeSeen(), box = (x, y, z, s = 1) => { const o = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshLambertMaterial()); o.position.set(x, y, z); o.updateMatrixWorld(); return o; }, skip = o => D.skip(o, o.geometry);

test('who stands behind you with the sun in your face is left out, with the sun in your back his shadow falls before you', () => {
  D.begin(F.planes, V(0, .5, -1).normalize()); assert.ok(skip(box(0, 1, 9))); assert.ok(!skip(box(0, 1, -9)), 'in the picture'); D.begin(F.planes, V(0, .5, 1).normalize()); assert.ok(!skip(box(0, 1, 9)));
});
test('beside you: only when the light does not carry the shadow in', () => {
  D.begin(F.planes, V(-1, .6, 0).normalize()); assert.ok(!skip(box(-14, 6, -6)), 'the sun is on his side'); assert.ok(skip(box(14, 6, -6)), 'on the other side it goes away from you'); D.begin(F.planes, null); assert.ok(!skip(box(14, 6, -6)), 'no sun given: all of them');
});
test('never a shadow that a dot of the picture could see: thousands of places, the way of the light walked step by step', () => {
  let s = 5, left = 0; const ROUND = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) ROUND.push(V(x, y, z).normalize()); const dice = () => (s = (s * 16807) % 2147483647) / 2147483647, P = V(0, 0, 0);
  for (let k = 0; k < 1500; k++) { const sun = V(dice() * 2 - 1, .15 + dice(), dice() * 2 - 1).normalize(); D.begin(F.planes, sun); const at = V(dice() * 50 - 25, dice() * 14, dice() * 50 - 25), r = .2 + dice() * 3; if (!D.misses(at, r)) continue; left++; for (let t = 0; t <= FAR; t += .5) { for (const d of ROUND) { P.copy(at).addScaledVector(sun, -t).addScaledVector(d, r); assert.ok(!F.containsPoint(P), `${at.toArray()} ${t}`); } } }
  assert.ok(left > 150, 'and it is of use: ' + left);
});
test('many of one thing: only when all of them miss; bones, batches and who is placed by paint of its own always stay', () => {
  D.begin(F.planes, V(0, .5, -1).normalize()); const g = new THREE.BoxGeometry(), m = new THREE.MeshLambertMaterial(), many = new THREE.InstancedMesh(g, m, 2), M = new THREE.Matrix4(); many.setMatrixAt(0, M.makeTranslation(0, 1, 9)); many.setMatrixAt(1, M.makeTranslation(3, 1, 12)); assert.ok(skip(many)); many.customDepthMaterial = m; assert.ok(!skip(many)); many.userData.stands = true; assert.ok(skip(many)); many.setMatrixAt(1, M.makeTranslation(0, 1, -12)); assert.ok(!skip(many));
  const wing = box(0, 1, 9); assert.ok(skip(wing)); wing.customDepthMaterial = m; assert.ok(!skip(wing), 'one thing with a shadow of its own, such as wings'); const s = new THREE.SkinnedMesh(g, m); s.position.z = 9; s.updateMatrixWorld(); assert.ok(!skip(s));
});
test('leaves stick out of their points and go in the wind: the ball is as wide as they really reach', () => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1, 0], 3)); const bare = { ...reachOf(g.clone()) }; g.setAttribute('_card', new THREE.Float32BufferAttribute([0, 0, 1.2, .9, 0, 0, 0, 0], 2)); g.setAttribute('_sway', new THREE.Float32BufferAttribute([0, 1, 0, 0], 1));
  const q = reachOf(g); assert.ok(Math.abs(bare.r - 1) < 1e-6 && !bare.wind); assert.ok(Math.abs(q.r - 2.5) < 1e-6, 'a card of 1.5 at 1 metre: ' + q.r); assert.ok(q.wind >= .38);
  const set = (x, leaves) => { const o = new THREE.Mesh(leaves ? g : box(0, 0, 0, 1.15).geometry, new THREE.MeshLambertMaterial()); o.position.set(x, 1, -6); o.updateMatrixWorld(); return o; }; D.begin(F.planes, V(0, 1, 0)); let only = 0; for (let x = 0; x < 20; x += .1) { const a = skip(set(x, false)), b = skip(set(x, true)); assert.ok(a || !b, 'leaves never go before the bare thing'); if (a && !b) only++; } assert.ok(only >= 15, 'and they stay metres longer: ' + only);
});
