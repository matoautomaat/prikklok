import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../../web/sky/echo/store.js';
import { createCore, applyAnswer, emptyState, bookBits } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { ITEMS, SPECS, SLOTS, heroOf, statsOf, unlocked, changeHero, reward, gain } from '../../web/sky/echo/rules/hero.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';
import { makeCourse as castle } from '../../web/sky/places/castle.js';
import { newRunner, createRace } from '../../web/sky/sim.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_path.js';
import { createTape, decodeTape } from '../../web/sky/combat/profile_codec.js';

const now = 1760000000000, C = makeCourse();
const profile = () => heroOf({});
const code = code => e => e.code === code;
const target = (map, skip = []) => {
  const wild = wildsAt(now, map.homes).find(w => BY_ID[w.species].rarity === 'common' && !skip.includes(w.id));
  const { x, y, z } = map.homes.find(h => h.id === wild.home);
  return { id: wild.id, x, y, z, yaw: 0 };
};
// The lake guardian floats over open water. The player starts on the bank.
const avatar = e => Object.assign(newRunner('me'), { x: e.id === 'diepbek' ? 30.7 : e.x,
  y: e.id === 'diepbek' ? -44 : e.y, z: e.id === 'diepbek' ? 8 : e.z + 1.8, ground: true });
function attack(duel, spare) {
  const F = duel.F;
  for (let i = 0; i < 1500 && !F.result && !(spare && F.primary.canCapture); i++) {
    duel.step({ attack: i % 14 === 0, skill: i % 306 === 68 ? 1 : 0, held: i % 306 >= 68 && i % 306 < 131 ? 1 : 0 });
  }
  assert.ok(spare ? F.primary.canCapture : F.result === 'win', JSON.stringify([F.result, F.primary.hp, F.hero.hp]));
}
async function account(simulation = engine) {
  const db = memoryDb(), core = createCore(db, undefined, async () => simulation);
  let t = now, serial = 0;
  const store = {
    state: emptyState(), roll: .1, db,
    async do(action, args = {}) {
      t += action === 'huntEnd' ? 35000 : 100;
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
  assert.ok(statsOf(h).shield && statsOf(h).leech > 0);
  s.close(); s = createStore(opts); await s.do('hello');
  assert.deepEqual(s.state.hero, h); assert.deepEqual(s.state.creatures, original);
  const ids = C.finds.slice(0, 3).map(f => f.id);
  assert.equal((await s.do('gather', { ids })).heroXP, 9);
  assert.equal((await s.do('gather', { ids })).heroXP, undefined);
  s.close();
});

test('a saved encounter can only produce loot once, no switches between field and hunt routes', async () => {
  const store = await account(), e = target(C);
  const duel = await beginCombat(store, { C, player: avatar(e), enemies: [e], nonlethal: false });
  await assert.rejects(store.do('fightEnd', { fight: duel.hunt, choices: [] }), code('gone'));
  attack(duel, false);
  const a = await duel.finish(), body = store.request;
  assert.ok(a.won && ITEMS[a.loot]); assert.equal(a.hero.wins, 1);
  const repeats = await Promise.all([1, 2, 3].map(i => store.do('huntEnd', { ...body, rid: 'retry' + i, taps: [0, 0, 0] })));
  assert.ok(repeats.every(q => q.again && q.loot === a.loot && !q.creature));
  assert.deepEqual((await store.do('hello')).hero, a.hero);
  await assert.rejects(store.do('befriend', { wild: e.id, taps: [0, 0, 0] }), code('gone'));
  assert.equal(store.state.bag.crystals, 5);
});

test('a successful song consumes one crystal, gives an owned companion and cannot grant defeat loot', async () => {
  const store = await account(), e = target(C);
  const duel = await beginCombat(store, { C, player: avatar(e), enemies: [e, { ...e, id: 'echo', x: e.x + 2.5 }] });
  attack(duel, true); const a = await duel.finish([0, 0, 0]), body = store.request;
  assert.ok(a.ok && a.creature && a.turns === 3 && !a.loot);
  assert.equal(a.hero.catches, 1); assert.equal(a.hero.wins, 0);
  const again = await store.do('huntEnd', { ...body, rid: 'duplicate', taps: undefined });
  assert.equal(again.creature.id, a.creature.id); assert.ok(!again.loot);
  assert.ok(again.all && again.creatures.some(c => c.id === a.creature.id) && again.team.walk.includes(a.creature.id));
  assert.equal(store.state.creatures.length, 2); assert.equal(store.state.bag.crystals, 4);
  assert.ok(store.state.team.walk.includes(a.creature.id));
});

test('failed capture, dropped answer and retry on the same fight use one crystal per actual attempt', async () => {
  const store = await account();
  for (let n = 0; n < 2; n++) await store.do('befriend', { wild: target(C, store.state.gone).id, taps: [0, 0, 0] });
  const e = target(C, store.state.gone), duel = await beginCombat(store, { C, player: avatar(e), enemies: [e] });
  attack(duel, true); store.roll = .9999;
  const miss = await duel.finish([null, null, null]), body = store.request;
  assert.equal(miss.ok, false); assert.equal(miss.bag.crystals, 2);
  assert.equal((await store.do('huntEnd', body)).bag.crystals, 2);
  await assert.rejects(store.do('huntEnd', { ...body, rid: 'another' }), code('old'));
  // Editing even a harmless setting before a committed failed song cannot
  // substitute another history, even if it would end with the same HP.
  const rewritten = createTape();
  for (const input of decodeTape(body.tape)) rewritten.push({ ...input, assist: .96 });
  await assert.rejects(store.do('huntEnd', { ...body, attempt: 1, tape: rewritten.encode(), rid: 'rewritten-prefix' }), code('old'));
  assert.equal(store.db.dump().players.me.bag.crystals, 2);
  store.roll = 0; duel.F.capture(false); // retry immediately, before the next simulation frame
  const caught = await duel.finish([0, 0, 0], 'paper');
  assert.equal(caught.ok, true); assert.equal(caught.bag.crystals, 1); assert.equal(caught.bag.lanterns.paper, 4);
  assert.equal(store.state.creatures.length, 4);
});

test('server ignores forged stats, rejects fabricated results, movements, casts and old fights', async () => {
  const store = await account(), e = target(C), p = avatar(e);
  const first = await beginCombat(store, { C, player: p, enemies: [e] });
  const envelope = { land: 'isles', player: p, enemies: [e], nonlethal: true };
  await assert.rejects(store.do('hunt', envelope), code('old'));
  await assert.rejects(store.do('hunt', { ...envelope, map: C.seed + 1, version: HUNT_VERSION }), code('old'));
  const a = await store.do('hunt', { land: 'isles', version: HUNT_VERSION, map: C.seed, player: p, enemies: [{ ...e, hp: 1, level: 60 }], nonlethal: true, stats: { attack: 200 } });
  assert.equal(a.setup.stats.attack, statsOf(store.state.hero).attack);
  assert.equal(a.setup.enemies[0].hp, undefined);
  const row = [1, p.x, p.y, p.z, p.yaw, 0, 0, 0, 1, 0, 0, null, null, 1];
  const finish = (tape, args) => store.do('huntEnd', { hunt: a.hunt, attempt: 0, tape, ...args });
  await assert.rejects(finish([row], { hunt: first.hunt }), code('bad'));
  await assert.rejects(finish([row], { hunt: 'nothing' }), code('gone'));
  const tape = createTape(); tape.push({});
  await assert.rejects(finish(tape.encode(), { taps: [0, 0, 0] }), code('not_ready'));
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
  await assert.rejects(engine.replay(fight, tape.encode(), [], 80), code('bad'));
  assert.equal((await engine.replay(fight, tape.encode(), [], 81)).result, 'escape');
  await assert.rejects(engine.replay({ ...fight, setup: { ...fight.setup, version: 'expired' } }, tape.encode(), [], 100), code('old'));
  await assert.rejects(engine.replay({ ...fight, setup: { ...fight.setup, map: 99 } }, tape.encode(), [], 100), code('old'));
  tape.push({ attack:true });
  await assert.rejects(store.do('huntEnd', { hunt, attempt:0, tape:tape.encode() }), code('bad'));
  assert.equal(store.db.dump().fights[hunt].result, null);
  const left = await store.do('huntEnd', { hunt, retreat:true });
  assert.equal(left.how, 'left');
  assert.equal(store.state.hero.wins, 0);
});

test('Sovereign quest, all powers, level cap, mastery and secret armour', () => {
  const h = profile(), win = (boss, caught = false) => reward(h, { boss, caught, casts: [1, 1], reactions: ['surge'], level: 15 }, () => .25);
  assert.equal(win('raijin').loot, 'thunder'); assert.equal(h.quest, 1);
  assert.equal(win('sovereign').loot, 'celestial'); assert.equal(h.quest, 2);
  assert.ok(!unlocked(h, 37) && !h.bag.includes('titan'));
  assert.equal(win(null, true).loot, undefined);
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
      for (const g of map.guards.filter(g => g.giant)) {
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
  const win = (boss, dice = [], caught = false) => reward(h, { boss, caught, casts: [], reactions: [], level: 1 }, () => dice.shift() ?? .1);
  // One of each grade at every forge, with no duplicates until a pool is exhausted.
  for (const gradeRoll of [.99, .7, .45, .2, .08, .02, .005]) {
    for (let i = 0; i < 18; i++) win(null, [.99, gradeRoll, .5]);
  }
  for (const n of [.1, .5, .9]) win(null, [.002, n]);
  for (const boss of ['raijin', 'nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'sovereign']) win(boss);
  win(null, [], true); gain(h, 50000);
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
    for (let i = 0; i < (id === 'phoenix' ? 100 : 75); i++) {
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
  assert.ok(check('blood').events.some(e => e.type === 'heal'));
  assert.ok(check('celestial').fields.has('wind'));
  assert.ok(check('echo').events.some(e => e.echo));
});

test('a retreat returns the visitor safely and a new phone still sees the same travellers after repeated captures', async () => {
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
      attack(duel, true); const result = await duel.finish([0, 0, 0]);
      assert.ok(result.ok && !result.loot);
    }
    const ids = s.state.creatures.map(c => c.id);
    for (const team of [s.state.party, s.state.team.walk, s.state.team.fight]) {
      assert.equal(team.length, ids.length); assert.equal(new Set(team).size, team.length); assert.ok(team.every(id => ids.includes(id)));
    }
  }
  assert.equal(s.state.creatures.length, 3); assert.equal(s.state.bag.crystals, 3);
  assert.ok(data.get('echo.world.traveller').length < 50000, 'the recording is not stored in the save');
  s.close();
});

function fightBoss(duel, capture = false) {
  for (let i = 1; i < 3000 && !duel.F.result && !(capture && duel.F.primary.canCapture); i++) {
    const { player, primary, warnings, hero } = duel.F;
    const dodge = !hero.dodgeCd && warnings.some(s => s.progress > .89 && !s.started);
    const toward = Math.atan2(primary.x - player.x, primary.z - player.z);
    const move = dodge ? toward + Math.PI / 2 : toward;
    const run = dodge || Math.hypot(player.x - primary.x, player.z - primary.z) > 3.2;
    const skill = !hero.cd[23] ? 23 : !hero.cd[1] ? 1 : !hero.cd[7] ? 7 : 0;
    const wait = warnings.some(s => s.progress > .67 && !s.started);
    duel.advance({ dodge, x: run ? Math.sin(move) : 0, z: run ? Math.cos(move) : 0, attack: !wait && !skill, skill: wait ? 0 : skill, held: 1 });
  }
}

test('a generic stagger window is insufficient for the Raijin song', async () => {
  const state = { canCapture: true }, s = await account({ ...engine, replay: () => state });
  const e = { x: 54, y: 2.4, z: -20, yaw: 0, id: 'raijin', boss: 'raijin' };
  const duel = await beginCombat(s, { C, player: avatar(e), enemies: [e] });
  duel.step();
  for (const [phase, left] of [[2, .1], [3, .31], [3, 0]]) {
    Object.assign(state, { phase, left });
    await assert.rejects(duel.finish([0, 0, 0]), code('not_ready'));
  }
  assert.equal((await s.do('hello')).bag.crystals, 5);
  assert.ok(!s.state.hero.raijinCaught);
});

test('Raijin trades defeat loot for a single elder Inkra and remains available to challenge', async () => {
  const s = await account(), boss = { x: 54, y: 2.4, z: -20, yaw: 0, id: 'raijin', boss: 'raijin' };
  const challenge = () => beginCombat(s, { C, player: avatar(boss), enemies: [boss], nonlethal: true });
  for (const choice of [{ equip: 'offhand0' }, { equip: 'bow0' }, { load: 1 }, { spec: 5 }]) await s.do('hero', choice);
  const duel = await challenge(), { F } = duel, taps = [0, 0, 0];
  assert.ok(F.primary.capturable && !F.nonlethal && !F.primary.canCapture);
  duel.step();
  await assert.rejects(duel.finish(taps), code('not_ready'));
  assert.equal(s.state.bag.crystals, 5);
  F.nonlethal = true;
  fightBoss(duel, true);
  assert.equal(F.primary.phase, 3);
  assert.ok(F.primary.canCapture && F.primary.hp > 0 && F.primary.hp <= F.primary.max * .3);
  s.roll = .9999;
  const miss = await duel.finish(taps);
  assert.ok(!miss.ok && !s.state.hero.raijinCaught && !s.state.gone.includes('raijin'));
  assert.equal(s.state.bag.crystals, 4);
  F.capture(false); s.roll = 0;
  const out = await duel.finish(taps, 'paper'), c = out.creature, body = s.request;
  assert.ok(out.ok && out.how === 'caught' && !out.loot && !out.got);
  assert.equal(out.hero.catches, 1); assert.equal(out.hero.wins, 0); assert.equal(out.hero.quest, 0);
  assert.ok(out.hero.raijinCaught && !out.hero.bosses.raijin && !out.hero.bag.includes('thunder'));
  assert.deepEqual([c.species, c.stage, c.level, c.elder, c.hue, c.temper, c.from], ['inkra', 1, 12, true, 'moon', 'brave', 'crags']);
  assert.ok(out.team.walk.includes(c.id) && out.team.fight.includes(c.id) && out.party.includes(c.id));
  assert.equal(out.book.inkra, bookBits(c));
  assert.ok(out.stars.some(s => s.species === 'inkra' && s.fresh.includes('caught')));
  const again = await s.do('huntEnd', { ...body, taps: undefined, rid: 'claim-defeat' });
  assert.ok(again.again && !again.loot && again.creature.id === c.id);
  const state = await s.do('hello');
  assert.equal(state.creatures.length, 2); assert.equal(state.bag.crystals, 3);
  assert.equal(state.bag.lanterns.paper, 4); assert.deepEqual(state.hero, out.hero);
  assert.ok(!state.gone.includes('raijin'));
  const rematch = await challenge();
  assert.ok(!rematch.F.primary.capturable && !rematch.F.nonlethal);
  await assert.rejects(s.do('huntEnd', { ...body, hunt: rematch.hunt, rid: 'second-elder', attempt: 0 }), code('bad'));
  fightBoss(rematch);
  const win = await rematch.finish();
  assert.equal(win.loot, 'thunder'); assert.equal(win.hero.quest, 1); assert.equal(win.hero.bosses.raijin, 1);
  assert.equal(win.hero.catches, 1); assert.equal(s.state.creatures.length, 2); assert.equal(s.state.bag.crystals, 3);
});

test('all seven bosses on their own maps award the correct equipment and unlock the Sovereign only after the quest', async () => {
  const P = peak(); P.late();
  for (const [map, land] of [[C, 'isles'], [P, 'peak']]) {
    const s = await account();
    for (const choice of [{ equip: 'offhand0' }, { equip: 'bow0' }, { load: 1 }, { spec: 5 }]) await s.do('hero', choice);
    const challengers = land === 'peak' ? map.guards.filter(g => g.giant) : ['raijin', 'sovereign'].map(id => ({ x: 54, y: 2.4, z: -20, yaw: 0, id }));
    const battle = e => beginCombat(s, { C: map, land, player: avatar(e), enemies: [{ ...e, boss: e.id }] });
    if (land === 'isles') await assert.rejects(battle(challengers[1]), code('locked'));
    for (const g of challengers) {
      if (land === 'peak') await s.do('lair', { id: g.id });
      const duel = await battle(g);
      assert.equal(duel.F.primary.capturable, g.id === 'raijin');
      assert.equal(duel.F.nonlethal, false);
      fightBoss(duel);
      assert.equal(duel.F.result, 'win', g.id);
      const out = await duel.finish();
      assert.equal(out.hero.bosses[g.id], 1); assert.ok(ITEMS[out.loot].perk);
      if (land === 'peak') assert.ok(out.giants[g.id].n === 1 && out.first && out.got.thing);
    }
    if (land === 'isles') {
      assert.equal(s.state.hero.quest, 2); assert.ok(!s.state.hero.sovereign);
      const e = wildsAt((await s.do('hello')).now, map.homes).find(w => BY_ID[w.species].rarity === 'common');
      const home = map.homes.find(h => h.id === e.home);
      const duel = await beginCombat(s, { C, player: avatar(home), enemies: [{ ...home, id: e.id }] });
      attack(duel, true); const out = await duel.finish([0, 0, 0]);
      assert.ok(out.hero.sovereign && out.hero.bag.includes('titan'));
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

test('actual movement steps, levitation, dodge and lightning replay into a successful song in all three inhabited lands', async () => {
  for (const [land, map] of [['isles', C], ['peak', peak()], ['castle', castle()]]) {
    map.late?.();
    const s = createStore({ id: land, C: map, clock: () => now });
    await s.do('start', { species: 'porsela' });
    const e = target(map), p = newRunner('me'), W = createRace({ course: map, runners: [p], countdown: 0 });
    Object.assign(p, { x: e.x, y: e.y, z: e.z + 1.6, yaw: Math.PI });
    const I = { x: 0, z: 0, jump: false, slide: false }, hands = { me: I };
    for (let i = 0; i < 30; i++) W.step(hands);
    const d = await beginCombat(s, { C: map, W, land, player: p, enemies: [e] });
    const events = new Set();
    for (let i = 0; i < 900 && !d.F.primary.canCapture; i++) {
      const current = d.F.primary, a = Math.atan2(current.x - p.x, current.z - p.z);
      const moving = Math.hypot(current.x - p.x, current.z - p.z) > 2;
      const dir = i === 79 ? a + Math.PI / 2 : a;
      d.prepare({ x: moving || i === 79 ? Math.sin(dir) : 0, z: moving || i === 79 ? Math.cos(dir) : 0,
        attack: i > 100 && i % 8 === 0, skill: i === 34 ? 19 : i === 98 ? 1 : 0,
        held: i > 98 && i < 168 ? 1 : 0, dodge: i === 79 }, I);
      W.step(hands);
      d.step();
      for (const q of d.F.events) events.add(q.type);
    }
    assert.ok(d.F.primary.canCapture && events.has('dodge') && events.has('arc'), land);
    const result = await d.finish([0, 0, 0]);
    assert.ok(result.ok && result.hero.uses[19] && result.hero.uses[1]);
    s.close();
  }
});
