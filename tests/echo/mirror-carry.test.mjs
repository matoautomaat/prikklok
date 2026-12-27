// 55 Mirror Self from one fight into the next, counted by the service itself: the real rules, the real store, the real replay (the world of charges-carry.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { moodOf, groupOf } from '../../web/sky/echo/rules/mood.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { carryIn, carryOut, ahead } from '../../web/sky/combat/rt_carry.js';
import { needOf, storeOf } from '../../web/sky/echo/rules/spells.js';
import { applyAnswer } from '../../web/sky/echo/rules/core.js';
import { roomAt } from '../../web/sky/echo/rules/depths.js';
import { courseOf, bless } from '../../web/sky/combat/profile_depths.js';
import { beginPractice, SPOTS } from '../../web/sky/combat/practice.js';
import { clear } from '../../web/sky/camera.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { createTickets } from '../../web/sky/combat/tickets.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { HUNT_PART, TICKET, NEAR_MAX } from '../../web/sky/echo/rules/hunt.js';

const C = makeCourse(), code = c => e => e.code === c, copy = o => JSON.parse(JSON.stringify(o)), T0 = 1760000000000;
const nap = ms => new Promise(r => setTimeout(r, ms));
const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
async function world({ level = 9, engine = serverEngine } = {}) {
  const G = { now: T0, db: memoryDb(), core: null };
  G.core = createCore(G.db, undefined, async () => engine);
  G.run = (action, args = {}) => G.core.run({ staff: 'me', action, args: copy(args), now: G.now, roll: () => .4 });
  G.me = () => G.db.S.players.me;
  G.phone = (storage = box(), extra = {}) => {
    const line = { sent: [], before: null, after: null }, call = async (action, args) => { line.sent.push(action + (args.ready ? '+' : '')); if (line.before) await line.before(action, args); const a = await G.run(action, args); if (line.after) await line.after(action, args); return a; };
    return Object.assign(createStore({ call, id: 'me', store: storage, C, clock: () => G.now, patience: [4, 8], ...extra }), { line, storage });
  };
  await G.run('start', { species: 'porsela' }); await G.run('hero', { enter: true });
  G.me().hero = Object.assign(heroOf({}), { level, wins: 9 });
  return G;
}
// Who lives together, and where you can stand to fight them.
function spots(now, many = 1, area = null) {
  const by = Map.groupBy(wildsAt(now, C.homes), w => w.home), out = [];
  for (const [home, l] of by) {
    const h = C.homes.find(q => q.id === home); if (l.length < many || area && h.area !== area || h.kind === 'water' || h.kind === 'air') continue;
    const at = (a, d) => { const x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d; return { x, z, y: floorAt(C, x, z, h.y + .4) }; };
    const list = l.slice(0, many).map((w, i) => ({ id: w.id, ...(i ? at(i * 2.1, 1.6) : { x: h.x, y: h.y, z: h.z }), yaw: 0 })), me = at(Math.PI, 2);
    if ([...list.slice(1), me].every(q => Math.abs(q.y - h.y) < .5 && clear(C, h.x, h.y + 1, h.z, q.x, q.y + 1, q.z) === 1)) out.push({ home, list, me, wild: l });
  }
  return out;
}
const ask = (s, spot) => s.do('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: spot.wild.slice(0, NEAR_MAX).map(w => w.id) });
function begin(G, s, a, spot, more = {}) {
  const player = Object.assign(newRunner('me'), { ...spot.me, yaw: 0, vx: 0, vz: 3, ground: true });
  return beginOpen(s, { C, player, ticket: { hunt: a.hunt, at: a.at, setup: a.setup, charge: a.charge }, animals: spot.list, at: G.now, ...more });
}
function fight(G, d, max = 5000) {
  const { F } = d;
  for (let i = 0; i < max && !F.result; i++) { const e = F.enemies.filter(q => q.hp > 0).sort((a, b) => Math.hypot(a.x - F.player.x, a.z - F.player.z) - Math.hypot(b.x - F.player.x, b.z - F.player.z))[0], yaw = Math.atan2(e.x - F.player.x, e.z - F.player.z), far = Math.hypot(e.x - F.player.x, e.z - F.player.z) > 1.9; d.step({ attack: i === 0 || i % 14 === 0, x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, dodge: i % 97 === 50 }); }
  G.now += Math.ceil(F.frame / 60 * 1000) + 200;
  return F.result;
}


const uses = d => carryOut(d.F), next = async (G, s, i = 0) => { const spot = spots(G.now).filter(q => !G.me().gone?.includes(q.list[0].id))[i], a = await ask(s, spot); return begin(G, s, a, spot); };
const mine = async () => { const G = await world({ level: 30 }), s = G.phone(); G.me().hero.skills = [55, 1, 2]; await s.do('hello'); return [G, s]; };
const play = (d, n, at = {}) => { for (let i = 0; i < n && !d.F.result; i++) { d.step({ skill: at[i] || 0 }); } };
// The spell full, as if you had filled it before.
const full = G => { G.me().charge = { id: 'before', at: G.now, v: { 55: 1 } }; };

test('the copies of one fight stand in the next with what is left, and the service comes to the same', async () => {
  const [G, s] = await mine(); full(G); await s.do('hello'); const d = await next(G, s); assert.ok(d.F.stats.skills.includes(55)); d.step({ skill: 55 }); play(d, 60); assert.equal(d.F.hero.mirror?.all.length, 3);
  assert.equal(fight(G, d), 'win'); const until = uses(d).mirror; assert.ok(until > d.open.at + 10000); const paid = await d.finish(); assert.ok(paid.won); assert.equal(G.me().charge.v.mirror, until, 'the replay of the service'); assert.equal(s.state.charge.v.mirror, until);
  const e = await next(G, s); assert.equal(e.F.hero.mirror.all.length, 3); assert.equal(uses(e).mirror, until); assert.equal(fight(G, e), 'win'); assert.ok((await e.finish()).won); assert.deepEqual(G.me().charge.v, uses(e));
  G.now = until + 5000; const f = await next(G, s); assert.equal(f.F.hero.mirror ?? null, null, 'their time is over'); s.close();
});
test('a phone that says they are still there is not believed; a fight that says it began earlier is refused', async () => {
  const [G, s] = await mine(), spot = spots(G.now)[0], a = await ask(s, spot), lie = { id: '', at: 9e15, v: { mirror: G.now + 17000 } };
  const d = begin(G, s, { ...a, charge: lie }, spot); assert.equal(d.F.hero.mirror.all.length, 3); fight(G, d); await d.finish().catch(() => {}); assert.ok(!(G.me().charge?.v.mirror > 0), JSON.stringify(G.me().charge));
  full(G); await s.do('hello'); const e = await next(G, s); e.step({ skill: 55 }); fight(G, e); await e.finish(); const until = G.me().charge.v.mirror; assert.ok(until > 0); G.now = until + 9000;
  const q = spots(G.now).filter(q => !G.me().gone?.includes(q.list[0].id))[0], b = await ask(s, q), back = begin(G, s, b, q, { at: e.open.at + 200 }); fight(G, back); await assert.rejects(back.finish()); s.close();
});
test('old states, without that number, go on as before', async () => { const [G, s] = await mine(); G.me().charge = { id: 'x', at: 1, v: { 1: 1 } }; await s.do('hello'); const d = await next(G, s); assert.equal(d.F.hero.mirror ?? null, null); fight(G, d); assert.ok((await d.finish()).won); assert.equal(G.me().charge.v.mirror, 0); s.close(); });
