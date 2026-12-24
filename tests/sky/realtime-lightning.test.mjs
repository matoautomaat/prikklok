import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createInk } from '../../web/sky/combat/view_ink.js';

function setup(low = false) {
  const scene = new Scene(), camera = new PerspectiveCamera();
  const ink = createInk(scene, camera);
  const geo = scene.getObjectByName('combat-ribbons').geometry;
  return (time, start, end) => {
    ink.start(low);
    ink.bolt(start, end, time);
    ink.finish(1 / 60);
    return Array.from({ length: geo.drawRange.count }, (_, i) =>
      new Vector3().fromBufferAttribute(geo.getAttribute('position'), i));
  };
}

for (const low of [false, true]) {
  test('lightning joins the core through every bend and pins both ends, low=' + low, () => {
    const draw = setup(low), a = new Vector3(-2, 1, 0), b = new Vector3(2, 1, 0);
    const frame = draw(.13, a, b);
    assert.ok(frame.every(point => point.toArray().every(Number.isFinite)));
    const core = frame.slice(-14 * 6);
    assert.ok(core[0].clone().lerp(core[5], .5).distanceTo(a) < 1e-6);
    assert.ok(core.at(-5).clone().lerp(core.at(-4), .5).distanceTo(b) < 1e-6);
    for (let i = 6; i < core.length; i += 6) {
      assert.deepEqual(core[i - 5], core[i]);
      assert.deepEqual(core[i - 4], core[i + 5]);
    }
    assert.equal(draw(.14, b, b).length, 0);
    const vertical = draw(.15, a, a.clone().add(new Vector3(0, 0, 1)));
    assert.ok(vertical.length && vertical.every(point => point.toArray().every(Number.isFinite)));
  });
}

test('lightning moves continuously through the old and new noise boundaries', () => {
  const draw = setup(), a = new Vector3(), b = new Vector3(1, 2, -3);
  for (const t of [1 / 26, 1 / 17, 2 / 17]) {
    const before = draw(t - 1e-6, a, b), after = draw(t + 1e-6, a, b);
    assert.equal(before.length, after.length);
    assert.ok(before.every((p, i) => p.distanceTo(after[i]) < .001));
    assert.notDeepEqual(before, draw(t + .06, a, b));
  }
});
