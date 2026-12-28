// AGAIN: a fight that you broke off before anybody fell begins again at once, also with one animal alone; and however many tickets there are, one animal pays once and one ticket pays once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { createTickets } from '../../web/sky/combat/tickets.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { SPENT_MAX } from '../../web/sky/echo/rules/hunt.js';

const C = makeCourse(), T0 = 1760000000000, code = c => e => e.code === c, copy = o => JSON.parse(JSON.stringify(o)), nap = ms => new Promise(r => setTimeout(r, ms));
const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
async function world() {
  const G = { now: T0, db: memoryDb(), tapes: [] }; G.core = createCore(G.db, undefined, async () => serverEngine); G.run = (action, args = {}) => G.core.run({ staff: 'me', action, args: copy(args), now: G.now, roll: () => .4 }); G.me = () => G.db.S.players.me;
  G.phone = () => createStore({ call: async (action, args) => { if (action === 'huntEnd') G.tapes.push(copy(args)); return G.run(action, args); }, id: 'me', store: box(), C, clock: () => G.now, patience: [4, 8] });
  await G.run('start', { species: 'porsela' }); await G.run('hero', { enter: true }); G.me().hero = Object.assign(heroOf({}), { level: 30, wins: 9 }); return G;
}
function alone(G) { // one that lives alone, and where you can stand: the first moment from now that there is one
  for (; G.now < T0 + 864e5; G.now += 6e4) for (const [id, l] of Map.groupBy(wildsAt(G.now, C.homes), w => w.home)) { const h = C.homes.find(q => q.id === id); if (l.length !== 1 || l[0].until - G.now < 60000 || h.kind === 'water' || h.kind === 'air') continue; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = h.x + Math.sin(a) * 2, z = h.z + Math.cos(a) * 2, y = floorAt(C, x, z, h.y + .4); if (Math.abs(y - h.y) < .5 && clear(C, h.x, h.y + 1, h.z, x, y + 1, z) === 1) return { home: id, wild: l[0], me: { x, y, z }, list: [{ id: l[0].id, x: h.x, y: h.y, z: h.z, yaw: 0 }] }; } }
}
const ready = (G, spot, more = {}) => G.run('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: [spot.wild.id], ...more });
const begin = (G, s, a, spot) => beginOpen(s, { C, player: Object.assign(newRunner('me'), { ...spot.me, yaw: 0, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: spot.list, at: G.now });
function win(G, d) { const { F } = d; for (let i = 0; i < 5000 && !F.result; i++) { const e = F.primary, dx = e.x - F.player.x, dz = e.z - F.player.z, n = Math.hypot(dx, dz) || 1, far = n > 1.9; d.step({ attack: i % 14 === 0, x: far ? dx / n : 0, z: far ? dz / n : 0, dodge: i % 97 === 50 }); } G.now += Math.ceil(F.frame / 60 * 1000) + 200; return F.result; }
const worth = p => JSON.stringify([p.hero.level, p.hero.xp, p.hero.wins, p.hero.dust, p.bag, p.spar, p.gone]);

test('one animal alone, three times broken off: each time there is a new ticket within a second', async () => {
  const G = await world(), spot = alone(G), asked = [], L = createTickets({ store: { now: () => G.now, do: async (action, args) => { asked.push(args); return G.run(action, args); } }, land: 'isles', map: C.seed, me: () => 'me', clock: () => G.now }), seen = new Set();
  for (let i = 0; i < 3; i++) { const from = G.now; let t = null; for (let k = 0; k < 40 && !t; k++) { L.want(spot.home, [spot.wild.id], G.now); await nap(2); t = L.get([spot.wild.id], G.now); if (!t) G.now += 100; } assert.ok(t && G.now - from < 1000, `time ${i + 1}: ${G.now - from} ms`); assert.ok(!seen.has(t.hunt)); seen.add(t.hunt); L.used(t); G.now += 1500; }
  assert.equal(asked.length, 3, 'one question each');
});
test('without a used one the same question still gets the same ticket, and nonsense is refused', async () => {
  const G = await world(), spot = alone(G), a = await ready(G, spot); G.now += 3000; assert.equal((await ready(G, spot)).hunt, a.hunt); assert.equal((await ready(G, spot, { spent: ['open-other'] })).hunt, a.hunt); assert.notEqual((await ready(G, spot, { spent: [a.hunt] })).hunt, a.hunt);
  for (const spent of ['x', [1], ['a'.repeat(61)], Array(SPENT_MAX + 1).fill('a'), null, {}]) await assert.rejects(ready(G, spot, { spent }), code('bad'));
});
test('broken off, begun again, won: paid once; the same win sent again and a win on the first ticket pay nothing', async () => {
  const G = await world(), s = G.phone(), spot = alone(G), one = await ready(G, spot), first = begin(G, s, one, spot); for (let i = 0; i < 60; i++) first.step({}); G.now += 1200; // you walk off: nobody fell
  const two = await ready(G, spot, { spent: [one.hunt] }), d = begin(G, s, two, spot); assert.equal(win(G, d), 'win'); const poor = worth(G.me()), out = await d.finish(); assert.ok(out.won && out.heroXP > 0); const rich = worth(G.me()); assert.notEqual(rich, poor);
  const { rid, ...tape } = G.tapes.find(q => q.hunt === two.hunt); await G.run('huntEnd', { ...tape, rid }); assert.equal(worth(G.me()), rich, 'the line dropped and it was sent twice'); assert.ok((await G.run('huntEnd', tape)).again, 'the same answer, nothing new'); assert.equal(worth(G.me()), rich);
  await assert.rejects(G.run('huntEnd', { ...tape, hunt: one.hunt }), code('gone'), 'its recording under the first ticket'); assert.equal(worth(G.me()), rich);
  await assert.rejects(ready(G, spot, { spent: [one.hunt, two.hunt] }), code('gone'), 'and no third ticket for who fell'); s.close();
});
test('two tickets for one animal, both won: the second win pays nothing, whichever comes first', async () => {
  for (const turn of [0, 1]) {
    const G = await world(), s = G.phone(), spot = alone(G), one = await ready(G, spot), two = await ready(G, spot, { spent: [one.hunt] }), a = begin(G, s, one, spot); assert.equal(win(G, a), 'win'); const b = begin(G, s, two, spot); assert.equal(win(G, b), 'win');
    const [x, y] = turn ? [b, a] : [a, b]; const out = await x.finish(); assert.ok(out.won, 'the first ticket still counts after a second one was asked for'); const rich = worth(G.me()), late = await y.finish().catch(e => e); assert.ok(!late?.won, JSON.stringify(late?.code)); assert.equal(worth(G.me()), rich); s.close();
  }
});
test('others come to live there: they are asked for at once, but the same ones only once in five seconds', async () => {
  const asked = []; let T = 1000; const L = createTickets({ store: { do: async (action, args) => { asked.push(args.ids.join()); throw Object.assign(new Error('gone'), { code: 'gone' }); } }, land: 'isles', map: 1, me: () => 'me', clock: () => T }), want = async (ids, s) => { for (const end = T + s * 1000; T < end; T += 100) { L.want('h', ids, T); await nap(0); } };
  await want(['h.0.1'], 2); assert.equal(asked.length, 1); await want(['h.0.2', 'h.1.2'], 2); assert.deepEqual(asked, ['h.0.1', 'h.0.2,h.1.2']); await want(['h.1.2', 'h.0.2'], 2); assert.equal(asked.length, 2, 'the same ones in another order'); await want(['h.0.2'], 5); assert.equal(asked.length, 3);
});
test('in and out twelve times, with a blow each time: nothing is gained by it, and the one win after it pays once', async () => {
  const G = await world(), s = G.phone(), spot = alone(G), poor = worth(G.me()), spent = []; let full = 0;
  for (let i = 0; i < 12; i++) { const a = await ready(G, spot, { spent: spent.slice(-SPENT_MAX) }); assert.ok(!spent.includes(a.hunt)); spent.push(a.hunt); const d = begin(G, s, a, spot), e = d.F.enemies[0]; full ||= e.hp; assert.equal(e.hp, full, 'it begins whole, and so do you'); assert.equal(d.F.hero.hp, d.F.hero.max); for (let k = 0; k < 20; k++) d.step({ attack: k === 2 }); d.unused(); await nap(4); G.now += 400; assert.equal(worth(G.me()), poor, 'walked off: nothing'); }
  const d = begin(G, s, await ready(G, spot, { spent: spent.slice(-SPENT_MAX) }), spot); assert.equal(win(G, d), 'win'); assert.ok((await d.finish()).won); const rich = worth(G.me()); assert.notEqual(rich, poor);
  const tape = G.tapes.filter(q => q.replay || q.tape || q.open).at(-1) || G.tapes.at(-1); for (const hunt of spent) { const { rid, ...t } = tape; await G.run('huntEnd', { ...t, hunt }).catch(() => {}); } assert.equal(worth(G.me()), rich, 'the winning recording under each of the old tickets'); s.close();
});
