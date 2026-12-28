// WOLKENTUIN: every fight of the open world with everybody (echo/mates_along.js, combat/along.js, echo/wild.js). The parts, the one bar, who can join where, and that a
// beaten animal comes back for everybody at the same moment. No picture and nothing online; two real phones are not tried here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAlong, keyOf } from '../../web/sky/echo/mates_along.js';
import { createAlongside, HOME } from '../../web/sky/combat/along.js';
import { createWild } from '../../web/sky/echo/wild.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { poseCourse } from '../../web/sky/kit.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { texts } from '../../web/sky/texts.js';

const foe = (id, life = 1) => ({ id, life, seen: true }), fight = (n, foes, over = null, kind = 'wild') => ({ n, kind, over, foes });
const mine = (...l) => { const enemies = l.map(([id, hp, max = 100]) => ({ id, hp, max })); return { enemies, primary: enemies[0] }; };

test('one bar: every blow of anybody moves it, on the scale of one animal, the same on every screen, and it is empty only when it falls', () => {
  const see = (own, ...his) => { const A = createAlong({}), F = mine(['a', own * 100]); A.own(F); his.forEach((v, i) => A.hear('p' + i, 'N' + i, fight(1, [foe('a', v)]))); A.own(F); return A.bar(F.enemies[0]); };
  const b = see(.8, .5); assert.deepEqual([b.max, b.people], [100, 2]); assert.match(b.line, /N0/); assert.ok(b.hp <= 50, 'never longer than alone: as far as whoever is furthest'); assert.ok(Math.abs(b.hp - see(.5, .8).hp) < 1e-9, 'the same on both screens');
  for (const people of [1, 2, 3]) { const l = Array(people).fill(.6); assert.ok(see(.6, ...l).hp <= 60); assert.ok(see(.5, ...l).hp < see(.6, ...l).hp, 'yours counts'); assert.ok(see(.6, ...l.slice(1), .5).hp < see(.6, ...l).hp, 'his counts'); assert.ok(see(.01, ...l).hp > 0); assert.equal(see(.6, ...l.slice(1), 0).hp, 0); }
  assert.equal(createAlong({}).bar(mine(['a', 5]).enemies[0]), null);
});
test('the first part that is done fells it: with his ticket, also when you hear it late; who walks off takes only his own along; nonsense of another page fells nothing', () => {
  const A = createAlong({}), F = mine(['a', 80]), with_ = (o, hunt = 'open-1') => ({ ...o, hunt }); A.hear('p', 'An', with_(fight(1, [foe('a', .5)]))); A.own(F); assert.ok(!A.of('a')[0].done); A.hear('p', 'An', with_(fight(1, [foe('a', 0)]))); A.own(F); assert.deepEqual([A.of('a')[0].done, A.of('a')[0].hunt, A.of('a')[0].who], [true, 'open-1', 'p']); assert.equal(A.others('a').length, 0); A.hear('p', 'An', null); A.own(F); assert.ok(A.of('a')[0].done, 'also when his fight is gone already');
  A.hear('q', 'Cy', fight(1, [foe('a', .5)])); A.hear('q', 'Cy', fight(1, [foe('a', .5)], 'escape')); A.own(F); assert.equal(A.of('a').length, 1, 'his part goes with him');
  F.enemies[0].hp = 0; A.own(F); assert.equal(A.parts.size, 0, 'nothing is kept');
  const L = createAlong({}), G = mine(['a', 80]); L.hear('p', 'An', with_(fight(3, [foe('a', 0)], 'win'))); assert.equal(L.of('a').length, 0, 'over, and you do not fight it'); L.own(G); L.hear('p', 'An', with_(fight(3, [foe('a', 0)], 'win'))); L.own(G); assert.ok(L.of('a')[0].done, 'over before you heard of it, and yours still stands: it falls');
  const N = createAlong({}); N.own(G); N.beat('p', 'An', 'a', ''); assert.equal(N.of('a').length, 0, 'without a ticket it is only talk'); N.beat('p', 'An', 'b', 'open-2'); assert.equal(N.of('b').length, 0); N.beat('p', 'An', 'a', 'open-2'); assert.deepEqual([N.of('a')[0].done, N.of('a')[0].hunt], [true, 'open-2'], 'he came back and tells it');
  for (const life of [NaN, 1e9, undefined, 'x']) { const B = createAlong({}), H = mine(['a', 100]); B.hear('p', 'An', fight(1, [{ id: 'a', life, seen: true }])); B.own(H); assert.ok(!B.of('a').some(q => q.done), String(life)); const b = B.bar(H.enemies[0]); assert.ok(!b || b.hp === 100, String(life)); }
  const B = createAlong({}); B.hear('p', 'An', fight(1, [foe('g')], null, 'giant')); assert.equal(B.parts.size, 0, 'giants have their own'); for (let i = 0; i < 30; i++) B.hear('k' + i, 'N' + i, fight(1, [foe('a')])); assert.ok(B.parts.size <= 12);
});
test('an Echo belongs to the animal it came with, and somebody who only looks on sees one bar for all', () => {
  assert.equal(keyOf({ id: 'echo' }, { id: 'a' }), 'echo.a'); const A = createAlong({}); A.hear('p', 'An', fight(1, [foe('a', .4)])); A.hear('q', 'Cy', fight(1, [foe('a', .8)])); assert.ok(A.left('a') > 0 && A.left('a') <= .4); assert.equal(A.left('b'), null);
});

