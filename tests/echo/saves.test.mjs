// Saves from before the wild hunts: the hero's story, old recordings and old lantern fights. Every save here is made up.
//   node --test tests/echo/saves.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../supabase/functions/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { heroOf, nextXP, reward, mendHero, befriended, titleOf, changeHero, unlocked } from '../../supabase/functions/echo/rules/hero.js';
import { STARS, hasStar, isFull, starsOf, withStars } from '../../supabase/functions/echo/rules/catch.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { createTape } from '../../web/sky/combat/profile_codec.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner } from '../../web/sky/sim.js';

const C = makeCourse(), NOW = 1760000000000, code = c => e => { assert.equal(e.code, c, e.stack); return true; };
const count = (l, k) => l.filter(q => q === k).length, clone = o => JSON.parse(JSON.stringify(o));
const tape = () => { const t = createTape(); t.push({}); return t.encode(); };

async function world(engine = serverEngine) {
  const G = { now: NOW, db: memoryDb(), roll: .1, state: emptyState(), n: 0 };
  const core = createCore(G.db, undefined, async () => engine, { turns: true });
  G.raw = (action, args = {}, staff = 'me') => { G.now += 200; return core.run({ staff, action, args: clone(args), now: G.now, roll: G.roll }); };
  G.do = async (action, args = {}, staff = 'me') => { const a = await G.raw(action, { rid: 'saves-' + ++G.n, ...args }, staff); if (staff === 'me') G.state = applyAnswer(G.state, a); return a; };
  G.me = () => G.db.S.players.me; // the save itself: a test may put an old one in its place
  G.fight = id => G.db.S.fights[id];
  for (const who of ['me', 'you']) { await G.do('start', { species: 'porsela' }, who); await G.do('hero', { enter: true }, who); }
  return G;
}
// a hero as he was saved before 24-12-2026
function old(quest, titan, extra = {}) {
  const h = heroOf({}); delete h.friends;
  Object.assign(h, { quest, level: 31, xp: 40, dust: 77, wins: 9, catches: 4, bosses: { raijin: quest ? 1 : 0, sovereign: quest > 1 ? 1 : 0 } });
  if (quest > 1) { h.bag.push('celestial'); h.found.push('celestial'); }
  if (quest > 2) h.sovereign = true;
  if (titan === 'bag') { h.bag.push('titan'); h.found.push('titan'); }
  if (titan === 'worn') { h.bag.push('titan'); h.found.push('titan'); h.gear.chest = 'titan'; }
  if (titan === 'worn, not in the bag') { h.found.push('titan'); h.gear.chest = 'titan'; }
  if (titan === 'spent') h.found.push('titan');
  return Object.assign(h, extra);
}
const animal = (G, skip = []) => { const w = wildsAt(G.now, C.homes).find(q => q.area === 'meadow' && BY_ID[q.species].rarity === 'common' && !G.me().gone.includes(q.id) && !skip.includes(q.id)), { x, y, z } = C.homes.find(h => h.id === w.home); return { id: w.id, x, y, z, yaw: 0 }; };
const stand = e => ({ ...clone(newRunner('me')), x: e.x, y: e.y, z: e.z + 1.8, yaw: Math.PI, ground: true });
const LAIR = { x: 54, y: 2.4, z: -20, yaw: 0 };
const begin = (G, e, more = {}) => G.do('hunt', { land: 'isles', version: HUNT_VERSION, map: C.seed, player: stand(e), enemies: [e], ...more });
const boss = (G, id) => begin(G, { ...LAIR, id, boss: id });
const winner = { ...serverEngine, replay: async () => ({ result: 'win', casts: [], reactions: [], phase: 1 }) }; // whoever comes back has won: these tests are about what the save does with it

