// Ordinary animals ask something of you, red ones much (the owner, 26-12-2026). Scripted players, not people: tools/wild-lands.mjs. The numbers live in rt_keen.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, sum } from './tools/wild-lands.mjs';
import { KEEN, TEMPER, behind, forceOn, heavyOf, keen, mostOn, paceOf } from '../../web/sky/combat/rt_keen.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const R = await load(), all = [...new Set(Object.values(R.LIVES).flatMap(Object.keys))];
const row = (kind, levels, above, n = 4) => sum(levels.flatMap(level => all.flatMap(s => Array.from({ length: n }, (_, i) => R.fight(s, kind, { level, above, seed: i + 1 })))));
const F = (level, hp = 1000, left = 1, foe = 1) => ({ stats: { level }, hero: { max: hp, hp: hp * left }, enemies: [{ max: 100, hp: 100 * foe }] });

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
  const n = row('normal', [14, 20, 32], 5), g = row('good', [14, 20, 32], 5), c = row('careless', [14, 20, 32], 5), young = row('careless', [6, 9], 5);
  assert.ok(n.wins >= 62 && n.wins <= 88, JSON.stringify(n)); assert.ok(g.wins >= 85, JSON.stringify(g)); assert.ok(c.wins <= 35, JSON.stringify(c)); assert.ok(young.wins <= 75, 'up to level 10 it still gives air: ' + JSON.stringify(young));
});
test('whoever is losing gets air; whoever is ahead meets the whole animal', () => {
  const e = { level: 20, species: 'bambas', cue: { light: false } }, whole = forceOn(F(20), e), wait = paceOf(F(20), e);
  for (const [left, foe] of [[1, 1], [.8, .7], [.75, .2], [.45, .1]]) { const G = F(20, 1000, left, foe); assert.equal(behind(G, e), 0, left + ' ' + foe); assert.equal(forceOn(G, e), whole); assert.equal(paceOf(G, e), wait); }
  const some = F(20, 1000, .7, .8), far = F(20, 1000, .35, .7); assert.ok(forceOn(some, e) < whole && forceOn(far, e) < forceOn(some, e) && paceOf(far, e) > paceOf(some, e) && paceOf(some, e) > wait); assert.ok(forceOn(far, e) > .3);
  for (const more of [{ boss: 'nian' }, { life: 1 }, { dummy: true }]) { const x = { ...e, ...more }; assert.equal(behind(F(20, 1000, .2, 1), x), 0); assert.equal(paceOf(F(20, 1000, .2, 1), x), 1); }
});
test('a clumsy player with weak gear and hardly a spell still wins at home, and up to level 10 now and then from a red one', () => {
  const a = row('clumsy', [1, 3, 6, 9], 0, 2), b = row('clumsy', [20, 30, 38], 0, 2), red = row('clumsy', [3, 6, 9], 5, 2);
  assert.ok(a.wins >= 85, JSON.stringify(a)); assert.ok(b.wins >= 75, JSON.stringify(b)); assert.ok(red.wins >= 35 && red.wins <= 75, JSON.stringify(red));
});
test('red stays red: from level 14 on no air against five levels more, still all of it at your own level', () => {
  const at = (mine, up) => behind(F(mine, 1000, .4, .8), { level: mine + up, species: 'bambas' });
  assert.ok(at(9, 5) > .9 && at(10, 5) > .9 && at(12, 5) > .3 && at(12, 5) < .7); for (const mine of [14, 20, 40]) { assert.equal(at(mine, 5), 0); assert.equal(at(mine, 9), 0); assert.ok(at(mine, 0) > .9 && at(mine, -3) > .9); }
});
test('and you can always walk away from it: at once, or with not half your life left, also clumsy', () => {
  for (const leave of [2, .45]) { let n = 0, off = 0; for (const level of [9, 20, 35]) for (const s of all) for (const seed of [1, 2]) { const f = R.fight(s, 'clumsy', { level, above: 5, seed, leave }); if (f.at === undefined) continue; n++; if (f.result === 'escape') { off++; assert.ok(f.seconds - f.at < 15, s); } } assert.ok(n > 40 && off >= n * (leave > 1 ? 1 : .85), `${leave}: ${off} of ${n}`); }
});
