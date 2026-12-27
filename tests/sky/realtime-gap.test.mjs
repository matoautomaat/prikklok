// GAP: what your level is worth against the level of an animal (combat/rt_gap.js). The numbers of a whole fight: tests/sky/tools/power.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mine, theirs, gapOf, leastBy, GAP } from '../../web/sky/combat/rt_gap.js';
import { load } from './tools/power.mjs';
const F = level => ({ stats: { level } }), R = await load(), run = (h, w) => R.mean ? R.one(h, w) : R.one(h, w);

test('the rule: weaker is easier and stronger is harder, on both sides and without a step back', () => {
  for (const l of [1, 10, 20, 37, 60]) for (let w = 1; w < 60; w++) { const a = mine(F(l), { level: w }), b = mine(F(l), { level: w + 1 }), even = q => 1 + GAP.even.more * Math.max(0, Math.min(GAP.even.to, q) - GAP.even.from); assert.ok(a.k / even(w) >= b.k / even(w + 1) - 1e-9, l + ' ' + w); assert.ok(theirs(F(l), { level: w }) <= theirs(F(l), { level: w + 1 })); }
  assert.equal(mine(F(37), { level: 25 }).least, .34); assert.equal(mine(F(37), { level: 29 }).least, .25); assert.equal(mine(F(37), { level: 30 }).least, 0); assert.ok(theirs(F(37), { level: 4 }) < .05);
});
test('a giant at its own level is what it was; with the gap it gets easier or harder, never one blow', () => {
  const at = l => mine(F(l), { level: 20, boss: 'nian' }); assert.deepEqual(at(20), { k: 1, least: 0, most: Infinity }); assert.equal(theirs(F(20), { level: 20, boss: 'nian' }), 1);
  assert.ok(at(30).k > 1.2 && at(60).k <= 2 && at(60).least === 0 && at(16).k < 1 && at(16).k > .7 && at(10).k < .15 && at(1).k < .05);
});
test('what has a measure of its own keeps it: the lantern rooms, the wicks, practice, the examples', () => {
  for (const e of [{ level: 1, life: 1 }, { level: 1, demon: 'x' }, { level: 1, dummy: true }, { level: 1, helper: true }]) { assert.equal(gapOf(F(50), e), null); assert.equal(mine(F(50), e).k, 1); assert.equal(mine(F(50), e).least, 0); assert.equal(theirs(F(50), e), 1); }
  assert.equal(gapOf({ stats: { level: 50 }, stage: true }, { level: 1 }), null);
});

test('who stands before a hidden princess, and an old one: quick when far below you, never in one blow, about five', async () => {
  const { LIST, foeOf } = await import('../../web/sky/echo/rules/tale_foes.js'), all = Object.values(LIST); assert.ok(all.length >= 9 && all.every(w => w.tale === true));
  for (const w of all) assert.equal(foeOf({ [w.place.tale]: w.place.tale === 'rose' ? { s: w.place.step, m: 0 } : w.place.step }, w.id)?.tale, true, w.id + ' says so on the ticket too');
  for (const far of [12, 20, 40]) for (const own of [{ elder: true }, { tale: true }]) for (const [species, level] of [['bambas', 11], ['zegella', 20], ['trommo', 14]]) { const q = R.one(level + far, level, species, 7, { ...own }); assert.ok(q.hits >= 4 && q.hits <= 6, `${JSON.stringify(own)} ${species} ${far}: ${q.hits}`); }
  for (const [mineAt, at] of [[32, 20], [60, 4], [30, 21]]) { const n = R.one(mineAt, at, 'zegella', 7).hits; assert.ok(n >= 2 && n <= 4, 'an ordinary one falls sooner, never in one: ' + n); }
  for (const at of [1, 10, 25]) { assert.equal(mine(F(40), { level: at }).most, GAP.never); assert.equal(mine(F(40), { level: at }, 37).most, 1, 'an ultimate may'); } // NEVER ONE, the owner 27-12-2026
  for (const own of [{ elder: true }, { tale: true }]) for (const g of [0, 4, 7]) assert.deepEqual(mine(F(30), { level: 30 - g, ...own }), mine(F(30), { level: 30 - g }), 'near your level nothing is different');
});

// WALL (the owner, 26-12-2026): "I'm level 10. It shouldn't make sense that I can even defeat a level 38 battle on my own."
test('far above you nothing helps: your blows are scratches, every blow of its takes a fixed share of your life', () => {
  for (const boss of [undefined, 'nian']) for (const l of [7, 10, 20, 40]) { const e = up => ({ level: l + up, boss }); assert.ok(mine(F(l), e(10)).k < .15 && mine(F(l), e(14)).k <= .03 && mine(F(l), e(28)).k <= .03); assert.ok(leastBy(F(l), e(14)) >= .45 && leastBy(F(l), e(30)) < GAP.never); assert.ok(leastBy(F(l), e(10)) >= .35); assert.equal(leastBy(F(l), e(5)), 0); assert.equal(leastBy(F(l), e(-3)), 0); }
  assert.equal(leastBy(F(1), { level: 6 }), 0, 'somebody new is not struck down by the next field');
});
test('level 10 with everything of level 37 on him never beats a level 24 or 38 alone, and still beats his own level', async () => {
  const { hunt } = await import('./tools/hunt-people.mjs'), { rules } = await import('./tools/hunt-grid.mjs'), Q = await rules(), own = { hp: 199, up: {}, cdr: 0, who: 'xin', calm: 0, crit: .09, form: false, perk: 'phoenix', wing: true, guard: 0, hands: 2, leech: .042, level: 10, ranks: { 1: 4, 8: 4, 54: 2 }, speed: 1.04, start: 0, attack: 1.455, charge: 0, family: 'gauntlets', resist: .157, shield: false, skills: [1, 54, 8], defence: .092, mastery: { 1: 5, 8: 5, 54: 3 }, elemental: .36, critDamage: 1.734, attackSpeed: 1.157, staggerResist: .05 };
  const won = foe => ['trommo', 'lumi', 'geodor', 'vonkel'].reduce((n, species) => n + (hunt({ ...Q, stats: () => own }, { species, kind: 'good', hero: 10, foe, seed: 3, echo: false, limit: 5400 }).result === 'win'), 0);
  assert.equal(won(10), 4); assert.equal(won(24), 0); assert.equal(won(38), 0);
});