// ------------------------------------------------------------------------------------------------ the story
test('Raijin 0 to 1, the Sovereign 1 to 3 in one go: everything once, and again gives nothing of it', () => {
  const h = heroOf({}), win = b => reward(h, { boss: b, level: 20, casts: [], reactions: [] }, () => .25);
  assert.ok(!win('sovereign').crown); assert.equal(h.quest, 0, 'not without Raijin'); h.bosses = {}; h.bag = h.bag.filter(k => k !== 'celestial'); h.found = h.bag.slice();
  assert.equal(win('raijin').loot, 'thunder'); assert.equal(h.quest, 1); assert.ok(!h.sovereign && !unlocked(h, 33));
  const dust = h.dust, a = win('sovereign');
  assert.ok(a.crown); assert.equal(a.loot, 'celestial'); assert.equal(h.quest, 3); assert.ok(h.sovereign && !h.form); assert.equal(h.dust, dust);
  for (let i = 27; i <= 37; i++) assert.ok(unlocked(h, i), 'skill ' + i);
  const b = win('sovereign'); assert.ok(!b.crown); win('raijin'); befriended(h);
  assert.equal(h.quest, 3); for (const l of [h.bag, h.found]) for (const k of ['titan', 'celestial']) assert.equal(count(l, k), 1, k);
});

test('the Sovereign with an armour from before: worn, in the bag or used up, never a second one and no dust', () => {
  for (const [how, bag] of [['bag', 1], ['worn', 1], ['worn, not in the bag', 1], ['spent', 0]]) {
    const h = old(1, how), before = h.dust; reward(h, { boss: 'sovereign', level: 1, casts: [], reactions: [] }, () => .25);
    assert.equal(h.quest, 3, how); assert.equal(count(h.bag, 'titan'), bag, how); assert.equal(count(h.found, 'titan'), 1, how); assert.equal(h.dust, before, how);
  }
});

for (const v of [undefined, 2]) test(`old saves, version ${v}: stage 2 is mended and stored, the others stay as they are`, async () => {
  for (const quest of [0, 1, 2, 3]) for (const titan of ['never', 'bag', 'worn', 'worn, not in the bag', 'spent']) {
    const G = await world(), where = `stage ${quest}, armour ${titan}`, h = old(quest, titan, quest ? {} : { raijinCaught: true });
    G.me().hero = clone(h); if (v) G.me().v = v; else delete G.me().v;
    Object.assign(G.me(), { trust: { mosso: .7 }, spar: { mosso: 5 }, pages: { mosso: 37 }, book: { ...G.me().book, mosso: 3 }, things: ['t_lamp'] }); G.me().bag.stones.jade = 11;
    const was = clone(G.me()), animals = clone(G.db.S.creatures), a = await G.do('hello'), now = G.me().hero;
    if (quest !== 2) { assert.deepEqual(now, { ...h, next: nextXP(h.level) }, where); /* a level asks more since 25-12-2026; the level itself and every point stay */ assert.ok(!a.crown, where); }
    else {
      assert.equal(now.quest, 3, where); assert.ok(now.sovereign && !now.form && a.crown, where); assert.deepEqual(a.hero, now, where);
      assert.equal(count(now.bag, 'titan'), titan === 'spent' ? 0 : 1, where); assert.equal(count(now.found, 'titan'), 1, where);
      for (const k of ['dust', 'xp', 'level', 'wins', 'catches', 'bosses', 'gear', 'skills', 'mastery', 'raijinCaught']) assert.deepEqual(now[k], h[k], `${where}: ${k}`);
      assert.equal(count(now.bag, 'celestial'), 1); assert.ok(unlocked(now, 37));
    }
    assert.deepEqual(G.db.S.creatures, animals, where); for (const k of ['trust', 'spar', 'book', 'things', 'party', 'team', 'gone']) assert.deepEqual(G.me()[k], was[k], `${where}: ${k}`);
    if (v) assert.deepEqual(G.me().bag, was.bag); else assert.equal(G.me().bag.stones.jade, 11);
    const once = clone(G.me().hero), again = await G.do('hello'); assert.deepEqual(G.me().hero, once, 'twice is the same'); assert.ok(!again.crown);
  }
});

