// FOOD on the screen: the page of an animal, the question before a feast, the mark on the map, and what growing brings that you can see.
import test from 'node:test';
import assert from 'node:assert/strict';
import { foodNews, foodPage, foundWords, markOf, nextFor, snacks } from '../../web/sky/echo/food.js';
import { SPECIES, FAMILIES } from '../../web/sky/echo/rules/species.js';
import { growthOf, nextStep, stepAt } from '../../web/sky/echo/rules/grow.js';
import { DISHES, FEASTS_AT, MEALS, emptyFood } from '../../web/sky/echo/rules/treasures.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { texts } from '../../web/sky/texts.js';

const C = makeCourse({}), state = (c, food = {}, more = {}) => ({ creatures: [c], bag: { shards: {}, dumplings: 0, ...emptyFood(), ...food }, meals: [], back: {}, temples: {}, tales: {}, ...more });
const one = (s, level, stage = 0) => ({ id: 'a', species: s.id, level, stage, xp: 0 }), words = h => h.replace(/<[^>]*>/g, ' ');

test('a feast is asked once and never given by a tap on something else', () => {
  for (const l of ['en', 'zh']) for (const s of SPECIES) {
    const t = texts(l), c = one(s, s.grows.level), with_ = state(c, { feasts: { [s.family]: 1 } }), page = foodPage(c, with_, t, { here: 'isles', C }), ask = foodPage(c, with_, t, { asks: true, here: 'isles', C });
    assert.match(page, /data-feast/); assert.ok(!/data-grow/.test(page), 'the first tap only asks'); assert.match(ask, /data-later/); assert.match(ask, /data-grow/);
    assert.ok(!/data-feast|data-grow/.test(foodPage(c, state(c), t, { asks: true, here: 'isles', C }).replace(/data-grown/g, '')), `${s.id}: without a feast there is nothing to press`);
    const other = Object.keys(FAMILIES).find(f => f !== s.family); assert.ok(!/data-feast|data-grow/.test(foodPage(c, state(c, { feasts: { [other]: 1 } }), t, { here: 'isles', C })), 'a feast of another family is not for it');
    assert.ok(!/data-feast/.test(foodPage(one(s, s.grows.level - 1), with_, t, { here: 'isles', C })), 'not ready yet'); assert.ok(!/undefined|NaN|\bnull\b/.test(words(page + ask)));
  }
});
test('the book always says where the next food is, in both languages', () => {
  for (const s of SPECIES) for (const level of [3, s.grows.level]) { const c = one(s, level), n = nextFor(c, state(c)); assert.ok(n, s.id); for (const l of ['en', 'zh']) { const w = words(foodPage(c, state(c), texts(l), { here: 'isles', C })); assert.match(w, l === 'zh' ? /[一-鿿]{4}/ : /[a-z]{4}/); assert.ok(!/undefined|\{|area\./.test(w), w); } }
  for (const m of MEALS.filter(q => q.feast)) for (const i of [0, 1]) assert.ok(m.hint?.[i]?.length > 3, m.id);
});
test('the mark on the map: only in this land, and at the real place', () => {
  const d = DISHES[0], f = { id: d.id, x: 5, z: 6 }; assert.equal(markOf({ id: d.id, land: 'isles' }, { finds: [f] }, 'isles'), f); assert.equal(markOf({ id: d.id, land: 'isles' }, { finds: [f] }, 'peak'), null); assert.equal(markOf(null, C, 'isles'), null);
  for (const m of MEALS.filter(q => (q.land || 'isles') === 'isles' && q.by?.temple)) assert.ok(markOf({ ...m, land: 'isles' }, C, 'isles'), m.id);
});
test('snacks: never more than you have, never more than the next level needs', () => {
  const s = SPECIES[0]; assert.equal(snacks(one(s, 5), { dumplings: 0 }), 0); assert.equal(snacks(one(s, 5), { dumplings: 1 }), 1); assert.ok(snacks(one(s, 5), { dumplings: 500 }) < 6); assert.equal(snacks(one(s, 30), { dumplings: 9 }), 0);
});
test('growing brings something you can see, step by step', () => {
  let was = growthOf({ level: 1, stage: 1 }); for (let l = 2; l <= 30; l++) { const g = growthOf({ level: l, stage: 1 }); for (const k of ['far', 'fast', 'lights']) assert.ok(g[k] >= was[k]); const more = JSON.stringify(g) !== JSON.stringify(was); assert.equal(!!stepAt(l - 1, l), more, 'what the page promises at level ' + l + ' is what comes'); was = g; }
  assert.equal(nextStep({ level: 30 }), null); assert.equal(growthOf({ level: 30, stage: 0 }).lights, 0);
});
test('what you found is said in one line', () => {
  const t = texts('en'), said = [], ui = { say: s => said.push(s) }; assert.equal(foodNews({}, ui, t), false); assert.equal(foodNews({ meal: [{ id: 'x', dishes: { tide: 2 }, feasts: { ember: 1 }, dumplings: 3 }] }, ui, t), true); assert.equal(said.length, 1); assert.match(said[0], /Lotus soup ×2/); assert.match(said[0], /3 snacks/);
  assert.equal(foundWords([DISHES[0].id, FEASTS_AT[0].id, 'f_meadow1'], t).length, 2);
});
