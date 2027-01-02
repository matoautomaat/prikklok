// You build up to a spell (the owner, 26-12-2026): slower to fill, far stronger when it lands; a plain cut and good things count for less, your level for more.
// Whole fights played by the programs of tools/spell-force.mjs, so the bounds are wide: programs, not people.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/spell-force.mjs';
import { CHARGE, FORCE, LIFT, POINTS, SPELLS, classOf, forceOf, needOf, storeOf } from '../../web/sky/echo/rules/spells.js';
import { heroOf, statsOf, ITEMS } from '../../web/sky/echo/rules/hero.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { GAP } from '../../web/sky/combat/rt_gap.js';
import { greatOf, GREAT } from '../../web/sky/combat/view_force.js';

const R = await load(), set = (g, plus) => { const h = { ...heroOf({}), gear: { weapon: 'sword' + g, ...Object.fromEntries(['offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact'].map(k => [k, k + g])) } }; h.plus = Object.fromEntries(Object.values(h.gear).map(id => [id, plus])); return h; };

test('each class has its own force and its own price, the greatest by far the most of both', () => {
  assert.ok(CHARGE.basic.need < CHARGE.medium.need && CHARGE.medium.need < CHARGE.ultimate.need); assert.ok(FORCE.cut < 1 && FORCE.basic > 1 && FORCE.medium > FORCE.basic && FORCE.ultimate > FORCE.medium);
  for (const id of Object.keys(SPELLS).map(Number)) { assert.equal(forceOf(id), FORCE[classOf(id)] * (LIFT[id] ?? 1), id); if (LIFT[id]) assert.ok(classOf(id) === 'ultimate' && LIFT[id] > 1 && LIFT[id] < 1.5, 'only the weak ultimates are lifted: ' + id); assert.ok(needOf(id) >= CHARGE[classOf(id)].need, id); }
  assert.ok(POINTS.perfect < CHARGE.basic.need / 3, 'a perfect dodge helps, it is no spell'); assert.ok(storeOf(1) > 1, 'uses still wait for you');
});

test('seconds for one use, and six tenths of all damage from spells', () => {
  for (const level of [10, 30]) for (const gear of [0, 6]) { const q = R.long(R.statsAt(level, gear), level, 'normal', 24 /* fights: with 3 the same rule gave 21.1 or 22.4 seconds by the dice */), [b, m, u] = [1, 54, 8].map(id => q.need[id]), say = JSON.stringify([level, gear, q]);
    assert.ok(b > 6.5 && b < 11, say); assert.ok(m > 13 && m < 22, say); assert.ok(u > 42 && u < 72, say); assert.ok(q.share > .5 && q.share < .75, say); }
});

test('an ultimate among them fells an ordinary group of your level, one that stands alone keeps a part; far above you it does what it does to an equal, never more than half of it (W31)', () => {
  const cast = (level, foes, id = 37) => { const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 3, stats: { ...R.statsAt(12, 0, 'sword', [1, 54, id]), crit: 0 }, enemies: foes.map(([x, z], i) => ({ id: 'e' + i, species: 'vonkel', level, x, y: 0, z, yaw: Math.PI, ...(foes.length > 1 && { pack: foes.length }) })) }); F.hero.charge[id] = needOf(id); for (const e of F.enemies) e.rest = 99; for (let i = 0; i < 700 && !F.result; i++) F.step({ skill: i ? 0 : id, held: i < 3 ? id : 0 }); return F.enemies.map(e => e.hp / e.max); };
  const group = [[0, 3], [1.2, 3.6], [-1.2, 3.6]]; for (const id of [37, 47, 48, 49, 58]) assert.ok(cast(12, group, id).every(v => v <= 0), id + ': ' + cast(12, group, id).join()); const one = cast(12, [[0, 3]])[0]; assert.ok(one > 0 && one <= .6, 'alone: ' + one); assert.ok(one >= 1 - GAP.ultimate.alone - .02);
  const far = cast(22, [[0, 3]])[0]; assert.ok(far >= .5 && far < .9, 'W31: ' + far);
});

test('good things help, your level helps more; the highest grades give back a part of a plain cut', () => {
  const worth = s => s.attack * (1 + s.crit * (s.critDamage - 1)) * (.4 * s.cut / FORCE.cut + .6 * (1 + s.elemental)) * s.attackSpeed * s.hp / (1 - s.defence);
  for (const level of [10, 20, 40]) { const at = (l, g, p) => worth(statsOf({ ...set(g, p), level: l })), all = at(level, 6, 3) / at(level, 0, 0); assert.ok(all > 1.15 && all < 1.55, `level ${level}: ${all.toFixed(2)}`); assert.ok(at(level + 10, 0, 0) > at(level, 0, 0) * 1.15); }
  const cut = weapon => statsOf({ ...heroOf({}), level: 40, gear: { weapon } }).cut; assert.equal(cut('sword4'), FORCE.cut); assert.ok(cut('sword5') > cut('sword4') && cut('sword6') > cut('sword5'));
  const own = Object.keys(ITEMS).filter(id => ITEMS[id].slot === 'weapon' && ITEMS[id].perk); assert.ok(own.length > 3); for (const id of own) assert.ok(ITEMS[id].stats.cut > 0, id);
});

test('an animal of your own level: a real fight you win, and it costs you something; the first levels stay easy', () => {
  const at = (level, who) => R.mean(R.statsAt(level, 0), level, who, { n: 2 }), n = at(20, 'normal'), young = at(3, 'beginner'); assert.ok(n.win >= .8 && n.t > 8 && n.t < 18 && n.left < .85, JSON.stringify(n)); assert.ok(young.win >= .95 && young.left > .6, JSON.stringify(young));
});

test('the picture grows with the spell: a cut is no great thing, an ultimate the greatest', () => { const hit = (skill, tier, amount) => ({ type: 'hit', skill, tier, amount, to: { max: 100 } });
  assert.equal(greatOf(hit(0, 'heavy', 100)), 0); assert.equal(greatOf(hit(1, 'spell', 15)), 0); assert.equal(greatOf(hit(54, 'spell', 20)), 1); assert.equal(greatOf(hit(8, 'spell', 60)), 2); assert.equal(greatOf({ ...hit(8, 'spell', 60), braced: true }), 2, 'also in the middle of its own blow');
  for (const k of ['still', 'push']) assert.ok(GREAT[2][k] > GREAT[1][k], k);
});