test('any action mends, also one that is only repeated; and an armour that was used up can still be made again', async () => {
  const G = await world(); G.me().hero = old(2, 'never');
  const a = await G.do('hero', { skills: [1, 7, 6, 19] }); assert.ok(a.crown); assert.equal(a.hero.quest, 3); assert.equal(G.me().hero.quest, 3);
  G.me().bag.dumplings = 3; await G.do('feed', { id: G.me().party[0], n: 1 }); G.me().hero = old(2, 'never'); const f = await G.do('feed', { id: G.me().party[0], n: 1 }); assert.ok(f.crown && f.hero.quest === 3, 'the phone gets the new page with any answer');
  await G.do('hero', { skills: [1, 7, 6, 19] }); G.me().hero = old(2, 'spent'); const b = await G.raw('hero', { rid: 'saves-' + G.n, skills: [1, 7, 6, 19] }); // the answer got lost, the phone asks again
  assert.equal(b.hero.quest, 3); assert.ok(b.crown, 'and told'); assert.equal(G.me().hero.quest, 3, 'stored as well');
  const h = G.me().hero; h.dust = 5000; assert.ok(!h.bag.includes('titan')); changeHero(h, { restore: 'titan' }); assert.equal(count(h.bag, 'titan'), 1); assert.ok(h.dust < 5000);
  // a refused action changes nothing at all, and the next one mends
  G.me().hero = old(2, 'never'); await assert.rejects(G.do('hero', { equip: 'nothing' })); assert.equal(G.me().hero.quest, 2); await G.do('hello'); assert.equal(G.me().hero.quest, 3);
});

test('a save without a hero page, and one that beat the Sovereign without the stage: no crash, no guess', () => {
  for (const h of [null, undefined]) assert.equal(mendHero(h), false);
  const h = old(1, 'never'); h.bosses.sovereign = 1; assert.equal(mendHero(h), true); assert.equal(h.quest, 3); assert.equal(mendHero(h), false);
  const none = old(2, 'never', { catches: 0 }); assert.equal(mendHero(none), true, 'also who never caught anybody'); assert.equal(none.quest, 3);
});

test('a Raijin that was once caught is no victory: he is there again, and winning counts', async () => {
  const G = await world(winner); G.me().hero = old(0, 'never', { raijinCaught: true });
  await G.do('hello'); assert.equal(G.me().hero.quest, 0); await assert.rejects(boss(G, 'sovereign'), code('locked'));
  const f = await boss(G, 'raijin'), a = await G.do('huntEnd', { hunt: f.hunt, tape: tape() });
  assert.ok(a.won); assert.equal(a.hero.quest, 1); assert.equal(a.loot, 'thunder'); assert.ok(a.hero.raijinCaught, 'and what happened then stays written down');
  const g = await boss(G, 'sovereign'), body = { hunt: g.hunt, tape: tape() }, b = await G.do('huntEnd', body);
  assert.ok(b.crown); assert.equal(b.hero.quest, 3); assert.equal(b.loot, 'celestial'); const bag = clone(G.me().hero);
  const c = await G.do('huntEnd', body); assert.ok(c.again); assert.deepEqual(G.me().hero, bag, 'the same fight twice gives nothing twice');
});

test('friends who came along by themselves count for the title, never for the story', () => {
  const h = heroOf({}); assert.equal(titleOf(h)[0], 'Traveler'); h.catches = 2; delete h.friends; assert.equal(titleOf(h)[0], 'Traveler'); befriended(h);
  assert.equal(titleOf(h)[0], 'Animal Friend'); assert.equal(h.catches, 2); assert.equal(h.friends, 1); assert.equal(h.quest, 0);
  assert.equal(titleOf(heroOf({ homes: { porsela: { n: 2 }, mosso: { n: 1 }, tingel: { s: 1 }, dakko: null } }))[0], 'Animal Friend', 'also when they came before the first fight');
  const o = heroOf({}); delete o.friends; o.catches = 3; assert.equal(titleOf(o)[0], 'Animal Friend', 'who has the title keeps it');
});

