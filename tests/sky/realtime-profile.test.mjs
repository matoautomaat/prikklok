import { ACTS } from '../../web/sky/combat/rt_peril.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { MOST } from '../../web/sky/combat/rt_beat.js';
import { createStore } from '../../web/sky/echo/store.js';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { LIE, MATERIALS, hasStar } from '../../web/sky/echo/rules/catch.js';
import { leaves } from '../../web/sky/echo/rules/hunt.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { ITEMS, SPECS, SLOTS, heroOf, statsOf, unlocked, changeHero, reward, gain, befriended } from '../../web/sky/echo/rules/hero.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';
import { makeCourse as castle } from '../../web/sky/places/castle.js';
import { newRunner, createRace } from '../../web/sky/sim.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';
import { aloneStats } from '../../web/sky/echo/rules/hunt.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_path.js';
import { usesNow } from '../../web/sky/combat/rt_spells.js';
import { createTape } from '../../web/sky/combat/profile_codec.js';

const now = 1760000000000, C = makeCourse();
const profile = () => heroOf({});
const code = code => e => e.code === code;
const target = (map, skip = []) => {
  const wild = wildsAt(now, map.homes).find(w => BY_ID[w.species].rarity === 'common' && !skip.includes(w.id));
  const { x, y, z } = map.homes.find(h => h.id === wild.home);
  return { id: wild.id, x, y, z, yaw: 0 };
};
const levelOf = (map, e) => wildsAt(now, map.homes).find(w => w.id === e.id).level;
// The lake guardian floats over open water. The player starts on the bank.
const avatar = e => Object.assign(newRunner('me'), { x: e.id === 'diepbek' ? 30.7 : e.x,
  y: e.id === 'diepbek' ? -44 : e.y, z: e.id === 'diepbek' ? 8 : e.z + 1.8, ground: true });
function attack(duel) {
  const F = duel.F;
  for (let i = 0; i < 2700 && !F.result; i++) { // FORCE: a hunt lasts longer now (was 1500 steps)
    duel.step({ attack: i % 14 === 0, skill: i % 306 === 68 ? 1 : 0, held: i % 306 >= 68 && i % 306 < 131 ? 1 : 0 });
  }
  assert.equal(F.result, 'win', JSON.stringify([F.result, F.primary.hp, F.hero.hp]));
}
async function account(simulation = engine) {
  const db = memoryDb(), core = createCore(db, undefined, async () => simulation, { turns: true });
  let t = now, serial = 0;
  const store = {
    state: emptyState(), roll: .1, db,
    async do(action, args = {}) {
      t += action === 'huntEnd' ? store.long ? 181000 : 121000 : 100;
      const body = JSON.parse(JSON.stringify({ rid: 'game-' + (++serial), ...args }));
      store.request = body;
      const out = await core.run({ staff: 'me', action, args: body, now: t, roll: store.roll });
      store.state = applyAnswer(store.state, out);
      return out;
    },
  };
  await store.do('start', { species: 'porsela' });
  return store;
}

test('every piece equips in its own socket with finite stats and two ring slots are independent', () => {
  const h = profile(), items = Object.values(ITEMS);
  assert.ok(items.length >= 100 && items.filter(i => i.rarity === 4).length >= 20);
  assert.equal(new Set(items.map(i => i.name[0])).size, items.length);
  assert.equal(new Set(items.map(i => i.name[1])).size, items.length);
  assert.ok(new Set(items.filter(i => i.slot === 'weapon' || i.slot === 'offhand').map(i => i.family)).size >= 11);
  h.bag = Object.keys(ITEMS);
  for (const i of items) {
    assert.ok(SLOTS[i.slot] && i.name.every(Boolean) && i.info.every(Boolean));
    changeHero(h, { equip: i.id });
    assert.equal(h.gear[i.slot], i.id);
    if (i.slot === 'cloak') assert.equal(statsOf(h).wingTint, i.tint);
    if (i.slot === 'offhand') assert.equal(statsOf(h).shieldTint, i.tint);
    for (const v of Object.values(statsOf(h))) if (typeof v === 'number') assert.ok(Number.isFinite(v));
  }
  changeHero(h, { equip: 'ring2', slot: 'ring' }); changeHero(h, { equip: 'ring3', slot: 'ring2' });
  assert.equal(h.gear.ring, 'ring2'); assert.equal(h.gear.ring2, 'ring3');
  changeHero(h, { equip: 'ring3', slot: 'ring' }); assert.equal(h.gear.ring2, undefined);
  for (const bad of ['__proto__', 'constructor', 'offhand', 'cloak']) assert.throws(() => changeHero(h, { equip: 'thunder', slot: bad }), code('bad'));
  assert.throws(() => changeHero(h, { salvage: 'thunder' }), code('locked'));
  changeHero(h, { favorite: 'thunder' });
  assert.throws(() => changeHero(h, { salvage: 'thunder', confirm: true }), code('locked'));
  changeHero(h, { favorite: 'thunder' }); changeHero(h, { salvage: 'thunder', confirm: true });
  assert.equal(h.dust, 5); assert.ok(!h.bag.includes('thunder'));
});

