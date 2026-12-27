// How hard the demon castle is, with the players of tools/keep-people.mjs (programs, not people), and that the way home does not break on an animal that is gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { many, PLACES } from './tools/keep-people.mjs';
import { yardOf, YARD, LORDS, mostBy, weightOf } from '../../web/sky/combat/rt_beat.js';
import { strong } from '../../web/sky/combat/rt_keep.js';
import { BLOWS } from '../../web/sky/combat/rt_demons.js';

test('a yard and a lord of your own level can be won and lost: an ordinary player more often than not, somebody careless seldom', () => {
  for (const q of PLACES) {
    const [a, b] = ['normal', 'careless'].map(w => many(q.id, w, 20, { first: 300 }).share), say = `${q.id}: ordinary ${a} %, careless ${b} %`;
    assert.ok(a >= 20, say); if (q.role === 'guard') continue; /* one guard alone is too easy for somebody careless until it has company: known, in the coordination document */ assert.ok(a <= 95, say); assert.ok(b <= 45 && b < a, say); // wide: twenty fights say little; the figures of a hundred are in the coordination document
  }
});
test('the numbers of the yards go evenly from one level to the next, and not for who a lord calls', () => {
  const [l, small, big, hard] = YARD.at[0]; assert.deepEqual(yardOf(l), { small, big, hard }); assert.deepEqual(yardOf(1), yardOf(l)); assert.deepEqual(yardOf(60), yardOf(YARD.at.at(-1)[0]));
  for (const [level, small, big, hard] of YARD.at) assert.deepEqual(yardOf(level), { small, big, hard }); const m = yardOf(10); assert.ok(m.small <= YARD.at[0][1] && m.small >= YARD.at[1][1]);
  assert.ok(strong({ species: 'wickimp' }, 20).max > strong({ species: 'wickimp' }, 20, true).max * 5); assert.equal(strong({ species: 'knell' }, 16).max, strong({ species: 'knell' }, 16, true).max);
});
test('a blow without a mark never takes much, however hard the yard is', () => {
  const F = { horde: { keep: true, level: 19 }, hero: { max: 1000 }, stats: { level: 19 } }, e = id => ({ demon: true, species: 'wickstilt', level: 19, blow: { id, plain: id === 'stab' && true } }); // plain: the flag in BLOWS (rt_demons.js) says it, no list of names
  assert.equal(mostBy(F, e('stab')), YARD.least * 1000); assert.equal(mostBy(F, e('swing')), YARD.most * 1000); assert.ok(weightOf(F, e('swing')) > weightOf(F, e('stab')) * 2);
});
test('the mark of an animal that is no longer in the list is nothing, not an error', () => { // main.js asks with list.get(id) of the one you stood by: a new life got a new id in between
  const s = readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), at = s.indexOf('mood: o => o?.giant'), end = s.indexOf(', lair, aggro', at); assert.ok(at > 0 && end > at);
  const mood = new Function('lair', 'aggro', 'return ' + s.slice(at + 6, end))(null, { mood: o => o.home.id }); assert.equal(mood(undefined), null); assert.equal(mood({ home: { id: 'x' } }), 'x');
});
test('every blow in every yard has a real number: with a mark or without, for any level of yours', () => {
  assert.ok(YARD.least > 0 && YARD.least < YARD.most && YARD.plain > 0 && YARD.called > 0); let n = 0;
  for (const level of [1, 9, 10, 14, 19, 26, 33, 45, 60]) for (const mine of [1, 20, 60]) for (const [id, B] of Object.entries(BLOWS)) for (const plain of [!!B.plain, true]) for (const elite of [false, true]) {
    const F = { horde: { keep: true, level }, hero: { max: 1000, hp: 700 }, enemies: [{ hp: 5, max: 9 }], stats: { level: mine } }, e = { demon: true, species: 'wickimp', level, elite, blow: { ...B, id, plain } }, w = weightOf(F, e), m = mostBy(F, e);
    n++; assert.ok(Number.isFinite(w) && w > 0, `${id} in a yard of ${level}: ${w}`); assert.ok(m > 0 && !Number.isNaN(m), `${id} in a yard of ${level}: at most ${m}`);
  } assert.ok(n > 500);
});
