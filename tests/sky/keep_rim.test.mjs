// The demon castle: on the gallery, close to the keep, the lens never stands behind the rim of its roof. It once did: you saw neither yourself nor Vhorrak.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/castle.js';
import { clear } from '../../web/sky/camera.js';
import { floorAt } from '../../web/sky/sim.js';

const C = makeCourse({ level: 2 }); C.late?.(); const { KEEP } = C.demon;
test('the rim of the roof stands between you and a lens behind it', () => {
  for (const x of [-4, 0, 4]) for (const [y, z] of [[30.7, 13], [31.9, 12], [30.9, 13.4]]) assert.ok(clear(C, KEEP.x + x, 23, KEEP.z + 23, KEEP.x + x * 1.2, y, KEEP.z + z) < 1, `${x} ${y} ${z}`);
});
test('it is only there for the lens: nobody stands on it, and on the throne above it the view stays free', () => {
  assert.ok(floorAt(C.near(KEEP.x + 14.5, KEEP.z + 6), KEEP.x + 14.5, KEEP.z + 6, 32) !== KEEP.roof + .2);
  for (let a = 0; a < 6.3; a += .5) assert.equal(clear(C, KEEP.x, KEEP.roof + 1.3, KEEP.z, KEEP.x + 7 * Math.sin(a), KEEP.roof + 5, KEEP.z + 7 * Math.cos(a)), 1);
});
