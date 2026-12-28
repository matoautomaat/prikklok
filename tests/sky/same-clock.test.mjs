// WOLKENTUIN: one clock for what goes by itself while people play together (echo/same_clock.js). A pretend clock; how well a real phone knows the time is not tried here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSame, DAY, BACK, MOST } from '../../web/sky/echo/same_clock.js';

const phone = ({ wrong = 0, up = 80, down = 80, start = 0, server = 1.75e12 } = {}) => { let real = 0; const T = { now: () => real + 5000 }, S = createSame({ store: () => server + real + wrong, T }), W = { t: start, puddles: [] }, sent = T.now(); real += up; const said = server + real; real += down; S.measure(said, sent, T.now()); S.on = true; const o = { S, W, T, get real() { return real; }, run(s, more = {}, fps = 60) { let k = 0; for (let i = 0; i < s * fps; i++) { real += 1000 / fps; const was = W.t; S.steer(W, more, 1 / fps); W.t += 1 / fps; o.jump = Math.max(o.jump || 0, Math.abs(W.t - was - 1 / fps)); k++; } return k; }, away(s) { real += s * 1000; } }; return o; };
const apart = (a, b) => { const d = (a.W.t - b.W.t) % DAY; return Math.abs(d - DAY * Math.round(d / DAY)); };

test('two phones whose clocks differ come together without a jump', () => {
  const a = phone({ wrong: 1400, start: 20 }), b = phone({ wrong: -1300, up: 200, down: 60, start: 11 }); a.S.steer(a.W); b.S.steer(b.W); // the first step only looks
  Object.assign(a.W, { t: a.S.want() + 6 }); Object.assign(b.W, { t: b.S.want() - 9 }); a.jump = b.jump = 0; const real = [a.real, b.real]; a.run(60 - (real[0] - 0) / 1000); b.run(60 - real[1] / 1000);
  assert.ok(apart(a, b) < 0.12, `${apart(a, b)} s apart`); assert.ok(Math.max(a.jump, b.jump) <= MOST / 60 + 1e-9, 'a quarter faster or slower at most');
});
test('a slow answer is at most half its time off, and a better one takes its place', () => {
  const a = phone({ up: 900, down: 100 }); assert.ok(Math.abs(a.S.now() - (1.75e12 + a.real)) <= a.S.about); assert.equal(a.S.about, 500); const t = a.T.now(); a.away(0.08); assert.ok(a.S.measure(1.75e12 + a.real - 40, t, a.T.now(), false)); assert.ok(Math.abs(a.S.now() - (1.75e12 + a.real)) <= 41); assert.ok(!a.S.measure(1.75e12, 0, 4000, false));
  for (const v of [NaN, undefined, 'x', 0, 1]) assert.equal(a.S.measure(v, t, a.T.now()), false); assert.equal(createSame({ store: () => 77 }).now(), 77, 'without an answer: the clock of before');
});
test('a fight and a race are never touched, and alone nothing is either', () => { const a = phone(); a.run(1); a.W.t += 5; const t = a.W.t, n = a.run(10, { hold: true }); assert.ok(Math.abs(a.W.t - t - n / 60) < 1e-6); a.S.on = false; const u = a.W.t; a.run(10); assert.ok(Math.abs(a.W.t - u - 10) < 1e-6); });
test('after a book or a pocket it is right at once, but not under your feet; and it never runs ahead of the fights', () => {
  const a = phone(); a.run(1); a.away(300); a.W.puddles = [{ until: a.W.t + 2 }]; const C = { crumbles: [{ trod: a.W.t - 1 }, {}], cracks: [{ broke: a.W.t - 3 }] }; a.S.steer(a.W, { C }); assert.ok(Math.abs(a.W.t - a.S.want()) < 1e-6); assert.ok(Math.abs(a.W.t - C.crumbles[0].trod - 1) < 1e-6); assert.ok(Math.abs(a.W.t - C.cracks[0].broke - 3) < 1e-6); assert.ok(Math.abs(a.W.puddles[0].until - a.W.t - 2) < 1e-6);
  const b = phone(); b.run(1); b.away(30); b.jump = 0; b.run(5, { ride: true }); assert.ok(b.jump < 0.01); assert.ok((b.S.now() - BACK) < 1.75e12 + b.real);
});
test('the end of a day of the isles: everybody begins again at the same moment', () => { const s = 1.75e12 - 1.75e12 % (DAY * 1000) + DAY * 1000 - 5000, a = phone({ server: s }), b = phone({ server: s, up: 20 }); a.W.t = a.S.want(); b.W.t = b.S.want(); a.run(10); b.run(10 + (a.real - b.real) / 1000 - 10); b.run((a.real - b.real) / 1000); assert.ok(a.W.t < 10 && b.W.t < 10); assert.ok(apart(a, b) < 0.1); });
test('who steps into a dream is at the right time at once, but not on something that moves', () => {
  const a = phone(); a.run(1); a.W.t = a.S.want() + 40; a.jump = 0; a.run(1); assert.ok(a.W.t - a.S.want() > 30, 'else it goes slowly'); a.S.skip(); a.S.steer(a.W, { ride: true }); assert.ok(a.W.t - a.S.want() > 30); a.S.skip(); a.S.steer(a.W); assert.ok(Math.abs(a.W.t - a.S.want()) < 1e-6);
});