function side({ at = 0, floor = () => 0, list = null } = {}) {
  const home = { id: 'h', x: 0, z: 0 }, other = { id: 'k', x: 0, z: 0 }, put = [], body = () => ({ place() {}, fade() {} }), own = new Map((list || ['h.0.1', 'h.1.1']).map(id => [id, { wild: { id, species: 'mosso' }, home: id[0] === 'h' ? home : other, B: body(), b: {}, here: true, lent: true }]));
  const q = (id, x, z = 0) => ({ id, f: { id }, seen: true, E: { x, y: 0, z, yaw: 1 }, lent: true }), S = { P: { name: 'An' }, L: [q('h.0.1', 1 + at), q('h.1.1', 3 + at), q('k.0.1', 2 + at)] }, asked = [];
  const W = { list: own, lend: (id, on) => { own.get(id).lent = on; }, nav: { put: (b, x, y, z) => put.push([x, z]) }, bring: () => null }, p = { x: at, y: 0, z: 0 }, foes = { hit(P, r) { const l = S.L.filter(e => Math.hypot(e.E.x - P.x, e.E.z - P.z) < r); return l.length ? { S, q: l[0], d: 1 } : null; } }, friends = { foes, beside: 5 };
  return { S, W, put, asked, friends, L: createAlongside({ p, wilds: () => W, friends: () => friends, tickets: { want: (...a) => asked.push(a) }, now: () => 7, floor }) };
}
test('joining: the same animals on the same spots, those of its own home only, and nothing when it is not there for you', () => {
  const R = side(), h = R.L.hit(2), r = R.L.ready(h); assert.deepEqual(r.spots.map(s => [s.id, s.x]), [['h.0.1', 1], ['h.1.1', 3]]); assert.equal(R.put.length, 2); assert.ok(r.list.every(o => !o.lent)); assert.ok(R.L.ask()); assert.deepEqual(R.asked[0], ['h', ['h.0.1', 'h.1.1'], 7]); assert.ok(R.L.beside()); R.friends.beside = 40; assert.ok(!R.L.beside());
  const far = side({ at: 30 }), g = far.L.ready(far.L.hit(2)); assert.ok(g.spots.every(s => Math.hypot(s.x, s.z) <= HOME + 1e-9), 'never farther from its home than a fight may begin');
  assert.equal(side({ list: [] }).L.hit(2), null, 'beaten already by you: not again'); assert.equal(side({ floor: () => NaN }).L.ready(R.L.hit(2)), null); const busy = side(); busy.W.list.get('h.0.1').inCombat = true; assert.equal(busy.L.hit(2), null);
});
test('PACKS: a friend joins the whole pack of five, not four of them', () => {
  const home = { id: 'h', x: 0, y: 0, z: 0 }, ids = [0, 1, 2, 3, 4].map(i => `h.${i}.0.1`), own = new Map(ids.map(id => [id, { wild: { id, species: 'bambas' }, home, B: { place() {}, fade() {} }, b: {}, lent: true }]));
  const S = { L: ids.map((id, i) => ({ id, f: { id }, seen: true, E: { x: 1 + i, y: 0, z: 0, yaw: 0 }, lent: true })) }, W = { list: own, lend() {}, nav: { put() {} }, bring: () => null }, asked = [];
  const L = createAlongside({ p: { x: 0, y: 0, z: 0 }, wilds: () => W, friends: () => ({ foes: { hit: () => ({ S, q: S.L[0], d: 1 }) }, beside: 5 }), tickets: { want: (...a) => asked.push(a) }, now: () => 7, floor: () => 0 }); assert.equal(L.ready(L.hit(2)).list.length, 5); assert.ok(L.ask()); assert.deepEqual(asked[0][1], ids);
});

