// BALL GAMES: the swing (echo/ball/swing.js): which way, how hard, how soon, and how good the moment was.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FEEL, TAP, TIME, createFinger, judge, keyStroke, powerOf, windowOf } from '../../web/sky/echo/ball/swing.js';

// a finger that speeds up and slows down again over `len` px in `ms`, seen every `step` ms
function swipe(ax, ay, len, ms, step = 8, rest = 0) { const F = createFinger(), l = Math.hypot(ax, ay); F.down(200, 200, 0); for (let t = step; t <= rest; t += step) assert.equal(F.move(200, 200, t), null); for (let t = step; t <= ms; t += step) { const k = t / ms, s = len * k * k * (3 - 2 * k), r = F.move(200 + ax / l * s, 200 + ay / l * s, rest + t); if (r) return { ...r, after: t }; } const r = F.up(200 + ax / l * len, 200 + ay / l * len, rest + ms); return r && { ...r, after: ms }; }

test('a swipe says where: left, right, up, down and in between', () => {
  const R = swipe(1, 0, 130, 130), L = swipe(-1, 0, 130, 130), U = swipe(0, -1, 130, 130), D = swipe(0, 1, 130, 130), M = swipe(1, -1, 130, 130);
  assert.ok(R.dir === 1 && R.lift === 0); assert.ok(L.dir === -1 && L.lift === 0); assert.ok(U.lift === 1 && U.dir === 0); assert.ok(D.lift === -1 && D.dir === 0); assert.ok(M.dir > 0.6 && M.dir < 0.95 && Math.abs(M.dir - M.lift) < 1e-9);
  assert.ok(swipe(1, 0.1, 130, 130).lift === 0, 'a thumb is never quite straight');
});
test('it is there while the finger still moves: from the first movement to the stroke within 60 ms, at 60 pictures a second too', () => {
  for (const [len, ms] of [[90, 90], [130, 130], [180, 120], [260, 150]]) for (const step of [8, 16]) { const s = swipe(1, -0.3, len, ms, step); assert.ok(s && s.after < ms, 'before you let go'); let first = 0; for (let t = step; t <= ms; t += step) { const k = t / ms; if (len * k * k * (3 - 2 * k) > FEEL.slop) { first = t; break; } } assert.ok(s.after - first <= 60, `${len}px in ${ms}: ${s.after - first} ms`); }
});
test('faster is harder, and a finger that lay still first strikes just as well', () => {
  const soft = swipe(1, 0, 70, 210), mid = swipe(1, 0, 130, 150), hard = swipe(1, 0, 260, 120); assert.ok(soft.power < mid.power && mid.power < hard.power, [soft.power, mid.power, hard.power].join()); assert.ok(soft.power < 0.35 && hard.power > 0.85); assert.equal(powerOf(9e9), 1);
  const late = swipe(-1, 0, 130, 130, 8, 900); assert.ok(late && late.dir === -1 && !late.tap);
});
test('a tap is a safe stroke straight on, from the moment the finger came down; resting is nothing', () => {
  const F = createFinger(); F.down(10, 10, 1000); assert.equal(F.move(13, 11, 1040), null); assert.deepEqual(F.up(13, 11, 1090), { ...TAP, at: 1000, tap: true }); F.down(10, 10, 0); assert.equal(F.up(10, 10, 900), null); assert.equal(F.move(300, 10, 910), null, 'nothing after it');
  F.down(0, 0, 0); let n = 0; for (let t = 8; t < 300; t += 8) if (F.move(t * 1.4, 0, t)) n++; assert.equal(n, 1, 'one stroke for one swipe');
});
test('the moment: perfect, good, early, late, missed; early goes across, late along the line', () => {
  assert.equal(judge(0).k, 'perfect'); assert.equal(judge(-TIME.perfect).k, 'perfect'); assert.equal(judge(120).k, 'good'); assert.equal(judge(-200).k, 'early'); assert.equal(judge(200).k, 'late'); assert.equal(judge(300).k, 'miss'); assert.ok(judge(-200).pull < -0.3 && judge(200).pull > 0.3 && judge(270).clean < judge(180).clean);
  assert.ok(windowOf({ balls: 2 }) > 1.3 && windowOf({ balls: 20 }) === 1 && windowOf({ balls: 20, behind: 9 }) <= 1.3); assert.equal(judge(300, windowOf({ balls: 1 })).k, 'late');
});
test('keys: space with the arrows', () => { assert.equal(keyStroke(new Set(), 5).tap, true); const s = keyStroke(new Set(['ArrowLeft', 'ArrowUp', 'ShiftLeft']), 5); assert.ok(s.dir < 0 && s.lift > 0 && s.power === 1 && !s.tap); });
