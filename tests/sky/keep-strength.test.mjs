// How hard the demon castle is, with the players of tools/keep-people.mjs (programs, not people), and that the way home does not break on an animal that is gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fight, many, PLACES } from './tools/keep-people.mjs';
import { YARDS } from '../../web/sky/echo/rules/keep_places.js';
import { yardOf, YARD, LORDS, mostBy, weightOf } from '../../web/sky/combat/rt_beat.js';
import { strong } from '../../web/sky/combat/rt_keep.js';
import { BLOWS } from '../../web/sky/combat/rt_demons.js';

test('a yard and a lord of your own level can be won and lost: an ordinary player more often than not, somebody careless seldom', () => {
  for (const q of PLACES) {
    const [a, b] = ['normal', 'careless'].map(w => many(q.id, w, 20, { first: 300 }).share), say = `${q.id}: ordinary ${a} %, careless ${b} %`;
    assert.ok(a >= 20, say); if (q.role === 'guard') continue; /* one guard alone is too easy for somebody careless until it has company: known, in the coordination document */ assert.ok(a <= 95, say); assert.ok(b <= 52 /* W31: 45 before the slow breath (rt_breath.js), it gives somebody careless 2 to 8 in a hundred more */ && b < a, say); // wide: twenty fights say little; the figures of a hundred are in the coordination document
  }
});
test('the numbers of the yards go evenly from one level to the next, and not for who a lord calls', () => {
  const [l, small, big, hard] = YARD.at[0]; assert.deepEqual(yardOf(l), { small, big, hard }); assert.deepEqual(yardOf(1), yardOf(l)); assert.deepEqual(yardOf(60), yardOf(YARD.at.at(-1)[0]));
  for (const [level, small, big, hard] of YARD.at) assert.deepEqual(yardOf(level), { small, big, hard }); const m = yardOf(10); assert.ok(m.small <= YARD.at[0][1] && m.small >= YARD.at[1][1]);
  assert.ok(strong({ species: 'wickimp' }, 20).max > strong({ species: 'wickimp' }, 20, true).max * 5); assert.equal(strong({ species: 'knell' }, 16).max, strong({ species: 'knell' }, 16, true).max);
});
test('a blow without a mark never takes much, however hard the yard is', () => {
  const F = { horde: { keep: true, level: 19 }, hero: { max: 1000 }, stats: { level: 19 } }, e = id => ({ demon: true, species: 'wickstilt', level: 19, blow: { id, plain: id === 'stab' } });
  assert.equal(mostBy(F, e('stab')), YARD.least * 1000); assert.equal(mostBy(F, e('swing')), YARD.most * 1000); assert.ok(weightOf(F, e('swing')) > weightOf(F, e('stab')) * 2);
});
test('no blow in any yard is worth nothing or no number at all', () => { // a table that comes from another branch without `least` or `called` gave NaN, and nobody dies of that
  for (const k of ['most', 'least', 'plain', 'called']) assert.ok(YARD[k] > 0 && YARD[k] <= 1, 'YARD.' + k); assert.ok(Object.values(BLOWS).filter(B => B.plain).length > 5);
  for (const q of PLACES) for (const [id, B] of Object.entries(BLOWS)) for (const boss of [undefined, 'knell']) for (const how of ['blow', 'cue']) {
    const F = { horde: { keep: true, level: q.level, boss }, hero: { max: 1000 }, stats: { level: q.level } }, e = { demon: true, species: 'wickimp', level: q.level, [how]: { id, plain: !!B.plain } }, w = weightOf(F, e), m = mostBy(F, e);
    assert.ok(Number.isFinite(w) && w > 0, `${q.id} ${id}: ${w}`); assert.ok(m > 0, `${q.id} ${id}: at most ${m}`);
  }
  for (const q of YARDS) for (const who of ['normal', 'careless']) for (let seed = 1; seed < 4; seed++) { let bad = 0; fight(q.id, who, { seed: 700 + seed, watch: F => { if (!Number.isFinite(F.hero.hp) || F.enemies.some(e => !Number.isFinite(e.hp))) bad++; } }); assert.equal(bad, 0, q.id); }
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
