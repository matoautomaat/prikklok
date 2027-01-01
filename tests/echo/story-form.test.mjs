// THE STORY FORM (web/sky/echo/rules/story_form.js): who still needs the key of the snow story meets 牛肉面 and his guards a little above the own level.
// The service decides it, a friend counts, the reward is that of the level he had, and with STORY.on false everything is as it was.
import { TROOPS } from '../../web/sky/places/bull_guard.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { STORY as THERE } from '../../supabase/functions/echo/rules/story_form.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { GIANT } from '../../web/sky/echo/rules/giants.js';
import { worthOf } from '../../web/sky/echo/rules/mood.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { questOf, questAt } from '../../web/sky/echo/rules/quests.js';
import { STORY, letsPass, levelFor, needsHere, needsKey, othersOf, standsAt, storyOf } from '../../web/sky/echo/rules/story_form.js';
import { createAggro } from '../../web/sky/combat/aggro.js';
import { createShown } from '../../web/sky/echo/peak_story.js';
import { makeCourse } from '../../web/sky/places/peak.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { load } from '../sky/tools/hunt-giants.mjs';

const T0 = 1760000000000, FULL = GIANT.ashyoke.level, C = makeCourse(), copy = o => JSON.parse(JSON.stringify(o));
const off = async f => { STORY.on = THERE.on = false; try { return await f(); } finally { STORY.on = THERE.on = true; } };
const world = () => {
  const G = { now: T0, db: memoryDb(), core: null }; G.core = createCore(G.db, undefined, async () => serverEngine);
  G.run = (staff, action, args = {}) => G.core.run({ staff, action, args: copy(args), now: G.now, roll: () => .4 });
  G.of = id => G.db.S.players[id];
  G.join = async (id, level, snow = null) => { await G.run(id, 'start', { species: 'porsela' }); await G.run(id, 'hero', { enter: true }); G.of(id).hero = Object.assign(heroOf({}), { level, wins: 9 }); if (snow) (G.of(id).tales ??= {}).snow = snow; };
  G.lair = async id => { await G.run(id, 'lair', { id: 'ashyoke' }); return G.run(id, 'hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: ['ashyoke'] }); };
  G.guards = (id, home) => G.run(id, 'hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: wildsAt(G.now, C.homes).filter(w => w.home === home).map(w => w.id) });
  return G;
};

const HORN = ['pk_horncamp', 'pk_horngate', ...TROOPS.map(t => t.id)]; // the guards of the road to the bull, and the knights of his town
test('the switch and the numbers are the same here and in the service', () => assert.deepEqual(copy(STORY), copy(THERE)));
test('from here on it is on, whatever the switch says', () => { STORY.on = THERE.on = true; });
test('the level: two above you, for who is low too, never above his own; with a friend that of the lowest who needs the key', () => {
  const need = level => ({ level, needs: true }), has = level => ({ level, needs: false });
  for (const [me, others, want] of [[need(22), [], 24], [need(24), [], 26], [need(5), [], 7], [need(1), [], 3], [need(16), [], 18], [need(41), [], 43], [need(60), [], 43], [has(22), [], 43], [has(60), [], 43],
    [need(24), [22], 24], [need(22), [24], 24], [has(43), [22], 35], [has(60), [22], 43], [need(40), [22], 32], [has(24), [22], 24]]) assert.equal(levelFor(43, me, others), want, JSON.stringify([me, others]));
});
test('who needs the key: nobody who holds it, has her with him or let her sing; also an old save without the story, and again when the ice is gone', () => {
  for (const s of [undefined, null, {}, { n: 3 }, 'x', { n: 1, e: 2, b: 2, until: T0 - 1 }]) assert.equal(needsKey(s, T0), true, JSON.stringify(s));
  for (const s of [{ key: 1 }, { e: 1 }, { e: 2, b: 2 }, { n: 1, until: T0 + 5 }]) assert.equal(needsKey(s, T0), false, JSON.stringify(s));
});
test('the service writes it on the ticket: Ashyoke and both homes of guards; with the key he is himself again, and his guards when the palace stands', async () => {
  const G = world(); await G.join('a', 22);
  const t = await G.lair('a'); assert.equal(t.setup.animals[0].level, 24); assert.equal(t.setup.animals[0].full, FULL);
  for (const [home, n] of [['pk_horncamp', 2], ['pk_horngate', 3]]) { const g = await G.guards('a', home); assert.equal(g.setup.animals.length, n); for (const w of g.setup.animals) { assert.equal(w.level, 24); assert.ok(w.story && w.full >= 37); } }
  G.of('a').tales = { snow: { key: 1 } }; G.now += 1000;
  assert.equal((await G.lair('a')).setup.animals[0].level, FULL, 'at once, also when the ticket before is a second old'); assert.ok(!(await G.lair('a')).setup.animals[0].story);
  const day = 86400000, levels = async () => (await Promise.all(HORN.map(h => G.guards('a', h)))).flatMap(t => t.setup.animals.map(w => w.level));
  for (const [what, snow, own] of [['the key in hand', { key: 1 }], ['walking out with her', { e: 1, el: 400, ea: G.now, t0: G.now }], ['she waits at home', { e: 2, t0: G.now }], ['both at home', { e: 2, b: 2, t0: G.now }], ['the palace stands', { n: 1, e: 2, b: 2, until: G.now + day }, true], ['the ice is gone', { n: 1, e: 2, b: 2, until: G.now - 1 }]]) {
    G.of('a').tales = { snow }; G.now += 1000; const l = await levels(); assert.equal(l.length, 23, what); assert.ok(l.every(n => (own ? n >= 36 : n === 24)), what + ': ' + l);
    const S = createShown({ state: { hero: { level: 22 }, tales: { snow } }, now: () => G.now }); assert.deepEqual(S.shown(wildsAt(G.now, C.homes)).filter(w => /horn/.test(w.home)).map(w => w.level).sort(), [...l].sort(), 'the page says the same: ' + what);
  }
});
test('the guards let you pass with the key and with her, and nobody else does; Ashyoke is not one of them', () => {
  const G = { home: 'pk_horngate', id: 'g' }, O = { home: 'pk_horncamp', id: 'o' };
  for (const [s, yes] of [[null, false], [{}, false], [{ key: 1 }, true], [{ e: 1 }, true], [{ e: 2 }, false], [{ n: 1, e: 2, b: 2, until: T0 + 5 }, false], [{ key: 1, until: T0 - 1 }, false]]) for (const w of [G, O]) assert.equal(letsPass(w, s, T0), yes, JSON.stringify(s));
  assert.equal(letsPass({ home: 'pk_crown2', id: 'x' }, { key: 1 }, T0), false); assert.equal(letsPass({ id: 'ashyoke', boss: 'ashyoke' }, { key: 1 }, T0), false); assert.equal(needsHere('ashyoke', { key: 1 }, T0), false); assert.equal(needsHere('pk_horngate', { key: 1 }, T0), true);
});
test('on the phone: a guard comes at somebody of level 5, but not while the key is in hand; the weapon does not point at it', async () => {
  const home = { id: 'pk_horngate', x: 0, z: 0, r: 3, fierce: true }, snow = {}, S = createShown({ state: { hero: { level: 5 }, tales: { snow } }, now: () => T0 }), o = { wild: { id: 'g', home: home.id, level: 41, temper: 'brave' }, home };
  const A = createAggro({ C: { start: { x: 500, z: 500 } }, p: { x: 0, y: 0, z: 0 }, wilds: () => null, hero: () => ({ level: 5, wins: 9 }), sees: () => true, lets: q => S.lets(q.wild) }); assert.equal(A.own(o), 'red'); snow.key = 1; assert.equal(A.own(o), 'yellow'); snow.key = 0; snow.e = 1; assert.equal(A.own(o), 'yellow'); snow.e = 2; assert.equal(A.own(o), 'red');
  const page = (await import('node:fs')).readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'); assert.match(page, /free: o => free\(o\) && !lets\(o\)/); assert.match(page, /!free\(o\) \|\| lets\(o\)/);
});
test('no other animal and no other giant changes', async () => {
  const w = { id: 'x', home: 'pk_crown2', species: 'inkra', level: 36 }; assert.deepEqual(storyOf(w, { level: 22, needs: true }, [], T0), w);
  const G = world(); await G.join('a', 22); await G.run('a', 'lair', { id: 'empress' }); const t = await G.run('a', 'hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: ['empress'] }); assert.equal(t.setup.animals[0].level, GIANT.empress.level);
});
test('together: each has the level of the lowest one who needs the key; it comes from the tickets of the service, and ends when that one has left', async () => {
  const G = world(); await G.join('a', 24); await G.join('b', 22); await G.join('c', 43, { key: 1 });
  assert.equal((await G.lair('a')).setup.animals[0].level, 26); G.now += 1000; assert.equal((await G.lair('b')).setup.animals[0].level, 24); G.now += 1000;
  assert.equal((await G.lair('a')).setup.animals[0].level, 24, 'the one who stood there first'); assert.equal((await G.lair('c')).setup.animals[0].level, 35, 'who only helps');
  const gb = await G.guards('b', 'pk_horngate'), ga = await G.guards('a', 'pk_horngate'); assert.deepEqual([...gb.setup.animals, ...ga.setup.animals].map(w => w.level), [24, 24, 24, 24, 24, 24]);
  G.now += STORY.stay; assert.equal((await G.lair('c')).setup.animals[0].level, FULL); assert.equal((await G.lair('a')).setup.animals[0].level, 26);
  assert.deepEqual(othersOf([{ id: 'ashyoke' }, { id: 'ashyoke', need: { level: 'x', at: T0 } }, { id: 'ashyoke', need: { level: -4, at: T0 } }, null], 'ashyoke', T0), []);
});
test('an animal whose visit is over is given because of a friend: with your own level, not with his', async () => {
  const G = world(); await G.join('a', 38); await G.join('b', 22); const l = wildsAt(G.now, C.homes).filter(w => w.home === 'pk_horncamp'); G.now = Math.min(...l.map(w => w.until)) - 2000; const ids = wildsAt(G.now, C.homes).filter(w => w.home === 'pk_horncamp').map(w => w.id), ask = id => G.run(id, 'hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids });
  await ask('b'); G.now += 6000; const t = await ask('a'); assert.ok(t.setup.animals.length); for (const w of t.setup.animals) { assert.equal(w.level, 30); assert.ok(w.full >= 37); }
});

// A whole fight of the program that plays well, recorded on the phone and played again by the service.
const R = await load();
async function play(G, id, { change = null, seeds = 12 } = {}) {
  let sent = null; const phone = { do: async (action, args) => { sent = args; return G.run(id, action, args); } }; // one phone for all tries: it knows what your spells kept from the last fight
  for (let seed = 1; seed <= seeds; seed++) {
    const a = await G.lair(id); if (change) change(a.setup); const g = C.guards.find(q => q.id === 'ashyoke'), s = lairSpot(g), d = Math.hypot(g.stand.x - s.x, g.stand.z - s.z), k = 9 / d;
    const p = Object.assign(newRunner('me'), { x: s.x + (g.stand.x - s.x) * k, z: s.z + (g.stand.z - s.z) * k, y: g.stand.y, yaw: g.stand.yaw, ground: true });
    const D = beginOpen(phone, { C, player: p, ticket: { hunt: a.hunt, at: a.at, setup: a.setup, charge: a.charge }, animals: [{ id: 'ashyoke', ...s }], at: G.now });
    const f = R.fight('ashyoke', 'good', { seed, given: D }); G.now += Math.ceil(f.seconds * 1000) + 500; if (f.result !== 'win') { await D.finish(); G.now += 61000; continue; }
    return { a, D, f, end: () => D.finish(), sent: () => sent };
  }
  assert.fail('never won');
}
test('a win in the story form: accepted by the service, paid for its own level, and it gives the key', async () => {
  const G = world(); await G.join('a', 22); const dust = G.of('a').hero.dust || 0, q = await play(G, 'a'); assert.equal(q.D.F.primary.level, 24); assert.equal(q.D.F.primary.story, true); assert.equal(q.D.F.primary.full, undefined);
  const out = await q.end(); assert.equal(out.won, true); assert.equal(out.key, 1); assert.equal(out.heroXP, worthOf({ level: 24, boss: 'ashyoke', mine: 22 })); assert.equal(out.core, Math.round(GIANT.ashyoke.core * 24 / FULL)); assert.ok(G.of('a').hero.dust > dust);
  assert.equal(needsKey(G.of('a').tales.snow, G.now), false); assert.equal((await G.lair('a')).setup.animals[0].level, FULL);
});
test('a phone that makes him weaker than the service said gets nothing', async () => {
  const G = world(); await G.join('a', 22); const q = await play(G, 'a', { change: s => { s.animals[0].level = 12; } }); const out = await q.end().catch(e => ({ refused: e.code })); assert.ok(!out.won && !out.key, JSON.stringify(out)); assert.equal(needsKey(G.of('a').tales?.snow, G.now), true);
});

test('what the page shows is what the service says: names, places, map and quest', async () => {
  const state = { started: true, hero: { level: 22 }, tales: {} }, store = { state, now: () => T0 }, S = createShown(store), wilds = wildsAt(T0, C.homes), horn = l => l.filter(w => /horn/.test(w.home));
  assert.equal(S.stands('ashyoke', FULL), 24); assert.deepEqual(horn(S.shown(wilds)).map(w => w.level), Array(23).fill(24)); assert.deepEqual(S.shown(wilds).filter(w => !/horn/.test(w.home)), wilds.filter(w => !/horn/.test(w.home))); assert.ok(horn(wilds).every(w => w.level >= 36), 'the list itself stays');
  assert.deepEqual(S.band({ key: 'horngate', band: [39, 41] }), [24, 24]); assert.deepEqual(S.band({ key: 'maze', band: [35, 37] }), [35, 37]); assert.ok(S.changes(['ashyoke']) && S.changes([horn(wilds)[0].id]) && !S.changes(['empress']));
  const sub = level => questAt(questOf('snow'), { s: { ...state, giants: {} }, now: T0, told: () => true, areas: [], level }).steps[1].sub; assert.equal(sub(22), null); assert.equal(sub(5), null);
  state.tales = { snow: { key: 1 } }; assert.equal(S.stands('ashyoke', FULL), FULL); assert.deepEqual(S.shown(wilds).map(w => w.level), wilds.map(w => (/horn/.test(w.home) ? 24 : w.level)));
  state.tales = { snow: { n: 1, e: 2, b: 2, until: T0 + 1000 } }; assert.deepEqual(S.shown(wilds), wilds);
});
test('STORY.on false: nobody and nothing is different', () => off(async () => {
  const G = world(); await G.join('a', 22); const t = await G.lair('a'); assert.equal(t.setup.animals[0].level, FULL); for (const k of ['full', 'story', 'need']) assert.ok(!(k in t.setup.animals[0]), k);
  for (const w of (await G.guards('a', 'pk_horngate')).setup.animals) assert.ok(w.level >= 39 && !w.full); assert.equal(standsAt('ashyoke', FULL, { hero: { level: 22 } }, T0), FULL);
  const S = createShown({ state: { hero: { level: 22 } }, now: () => T0 }), wilds = wildsAt(T0, C.homes); assert.deepEqual(S.shown(wilds), wilds); assert.deepEqual(S.band({ key: 'horngate', band: [39, 41] }), [39, 41]); assert.ok(!S.changes(['ashyoke']));
}));
test('a ticket from before the switch was turned stays playable', () => off(async () => {
  const w = { id: 'ashyoke', boss: 'ashyoke', species: 'ashyoke', level: 24, full: FULL, story: true, need: { level: 22, at: T0 } }; assert.deepEqual(storyOf(w, { level: 22, needs: true }, [], T0), { id: 'ashyoke', boss: 'ashyoke', species: 'ashyoke', level: FULL });
}));
