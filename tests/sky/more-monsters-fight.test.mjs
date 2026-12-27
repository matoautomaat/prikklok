// The other lands, played: a beaten animal pays once, its old meeting never again, and its next life is a new one; and on the phone it comes back out of the
// picture, some steps away, also while you stand on its place. The real rules, the real check of the service, the real ground. No picture, no real phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wildsAt, oneOf, LIFE } from '../../web/sky/echo/rules/wilds.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { newRunner } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createWild } from '../../web/sky/echo/wild.js';
import { moor } from '../../web/sky/places/wharf.js';

const T0 = 1.8e12, code = c => e => e.code === c, copy = o => JSON.parse(JSON.stringify(o)), KEYS = ['haunt', 'peak', 'castle', 'bellwater', 'skerry'];
const course = async k => { const C = (await import(`../../web/sky/places/${k}.js`)).makeCourse(); moor(C); C.late?.(); return C; };
const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
async function world() {
  const G = { now: T0, db: memoryDb() }; G.core = createCore(G.db, undefined, async () => serverEngine); G.me = () => G.db.S.players.me;
  G.run = (action, args = {}) => G.core.run({ staff: 'me', action, args: copy(args), now: G.now, roll: () => .4 });
  await G.run('start', { species: 'porsela' }); await G.run('hero', { enter: true }); G.me().hero = Object.assign(heroOf({}), { level: 50, wins: 9 }); return G;
}
function places(C, now) {
  const nav = createNav(C), out = []; for (const w of wildsAt(now, C.homes)) { const h = C.homes.find(q => q.id === w.home); if (w.slot || h.kind === 'water' || h.kind === 'air') continue;
    for (let i = 0; i < 12; i++) { const x = h.x + Math.sin(i * .52) * 2, z = h.z + Math.cos(i * .52) * 2, y = nav.floor(x, z, h.y + .4); if (Math.abs(y - h.y) > .4 || !nav.free(x, y, z, .4, null) || clear(C, x, y + 1, z, h.x, h.y + 1, h.z) !== 1) continue; out.push({ w, h, me: { x, y, z } }); break; } } return out;
}
function fight(G, d, max = 5000) {
  const { F } = d;
  for (let i = 0; i < max && !F.result; i++) { const e = F.enemies.filter(q => q.hp > 0).sort((a, b) => Math.hypot(a.x - F.player.x, a.z - F.player.z) - Math.hypot(b.x - F.player.x, b.z - F.player.z))[0], yaw = Math.atan2(e.x - F.player.x, e.z - F.player.z), far = Math.hypot(e.x - F.player.x, e.z - F.player.z) > 1.9; d.step({ attack: i === 0 || i % 14 === 0, x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, dodge: i % 97 === 50 }); }
  G.now += Math.ceil(F.frame / 60 * 1000) + 200;
  return F.result;
}

