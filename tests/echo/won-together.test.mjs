// TOGETHER: who beats it beats it for everybody (web/sky/echo/rules/shared.js, combat/rt_shared.js). Two people, one service; the friend's page is never believed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { SLACK, LOST, claimsOf, felled, judge } from '../../web/sky/echo/rules/shared.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { beginCombat, beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { settled } from '../../web/sky/combat/won_together.js';

const C = makeCourse(), copy = o => JSON.parse(JSON.stringify(o)), T0 = 1760000000000, box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
async function world(levels = { a: 40, b: 12 }) {
  let n = 0; const roll = () => (n = (n * 7919 + 104729) % 1000003) / 1000003 * .5 + .2; // never twice the same ticket
  const G = { now: T0, db: memoryDb(), bills: [] }; G.core = createCore(G.db, undefined, async () => serverEngine);
  G.run = (staff, action, args = {}) => G.core.run({ staff, action, args: copy(args), now: G.now, roll }); G.of = k => G.db.S.players[k];
  for (const k in levels) { await G.run(k, 'start', { species: 'porsela' }); await G.run(k, 'hero', { enter: true }); G.of(k).hero = Object.assign(heroOf({}), { level: levels[k], wins: 9 }); G[k] = createStore({ call: async (action, args) => { const o = await G.run(k, action, args); if (action === 'huntEnd') G.bills.push([k, o]); return o; }, id: k, store: box(), C, clock: () => G.now, patience: [4, 8] }); }
  return G;
}
function spot(now, many = 1) {
  for (const [home, l] of Map.groupBy(wildsAt(now, C.homes), w => w.home)) {
    const h = C.homes.find(q => q.id === home); if (many > 1 ? !(l[0].herd >= many) : l[0].herd || l[0].demon || l[0].level > 20 || l[0].level < 5) continue; if (h.kind === 'water' || h.kind === 'air') continue;
    const at = (a, d) => { const x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d; return { x, z, y: floorAt(C, x, z, h.y + .4) }; }, n = many > 1 ? l[0].herd : 1;
    const list = l.slice(0, n).map((w, i) => ({ id: w.id, ...(i ? at(i * 2.1, 1.6) : { x: h.x, y: h.y, z: h.z }), yaw: 0 })), me = at(Math.PI, 2);
    if ([...list.slice(1), me].every(q => Math.abs(q.y - h.y) < .5 && clear(C, h.x, h.y + 1, h.z, q.x, q.y + 1, q.z) === 1)) return { list, me, wild: l };
  }
}
const ask = (G, k, at) => G[k].do('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: at.wild.slice(0, 4).map(w => w.id) });
const begin = (G, k, a, at) => beginOpen(G[k], { C, player: Object.assign(newRunner(k), { ...at.me, yaw: 0, vx: 0, vz: 3, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: at.list, at: G.now, along: true });
function strike(d, until = () => false, max = 9000) { const { F } = d; for (let i = 0; i < max && !F.result && !until(F); i++) { const e = F.enemies.filter(q => q.hp > 0).sort((a, b) => Math.hypot(a.x - F.player.x, a.z - F.player.z) - Math.hypot(b.x - F.player.x, b.z - F.player.z))[0], yaw = Math.atan2(e.x - F.player.x, e.z - F.player.z), far = Math.hypot(e.x - F.player.x, e.z - F.player.z) > 1.9; d.step({ attack: i % 14 === 0, x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, dodge: i % 97 === 50 }); } return F.result; }
const rest = (d, n) => { for (let i = 0; i < n && !d.F.result; i++) d.step({}); };
async function two(many = 1, levels) { const G = await world(levels), at = spot(G.now, many); assert.ok(at); const A = await ask(G, 'a', at), B = await ask(G, 'b', at); return { G, at, A, B, a: begin(G, 'a', A, at), b: begin(G, 'b', B, at), id: at.list[0].id }; }
const purse = p => JSON.stringify([p.hero.xp, p.hero.wins, p.hero.dust, p.bag, p.gone, p.owned]);

test('a beats it: for b it falls in the step in which he hears it, nothing hits him any more, and he is paid by his own level, once', async () => {
  const { G, a, b, A, id } = await two(); strike(b, () => b.struck.has(id)); assert.ok(b.struck.has(id)); assert.equal(b.F.result, null); assert.equal(strike(a), 'win');
  b.heard(0, id, A.hunt); b.step({}); assert.equal(b.F.primary.hp, 0); assert.equal(b.F.result, 'win'); assert.equal(b.F.warnings.length + b.F.fields.length, 0); assert.ok(b.F.events.some(e => e.type === 'death' && e.to.id === id && e.shared));
  G.now += 60000; const won = await a.finish(); assert.ok(won.won); const got = await b.finish(); assert.ok(got.won); assert.equal(got.fallen.length, 1); assert.ok(got.heroXP > won.heroXP, 'by his own level'); assert.ok(G.of('b').gone.includes(id)); assert.ok(got.together);
  const was = purse(G.of('b')); const again = await G.run('b', 'huntEnd', { hunt: b.hunt, ask: true }); assert.ok(again.again); assert.equal(purse(G.of('b')), was); G.a.close(); G.b.close();
});
test('his win comes in later than yours asks: it waits, also when the page was closed, and is paid the next time you open the game', async () => {
  const { G, a, b, A, id } = await two(); strike(b, () => b.struck.has(id)); strike(a); b.heard(0, id, A.hunt); b.step({}); G.now += 60000;
  const was = purse(G.of('b')), send = { hunt: b.hunt, open: b.open, together: b.claims, tape: b.tape() }; const w = await G.run('b', 'huntEnd', send); assert.deepEqual([w.wait, w.won], [true, undefined]); assert.equal(JSON.parse(purse(G.of('b')))[0], JSON.parse(was)[0], 'nothing yet'); assert.ok(G.of('b').near.find(q => q.id === b.hunt).held);
  await G.run('b', 'hello'); assert.ok(!G.of('b').near.find(q => q.id === b.hunt).out); assert.ok((await a.finish()).won); const xp = G.of('b').hero.xp; await G.run('b', 'hello'); assert.ok(G.of('b').hero.xp > xp); const h = G.of('b').near.find(q => q.id === b.hunt); assert.ok(h.out.won); assert.equal(h.held, undefined);
  const now = purse(G.of('b')); await G.run('b', 'hello'); assert.equal((await G.run('b', 'huntEnd', { hunt: b.hunt, ask: true })).again, true); assert.equal(purse(G.of('b')), now, 'once'); G.a.close(); G.b.close();
});
test('a friend who says he won and did not: nothing is paid, the animal is not gone, and what you beat yourself before is', async () => {
  for (const how of ['left', 'nobody', 'other']) {
    const { G, b, A, id } = await two(); strike(b, () => b.struck.has(id)); const ticket = how === 'nobody' ? 'open-of-nobody' : how === 'other' ? 'own' : A.hunt; if (how === 'left') await G.run('a', 'huntEnd', { hunt: A.hunt, retreat: true }); b.heard(0, id, ticket === 'own' ? b.hunt : ticket); b.step({}); assert.equal(b.F.result, 'win'); G.now += 60000;
    const was = JSON.parse(purse(G.of('b'))); let o = await G.run('b', 'huntEnd', { hunt: b.hunt, open: b.open, together: b.claims, tape: b.tape() }); if (how === 'nobody') { assert.ok(o.wait, how); G.now += LOST; o = await G.run('b', 'huntEnd', { hunt: b.hunt, ask: true }); }
    assert.deepEqual([o.won, o.how, o.fallen, o.refused], [false, 'escape', [], [id]]); const now = JSON.parse(purse(G.of('b'))); assert.deepEqual([now[0], now[4]], [was[0], []]); G.a.close(); G.b.close();
  }
});
test('no word of it at all: a recording in which it falls without a ticket of a friend is not paid', async () => {
  const { G, b, A, id } = await two(); strike(b, () => b.struck.has(id)); b.heard(0, id, A.hunt); b.step({}); G.now += 60000; const o = await G.run('b', 'huntEnd', { hunt: b.hunt, open: b.open, tape: b.tape() }); assert.deepEqual([o.won, o.refused], [false, [id]]); assert.deepEqual(G.of('b').gone, []); G.a.close(); G.b.close();
});
test('who never struck it is not paid, but it is dead for him as well', async () => {
  const { G, a, b, A, id } = await two(); rest(b, 20); assert.equal(b.struck.size, 0); strike(a); b.heard(0, id, A.hunt); b.step({}); G.now += 60000; await a.finish(); const xp = G.of('b').hero.xp, o = await b.finish(); assert.deepEqual([o.fallen, o.refused], [[], undefined]); assert.equal(G.of('b').hero.xp, xp); assert.ok(G.of('b').gone.includes(id)); G.a.close(); G.b.close();
});
test('you fell, he goes on and wins it: you had struck it, so you win too; you get nothing when he loses it as well', async () => {
  for (const wins of [true, false]) {
    const { G, a, b, A, id } = await two(1, { a: 40, b: 5 }); strike(b, () => b.struck.has(id)); b.F.hero.hp > 0 && rest(b, 9000); if (b.F.result !== 'lose') { G.a.close(); G.b.close(); continue; }
    G.now += 60000 + b.F.frame * 17; const o = await G.run('b', 'huntEnd', { hunt: b.hunt, open: b.open, together: { [id]: A.hunt }, tape: b.tape() }); assert.ok(o.wait); if (wins) { strike(a); await a.finish(); } else await G.run('a', 'huntEnd', { hunt: A.hunt, retreat: true });
    const r = await G.run('b', 'huntEnd', { hunt: b.hunt, ask: true }); assert.deepEqual([r.won, r.fallen.length, r.how], wins ? [true, 1, 'win'] : [false, 0, 'lose']); G.a.close(); G.b.close();
  }
});
test('a pack, one of them each: all of it is dead for both, and both are paid for all of it', async () => {
  const { G, at, a, b, A, B } = await two(3, { a: 60, b: 60 }), ids = at.list.map(q => q.id), dead = d => d.F.enemies.filter(e => !(e.hp > 0)).map(e => e.id); assert.ok(ids.length >= 3);
  const tell = (from, to, ticket) => { for (const id of dead(from)) { const i = to.F.enemies.findIndex(e => e.id === id && e.hp > 0); if (i >= 0) to.heard(i, id, ticket); } }; strike(a, () => dead(a).length === 1); assert.equal(dead(a).length, 1); tell(a, b, A.hunt); rest(b, 3); assert.equal(dead(b).length, 1);
  strike(b, () => dead(b).length === 2); assert.equal(dead(b).length, 2); tell(b, a, B.hunt); rest(a, 3); assert.equal(dead(a).length, 2); assert.equal(strike(a), 'win'); tell(a, b, A.hunt); rest(b, 6); assert.equal(b.F.result, 'win');
  G.now += 90000; const first = await G.run('a', 'huntEnd', { hunt: a.hunt, open: a.open, together: a.claims, tape: a.tape() }); assert.ok(first.wait, 'he used one of b'); const o = await b.finish(), p = await G.run('a', 'huntEnd', { hunt: a.hunt, ask: true }); assert.ok(o.won && p.won); assert.equal(o.fallen.length, ids.length); assert.equal(p.fallen.length, ids.length); for (const k of ['a', 'b']) assert.ok(ids.every(id => G.of(k).gone.includes(id))); G.a.close(); G.b.close();
});
test('the page asks again until the service knows, and stops by itself', async () => {
  let n = 0; const naps = [], nap = async ms => { naps.push(ms); }; const a = await settled({ do: async (w, q) => { assert.deepEqual([w, q], ['huntEnd', { hunt: 'h', ask: true }]); if (n === 1) { n++; throw Object.assign(new Error('x'), { code: 'network' }); } return ++n > 3 ? { won: true } : { wait: true }; } }, 'h', { wait: true }, nap); assert.ok(a.won); assert.ok(naps[0] < 1000);
  await assert.rejects(settled({ do: async () => ({ wait: true }) }, 'h', { wait: true }, nap), e => e.code === 'kept');
});
test('claims are looked at, two fights must have met, and one win is paid once however often you name it', async () => {
  for (const odd of [null, 'x', [], { a: 1 }, { a: 'x; drop' }, Object.fromEntries(Array.from({ length: 13 }, (_, i) => ['k' + i, 'open-1']))]) assert.throws(() => claimsOf(odd)); assert.deepEqual(claimsOf(undefined), {});
  const win = (from, to) => [{ id: 't', win: { id: 't', from, to, ids: ['nian'] } }], h = { id: 'me', claims: { nian: 't' }, animals: [{ id: 'nian', boss: 'nian' }] }, r = { shared: [{ id: 'nian', tick: 60 }], struck: ['nian'], own: {}, fallen: ['nian'], result: 'win', tick: 60 }, J = (rows, p = {}) => judge({ p, now: T0 + 5000, t: { won: async () => rows } }, h, { r, open: { at: T0, animals: [{ id: 'nian' }] }, big: 'nian' });
  assert.deepEqual((await J(win(T0, T0 + 900))).pay, ['nian']); assert.deepEqual((await J(win(T0 - 9e6, T0 - SLACK - 1))).refused, ['nian'], 'long before yours began'); const p = {}; felled(p, 'before', T0, 60, ['nian'], ['t']); const o = await J(win(T0, T0 + 900), p); assert.deepEqual([o.pay, o.refused, o.r.result], [[], [], 'escape']);
});
test('the storm in the temple, which goes through the book of fights: the same, also when his win comes later', async () => {
  const { G } = await two(1, { a: 60, b: 45 }), at = { x: 54, y: 2.4, z: -20 }, me = { x: 54, z: -13 }; me.y = floorAt(C, me.x, me.z, 3); const start = k => beginCombat(G[k], { C, enemies: [{ id: 'raijin', boss: 'raijin', ...at, yaw: 0 }], player: Object.assign(newRunner(k), { ...me, yaw: Math.PI, vx: 0, vz: 0, ground: true }) }), a = await start('a'), b = await start('b'); assert.equal(b.F.primary.id, 'raijin');
  strike(b, () => b.struck.has('raijin'), 5000); assert.ok(b.struck.has('raijin')); assert.equal(b.F.result, null); strike(a, () => false, 20000); assert.equal(a.F.result, 'win'); b.heard(0, 'raijin', a.hunt); b.step({}); assert.equal(b.F.result, 'win'); G.now += Math.max(a.F.frame, b.F.frame) * 17 + 2000;
  const w = await G.run('b', 'huntEnd', { hunt: b.hunt, together: b.claims, tape: b.tape() }); assert.ok(w.wait); assert.ok((await a.finish()).won); const xp = G.of('b').hero.xp, o = await G.run('b', 'huntEnd', { hunt: b.hunt, ask: true }); assert.ok(o.won && o.together); assert.ok(G.of('b').hero.xp > xp || o.heroXP > 0); assert.ok((await G.run('b', 'huntEnd', { hunt: b.hunt, ask: true })).again); G.a.close(); G.b.close();
});
test('one win of a giant does not travel on: b names a, c names b, a names c, and nobody is paid twice', async () => {
  const P = { a: {}, b: {}, c: {} }, paid = { a: 1, b: 0, c: 0 }; felled(P.a, 'T0', T0, 3600, ['nian']); // a really won, 60 s
  let last = 'T0', at = T0 + 60000; const who = ['b', 'c', 'a', 'b', 'c', 'a'];
  for (const [n, k] of who.entries()) { at += 110000; const rows = Object.entries(P).filter(([q]) => q !== k).flatMap(([, p]) => (p.felled || []).filter(q => q.id === last).map(q => ({ id: q.id, win: q }))), h = { id: 'H' + n, claims: { nian: last }, animals: [{ id: 'nian', boss: 'nian' }] };
    const J = await judge({ p: P[k], now: at + 2000, t: { won: async () => rows } }, h, { r: { shared: [{ id: 'nian', tick: 60 }], struck: ['nian'], own: {}, fallen: ['nian'], result: 'win', tick: 60 }, open: { at, animals: [{ id: 'nian' }] }, big: 'nian' }); if (J.wait) continue; if (J.pay.length) paid[k]++; felled(P[k], h.id, at, 60, J.gone, J.by, J.roots); last = h.id; }
  assert.ok(paid.a === 1 && paid.b <= 1 && paid.c <= 1, JSON.stringify(paid));
});
test('what a beat by his own hand after a false win does not pay b', async () => {
  const { G, at, a, b, A } = await two(3, { a: 60, b: 60 }), ids = at.list.map(q => q.id);
  a.heard(0, ids[0], 'open-of-nobody'); a.step({}); strike(a, F => F.enemies.filter(e => !(e.hp > 0)).length >= 2); const mine = a.F.enemies.find((e, i) => i > 0 && !(e.hp > 0)); assert.ok(mine);
  strike(b, () => b.struck.size > 0); b.heard(b.F.enemies.findIndex(e => e.id === mine.id), mine.id, A.hunt); b.step({}); rest(a, 20); a.F.result || strike(a); G.now += 90000;
  const o = await G.run('a', 'huntEnd', { hunt: a.hunt, open: a.open, together: a.claims, tape: a.tape() }); assert.ok(o.wait); strike(b); const q = await G.run('b', 'huntEnd', { hunt: b.hunt, open: b.open, together: b.claims, tape: b.tape() });
  G.now += LOST; const r = await G.run('a', 'huntEnd', { hunt: a.hunt, ask: true });
  assert.ok(!q.fallen?.some(f => f.id === mine.id) || r.fallen.some(f => f.id === mine.id), 'b was paid for what a was refused'); G.a.close(); G.b.close();
});
test('you fell beside him, beat the other one of the pack yourself later, and only then his win comes in: that one is not paid again', async () => {
  const { G, at, b, A } = await two(3, { a: 60, b: 60 }), [X, Y] = at.list.map(q => q.id); strike(b, () => b.struck.size > 0); b.heard(b.F.enemies.findIndex(e => e.id === X), X, A.hunt); b.step({}); G.now += 60000; assert.ok((await G.run('b', 'huntEnd', { hunt: b.hunt, open: b.open, together: b.claims, tape: b.tape().slice(0) })).wait);
  const p = G.of('b'), h = p.near.find(q => q.id === b.hunt); Object.assign(h.held.r, { result: 'lose', struck: [Y] }); h.claims[Y] = A.hunt; h.dead = [Y]; p.gone.push(Y); felled(p, 'next', G.now + 200000, 1800, [Y]); felled(G.of('a'), A.hunt, b.open.at, 3600, [X, Y]); G.now += 300000; // the next fight, in which Y fell and was paid; then his win
  const o = await G.run('b', 'huntEnd', { hunt: b.hunt, ask: true }); assert.deepEqual(o.fallen.map(q => q.id), [X]); assert.ok(p.gone.includes(Y) || G.of('b').gone.includes(Y)); G.a.close(); G.b.close();
});
test('three at one animal: a fells it, b and c struck it and are paid once each by their own level, also when c only heard it from b, in whatever order the three come in', async () => {
  for (const order of ['abc', 'acb', 'bac', 'bca', 'cab', 'cba']) for (const from of ['a', 'b']) {
    const G = await world({ a: 40, b: 12, c: 14 }), at = spot(G.now), id = at.list[0].id, T = {}, D = {}; for (const k of 'abc') T[k] = await ask(G, k, at); for (const k of 'abc') D[k] = begin(G, k, T[k], at);
    for (const k of 'bc') { strike(D[k], () => D[k].struck.has(id)); assert.ok(D[k].struck.has(id)); assert.equal(D[k].F.result, null); } assert.equal(strike(D.a), 'win'); D.b.heard(0, id, T.a.hunt); D.b.step({}); D.c.heard(0, id, T[from].hunt); D.c.step({}); G.now += 60000;
    const xp = Object.fromEntries([...'abc'].map(k => [k, G.of(k).hero.xp + G.of(k).hero.level * 1e6])), sum = k => G.of(k).hero.xp + G.of(k).hero.level * 1e6;
    for (const k of order) await G.run(k, 'huntEnd', { hunt: D[k].hunt, open: D[k].open, ...(Object.keys(D[k].claims).length && { together: D[k].claims }), tape: D[k].tape() });
    for (let i = 0; i < 3; i++) for (const k of 'cb') { G.now += 1500; await G.run(k, 'huntEnd', { hunt: D[k].hunt, ask: true }); }
    const say = `${order}, c heard it from ${from}: `; for (const k of 'abc') { assert.ok(sum(k) > xp[k], say + k + ' is paid ' + JSON.stringify(G.of(k).near.find(q => q.id === D[k].hunt))); assert.ok(G.of(k).gone.includes(id), say + k); assert.equal(G.of(k).hero.wins, 10, say + k + ' once'); }
    const was = [...'abc'].map(k => purse(G.of(k))); for (const k of 'abc') { await G.run(k, 'hello'); await G.run(k, 'huntEnd', { hunt: D[k].hunt, ask: true }); } assert.deepEqual([...'abc'].map(k => purse(G.of(k))), was, say + 'never twice'); for (const k of 'abc') G[k].close();
  }
});
test('three at one pack, each heard one of them in a roundabout way: no circle of waiting, all three are paid once for all of it, in whatever order they come in', async () => {
  for (const order of ['abc', 'acb', 'bac', 'bca', 'cab', 'cba']) {
    const G = await world({ a: 60, b: 60, c: 60 }), at = spot(G.now, 3), ids = at.list.map(q => q.id), T = {}, D = {}, dead = k => D[k].F.enemies.filter(e => !(e.hp > 0)).map(e => e.id); for (const k of 'abc') T[k] = await ask(G, k, at); for (const k of 'abc') D[k] = begin(G, k, T[k], at);
    const hear = (k, id, from) => { D[k].heard(D[k].F.enemies.findIndex(e => e.id === id), id, T[from].hunt); D[k].step({}); assert.ok(dead(k).includes(id)); };
    strike(D.a, () => D.a.struck.size > 0); assert.equal(dead('a').length, 0); strike(D.c, () => dead('c').length === 1); const [X] = dead('c'); hear('a', X, 'c'); hear('b', X, 'a'); // c fells X, b knows it from a
    strike(D.b, () => dead('b').length === 2); const Y = dead('b').find(id => id !== X); hear('a', Y, 'b'); hear('c', Y, 'a'); // b fells Y, c knows it from a
    strike(D.c); for (const id of ids) if (id !== X && id !== Y) { hear('a', id, 'c'); hear('b', id, 'c'); } for (const k of 'abc') assert.equal(D[k].F.result, 'win'); G.now += 90000;
    const paid = { a: [], b: [], c: [] }, send = async (k, more) => { const o = await G.run(k, 'huntEnd', { hunt: D[k].hunt, ...more }); if (!o.wait && !o.again) paid[k].push(...o.fallen.map(q => q.id)); };
    for (const k of order) await send(k, { open: D[k].open, together: D[k].claims, tape: D[k].tape() }); for (let i = 0; i < 4; i++) for (const k of order) { G.now += 1500; await send(k, { ask: true }); }
    for (const k of 'abc') { assert.deepEqual(paid[k].sort(), [...ids].sort(), order + ': ' + k); assert.ok(ids.every(id => G.of(k).gone.includes(id)), order + ': ' + k); G[k].close(); }
  }
});
test('a friend fells one of the pack, only then you strike another one for the first time, and you walk off: the fallen one is paid; without that blow it is not', async () => {
  for (const blow of [true, false]) {
    const { G, a, b, A } = await two(3, { a: 60, b: 5 }), dead = d => d.F.enemies.filter(e => !(e.hp > 0)).map(e => e.id); strike(a, () => dead(a).length === 1); const [id] = dead(a);
    b.heard(b.F.enemies.findIndex(e => e.id === id), id, A.hunt); rest(b, 3); assert.deepEqual(dead(b), [id]); assert.equal(b.struck.size, 0); if (blow) { strike(b, () => b.struck.size > 0); assert.equal(b.struck.size, 1); assert.deepEqual(dead(b), [id]); rest(b, 20); }
    assert.equal(strike(a), 'win'); G.now += 90000; await a.finish(); const o = await b.broken(); assert.deepEqual((o.fallen || []).filter(f => f.xp > 0).map(f => f.id), blow ? [id] : []); G.a.close(); G.b.close();
  }
});
