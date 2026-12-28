// The page is closed in the finishing film of a castle lord: the won fight lies on the phone before the first picture and is paid once when the game opens again.
// The castle has an F.horde too, just as the Hundred Wicks (F.horde.ticket) that are paid by their run: hold() took both for a run, and the win was lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { newRun } from '../../web/sky/echo/rules/wicks.js';
import { createStore } from '../../web/sky/echo/store.js';
import { makeCourse } from '../../web/sky/places/castle.js';
import { newRunner } from '../../web/sky/sim.js';
import '../../web/sky/combat/rt_keep.js';
import { beginHall, beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { courseOf, setupOf, ticketOf } from '../../web/sky/combat/profile_wicks.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { verifiedHunts } from '../../supabase/functions/echo/server.js';

const C = makeCourse(); C.late?.();
const nap = ms => new Promise(r => setTimeout(r, ms)), until = async f => { for (let i = 0; i < 1000; i++) { if (f()) return; await nap(5); } assert.fail('it never came: ' + f); };
const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; }, kept = b => JSON.parse(b.getItem('echo.hunt.me') || '[]');

// somebody of level 60 in good things, with this great spell on the bar and full
async function world(id) {
  const db = memoryDb(), core = createCore(db, undefined, verifiedHunts), G = { now: 1760000000000, bills: [] };
  G.run = async (action, args = {}) => { G.now += 50; const a = await core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify(args)), now: G.now, roll: () => .4 }); if (action === 'huntEnd') G.bills.push(a); return a; };
  G.me = () => db.tx('me', q => q.player()); G.page = b => createStore({ call: G.run, id: 'me', store: b, C, clock: () => G.now, patience: [4, 8] });
  await G.run('start', { species: 'porsela', rid: 'hold-one' }); await G.run('hero', { enter: true, rid: 'hold-two' });
  await db.tx('me', async q => {
    const p = await q.player(), h = p.hero = heroOf(p.hero), gear = Object.fromEntries(['offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact', 'cloak'].map(k => [k, k + '6'])); gear.weapon = 'sword6';
    Object.assign(h, { level: 60, gear, bag: [...new Set([...h.bag, ...Object.values(gear)])], plus: Object.fromEntries(Object.values(gear).map(k => [k, 5])), won: [id], skills: [id, 1, 23, 42] }); p.charge = { id: 'full', at: G.now, v: { [id]: 1 }, was: [] }; await q.savePlayer(p);
  }); return G;
}
// fights until the great spell ends the lord: -> the recorder in the step in which the page begins the film (F.finale), or null: this fight went another way
async function toFilm(G, s, lord, id, k) { // k: another try fights with another rhythm
  const g = C.guards.find(q => q.id === lord); await s.do('hello'); await s.do('lair', { id: lord }); const a = await s.do('hunt', { ready: true, land: 'castle', version: HUNT_VERSION, map: C.seed, ids: [lord] });
  const d = beginOpen(s, { C, player: Object.assign(newRunner('me'), { ...g.stand, ground: true }), ticket: a, animals: [{ id: lord, ...lairSpot(g) }], at: G.now }), { F } = d;
  for (let i = 0; i < 16000 && !F.result; i++) {
    const p = F.player, e = F.primary, yaw = Math.atan2(e.x - p.x, e.z - p.z), far = Math.hypot(e.x - p.x, e.z - p.z) > 2.4;
    const danger = F.warnings.some(w => !w.started && w.progress > .6 + k * .04 && w.source?.demon), other = i % 40 === 7 && F.stats.skills.find(q => q !== id && F.hero.charge[q] >= 1);
    d.advance({ x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, aim: yaw, attack: i % (8 + k % 3) === 0, dodge: danger && i % 12 === 0, ...(e.hp < e.max * .12 && i % 9 === 4 ? { skill: id } : other ? { skill: other } : {}) });
    if (F.finale) { G.now += F.t * 1000 + 500; return d; }
  } return null;
}
for (const [lord, id] of [['vesper', 64], ['vesper', 65], ['vesper', 53], ['knell', 64], ['ozmarel', 64]]) test(`${lord}, great spell ${id}: closed in the film, the win is there and counts once`, async () => {
  let G, b, s, d; for (let i = 0; i < 12 && !d; i++) { G = await world(id); b = box(); s = G.page(b); d = await toFilm(G, s, lord, id, i); if (!d) s.close(); } assert.ok(d, 'the spell never was the last blow');
  assert.equal(d.F.finale.skill, id); assert.ok(d.F.horde && !d.F.horde.ticket); G.bills.length = 0; const n = (await G.me()).giants[lord].n;
  d.hold(); assert.equal(kept(b).length, 1, 'on the phone before the first picture'); await nap(30); assert.equal(G.bills.length, 0, 'not while the film plays'); // the page is gone: no finish()
  const t = G.page(b); t.do('hello').catch(() => {}); await until(() => G.bills.length && !kept(b).length); t.close(); assert.equal(G.bills[0].won, true); const one = await G.me(); assert.equal(one.giants[lord].n, n + 1);
  const u = G.page(b); await u.do('hello'); await nap(30); u.close(); assert.equal(G.bills.length, 1, 'opened again: nothing more is sent');
  await d.finish().catch(() => {}); s.close(); const two = await G.me(); assert.equal(two.giants[lord].n, n + 1); assert.equal(two.hero.xp, one.hero.xp); assert.equal(two.hero.crystals, one.hero.crystals); // the first page was not gone after all
});
test('a hall of the Hundred Wicks is not laid ready: its run pays', () => {
  const T = structuredClone(ticketOf(newRun(5))), held = [], d = beginHall({ hold: (...q) => { held.push(q); return 'x'; }, do: async () => ({}) }, { C: courseOf(T.plan), player: undefined, setup: setupOf(T), hunt: 'h' });
  for (let i = 0; i < 30; i++) d.advance({}); assert.ok(d.F.horde.ticket); d.hold(); assert.equal(held.length, 0);
});
