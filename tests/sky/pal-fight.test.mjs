// The one that goes with you, in a fight: it bites and does its skill, takes blows, falls and is back the next time; the same calls give the same fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { PAL_SKILLS, palOf } from '../../web/sky/echo/rules/grow.js';

const pal = (species, level = 5, stage = 0) => ({ id: 'p', species, level, stage, family: SPECIES.find(s => s.id === species).family, pal: palOf({ species, level, stage }) });
const make = (companions, { species = 'mosso', level = 5, seed = 7, hp = 100000, z = 3 } = {}) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed, companions, stats: { hp, crit: 0 },
  enemies: [{ id: 'e', species, level, x: 0, y: 0, z, yaw: Math.PI }] });
const run = (F, seconds, input = {}) => { const log = []; for (let i = 0; i < seconds * 60 && !F.result; i++) { F.step(input); log.push(...F.events.map(e => ({ ...e }))); } return log; };

test('every kind has a skill of its own, with a short name in both languages', () => {
  for (const s of SPECIES) { const a = PAL_SKILLS[s.id]; assert.ok(a, s.id); assert.ok(a.name[0] && a.name[1] && a.name[0].length < 16); assert.ok(a.every >= 6); }
  assert.equal(new Set(Object.values(PAL_SKILLS).map(a => a.name[0])).size, SPECIES.length);
});
test('it runs there, bites and does its skill, and says which', () => {
  for (const s of SPECIES) {
    const F = make([pal(s.id)]), log = run(F, 14), c = F.companions[0], mine = log.filter(e => e.type === 'hit' && e.from === c), dmg = mine.reduce((n, e) => n + e.amount, 0);
    assert.ok(mine.length >= 4, s.id + ' ' + mine.length); assert.ok(dmg > 25, s.id + ' ' + dmg);
    const said = log.filter(e => e.type === 'pal' && e.what === 'skill'); assert.ok(said.length >= 1 && said[0].name === PAL_SKILLS[s.id].name, s.id);
  }
});
test('blows reach it, it can fall, lies still, and the next fight it is well', () => {
  let fell = 0, hurt = 0;
  for (let seed = 1; seed < 9; seed++) for (const species of ['mosso', 'geodor', 'bambas']) {
    const F = make([pal('vonkel', 1)], { species, level: 14, seed }), log = run(F, 60), c = F.companions[0];
    hurt += log.filter(e => e.type === 'pal' && e.what === 'hurt').length;
    const i = log.findIndex(e => e.type === 'pal' && e.what === 'fall'); if (i < 0) continue; fell++;
    assert.equal(c.hp, 0); assert.ok(!log.slice(i + 1).some(e => e.type === 'pal'), 'who lies there does nothing'); assert.notEqual(F.result, 'lose');
  }
  assert.ok(hurt > 5 && fell > 2, `hurt ${hurt} fell ${fell}`); assert.equal(make([pal('vonkel', 1)]).companions[0].hp, palOf({ species: 'vonkel', level: 1 }).hp);
});
test('the same calls give the same fight, and what the picture does changes nothing', () => {
  const go = () => { const F = make([pal('inkra', 9, 1)], { hp: 300 }), out = []; for (let i = 0; i < 1500 && !F.result; i++) { F.step({ attack: i % 40 === 0, dodge: i % 211 === 0, x: Math.sin(i / 50) }); out.push(F.primary.hp, F.primary.x, F.companions[0].x, F.companions[0].hp, F.hero.hp); } return out; };
  assert.deepEqual(go(), go());
});
test('it does not decide the fight for you: a good helper, not the hero', () => {
  const F = make([pal('vonkel', 5)]), log = run(F, 20), share = log.filter(e => e.type === 'hit').reduce((n, e) => n + e.amount, 0) / F.primary.max;
  console.log('part of the life of an animal of its own level in 20 s:', share.toFixed(2)); assert.ok(share > .3 && share < 1.01);
});
