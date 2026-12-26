// A giant's head that hangs over you used to hide you: the lens stood right behind you and saw only the head (the owner, 26-12).
// node --test tests/sky/giant-cover.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera } from '../../web/sky/camera.js';
import { combatFraming } from '../../web/sky/combat/framing.js';
import { FULL, cutDepth, giantLens, hidden } from '../../web/sky/combat/view_giant_cam.js';

const DT = 1 / 60, me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: {}, yaw: 0 }, C = { open: true, near: () => [] };
const head = [[0, 2.4, -1.6, 1.2], [0, 3, 0, 1.2], [0, 3.6, 2, 1.4], [0, 3, 5, 2.2]].map(([x, y, z, r]) => ({ x, y, z, r })); // a neck that reaches over you, towards the lens
function rig(aspect) { const camera = new PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), lens = giantLens(camera, cam), view = combatFraming(); cam.yaw = 0; return { lens, step(body) { lens.round(view, DT, C, me, 0, 5, false, body); lens.aim(view, DT, 5, 7, false, me); cam.yaw = lens.side; cam.view = view; cam.follow(me, DT, { C, still: true }); camera.updateMatrixWorld(true); return hidden(body, camera.position.x, camera.position.y, camera.position.z, me); } }; }

test('what stands behind you or beside the line does not hide you, what stands in it does', () => {
  const eye = [0, 4, -10];
  assert.equal(hidden([{ x: 0, y: 2, z: 4, r: 2 }], ...eye, me), 0); assert.equal(hidden([{ x: 5, y: 2, z: -4, r: 1 }], ...eye, me), 0);
  assert.equal(hidden([{ x: 0, y: 2.2, z: -4, r: 1.6 }], ...eye, me), 1); assert.equal(hidden([], ...eye, me), 0);
});
for (const [name, aspect] of [['lying', 844 / 390], ['upright', 390 / 844]]) {
  test(`phone ${name}: with a head over you the lens goes aside within two seconds and stays there`, () => {
    const r = rig(aspect); let last = 1, turns = 0, was = 0; for (let i = 0; i < 600; i++) { const h = r.step(head); if (i === 120) assert.ok(h < .3, 'still hidden: ' + h); const v = Math.sign(Math.round((r.lens.side - was) * 1000)); if (v && last && v !== last) turns++; if (v) last = v; was = r.lens.side; last = v || last; if (i > 120) assert.ok(h < .3, `picture ${i}: ${h}`); }
    assert.ok(Math.abs(r.lens.side) > .3); assert.ok(turns < 3, turns + ' times to and fro');
  });
  test(`phone ${name}: a claw that passes by for a moment does not turn the lens`, () => {
    const r = rig(aspect), none = []; for (let i = 0; i < 120; i++) r.step(none); for (let i = 0; i < 6; i++) r.step(head); for (let i = 0; i < 60; i++) r.step(none); assert.ok(Math.abs(r.lens.side) < .1, 'it stands ' + r.lens.side.toFixed(2) + ' aside');
  });
}
test('what still stands before you opens round you, only in your own picture and only until the fight ends', () => {
  const skin = readFileSync(new URL('../../web/sky/echo/beasts/_skin.js', import.meta.url), 'utf8'), view = readFileSync(new URL('../../web/sky/combat/view_giant.js', import.meta.url), 'utf8');
  assert.match(skin, /ebHole\.w > 0\.0 && ebP\.z < ebHole\.w/); assert.match(view, /const h = cam && B\.body\.mat\.eb/); assert.match(view, /for \(const h of open_\) h\.w = 0/);
});
test('upright, running along a wall that keeps the lens at two metres: you stay well inside the picture', () => {
  const camera = new PerspectiveCamera(50, 390 / 844, .2, 900), cam = createCamera(camera), lens = giantLens(camera, cam), view = combatFraming(), v = new Vector3();
  const p = { ...me, x: 0, z: 0, vx: 5 }; let worst = 0; cam.yaw = 0;
  for (let i = 0; i < 300; i++) { p.x += 5 * DT; lens.round(view, DT, C, p, .5, 8, false, []); lens.aim(view, DT, 8, 7, false, p); view.dist = 2; cam.yaw = 0; cam.view = view; cam.follow(p, DT, { C, still: true }); camera.updateMatrixWorld(true); v.set(p.x, .95, p.z).project(camera); if (i > 120) worst = Math.max(worst, Math.abs(v.x)); }
  assert.ok(worst < .85, 'at ' + worst.toFixed(2) + ' of half the picture');
});
test('a giant that fills the picture before you is not there from the lens on; one behind you, or a small part of it, stays', () => {
  const camera = new PerspectiveCamera(50, 844 / 390, .2, 900); camera.position.set(0, 4, -10); camera.lookAt(0, 1, 0); camera.updateMatrixWorld(true);
  const ball = (x, y, z, r) => ({ x, y, z, r }), wall = z => [-3, -1.5, 0, 1.5, 3].flatMap(x => [1.5, 3, 4.5].map(y => ball(x, y, z, 1.2)));
  assert.equal(cutDepth([], camera, me, false), 0); assert.equal(cutDepth(wall(4), camera, me, false), 0, 'behind you'); assert.equal(cutDepth([ball(-2, 1, -5, .6)], camera, me, false), 0, 'a claw');
  const near = cutDepth(wall(-6), camera, me, false); assert.ok(near > 4 && near < 11, 'all of it, never as deep as you stand: ' + near);
  const mixed = cutDepth([...wall(-7), ...wall(5)], camera, me, false); assert.ok(mixed > 3 && mixed < 11, 'what is behind you stays');
  assert.ok(FULL.most < FULL.back && FULL.back < FULL.from, 'it does not flicker on the edge');
});
