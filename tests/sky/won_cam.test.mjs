// After you have beaten a giant you and it stay in the picture until it has gone (combat/won_cam.js). No picture here: node tests/play/giant_won.mjs measures the real one.
//   node --test tests/sky/won_cam.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createWonCam, WON } from '../../web/sky/combat/won_cam.js'; import { giantLens, TALL } from '../../web/sky/combat/view_giant_cam.js';
function scene(aspect) {
  const camera = { aspect, fov: 50, updateMatrixWorld() {}, matrixWorldInverse: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -2, -12, 1] } }, calls = [], cam = { yaw: 0, pitch: .3, zoom: 1, now: { dist: 14, pitch: .33 }, glide: s => calls.push(s) };
  const me = { x: 0, y: 0, z: 0 }, C = { near: () => [], solids: [] }, view = {}, lens = giantLens(camera, cam), R = { position: { x: 0, y: 0, z: 5 }, rotation: { y: 1 }, visible: true, parent: {} }, B = { body: {}, root: R, veil: 1, at: null, place(...a) { this.at = a; } };
  const won = createWonCam({ cam, C, me, lens, view, balls: () => [{ x: 0, y: 2, z: 5, r: 2 }, { x: 0, y: 4, z: 6, r: 1 }] }), run = (s, L = {}) => { for (let t = 0; t < s; t += 1 / 60) won.step(1 / 60, { lookX: 0, lookY: 0, ...L }); }; return { cam, me, view, lens, B, won, run, calls };
}
for (const [name, aspect] of [['402x874', 402 / 874], ['844x390', 844 / 390]]) test('it stays far enough back for both, and where it fell · ' + name, () => {
  const s = scene(aspect); assert.ok(s.won.begin(s.B, .33, .5)); assert.deepEqual(s.B.at, [0, 0, 5, 1]); s.run(1.5); assert.equal(s.won.view, s.view); assert.ok(s.view.dist >= 9, s.view.dist + ' m'); assert.ok(s.lens.won); assert.equal(s.calls.length, 0);
  s.B.veil = 0; s.run(WON.rest + .1); assert.equal(s.won.on, false); assert.equal(s.won.view, null); assert.equal(s.lens.won, false); assert.equal(s.cam.pitch, .5); assert.equal(s.calls.length, 1); assert.ok(Math.abs(s.cam.yaw) < .01);
});
test('the view is yours at once: turn it, walk away, or be carried off', () => {
  let s = scene(.46); s.won.begin(s.B, .33, null); s.run(.3); const yaw = s.cam.yaw; s.run(.02, { lookX: 4 }); assert.equal(s.won.on, false); assert.equal(s.cam.yaw, yaw);
  s = scene(.46); s.won.begin(s.B, .33, null); s.me.x = WON.walk + .5; s.run(.05); assert.equal(s.won.on, false); assert.equal(s.calls.length, 1);
  s = scene(.46); s.won.begin(s.B, .33, null); s.me.x = WON.jump + 1; s.run(.05); assert.equal(s.won.on, false); assert.equal(s.calls.length, 0);
  s = scene(.46); s.won.begin(s.B, .33, null); s.run(WON.most + .5); assert.equal(s.won.on, false, 'never for ever');
});
test('nobody to look at: the ordinary lens', () => { const s = scene(.46); assert.equal(s.won.begin(null, 0, 0), false); s.B.root.visible = false; assert.equal(s.won.begin(s.B, 0, 0), false); assert.equal(s.won.view, null); });
test('you stand further from the edge than in the fight, and the film of his bow has you in it', () => {
  assert.ok(TALL.won < TALL.slide); const from = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), back = +from('echo/giants.js').match(/film\(q, 3\.6, 0\.3, ([\d.]+)\)/)[1];
  assert.ok(.75 / (back * Math.tan(31 * Math.PI / 180) * 402 / 874) < .7, 'upright you are beside the middle, not past the edge'); assert.match(from('echo/peak.js'), /GI\.settle\(id\); await nap\(0\.12\)/); assert.match(from('main.js'), /cam\.view = parts\.combat\?\.view \|\|/);
});
test('beaten on top of you he makes room while he falls, and a win that was not counted does not put him back over you', () => {
  const from = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'); assert.match(from('combat/view_giant.js'), /else if \(s\.end < FALL\)/); assert.match(from('echo/peak.js'), /if \(!r\) \{ if \(inItsPlace\(g, me\)\) await X\.hop/);
});
test('the speed of your last step is gone when you have won: the lens does not go on leading it', () => {
  assert.match(readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), /if \(tallLens\.won = F\.result === 'win'\) me\.vx = me\.vz = 0;/);
});
