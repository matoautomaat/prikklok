// The song of the snow quest: its table of times holds together.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { BPM, BEAT, BAR, END, PARTS, GROW, LIFT, LIT, HANDS, LINES, MOUTH } from '../../web/sky/echo/snow/cues.js';
test('96 seconds: 32 bars of four beats, and every part begins on a bar', () => {
  assert.equal(BEAT, 60 / BPM); assert.equal(BAR, 4 * BEAT); assert.equal(END, 32 * BAR); const p = Object.values(PARTS); assert.deepEqual(p, [...p].sort((a, b) => a - b)); for (const t of p) assert.equal(t % BAR, 0);
});
test('the lines: one syllable has one sign and one sound, none lies over the next, and the silence before the chorus is kept', () => {
  let last = 0; for (const [a, b, zh, py, en] of LINES) { assert.ok(a >= last && b > a && b <= END, zh); last = b; assert.equal(a % BAR, 0); assert.equal([...zh.replace(/[，。]/g, '')].length, py.replace(/,/g, '').split(' ').length, zh); assert.ok(en); }
  assert.ok(!LINES.some(l => l[0] < 48 && l[1] > 46.5)); assert.equal(LINES[6][2], LINES[10][2]);
});
test('what grows: known kinds, inside the song, each name once, and nothing moves from 46.5 to 48', () => {
  assert.equal(new Set(GROW.map(g => g[0])).size, GROW.length); for (const [id, t, s, k] of GROW) { assert.ok(t >= 0 && s > 0 && t + s <= END, id); assert.ok(['burst', 'soft'].includes(k)); assert.ok(t + s <= 46.5 || t >= 48, id); }
  for (const c of [LIFT, LIT]) assert.ok(c.t0 < c.t1 && c.y0 < c.y1); assert.deepEqual(HANDS, [...HANDS].sort((a, b) => a - b)); for (const g of GROW.filter(g => g[3] === 'burst')) assert.ok(HANDS.includes(g[1]), g[0]);
});
test('the mouth: in order, between shut and open, shut when she does not sing', () => {
  assert.ok(MOUTH.length > 100); for (let i = 0; i < MOUTH.length; i++) { const [t, k] = MOUTH[i]; assert.ok(k >= 0 && k <= 1); if (i) assert.ok(t > MOUTH[i - 1][0], `${t}`); }
  for (let t = 0; t < END; t += .25) if (!LINES.some(l => t > l[0] - .2 && t < l[1] + .01)) { const p = MOUTH.filter(m => m[0] <= t).at(-1); assert.ok(!p || p[1] === 0, `open at ${t}`); }
});
