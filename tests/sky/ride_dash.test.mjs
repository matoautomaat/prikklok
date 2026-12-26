// WOLKENTUIN: the sprint of an animal you ride (echo/ride_dash.js) and its buttons. node --test tests/sky/ride_dash.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDash, IN, LASTS, MORE, OUT, WAITS } from '../../web/sky/echo/ride_dash.js';
import { RIDES } from '../../web/sky/echo/rules/grow.js';
import { icon } from '../../web/sky/icons.js';
import { makeCourse } from '../../web/sky/places/castle.js';
import { DT, P, createRace, newRunner } from '../../web/sky/sim.js';
const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');

test('a sprint is 1.4 times its own pace: less than it was, and still well above it', () => { assert.equal(MORE, 0.4); });
test('a press gives about three seconds of speed, at once; the next one waits ten seconds from the press', () => {
  const d = createDash(); assert.equal(d.scale, 1); d.show(true); assert.equal(d.go(), true); const run = s => { for (let i = 0; i < Math.round(s / DT); i++) { d.step(DT); d.tick(DT); } };
  run(IN + 0.02); assert.equal(d.scale, 1 + MORE, 'quickly there'); assert.equal(d.go(), false, 'not twice'); run(LASTS - IN - 0.1); assert.equal(d.scale, 1 + MORE); run(OUT + 0.2); assert.equal(d.scale, 1); assert.equal(d.go(), false); run(WAITS - LASTS - OUT); assert.equal(d.go(), true, 'again after ten');
  d.show(false); assert.equal(d.scale, 1, 'down: your own speed'); d.show(true); assert.equal(d.go(), false, 'getting off and on again does not shorten the pause');
});
test('it ends without a jerk: never faster down than the runner follows by itself, for every animal', () => {
  for (const [k, r] of Object.entries(RIDES)) assert.ok(P.RUN * r.speed * MORE / OUT * DT < 0.2, k); // above .2 a step sim.js takes it for a jump of speed and cuts it off at P.MOST
});
test('the slide of the runner is never used on an animal; both buttons have their own picture', () => {
  assert.match(read('texts.js'), /'hint\.sprint': \['Sprint', '冲刺'\]/); assert.match(read('ui.js'), /sprint: 'act'/, 'the hint stands at the button');
  const s = read('main.js'); assert.match(s, /I\.slide = r\.act && !parts\.ride\?\.on/); assert.match(s, /parts\.ride\?\.on && parts\.ride\.sprint\(\)/); assert.match(s, /parts\.ride\?\.on \? 'sprint'/); for (const k of ['sprint', 'stepdown']) assert.ok(icon(k).includes('<path'), k); assert.notEqual(icon('sprint'), icon('slide'));
  const css = read('echo/ride.css'); assert.match(css, /\.is-mount \.pl \.pl-ride \{ display:none \}/, 'one way down, not two'); assert.match(css, /\.rd-off \{[^}]*width:44px; height:44px/);
});
// the real runner of sim.js on a long floor high in the air
const field = () => {
  const C = makeCourse({ level: 1 }); C.late?.(); const Y = 90, more = (x, y, z, hx, h, hz) => C.more({ kind: 'box', x, y: Y + y, z, hx, hz, h }); more(0, 0, 0, 6, 1, 70); const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 1, jump: false, slide: false, use: false, runScale: 1 };
  Object.assign(p, { x: 0, y: Y, z: -60, vx: 0, vy: 0, vz: 0 }); return { p, I, Y, more, step() { W.step({ me: I }); W.ev.length = 0; } };
};
test('with the real runner: 1.4 times as fast, never a jerk of more than the runner makes by itself, and no wall lets you through', () => {
  const F = field(), d = createDash(), base = RIDES.tingel.speed; d.show(true); const go = n => { let worst = 0; for (let i = 0; i < n; i++) { const v = F.p.vz; d.step(DT); F.I.runScale = base * d.scale; F.step(); worst = Math.max(worst, v - F.p.vz); } return worst; };
  go(60); assert.ok(Math.abs(F.p.vz - P.RUN * base) < 0.1, 'its own speed ' + F.p.vz); d.go(); go(60); assert.ok(Math.abs(F.p.vz - P.RUN * base * (1 + MORE)) < 0.1, 'the sprint ' + F.p.vz); const worst = go(180); assert.ok(worst < 0.25, 'it glides back: ' + worst); assert.ok(Math.abs(F.p.vz - P.RUN * base) < 0.1);
  for (const thick of [0.15, 0.5]) { const G = field(), e = createDash(); G.more(0, 6, -30, 6, 8, thick); e.show(true); e.go(); for (let i = 0; i < 240; i++) { e.step(DT); G.I.runScale = base * e.scale; G.step(); } assert.ok(G.p.z < -30, `a wall of ${thick * 2} m holds: ${G.p.z}`); }
});
test('a jump in a sprint is a long leap, not a higher one', () => {
  const leap = scale => { const F = field(); F.I.runScale = scale; for (let i = 0; i < 90; i++) F.step(); const z = F.p.z; let top = 0; F.I.jump = true; for (let i = 0; i < 90; i++) { F.step(); top = Math.max(top, F.p.y - F.Y); if (i > 20 && F.p.ground) break; } return { far: F.p.z - z, top }; };
  const foot = leap(1), ride = leap(RIDES.tingel.speed), dash = leap(RIDES.tingel.speed * (1 + MORE)); if (process.argv.includes('--show')) console.log({ foot, ride, dash }); assert.ok(Math.abs(foot.top - dash.top) < 0.05); assert.ok(dash.far > ride.far * 1.25 && ride.far > foot.far * 1.15);
});
test('a friend who sprints has the wind too, without buttons', () => {
  const seen = []; const d = createDash({ fx: { burst: k => seen.push(k) } }), at = { x: 0, y: 0, z: 0, vx: 0, vz: 15 }; for (let i = 0; i < 30; i++) d.wind(at, DT, 0); assert.equal(seen.length, 0); for (let i = 0; i < 30; i++) d.wind(at, DT, 1); assert.ok(seen.filter(k => k === 'lines').length > 20 && seen.includes('puff')); assert.match(read('echo/mates_walk.js'), /fx: w\.fx/);
});