test('loadouts, spec, equipment and followers survive reload, unknown skills and equipment are refused', async () => {
  const map = new Map(), opts = { C, id: 'guest', store: { getItem: k => map.get(k), setItem: (k, v) => map.set(k, v) }, clock: () => now };
  let s = createStore(opts);
  await s.do('start', { species: 'porsela' });
  const original = structuredClone(s.state.creatures);
  for (const arg of [{ equip: 'thunder' }, { skills: [1, 7, 6, 37] }, { skills: [1, 7, 6, 7] }, { skills: [1, 7, 6, 19, 23] }, { form: true }, { spec: 6 }, { level: 60 }]) await assert.rejects(s.do('hero', arg));
  for (const arg of [{ equip: 'bow0' }, { equip: 'offhand0' }, { skills: [1, 23, 7, 6] }, { spec: 5 }, { save: 2 }, { load: 0 }, { load: 2 }]) await s.do('hero', arg);
  const h = s.state.hero;
  assert.equal(SPECS.length, 6); assert.deepEqual(h.skills, [1, 23, 7, 6]);
  assert.ok(!statsOf(h).shield && statsOf(h).leech > 0); assert.equal(statsOf({ ...h, spec: 0 }).leech, 0); /* only learned, never from a thing */ assert.equal(h.gear.offhand, 'offhand0'); // a bow asks for both hands: the shield waits
  assert.ok(statsOf({ ...h, gear: { ...h.gear, weapon: 'sword0' } }).shield);
  s.close(); s = createStore(opts); await s.do('hello');
  assert.deepEqual(s.state.hero, h); assert.deepEqual(s.state.creatures, original);
  const ids = C.finds.slice(0, 3).map(f => f.id);
  assert.equal((await s.do('gather', { ids })).heroXP, 9);
  assert.equal((await s.do('gather', { ids })).heroXP, undefined);
  s.close();
});

test('a saved encounter can only produce loot once, no switches between field and hunt routes', async () => {
  const store = await account(), e = target(C);
  const duel = await beginCombat(store, { C, player: avatar(e), enemies: [e] });
  await assert.rejects(store.do('fightEnd', { fight: duel.hunt, choices: [] }), code('gone'));
  attack(duel);
  const a = await duel.finish(), body = store.request;
  assert.ok(a.won && a.dust > 0 && !a.loot); assert.equal(a.hero.wins, 1);
  const repeats = await Promise.all([1, 2, 3].map(i => store.do('huntEnd', { ...body, rid: 'retry' + i })));
  assert.ok(repeats.every(q => q.again && q.dust === a.dust && !q.loot && !q.creature));
  assert.deepEqual((await store.do('hello')).hero, a.hero);
  await assert.rejects(store.do('befriend', { wild: e.id, taps: [0, 0, 0] }), code('gone'));
  assert.equal(store.state.bag.crystals, 5);
});

