// A lord of the castle that falls in the middle of his own step: his blow fells you, Phoenix brings you back, and its fire is what he dies of. It was an error in the rules
// at the very moment of the win (rt_demon_boss.js done, rt_demons.js after). Real fights, no number touched, played again by the real service: a win, saved, paid once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { COURTS } from '../../web/sky/echo/rules/keep_places.js';
import { makeCourse } from '../../web/sky/places/castle.js';
import '../../web/sky/combat/rt_keep.js';
import { reached } from '../../web/sky/combat/rt_evade.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { createStore } from '../../web/sky/echo/store.js';
import { verifiedHunts } from '../../supabase/functions/echo/server.js';

const C = makeCourse(), copy = o => JSON.parse(JSON.stringify(o)), gear = Object.fromEntries(['helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact', 'cloak'].map(k => [k, k + 5])); gear.weapon = 'phoenix';
const HERO = { level: 60, wins: 99, gear, bag: Object.values(gear), found: Object.values(gear), plus: Object.fromEntries(Object.values(gear).map(id => [id, 3])) };
async function world(level) {
  const G = { now: 1.76e12, db: memoryDb(), n: 0, last: null }; G.core = createCore(G.db, undefined, verifiedHunts); let state = emptyState();
  G.do = async (action, args = {}) => { G.now += 50; if (action === 'huntEnd') G.last = copy(args); const out = await G.core.run({ staff: 'a', action, args: copy({ rid: `own-step-${++G.n}`, ...args }), now: G.now, roll: () => .4 }); state = applyAnswer(state, out); return out; };
  await G.do('start', { species: 'porsela' }); await G.do('hero', { enter: true }); await G.db.tx('a', async t => { const p = await t.player(); Object.assign(p.hero, copy(HERO), { level }); await t.savePlayer(p); }); await G.do('hello'); return G;
}
const purse = G => { const p = G.db.S.players.a; return JSON.stringify([p.hero.dust, p.hero.xp, p.hero.level, p.hero.bosses, p.dust, p.coins]); };
// It goes to him, rolls away from what is about to hit it, and strikes (n: a little faster or slower, the dice of the service are always the same here); when one more fire is enough it lets its arms hang and waits for his blow.
async function fight(G, q, n) {
  const m = new Map(), store = createStore({ call: (a, args) => G.do(a, args), id: 'x', store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, C, clock: () => G.now, patience: [4, 8] });
  await store.do('hello'); await store.do('lair', { id: q.id }); const a = await store.do('hunt', { ready: true, land: 'castle', version: HUNT_VERSION, map: C.seed, ids: [q.id] });
  const d = beginOpen(store, { C, player: Object.assign(newRunner('me'), { ...q.stand, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: [{ id: q.id, x: q.x, y: q.y, z: q.z, yaw: q.yaw }], at: G.now }), { F } = d; let fire = false;
  for (let i = 0; i < 60 * 235 && !F.result; i++) {
    const p = F.player, e = F.primary, yaw = Math.atan2(e.x - p.x, e.z - p.z), far = Math.hypot(e.x - p.x, e.z - p.z) > 2, wait = e.hp < 38 * F.stats.attack && !F.hero.revived;
    const roll = !wait && F.warnings.some(w => !w.done && !w.lies && (w.at ?? 0) - (w.source.cue?.marks.includes(w) ? w.source.cue.t : w.t || 0) < .1 + n * .01 && reached(w, p, .3));
    d.step({ x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, aim: yaw, attack: !wait && i % (9 + n % 5) === 0, dodge: roll }); if (F.events.some(v => v.type === 'heal' && v.element === 'fire') && !(e.hp > 0)) fire = true;
  }
  G.now += Math.ceil(F.frame / 60 * 1000) + 200; const before = purse(G), out = await d.finish().catch(e => ({ code: e.code })), after = purse(G); store.close(); return { F, out, fire, before, after };
}
for (const [id, level] of [['knell', 18], ['ozmarel', 34], ['vhorrak', 48], ['vesper', 60]]) test(`${id} dies of the fire of Phoenix in his own step: a win, saved, paid once`, async () => {
  const G = await world(level), q = COURTS.find(q => q.id === id); let had = 0;
  for (let i = 0; i < 24 && had < 3; i++) {
    const r = await fight(G, q, i); if (!r.fire) continue; had++;
    assert.equal(r.F.result, 'win'); assert.ok(r.out.won, JSON.stringify(r.out)); assert.notEqual(r.after, r.before, 'nothing was paid');
    await G.do('huntEnd', G.last).catch(() => 0); assert.equal(purse(G), r.after, 'paid twice');
  }
  assert.ok(had, 'the fire never felled him: this test no longer looks at anything');
});
// Straight at the same place, for the two that a real fight cannot bring there: Holle's shield swallows the fire, and the purse only runs away.
test('Holle without her shield dies of that fire: a win, never an error', async () => {
  const { load, WHO } = await import('../sky/tools/hunt-giants.mjs'), R = await load(); WHO.still = { ...WHO.careless, spell: 0, heed: 0, dodge: 0, ring: 0 }; let had = 0;
  for (let seed = 1; seed <= 60; seed++) { let fire = false, set = false; const at = 240 + seed * 97 % 900; WHO.still.rate = 3;
    const r = R.fight('holle', 'still', { seed, gear: 5, watch: F => { const h = F.hero, e = F.primary; F.stats.perk = 'phoenix'; if (F.frame > at - 75) WHO.still.rate = .0001; if (F.frame < 60) e.hp = Math.min(e.hp, Math.round(e.max * [1, .6, .3][seed % 3])); /* each of her acts */ if (F.frame < at) h.hp = h.max; else if (!set) { set = true; h.hp = e.hp = 1; h.shield = e.shield = 0; h.ward = null; } if (set && !(e.hp > 0) && F.events.some(v => v.type === 'heal' && v.element === 'fire')) fire = true; } });
    if (fire) { had++; assert.equal(r.result, 'win'); } } assert.ok(had > 5, 'only ' + had);
});
test('the purse never strikes, and one that falls while something of its own goes on is simply gone', async () => {
  const { hall } = await import('../sky/demons_hall.mjs'), { after, later, sweep } = await import('../../web/sky/combat/rt_demons.js');
  for (let seed = 1; seed <= 40; seed++) { const F = hall([{ species: 'wickpurse', z: 2 }], { seed }); F.run(12, F => { const e = F.enemies[0]; assert.ok(!e.blow); }); assert.ok(!F.seen.some(v => v.type === 'hurt')); }
  for (const n of [0, 1, 2]) { const F = hall([{ species: 'wickpurse', z: 2 }]), e = F.enemies[0], ran = []; for (let i = 0; i < 3; i++) later(e, { tick(F, e) { ran.push(i); if (i === n) { e.hp = 0; sweep(F, e); } return i === n; } }); F.frame++; after(F, e); assert.deepEqual(ran, [2, 1, 0].slice(0, 3 - n)); assert.equal(e.after.length, 0); }
});
