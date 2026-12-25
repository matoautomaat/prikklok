// What stood before the fight in the second round of play: crowns of trees, villagers, and your own thumbs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera } from '../../web/sky/camera.js';
import { between } from '../../web/sky/aside.js';
import { combatFraming } from '../../web/sky/combat/framing.js';
import { createFightLens, thumbs } from '../../web/sky/combat/fight_lens.js';

const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), DT = 1 / 60;
// Two animals round you, the lens left alone for four seconds: how much of whom you fight ends under a thumb?
function under(aspect, touch, yaw, around) {
  const C = { near: () => [], ground: () => 0 }, camera = new PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), view = combatFraming(), lens = createFightLens({ C, cam, camera, view });
  const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: {}, yaw: 0 }, one = (id, a, d) => ({ id, species: 'mosso', hp: 1, x: Math.sin(a) * d, y: 0, z: Math.cos(a) * d, yaw: 0 }), e = one('a', around, 3.4), b = one('b', around + 2.2, 3);
  const F = { player: me, enemies: [e, b], primary: e, target: e }; cam.yaw = yaw; cam.follow(me, DT, { C, snap: true, still: true }); cam.yaw = yaw; lens.begin(0);
  for (let i = 0; i < 240; i++) { lens.step(DT, { me, F, turned: false, reduced: false, touch }); cam.view = view; cam.follow(me, DT, { C, still: true }); camera.updateMatrixWorld(true); }
  const v = new Vector3(e.x, .5, e.z).project(camera); return { thumb: thumbs(v.x, v.y, aspect < .85), out: Math.abs(v.x) > .95 || Math.abs(v.y) > .95 };
}
test('with your thumbs on the glass whom you fight does not stay under them', () => {
  for (const aspect of [844 / 390, 390 / 844, 320 / 568]) { let bare = 0, held = 0, n = 0;
    for (let y = 0; y < 6; y++) for (let a = 0; a < 8; a++) { const f = under(aspect, true, y, a * .785); assert.ok(!f.out); held += f.thumb; bare += under(aspect, false, y, a * .785).thumb; n++; }
    assert.ok(held / n < .04, `${aspect.toFixed(2)}: ${(held / n).toFixed(3)}`); assert.ok(held <= bare + 1e-9); }
});
test('the thumbs lie at the bottom left and right, never in the middle or above', () => {
  for (const tall of [true, false]) { assert.equal(thumbs(0, 0, tall), 0); assert.equal(thumbs(0, .8, tall), 0); assert.equal(thumbs(-.8, .5, tall), 0); assert.ok(thumbs(-.8, -.6, tall) > .9); assert.ok(thumbs(.75, -.7, tall) > .9); }
});
test('a villager between the lens and the fight steps out of the picture; who stands beside or behind it stays', () => {
  const eye = { x: 0, y: 5, z: -8 }, to = { x: 0, y: 0, z: 0 };
  assert.ok(between({ x: .2, y: 0, z: -4 }, eye, to)); assert.ok(between({ x: 0, y: 0, z: -7.6 }, eye, to));
  assert.ok(!between({ x: 0, y: 0, z: 0 }, eye, to), 'you yourself'); assert.ok(!between({ x: 0, y: 0, z: 2 }, eye, to), 'behind'); assert.ok(!between({ x: 3, y: 0, z: -4 }, eye, to), 'beside');
  assert.ok(!between({ x: 0, y: -6, z: -4 }, eye, to), 'on the ground below'); const edge = { x: .62, y: 0, z: -4 }; assert.ok(!between(edge, eye, to) && between(edge, eye, to, true), 'no flicker at the edge');
});
test('a crown before the fight is gone, also wider than the opening; outside a fight a quarter of it stays', () => {
  const n = read('nature.js'), w = read('world.js'); assert.match(n, /nWide\.y \* \(1\.0 - smoothstep\(0\.62, 1\.0, length\(h\) \/ \(nHole\.z \* nWide\.x\)\)\)/);
  assert.match(n, /nWide: \{ value: new THREE\.Vector2\(1, 0\.75\) \}/); assert.match(n, /set brawl\(v\) \{ N\.nWide\.value\.set\(1 \+ 0\.4 \* v, 0\.75 \+ 0\.25 \* v\); \}/); assert.match(w, /nature\.brawl = 1 - left\.value \* 4;/);
});