test('a fight is only a fight: no song, no spared animal, no crystal, but something to make a lantern of', async () => {
  const store = await account(), e = target(C), p = avatar(e);
  // a page from before still asks for an animal that is to be spared
  const asked = await store.do('hunt', { land: 'isles', version: HUNT_VERSION, map: C.seed, player: p, enemies: [e], nonlethal: true });
  assert.equal(asked.setup.nonlethal, false); assert.ok(asked.setup.enemies.every(q => !q.capturable));
  await store.do('huntEnd', { hunt: asked.hunt, retreat: true });
  const duel = await beginCombat(store, { C, player: p, enemies: [e, { ...e, id: 'echo', x: e.x + 2.5 }] });
  attack(duel); const { bag, trust } = structuredClone(store.state), wild = asked.setup.enemies[0];
  const a = await duel.finish(), body = store.request;
  assert.ok(a.won && !a.creature && a.dust > 0 && !a.loot); assert.equal(a.hero.catches, 0); assert.equal(store.state.creatures.length, 1);
  const got = Object.entries(a.got.stones), n = got.reduce((s, [, k]) => s + k, 0);
  assert.ok(n >= 1 && n <= 2 && got.every(([k, v]) => MATERIALS[k] && LIE[wild.area][k] && store.state.bag.stones[k] === (bag.stones[k] | 0) + v), JSON.stringify(a.got));
  assert.equal(store.state.bag.crystals, bag.crystals); assert.deepEqual(store.state.bag.lanterns, bag.lanterns);
  assert.deepEqual(store.state.trust, trust, 'nothing of a won fight helps to make a friend'); assert.ok(!hasStar(store.state.pages[wild.species], 'beaten'));
  assert.ok(!store.state.beat, 'and nothing to catch right after it');
  await assert.rejects(store.do('catch', { wild: e.id, lantern: 'paper' }), code('gone'));
  const again = await store.do('huntEnd', { ...body, rid: 'duplicate' });
  assert.ok(again.again && again.dust === a.dust && !again.loot); assert.deepEqual(store.state.bag.stones, a.bag.stones);
});

test('materials: one or two, of the land where the animal lives, two for a grown, rare or old one', () => {
  for (const [area, lies] of Object.entries(LIE)) for (const more of [{}, { stage: 1 }, { elder: true }]) {
    const seen = new Set(); let pieces = 0;
    for (let i = 0; i < 400; i++) {
      const r = rng(i * 77 + 5), out = leaves({ roll: r }, { area, species: 'bambas', ...more }), n = Object.values(out).reduce((a, b) => a + b, 0);
      assert.ok(n === 2 || n === 1 && !more.stage && !more.elder); pieces += n;
      for (const k in out) { assert.ok(lies[k]); seen.add(k); }
    }
    assert.equal(seen.size, Object.keys(lies).length, area); if (!more.stage && !more.elder) assert.ok(pieces > 540 && pieces < 660);
  }
  assert.ok(Object.keys(leaves({ roll: () => 0.9999 }, { area: 'nowhere', species: 'bambas' })).every(k => LIE.meadow[k]));
});

test('server ignores forged stats, rejects fabricated results, movements, casts and old fights', async () => {
  const store = await account(), e = target(C), p = avatar(e);
  const first = await beginCombat(store, { C, player: p, enemies: [e] });
  const envelope = { land: 'isles', player: p, enemies: [e], nonlethal: true };
  await assert.rejects(store.do('hunt', envelope), code('old'));
  await assert.rejects(store.do('hunt', { ...envelope, map: C.seed + 1, version: HUNT_VERSION }), code('old'));
  const a = await store.do('hunt', { land: 'isles', version: HUNT_VERSION, map: C.seed, player: p, enemies: [{ ...e, hp: 1, level: 60 }], nonlethal: true, stats: { attack: 200 } });
  assert.equal(a.setup.stats.attack, aloneStats(statsOf(store.state.hero)).attack);
  assert.equal(a.setup.enemies[0].hp, undefined);
  const row = [1, p.x, p.y, p.z, p.yaw, 0, 0, 0, 1, 0, 0, null, null, 1];
  const finish = (tape, args) => store.do('huntEnd', { hunt: a.hunt, tape, ...args });
  await assert.rejects(finish([row], { hunt: first.hunt }), code('bad'));
  await assert.rejects(finish([row], { hunt: 'nothing' }), code('gone'));
  const tape = createTape(); tape.push({});
  await assert.rejects(finish(tape.encode(), { taps: [0, 0, 0] }), code('bad'));
  await assert.rejects(finish(tape.encode(), { taps: [0, 0, 0], attempt: 1, lantern: 'paper' }), code('bad'));
  await assert.rejects(finish(tape.encode(), { result: 'win', loot: 'echo' }), code('bad'));
  const forged = createTape(); forged.push({ skill: 37 });
  await assert.rejects(finish(forged.encode()), code('bad'));
  await assert.rejects(finish([row], { result: 'win', loot: 'echo' }), code('bad'));
  for (const [k, v] of [[0, 999999], [1, 0], [4, null], [8, 1024], [9, 37], [10, 4], [13, 3]]) {
    const fake = row.slice(); fake[k] = v;
    await assert.rejects(finish([fake]), code('bad'));
  }
  assert.equal(store.state.bag.crystals, 5); assert.equal(store.state.hero.wins, 0);
});

