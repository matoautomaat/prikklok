// The demon castle through the real service: a ticket for a yard, the fight on the real ground, the recording played again, one reward a life.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import * as SERVER from '../../supabase/functions/echo/rules/keep.js';
import * as PAGE from '../../web/sky/echo/rules/keep.js';
import '../../web/sky/combat/rt_keep.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';

const C = makeCourse(), copy = o => JSON.parse(JSON.stringify(o)), T0 = 1760000000000, code = c => e => e.code === c;
function flat(half) { // somewhere flat and open on the isles: the castle has no ground yet
  for (const h of C.homes) for (const [u, v] of [[0, 0], [4, 0], [0, 4], [-4, 0], [0, -4]]) {
    const at = { x: h.x + u, z: h.z + v }; at.y = floorAt(C, at.x, at.z, h.y + .6); if (!Number.isFinite(at.y) || at.y < .3) continue; let ok = true;
    for (let a = 0; a < 16 && ok; a++) for (const d of [half * .4, half * .8, half]) { const x = at.x + Math.sin(a * .3927) * d, z = at.z + Math.cos(a * .3927) * d, y = floorAt(C, x, z, at.y + .5); if (!(Math.abs(y - at.y) < .45) || clear(C, at.x, at.y + 1, at.z, x, y + 1, z) !== 1) { ok = false; break; } }
    if (ok) return at;
  } return null;
}
const spot = flat(6), YARD = { id: 'try', land: 'isles', ...spot, half: 6, level: 20 };
for (const K of [SERVER, PAGE]) K.YARDS.push(YARD);
async function world() {
  const G = { now: T0, db: memoryDb() }; G.core = createCore(G.db, undefined, async () => serverEngine);
  G.run = (action, args = {}) => G.core.run({ staff: 'me', action, args: copy(args), now: G.now, roll: () => .4 }); G.me = () => G.db.S.players.me;
  const m = new Map(); G.store = createStore({ call: G.run, id: 'me', store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, C, clock: () => G.now, patience: [4, 8] });
  await G.run('start', { species: 'porsela' }); await G.run('hero', { enter: true }); G.me().hero = Object.assign(heroOf({}), { level: 45, wins: 9 }); return G;
}
const ask = (G, foes) => G.store.do('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: foes.map(w => w.id) });
function begin(G, a, foes) {
  const me = { x: spot.x, z: spot.z + 4.5 }; me.y = floorAt(C, me.x, me.z, spot.y + .5);
  return beginOpen(G.store, { C, player: Object.assign(newRunner('me'), { ...me, yaw: Math.PI, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: foes.map(w => ({ id: w.id, ...w.at, y: floorAt(C, w.at.x, w.at.z, spot.y + .5), yaw: 0 })), at: G.now });
}
function fight(G, d) {
  const { F } = d; for (let i = 0; i < 6000 && !F.result; i++) { const p = F.player, e = F.enemies.filter(q => q.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0], yaw = Math.atan2(e.x - p.x, e.z - p.z), far = Math.hypot(e.x - p.x, e.z - p.z) > 1.7; d.step({ x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, aim: yaw, attack: i % 9 === 0 }); }
  G.now += Math.ceil(F.frame / 60 * 1000) + 200; return F.result;
}
test('there is somewhere flat to try it', () => assert.ok(spot));
test('the phone and the service see the same demons, and they come back after ninety seconds', () => {
  const a = PAGE.foesAt(T0, 'isles'); assert.deepEqual(a, SERVER.foesAt(T0, 'isles')); assert.ok(a.length > 1 && a.length <= PAGE.GROUP); assert.equal(PAGE.foesAt(T0, 'peak').length, 0);
  assert.ok(PAGE.foesAt(T0 + 90000, 'isles').every(w => !a.some(q => q.id === w.id))); assert.equal(PAGE.foeById('keep.no.0.0.1', T0), null); assert.equal(PAGE.foeById({}, T0), null);
});
test('a group is fought, seen by the service and paid once', async () => {
  const G = await world(), foes = PAGE.foesAt(G.now, 'isles'), a = await ask(G, foes); assert.equal(a.setup.animals.length, foes.length);
  const d = begin(G, a, foes); assert.ok(d.F.horde.keep && d.F.enemies.every(e => e.demon)); assert.equal(fight(G, d), 'win');
  const wins = G.me().hero.wins, out = await d.finish(); assert.ok(out.won, JSON.stringify(out)); assert.equal(out.fallen.length, foes.length); assert.ok(out.heroXP > 0 && G.me().hero.wins === wins + 1);
  assert.ok(!Object.keys(G.me().spar || {}).some(k => k.startsWith('wick'))); await assert.rejects(ask(G, foes), code('gone')); G.store.close();
});
test('who cheats gets nothing: a demon that is not there, from far away, or somebody added to the group', async () => {
  const G = await world(), foes = PAGE.foesAt(G.now, 'isles'); await assert.rejects(ask(G, [{ id: foes[0].id.replace(/\d+$/, '3') }]), code('gone'));
  const a = await ask(G, foes); await assert.rejects(G.run('huntEnd', { hunt: a.hunt, open: { at: G.now, start: { x: spot.x + 60, y: spot.y, z: spot.z, yaw: 0 }, animals: foes.map(w => ({ id: w.id, ...w.at, yaw: 0 })) }, tape: 'AAAA' }));
  await assert.rejects(G.run('huntEnd', { hunt: a.hunt, open: { at: G.now, start: { ...spot, yaw: 0 }, animals: [...foes.map(w => ({ id: w.id, ...w.at, yaw: 0 })), { id: 'keep.try.9.9.9', ...spot, yaw: 0 }] }, tape: 'AAAA' }), code('bad')); G.store.close();
});
