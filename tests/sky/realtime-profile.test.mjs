import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../../web/sky/echo/store.js';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { ITEMS, SPECS, SLOTS, heroOf, statsOf, unlocked, changeHero, reward, gain } from '../../web/sky/echo/rules/hero.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';
import { makeCourse as castle } from '../../web/sky/places/castle.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';
import * as engine from '../../web/sky/combat/profile_replay.js';

const now = 1760000000000, C = makeCourse();
const profile = () => heroOf({});
const code = code => e => e.code === code;
const target = (map, skip = []) => {
  const wild = wildsAt(now, map.homes).find(w => BY_ID[w.species].rarity === 'common' && !skip.includes(w.id));
  const { x, y, z } = map.homes.find(h => h.id === wild.home);
  return { id: wild.id, x, y, z, yaw: 0 };
};
const avatar = e => Object.assign(newRunner('me'), { x: e.x, y: e.y, z: e.z + 1.8, ground: true });
function attack(duel, spare) {
  const F = duel.F;
  for (let i = 0; i < 1500 && !F.result && !(spare && F.primary.canCapture); i++) {
    duel.step({ attack: i % 14 === 0, skill: i % 306 === 68 ? 1 : 0, held: i % 306 >= 68 && i % 306 < 131 ? 1 : 0 });
  }
  assert.ok(spare ? F.primary.canCapture : F.result === 'win', JSON.stringify([F.result, F.primary.hp, F.hero.hp]));
}
async function account() {
  const db = memoryDb(), core = createCore(db, undefined, async () => engine);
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
    assert.ok(SLOTS[i.slot] && i.name.every(Boolean));
    changeHero(h, { equip: i.id });
    assert.equal(h.gear[i.slot], i.id);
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
  store.roll = 0; duel.F.capture(false); duel.step({});
  const caught = await duel.finish([0, 0, 0], 'paper');
  assert.equal(caught.ok, true); assert.equal(caught.bag.crystals, 1); assert.equal(caught.bag.lanterns.paper, 4);
  assert.equal(store.state.creatures.length, 4);
});

test('server ignores forged stats, rejects fabricated results, movements, casts and old fights', async () => {
  const store = await account(), e = target(C), p = avatar(e);
  const first = await beginCombat(store, { C, player: p, enemies: [e] });
  const a = await store.do('hunt', { land: 'isles', player: p, enemies: [{ ...e, hp: 1, level: 60 }], nonlethal: true, stats: { attack: 200 } });
  assert.equal(a.setup.stats.attack, statsOf(store.state.hero).attack);
  assert.equal(a.setup.enemies[0].hp, undefined);
  const row = [1, p.x, p.y, p.z, p.yaw, 0, 0, 0, 1, 0, 0, null, null, 1];
  const finish = (tape, args) => store.do('huntEnd', { hunt: a.hunt, attempt: 0, tape, ...args });
  await assert.rejects(finish([row], { hunt: first.hunt }), code('gone'));
  await assert.rejects(finish([row], { taps: [0, 0, 0] }), code('not_ready'));
  await assert.rejects(finish([row], { result: 'win', loot: 'echo' }), code('bad'));
  for (const [k, v] of [[0, 999999], [1, 0], [4, null], [8, 1024], [9, 37], [10, 4], [13, 3]]) {
    const fake = row.slice(); fake[k] = v;
    await assert.rejects(finish([fake]), code('bad'));
  }
  assert.equal(store.state.bag.crystals, 5); assert.equal(store.state.hero.wins, 0);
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
