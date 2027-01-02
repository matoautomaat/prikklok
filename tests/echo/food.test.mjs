// ECHO ISLES: what animals eat, where it comes from, and that nobody gets it twice or without end (web/sky/echo/rules/treasures.js).
//   node --test tests/echo/food.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { SPECIES, BY_ID, FAMILIES } from '../../web/sky/echo/rules/species.js';
import { xpFor } from '../../web/sky/echo/rules/grow.js';
import { TRAINER } from '../../web/sky/echo/rules/temples.js';
import { TALE } from '../../web/sky/echo/rules/tales.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { GIANTS, GIANT } from '../../web/sky/echo/rules/giants.js';
import * as WORLD from '../../web/sky/echo/rules/homes.js';
import * as F from '../../web/sky/echo/rules/treasures.js';

const T0 = 1.76e12, FAM = Object.keys(FAMILIES), H = 36e5;
const hidden = [...F.DISHES.map(d => ({ id: d.id, area: 'meadow', kind: 'dish' })), ...F.FEASTS_AT.map(d => ({ id: d.id, area: 'meadow', kind: 'feast' }))];
const world = { ...WORLD, FINDS: [...WORLD.FINDS, ...hidden, { id: 'old_dumpling', area: 'camp', kind: 'dumpling' }, { id: 'a_chest', area: 'camp', kind: 'chest' }] };
function game() {
  const db = memoryDb(), core = createCore(db, world); let now = T0, k = 0;
  const g = { db, wait: ms => { now += ms; }, now: () => now, run: (action, args = {}) => core.run({ staff: 1, name: 'A', action, args: { rid: `rid${k++}`, ...args }, now: now += 1000, roll: () => 0.5 }) };
  return g;
}
const edit = async (g, f) => g.db.tx(1, async t => { const p = await t.player(), list = await t.creatures(); await f(p, list); await t.savePlayer(p); for (const c of list) await t.saveCreature(c); });
const begin = async species => { const g = game(), a = await g.run('start', { species }); return Object.assign(g, { id: a.creature.id }); };

test('the table: every temple, story, place and family in it is there, and every kind of animal can get a feast', () => {
  const places = Object.values(LANDS).flatMap(l => l.DISCOVER ?? []).map(d => d.id).concat((WORLD.DISCOVER ?? []).map(d => d.id));
  for (const m of F.MEALS) {
    if (m.by.temple) assert.ok(TRAINER[m.by.temple], m.id); else if (m.by.tale) assert.equal(TALE[m.by.tale].steps.length, m.by.steps, m.id); else assert.ok(places.includes(m.by.find), `${m.id}: ${m.by.find}`);
    if (m.feast) { assert.ok(m.feast === 'first' || FAMILIES[m.feast], m.id); assert.match(m.hint[1], /[\u4e00-\u9fff]/); }
  }
  assert.equal(new Set(F.MEALS.map(m => m.id)).size, F.MEALS.length); assert.equal(new Set(hidden.map(d => d.id)).size, hidden.length);
  for (const f of FAM) {
    const kinds = SPECIES.filter(s => s.family === f && s.grows).length, feasts = [...F.MEALS, ...F.FEASTS_AT.map(d => ({ feast: d.family }))].filter(m => m.feast === f).length;
    assert.ok(feasts >= kinds, `${f}: ${feasts} feasts for ${kinds} kinds`);
    assert.ok(F.SPRINGS.filter(id => F.familyAt(id) === f).length === 1, `${f}: one spot that fills again`);
    assert.ok(TRAINER[F.FEAST_AGAIN[f]]?.rank === 'hard', `${f}: a peaceful way to one more`); assert.ok(GIANTS.some(g => g.family === f) || f === 'bloom');
    assert.ok(F.DISH[f].length === 2 && F.FEAST[f].length === 2);
  }
});

test('a tap on the snacks: just enough for the next level, the button says it, and the service takes no more whatever it is asked', async () => {
  const { snacks } = await import('../../web/sky/echo/food.js'), { snacksFor, xpFor } = await import('../../web/sky/echo/rules/grow.js'), { MAX_LEVEL } = await import('../../web/sky/echo/rules/species.js');
  for (let level = 1; level < MAX_LEVEL; level++) for (const xp of [0, 1, xpFor(level) - 27, xpFor(level) - 26, xpFor(level) - 1]) if (xp >= 0) { const n = snacksFor({ level, xp }); assert.ok(n <= 50 && xp + n * 26 >= xpFor(level) && (n === 1 || xp + (n - 1) * 26 < xpFor(level)), `${level} ${xp}: ${n}`); }
  const g = await begin('bambas'); let c; for (const ask of ['page', 50]) { await edit(g, (p, l) => { c = l.find(q => q.id === g.id); c.level = 12; c.xp = 30; p.bag.dumplings = 50; }); const n = snacks(c, { dumplings: 50 }), a = await g.run('feed', { id: g.id, n: ask === 'page' ? n : ask }); assert.equal(n, snacksFor({ level: 12, xp: 30 })); assert.equal(a.bag.dumplings, 50 - n); assert.equal(a.creatures[0].level, 13); }
  assert.equal(snacks({ level: 12, xp: 30 }, { dumplings: 2 }), 2, 'fewer than it needs: what there is'); assert.equal(snacks({ level: MAX_LEVEL, xp: 0 }, { dumplings: 9 }), 0);
});

