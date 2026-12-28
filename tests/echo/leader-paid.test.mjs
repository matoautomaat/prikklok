// The leader of a group calls the others at half its life (combat/rt_brain.js: called). It is one of them itself, so whoever beats it is paid for it, and it
// does not come back as if nothing had happened. Real rules, the real check of the service, the real ground; no picture.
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
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';

const C = makeCourse(), T0 = 1760000000000, copy = o => JSON.parse(JSON.stringify(o));
async function world(level) {
  const G = { now: T0, db: memoryDb() }, m = new Map(); G.core = createCore(G.db, undefined, async () => serverEngine); G.me = () => G.db.S.players.me; G.run = (action, args = {}) => G.core.run({ staff: 'me', action, args: copy(args), now: G.now, roll: () => .4 });
  await G.run('start', { species: 'porsela' }); await G.run('hero', { enter: true }); G.me().hero = Object.assign(heroOf({}), { level, wins: 9 });
  G.s = createStore({ call: G.run, id: 'me', store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, C, clock: () => G.now, patience: [4, 8] }); return G;
}
const at = (h, a, d) => { const x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d; return { x, z, y: floorAt(C, x, z, h.y + .4) }; };
test('the leader that called for help is paid like the others', async t => {
  let called = 0, fights = 0; for (const [home, l] of Map.groupBy(wildsAt(T0, C.homes), w => w.home)) {
    const h = C.homes.find(q => q.id === home); if (called > 2 || l.length < 3 || h.kind === 'water' || h.kind === 'air' || h.area === 'camp' || h.area === 'meadow') continue;
    const wild = l.slice(0, 3), list = wild.map((w, i) => ({ id: w.id, ...(i ? at(h, i * 2.1, 1.6) : { x: h.x, y: h.y, z: h.z }), yaw: 0 })), me = at(h, Math.PI, 2); if (![...list.slice(1), me].every(q => Math.abs(q.y - h.y) < .5 && clear(C, h.x, h.y + 1, h.z, q.x, q.y + 1, q.z) === 1)) continue;
    const G = await world(20), a = await G.s.do('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: wild.map(w => w.id) }), d = beginOpen(G.s, { C, player: Object.assign(newRunner('me'), { ...me, yaw: 0, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: list, at: G.now }), { F } = d;
    for (let i = 0; i < 9000 && !F.result; i++) { const e = F.enemies.filter(q => q.hp > 0).sort((p, q) => Math.hypot(p.x - F.player.x, p.z - F.player.z) - Math.hypot(q.x - F.player.x, q.z - F.player.z))[0], x = e.x - F.player.x, z = e.z - F.player.z, n = Math.hypot(x, z) || 1, far = n > 1.9; d.step({ attack: i % 14 === 0, x: far ? x / n : 0, z: far ? z / n : 0, dodge: i % 97 === 50 }); }
    G.now += Math.ceil(F.frame / 60 * 1000) + 200; fights++; const lead = F.enemies.find(e => e.leads);
    if (F.result === 'win' && lead?.called) { called++; const out = await d.finish(); assert.deepEqual(out.fallen.map(f => f.id).sort(), wild.map(w => w.id).sort()); assert.ok(out.fallen.every(f => f.xp > 0)); assert.ok(G.me().gone.includes(lead.id)); } C.apart?.(false); G.s.close();
  }
  t.diagnostic(`${called} leaders called in ${fights} fights`); assert.ok(called > 0);
});
