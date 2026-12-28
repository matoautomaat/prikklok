// A win over a lord of the castle that waited on the phone while the game was updated: it cannot be played again by the new rules, so it is let go, once, with a word, and the
// next fight begins and pays. (An animal in the open world does count: hunt-kept.test.mjs.) What the page says about it: main.js, tidings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { COURTS } from '../../web/sky/echo/rules/keep_places.js';
import { makeCourse } from '../../web/sky/places/castle.js';
import '../../web/sky/combat/rt_keep.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { createStore } from '../../web/sky/echo/store.js';
import { verifiedHunts } from '../../supabase/functions/echo/server.js';

const C = makeCourse(), copy = o => JSON.parse(JSON.stringify(o)), nap = ms => new Promise(r => setTimeout(r, ms)), until = async f => { for (let i = 0; i < 400; i++) { if (f()) return; await nap(5); } assert.fail('it never came: ' + f); };
const gear = Object.fromEntries(['helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact', 'offhand'].map(k => [k, k + 5])); gear.weapon = 'sword5';
async function world() {
  const G = { now: 1.76e12, db: memoryDb(), n: 0, down: false, box: new Map() }; G.core = createCore(G.db, undefined, verifiedHunts); G.me = () => G.db.S.players.a;
  G.run = (action, args = {}) => { if (G.down && action === 'huntEnd') throw Object.assign(new Error('halfway'), { code: 'halfway' }); G.now += 50; return G.core.run({ staff: 'a', action, args: copy({ rid: `kept-lord-${++G.n}`, ...args }), now: G.now, roll: () => .4 }); };
  G.phone = () => createStore({ call: async (a, args) => G.run(a, args), id: 'a', store: { getItem: k => G.box.get(k) ?? null, setItem: (k, v) => G.box.set(k, v) }, C, clock: () => G.now, patience: [1, 2] });
  await G.run('start', { species: 'porsela' }); await G.run('hero', { enter: true }); await G.db.tx('a', async t => { const p = await t.player(); Object.assign(p.hero, { level: 60, wins: 99, gear, bag: Object.values(gear), found: Object.values(gear) }); await t.savePlayer(p); }); return G;
}
async function win(G, s, q) {
  await s.do('hello'); await s.do('lair', { id: q.id }); const a = await s.do('hunt', { ready: true, land: 'castle', version: HUNT_VERSION, map: C.seed, ids: [q.id] });
  const d = beginOpen(s, { C, player: Object.assign(newRunner('me'), { ...q.stand, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: [{ id: q.id, x: q.x, y: q.y, z: q.z, yaw: q.yaw }], at: G.now }), { F } = d;
  for (let i = 0; i < 60 * 200 && !F.result; i++) { const p = F.player, e = F.primary, yaw = Math.atan2(e.x - p.x, e.z - p.z), far = Math.hypot(e.x - p.x, e.z - p.z) > 2; d.step({ x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, aim: yaw, attack: i % 9 === 0, dodge: i % 60 === 0 }); }
  assert.equal(F.result, 'win'); G.now += Math.ceil(F.frame / 60 * 1000) + 200; return d.finish().catch(e => ({ code: e.code }));
}
const purse = G => JSON.stringify([G.me().hero.dust, G.me().hero.xp, G.me().hero.bosses, G.me().giants]);
test('a win kept from the version before is let go once, and the next win counts', async () => {
  const G = await world(), q = COURTS.find(q => q.id === 'knell'), one = G.phone(); G.down = true;
  assert.equal((await win(G, one, q)).code, 'kept'); assert.equal(one.unsettled, 1); one.close(); assert.equal(JSON.parse(G.box.get('echo.hunt.a')).length, 1, 'safe on the phone');
  for (const h of G.me().near) if (!h.out) h.version = 'the version before'; G.down = false; const had = purse(G); // the update
  const two = G.phone(); await two.open(); await until(() => !two.unsettled); const late = two.late(); assert.equal(late.length, 1); assert.equal(late[0].answer.how, 'old'); assert.equal(late[0].answer.won, false);
  assert.deepEqual(JSON.parse(G.box.get('echo.hunt.a')), [], 'nothing is left to try'); assert.equal(purse(G), had);
  const next = await win(G, two, q); assert.ok(next.won, JSON.stringify(next)); assert.notEqual(purse(G), had); two.close();
  const three = G.phone(); await three.open(); assert.equal(three.unsettled, 0); assert.equal(three.late().length, 0); three.close();
});
test('the page keeps what the service said before it listened, and says it when you stand in the world', () => {
  const t = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), first = t.indexOf('early_?.push(what)'); assert.ok(first > 0 && first < t.indexOf('store.open()'), 'before the first question'); assert.match(t, /const l = early_; early_ = null;[^\n]*play\(\)[^\n]*l\.forEach\(tidings\)/);
});