// ------------------------------------------------------------------------------------------------ the study page
test('a study page asks for no fight, and the bits of old saves mean what they meant', () => {
  const calm = STARS.map(s => s[0]).filter(k => k !== 'strong'); assert.ok(!STARS.some(s => s[0] === 'beaten')); let page = withStars(0, calm); assert.ok(!isFull(page));
  page = withStars(page, ['helped', 'shown']); assert.ok(isFull(page)); assert.equal(starsOf(page), STARS.length);
  const TEN = ['seen', 'day', 'night', 'weather', 'beaten', 'strong', 'caught', 'fed', 'friend', 'grown']; TEN.forEach((k, i) => assert.equal(withStars(0, [k]), 1 << i, k)); assert.ok(isFull(1023)); assert.ok(hasStar(16, 'beaten'), 'who once won keeps it written down');
});
test('a page where only the won fight was missing is full now: its present comes once, and nobody else gets one', async () => {
  const G = await world(), p = G.me(), gold = p.bag.lanterns.gold | 0; delete p.nine; p.pages = { mosso: 1023 & ~16, lumi: 1023 & ~16, bambas: 1023, vonkel: 1023 & ~16 & ~4, porsela: 16 }; const was = clone(p.pages);
  const a = await G.do('hello'); assert.equal(a.bag.lanterns.gold, gold + 2); assert.deepEqual(a.present, { lanterns: { gold: 2 } }); assert.deepEqual(G.me().pages, was); const b = await G.do('hello'); assert.equal(b.bag.lanterns.gold, gold + 2); assert.ok(!b.present);
  // the first call after the release may be something else, and may be refused
  const H = await world(); delete H.me().nine; H.me().pages = { mosso: 1023 & ~16 }; await assert.rejects(H.do('feed', { id: 'nobody' })); await H.do('scan', { id: H.me().party[0] }); assert.equal(H.me().bag.lanterns.gold, 1); await H.do('hello'); assert.equal(H.state.bag.lanterns.gold, 1);
  // from before there were pages and lanterns; and a new player
  const O = await world(), o = O.me(); for (const k of ['nine', 'v', 'pages']) delete o[k]; delete o.bag.lanterns; await O.do('hello'); assert.equal(O.me().bag.lanterns.gold, 0); assert.ok(O.me().nine);
  assert.ok((await world()).me().nine);
});
test('... and the last star gives its present once', async () => {
  const G = await world(), c = Object.values(G.db.S.creatures).find(q => q.staff === 'me'), k = c.species, p = G.me();
  p.pages[k] = withStars(0, STARS.map(s => s[0]).filter(q => q !== 'strong')); p.bag.dumplings = 9; G.db.S.creatures[c.id].level = 12; const gold = p.bag.lanterns.gold;
  const a = await G.do('feed', { id: c.id, n: 1 }); assert.ok(hasStar(a.pages[k], 'strong') && isFull(a.pages[k])); assert.ok(a.stars[0].full); assert.equal(G.me().bag.lanterns.gold, gold + 1);
  const b = await G.do('feed', { id: c.id, n: 1 }); assert.ok(!b.stars); assert.equal(G.me().bag.lanterns.gold, gold + 1);
  G.me().pages[k] = 1023; const d = await G.do('feed', { id: c.id, n: 1 }); assert.ok(!d.stars?.some(s => s.full), 'full in the old way: no second present'); assert.equal(G.me().bag.lanterns.gold, gold + 1); assert.ok(isFull(G.me().pages[k]));
});

