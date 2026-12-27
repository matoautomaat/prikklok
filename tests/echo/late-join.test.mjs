// TOGETHER: whoever joins a friend can fight what the friend fights, also when the visit of that animal is over (rules/hunt.js stillFought, echo/same_fight.js).
// The real rules, the real recording and the parts of the page. No picture and nothing online.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wildsAt, wildThen, oneOf, STILL, WINDOW, LIFE, GRACE } from '../../web/sky/echo/rules/wilds.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { poseCourse } from '../../web/sky/kit.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { createAlongside } from '../../web/sky/combat/along.js';
import { createArmed } from '../../web/sky/combat/armed.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { stillThere, fought, placeOf, AHEAD } from '../../web/sky/echo/same_fight.js';
import { createWild } from '../../web/sky/echo/wild.js';
import { createNav } from '../../web/sky/echo/nav.js';

const C = makeCourse(), T0 = 1760000000000, code = c => e => e.code === c, copy = o => JSON.parse(JSON.stringify(o));
async function world() {
  const G = { now: T0, db: memoryDb() }; G.core = createCore(G.db, undefined, async () => serverEngine);
  G.run = (staff, action, args = {}) => G.core.run({ staff, action, args: copy(args), now: G.now, roll: () => .4 });
  G.phone = id => { const m = new Map(); return createStore({ call: (a, b) => G.run(id, a, b), id, store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, C, clock: () => G.now, patience: [4, 8] }); };
  G.ask = (staff, ids, more = {}) => G.run(staff, 'hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids, ...more });
  for (const s of ['an', 'bo', 'cy']) { await G.run(s, 'start', { species: 'porsela' }); await G.run(s, 'hero', { enter: true }); G.db.S.players[s].hero = Object.assign(heroOf({}), { level: 12, wins: 9 }); }
  return G;
}
const place = (() => { for (const w of wildsAt(T0, C.homes)) { const h = C.homes.find(q => q.id === w.home); if (h.kind === 'water' || h.kind === 'air') continue; const me = { x: h.x, z: h.z - 2 }; me.y = floorAt(C, me.x, me.z, h.y + .4); if (Math.abs(me.y - h.y) < .5 && clear(C, h.x, h.y + 1, h.z, me.x, me.y + 1, me.z) === 1) return { w, h, me }; } })(), { w, h, me } = place;

test('who arrives after the change fights along, wins and is paid once', async () => {
  const G = await world(); G.now = w.until - 5000; await G.ask('an', [w.id]);
  G.now = w.until + GRACE + 20000; const s = G.phone('bo'), a = await s.do('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: [w.id] }); assert.equal(a.setup.animals[0].id, w.id); assert.equal(a.setup.late, undefined);
  const player = Object.assign(newRunner('me'), { ...me, yaw: 0, vx: 0, vz: 0, ground: true }), d = beginOpen(s, { C, player, ticket: { hunt: a.hunt, setup: a.setup }, animals: [{ id: w.id, x: h.x, y: h.y, z: h.z, yaw: 0 }], at: G.now, along: true }), { F } = d;
  for (let i = 0; i < 9000 && !F.result; i++) { const e = F.enemies[0], yaw = Math.atan2(e.x - F.player.x, e.z - F.player.z), far = Math.hypot(e.x - F.player.x, e.z - F.player.z) > 1.9; d.step({ attack: i % 14 === 0, x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, dodge: i % 97 === 50 }); }
  assert.equal(F.result, 'win'); G.now += Math.ceil(F.frame / 60 * 1000) + 200; const out = await d.finish(); assert.ok(out.won && out.heroXP > 0); assert.deepEqual(out.fallen.map(q => q.id), [w.id]); assert.ok(G.db.S.players.bo.gone.includes(w.id));
  await assert.rejects(G.ask('bo', [w.id]), code('gone')); assert.ok(!G.db.S.players.an.gone.includes(w.id), 'the part of the other one is his own'); s.close();
});
test('only a ticket of somebody else counts, that is still open, and not for ever', async () => {
  const G = await world(), after = w.until + GRACE + 1000; G.now = after; await assert.rejects(G.ask('bo', [w.id]), code('gone'), 'nobody fights it');
  for (const lie of [{ mate: 'an' }, { late: [w.id] }, { with: 'an', animals: [w] }]) await assert.rejects(G.ask('bo', [w.id], lie), code('gone'), 'what a page says is no reason');
  G.now = w.until - 5000; await G.ask('bo', [w.id]); G.now = after; await assert.rejects(G.ask('bo', [w.id]), code('gone'), 'your own old ticket is no reason');
  G.now = w.until - 5000; const a = await G.ask('an', [w.id]); G.now = w.until + STILL - 1000; assert.ok((await G.ask('bo', [w.id])).ready); G.now = w.until + STILL; await assert.rejects(G.ask('cy', [w.id]), code('gone'), 'and a chain of friends ends there too');
  G.now = after; await G.run('an', 'huntEnd', { hunt: a.hunt, retreat: true }); const H = await world(); H.now = w.until - 5000; const b = await H.ask('an', [w.id]); H.now = after; await H.run('an', 'huntEnd', { hunt: b.hunt, retreat: true }); await assert.rejects(H.ask('bo', [w.id]), code('gone'), 'he walked away: it is over');
});
test('never one of a tale, and what you have beaten is remembered for longer than you can join', async () => {
  const G = await world(); G.now = w.until - 5000; await G.ask('an', [w.id]); const t = G.db.S.players.an.near.at(-1); t.animals[0].tale = true; G.now = w.until + GRACE + 1000; await assert.rejects(G.ask('bo', [w.id]), code('gone'));
  delete t.animals[0].tale; G.db.S.players.bo.gone = [w.id]; await assert.rejects(G.ask('bo', [w.id]), code('gone')); assert.ok(STILL < WINDOW);
  for (let i = 0; i < 40; i++) for (const q of wildsAt(T0 + i * 97000, C.homes)) assert.ok(!(Number(q.id.split('.').pop()) < (q.until + STILL) / WINDOW - 3), q.id);
});

const fight = (id, more = {}) => new Map([['p', { kind: 'wild', over: null, P: { name: 'An' }, L: [{ id, seen: true, f: { id }, dead: false, over: false, ...more }] }]]);
test('the page keeps the one a friend fights in the place of the next one, and lets go when it is over', () => {
  const now = w.until + 1000, l = wildsAt(now, C.homes), ids = fought(fight(w.id)); assert.ok(!l.some(q => q.id === w.id)); const k = stillThere(l, ids, now, C.homes);
  assert.ok(k.some(q => q.id === w.id)); assert.equal(k.filter(q => placeOf(q) === placeOf(w)).length, 1, 'one animal in one place'); assert.equal(stillThere(l, [], now, C.homes), l);
  for (const gone of [{ dead: true }, { over: true }, { seen: false }, { f: { echo: true } }]) assert.deepEqual(fought(fight(w.id, gone)), []); assert.deepEqual(fought(undefined), []);
  assert.equal(stillThere(l, ids, w.until + STILL, C.homes), l); for (const bad of ['', 'x', 'elder.a.1', '__proto__', 'meadow1.0.99999999999']) assert.equal(stillThere(l, [bad], now, C.homes), l);
});
test('the clock of a friend is ahead: what he already fights stands there for you too, and nothing that comes much later', () => {
  let n = 0; for (let t = T0; t < T0 + 3600e3; t += 300e3) for (const w of wildsAt(t, C.homes)) { const now = w.since - 4000, l = wildsAt(now, C.homes); if (l.some(q => q.id === w.id)) continue; n++; const k = stillThere(l, [w.id], now, C.homes); assert.deepEqual(k.filter(q => placeOf(q) === placeOf(w)).map(q => q.id), [w.id], 'one in that place'); assert.equal(stillThere(l, [w.id], w.since - AHEAD - 1000, C.homes), l); } assert.ok(n > 50);
});
// The whole way of the page: you arrive just after the change, with the next animal already there; the friend is seen a moment later.
function arrive(kept, quick = false) {
  const homes = quick ? C.homes.map(q => ({ ...q, busy: 1 })) : C.homes, course = Object.assign(Object.create(C), { homes }), old = quick ? wildsAt(T0, homes).find(q => q.home === w.home) : w, now = old.until + 2000, asked = [];
  const body = () => ({ r: .32, h: .55, busy: false, root: { position: {}, rotation: {}, visible: true }, place() { return this; }, walk() {}, do() {}, mood() {}, lookAt() {}, glow() {}, fade() {}, scale() {} }), beasts = { ready: () => true, load: () => Promise.resolve(), free() {}, make: body };
  const p = { x: h.x + 2, y: h.y, z: h.z, vx: 0, vz: 0 }, wild = createWild({ C: course, beasts, me: p, W: { ev: [], t: 0 }, w: { tier: 'low', camera: null, fx: { burst() {} }, scene: { add() {}, remove() {} } }, nav: createNav(course), sky: () => ({ phase: 'noon', weather: 'clear' }), same: { with: true, on: true, folk: [], now: () => now } });
  poseCourse(C, 0); wild.set(wildsAt(now, homes)); const S = [...fight(old.id).values()][0], q = S.L[0]; q.E = { x: h.x, y: h.y, z: h.z, yaw: 0 }; wild.lend(old.id, true); // as mates_foes.js does
  const foes = { all: new Map([['p', S]]), hit: (P, r) => (!S.over && !q.dead && Math.hypot(P.x - q.E.x, P.z - q.E.z) < r ? { S, q, d: 2 } : null) }, L = createAlongside({ p, wilds: () => wild, friends: () => ({ foes, beside: 2 }), tickets: { want: (...a) => asked.push(a) }, now: () => now, floor: (x, z, y) => floorAt(C, x, z, y + .4) });
  const around = () => wild.set(kept ? stillThere(wildsAt(now, homes), fought(foes.all), now, homes) : wildsAt(now, homes)); around(); around();
  return { old, wild, L, asked, S, q, around, armed: createArmed({ p, giant: () => L.near() }) };
}
for (const quick of [false, true]) test('arriving just after the change: the button, the ticket and the place in the fight' + (quick ? ', where lives are short' : ''), () => {
  const was = arrive(false, quick); assert.equal(was.L.hit(8), null, 'this was the fault'); assert.equal(was.L.ask(), false);
  const R = arrive(true, quick); assert.ok(R.L.hit(8)); assert.ok(R.L.ask()); assert.deepEqual(R.asked[0][1], [R.old.id]); assert.ok(R.armed.look()); assert.equal([...R.wild.list.values()].filter(o => !o.bye && oneOf(o.wild.id) === oneOf(R.old.id) || o.wild.id === R.old.id).length, 1);
  const r = R.L.ready(R.L.hit(8)); assert.deepEqual(r.spots.map(s => s.id), [R.old.id]); assert.ok(r.list[0].B);
  const E = arrive(true, quick); E.S.over = 'escape'; E.around(); assert.ok([...E.wild.list.values()].some(o => o.here && o.wild.id !== E.old.id && placeOf(o.wild) === placeOf(E.old)), 'the next one comes'); assert.equal(E.L.hit(8), null);
});
test('the weapon stays while a living enemy of a friend is near, also when you did your part of it', () => {
  const R = arrive(true); R.wild.list.delete(R.old.id); assert.equal(R.L.hit(8), null); assert.ok(R.L.near() && R.armed.look()); assert.ok(R.L.done(8, [R.old.id])); assert.equal(R.L.done(8, []), null); R.q.dead = true; assert.ok(!R.armed.look());
});
test('the demon castle too: the whole group of a friend, after the change, and what you beat is over for you', async () => {
  const { foesAt, foeById, YARDS } = await import('../../web/sky/echo/rules/keep.js'), G = await world(), y = [...YARDS].sort((a, b) => a.level - b.level)[0], pack = foesAt(T0, y.land).filter(q => q.home === y.id), ids = pack.map(q => q.id), more = { land: y.land };
  G.now = pack[0].until - 5000; await G.ask('an', ids, more);
  G.now = pack[0].until + GRACE + 20000; assert.ok(ids.every(id => !foeById(id, G.now)), 'by the clock they are gone');
  const a = await G.ask('bo', ids, more); assert.deepEqual(a.setup.animals.map(q => [q.id, q.level, q.pay]), pack.map(q => [q.id, q.level, q.pay]), 'as the service made them');
  G.db.S.players.cy.gone = [...ids]; await assert.rejects(G.ask('cy', ids, more), code('gone'), 'never twice');
  G.now = pack[0].until + STILL + 1; G.db.S.players.bo.near = []; await assert.rejects(G.ask('bo', ids, more), code('gone'), 'not for ever');
});
