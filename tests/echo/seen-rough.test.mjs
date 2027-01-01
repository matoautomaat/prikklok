// Last online: whoever asks again and again must not find the second at which somebody was last in the game.
//   node --test tests/echo/seen-rough.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { agoOf } from '../../supabase/functions/echo/rules/core.js';

const FIVE = 3e5, HOUR = 36e5, DAY = 864e5, T0 = Math.floor(1.8e12 / FIVE) * FIVE;
test('two people who left within the same five minutes look the same at every moment', () => {
  for (const [from, to, step] of [[0, 2 * HOUR, 1000], [2 * HOUR, 4 * DAY, 61000]]) for (let t = from; t < to; t += step) {
    const now = T0 + FIVE + t, want = agoOf(now, T0 + 1); for (const s of [7000, 123456, FIVE - 1, FIVE]) assert.equal(agoOf(now, T0 + s), want, `${t} ms later`);
  }
});
test('still about right: never longer ago than it was, in steps of five minutes, hours and days', () => {
  for (const [ago, step] of [[0, FIVE], [20 * 6e4, FIVE], [3 * HOUR, HOUR], [30 * HOUR, HOUR], [3 * DAY + HOUR, DAY]]) for (const s of [0, 1000, 200000, FIVE - 1]) {
    const now = T0 + 9 * DAY + s, a = agoOf(now, now - ago); assert.equal(a % step, 0); assert.ok(a <= ago && a > ago - step - 2 * FIVE, `${ago} -> ${a}`);
  }
  assert.equal(agoOf(T0, T0 + 5000), 0, 'a clock that runs behind');
});
