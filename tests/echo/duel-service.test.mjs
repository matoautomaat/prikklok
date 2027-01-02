// Sivarre on the phone and on the service: a duel that is won with the page's rules is played again by the service's own copy of them, and pays. Tapped, and with the button kept down.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { verifiedHunts } from '../../supabase/functions/echo/server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { makeCourse } from '../../web/sky/places/skerry.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';

const C = makeCourse(); C.late?.(); const q = C.guards.find(q => q.id === 'sivarre'), copy = o => JSON.parse(JSON.stringify(o));
const gear = weapon => ({ ...Object.fromEntries(['helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact', 'offhand'].map(k => [k, k + 5])), weapon });
async function duel(weapon, held) {
  const G = { now: 1.76e12, db: memoryDb(), n: 0 }, core = createCore(G.db, undefined, verifiedHunts), box = new Map(), me = () => G.db.S.players.a;
  const run = (action, args = {}) => { G.now += 50; return core.run({ staff: 'a', action, args: copy({ rid: `duel-service-${++G.n}`, ...args }), now: G.now, roll: () => .4 }); };
  await run('start', { species: 'porsela' }); await run('hero', { enter: true }); await G.db.tx('a', async t => { const p = await t.player(), g = gear(weapon); Object.assign(p.hero, { level: 60, wins: 99, gear: g, bag: Object.values(g), found: Object.values(g) }); await t.savePlayer(p); });
  const s = createStore({ call: run, id: 'a', store: { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }, C, clock: () => G.now, patience: [1, 2] });
  await s.do('hello'); await s.do('lair', { id: q.id }); const a = await s.do('hunt', { ready: true, land: 'skerry', version: HUNT_VERSION, map: C.seed, ids: [q.id] });
  const d = beginOpen(s, { C, player: Object.assign(newRunner('me'), { ...q.stand, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: [{ id: q.id, x: q.x, y: q.y, z: q.z, yaw: q.yaw }], at: G.now }), { F } = d; let met = null, side = 1, kept = 0;
  for (let i = 0; i < 60 * 240 && !F.result; i++) {
    const p = F.player, e = F.primary, yaw = Math.atan2(e.x - p.x, e.z - p.z), far = Math.hypot(e.x - p.x, e.z - p.z) > 2.4, c = e.cue, left = c ? c.duration - c.t : 9, I = { x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, aim: yaw };
    if (left < .12 && left > 0 && met !== c && !F.hero.dodgeCd) { met = c; side = -side; Object.assign(I, { x: 0, z: 0, dodge: true, move: yaw + side * 1.9 }); } else if (held) { I.press = true; I.attack = !i; } else I.attack = i % 12 === 0;
    d.step(I); if (F.hero.action?.full > 0) kept++;
  }
  assert.equal(F.result, 'win'); if (held) assert.ok(kept > 60, 'no held blow'); const had = me().hero.xp; G.now += Math.ceil(F.frame / 60 * 1000) + 200; const r = await d.finish(); s.close();
  assert.ok(r.won, JSON.stringify(r).slice(0, 300)); assert.ok(me().giants.sivarre, 'not written down'); assert.ok(me().hero.xp >= had);
}
for (const [weapon, held] of [['katana5', false], ['hammer5', true], ['dual5', true], ['bow5', false]]) test(`the service plays the same duel: ${weapon}, ${held ? 'the button kept down' : 'tapped'}`, () => duel(weapon, held));
