// Standing on the stone lion turtle, on the simplest phones: how she looks from her own back. node --test tests/sky/stone_back.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { carrier, coarse } from '../../web/sky/echo/cells.js'; import { leaves } from '../../web/sky/echo/stone_leaves.js';
test('the light form never joins points across a seam of the sheet: that drew stripes', () => {
  const pos = [0, 0, 0, 4, 0, 0, 0, 4, 0, .1, 0, 0, 4, .1, 0, 4, 4, 0], uv = [.1, .1, .2, .1, .1, .2, .8, .8, .9, .8, .9, .9], idx = [0, 1, 2, 3, 4, 5];
  assert.ok(coarse(pos, idx, 2).includes(0) && !coarse(pos, idx, 2).includes(3), 'without the sheet they become one'); const l = coarse(pos, idx, 2, null, uv); assert.deepEqual(l, idx);
});
function on(x, breathe) { // she lies there, the lens stands at x over the front rim and she breathes
  const scene = new THREE.Scene(), t = new THREE.Group(); t.name = 'turtle'; t.userData.stone = true; scene.add(t); const bones = Array.from({ length: 33 }, () => new THREE.Bone()); bones.forEach((b, i) => { b.position.set(i === 5 ? 92 : 60, -12, i >= 13 ? 60 : 0); t.add(b); });
  const mesh = n => { const g = new THREE.SphereGeometry(10, 96, 64), m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()), k = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(k * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(k * 4), 4)); m.name = n; m.bind(new THREE.Skeleton(bones)); t.add(m); return m; }, head = mesh('lt_head'); mesh('lt_limbs');
  const camera = new THREE.PerspectiveCamera(50, 844 / 390, .1, 2000), T = carrier({ scene, tier: 'low', camera }), seen = new Set(); camera.position.set(x, 6, 2);
  for (let i = 0; i < 200; i++) { bones[5].position.y = -12 + breathe * Math.sin(i / 9); scene.updateMatrixWorld(true); camera.lookAt(92, -8, 0); camera.updateMatrixWorld(true); T.update(); seen.add(head.geometry); } return { seen, head, T };
}
test('while you stand still her head keeps one form, however she breathes', () => { for (let x = -6; x < 90; x += 1) assert.equal(on(x, 3).seen.size, 1, 'at ' + x); });
test('over the rim you see her whole skin, and afterwards all is as it was', () => { const whole = on(77, 0), light = on(40, 0); assert.ok(whole.head.geometry.index.count > light.head.geometry.index.count); const was = whole.head.geometry; light.T.dispose(); whole.T.dispose(); assert.equal(whole.head.geometry, was); assert.equal(light.head.geometry.index.count, was.index.count); });
test('the leaves fit onto themselves and leave the green as light as it was', () => { const n = 64, l = leaves(n, 120), m = l.reduce((a, v) => a + v, 0) / l.length; assert.ok(Math.abs(m - 128) < 3, 'mean ' + m); let edge = 0, inside = 0; for (let j = 0; j < n; j++) { edge += Math.abs(l[j * n] - l[j * n + n - 1]); inside += Math.abs(l[j * n + 30] - l[j * n + 31]); } assert.ok(edge < inside * 2.2, edge + ' ' + inside); });
test('the groves are drawn by the quarter: nothing behind you, and none is lost', async () => {
  const { quarters } = await import('../../web/sky/echo/turtle_forest.js'), l = []; for (let i = 0; i < 40; i++) l.push({ x: 80 * Math.cos(i), y: 0, z: 60 * Math.sin(i), s: 3, c: [1, 1, 1] });
  const q = quarters(THREE, new THREE.SphereGeometry(.1, 6, 4), new THREE.MeshBasicMaterial(), l, 'crowns'); assert.equal(q.length, 4); assert.equal(q.reduce((n, m) => n + m.count, 0), 40); for (const m of q) assert.ok(m.frustumCulled && m.boundingSphere.radius < 60);
  const cam = new THREE.PerspectiveCamera(50, 844 / 390, .1, 2000); cam.position.set(0, 3, 0); cam.lookAt(80, 0, 0); cam.updateMatrixWorld(true); const F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); assert.ok(q.filter(m => F.intersectsObject(m)).length <= 2);
});
test('you look out over the green bank: nowhere round Bellwater is it a wall in front of your eyes', async () => { // measured from the picture (tools/rim.cjs), the same table that decides where you can walk
  const { RIM } = await import('../../web/sky/places/rim_table.js'), s = RIM.bellwater, n = (i, k) => parseInt(s.slice(i * 18 + k * 3, i * 18 + k * 3 + 3), 36) / 100, high = []; for (let i = 0; i < 120; i++) if (n(i, 1)) high.push(n(i, 3) - 10);
  assert.ok(high.length > 100); assert.ok(Math.max(...high) < 1.3, 'highest ' + Math.max(...high)); // it was 4.4 m
});
