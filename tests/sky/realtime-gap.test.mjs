// GAP: what your level is worth against the level of an animal (combat/rt_gap.js). The numbers of a whole fight: tests/sky/tools/power.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mine, theirs, gapOf, GAP } from '../../web/sky/combat/rt_gap.js';
import { load } from './tools/power.mjs';
const F = level => ({ stats: { level } }), R = await load(), run = (h, w) => R.mean ? R.one(h, w) : R.one(h, w);

test('the rule: weaker is easier and stronger is harder, on both sides and without a step back', () => {
  for (const l of [1, 10, 20, 37, 60]) for (let w = 1; w < 60; w++) { const a = mine(F(l), { level: w }), b = mine(F(l), { level: w + 1 }), even = q => 1 + GAP.even.more * Math.max(0, Math.min(GAP.even.to, q) - GAP.even.from); assert.ok(a.k / even(w) >= b.k / even(w + 1) - 1e-9, l + ' ' + w); assert.ok(theirs(F(l), { level: w }) <= theirs(F(l), { level: w + 1 })); }
  assert.equal(mine(F(37), { level: 25 }).least, 1); assert.equal(mine(F(37), { level: 29 }).least, .5); assert.equal(mine(F(37), { level: 30 }).least, 0); assert.ok(theirs(F(37), { level: 4 }) < .05);
});
test('a giant at its own level is what it was; with the gap it gets easier or harder, never one blow', () => {
  const at = l => mine(F(l), { level: 20, boss: 'nian' }); assert.deepEqual(at(20), { k: 1, least: 0, most: Infinity }); assert.equal(theirs(F(20), { level: 20, boss: 'nian' }), 1);
  assert.ok(at(30).k > 1.2 && at(60).k <= 2 && at(60).least === 0 && at(10).k < 1 && at(1).k >= .6);
});
test('what has a measure of its own keeps it: the lantern rooms, the wicks, practice, the examples', () => {
  for (const e of [{ level: 1, life: 1 }, { level: 1, demon: 'x' }, { level: 1, dummy: true }, { level: 1, helper: true }]) { assert.equal(gapOf(F(50), e), null); assert.equal(mine(F(50), e).k, 1); assert.equal(mine(F(50), e).least, 0); assert.equal(theirs(F(50), e), 1); }
  assert.equal(gapOf({ stats: { level: 50 }, stage: true }, { level: 1 }), null);
});
