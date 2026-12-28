// What you improve about one spell: more uses that wait, faster, an added element. The service judges it, the fight reads it from stats.up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPELLS, CHARGE, classOf, NEEDS, GROUP, UP, judge, costOf, storeOf, needOf, topUp, elementsOf, upsOf, isSpell, isUltimate, bygone, freeOf, more, less } from '../../web/sky/echo/rules/spells.js';
import { PERSONS, heroOf, statsOf, changeHero, unlocked } from '../../web/sky/echo/rules/hero.js';
import { createCombat } from '../../web/sky/combat/rules.js';
const hero = o => Object.assign(heroOf({}), { level: 30, sovereign: true }, o), ids = Object.keys(SPELLS).map(Number);

test('nobody holds more than four of a medium one, three of the others; a basic one charges twice as fast at the most (the owner, 28-12-2026)', () => {
  for (const id of ids) { assert.ok(storeOf(id) + topUp(id, 'c') === (classOf(id) === 'medium' ? 4 : 3), id); assert.equal(statsOf(hero({ skills: [id, 16, 38, 1].filter((q, i, l) => l.indexOf(q) === i) })).up[id], undefined); }
  assert.equal(storeOf(1), 3); assert.equal(topUp(1, 'c'), 0); assert.deepEqual([0, 1, 2, 3, 4].map(n => needOf(1, 0, upsOf(hero({ tree: n ? { '1f': n } : {} }), [1])[1])), [26, 22.1, 18.7, 15.6, 13]); assert.equal(storeOf(39, upsOf(hero({ tree: { '39c': 3 } }), [39])[39]), 4); assert.equal(needOf(37, 0, upsOf(hero({ tree: { '37f': 3 } }), [37])[37]).toFixed(6), (CHARGE.ultimate.need * .7).toFixed(6));
});
test('invented wishes are refused, and each step costs one point', () => {
  const h = hero(), no = t => assert.notEqual(judge(h, t), '', JSON.stringify(t));
  for (const t of [{ '38c': 4 }, { '39c': 4 }, { '38c': 0 }, { '38c': -1 }, { '38c': 1.5 }, { '38c': '1' }, { '38f': 5 }, { '39f': 4 }, { '38e': 1 }, { '38e': 3 }, { '99c': 1 }, { '44c': 1 }, { '038c': 1 }, { '38x': 1 }, { '9e': 1 }, { '40e': 1 }, { 'c': 1 }, { '38cc': 1 }, { '__proto__c': 1 }]) no(t);
  no(Object.fromEntries(ids.map(id => [id + 'f', 3]))); assert.equal(judge(h, { '38c': 1, '38f': 4, '38e': 2, '39c': 3 }), ''); assert.equal(costOf(h, { '38c': 1, '38f': 4, '38e': 2, '39c': 3 }), 8);
  assert.equal(judge(hero({ level: 1, sovereign: false }), { '39c': 1 }), 'locked'); assert.ok(UP.test('8e') && !UP.test('08e'));
  const p = hero(); assert.throws(() => changeHero(p, { tree: { '38c': 9 } })); changeHero(p, { tree: { '38e': 2 } }); assert.deepEqual(statsOf(p).up[38] ?? { added: 'lightning' }, { added: 'lightning' });
});
function fight(id, el, level = 30) {
  const kind = NEEDS[id] ? GROUP[NEEDS[id]][0] : 'sword', h = hero({ level, tree: el ? { [id + 'e']: el } : {} }); h.gear = { weapon: kind + 2, ...(kind === 'sword' && { offhand: 'offhand1' }) }; h.skills = [id, ...[16, 38, 23, 1].filter(q => q !== id)].slice(0, 4);
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, stats: { ...statsOf(h), crit: 0 }, seed: 5, charge: { [id]: 1 }, floor: () => 0, enemies: [[0, 3], [1.4, 3.6]].map(([x, z], i) => ({ id: 'w' + i, species: 'mosso', level, x, y: 0, z, yaw: Math.PI, pack: 2 })) });
  if (id === 8) for (const e of F.enemies) e.rest = 999; // the rocks fall where they stood: here they stay there
  const seen = []; for (let i = 0; i < 700 && !F.result; i++) { F.step({ yaw: 0, skill: i === 2 ? id : 0, x: 0, z: 0, dodge: id === 19 && i % 50 === 40, attack: id === 42 && i > 30 && i % 20 === 0 }); for (const e of F.events) if (e.type === 'hit' && e.added) seen.push(e); } return seen;
}
for (const id of ids.filter(isSpell)) if (elementsOf(id).length ) test(`spell ${id}: the added element is on its blows, and the lightning finds a second one`, () => {
  for (const k of elementsOf(id)) { const l = fight(id, k === 'fire' ? 1 : 2); assert.ok(l.length && l.every(e => e.added === k && e.skill === id), k); if (k === 'lightning') assert.ok(l.some(e => e.element === 'lightning')); }
  assert.equal(fight(id, 0).length, 0);
});
test('who once bought more of an ultimate or a basic one loses no point and no use: the step is free again, the save stays valid, and nobody gets a fourth', () => {
  for (const id of ids.filter(q => isSpell(q) && classOf(q) !== 'medium')) for (const n of [1, 2, 3]) {
    const h = hero({ tree: { [id + 'c']: n, [id + 'f']: 2, hand: 1 } }), bare = hero({ tree: { [id + 'f']: 2, hand: 1 } }); assert.ok(bygone(id + 'c'));
    assert.equal(freeOf(h), freeOf(bare)); assert.equal(judge(h, h.tree), ''); assert.equal(judge(h, more(h, id + 'f')), ''); assert.equal(judge(h, less(h, 'hand')), '');
    assert.equal(storeOf(id, upsOf(h, [id])[id]), 3); assert.deepEqual(upsOf(h, [id]), upsOf(bare, [id]));
  }
  assert.ok(!bygone('39c') && bygone('38c') && !bygone('37f') && !bygone('hand') && !bygone('37')); for (const n of [0, 4, 1.5, '1', null]) assert.equal(judge(hero(), { '37c': n }), 'bad');
});
test('Mirror Self and Swift Cuts can be improved too', () => {
  const h = hero(); for (const id of [53, 55]) { assert.equal(topUp(id, 'c'), 0); assert.equal(judge(h, { [id + 'f']: 3 }), '', id); }
  assert.deepEqual(elementsOf(55), []); assert.equal(elementsOf(53).length, 2); assert.equal(judge(h, { '55e': 1 }), 'bad');
});
test('everybody keeps an own tree, own sets and own spells for every weapon; somebody new begins with what you had, and may use all of it', () => {
  const h = hero({ skills: [38, 39, 8, 16], tree: { 38: 2, '38c': 1, '16f': 2, hand: 1 } }); h.kits = { staff: [39, 38, 1, 8] };
  changeHero(h, { who: 'xin' }); assert.deepEqual(h.tree, { 38: 2, '38c': 1, '16f': 2, hand: 1 }); const was = JSON.stringify([h.skills, h.sets, h.kits, h.tree]), cost = costOf(h);
  changeHero(h, { who: 'bo' }); assert.deepEqual(h.tree, { 38: 2, '38c': 1, '16f': 2, hand: 1 }); assert.equal(costOf(h), cost); assert.ok([h.skills, ...h.sets, ...Object.values(h.kits)].flat().every(id => unlocked(h, id)));
  changeHero(h, { tree: { '38c': 1, '50f': 1 } }); changeHero(h, { kit: 'staff', skills: [39, 1, 16, 23] }); changeHero(h, { skills: [38, 1, 16, 23] }); const his = JSON.stringify([h.skills, h.tree]);
  changeHero(h, { who: 'xin' }); assert.equal(JSON.stringify([h.skills, h.sets, h.kits, h.tree]), was, 'as you left it');
  changeHero(h, { who: 'bo' }); assert.equal(JSON.stringify([h.skills, h.tree]), his);
});
test('whoever you are and whatever you hold: three spells you may use, one ultimate at most, and the wok needs no shield', () => {
  for (const who of [...Object.keys(PERSONS), 'own']) for (const kind of ['sword', 'greatsword', 'dual', 'katana', 'spear', 'staff', 'bow', 'hammer', 'gauntlets', 'book']) for (const level of [1, 5, 12, 30, 60]) for (const set of [[37, 40, 8, 47], [15, 38, 42, 50], [29, 52, 41, 21], [1, 38, 23, 16]]) {
    if (set.some(id => !unlocked({ level }, id))) continue; // no save holds what was never open
    const h = hero({ level, sovereign: false, who, skills: set }); h.gear = { weapon: kind + 2 }; const l = statsOf(h).skills;
    assert.equal(new Set(l).size, 3, `${who} ${kind} ${level} ${set}: ${l}`); assert.ok(l.every(id => unlocked(h, id)), `${who} ${kind} ${l}`); assert.ok(l.filter(id => SPELLS[id].class === 'ultimate').length < 2);
  }
  const h = hero({ who: 'bo', skills: [50, 1, 16, 23] }); h.gear = { weapon: 'staff2' }; assert.equal(statsOf(h).skills[0], 50);
});
