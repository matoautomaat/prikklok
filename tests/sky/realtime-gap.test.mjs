// GAP: what your level is worth against the level of an animal (combat/rt_gap.js). The numbers of a whole fight: tests/sky/tools/power.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mine, theirs, gapOf, leastBy, neverBy, plainBy, GAP } from '../../web/sky/combat/rt_gap.js';
import { load } from './tools/power.mjs';
const F = level => ({ stats: { level } }), R = await load(), run = (h, w) => R.mean ? R.one(h, w) : R.one(h, w);

test('the rule: weaker is easier, without a step back; above you your blow stays what it is', () => {
  for (const l of [1, 10, 20, 37, 60]) for (let w = 1; w < 60; w++) { const a = mine(F(l), { level: w }), b = mine(F(l), { level: w + 1 }), even = q => 1 + GAP.even.more * Math.max(0, Math.min(GAP.even.to, q) - GAP.even.from); const of = q => even(Math.min(q, l)); assert.ok(a.k / of(w) >= b.k / of(w + 1) - 1e-9, l + ' ' + w); if (w >= l) assert.equal(b.k, mine(F(l), { level: l }).k, 'W31: as at your own level'); assert.ok(theirs(F(l), { level: w }) <= theirs(F(l), { level: w + 1 })); }
  assert.equal(mine(F(37), { level: 25 }).least, .34); assert.equal(mine(F(37), { level: 29 }).least, .25); assert.equal(mine(F(37), { level: 30 }).least, 0); assert.ok(theirs(F(37), { level: 4 }) < .05);
});
test('a giant at its own level is what it was; with the gap it gets easier or harder, never one blow', () => {
  const at = l => mine(F(l), { level: 20, boss: 'nian' }); assert.deepEqual(at(20), { k: 1, least: 0, most: Infinity }); assert.equal(theirs(F(20), { level: 20, boss: 'nian' }), 1);
  assert.ok(at(30).k > 1.2 && at(60).k <= 2 && at(60).least === 0 && [16, 10, 1].every(l => at(l).k === 1));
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

// ABOVE YOU (the owner, 29-12-2026): "monsters much higher than you, should never be impossible to kill, you still do normal damage, but just thier ability does much more damage".
// W31: this took the place of two tests of the wall of 26-12 (blows that were scratches, level 10 that never beats level 24 or 38).
test('far above you: your blows are normal, its normal attack stays small, its abilities take a fixed share, never more than half', () => {
  const H = l => ({ stats: { level: l }, hero: { max: 200 } }), red = { light: false }, quick = { light: true };
  for (const l of [7, 10, 20, 40]) { const e = (up, cue = red, boss) => ({ level: l + up, boss, cue }); assert.ok(leastBy(F(l), e(14)) >= .45 && leastBy(F(l), e(30)) < GAP.never && leastBy(F(l), e(6)) >= .3 && leastBy(F(l), e(5)) > leastBy(F(l), e(3)) && leastBy(F(20), { level: 23 }) > .2);
    assert.equal(leastBy(F(l), e(0)), 0); assert.equal(leastBy(F(l), e(-3)), 0); assert.ok(leastBy(F(l), e(14, quick)) < leastBy(F(l), e(14))); assert.ok(leastBy(F(l), e(14, red, 'nian')) < .3);
    assert.equal(leastBy(F(l), e(28, { plain: true, light: true })), 0); assert.equal(leastBy(F(l), e(28), { plain: true }), 0); assert.equal(plainBy(F(l), e(28)), l + GAP.plain); assert.equal(plainBy(F(l), e(1)), l + 1); assert.equal(plainBy(F(l), e(-9)), l - 9); assert.equal(neverBy(H(l), e(28)), 100); }
  assert.equal(leastBy(F(1), { level: 4 }), 0, 'somebody new is not struck down by the next field');
});
test('whoever minds the signs beats an animal far above, in time; who only presses the button does not', async () => {
  const { hunt } = await import('./tools/hunt-people.mjs'), { rules } = await import('./tools/hunt-grid.mjs'), Q = await rules(), all = (kind, foe) => ['trommo', 'lumi', 'geodor', 'vonkel'].flatMap(species => [1, 2].map(seed => hunt(Q, { species, kind, hero: 10, foe, seed, gear: 2, echo: false, limit: 7200 }))), won = l => l.filter(r => r.result === 'win').length;
  const good = all('good', 38), press = all('press', 38); assert.equal(won(all('good', 10)), 8); assert.ok(won(good) >= 6, 'good ' + won(good)); assert.ok(won(press) <= 2, 'press ' + won(press)); assert.ok(good.every(r => r.seconds < 100), 'well within the two minutes of a fight'); assert.ok(won(all('good', 24)) >= 7);
});
