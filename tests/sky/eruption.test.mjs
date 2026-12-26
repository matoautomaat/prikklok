// WOLKENTUIN: the fountain of the volcano (web/sky/echo/demon/eruption.js): few drops, they come out of the crater and none of them comes near a court.
import test from 'node:test';
import assert from 'node:assert/strict';
import { drops, createEruption, CRATER, PULL } from '../../web/sky/echo/demon/eruption.js';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';

test('few on a small phone, every drop clears the wall or falls back in, none flies further than the mountain', () => {
  assert.ok(drops(true).length <= 36 && drops().length <= 70);
  for (const [, out, up, , life] of drops()) { const top = up * up / 2 / PULL, end = CRATER.r * .5 + out * life; assert.ok(top > 2 && top < 10, 'height ' + top); assert.ok(end < 12, 'reach ' + end); } // the mountain is 20 wide on every side, the first court begins at 22
});
test('one draw call, it moves with the clock and cleans up after itself', () => {
  const s = new THREE.Scene(), e = createEruption({ T: THREE, k: 5, low: true }); s.add(e.points); e.update(3601.5, 390); assert.equal(e.points.material.uniforms.t.value, 1.5); assert.ok(e.points.material.uniforms.px.value > 400); assert.equal(e.points.geometry.getAttribute('position').count, drops(true).length + 1); e.dispose(); assert.equal(s.children.length, 0);
});