test('a dish does much for its own family and something for the others; a snack stays a snack', async () => {
  const g = await begin('bambas'); await edit(g, p => { assert.equal(p.bag.dishes.bloom, 1, 'the first one is a present'); p.bag.dishes.tide = 1; });
  const loved = await g.run('feed', { id: g.id, dish: 'bloom' }); assert.deepEqual([loved.xp[0].n, loved.loved, loved.bag.dishes.bloom], [F.DISH_XP, true, 0]);
  const other = await g.run('feed', { id: g.id, dish: 'tide' }); assert.deepEqual([other.xp[0].n, other.loved], [F.DISH_OTHER, false]);
  assert.equal((await g.run('feed', { id: g.id })).xp[0].n, 26); // what a page of before sends
  await assert.rejects(g.run('feed', { id: g.id, dish: 'bloom' }), { code: 'no_dumplings' });
  for (const dish of ['constructor', '__proto__', 3, null, 'soup']) await assert.rejects(g.run('feed', { id: g.id, dish }), { code: 'bad' });
  await assert.rejects(g.run('feed', { id: g.id, dish: 'bloom', n: 5 }), { code: 'bad' });
});

test('evolving takes the level and one feast of the right family, and only then the feast is gone', async () => {
  const g = await begin('vonkel'); await edit(g, p => { p.bag.feasts.ember = 1; p.bag.feasts.tide = 1; });
  await assert.rejects(g.run('grow', { id: g.id }), { code: 'not_ready' });
  await edit(g, (p, l) => { l[0].level = 10; p.bag.feasts.ember = 0; }); await assert.rejects(g.run('grow', { id: g.id }), { code: 'no_feast' });
  await edit(g, p => { p.bag.feasts.ember = 1; }); const a = await g.run('grow', { id: g.id, rid: 'once' });
  assert.deepEqual([a.creature.stage, a.bag.feasts.ember, a.bag.feasts.tide], [1, 0, 1]);
  assert.equal((await g.run('grow', { id: g.id, rid: 'once' })).bag.feasts.ember, 0); await assert.rejects(g.run('grow', { id: g.id }), { code: 'not_ready' });
});

test('what is hidden is there once, a spring fills again after 20 hours, and old dumplings give nothing', async () => {
  const g = await begin('bambas'), spring = F.SPRINGS[0], once = F.DISHES.find(d => !F.SPRINGS.includes(d.id)).id, feast = F.FEASTS_AT[0].id, all = [spring, once, feast, 'a_chest', 'old_dumpling'];
  const a = await g.run('gather', { ids: all }); assert.deepEqual(a.found.map(f => f.id), [spring, once, feast, 'a_chest']); assert.equal(a.found[3].dumplings, 4);
  assert.ok(Number.isFinite(JSON.parse(JSON.stringify(a.back))[once]), 'a number that a page can read');
  g.wait(19 * H); assert.equal((await g.run('gather', { ids: all })).found.length, 0);
  g.wait(1.1 * H); assert.deepEqual((await g.run('gather', { ids: all })).found.map(f => f.id), [spring]);
  g.wait(400 * 24 * H); await g.run('hello'); assert.deepEqual((await g.run('gather', { ids: all })).found.map(f => f.id), [spring]); // staying away costs nothing and brings no pile
});

test('what is done gives its meal once; the first one is for the friend you began with', async () => {
  for (const f of [p => p.treasures.push(F.TREASURES[0].id), p => { p.temples['grove.easy'] = { n: 1, at: 1 }; }, p => { p.tales.frog = 1; }]) { const h = await begin('vonkel'); assert.equal((await h.run('rest')).meal, undefined); await edit(h, f); assert.deepEqual((await h.run('rest')).meal, [{ id: 'first', dishes: { ember: 3 }, feasts: { ember: 1 } }], 'whichever comes first'); assert.equal((await h.run('rest')).meal, undefined); }
  const g = await begin('porsela'); await edit(g, p => { p.temples['meadow.easy'] = { n: 1, at: 1 }; p.tales.sea = 2; });
  const a = await g.run('rest'); assert.deepEqual(a.meal, [{ id: 'first', dishes: { tide: 3 }, feasts: { tide: 1 } }]);
  assert.equal((await g.run('rest')).meal, undefined); await edit(g, p => { p.tales.sea = 3; });
  assert.deepEqual((await g.run('rest')).meal, [{ id: 'tsea', dumplings: 4, feasts: { tide: 1 } }]); assert.equal((await g.run('hello')).bag.feasts.tide, 2);
});