test('server constrains the encounter to a real floor and rejects early, stale or trailing controls', async () => {
  const store = await account(), e = target(C), player = avatar(e);
  const request = { land: 'isles', player, enemies: [e], nonlethal: true, version: HUNT_VERSION, map: C.seed };
  await assert.rejects(store.do('hunt', { ...request, player: { ...player, y: player.y + 4 } }), code('far'));
  await assert.rejects(store.do('hunt', { ...request, player: { ...player, z: player.z + 13 } }), code('far'));
  await assert.rejects(store.do('hunt', { ...request, land: 'castle' }), code('far'));
  const { hunt } = await store.do('hunt', request);
  const fight = store.db.dump().fights[hunt], tape = createTape();
  for (let i = 0; i < 80; i++) tape.push({ x: .5, z: .1 });
  tape.push({ escape:true });
  await assert.rejects(engine.replay(fight, tape.encode(), 80), code('bad'));
  assert.equal((await engine.replay(fight, tape.encode(), 81)).result, 'escape');
  await assert.rejects(engine.replay({ ...fight, setup: { ...fight.setup, version: 'expired' } }, tape.encode(), 100), code('old'));
  await assert.rejects(engine.replay({ ...fight, setup: { ...fight.setup, map: 99 } }, tape.encode(), 100), code('old'));
  tape.push({ attack:true });
  await assert.rejects(store.do('huntEnd', { hunt, tape:tape.encode() }), code('bad'));
  assert.equal(store.db.dump().fights[hunt].result, null);
  const left = await store.do('huntEnd', { hunt, retreat:true });
  assert.equal(left.how, 'left');
  assert.equal(store.state.hero.wins, 0);
});

test('Sovereign quest, all powers, level cap, mastery and secret armour', () => {
  const h = profile(), win = boss => reward(h, { boss, casts: [1, 1], reactions: ['surge'], level: 15 }, () => .25);
  assert.equal(win('raijin').loot, 'thunder'); assert.equal(h.quest, 1);
  befriended(h); assert.equal(h.quest, 1, 'a friend is not a victory');
  assert.ok(!unlocked(h, 37) && !h.bag.includes('titan'));
  const last = win('sovereign'); assert.equal(last.loot, 'celestial'); assert.ok(last.crown); assert.equal(h.quest, 3);
  assert.ok(unlocked(h, 37) && h.bag.includes('titan'));
  changeHero(h, { form: true }); changeHero(h, { skills: [27, 28, 29, 37] });
  for (let i = 0; i < 20; i++) win(null);
  assert.equal(h.mastery[1], 5); assert.deepEqual(h.discoveries, ['surge']);
  gain(h, 500000); assert.equal(h.level, 60); assert.equal(h.next, 0);
  assert.ok(statsOf(h).form && h.bag.includes('cloak6'));
  for (let i = 1; i <= 37; i++) assert.ok(unlocked(h, i));
});

