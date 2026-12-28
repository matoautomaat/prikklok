// WATCH: together at a giant you come back once; after the second fall you watch (echo/rules/watch.js on the service, combat/watch.js on the page).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { FALLS, KEEP, fallsOf, inBattle } from '../../web/sky/echo/rules/watch.js';
import { WATCHED } from '../../web/sky/echo/rules/shared.js';
import { makeCourse } from '../../web/sky/places/peak.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { serverEngine } from '../../web/sky/combat/profile_server.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { createWatch, QUIET, OUT, NEW, HEARD, lineOf } from '../../web/sky/combat/watch.js';
import { createTogether, settled, ASK, RING } from '../../web/sky/combat/won_together.js';
import { createPack } from '../../web/sky/echo/mates_pack.js';
import { createTickets } from '../../web/sky/combat/tickets.js';
import { createAlong } from '../../web/sky/echo/mates_along.js';
import { createLair } from '../../web/sky/combat/lair.js';

const C = makeCourse(), T0 = 1760000000000, id = 'nian', g = C.guards.find(q => q.id === id), copy = o => JSON.parse(JSON.stringify(o)); C.late();
async function world(levels) { // two or three people with one service
  let n = 0; const G = { now: T0, db: memoryDb() }; G.core = createCore(G.db, undefined, async () => serverEngine);
  G.run = (staff, action, args = {}) => G.core.run({ staff, action, args: copy({ rid: 'w-' + ++n + '-' + staff, ...args }), now: G.now, roll: () => (n = (n * 7919 + 104729) % 1000003) / 1000003 * .5 + .2 }); G.of = k => G.db.S.players[k];
  for (const k in levels) { await G.run(k, 'start', { species: 'porsela' }); await G.run(k, 'hero', { enter: true }); G.of(k).hero = Object.assign(heroOf({}), { level: levels[k], wins: 9 }); G[k] = { do: (a, o) => G.run(k, a, o) }; } return G;
}
const ask = async (G, k, more = {}) => { G.now += 1000; await G.run(k, 'lair', { id }); return G.run(k, 'hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: [id], ...more }); };
const start = (G, k, a) => { const s = lairSpot(g), d = Math.hypot(g.stand.x - s.x, g.stand.z - s.z), u = 3.2 / d; return beginOpen(G[k], { C, player: Object.assign(newRunner(k), { x: s.x + (g.stand.x - s.x) * u, y: g.stand.y, z: s.z + (g.stand.z - s.z) * u, yaw: g.stand.yaw + Math.PI, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: [{ id, ...s }], at: G.now }); };
function play(d, strikes = true, until = () => false) { const { F } = d; for (let i = 0; i < 24000 && !F.result && !until(); i++) { const e = F.primary, p = F.player, yaw = Math.atan2(e.x - p.x, e.z - p.z), go = Math.hypot(p.x - e.x, p.z - e.z) > 2.9 && Number.isFinite(F.floor(p.x + Math.sin(yaw), p.z + Math.cos(yaw), p.y)); d.advance({ x: go ? Math.sin(yaw) : 0, z: go ? Math.cos(yaw) : 0, move: yaw, attack: strikes && i % 14 === 0 }); } return F.result; }
// falls once beside `by`; hit: he struck it first
async function falls(G, k, by, { hit = true, more = {}, claim = by } = {}) { const a = await ask(G, k, more), d = start(G, k, a); if (hit) play(d, true, () => d.struck.has(id)); assert.equal(play(d, false), 'lose'); G.now += d.F.frame * 17 + 500; return { d, a, r: await G.run(k, 'huntEnd', { hunt: d.hunt, open: d.open, ...(by && { beside: by }), ...(hit && claim && { together: { [id]: claim } }), tape: d.tape() }) }; }
const wins = async (G, k, d) => { assert.equal(play(d), 'win'); G.now += d.F.frame * 17 + 500; const r = await G.run(k, 'huntEnd', { hunt: d.hunt, open: d.open, tape: d.tape() }); assert.ok(r.won); return r; };
const refused = c => e => e.code === c;

test('the first fall beside a friend: a new ticket, and it says so; the second: no ticket any more, whatever page asks; his win pays you once and the battle is over', async () => {
  assert.equal(FALLS, 2); const G = await world({ a: 8, b: 90 }), B = await ask(G, 'b'), b = start(G, 'b', B); play(b, true, () => b.F.frame > 60);
  const one = await falls(G, 'a', B.hunt); assert.deepEqual([one.r.wait, one.r.falls], [true, 1]); const again = await ask(G, 'a'); assert.equal(again.falls, 1); assert.notEqual(again.hunt, one.a.hunt);
  const two = await falls(G, 'a', B.hunt); assert.equal(two.r.falls, 2); await assert.rejects(ask(G, 'a'), refused('watch')); await G.run('a', 'hello'); await assert.rejects(ask(G, 'a', { spent: [one.a.hunt, two.a.hunt] }), refused('watch'), 'a reload changes nothing');
  assert.equal((await G.run('a', 'huntEnd', { hunt: two.d.hunt, open: two.d.open, beside: B.hunt, together: { [id]: B.hunt }, tape: two.d.tape() })).wait, true); assert.equal(fallsOf(G.of('a'), id, G.now), 2, 'the same fall sent again counts once');
  const xp = G.of('a').hero.xp; await wins(G, 'b', b); const r = await G.run('a', 'huntEnd', { hunt: two.d.hunt, ask: true }); assert.ok(r.won && r.together); assert.equal(G.of('a').giants[id].n, 1); const paid = G.of('a').hero.xp; assert.ok(paid > xp || r.heroXP > 0);
  const o = await G.run('a', 'huntEnd', { hunt: one.d.hunt, ask: true }); assert.equal(o.won, false); assert.deepEqual([G.of('a').giants[id].n, G.of('a').hero.xp], [1, paid], 'two falls, one reward'); assert.equal(G.of('a').falls, undefined); assert.ok((await ask(G, 'a')).ready);
});
test('alone nothing changes: a loss without a friend, or with a ticket that nobody has, never counts', async () => {
  const G = await world({ a: 8, b: 90 }); for (const by of [null, 'open-of-nobody', 'x; drop', 7]) { const q = await falls(G, 'a', by, { claim: null }); assert.equal(q.r.falls, undefined); assert.equal(q.r.how, 'lose'); } assert.equal(G.of('a').falls, undefined); assert.ok((await ask(G, 'a')).ready);
});
test('both out: the page says that nobody fights it, and both begin with a clean count; who fell in the battle before is not paid by a win in the next', async () => {
  const G = await world({ a: 8, b: 8, c: 90 }), B = await ask(G, 'b'), one = await falls(G, 'a', B.hunt), two = await falls(G, 'a', B.hunt); G.now += 1000; await assert.rejects(ask(G, 'a'), refused('watch'));
  await G.run('b', 'huntEnd', { hunt: B.hunt, retreat: true }); const a = await ask(G, 'a', { over: true }); assert.equal(a.falls, undefined); assert.ok(a.ready); assert.equal(fallsOf(G.of('a'), id, G.now), 0);
  const D = await ask(G, 'c'), c = start(G, 'c', D); await wins(G, 'c', c); const xp = G.of('a').hero.xp; for (const q of [one, two]) { const r = await G.run('a', 'huntEnd', { hunt: q.d.hunt, ask: true, together: { [id]: D.hunt } }); assert.equal(r.won, false); } assert.equal(G.of('a').hero.xp, xp);
});
test('he falls as well, comes back on a new ticket and wins with that one: you are paid when your page names it, and only for a battle you struck in', async () => {
  for (const hit of [true, false]) {
    const G = await world({ a: 8, b: 90 }), B = await ask(G, 'b'), one = await falls(G, 'a', B.hunt, { hit }), two = await falls(G, 'a', B.hunt, { hit }); assert.equal(two.r.falls, 2);
    const b1 = start(G, 'b', B); G.of('b').near.find(q => q.id === B.hunt).out = { hunt: B.hunt, won: false, how: 'lose' }; G.now += 200000; if (hit) assert.ok((await G.run('a', 'huntEnd', { hunt: two.d.hunt, ask: true })).wait, 'he may come back: it waits');
    const B2 = await ask(G, 'b', { spent: [B.hunt] }), b = start(G, 'b', B2); assert.notEqual(B2.hunt, B.hunt); await wins(G, 'b', b); const r = await G.run('a', 'huntEnd', { hunt: two.d.hunt, ask: true, together: { [id]: B2.hunt } }); assert.equal(r.won, hit); assert.equal(G.of('a').giants[id].n, hit ? 1 : 0);
    if (hit) { const o = await G.run('a', 'huntEnd', { hunt: one.d.hunt, ask: true, together: { [id]: B2.hunt } }); assert.equal(o.won, false); assert.equal(G.of('a').giants[id].n, 1); }
  }
});
test('the page says over a moment before it asks for its reward: he won with the ticket he came back on, so you are still paid; a fight that began after that is another battle', async () => {
  for (const later of [false, true]) {
    const G = await world({ a: 8, b: 90 }), B = await ask(G, 'b'); await falls(G, 'a', B.hunt); const two = await falls(G, 'a', B.hunt), over = () => ask(G, 'a', { over: true }); G.of('b').near.find(q => q.id === B.hunt).out = { hunt: B.hunt, won: false, how: 'lose' };
    if (later) assert.ok((await over()).ready); const B2 = await ask(G, 'b', { spent: [B.hunt] }), b = start(G, 'b', B2); await wins(G, 'b', b); if (!later) { const n = await over(); assert.ok(n.ready); assert.equal(n.falls, undefined); }
    assert.equal((await G.run('a', 'huntEnd', { hunt: two.d.hunt, ask: true, together: { [id]: B2.hunt } })).won, !later); assert.equal(G.of('a').giants[id].n, later ? 0 : 1);
  }
});
test('it does not wait for ever, and an old count is forgotten', async () => {
  const G = await world({ a: 8, b: 90 }), B = await ask(G, 'b'), one = await falls(G, 'a', B.hunt); G.of('b').near.find(q => q.id === B.hunt).out = { hunt: B.hunt, won: false, how: 'lose' }; assert.ok(inBattle(G.of('a'), id, one.d.hunt)); G.now += WATCHED + 1000; assert.equal((await G.run('a', 'huntEnd', { hunt: one.d.hunt, ask: true })).how, 'lose');
  G.now += KEEP; assert.equal((await ask(G, 'a')).falls, undefined);
});

// ---- the page
const fight = (life, o = {}) => ({ kind: 'giant', n: 1, over: null, hunt: 'open-b1', foes: [{ id, boss: true, seen: true, life, x: 10, z: 0 }], events: [], ...o });
function page() {
  const cls = new Set(), said = [], pack = createPack(), people = new Map([['b', { id: 'b', name: 'Bo', x: 5, y: 0, z: 0 }], ['c', { id: 'c', name: 'Cy', x: 7, y: 0, z: 0 }]]), friends = { pack, get state() { return P.line; }, along: { key() {}, of: () => [] }, get folk() { return [...people.values()].map(f => ({ ...f, foe: { x: 10, z: 0 } })); } }, cam = { yaw: 0, pitch: .3, follow(p) { cam.at = { ...p }; } }, P = { pack, people, cam, said, cls, own: null, again: 0, hears: {} };
  P.joint = createTogether({ friends: () => friends }); P.V = createWatch({ root: { classList: { add: k => cls.add(k), remove: k => cls.delete(k) } }, C: {}, cam, me: { x: 0, y: 0, z: 0 }, friends: () => friends, tickets: { again() { P.again++; } }, joint: P.joint, spot: () => ({ x: 10, z: 0 }), own: () => P.own, talk: s => said.push(s), doc: null });
  P.go = (sec, dt = .1) => { for (let t = 0; t < sec; t += dt) { for (const k in P.hears) pack.hear(k, k === 'b' ? 'Bo' : 'Cy', P.hears[k]); pack.update(P.own ? { id, hp: 5, max: 9 } : null); P.V.step(dt, id); P.V.frame(dt, {}); } }; return P;
}
test('the page: one return, then you watch; the lens goes along with the friend, the button goes to the next, and Leave takes you out at once', () => {
  const P = page(), { V } = P; P.hears.b = fight(.8); P.go(1); assert.ok(!V.must(id)); assert.deepEqual(V.fell(id), { n: 1, by: 'open-b1' }); assert.ok(!V.must(id)); assert.ok(!V.begin(id), 'after the first one you fight on'); assert.equal(V.fell(id).n, 2); assert.ok(V.must(id)); assert.ok(V.sign(id));
  assert.ok(V.begin(id)); assert.ok(P.cls.has('rt-watch')); P.go(1); assert.deepEqual([P.cam.at.x, V.who], [5, 'b']); P.hears.c = fight(.7, { hunt: 'open-c1' }); P.go(.5); assert.equal(V.who, 'b', 'it never jumps by itself'); V.next(); P.go(.5); assert.deepEqual([P.cam.at.x, V.who], [7, 'c']); const X = {}; V.pose(X); assert.ok(X.anim, 'after a reload there is no fight to kneel in');
  assert.ok(V.leave()); assert.ok(!P.cls.has('rt-watch')); assert.ok(V.must(id), 'leaving is no way in'); assert.ok(V.sign(id), 'you can go and look again'); assert.equal(V.fell('krakel'), null, 'alone with another one');
});
test('the page: nobody fights it any more for some seconds, or his line is gone: over, and never watching for ever', () => {
  for (const how of ['fell', 'gone', 'twice']) { const P = page(), { V } = P; P.hears.b = fight(.8); P.go(1); V.fell(id); V.fell(id); V.begin(id); P.go(1); assert.ok(!V.over(id));
    if (how === 'twice') { P.hears.b = fight(.5, { over: 'lose' }); P.go(3); assert.ok(V.on, 'he may come back once'); P.hears.b = fight(.9, { n: 2, hunt: 'open-b2' }); P.go(1); assert.ok(V.on); }
    if (how === 'gone') { P.people.delete('b'); P.pack.leave('b'); P.hears = {}; } else P.hears.b = fight(.5, { over: 'lose', n: how === 'twice' ? 2 : 1 });
    P.go(OUT - .5); assert.ok(V.on, how); P.go(1); if (how === 'fell') { assert.ok(V.on, 'he has one more chance'); P.go(QUIET); } assert.equal(V.on, null, how); assert.ok(!V.must(id)); assert.ok(V.over(id)); assert.deepEqual(P.said, [lineOf('over', false)]); assert.ok(P.again > 0); assert.equal(V.fell(id), null, 'a clean beginning'); }
});
test('the page: you fight on alone after he has gone: your fall ends it as always. He wins while you watch: you see it fall, and the fight that waits names his last ticket', () => {
  const P = page(), { V } = P; P.hears.b = fight(.8); P.own = id; P.go(1); V.fell(id); P.hears = {}; P.pack.leave('b'); P.people.delete('b'); P.go(20); assert.ok(!V.over(id), 'you still stand'); assert.equal(V.fell(id), null); P.own = null; P.go(1); assert.ok(V.over(id));
  const Q = page(); Q.hears.b = fight(.8); Q.go(1); const E = { id, hp: 5, boss: id }, out = Q.joint.beside({ struck: new Set([id]), open: { animals: [{ id }] } }, { enemies: [E], primary: E }); assert.deepEqual(out, { [id]: 'open-b1' }); Q.V.fell(id); Q.V.fell(id); Q.V.begin(id); Q.hears.b = fight(.8, { over: 'lose' }); Q.go(2); Q.hears.b = fight(.5, { n: 2, hunt: 'open-b2' }); Q.go(2);
  Q.hears.b = fight(0, { n: 2, hunt: 'open-b2', over: 'win' }); Q.go(1); assert.deepEqual(out, { [id]: 'open-b2' }); assert.ok(Q.V.on, 'it falls before your eyes'); assert.ok(!Q.V.must(id)); Q.go(4); assert.equal(Q.V.on, null); assert.deepEqual(Q.said, []);
  const M = page(); M.hears.b = fight(.8); M.go(1); const last = M.joint.beside({ struck: new Set([id]), open: { animals: [{ id }] } }, { enemies: [E], primary: E }); M.V.fell(id); M.V.fell(id); M.V.begin(id); M.hears.b = fight(.8, { over: 'lose' }); M.go(2); M.hears.b = fight(.1, { n: 2, hunt: 'open-b2' }); M.go(2); M.hears.b = null; M.go(1); assert.deepEqual(last, { [id]: 'open-b2' }, 'his last word did not come: the ticket is the right one all the same');
});
test('a page that was opened again never says over by itself: only after the service told it of a battle, and nobody was seen in it for a while', () => {
  const P = page(), { V } = P; P.go(60); assert.ok(!V.over(id)); V.told(id, 2); P.go(NEW - 1); assert.ok(V.must(id)); assert.ok(!V.over(id)); P.hears.b = fight(.6); P.go(30); assert.ok(V.must(id) && !V.over(id)); assert.ok(V.sign(id)); P.hears.b = fight(.5, { over: 'lose', n: 1 }); P.go(QUIET + 1); assert.ok(V.over(id)); assert.ok(!V.must(id));
});
test('a page that was opened again hears it from the service, and no way in is left: no sleeper, no blow, no sign, no beginning by itself', async () => {
  let T = 0, code = 'watch'; const sent = [], V = page().V, k = createTickets({ store: { now: () => 0, do: async (a, o) => { sent.push(o); if (code) throw Object.assign(new Error(code), { code }); return { ready: true, hunt: 'h' + sent.length, at: 0, falls: 1, setup: { version: HUNT_VERSION, map: 1, animals: [{ id }] } }; } }, land: 'peak', map: 1, me: () => '', clock: () => T, over: () => code === '', told: (i, n = FALLS) => V.told(i, n) }), nap = () => new Promise(r => setTimeout(r, 2));
  k.want(id, [id], 0); await nap(); assert.ok(V.must(id)); assert.equal(k.get([id], 0), null); assert.equal(sent[0].over, undefined);
  const p = { x: 0, y: 0, z: 0 }, land = { body: () => ({}), lent: () => ({}), bowed: () => false, awake: () => true, heard: () => true, notice() {}, calm() {} }, G1 = { id, giant: true, x: 0, y: 0, z: 0, yaw: 0, stand: { x: 0, y: 0, z: 9, yaw: 0 }, r: 12, team: [[id, 20]] }; let out = true;
  const L = createLair({ C: { guards: [G1] }, p, land: () => land, tickets: { why: () => '', get: () => ({}), want() { assert.ok(!out); } }, hero: () => ({ level: 30 }), sees: () => true, reach: () => 3, clock: () => 0, friend: () => true, out: () => out }); Object.assign(p, { x: L.all[0].at.x, z: L.all[0].at.z + 1 }); for (let i = 0; i < 50; i++) assert.equal(L.update(.1, true), null); assert.deepEqual([L.near(true), L.hand(), L.about()], [null, null, id]); out = false; assert.ok(L.hand());
  code = ''; k.again(id); k.want(id, [id], 0); await nap(); assert.equal(sent.length, 2, 'at once'); assert.equal(sent[1].over, true); assert.ok(k.get([id], 0));
});
test('who waits asks once more as soon as the page sees the friend win, not only at the next long turn; and never more than once for that', async () => {
  let T = 0, win = 40000; const at = [], more = Object.assign(() => ({}), { rung: () => T >= win }), nap = async ms => { T += ms; }, store = { do: async () => { at.push(T); return T > win ? { won: true } : { wait: true }; } };
  const a = await settled(store, 'h', { wait: true }, nap, more); assert.ok(a.won); assert.ok(at.at(-1) - win <= RING + 500, String(at.at(-1) - win)); const slowly = []; T = 0; const s2 = { do: async () => { slowly.push(T); return T > 90000 ? {} : { wait: true }; } }; await settled(s2, 'h', { wait: true }, nap, more); const plain = []; T = 0; await settled({ do: async () => { plain.push(T); return T > 90000 ? {} : { wait: true }; } }, 'h', { wait: true }, nap); assert.ok(slowly.length <= plain.length + 1); assert.ok(ASK.at(-1) > 10 * RING);
  const A = createAlong(), J = createTogether({ friends: () => ({ along: A, pack: createPack() }) }), e = { id: 'w1', hp: 5 }, F = { enemies: [e], primary: e }, f = o => ({ kind: 'wild', n: 1, over: null, hunt: 'open-x', foes: [{ id: 'w1', seen: true, life: .5 }], ...o }); A.own(F); A.hear('b', 'Bo', f()); A.own(F); const out = J.beside({ struck: new Set(['w1']), open: { animals: [{ id: 'w1' }] } }, F); assert.deepEqual(out, { w1: 'open-x' }); A.own(null); assert.equal(out.rung(), false); A.hear('b', 'Bo', f({ over: 'win' })); A.own(null); assert.equal(out.rung(), true);
});
test('a page that was opened again: with the line to the friends up it needs no half minute; without a line it does, and a friend who is heard in time keeps the battle', () => {
  const id = 'nian'; for (const [up, last] of [[true, HEARD], [false, NEW]]) { const P = page(); P.line = up ? 'on' : 'wait'; P.go(1); P.V.told(id, 2); P.go(last - 2); assert.ok(P.V.must(id), 'too early ' + up); P.go(3); assert.ok(P.V.over(id), 'too late ' + up); }
  const P = page(); P.line = 'on'; P.go(1); P.V.told(id, 2); P.go(HEARD - 3); P.hears.b = fight(.6); P.go(60); assert.ok(P.V.must(id) && !P.V.over(id)); const Q = page(); Q.line = 'on'; Q.go(60); Q.V.told(id, 2); Q.go(QUIET - 1); assert.ok(Q.V.must(id)); Q.line = 'none'; Q.go(NEW - QUIET - 1); assert.ok(Q.V.must(id), 'the line is gone: nothing is sure'); Q.go(3); assert.ok(Q.V.over(id));
});
test('he wins, and the service, that does not know it yet, says once more that you have to watch: you are free all the same', () => {
  const id = 'nian', P = page(), { V } = P; P.line = 'on'; P.hears.b = fight(.5); P.go(1); V.fell(id); V.fell(id); assert.ok(V.must(id)); P.hears.b = fight(0, { over: 'win' }); P.go(.3); assert.ok(!V.must(id)); assert.ok(V.over(id), 'and the next question for a ticket says that it is over'); V.told(id, 2); assert.ok(!V.must(id));
  P.hears.b = fight(.9, { n: 2, hunt: 'open-b2' }); P.go(1); assert.ok(!V.over(id), 'a new battle'); assert.equal(V.fell(id).n, 1);
});
test('the words are there in English and Chinese, short enough for a phone', () => { for (const w of ['once', 'on', 'wait', 'over', 'leave', 'next']) for (const zh of [false, true]) { const s = lineOf(w, zh, 'Bo'); assert.ok(s && !s.includes('{') && s.length <= 48, s); assert.equal(/[一-鿿]/.test(s), zh); } });
