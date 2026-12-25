// What you improve about one spell: more uses that wait, faster, an added element. The service judges it, the fight reads it from stats.up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPELLS, NEEDS, GROUP, UP, judge, costOf, storeOf, needOf, topUp, elementsOf, upsOf, isSpell } from '../../web/sky/echo/rules/spells.js';
import { heroOf, statsOf, changeHero } from '../../web/sky/echo/rules/hero.js';
import { createCombat } from '../../web/sky/combat/rules.js';
const hero = o => Object.assign(heroOf({}), { level: 30, sovereign: true }, o), ids = Object.keys(SPELLS).map(Number);

test('nobody has less than before, nobody holds more than four', () => {
  for (const id of ids) { assert.ok(storeOf(id) + topUp(id, 'c') === 4, id); assert.equal(statsOf(hero({ skills: [id, 16, 38, 1].filter((q, i, l) => l.indexOf(q) === i) })).up[id], undefined); }
  assert.equal(storeOf(1), 3); assert.equal(storeOf(1, upsOf(hero({ tree: { '1c': 1 } }), [1])[1]), 4); assert.equal(needOf(37, 0, upsOf(hero({ tree: { '37f': 3 } }), [37])[37]), 28);
});
test('invented wishes are refused, and each step costs one point', () => {
  const h = hero(), no = t => assert.notEqual(judge(h, t), '', JSON.stringify(t));
  for (const t of [{ '38c': 2 }, { '38c': 0 }, { '38c': -1 }, { '38c': 1.5 }, { '38c': '1' }, { '38f': 4 }, { '38e': 1 }, { '38e': 3 }, { '99c': 1 }, { '44c': 1 }, { '038c': 1 }, { '38x': 1 }, { '9e': 1 }, { '40e': 1 }, { 'c': 1 }, { '38cc': 1 }, { '__proto__c': 1 }]) no(t);
  no(Object.fromEntries(ids.map(id => [id + 'f', 3]))); assert.equal(judge(h, { '38c': 1, '38f': 3, '38e': 2, '37c': 3 }), ''); assert.equal(costOf(h, { '38c': 1, '38f': 3, '38e': 2, '37c': 3 }), 8);
  assert.equal(judge(hero({ level: 1, sovereign: false }), { '37c': 1 }), 'locked'); assert.ok(UP.test('8e') && !UP.test('08e'));
  const p = hero(); assert.throws(() => changeHero(p, { tree: { '38c': 9 } })); changeHero(p, { tree: { '38e': 2 } }); assert.deepEqual(statsOf(p).up[38] ?? { added: 'lightning' }, { added: 'lightning' });
});
function fight(id, el, level = 30) {
  const kind = NEEDS[id] ? GROUP[NEEDS[id]][0] : 'sword', h = hero({ level, tree: el ? { [id + 'e']: el } : {} }); h.gear = { weapon: kind + 2, ...(kind === 'sword' && { offhand: 'offhand1' }) }; h.skills = [id, ...[16, 38, 23, 1].filter(q => q !== id)].slice(0, 4);
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, stats: { ...statsOf(h), crit: 0 }, seed: 5, charge: { [id]: 1 }, floor: () => 0, enemies: [[0, 3], [1.4, 3.6]].map(([x, z], i) => ({ id: 'w' + i, species: 'mosso', level, x, y: 0, z, yaw: Math.PI, pack: 2 })) });
  const seen = []; for (let i = 0; i < 700 && !F.result; i++) { F.step({ yaw: 0, skill: i === 2 ? id : 0, x: 0, z: 0, dodge: id === 19 && i % 50 === 40, attack: id === 42 && i > 30 && i % 20 === 0 }); for (const e of F.events) if (e.type === 'hit' && e.added) seen.push(e); } return seen;
}
for (const id of ids.filter(isSpell)) if (elementsOf(id).length && id !== 8) test(`spell ${id}: the added element is on its blows, and the lightning finds a second one`, () => { // 8: its place is too far for this small field, the same blow() as the others
  for (const k of elementsOf(id)) { const l = fight(id, k === 'fire' ? 1 : 2); assert.ok(l.length && l.every(e => e.added === k && e.skill === id), k); if (k === 'lightning') assert.ok(l.some(e => e.element === 'lightning')); }
  assert.equal(fight(id, 0).length, 0);
});