test('actual map homes and lairs resolve on the same maps as the client', async () => {
  for (const [land, map] of [['isles', C], ['peak', peak()], ['castle', castle()]]) {
    const e = target(map), store = await account();
    map.late?.();
    const d = await beginCombat(store, { land, C: map, player: avatar(e), enemies: [e] });
    assert.equal(d.F.primary.id, e.id);
    if (land === 'peak') {
      for (const g of map.guards.filter(g => g.wild)) await assert.rejects(beginCombat(store, { land, C: map, player: avatar(g), enemies: [{ ...g, boss: g.id }] }), code('bad')); // who lives out in a land is only met with a ticket (readyHunt)
      for (const g of map.guards.filter(g => g.giant && !g.wild)) {
        const challenge = () => beginCombat(store, { land, C: map, player: avatar(g), enemies: [{ ...g, boss: g.id }] });
        await assert.rejects(challenge(), code('far'));
        await store.do('lair', { id: g.id });
        if (g.id === 'holle') await assert.rejects(challenge(), code('asleep'));
        else assert.equal((await challenge()).F.primary.boss, g.id);
      }
    }
  }
});

test('all catalog entries can actually be earned, salvaged pieces can be restored and all six disciplines affect play', () => {
  const h = profile();
  const win = (boss, dice = []) => reward(h, { boss, casts: [], reactions: [], level: 1 }, () => dice.shift() ?? .1);
  // Only giants leave gear (the owner, 28-12): the three high grades and the rare ones from them, the lower four grades you make from dust.
  h.dust = 5000; for (const id of Object.keys(ITEMS)) if (ITEMS[id].rarity < 4 && !h.found.includes(id) && ITEMS[id].slot !== 'cloak') changeHero(h, { make: id });
  h.bosses.nian = 1; for (const gradeRoll of [.08, .02, .005]) for (let i = 0; i < 19; i++) win('nian', [.99, gradeRoll, .5]);
  for (const n of [.1, .5, .9, .5]) win('nian', [.002, n]); // the four rare ones
  h.bosses.nian = 0;
  for (const boss of ['raijin', 'nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'sovereign']) win(boss);
  gain(h, 500000); // to the top: a level asks more since 25-12-2026
  assert.deepEqual(h.bag.slice().sort(), Object.keys(ITEMS).sort());
  assert.equal(h.found.length, h.bag.length);
  const dust = h.dust;
  changeHero(h, { salvage: 'thunder', confirm: true });
  assert.ok(h.found.includes('thunder') && !h.bag.includes('thunder'));
  changeHero(h, { restore: 'thunder' });
  assert.ok(h.bag.includes('thunder')); assert.equal(h.dust, dust);
  const specs = SPECS.map((s, spec) => { changeHero(h, { spec }); return JSON.stringify(statsOf(h)); });
  assert.equal(new Set(specs).size, SPECS.length);
});

test('each signature item carries its own effect into a real combat step', () => {
  const check = (id, tweaks = {}) => {
    const h = profile(); h.bag.push(id); changeHero(h, { equip: id });
    const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, ground: true, vx: 0, vz: 0 }, stats: statsOf(h), enemies: [
      { x: 0, y: 0, z: 2, id: 'target', species: 'vonkel', max: 2000 }, { x: .6, y: 0, z: 2, id: 'second', species: 'bambas', hp: tweaks.second || 2000, max: 2000 },
    ] });
    if (id === 'winter') F.rand = () => 0;
    if (id === 'celestial') { F.player.air = 1; F.player.ground = null; }
    if (id === 'blood') F.hero.hp -= 33;
    if (id === 'phoenix') F.hero.hp = 1;
    const events = [], fields = new Set();
    for (let i = 0; i < 100 /* the row of a sword has four blows: the last one comes after 1.2 s */; i++) {
      F.step({ attack: !['storm', 'phoenix'].includes(id) && i % 4 === 0, dodge: id === 'storm' && !i });
      events.push(...F.events);
      for (const q of F.fields) fields.add(q.element);
    }
    return { F, fields, events };
  };
  assert.ok(check('infernal').fields.has('fire'));
  assert.ok(check('thunder').events.some(e => e.type === 'arc' && e.element === 'lightning'));
  assert.ok(check('winter').events.some(e => e.type === 'hit' && e.element === 'ice'));
  assert.ok(check('void', { second: 1 }).fields.has('gravity'));
  assert.ok(check('phoenix').F.hero.revived);
  assert.ok(check('moon').fields.has('wind'));
  assert.ok(check('storm').fields.has('lightning'));
  assert.ok(!check('blood').events.some(e => e.type === 'heal')); // no weapon gives life back (the owner, 27-12-2026)
  assert.ok(check('celestial').fields.has('wind'));
  assert.ok(check('echo').events.some(e => e.echo));
});

