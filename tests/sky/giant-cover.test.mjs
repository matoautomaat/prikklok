// A giant's head that hangs over you used to hide you: the lens stood right behind you and saw only the head (the owner, 26-12).
// node --test tests/sky/giant-cover.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera } from '../../web/sky/camera.js';
import { combatFraming } from '../../web/sky/combat/framing.js';
import { ASIDE, FULL, LENS, TALL, cutDepth, giantLens, hidden } from '../../web/sky/combat/view_giant_cam.js';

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
test('a giant that fills the picture before you loses what is nearest, never all of it; one behind you, or a small part of it, stays', () => {
  const camera = new PerspectiveCamera(50, 844 / 390, .2, 900); camera.position.set(0, 4, -10); camera.lookAt(0, 1, 0); camera.updateMatrixWorld(true);
  const ball = (x, y, z, r) => ({ x, y, z, r }), wall = z => [-3, -1.5, 0, 1.5, 3].flatMap(x => [1.5, 3, 4.5].map(y => ball(x, y, z, 1.2))), far = b => -b.clone().applyMatrix4(camera.matrixWorldInverse).z, front = l => l.map(b => far(new Vector3(b.x, b.y, b.z)) - b.r);
  assert.equal(cutDepth([], camera, me, false), 0); assert.equal(cutDepth(wall(4), camera, me, false), 0, 'behind you'); assert.equal(cutDepth([ball(-2, 1, -5, .6)], camera, me, false), 0, 'a claw');
  // VANISH: this was `all of it`, and then whom you fought was gone, up to 2.8 s (tests/sky/tools/vanish.cjs). What stays has to have its front behind the cut: from inside a skin is not drawn
  const flat = wall(-6), near = cutDepth(flat, camera, me, false); assert.ok(near > 0 && front(flat).some(z => z > near - .001), 'all at one depth: it stays: ' + near);
  const two = [...wall(-7), ...wall(-4)], cut = cutDepth(two, camera, me, false); assert.ok(front(two).some(z => z < cut), 'what is nearest goes'); assert.ok(front(two).filter(z => z > cut - .001).length >= 4, 'and the rest of it stays: ' + cut);
  const mixed = cutDepth([...wall(-7), ...wall(5)], camera, me, false); assert.ok(mixed > 0 && mixed < 11, 'what is behind you stays');
  assert.ok(FULL.most < FULL.back && FULL.back < FULL.from, 'it does not flicker on the edge'); assert.ok(FULL.most >= .15, 'enough of it to see whom you fight');
});
test('the lords of the castle open round you too, and so does the stone of the castle', () => { // VANISH
  const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
  assert.match(read('combat/view.js'), /if \(e\.boss && B\.body\) giants\.open\(B, F\.player\)/); assert.match(read('combat/view_giant.js'), /open: hole,/);
  assert.match(read('echo/keep/look.js'), /w\.dissolve\?\.\(stone\)/); assert.match(read('world.js'), /CULL\.hid = clear_\(C, now\.x/);
});
// ---- upright there is no width: a giant that runs past you left the picture for long (the lead, 26-12)
function passing(aspect, look = true) { // it runs past you, 14 m in just over a second, and stands there
  const camera = new PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), lens = giantLens(camera, cam), view = combatFraming(), at = { x: 2, z: 7 }, v = new Vector3(); let spin = 0, out = 0, fast = 0, n = 0; cam.yaw = 0;
  for (let i = 0; i < 360; i++) {
    if (i > 120 && at.z > -7) at.z -= 12 * DT; const d = Math.hypot(at.x, at.z), line = look ? lens.ahead(at, me, DT) : Math.atan2(at.x, at.z); lens.round(view, DT, C, me, line, d, false, [], d);
    const e = Math.atan2(Math.sin(line + lens.side - cam.yaw), Math.cos(line + lens.side - cam.yaw)); spin += (Math.max(-2.2, Math.min(2.2, e * 4)) - spin) * (1 - Math.exp(-6 * DT)); cam.yaw += spin * DT; fast = Math.max(fast, Math.abs(spin));
    lens.aim(view, DT, d, 7, false, me); cam.view = view; cam.follow(me, DT, { C, still: true }); camera.updateMatrixWorld(true); if (i > 120) { v.set(at.x, 2.5, at.z).project(camera); n++; if (!(v.z < 1 && Math.abs(v.x) < 1.15)) out++; } v.set(me.x, .9, me.z).project(camera); assert.ok(Math.abs(v.x) < .95, `picture ${i}: you are at ${v.x.toFixed(2)}`);
  }
  return { out: out / n, fast, fov: camera.fov };
}
test('upright, a giant that runs past you is back in the picture within half a second, and the lens turns no faster for it', () => {
  const a = passing(390 / 844), b = passing(390 / 844, false); assert.ok(a.out < .13, 'out of the picture: ' + a.out.toFixed(3)); assert.ok(a.out < b.out, 'it looks ahead: ' + b.out.toFixed(3) + ' without'); assert.ok(a.fast <= 2.2);
});
test('the picture gets wider only upright, never more than a little, and only for a giant beside you', () => {
  const at = aspect => { const camera = new PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), lens = giantLens(camera, cam), view = combatFraming(); cam.yaw = 0; const go = (line, d) => { lens.round(view, DT, C, me, line, d, true, [], d); lens.aim(view, DT, d, 7, true, me); return view.fov; }; return [go(0, 5), go(1.3, 8)]; };
  assert.equal(at(844 / 390)[1], 0); const [on, aside] = at(390 / 844); assert.ok(on < 50, 'right before you: ' + on); assert.ok(aside > 70 && aside <= TALL.fov, 'beside you: ' + aside);
});
test('right under it there is no direction: the lens keeps the last one', () => {
  const camera = new PerspectiveCamera(50, 390 / 844, .2, 900), cam = createCamera(camera), lens = giantLens(camera, cam), view = combatFraming(); lens.round(view, DT, C, me, .4, 5, false, [], 5); lens.round(view, DT, C, me, -2.8, .5, false, [], .5); assert.equal(lens.line, .4); lens.round(view, DT, C, me, -2.8, 3, false, [], 3); assert.equal(lens.line, -2.8);
});
test('in a cave there is rock beyond the hall, so the lens never looks into black', () => {
  const rock = readFileSync(new URL('../../web/sky/echo/peak_rock.js', import.meta.url), 'utf8'), far = +/const BEYOND = (\d+)/.exec(rock)[1]; assert.ok(far > LENS.wide.far + 2 && far > ASIDE.wide + TALL.step + 1, 'it reaches ' + far + ' m behind you'); assert.match(rock, /beyond\.visible = !!R/); assert.match(rock, /const R = bare &&/);
});