// ------------------------------------------------------------------------------------------------ old real-time fights
const poor = G => { const { rev: _, done: _1, pace: _2, hunt: _3, hunts: _4, fight: _5, hold: _6, seen: _7, ...p } = clone(G.me()); return p; };
test('an open fight with a boss from an older version closes: nothing paid, nothing given, and he stands there again', async () => {
  for (const spoil of [f => { f.setup.version = 'older'; }, f => { delete f.setup.version; }, f => { delete f.start; }, f => { delete f.setup; }, f => { f.setup.enemies = []; }]) {
    const G = await world(winner); G.me().hero = old(1, 'never'); const { hunt } = await boss(G, 'sovereign'); spoil(G.fight(hunt));
    G.me().hunt = { id: hunt, failed: [{ frames: 40, taps: [1, 2, 3] }] }; // the oldest form: a failed song in front, no date
    G.me().hold = { id: 'somebody.else', until: G.now + 1e6 }; const was = poor(G);
    const a = await G.do('huntEnd', { hunt, tape: 'BBBBBBBBBB', attempt: 1, taps: [0, 0, 0], lantern: 'gold' });
    assert.equal(a.how, 'old'); assert.equal(a.won, false); assert.ok(!a.loot && !a.xp && !a.got && !a.creature); assert.deepEqual(poor(G), was);
    assert.equal(G.me().fight, null); assert.equal(G.me().hunt, null); assert.equal(G.me().hold.id, 'somebody.else', 'the hold of another animal stays');
    const again = await G.do('huntEnd', { hunt, tape: 'BBBBBBBBBB' }); assert.ok(again.again && again.how === 'old'); assert.deepEqual(poor(G), was);
    assert.ok((await boss(G, 'sovereign')).hunt);
  }
});

test('an open fight with an animal from an older version: a full basket or not, only its own hold goes', async () => {
  const G = await world(); for (let i = 0; i < 400; i++) G.db.S.creatures['x' + i] = { ...Object.values(G.db.S.creatures)[0], id: 'x' + i };
  const e = animal(G), { hunt } = await begin(G, e); delete G.fight(hunt).setup.stats; assert.equal(G.me().hold.id, e.id); const was = poor(G), n = Object.keys(G.db.S.creatures).length;
  const a = await G.do('huntEnd', { hunt, tape: tape(), taps: [0, 0, 0], lantern: 'paper' }); assert.equal(a.how, 'old'); assert.equal(a.hold, null); assert.deepEqual(poor(G), was); assert.equal(Object.keys(G.db.S.creatures).length, n);
  // one of which only the version is older still counts, once, without its recording being read (hunt-kept.test.mjs)
  const f = await begin(G, animal(G)); G.fight(f.hunt).setup.version = 'older'; const b = await G.do('huntEnd', { hunt: f.hunt, tape: '1BBBBBBBBB', taps: [0, 0, 0], lantern: 'paper' });
  assert.ok(b.won && b.unchecked && !b.loot && !b.creature); assert.deepEqual(G.me().trust, {}, 'nothing of a won fight helps to make a friend'); assert.ok(Object.values(G.me().pages).every(q => !hasStar(q, 'beaten'))); assert.equal(Object.keys(G.db.S.creatures).length, n);
  const now = poor(G); assert.ok((await G.do('huntEnd', { hunt: f.hunt, tape: tape() })).again); assert.deepEqual(poor(G), now);
});

test('parts of an old recording go with it, and those of another fight stay', async () => {
  const G = await world(winner); G.me().hero = old(1, 'never'); const o = await begin(G, animal(G)), a = await boss(G, 'raijin'), b = await begin(G, animal(G));
  G.fight(a.hunt).setup.version = 'older'; const part = 'B'.repeat(21000);
  G.me().hunt.parts = [part]; G.me().hunt.sent = G.now; G.me().hunts[1].parts = [part]; G.me().hunts[1].sent = G.now;
  const out = await G.do('huntEnd', { hunt: a.hunt, tape: 'BBBB', part: 1 }); assert.equal(out.how, 'old'); assert.deepEqual(G.me().hunts.map(h => h.id), [o.hunt]); assert.deepEqual(G.me().hunt.parts, [part]); assert.equal(G.me().fight, b.hunt); assert.ok(G.me().hold);
});

test('songs and lanterns with a fight of today are refused, and nothing changes', async () => {
  const G = await world(winner), { hunt } = await begin(G, animal(G)), was = clone({ ...G.me(), pace: 0 });
  for (const extra of [{ taps: [0, 0, 0] }, { lantern: 'gold' }, { attempt: 1 }]) { await assert.rejects(G.do('huntEnd', { hunt, tape: tape(), ...extra }), code('bad')); assert.deepEqual(clone({ ...G.me(), pace: 0 }), was); }
});