test('a retreat returns the visitor safely and a new phone still sees the same travellers after fights and new friends', async t => {
  const dice = rng(7); t.mock.method(Math, 'random', () => dice()); // here the store rolls by itself. Whoever cuts below stands still, and about one seed in 250 the animal was driven off or outlasted it: the seed, not the save
  const data = new Map(), box = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) };
  const time = { value: now };
  const open = map => createStore({ id: 'traveller', store: box, C: map, clock: () => time.value });
  let s = open(C); await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
  const e = target(C), d = await beginCombat(s, { C, player: avatar(e), enemies: [e] });
  for (let n = 0; n < 36; n++) d.step({ skill: n === 1 ? 1 : 0, held: 1 });
  await d.retreat();
  assert.ok(!s.state.hold && !s.state.gone.includes(e.id));
  assert.equal(s.state.hero.wins, 0); assert.equal(s.state.creatures.length, 1);
  for (const map of [C, castle(), peak(), C]) {
    const was = structuredClone(s.state);
    s.close(); s = open(map);
    const saved = await s.do('hello');
    for (const k of ['hero', 'party', 'team', 'creatures', 'bag']) assert.deepEqual(saved[k], was[k]);
    if (saved.creatures.length < 3) {
      const current = target(map, saved.gone);
      const duel = await beginCombat(s, { C: map, land: map === C ? 'isles' : 'castle', player: avatar(current), enemies: [current] });
      attack(duel); const won = await duel.finish(); assert.ok(won.won && won.heroXP > 0);
      // between two visits somebody moves in with you: straight into the save, this test is about what a new page still knows
      s.close(); const world = JSON.parse(data.get('echo.world.traveller')), [staff] = Object.keys(world.players), me = world.players[staff], id = 'c' + world.next++;
      world.creatures[id] = { ...Object.values(world.creatures)[0], id, species: 'bambas', at: time.value, hearts: 0 };
      for (const l of [me.party, me.team.walk, me.team.fight]) l.push(id);
      me.hero.level = 45; // the next one is met in the castle, the last land of the ladder of levels (rules/wilds.js, BANDS)
      data.set('echo.world.traveller', JSON.stringify(world)); s = open(map); await s.do('hello');
    }
    const ids = s.state.creatures.map(c => c.id);
    assert.deepEqual(s.state.team.walk, [ids[0]]); assert.ok(s.state.favs.includes(ids[0])); // one goes with you
    for (const team of [s.state.party, s.state.team.fight]) {
      assert.equal(team.length, ids.length); assert.equal(new Set(team).size, team.length); assert.ok(team.every(id => ids.includes(id)));
    }
  }
  assert.equal(s.state.creatures.length, 3); assert.equal(s.state.bag.crystals, 5);
  assert.ok(data.get('echo.world.traveller').length < 50000, 'the recording is not stored in the save');
  s.close();
});

