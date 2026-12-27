// The charges of your spells go with you from fight to fight (rt_carry.js, hunt.js: carried and carry). The real rules, the real store, a bad line, and somebody who cheats.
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

const uses = d => carryOut(d.F), run = (d, n) => { for (let i = 0; i < n && !d.F.result; i++) d.step({ attack: i % 14 === 0 }); }, flee = (G, d) => { d.step({ escape: true }); G.now += Math.ceil(d.F.frame / 60 * 1000) + 3000; };
const next = async (G, s, i = 0) => { const spot = spots(G.now).filter(q => !G.me().gone?.includes(q.list[0].id))[i], a = await ask(s, spot); return begin(G, s, a, spot); };
const saved = G => G.me().charge?.v;

test('what is left after a won fight is there in the next one: whole charges and the half filled ring', async () => {
  const G = await world(), s = G.phone(), d = await next(G, s), first = uses(d); assert.equal(fight(G, d), 'win'); const end = uses(d);
  assert.notDeepEqual(end, first); await d.finish(); assert.deepEqual(saved(G), end); assert.deepEqual(s.state.charge.v, end);
  const e = await next(G, s); assert.deepEqual(uses(e), end); assert.equal(fight(G, e), 'win'); assert.ok((await e.finish()).won, 'the service began with the same'); assert.deepEqual(saved(G), uses(e)); s.close();
});
test('running away and losing keep them too, and the next fight does not wait for the answer', async () => {
  const G = await world(), s = G.phone(), d = await next(G, s); run(d, 90); flee(G, d); assert.equal(d.F.result, 'escape'); const end = uses(d);
  let open; const gate = new Promise(r => { open = r; }); s.line.before = a => a === 'huntEnd' ? gate : null; d.keep(); assert.equal(saved(G), undefined);
  const e = await next(G, s, 1); assert.deepEqual(uses(e), end, 'the phone counted it itself'); assert.equal(e.open.from, d.hunt); const r = fight(G, e), p = e.finish(); open(); s.line.before = null;
  const out = await p; assert.equal(out.how, r); assert.deepEqual(saved(G), uses(e)); s.close();
  const L = await world({ level: 1 }), t = L.phone(), f = await next(L, t, 1 /* PLAIN: a bambas; the softest ones leave somebody who only stands there alive for two minutes now */); for (let i = 0; i < 7000 && !f.F.result; i++) f.step({ attack: i < 50 && i % 14 === 0 });
  assert.equal(f.F.result, 'lose'); { L.now += f.F.frame * 17 + 200; const o = await f.finish(); assert.equal(o.how, 'lose'); assert.deepEqual(saved(L), uses(f)); } t.close();
});
test('closing the app and another land: they are in your own state, per spell, also of a spell you do not carry now', async () => {
  const G = await world(), s = G.phone(), d = await next(G, s); fight(G, d); await d.finish(); const end = uses(d); s.close();
  const again = G.phone(); await again.do('hello'); assert.deepEqual(again.state.charge.v, end);
  const old = G.me().hero.skills.slice(), other = [38, 19, 23, 9].filter(id => !old.slice(0, 3).includes(id)); G.me().hero.skills = [...other, ...old].slice(0, 4);
  const e = await next(G, again); assert.ok(e.F.stats.skills.some(id => !(id in end))); fight(G, e); await e.finish();
  for (const id in end) if (!e.F.stats.skills.includes(+id)) assert.equal(saved(G)[id], end[id], 'a spell you put away keeps what it had');
  G.me().hero.skills = old; const f = await next(G, again); for (const id of f.F.stats.skills) assert.equal(uses(f)[id], saved(G)[id]); again.close();
});
test('the numbers come from the service: a phone that says it has more is not believed, and the same end counts once', async () => {
  const G = await world(), s = G.phone(), spot = spots(G.now)[0], a = await ask(s, spot), full = { id: '', at: 9e15, v: Object.fromEntries(a.setup.stats.skills.map(id => [id, 99])) };
  const cheat = beginOpen(s, { C, player: Object.assign(newRunner('me'), { ...spot.me, yaw: 0, vx: 0, vz: 3, ground: true }), ticket: { ...a, charge: full }, animals: spot.list, at: G.now });
  run(cheat, 60); flee(G, cheat); assert.ok(Object.values(uses(cheat)).every(n => n >= 1)); await cheat.finish().catch(() => {});
  assert.ok(Object.values(saved(G) || {}).some(n => n < 1), JSON.stringify(saved(G)));
  const d = await next(G, s); fight(G, d); await d.finish(); const kept = copy(G.me().charge), out = await G.run('huntEnd', { hunt: d.hunt, open: { ...d.open, from: 'x', charge: { 1: 3 } }, tape: 'AAAA' });
  assert.ok(out.again); assert.deepEqual(G.me().charge, kept); assert.deepEqual(out.charge.v, kept.v); s.close();
});
test('refused or broken off: what you had stays; two phones at once: nothing gets fuller', async () => {
  const G = await world(), s = G.phone(), d = await next(G, s); fight(G, d); await d.finish(); const kept = copy(saved(G));
  const e = await next(G, s); run(e, 40); assert.equal(e.broken(), null); assert.deepEqual(saved(G), kept); G.now += 5000;
  await assert.rejects(G.run('huntEnd', { hunt: 'open-nothing', open: e.open, tape: 'AAAA' })); assert.deepEqual(saved(G), kept);
  const one = await next(G, s), T = G.now; run(one, 60); const late = one.open.from; G.now = T + 9000; // this phone began, then another one of yours finished a fight
  const two = await next(G, s, 1); fight(G, two); await two.finish(); const now = copy(saved(G)); assert.equal(late, d.hunt);
  one.step({ escape: true }); await one.finish(); for (const id in now) assert.ok(saved(G)[id] <= now[id]); s.close();
});
test('a save from before has none and opens as it did; a spell never used begins as always', async () => {
  const G = await world(), s = G.phone(); assert.equal(G.me().charge, undefined); await s.do('hello'); assert.equal(s.state.charge ?? null, null); assert.deepEqual(ahead(s), { id: '', at: 0, v: {} });
  const d = await next(G, s); assert.deepEqual(uses(d), Object.fromEntries(d.F.stats.skills.map(id => [id, storeOf(id) > 1 ? 1 : 0]))); s.close();
});
test('the straw figure fills nothing that is kept', async () => {
  const G = await world(), s = G.phone(), d = await next(G, s); fight(G, d); await d.finish(); const kept = copy(G.me().charge), sent = s.line.sent.length;
  const player = Object.assign(newRunner('me'), { x: 5.6, y: 1, z: 5, yaw: 0, vx: 0, vz: 0, ground: true });
  const y = beginPractice({ C, W: null, player, stats: d.F.stats, spots: SPOTS.map(q => ({ ...q, y: floorAt(C, q.x, q.z, 3) })) }); for (let i = 0; i < 300; i++) y.step({ attack: i % 14 === 0 });
  await y.finish(); assert.deepEqual(G.me().charge, kept); assert.equal(s.line.sent.length, sent); s.close();
});
test('the endless rooms: what you have goes in, from room to room and out again', async () => {
  const G = await world(), go = (op, more = {}) => G.run('deep', { op, version: HUNT_VERSION, map: 0, ...more }); G.me().charge = { id: 'before', at: 1, v: { [G.me().hero.skills[0]]: 2.5 } };
  await go('open'); const r = roomAt(G.me().depths.run), a = await go('room', { map: courseOf(r.layout).seed }); assert.equal(a.setup.charge[G.me().hero.skills[0]], 2.5);
  const same = await go('room', { map: courseOf(r.layout).seed }); assert.equal(same.hunt, a.hunt);
  G.now += 9000; G.me().charge.id = 'another'; assert.notEqual((await go('room', { map: courseOf(r.layout).seed })).hunt, a.hunt, 'a fight outside in between: the room begins from that');
});
test('uses, not points: another weapon or a faster charge never empties a ring; what you improve stands in stats.up', () => {
  const st = { skills: [16], cdr: 0 }; assert.equal(carryIn(st, { 16: 1.5 })[16], 1.5 * needOf(16)); assert.equal(carryIn({ ...st, cdr: .4 }, { 16: 1.5 })[16], 1.5 * needOf(16, .4));
  assert.equal(carryIn(st, { 16: 99 })[16], storeOf(16) * needOf(16)); assert.deepEqual(carryIn(st, { 16: NaN, 1: 1 }), {}); assert.deepEqual(carryIn(st, null), {});
  const up = { need: .5, store: 4 }; assert.equal(needOf(16, 0, up), needOf(16) / 2); assert.equal(storeOf(16, up), 4); assert.equal(carryIn({ ...st, up: { 16: up } }, { 16: 99 })[16], 4 * needOf(16, 0, up));
});
