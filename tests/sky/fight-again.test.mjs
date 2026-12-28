// AGAIN: "once in 6 the second player never got into the fight" (combat/tickets.js, profile_record.js). The real rules, the real store and tickets; no picture. node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wildsAt, GRACE } from '../../web/sky/echo/rules/wilds.js';
import { serverEngine } from '../../web/sky/combat/profile_server.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { createTickets } from '../../web/sky/combat/tickets.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';

const C = makeCourse(), nap = ms => new Promise(r => setTimeout(r, ms));
async function phone() {
  const G = { now: 1798359600000, T: 0, asked: [] }, db = memoryDb(), core = createCore(db, undefined, async () => serverEngine), box = new Map();
  const run = (action, args = {}) => core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify(args)), now: G.now, roll: () => .4 });
  await run('start', { species: 'porsela' }); await run('hero', { enter: true }); db.S.players.me.hero.level = 20;
  const s = createStore({ call: async (a, x) => { G.asked.push([a, x]); return run(a, x); }, id: 'me', store: { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }, C, clock: () => G.now, patience: [4, 8] });
  const L = createTickets({ store: s, land: 'isles', map: C.seed, me: () => 'me', clock: () => G.T });
  // ten times a second, as the game asks; -> [ticket, milliseconds until it was there]
  const ticket = async (home, ids, most = 3000) => { for (let ms = 0; ms <= most; ms += 100) { L.want(home, ids, G.now); await nap(4); const t = L.get(ids, G.now); if (t) return [t, ms]; G.now += 100; G.T += 100; } return [null, most]; };
  return { G, db, s, ticket, L };
}
const alone = now => wildsAt(now, C.homes).find(w => { const h = C.homes.find(q => q.id === w.home), y = floorAt(C, h.x, h.z + 2, h.y + .4); return !w.herd && !w.boss && w.until - now > 60000 && !['water', 'air'].includes(h.kind) && Math.abs(y - h.y) < .5; });
function begin({ G, s, L }, w, t) {
  const h = C.homes.find(q => q.id === w.home), player = Object.assign(newRunner('me'), { x: h.x, y: floorAt(C, h.x, h.z + 2, h.y + .4), z: h.z + 2, yaw: Math.PI, vx: 0, vz: 0, ground: true });
  const d = beginOpen(s, { C, player, ticket: t, animals: [{ id: w.id, x: h.x, y: h.y, z: h.z, yaw: 0 }], at: G.now }); L.used(t); return d;
}