function fightBoss(duel) {
  for (let i = 1; i < 10700 && !duel.F.result; i++) {
    const { player, primary, warnings, hero } = duel.F;
    const dodge = !hero.dodgeCd && warnings.some(s => s.progress > .89 && !s.started);
    const toward = Math.atan2(primary.x - player.x, primary.z - player.z);
    const dry = warnings.find(s => s.kind === 'ring' && Math.hypot(player.x - s.x, player.z - s.z) > s.inner - .6); // MOUNTAIN: what comes everywhere but in one round place: go there
    const move = dry ? Math.atan2(dry.x - player.x, dry.z - player.z) : dodge ? toward + Math.PI / 2 : toward;
    const ahead = duel.F.floor(player.x + Math.sin(move) * 1.4, player.z + Math.cos(move) * 1.4, player.y); // not over the edge
    const run = Number.isFinite(ahead) && (dry || dodge || Math.hypot(player.x - primary.x, player.z - primary.z) > 3.2);
    const skill = hero.action?.skill ? 0 : [1, 16].find(id => usesNow(duel.F, id) > 0) || 0;
    const wait = warnings.some(s => s.progress > .67 && !s.started);
    duel.advance({ dodge, x: run ? Math.sin(move) : 0, z: run ? Math.cos(move) : 0, attack: !wait && !skill, skill: wait ? 0 : skill, held: duel.F.stats.skills.includes(1) ? 1 : 0 }); // only what you carry
  }
}

test('Raijin is beaten, never caught, and can be challenged again', async () => {
  const s = await account(), boss = { x: 54, y: 2.4, z: -20, yaw: 0, id: 'raijin', boss: 'raijin' };
  const challenge = () => beginCombat(s, { C, player: avatar(boss), enemies: [boss] });
  for (const choice of [{ equip: 'offhand0' }, { equip: 'bow0' }, { load: 1 }, { spec: 5 }]) await s.do('hero', choice);
  await s.db.tx('me', async q => { const o = await q.player(); o.hero.level = Math.max(o.hero.level, 12); await q.savePlayer(o); }); // WALL: Raijin is of level 12
  const duel = await challenge(); fightBoss(duel);
  const win = await duel.finish(), body = s.request;
  assert.equal(win.loot, 'thunder'); assert.equal(win.hero.quest, 1); assert.equal(win.hero.bosses.raijin, 1);
  assert.equal(win.hero.catches, 0); assert.equal(s.state.creatures.length, 1); assert.equal(s.state.bag.crystals, 5);
  assert.equal(Object.values(win.got.stones).reduce((a, b) => a + b), 2); assert.ok(!s.state.gone.includes('raijin'));
  const rematch = await challenge();
  await assert.rejects(s.do('huntEnd', { ...body, hunt: rematch.hunt, rid: 'a-song', taps: [0, 0, 0] }), code('bad'));
  fightBoss(rematch); assert.ok((await rematch.finish()).won); assert.equal(s.state.hero.bosses.raijin, 2);
});

test('all seven bosses on their own maps award the correct equipment and unlock the Sovereign only after the quest', async () => {
  const P = peak(); P.late();
  for (const [map, land] of [[C, 'isles'], [P, 'peak']]) {
    const s = await account(); s.long = true; // three minutes
    for (const choice of [{ equip: 'offhand0' }, { equip: 'bow0' }, { load: 1 }, { spec: 5 }]) await s.do('hero', choice);
    const challengers = land === 'peak' ? map.guards.filter(g => g.giant && !g.wild) : ['raijin', 'sovereign'].map(id => ({ x: 54, y: 2.4, z: -20, yaw: 0, id }));
    const battle = e => beginCombat(s, { C: map, land, player: avatar(e), enemies: [{ ...e, boss: e.id }] });
    if (land === 'isles') await assert.rejects(battle(challengers[1]), code('locked'));
    for (const g of challengers) {
      if (land === 'peak') await s.do('lair', { id: g.id });
      if (ACTS[g.id] || land === 'isles') await s.db.tx('me', async q => { const o = await q.player(); o.hero.level = Math.max(o.hero.level, 40); await q.savePlayer(o); }); // PERIL: this program is no match for three acts at a low level (the owner's wish, 26-12-2026)
      const duel = await battle(g);
      assert.ok(!duel.F.primary.capturable && !duel.F.nonlethal);
      if (MOST[g.id]) (await load()).fight(g.id, 'good', { given: duel, seed: 3 }); else fightBoss(duel); // chains and a turning star: this test is about what you win, so the good player of the tool fights
      assert.equal(duel.F.result, 'win', JSON.stringify([g.id, duel.F.frame, duel.F.primary.hp, duel.F.hero.hp]));
      const out = await duel.finish();
      assert.equal(out.hero.bosses[g.id], 1); assert.ok(ITEMS[out.loot].perk);
      if (land === 'peak') assert.ok(out.giants[g.id].n === 1 && out.first && out.got.thing);
    }
    if (land === 'isles') {
      // the last fight is the last step: no animal has to come along for it
      const h = s.state.hero; assert.equal(h.quest, 3); assert.ok(h.sovereign && !h.form && h.bag.filter(q => q === 'titan').length === 1 && h.bag.includes('celestial'));
      assert.equal(s.state.creatures.length, 1); assert.equal(h.catches + h.friends, 0);
      await s.do('hero', { form: true }); await s.do('hero', { equip: 'titan' }); await s.do('hero', { skills: [27, 28, 29, 37] });
      assert.deepEqual((await s.do('hello')).hero.skills, [27, 28, 29, 37]);
    }
  }
});

