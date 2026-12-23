import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createHerds } from '../../web/sky/herd.js';
import { combatFraming } from '../../web/sky/combat/framing.js';

test('a foreground pillar can hide just the enemy, moving hazards stay solid and leaving combat closes the opening', () => {
  const H = createHerds(new T.Group(), { dress: m => m, holed: m => m.clone() });
  const mat = new T.MeshBasicMaterial(), parts = [{ material: mat, geometry: new T.BoxGeometry(.8, 8, .8) }];
  const P = H.add(parts, 1), danger = H.add(parts, 1, { solid: true });
  const place = new T.Matrix4().makeTranslation(3, 3, 4);
  P.set(0, place); danger.set(0, place); H.finish();
  const o = { e: { x: 0, y: 5, z: 10 }, me: { x: 0, y: 0, z: 0 }, open: true,
    T: { tiny: 0, far: 0, near: 0, sees: 100 }, seen: () => true };
  const b = H.flock.get(mat);
  H.cull(o); assert.equal(b.veil.lit.n, 0);
  o.other = { x: 5, y: 0, z: 0 };
  H.cull(o); assert.equal(b.veil.lit.n, 1); assert.equal(b.near.lit.n, 1);
  o.other = null; H.cull(o); assert.equal(b.veil.lit.n, 0);
  H.dispose(); parts[0].geometry.dispose();
});

test('the first combat picture clears both weapon reach and a close boss across portrait, landscape and high DPI', () => {
  for (const [width, height] of [[844,390],[390,844],[1688,780]]) {
    const size = new T.Vector2(width, height), camera = new T.PerspectiveCamera(width > height ? 50 : 64, width / height, .2, 300);
    camera.position.set(0, 7, 11); camera.lookAt(0, .9, 0); camera.updateMatrixWorld();
    const before = camera.matrixWorld.clone(), view = combatFraming(), at = new T.Vector3(0, .9, 0);
    const depth = camera.position.distanceTo(at), px = height * camera.projectionMatrix.elements[5] / (2 * depth);
    const hole = new T.Vector4(width / 2, height / 2, .01, depth - .7);
    view.focus = new T.Vector3(2, 0, -1.5); view.boss = true;
    const target = view.clearance(camera, hole, size);
    assert.deepEqual(target, view.focus);
    for (const v of [at, at.clone().setX(-1.85), target.clone().setY(2.4), target.clone().setX(3.2)]) {
      v.project(camera);
      assert.ok(Math.hypot((v.x+1)*width/2-hole.x, ((v.y+1)*height/2-hole.y)*.8) < .84 * hole.z);
    }
    assert.ok(hole.z <= 4.01 * px && hole.w <= depth + 2.6);
    assert.ok(camera.matrixWorld.equals(before));
    view.focus.set(0, 0, 40);
    assert.equal(view.clearance(camera, hole, size), null);
  }
});
