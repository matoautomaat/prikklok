// Ordinary animals ask something of you, red ones much (the owner, 26-12-2026). Scripted players, not people: tools/wild-lands.mjs. The numbers live in rt_keen.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, sum } from './tools/wild-lands.mjs';
import { KEEN, TEMPER, forceOn, heavyOf, keen, mostOn, paceOf } from '../../web/sky/combat/rt_keen.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const R = await load(), all = [...new Set(Object.values(R.LIVES).flatMap(Object.keys))];
const row = (kind, levels, above, n = 4) => sum(levels.flatMap(level => all.flatMap(s => Array.from({ length: n }, (_, i) => R.fight(s, kind, { level, above, seed: i + 1 })))));
const F = (level, hp = 1000) => ({ stats: { level }, hero: { max: hp } });

test('it grows with the level; not for the first ones, giants, helpers, practice and Lantern Deep', () => {
  for (const e of [{ level: 1 }, { level: 2 }]) { assert.equal(forceOn(F(1), e), 1); assert.equal(paceOf(F(1), e), 1); assert.equal(heavyOf(F(1), e), 1); }
  for (const more of [{ boss: 'nian' }, { helper: true }, { dummy: true }, { drill: true }, { life: 1 }]) { const e = { level: 20, ...more }; assert.equal(keen(F(20), e), null); assert.equal(forceOn(F(20), e), 1); assert.equal(mostOn(F(20), e), Infinity); }
  const at = (mine, foe, more) => forceOn(F(mine), { level: foe, species: 'bambas', ...more });
  assert.ok(at(8, 8) > at(5, 5) && at(12, 12) > at(8, 8)); assert.ok(at(12, 17) > at(12, 14) && at(12, 14) > at(12, 12)); assert.ok(at(12, 12, { pack: 3 }) < at(12, 12)); assert.ok(at(12, 5) >= 1);
  assert.ok(at(12, 17, { cue: { light: false } }) > at(12, 17, { cue: { light: true } }), 'the clear, heavy blow is the one to watch');
  for (const id in TEMPER) assert.ok(SPECIES.some(s => s.id === id), id);
});
test('one blow never takes your whole life, also not of a red one', () => {
  assert.equal(mostOn(F(20), { level: 20 }), KEEN.blow[0] * 1000); assert.ok(mostOn(F(20), { level: 60 }) <= 751);
  for (const above of [0, 5, 12]) { const s = row('careless', [6, 24], above, 2); assert.ok(s.most <= 77, `+${above}: ${s.most}% in one blow`); }
});
test('an animal of your own level: won if you mind the signs, but it costs you something', () => {
  const first = row('normal', [3], 0), n = row('normal', [12, 20, 32], 0), g = row('good', [12, 20, 32], 0);
  assert.ok(first.wins === 100 && first.left > 85, JSON.stringify(first)); assert.ok(n.wins >= 93 && n.left <= 80 && n.left >= 60, JSON.stringify(n)); assert.ok(g.wins >= 98 && g.left > n.left, JSON.stringify(g)); assert.ok(n.sec >= 10 && n.sec <= 20, JSON.stringify(n));
});
test('a red one, five levels above you: hard, not hopeless; careless players mostly lose', () => {
  const n = row('normal', [12, 20, 32], 5), g = row('good', [12, 20, 32], 5), c = row('careless', [12, 20, 32], 5);
  assert.ok(n.wins >= 62 && n.wins <= 88, JSON.stringify(n)); assert.ok(g.wins >= 85, JSON.stringify(g)); assert.ok(c.wins <= 35, JSON.stringify(c));
});