test('mismatched and incomplete responses cannot mount an impossible fight', async () => {
  const calls = [], store = { do(action) { calls.push(action); return Promise.resolve({ hunt: 'f1', setup: { stats: {} } }); } };
  const e = target(C);
  await assert.rejects(beginCombat(store, { C, player: avatar(e), enemies: [e] }), code('old'));
  assert.deepEqual(calls, ['hunt', 'huntEnd']);
  await assert.rejects(beginCombat({ do: async () => undefined }, { C, player: avatar(e), enemies: [e] }), code('old'));
});

test('actual movement steps, cloud walk, dodge and lightning replay into a win in all three inhabited lands', async () => {
  for (const [land, map] of [['isles', C], ['peak', peak()], ['castle', castle()]]) {
    map.late?.();
    const db = memoryDb(), core = createCore(db, { HOMES: map.homes }, async () => engine); let t = now, n = 0;
    const s = createStore({ id: land, C: map, clock: () => now, call: (action, args) => core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify({ rid: `move-${++n}`, ...args })), now: t += action === 'huntEnd' ? 90000 : 100, roll: .3 }) });
    await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
    // the animals of the mountain are of level 24: a beginner who never dodges loses there, and should. Somebody far above them ends it with one blow (GAP): so two levels more than who stands there (PLAIN: one more lost by a hair, normal attacks cannot be dodged)
    await db.tx('me', async q => { const o = await q.player(); o.hero.level = levelOf(map, target(map)) + 2; o.charge = { id: 'before', at: now, v: { 19: 1 }, was: [] }; /* CHARGE: carried on from the fight before, as in the game */ o.hero.skills = [1, 16, 19, 23]; await q.savePlayer(o); });
    const e = target(map), p = newRunner('me'), W = createRace({ course: map, runners: [p], countdown: 0 });
    Object.assign(p, { x: e.x, y: e.y, z: e.z + 1.6, yaw: Math.PI });
    const I = { x: 0, z: 0, jump: false, slide: false }, hands = { me: I };
    for (let i = 0; i < 30; i++) W.step(hands);
    const d = await beginCombat(s, { C: map, W, land, player: p, enemies: [e] });
    const events = new Set();
    for (let i = 0; i < 5400 && !d.F.result; i++) {
      const current = d.F.primary, a = Math.atan2(current.x - p.x, current.z - p.z);
      const moving = Math.hypot(current.x - p.x, current.z - p.z) > 2;
      const dir = i === 79 ? a + Math.PI / 2 : a;
      d.prepare({ x: moving || i === 79 ? Math.sin(dir) : 0, z: moving || i === 79 ? Math.cos(dir) : 0,
        attack: i > 100 && i % 8 === 0, skill: i > 100 && i % 40 === 30 ? 19 : i === 98 ? 1 : 0,
        held: i > 98 && i < 168 ? 1 : 0, dodge: i === 79 }, I);
      W.step(hands);
      d.step();
      for (const q of d.F.events) events.add(q.type);
    }
    assert.ok(d.F.result === 'win' && events.has('dodge') && events.has('arc'), land);
    const result = await d.finish();
    assert.ok(result.won && result.hero.uses[19] && result.hero.uses[1]);
    s.close();
  }
});
