// What a giant leaves behind (rules/wear.js): known odds, certain in the end, once, and only from a fight that was won.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TROPHIES, trophy, trophyOf } from '../../web/sky/echo/rules/wear.js';
import { GIANT } from '../../web/sky/echo/rules/giants.js';
import { WEAR_ID } from '../../web/sky/echo/rules/wear.js';
import { trophyNote, wearList } from '../../web/sky/echo/book_finds.js';
import { texts } from '../../web/sky/texts.js';

const who = (n, wear = []) => ({ giants: { bellhart: { n } }, owned: { wear, people: [] } });
test('the list: something to wear, from a giant there is, three in a hundred, and a number at which it is certain', () => {
  for (const q of TROPHIES) { assert.ok(WEAR_ID[q.id] && GIANT[q.giant]); assert.equal(q.odds, .03); assert.ok(q.sure > 1 && q.sure <= 60); }
  for (const id of ['yanmo', 'x', '__proto__', 'constructor', undefined]) assert.equal(trophyOf(id), null, String(id));
});
test('below the odds you get it, above them not, at the last win always; never twice, and nothing without a win', () => {
  let n = 0; const roll = v => () => { n++; return v; };
  let p = who(1); assert.equal(trophy(p, 'bellhart', roll(.0299)), 'sundown'); assert.deepEqual(p.owned.wear, ['sundown']); n = 0; assert.equal(trophy(p, 'bellhart', roll(0)), null); assert.equal(n, 0, 'who has it does not roll'); assert.equal(p.owned.wear.length, 1);
  p = who(39); assert.equal(trophy(p, 'bellhart', roll(.03)), null); p = who(40); assert.equal(trophy(p, 'bellhart', roll(.99)), 'sundown'); p = who(55); assert.equal(trophy(p, 'bellhart', roll(.99)), 'sundown', 'who won more often before it existed');
  assert.equal(trophy(who(0), 'bellhart', roll(0)), null); assert.equal(trophy({}, 'bellhart', roll(0)), null); p = { giants: { bellhart: { n: 1 } } }; assert.equal(trophy(p, 'bellhart', roll(0)), 'sundown', 'an old save');
});
test('of many players about half have it after 23 wins, and all of them after 40', () => {
  let seed = 7; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647; let half = 0, late = 0;
  for (let i = 0; i < 4000; i++) { const p = who(0); let at = 0; while (!at) { p.giants.bellhart.n++; if (trophy(p, 'bellhart', dice)) at = p.giants.bellhart.n; } half += at <= 23; late = Math.max(late, at); }
  assert.ok(half > 1880 && half < 2140, half + ''); assert.equal(late, 40);
});
test('the book says the odds and how often you have won, in both languages', () => {
  const q = wearList(who(12)).find(o => o.id === 'sundown'); assert.ok(q && !q.got); for (const l of ['nl', 'zh']) { const s = trophyNote(texts(l), q); for (const k of ['3', '40', '12']) assert.ok(s.includes(k), s); assert.ok(!/[{}]|undefined/.test(s), s); } assert.ok(wearList(who(1, ['sundown'])).find(o => o.id === 'sundown').got);
});
