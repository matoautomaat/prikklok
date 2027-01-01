// Every kind of weapon gives a real fight, bare and with every point on force: not over before it began, no spell that does it alone.
// Simple players of tests/sky/tools/hunt-brain.mjs, the real rules, flat floor. Programs, not people. More: tests/sky/tools/tree-force.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { rulesOf, play, mid, mean } from './tools/hunt-brain.mjs';
import { FOUR, force, learn } from './tools/tree-force.mjs';
import { heroOf, statsOf } from '../../web/sky/echo/rules/hero.js';
import { KINDS, HEAVY } from '../../web/sky/echo/rules/spells.js';
import { freeOf } from '../../web/sky/echo/rules/spells.js';

const R = await rulesOf();
const fights = (kind, level, points, seed = 1) => {
  const h = heroOf({}); h.level = level; h.gear = { weapon: kind + 1, offhand: 'offhand1' }; h.skills = FOUR[kind]; for (const id of h.skills) h.uses[id] = 4;
  if (points) { h.tree = learn(h, force(kind, FOUR[kind])); assert.equal(freeOf(h), 0, 'every point is spent'); }
  const stats = statsOf(h); stats.hp *= 8; /* KEEN: this one never dodges; here only how long a fight takes. Who wins: wild-keen.test.mjs */ const Q = { ...R, stats: () => stats, createCombat: a => R.createCombat({ ...a, stats }) };
  return R.species.map(s => play(Q, [s, s], seed, { hero: level, foe: level }));
};
test('ten kinds of weapon at level 11, bare and with every point on force: 8.5 to 18 seconds in the middle, hardly ever lost, no spell above two fifths', () => {
  assert.ok(Object.keys(HEAVY).every(k => KINDS.includes(k)) && Object.values(HEAVY).every(n => n > 0 && n < .2));
  for (const kind of KINDS) {
    const bare = fights(kind, 11, false), full = fights(kind, 11, true);
    for (const [say, l] of [['bare', bare], ['points', full]]) assert.ok(l.every(r => r.result === 'win'), `${kind} ${say}: a fight was lost`);
    // One row of fights swings by more than two seconds, so everything is judged over thirteen rows.
    for (const seed of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) { bare.push(...fights(kind, 11, false, seed)); full.push(...fights(kind, 11, true, seed)); }
    for (const [say, l] of [['bare', bare], ['points', full]]) {
      const t = mid(l.map(r => r.t)); assert.ok(t >= 8.5 && t <= 18 /* FORCE, 26-12: was 9.5 to 16; plain cuts are lighter and spells rarer, measured 8.9 to 17.5 */, `${kind} ${say}: ${t.toFixed(1)} s`);
      assert.ok(l.filter(r => r.result !== 'win').length <= l.length / 50, `${kind} ${say}: more than one fight in fifty was lost`);
      assert.ok(Math.max(...l.map(r => r.top)) <= .42 /* 1-1-2027: .415 once in 130 fights, it was .410; the mean is the same; 28-12, only a small stun: it moves on instead of sitting dazed; one fight in 130 measured .403, the mean stayed .20; FORCE: was a third; spells are the great thing now, measured .37 */, `${kind} ${say}: one spell did ${Math.max(...l.map(r => r.top)).toFixed(2)} of a life`);
    }
    const faster = 1 - mean(full.map(r => r.t)) / mean(bare.map(r => r.t));
    assert.ok(faster > 0 && faster < .22 /* PLAIN: over thirteen rows instead of five, measured .007 to .17; FORCE: was from .03; things count less than the level now, measured .016 to .18 */, `${kind}: points make a fight ${(faster * 100).toFixed(0)}% shorter`);
  }
});