test('who ran away from one animal and strikes again has a new fight within a second, not after a minute', async () => {
  const P = await phone(), w = alone(P.G.now), [t] = await P.ticket(w.home, [w.id]); assert.ok(t); const d = begin(P, w, t);
  for (let i = 0; i < 60; i++) d.step({}); d.unused?.(); assert.equal(d.waiting, false);
  const [again, ms] = await P.ticket(w.home, [w.id]); assert.ok(again, 'there is a ticket'); assert.notEqual(again.hunt, t.hunt, 'one ticket is one fight'); assert.ok(ms <= 1000, `${ms} ms`);
  assert.ok(!P.db.S.players.me.gone.includes(w.id)); assert.ok(P.G.asked.length <= 5, 'few questions: ' + P.G.asked.map(a => a[0]));
});
test('the game says so whenever an open fight is left', async () => {
  const { readFile } = await import('node:fs/promises'), code = await readFile(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), leave = code.slice(code.indexOf('function leave(how)')).slice(0, 200);
  assert.match(leave, /duel\.unused\?\.\(\)/);
});
test('a fight that is being paid is never given up', async () => {
  const P = await phone(), w = alone(P.G.now), [t] = await P.ticket(w.home, [w.id]), d = begin(P, w, t); for (let i = 0; i < 30; i++) d.step({}); const said = P.G.asked.length;
  d.finish().catch(() => {}); assert.ok(d.waiting); d.unused?.(); await nap(20); assert.ok(!P.G.asked.slice(said).some(([a, x]) => a === 'huntEnd' && x.retreat), 'no word of leaving');
  const Q = await phone(), [q] = await Q.ticket(w.home, [w.id]), e = begin(Q, w, q), n = Q.G.asked.length; e.F.result = 'win'; e.unused?.(); await nap(20); assert.equal(Q.G.asked.length, n, 'won, and its last step still comes');
});
test('a win laid ready on the phone during its film is never given up: closed halfway, it is still sent and paid by the rules', async () => {
  const P = await phone(), w = alone(P.G.now), [t] = await P.ticket(w.home, [w.id]), d = begin(P, w, t); let laid = null; const hold = P.s.hold; P.s.hold = (a, x) => { laid = x; return 'laid-ready-1'; };
  for (let i = 0; i < 30; i++) d.step({}); d.F.finale = null; d.hold(); assert.ok(laid, 'it lies ready'); const n = P.G.asked.length; d.unused(); await nap(20); assert.equal(P.G.asked.length, n, 'no word of leaving'); assert.ok(!P.db.S.players.me.near.find(q => q.id === t.hunt).out, 'the service still waits for it'); P.s.hold = hold;
});
test('a result that is still on its way over a bad line is not closed by leaving', async () => {
  const P = await phone(), w = alone(P.G.now), [t] = await P.ticket(w.home, [w.id]), d = begin(P, w, t), sent = [], ask = P.s.do; for (let i = 0; i < 30; i++) d.step({});
  P.s.do = (a, x) => { sent.push([a, !!x.retreat]); return Promise.reject(Object.assign(new Error('kept'), { code: 'kept' })); }; d.F.result = 'lose'; await d.finish().catch(() => {}); d.unused(); await nap(5); P.s.do = ask;
  assert.deepEqual(sent, [['huntEnd', false]]);
});
test('leaving never touches the fight of somebody else, also when he has it from your ticket', async () => {
  const G = { now: 1798359600000 }, db = memoryDb(), core = createCore(db, undefined, async () => serverEngine), run = (staff, action, args = {}) => core.run({ staff, action, args, now: G.now, roll: () => .4 });
  for (const k of ['an', 'bo']) { await run(k, 'start', { species: 'porsela' }); await run(k, 'hero', { enter: true }); }
  const w = alone(G.now), q = { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: [w.id] }, a = await run('an', 'hunt', q); G.now = w.until + GRACE + 1500; const b = await run('bo', 'hunt', q); assert.notEqual(a.hunt, b.hunt); // his visit is over: Bo has it because An still fights
  await run('an', 'huntEnd', { hunt: a.hunt, retreat: true }); const his = () => db.S.players.bo.near.find(h => h.id === b.hunt); assert.ok(his() && !his().out && his().animals.length === 1); assert.deepEqual(his().late, [w.id], 'and it stays good for him');
  await assert.rejects(run('an', 'huntEnd', { hunt: b.hunt, retreat: true })); assert.ok(!his().out, 'nobody can end the fight of another');
});
test('the next visit has other animals: they are asked for within half a second, the same ones only once in five seconds', async () => {
  let T = 0; const asked = [], store = { now: () => 1000, do: async (a, x) => { asked.push(x.ids); return { ready: true, hunt: 'h' + asked.length, at: 1000, setup: { version: HUNT_VERSION, map: 1, animals: x.ids.map(id => ({ id })) } }; } };
  const L = createTickets({ store, land: 'isles', map: 1, me: () => 'a', clock: () => T }), want = async ids => { L.want('h', ids, 1000); await nap(2); };
  await want(['h.0.1', 'h.1.1']); T += 600; await want(['h.0.2', 'h.1.2']); assert.equal(asked.length, 2); assert.ok(L.get(['h.0.2'], 1000), 'the blow finds its ticket');
  L.drop(); T += 300; await want(['h.1.2']); assert.equal(asked.length, 2, 'one of the same: not again so soon'); T += 5000; await want(['h.1.2']); assert.equal(asked.length, 3);
});
