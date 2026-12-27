// The bar with your level and the moment you go up: when it shows, waits, and what it adds together. node --test tests/sky/realtime-grow.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGrowth, between, total, run, FILL, STAY, SHOW, FADE } from '../../web/sky/combat/grow.js';
import { gain, heroOf, nextXP } from '../../web/sky/echo/rules/hero.js';
import { RISE } from '../../web/sky/combat/sound_grow.js';

const at = (level, xp) => ({ level, xp, next: nextXP(level) });
const go = (g, s, state) => { let last, rang = 0; for (let t = 0; t < s - 1e-9; t += 1 / 60) { last = g.step(1 / 60, state); rang += last.rang; } return { ...last, rang }; };

test('the bar runs from what you had to what you have, in 260 ms, and goes away by itself', () => {
  const g = createGrowth(); assert.equal(g.step(.016, {}).bar, null);
  g.tell({ xp: 40, levels: 0, hero: at(10, 60) });
  const first = g.step(.001, {}).bar; assert.ok(Math.abs(first.k - 20 / nextXP(10)) < .01);
  assert.ok(Math.abs(go(g, FILL + .02, {}).bar.k - 60 / nextXP(10)) < 1e-9);
  assert.ok(go(g, STAY - 1, {}).bar); assert.equal(go(g, 1, {}).bar, null);
});
test('the points before a win are worked out right over several levels, against the real rule', () => {
  const h = { ...heroOf(null), level: 7, xp: 31, next: nextXP(7) }, had = 31 / nextXP(7), n = nextXP(7) + nextXP(8) + 60, out = gain(h, n);
  assert.ok(out.levels >= 2); const b = run(h, n, out.levels);
  assert.ok(Math.abs(b.from - had) < 1e-9); assert.equal(b.to, 1); assert.ok(Math.abs(b.rest - h.xp / h.next) < 1e-9);
});
test('a new level waits for the end of the danger, rings once, and is gone after 0.9 s and a short fade', () => {
  const g = createGrowth(); g.tell({ xp: 90, levels: 1, opened: [3], hero: at(11, 5) });
  assert.equal(go(g, 8, { danger: true }).rang, 0); assert.equal(go(g, 8, { fight: true }).rang, 0); assert.ok(g.waiting);
  const up = go(g, .6, {}); assert.equal(up.rang, 1); assert.equal(up.up.level, 11); assert.deepEqual(up.up.opened, [3]);
  assert.ok(go(g, SHOW - .3, {}).up); const end = go(g, FADE + .3, {}); assert.equal(end.up, null); assert.equal(end.rang, 0);
});
test('points that came in during the next fight are still shown after it', () => {
  const g = createGrowth(); g.tell({ xp: 40, levels: 0, hero: at(10, 60) }); assert.ok(go(g, 40, { fight: true }).bar); assert.ok(go(g, 2, {}).bar); assert.equal(go(g, 2, {}).bar, null);
});
test('several levels are the last one, every new spell once', () => {
  const g = createGrowth(); g.tell({ xp: 90, levels: 1, opened: [3, 4], hero: at(11, 5) }); go(g, 1, { fight: true });
  g.tell({ xp: 190, levels: 2, opened: [4, 5], hero: at(13, 9) }); const up = go(g, .6, {});
  assert.equal(up.rang, 1); assert.equal(up.up.level, 13); assert.deepEqual(up.up.opened, [3, 4, 5]); assert.equal(go(g, 5, {}).rang, 0);
});
test('a page over the game stops the clock: nothing is missed', () => {
  const g = createGrowth(); g.tell({ xp: 90, levels: 1, hero: at(11, 5) }); assert.equal(go(g, 30, { away: true }).up, null); assert.equal(go(g, .6, {}).rang, 1);
});
test('at the top it is full and says so, and no answer without a hero or points shows anything', () => {
  const b = run(at(60, 0), 80, 0); assert.ok(b.full); assert.equal(b.from, 1); assert.equal(b.to, 1);
  assert.ok(run(at(60, 0), 80, 1).full);
  const g = createGrowth(); g.tell(null); g.tell({ xp: 5 }); g.tell({ xp: 0, levels: 0, hero: at(3, 3) }); assert.equal(g.step(.1, {}).bar, null);
});
test('two looks at the hero tell what came in, the same as the rule says, from any source', () => {
  const a = { ...heroOf(null), level: 9, xp: 70, next: nextXP(9) }, b = structuredClone(a), n = nextXP(9) + nextXP(10), out = gain(b, n), d = between(a, b);
  assert.equal(d.xp, n); assert.equal(d.levels, out.levels); assert.deepEqual(d.opened, out.opened || []);
  assert.equal(between(a, structuredClone(a)), null); assert.equal(between(b, a), null); assert.equal(between(null, a), null);
  assert.equal(total(at(1, 0)), 0); assert.equal(total(at(2, 3)), nextXP(1) + 3);
  const top = at(59, nextXP(59) - 1), end = at(60, 0); assert.equal(between(top, end).levels, 1); // the last level: what is over is gone
});
test('the chord climbs', () => { const f = RISE.map(n => n[0]), t = RISE.map(n => n[5]); assert.deepEqual(f, [...f].sort((a, b) => a - b)); assert.deepEqual(t, [...t].sort((a, b) => a - b)); });