const NOW = 1.8e12, C = makeCourse({}); poseCourse(C, 0);
function phone(h, dx) {
  let T = 0; const B = { ready: () => true, load: () => Promise.resolve(), free() {}, make: () => ({ r: .32, h: .55, busy: false, root: { position: {}, rotation: {}, visible: true }, place() { return this; }, walk() {}, do(n, o) { o?.then?.(); }, mood() {}, lookAt() {}, glow() {}, fade() {}, scale() {} }) };
  const me = { x: h.x + dx, y: h.y, z: h.z + 9, vx: 0, vz: 0 }, P = { t: 0, at: 0, same: { with: true, on: true, folk: [], now: () => NOW + P.t * 1000 } }; P.wild = createWild({ C, beasts: B, me, W: { ev: [], t: 0 }, w: { tier: 'low', camera: null, fx: { burst() {} }, scene: { add() {}, remove() {} } }, nav: createNav(C), sky: () => ({ phase: 'noon', weather: 'clear' }), same: P.same });
  P.gone = new Set(); P.run = to => { while (P.t < to) { P.t += 1 / 20; T += 1 / 20; if (P.t >= P.at) { P.at = P.t + 1; P.wild.set(wildsAt(P.same.now(), C.homes).filter(q => q.home === h.id && !P.gone.has(q.id))); } P.wild.update(1 / 20, P.t); } }; P.here = () => [...P.wild.list.values()].filter(o => o.B && !o.bye && !o.lent && o.fade > .9).map(o => o.wild.id).sort(); return P;
}
test('they find the same animals: the same lives at the same moment, also after a win of one of them, and for who only looked on', t => {
  const h = C.homes.find(q => q.id === 'meadow3'), a = phone(h, -2), b = phone(h, 14); a.run(30); b.run(30); assert.ok(a.here().length); assert.deepEqual(a.here(), b.here());
  const id = a.here()[0]; b.wild.lend(id); a.gone.add(id); a.wild.fell(id); b.wild.lend(id, true, true); a.run(33); b.run(33); assert.ok(!a.here().includes(id) && !b.here().includes(id));
  const place = q => q.split('.').slice(0, 2).join('.'); assert.ok(![...b.wild.list.values()].some(o => o.wild.id === id && o.B), 'a beaten one takes no place'); let same = 0, all = 0, back = null; for (let s = 34; s < 420; s++) { a.run(s); b.run(s); all++; const x = a.here(), y = b.here(); if (x.join() === y.join()) same++; if (back == null && x.some(q => place(q) === place(id)) && y.some(q => place(q) === place(id))) back = s; }
  t.diagnostic(`the same in ${(same / all * 100).toFixed(0)}% of the seconds, back for both after ${back - 33} s`); assert.ok(back != null && back - 33 >= 90 && back - 33 <= 185) /* RESPAWN (the owner, 27-12): about two minutes after its defeat, for both */; assert.ok(same / all > .9, same + ' of ' + all);
});
test('the words are in both languages', () => { for (const l of ['en', 'zh']) assert.ok(texts(l)('together.along') !== 'together.along'); });
test('his win is known when the line brings it, before the picture shows it: with the ticket of that fight, and never without', async () => {
  const { createTeller, createTale } = await import('../../web/sky/echo/mates_say.js'); for (const hunt of ['open-1', '', 'x y']) {
    let t = 1000; const S = createTeller(), H = createTale(), e = { id: 'h.0.1', species: 'mosso', level: 3, x: 1, y: 0, z: 2, yaw: 0, hp: 9, max: 9 }, p = { x: 0, y: 0, z: 0 }, F = { t: 0, frame: 1, enemies: [e], companions: [], primary: e, target: e, events: [], player: p, hero: { hp: 5, max: 9, shield: 0 }, warnings: [], fields: [] }, tale = { F, kind: 'wild', on: true, hunt }, tell = () => { S.watch(tale); H.hear(S.show().f && Object.values(JSON.parse(JSON.stringify(S.show().f))).at(-1), t); S.sent(); }; S.start(() => t); tell(); assert.deepEqual(H.felled, []); assert.equal(H.at(t, t)?.hunt, hunt === 'open-1' ? hunt : '');
    t += 300; F.frame++; e.hp = 0; F.events = [{ type: 'death', to: e, from: p, yaw: 0, force: .4 }]; tell(); assert.deepEqual(H.felled.map(q => [q.foe.id, q.hunt]), hunt === 'open-1' ? [['h.0.1', 'open-1']] : []);
  }
});
test('the page: what a friend beat falls in your fight, only what you have a ticket for, not in a film, and never again on the word of a friend whose win was not true', async () => {
  const { createTogether } = await import('../../web/sky/combat/won_together.js'), A = createAlong({}), P = { of: () => [] }, T = createTogether({ friends: () => ({ along: A, pack: P }) }), F = mine(['a', 80], ['spark', 5]), told = [], duel = { open: { animals: [{ id: 'a' }] }, struck: new Set(), heard: (...q) => told.push(q) };
  A.own(F); A.hear('p', 'An', { ...fight(1, [foe('a', .5), foe('spark', 0)]), hunt: 'open-1' }); T.look(duel, F); assert.deepEqual(told, []); assert.equal(T.beside(duel, F), null, 'you never struck it'); duel.struck.add('a'); assert.deepEqual(T.beside(duel, F), { a: 'open-1' });
  A.hear('p', 'An', { ...fight(1, [foe('a', 0), foe('spark', 0)]), hunt: 'open-1' }); F.finale = {}; T.look(duel, F); assert.deepEqual(told, []); F.finale = null; T.look(duel, F); assert.deepEqual(told, [[0, 'a', 'open-1']]); told.length = 0; T.look({}, F); T.refused(['a']); T.look(duel, F); assert.deepEqual(told, []); assert.equal(T.beside(duel, F), null);
});
test('who fell beside him at a pack hears of the win when the last of it falls, not at the first: only then the service knows it, and the page asks once', () => {
  const A = createAlong({}), say = (...l) => { A.hear('p', 'An', { ...fight(1, l), hunt: 'open-1' }); A.own(null); }; say(foe('a', .5), foe('b')); assert.ok(!A.fallen.has('open-1')); say(foe('a', 0), foe('b')); say(foe('a', 0), foe('b', .4)); assert.ok(!A.fallen.has('open-1'), 'one of two'); say(foe('a', 0), foe('b', 0)); assert.ok(A.fallen.has('open-1'));
  const B = createAlong({}); B.hear('p', 'An', { ...fight(1, [foe('a', 0), foe('b')]), hunt: 'open-2' }); B.own(null); assert.ok(!B.fallen.has('open-2')); B.hear('p', 'An', { ...fight(1, [foe('a', 0), foe('b')], 'win'), hunt: 'open-2' }); B.own(null); assert.ok(B.fallen.has('open-2'), 'his fight is over: all of them');
});
