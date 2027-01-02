// Everybody may use every spell. A character has an element and three spells that are his own colour in his hands (PERSONS, combat/own_colour.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { AFFINITY, PERSONS, changeHero, gain, heroOf, mayUse, ownerOf, setFor, statsOf, unlockAt, unlocked } from '../../web/sky/echo/rules/hero.js';
import { BECOMES, CLASSES, SPELLS, STARTER_SETS, classOf } from '../../web/sky/echo/rules/spells.js';
import { SKILLS } from '../../web/sky/combat/rt_skills.js';
import { dye, dyeOf, hueOf, inkOf, rampOf } from '../../web/sky/combat/own_colour.js';
import { skillArt } from '../../web/sky/combat/glyph.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { force } from './tools/own-force.mjs';
import { mayUse as pageMay, signOf, wordOf, whoOf, personCard } from '../../web/sky/echo/own_spells.js';

const ALL = Object.keys(SPELLS).map(Number), WHO = [...Object.keys(PERSONS), 'own'], at = (level, who, extra) => ({ ...heroOf({}), level, ...(who && { who }), ...extra });
const code = c => e => e.code === c, ults = l => l.filter(id => classOf(id) === 'ultimate').length;

test('one table: five people, one spell of every class, nobody shares, the element is their own', () => {
  const ids = Object.values(PERSONS).flatMap(q => q.spells); assert.equal(new Set(ids).size, 15);
  for (const q of Object.values(PERSONS)) q.spells.forEach((id, i) => assert.equal(classOf(id), CLASSES[i], 'spell ' + id));
  for (const id of [49, 53, 1, 16, 23, 19]) assert.equal(ownerOf(id), null);
  assert.deepEqual(Object.fromEntries(Object.entries(PERSONS).map(([k, q]) => [k, q.spells])), { lan: [42, 20, 47], asami: [25, 52, 48], xin: [38, 39, 8], bo: [50, 41, 40], masker: [15, 43, 37] });
});
test('every person, every level, every old number: always four different ones you own and may use, no extra ultimate', () => {
  const old = [...Object.keys(BECOMES).map(Number), ...ALL], sets = [...STARTER_SETS, ...old.map((_, i) => [0, 1, 2, 3].map(k => old[(i + k * 7) % old.length])), [37, 40, 8, 47], [15, 38, 42, 50], [44, 5, 34, 36]];
  for (const who of WHO) for (let level = 1; level <= 60; level++) for (const set of sets) {
    if (set.some(id => SPELLS[id] && !unlocked(at(level), id))) continue; // no save holds what was never open
    const h = at(level, who, { skills: set }), l = setFor(h), plain = setFor(at(level, null, { skills: set }));
    assert.equal(l.length, 4, `${who} ${level} ${set}`); assert.equal(new Set(l).size, 4, `${who} ${level} ${set} -> ${l}`);
    for (const id of l) assert.ok(unlocked(h, id), `${who} ${level} may not have ${id}`);
    assert.ok(ults(l) <= Math.max(ults(plain), 0)); plain.forEach((id, i) => { if (mayUse(who, id)) assert.equal(l[i], id, 'what is free stays in its place'); });
  }
});
test('you become somebody else: his own three are in the bar to start with, what you chose yourself stays, and going back gives your old bar', () => {
  const h = at(20, null, { skills: [42, 20, 47, 1] }); changeHero(h, { who: 'lan' }); assert.deepEqual(h.skills, [42, 20, 47, 1]);
  h.uses = { 42: 30 }; changeHero(h, { save: 1 }); changeHero(h, { who: 'xin' }); assert.deepEqual(h.skills, [38, 39, 8, 1]);
  changeHero(h, { skills: [42, 52, 47, 1] }); changeHero(h, { who: 'lan' }); assert.deepEqual(h.skills, [42, 20, 47, 1]); assert.equal(h.uses[42], 30);
  changeHero(h, { who: 'xin' }); assert.deepEqual(h.skills, [42, 52, 47, 1], 'the spells of others that he chose are still there');
  const low = at(4, 'xin', { skills: [38, 1, 23, 16] }); changeHero(low, { who: 'lan' }); assert.equal(ults(low.skills), 0, 'nothing that is not open yet'); assert.equal(new Set(low.skills).size, 4);
  assert.deepEqual(JSON.parse(JSON.stringify(h)).per, h.per);
});
test('level 1 is right for everybody', () => { for (const who of WHO) { const h = heroOf({}); changeHero(h, { who }); assert.ok([h.skills, ...h.sets].every(s => s.length === 4 && new Set(s).size === 4 && s.every(id => unlocked(h, id))), who); } });
test('everybody may choose every spell, at the level it opens, and never before', () => {
  for (const who of WHO) for (const id of ALL) {
    const level = unlockAt(id), rest = [1, 16, 23, 21].filter(q => q !== id).slice(0, 3), h = at(Math.max(level, 5), who); if (SPELLS[id].gear || id === 21 || id === 29) continue; // these ask for a weapon, not for a person
    changeHero(h, { skills: [id, ...rest] }); assert.equal(h.skills[0], id, who + ' ' + id);
    if (level > 5) assert.throws(() => changeHero(at(level - 1, who), { skills: [id, ...rest] }), code('locked'), who + ' too early ' + id);
  }
  for (const bad of ['', 'noor', 'toString', null, 7]) assert.throws(() => changeHero(at(60, 'asami'), { who: bad }), code('bad'));
  const lists = WHO.map(who => { const h = heroOf({}); changeHero(h, { who }); return gain(h, 5000).opened; }); for (const l of lists) assert.deepEqual(l, lists[0], 'a level opens the same for everybody');
});
test('everybody casts every one of the fifteen, whatever he holds in his other hand', () => {
  for (const who of WHO) for (const id of Object.values(PERSONS).flatMap(q => q.spells)) {
    const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, ground: true }, enemies: [{ id: 'a', species: 'inkra', x: 0, y: 0, z: 3, level: 5 }], stats: { ...statsOf(at(60, who)), who, shield: false, skills: [id, 1, 16, 23] }, seed: 3 }); F.hero.charge[id] = 999; let ok = false;
    for (let i = 0; i < 12; i++) { F.step(i === 2 ? { skill: id } : {}); ok ||= F.events.some(e => e.type === 'cast' && e.skill === id) || F.hero.action?.skill === id; } assert.ok(ok, who + ' casts ' + id);
  }
});
test('the own three have the colour of who casts them, everybody else the plain one, and the two are far apart', () => {
  const rgb = v => [v >> 16 & 255, v >> 8 & 255, v & 255], far = (a, b) => Math.hypot(...rgb(a).map((q, i) => q - rgb(b)[i])), num = h => parseInt(h.slice(1), 16);
  for (const [who, q] of Object.entries(PERSONS)) for (const id of q.spells) {
    const mine = hueOf(who, id), plain = hueOf('own', id); assert.ok(far(num(mine), num(plain)) > 60, `${who} ${id} ${mine} ${plain}`); for (const other of WHO) if (other !== who) assert.equal(hueOf(other, id), plain);
    assert.equal(hueOf(undefined, id), plain, 'an old save without a person'); assert.equal(inkOf(who, id), num(mine)); assert.ok(skillArt(SKILLS[id], who).includes(mine) && skillArt(SKILLS[id], 'own').includes(plain));
    assert.equal(dyeOf(who, id).length, 5); assert.equal(rampOf('own', id).length, 5); assert.notEqual(dyeOf(who, id), dyeOf('own', id));
  }
  for (const id of [1, 16, 49, 53]) for (const who of WHO) { assert.equal(dyeOf(who, id), null); assert.equal(hueOf(who, id), null); }
  const purple = dyeOf('masker', 37); assert.equal(dye(null, 0xffb030), 0xffb030); const [r, g, b] = rgb(dye(purple, 0xffb030)); assert.ok(b > r && r > g, 'gold becomes purple'); assert.equal(dye(purple, 0x8a8480), 0x8a8480, 'dust stays dust');
});
test('your own element hits 15 % harder as a spell, a blow of the weapon does not', () => {
  const dealt = (who, element, skill) => { const F = createCombat({ player: { x: 0, y: 0, z: 0 }, enemies: [{ id: 'a', level: 30, x: 1, y: 0, z: 0, hp: 9e6, max: 9e6 }], stats: { ...statsOf(at(30, who)), crit: 0 }, seed: 3 }), e = F.enemies[0], was = e.hp; hit(F, e, 100, element, skill, { secondary: true }); return was - e.hp; };
  for (const [who, q] of Object.entries(PERSONS)) for (const el of ['fire', 'wind', 'water', 'ice', 'physical', 'gravity', 'shadow', 'light', 'lightning']) {
    assert.ok(Math.abs(dealt(who, el, 16) / dealt('own', el, 16) - (q.of.includes(el) || q.spells.includes(16) ? 1 + AFFINITY : 1)) < .012, who + ' ' + el); assert.equal(dealt(who, el, 0), dealt('own', el, 0));
  }
});
// Before level 10 not everybody has an own ultimate; the place would be filled by one that is weaker than a good basic spell. Everybody may choose
// everything now, so there the strongest three of each are compared (node tests/sky/tools/own-force.mjs 6 best).
const EARLY = { 5: { lan: [42, 15, 39, 16], asami: [38, 42, 15, 16], xin: [38, 15, 42, 16], bo: [38, 15, 42, 16], masker: [15, 38, 42, 16] },
  8: { lan: [42, 15, 39, 16], asami: [16, 38, 15, 1], xin: [38, 42, 15, 16], bo: [50, 42, 39, 16], masker: [15, 39, 42, 16] } };