test('somebody else\'s fight is nobody\'s business, open or closed', async () => {
  const G = await world(winner), { hunt } = await begin(G, animal(G)); G.db.S.players.you.hunt = { id: hunt, at: G.now }; G.db.S.players.you.fight = hunt;
  await assert.rejects(G.do('huntEnd', { hunt, tape: tape() }, 'you'), code('gone')); assert.equal(G.fight(hunt).result, null);
  assert.ok((await G.do('huntEnd', { hunt, tape: tape() })).won); await assert.rejects(G.do('huntEnd', { hunt, tape: tape() }, 'you'), code('gone')); await assert.rejects(G.do('fightEnd', { fight: hunt, choices: [] }), code('gone'));
});

test('an old fight without a date does not stay open for ever', async () => {
  const G = await world(), { hunt } = await begin(G, animal(G)); G.me().hunt = { id: hunt, failed: [] };
  await G.do('hello'); assert.ok(G.me().hunt.at && !('failed' in G.me().hunt)); G.now += 4 * 864e5; await G.do('hello'); assert.equal(G.me().hunt, null); assert.equal(G.me().fight, null);
});

// ------------------------------------------------------------------------------------------------ old fights in turns
test('a fight in turns with lanterns in it: an old one closes for nothing, a new one is refused, a settled one gives its receipt', async () => {
  const G = await world(), e = animal(G), f = await G.do('fight', { wild: e.id }), choices = [{ lantern: 'paper' }], was = poor(G);
  await assert.rejects(G.do('fightEnd', { fight: f.fight, choices }), code('bad')); assert.equal(G.me().fight, f.fight); assert.equal(G.fight(f.fight).result, null);
  G.fight(f.fight).luck = { page: false, trust: 0, few: true, full: false }; assert.equal(G.me().hold.id, e.id);
  const a = await G.do('fightEnd', { fight: f.fight, choices }); assert.equal(a.how, 'old'); assert.ok(!a.creature && !a.xp); assert.equal(G.me().hold, null); assert.equal(G.me().fight, null);
  assert.deepEqual({ ...poor(G), fought: 0 }, { ...was, fought: 0 }, 'no lantern gone, nobody tired, nobody new');
  const b = await G.do('fightEnd', { fight: f.fight, choices }); assert.ok(b.again && b.how === 'old' && b.bag, 'with everything as it is now');
  await assert.rejects(G.do('fightEnd', { fight: f.fight, choices }, 'you'), code('gone'));
  // a receipt of a caught animal from then: given back, and nobody comes twice
  G.fight(f.fight).result = { fight: f.fight, vs: e.id, kind: 'wild', won: true, how: 'caught', turns: 3 }; const n = Object.keys(G.db.S.creatures).length;
  const c = await G.do('fightEnd', { fight: f.fight, choices }); assert.ok(c.again && c.how === 'caught'); assert.equal(Object.keys(G.db.S.creatures).length, n);
});

test('the window after a won fight, open in an old save, is closed and costs nothing', async () => {
  const G = await world(), e = animal(G); Object.assign(G.me(), { beat: { id: e.id, until: G.now + 6e5 }, gone: [e.id] }); const was = clone(G.me().bag);
  await assert.rejects(G.do('catch', { wild: e.id, lantern: 'paper' })); assert.deepEqual(G.me().bag, was);
  await G.do('hello'); assert.equal(G.me().beat, null); assert.deepEqual(G.me().bag, was); assert.equal(Object.values(G.db.S.creatures).filter(c => c.staff === 'me').length, 1);
});

test('the phone hears it in words: an old boss fight is told as closed, not as won or lost', async () => {
  const G = await world(), e = { ...LAIR, id: 'raijin', boss: 'raijin' }, d = await beginCombat({ do: (a, b) => G.do(a, b) }, { C, player: stand(e), enemies: [e] });
  G.fight(d.hunt).setup.version = 'older'; while (!d.F.result && d.F.frame < 60 * 110) d.step({}); G.now += 120000;
  const a = await d.finish(); assert.equal(a.how, 'old'); assert.equal(a.won, false);
});
