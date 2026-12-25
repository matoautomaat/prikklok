// What a phone asks of a fight: a second finger that presses a button, a giant that stays in the picture on an upright glass with a rock
// behind you, and words that do not stand in front of the animal all the time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera } from '../../web/sky/camera.js';
import { combatFraming } from '../../web/sky/combat/framing.js';
import { giantLens, STEEP } from '../../web/sky/combat/view_giant_cam.js';
import { FAR, TWICE, secondFinger } from '../../web/sky/combat/second_finger.js';

// ---- the second finger
function glass() {
  const on = {}, box = { addEventListener: (k, f) => { on[k] = f; }, removeEventListener: k => { delete on[k]; } }; let time = 0, clicks = 0, stopped = 0;
  const button = { disabled: false, isConnected: true, closest: () => button, click() { clicks++; on.click?.({ isTrusted: false, target: button, preventDefault() {}, stopImmediatePropagation() {} }); } };
  const weapon = { closest: () => null }, end = secondFinger(box, () => time);
  const ev = (o = {}) => ({ pointerType: 'touch', isPrimary: false, pointerId: 2, clientX: 10, clientY: 10, target: button, ...o });
  return { on, button, weapon, end, ev, tap(o, p) { on.pointerdown(ev(o)); on.pointerup(ev({ ...o, ...p })); }, native() { on.click({ isTrusted: true, target: button, preventDefault() {}, stopImmediatePropagation() { stopped++; } }); }, wait(ms) { time += ms; }, get clicks() { return clicks; }, get stopped() { return stopped; } };
}
test('while one thumb walks, the other one presses a button', () => {
  const g = glass(); g.tap(); assert.equal(g.clicks, 1);
  g.native(); assert.equal(g.stopped, 1, 'a browser that made a click of its own as well: it counts once');
  g.wait(TWICE + 1); g.native(); assert.equal(g.stopped, 1, 'a later tap is a new one');
});
test('the first finger and a mouse are left to the browser, the buttons of the fight to the fight', () => {
  const g = glass(); g.tap({ isPrimary: true }); g.tap({ pointerType: 'mouse' }); g.tap({ target: g.weapon }); assert.equal(g.clicks, 0);
});
test('who slides off the button, or whose touch the phone takes away, pressed nothing', () => {
  const g = glass(); g.tap({}, { clientX: 10 + FAR + 1 }); assert.equal(g.clicks, 0);
  g.on.pointerdown(g.ev()); g.on.pointermove(g.ev({ clientX: 60 })); g.on.pointerup(g.ev()); assert.equal(g.clicks, 0, 'and back again is not a tap either');
  g.on.pointerdown(g.ev()); g.on.pointercancel(g.ev()); g.on.pointerup(g.ev()); assert.equal(g.clicks, 0);
  g.button.disabled = true; g.tap(); assert.equal(g.clicks, 0); g.button.disabled = false; g.end(); assert.deepEqual(Object.keys(g.on), []);
});

// ---- the giant and the rock behind you
const DT = 1 / 60;
function lair(aspect, rock) {
  const land = { kind: 'land', x0: -60, x1: 60, z0: -60, z1: 60, h: 40, sd: () => -5, top: (x, z) => z < -rock ? 7 : 0 };
  const C = { open: true, near: () => [land], ground: (x, z) => land.top(x, z) }, camera = new PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), view = combatFraming(), lens = giantLens(camera, cam);
  const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: {}, yaw: 0 }; cam.yaw = 0; cam.pitch = .3; cam.follow(me, DT, { C, snap: true, still: true }); cam.yaw = 0;
  let pitch = 0, seen = 0, n = 0; const v = new Vector3();
  for (let i = 0; i < 420; i++) {
    lens.aim(view, DT, 4, 4.2, false); cam.view = view; cam.follow(me, DT, { C, still: true, lookX: 0, lookY: 0 }); camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
    if (i < 150) continue; n++; pitch = Math.max(pitch, cam.now.pitch);
    const chest = v.set(0, 2.4, 4).project(camera); if (chest.z < 1 && Math.abs(chest.x) < 1 && Math.abs(chest.y) < 1) seen++;
  }
  return { pitch, seen: seen / n };
}
test('a rock behind you: the lens does not climb over your head, and with a few metres of room the giant is in the picture', () => {
  for (const aspect of [390 / 844, 320 / 568, 844 / 390, 1717 / 900]) for (const rock of [1.5, 2.5, 3.5, 5, 8, 40]) {
    const q = lair(aspect, rock), name = `${aspect.toFixed(2)}, rock at ${rock} m`; assert.ok(q.pitch < STEEP + .02, `${name}: stands ${q.pitch.toFixed(2)} above you`); // it was .89
    if (rock >= (aspect < 1 ? 3.5 : 5)) assert.equal(q.seen, 1, `${name}: its chest seen ${q.seen.toFixed(2)} of the time`);
    if (rock === 40) assert.ok(q.pitch < .4, name + ': with room it stands low, as before');
  }
});

// ---- words on a small glass
test('aiming too far says what happens, in both languages', () => {
  const css = readFileSync(new URL('../../web/sky/combat/interface.css', import.meta.url), 'utf8'), js = readFileSync(new URL('../../web/sky/combat/interface.js', import.meta.url), 'utf8');
  assert.match(js, /Laat los: geen spreuk','松手即取消'/); assert.match(css, /\.rt-cancel \.rt-drag span:first-child \{ display:none \}/); assert.match(css, /\.rt-cancel \.rt-drag span \+ span \{ display:inline \}/);
});
