// At most one ultimate in a set: what an older save plays as, what the service accepts and what the choosing page does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPELLS, BECOMES, STARTER_SETS, classOf, isUltimate, ultimatesIn, mayCarry, opensAt, ownsSpell, playSet } from '../../web/sky/echo/rules/spells.js';
import * as server from '../../supabase/functions/echo/rules/spells.js';
import { changeHero, heroOf, statsOf } from '../../web/sky/echo/rules/hero.js';
import { put } from '../../web/sky/echo/skills.js';

const ALL = Object.keys(SPELLS).map(Number), GREAT = ALL.filter(isUltimate), OLD = Object.keys(BECOMES).map(Number);
test('every pair of spells, new or old, at every level: four different ones, at most one ultimate, the same on the server', () => {
  const every = [...ALL, ...OLD];
  for (let level = 1; level <= 60; level++) { const own = every.filter(id => ownsSpell({ level }, id));
    for (const a of own) for (const b of own) if (a !== b) {
      const rest = [1, 23, 16, 19].filter(id => id !== a && id !== b).slice(0, 2);
      for (const set of [[a, b, ...rest], [a, ...rest, b]]) { const out = playSet(set, level), say = `${set} at ${level}: ${out}`;
        if (out.length !== 4 || new Set(out).size !== 4 || !mayCarry(out) || !out.every(id => ownsSpell({ level }, id))) assert.fail(say);
        const great = set.find(isUltimate); if (great && out[set.indexOf(great)] !== great) assert.fail('the first one stays: ' + say);
        set.forEach((id, i) => { if (SPELLS[id] && !isUltimate(id) && out[i] !== id) assert.fail('the others stay: ' + say); });
        if (level % 10 === 1 && String(server.playSet(set, level)) !== String(out)) assert.fail('server ' + say); }
    } }
});
test('four ultimates: the first stays, the rest become strong ones that you own; the save and what you own stay as they were', () => {
  const four = GREAT.slice(0, 4), out = playSet(four, 60); assert.equal(out[0], four[0]); assert.deepEqual(ultimatesIn(out), [four[0]]); assert.equal(new Set(out).size, 4);
  assert.ok(out.slice(1).every(id => classOf(id) === 'medium' && SPELLS[id].how === 'press' && !SPELLS[id].gear), String(out));
  const h = { ...heroOf({}), level: 60, skills: four.slice() }, was = JSON.stringify(h); assert.deepEqual(statsOf(h).skills, out.slice(0, 3)); assert.equal(JSON.stringify(h), was);
  for (const id of four) assert.ok(ownsSpell(h, id));
});
test('the service takes a set with one ultimate and refuses one with two, wherever they stand', () => {
  const [a, b] = GREAT; assert.deepEqual(changeHeroOf([a, 1, 23, 16]), [a, 1, 23, 16]);
  for (const set of [[a, b, 23, 16], [a, 1, 23, b], [1, 23, b, a]]) assert.throws(() => changeHeroOf(set), e => e.code === 'bad');
});
function changeHeroOf(skills) { const h = { ...heroOf({}), level: 60 }; changeHero(h, { skills }); return h.skills; }
test('choosing: a second ultimate takes the place of the one on the bar, also of the unseen fourth, and nothing else is lost', () => {
  const [a, b] = GREAT; assert.deepEqual(put([1, a, 23, 16], 1, b), [1, b, 23, 16]); assert.deepEqual(put([1, a, 23, 16], 0, b), [b, 1, 23, 16]); assert.deepEqual(put([1, 38, 23, a], 0, b), [b, 38, 23, 1]);
  assert.deepEqual(put([1, a, 23, 16], 0, 21), [21, a, 23, 16]); assert.deepEqual(put([1, a, 23, 16], 0, a), [a, 1, 23, 16]);
  for (const x of GREAT) for (const y of GREAT) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const set = [1, 38, 23, 16]; set[i] = x; const out = put(set, j, y); assert.ok(mayCarry(out) && new Set(out).size === 4 && out[j] === y, `${set} ${j} ${y}: ${out}`); }
});
test('the sets you begin with follow it', () => { for (const s of STARTER_SETS) assert.ok(mayCarry(s) && s.every(id => opensAt(id) === 1)); });