for (const k of KEYS) test(`${k}: a beaten animal pays once, its next life pays again`, async t => {
  const C = await course(k), G = await world(), s = createStore({ call: (a, q) => G.run(a, q), id: 'me', store: box(), C, clock: () => G.now, patience: [4, 8] }); let won = 0, tried = 0;
  const ticket = ids => s.do('hunt', { ready: true, land: k, version: HUNT_VERSION, map: C.seed, ids });
  for (const p of places(C, G.now).slice(0, 6)) {
    if (won > 1) break; const w = wildsAt(G.now, C.homes).find(q => oneOf(q.id) === oneOf(p.w.id)); if (!w) continue; tried++; const a = await ticket([w.id]); assert.deepEqual(a.setup.animals.map(q => q.id), [w.id]);
    const d = beginOpen(s, { C, player: Object.assign(newRunner('me'), { ...p.me, yaw: 0, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: [{ id: w.id, x: p.h.x, y: p.h.y, z: p.h.z, yaw: 0 }], at: G.now });
    if (fight(G, d) !== 'win') { C.apart?.(false); continue; } const wins = G.me().hero.wins, out = await d.finish(); C.apart?.(false); assert.ok(out.won, k); assert.ok(out.heroXP > 0); assert.equal(G.me().hero.wins, wins + 1); won++;
    await assert.rejects(ticket([w.id]), code('gone'), 'the same meeting never again');
    const xp = G.me().hero.xp, again = await G.run('huntEnd', { hunt: a.hunt, open: d.open, tape: 'AAAA' }); assert.ok(again.again); assert.equal(G.me().hero.xp, xp);
    G.now = Math.max(G.now, w.until) + 100; const next = wildsAt(G.now, C.homes).find(q => q.home === w.home && q.slot === w.slot); assert.ok(next && next.id !== w.id, 'somebody is there again'); const b = await ticket([next.id]); assert.equal(b.setup.animals[0].id, next.id);
    if (oneOf(next.id) === oneOf(w.id)) assert.deepEqual((await ticket([w.id, next.id])).setup.animals.map(q => q.id), [next.id], 'the beaten one is not in it');
  }
  s.close(); t.diagnostic(`${won} of ${tried} fights won by the scripted player`); assert.ok(won > 0);
});

test('two lives of one animal never stand in one ticket, also when neither was beaten', async () => {
  const C = await course('haunt'), G = await world(); let n = 0; for (const w of wildsAt(G.now, C.homes)) { const next = wildsAt(w.until, C.homes).find(q => q.home === w.home && q.slot === w.slot); if (!next || oneOf(next.id) !== oneOf(w.id)) continue; G.now = w.until + 50; await assert.rejects(G.run('hunt', { ready: true, land: 'haunt', version: HUNT_VERSION, map: C.seed, ids: [w.id, next.id] }), code('bad')); if (++n > 4) break; } assert.ok(n > 2);
});

// ------------------------------------------------------------ on the phone
function beasts() { let T = 0; return { ready: () => true, load: () => Promise.resolve(), step(dt) { T += dt; }, free() {}, make: () => ({ r: .32, h: .55, busy: false, root: { position: {}, rotation: {}, visible: true }, place() { return this; }, walk() { return this; }, do() { return 1; }, look() { return this; }, lookAt() { return this; }, fade() { return this; }, mood() { return this; }, glow() { return this; }, sleep() { return this; }, update() {}, set() { return this; } }) }; }
function phone(C, me) {
  const P = { t: 0, news: [], gone: new Set() }, B = beasts(), look = { yaw: 0 }, el = Array(16).fill(0); const camera = { fov: 50, aspect: .46, matrixWorld: { elements: el } };
  P.see = () => { const s = Math.sin(look.yaw), c = Math.cos(look.yaw); el[0] = -c; el[2] = s; el[5] = 1; el[8] = -s; el[10] = -c; el[12] = me.x - s * 5; el[13] = me.y + 2; el[14] = me.z - c * 5; }; P.look = look; P.see();
  P.wild = createWild({ C, beasts: B, me, W: { ev: [], t: 0 }, w: { tier: 'low', camera, fx: { burst() {} }, scene: { add() {}, remove() {} } }, nav: createNav(C), sky: () => ({ phase: 'noon', weather: 'clear' }), same: { with: false, folk: [], now: () => T0 + P.t * 1000 } });
  let had = new Set(), asked = -9; P.run = s => { for (const end = P.t + s; P.t < end;) { P.t += 1 / 20; if (P.t - asked > 2) { asked = P.t; P.wild.set(wildsAt(T0 + P.t * 1000, C.homes).filter(q => !P.gone.has(q.id))); } P.see(); B.step(1 / 20); P.wild.update(1 / 20, P.t); const now = new Set(); for (const o of P.wild.list.values()) if (o.B) { now.add(o.B); if (!had.has(o.B)) P.news.push({ t: P.t, id: o.wild.id, home: o.home.id, d: Math.hypot(o.b.x - me.x, o.b.y - me.y, o.b.z - me.z) }); } had = now; } }; return P;
}
test('you stay on its place: whoever you beat comes back after two to three minutes (RESPAWN: the owner, 27-12: not too fast), never on top of you, and the land is never empty', async t => {
  const waits = [], least = []; for (const k of KEYS) { const C = await course(k); for (const p of places(C, T0).filter((q, i) => i % 9 === 0)) {
    const me = { ...p.me, vx: 0, vz: 0 }, P = phone(C, me); P.look.yaw = Math.atan2(p.h.x - me.x, p.h.z - me.z); P.run(50); const o = [...P.wild.list.values()].find(q => q.B && q.home.id === p.h.id); if (!o) { least.push(99); continue; }
    const one = oneOf(o.wild.id), id = o.wild.id, t0 = P.t; P.news.length = 0; P.gone.add(id); P.wild.fell(id); let back = null; while (!back && P.t < t0 + 230) { P.run(1); back = P.news.find(q => oneOf(q.id) === one || q.home === p.h.id && (o.wild.herd > 1 || q.id.split('.').pop() !== id.split('.').pop()) /* its place, its pack, or whoever is dealt there next; not a neighbour that nobody beat */); let n = 0; for (const q of P.wild.list.values()) if (q.B) n++; assert.ok(n > 0, 'empty'); }
    waits.push(back ? back.t - t0 : 999); if (back) { least.push(back.d); assert.notEqual(back.id, id); assert.ok(back.t - t0 >= 90, `a rest first: ${back.t - t0}`); }
  } }
  const back = waits.filter(w => w <= 185).length; t.diagnostic(`${back} of ${waits.length} back, middle ${waits.sort((a, b) => a - b)[waits.length >> 1].toFixed(0)} s, slowest ${waits.at(-1).toFixed(0)} s, nearest ${Math.min(...least).toFixed(1)} m`);
  assert.ok(waits.length > 12); assert.ok(back >= waits.length * .9); assert.ok(Math.min(...least) > 3.4);
});
test('an animal nobody beats keeps its place when its next life begins, and never changes its name in a fight', async () => {
  const C = await course('peak'), p = places(C, T0)[0], me = { ...p.me, vx: 0, vz: 0 }, P = phone(C, me); P.run(20); const o = [...P.wild.list.values()].find(q => q.B && !q.bye), first = o.wild.id, B = o.B; o.inCombat = true; P.run(LIFE / 1000 + 5); assert.equal(o.wild.id, first); assert.ok(P.wild.list.get(first) === o); assert.ok(P.wild.late);
  o.inCombat = false; me.x += 200; const far = [...P.wild.list.values()].filter(q => q.B); assert.ok(far.length); assert.equal(o.B, B);
  assert.equal(P.wild.find(first), o); assert.equal(P.wild.find('nobody.0.0.1'), null);
});