test('nobody is much stronger than somebody else: a simple player, one giant and three animals together', () => {
  for (const level of [1, 5, 8, 12, 20]) {
    // six rhythms: it casts only when no blow is on its way at the very moment it looks, so one rhythm measures itself (xin 99 to 110 with the same rules)
    const all = Object.keys(PERSONS).map(who => { let s = 0; for (const many of [false, true]) for (let i = 1; i <= 12 /* PLAIN: twice as many, six swing too much */; i++) s += force(who, level, many, i * 7919, false, false, EARLY[level]?.[who], false, [.19, .21, .23, .25, .27, .31][i % 6]).sum; return s; }), mean = all.reduce((a, b) => a + b) / 5;
    all.forEach((s, i) => assert.ok(Math.abs(s / mean - 1) < (level === 1 ? .13 : .1) /* 30 fights each instead of 6: xin at level 1 is 110 without and 111 with the first leap (rt_reach.js) */, `${Object.keys(PERSONS)[i]} at ${level}: ${(100 * s / mean).toFixed(0)}`));
  }
});
test('your own three count as yours, whatever they are made of; nobody needs a shield to throw one', () => {
  const lan = statsOf(at(30, 'lan')); assert.ok(lan.affinity.own[47] >= 1); assert.equal(statsOf(at(30, 'own')).affinity, undefined); assert.equal(statsOf(at(30)).who, undefined);
  const cast = who => { const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, ground: true }, enemies: [{ id: 'a', species: 'inkra', x: 0, y: 0, z: 4, level: 5 }], stats: { ...statsOf(at(30)), who, shield: false, skills: [50, 1, 16, 23] }, seed: 3 }); F.hero.charge[50] = 999; let ok = false; for (let i = 0; i < 40; i++) { F.step(i === 2 ? { skill: 50 } : {}); ok ||= F.fields.some(f => f.kind2 === 'shield'); } return ok; };
  assert.equal(cast('bo'), true); assert.equal(cast('lan'), true);
});
test('what the pages ask', () => {
  assert.equal(whoOf({ who: 'lan', own: {} }), 'own'); assert.equal(whoOf({ who: 'masker', own: {} }), 'masker');
  assert.equal(wordOf(25), "Asami's own colour"); assert.equal(wordOf(25, true), '朝美的专属颜色'); assert.equal(wordOf(1), ''); assert.equal(signOf(1), ''); assert.match(signOf(37), /svg/);
  assert.ok(pageMay({ who: 'bo' }, 50) && pageMay({ who: 'lan' }, 50) && pageMay({ who: 'lan' }, 53));
  for (const who of WHO) for (const zh of [false, true]) { const s = personCard(who === 'own' ? { who: 'bo', own: {} } : { who }, { zh, level: 1, art: () => '<svg/>', name: id => SKILLS[id].name }); assert.ok(!/undefined|NaN/.test(s)); assert.equal((s.match(/<li/g) || []).length, who === 'own' ? 0 : 3); }
});