test('one more feast of a family: once in 20 hours, whichever way', () => {
  const p = {}; assert.deepEqual(F.feastAgain(p, 'tide', T0), { feasts: { tide: 1 } }); assert.equal(F.feastAgain(p, 'tide', T0 + 19 * H), null);
  assert.ok(F.feastAgain(p, 'ember', T0)); assert.ok(F.feastAgain(p, 'tide', T0 + 20 * H)); assert.equal(F.feastAgain(p, undefined, T0), null); assert.equal(F.feastAgain(p, 'constructor', T0), null);
  assert.ok(GIANT.nian.family);
});

test('a save of before: levels, snacks and grown animals stay, star pieces and what is done become feasts, once', async () => {
  const g = await begin('bambas');
  await edit(g, (p, l) => { delete p.bag.dishes; delete p.bag.feasts; delete p.meals; delete p.feastAt; p.bag.dumplings = 120; p.bag.shards = { ...p.bag.shards, ember: 40, tide: 17 }; p.temples['meadow.hard'] = { n: 2, at: 1 }; p.tales.apple = 4; l[0].level = 14; l[0].stage = 1; });
  const a = await g.run('hello'); assert.deepEqual([a.bag.feasts.ember, a.bag.feasts.tide, a.bag.feasts.storm, a.bag.feasts.bloom], [2, 0, 1, 2]);
  assert.deepEqual([a.bag.dumplings, a.bag.shards.ember, a.creatures[0].level, a.creatures[0].stage], [129, 40, 14, 1]); assert.deepEqual(a.present.feasts, { ember: 2, storm: 1, bloom: 2 }, 'the story, and the first one for the friend you began with'); assert.deepEqual([a.present.dishes, a.bag.dishes.tide], [{ tide: 2 }, 2], 'seventeen pieces are not lost: two dishes');
  const b = await g.run('hello'); assert.equal(b.present, undefined); assert.deepEqual(b.bag, a.bag); assert.equal((await g.run('rest')).meal, undefined);
});

test('one snack for each piece that is left below six: once, told in the same line, never above what the bag holds', async () => {
  const before = (p, n, shards) => { delete p.bag.dishes; delete p.bag.feasts; delete p.meals; delete p.feastAt; delete p.present; p.bag.dumplings = n; p.bag.shards = { ember: 0, bloom: 0, stone: 0, storm: 0, tide: 0, dusk: 0, ...shards }; };
  assert.equal(F.oldSnacks({ ember: 41, bloom: 18, stone: 17, storm: 6, tide: 5 }), 15); assert.equal(F.oldSnacks(undefined), 0);
  let g = await begin('bambas'); await edit(g, p => before(p, 23, { tide: 5, stone: 17 })); let a = await g.run('hello'); assert.equal(a.bag.dumplings, 33); assert.deepEqual([a.present.dumplings, a.present.dishes], [10, { stone: 2 }]);
  a = await g.run('hello'); assert.equal(a.bag.dumplings, 33); assert.equal(a.present, undefined);
  await edit(g, p => { p.bag.shards.dusk = 5; }); a = await g.run('hello'); assert.equal(a.bag.dumplings, 33, 'back to the old version, five pieces more, and forward again: not twice'); assert.equal(a.present, undefined);
  g = await begin('bambas'); await edit(g, p => before(p, 4, { storm: 2 })); a = await g.run('hello'); assert.deepEqual([a.bag.dumplings, a.present.dumplings], [6, 2], 'told also when that is all');
  for (const [had, now, told] of [[296, 299, 3], [299, 299, undefined], [310, 310, undefined]]) { g = await begin('bambas'); await edit(g, p => before(p, had, { tide: 5, ember: 18 })); a = await g.run('hello'); assert.deepEqual([a.bag.dumplings, a.present.dumplings], [now, told], `${had}`); }
});
test('the food that is in the world once is more than all twenty kinds need to be old enough', () => {
  let need = 0; for (const s of SPECIES) if (s.grows) for (let l = 3; l < s.grows.level; l++) need += xpFor(l);
  const dishes = F.DISHES.length + F.MEALS.reduce((n, m) => n + (m.dishes | 0), 0); assert.ok(dishes * F.DISH_XP + F.MEALS.reduce((n, m) => n + (m.snacks | 0), 0) * 26 > need / 2, 'the dishes alone carry half of it');
  assert.ok(BY_ID.bambas.grows.shards === undefined);
});
