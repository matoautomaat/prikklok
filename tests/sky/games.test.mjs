// The small games of the park and the fair (web/sky/echo/games): the rules, the table that is the same on every phone, and what may be said on the line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../../web/sky/echo/rules/rand.js';
import * as memory from '../../web/sky/echo/games/rules/memory.js';
import * as four from '../../web/sky/echo/games/rules/four.js';
import * as cards from '../../web/sky/echo/games/rules/cards.js';
import { gameWord, KEYS } from '../../web/sky/echo/games/word.js';
import { createTable } from '../../web/sky/echo/games/table.js';
import { createRoom } from '../../web/sky/echo/games/room.js';
import { GAMES, PARK, WORDS } from '../../web/sky/echo/games/list.js';
import { ORDER } from '../../web/sky/echo/party/list.js';
import { gates, STAGE } from '../../web/sky/echo/party/plaza.js';
import { byId, makeCourse as parkCourse } from '../../web/sky/places/park.js';
import { ROUND, LEGS, BOARD, arrows, calm, reach, strolls } from '../../web/sky/echo/games/calm.js';
import { floorAt } from '../../web/sky/sim.js';

const RULES = { memory, four, cards }, seats = { memory: 2, four: 2, cards: 3 };
const whole = (G, seed, n) => { const s = G.start(seed, n), R = rng(seed), log = []; while (!s.over) { const m = G.bot(s, R); assert.ok(G.play(s, m), `${s.game} ${seed}: ${m}`); log.push(m); assert.ok(log.length < 400); } return { s, log }; };

test('every table game ends, the opponent only does what is allowed, and either side can win', () => {
  for (const [k, G] of Object.entries(RULES)) for (const n of k === 'cards' ? [2, 3, 4] : [2]) {
    const won = Array(n).fill(0); for (let i = 0; i < 200; i++) { const { s, log } = whole(G, i * 7919 + 1, n), b = G.best(s); if (b >= 0) won[b]++; const again = G.start(i * 7919 + 1, n); for (const m of log) assert.ok(G.play(again, m)); assert.deepEqual(again, s, 'the same moves, the same table'); assert.equal(G.play(s, log[0]), false, 'after the end nothing moves'); }
    for (const w of won) assert.ok(w > 200 / n * 0.4, `${k} ${n}: ${won}`);
  }
});
test('pairs: two and two, and only what lies face down', () => {
  const s = memory.start(5, 2), twin = s.cards.lastIndexOf(s.cards[0]); assert.equal(new Set(s.cards).size, 8); for (const bad of [-1, 16, 1.5, null, 'x']) assert.equal(memory.play(s, bad), false);
  assert.ok(memory.play(s, 0)); assert.equal(memory.play(s, 0), false); assert.ok(memory.play(s, twin)); assert.equal(s.score[0], 1); assert.equal(s.turn, 0, 'a pair: on you go'); assert.equal(memory.play(s, twin), false);
  const a = s.cards.findIndex((c, i) => s.own[i] < 0), b = s.cards.findIndex((c, i) => s.own[i] < 0 && c !== s.cards[a]); memory.play(s, a); memory.play(s, b); assert.equal(s.turn, 1);
});
test('four in a row: straight, upright and slanting, a full column is full', () => {
  const go = l => { const s = four.start(0, 2); for (const m of l) assert.ok(four.play(s, m)); return s; };
  assert.equal(go([0, 0, 1, 1, 2, 2, 3]).winner, 0); assert.equal(go([0, 1, 0, 1, 0, 1, 0]).winner, 0); assert.equal(go([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]).winner, 0); const s = go([0, 0, 0, 0, 0, 0]); assert.equal(s.over, false); assert.equal(four.play(s, 0), false); assert.equal(go([0, 0, 1, 1, 2, 2, 3]).line.length, 4);
});
test('Last Lantern: 44 cards that never get lost, and only what fits', () => {
  for (let i = 0; i < 60; i++) { const s = cards.start(i, 4), R = rng(i); while (!s.over) { const all = [...s.deck, ...s.pile, ...s.hands.flat()].sort((a, b) => a - b); assert.deepEqual(all, [...Array(44).keys()]); const bad = s.hands[s.turn].find(c => !cards.fits(s, c)); if (bad != null) assert.equal(cards.play(s, bad), false); assert.equal(cards.play(s, s.hands[(s.turn + 1) % 4][0]), false); const wild = s.hands[s.turn].find(c => c >= 40); if (wild != null) assert.equal(cards.play(s, wild), false, 'a rainbow needs an element'); assert.ok(cards.play(s, cards.bot(s, R))); } }
});
test('the line: only the small words of a game get through', () => {
  const id = 'abcdefgh', ok = [{ k: 'ask', id, to: 'abcd1234ef', g: 'four', v: 0 }, { k: 'in', id }, { k: 'go', id, g: 'cards', v: 0, seed: 5, ids: ['aaaa1', 'bbbb2'], at: 1e12 }, { k: 'l', id, n: 0, l: [1, 2, 99] }, { k: 'p', id, s: 10.5, u: -2, h: 0.1 }, { k: 'd', id, s: 31.2 }, { k: 'q', id, d: '["in",1]' }, { k: 'x', id }, { k: 't', id, e: 1, g: 0, s: [3, 6] }, { k: 'm', id, g: 2, s: [0, 1] }, { k: 'b', id, w: [4, 200, -1600, 1000, -620, 900, 400, 120, 0, 2], g: 0, s: [1, 1] }];
  for (const m of ok) assert.deepEqual(gameWord({ ...m, more: '<b>' }), m);
  for (const m of [null, 5, {}, [], { k: 'in' }, { k: 'in', id: 'ABCDEFGH' }, { ...ok[0], g: 'dice' }, { ...ok[0], v: 1.5 }, { ...ok[2], ids: ['aaaa1'] }, { ...ok[2], ids: ['aaaa1', 'aaaa1'] }, { ...ok[2], seed: -1 }, { ...ok[3], l: [1000] }, { ...ok[3], l: Array(41).fill(1) }, { ...ok[3], l: ['1'] }, { ...ok[4], s: NaN }, { ...ok[4], u: Infinity }, { k: 'prize', id }, { k: 't', id, e: 2, g: 0, s: [0, 0] }, { k: 't', id, e: 0, g: 0, s: [0] }, { k: 'm', id, g: 0, s: [0, 100] }, { k: 'b', id, w: [1, 2], g: 0, s: [0, 0] }, { k: 'b', id, w: Array(10).fill(1.5), g: 0, s: [0, 0] }, { k: 'q', id }, { k: 'q', id, d: 5 }, { k: 'q', id, d: '[' }, { k: 'q', id, d: '["\u4f60"]' }, { k: 'q', id, d: '[\n]' }, { k: 'q', id, d: 'a'.repeat(1601) }]) assert.equal(gameWord(m), null, JSON.stringify(m));
});
// two or three phones on one line that loses and delays words
function line(n, lose = 0, seed = 4) { let now = 1e6; const R = rng(seed), wire = [], people = Array.from({ length: n }, (_, i) => ({ id: 'aaaa' + i, name: 'N' + i })), doors = people.map(p => { const ears = new Set(); return { me: p.id, ears, list: () => people.filter(q => q !== p), hear: f => (ears.add(f), () => ears.delete(f)), send(m) { const g = gameWord(m); assert.ok(g, JSON.stringify(m)); for (const [i, q] of people.entries()) if (q !== p && R() >= lose) wire.push({ t: now + 40 + R() * 300, i, p, g }); return true; } }; }); return { doors, now: () => now, pass(ms) { now += ms; for (const w of wire.filter(w => w.t <= now).sort((a, b) => a.t - b.t)) { wire.splice(wire.indexOf(w), 1); for (const f of [...doors[w.i].ears]) f(w.p, w.g); } } }; }
test('a table with friends stays the same on every phone, also when words get lost and somebody leaves', () => {
  for (const k of ['memory', 'four', 'cards']) for (const lose of [0, 0.3]) for (const leaves of [false, true]) {
    const L = line(2, lose, 11), n = seats[k], S = i => Array.from({ length: n }, (_, j) => (j < 2 ? { id: 'aaaa' + j } : { bot: true })), id = 'abcdefgh', gone = [false, false], T = [0, 1].map(i => createTable({ rules: RULES[k], seed: 77, seats: S(i), mine: i, now: L.now, send: (a, l) => !gone[i] && L.doors[i].send({ k: 'l', id, n: a, l }) }));
    L.doors.forEach((d, i) => d.hear((P, m) => { if (!gone[i]) T[i].heard(+P.id.at(-1), m.n, m.l); })); const R = rng(9);
    for (let s = 0; s < 6000 && !(T[0].state.over && (gone[1] || T[1].state.over)); s++) { L.pass(100); if (leaves && s === 60) gone[1] = true; T.forEach((q, i) => { if (gone[i]) return; q.tick(); if (!q.state.over && q.state.turn === i && L.now() - q.since > 900) q.act(RULES[k].bot(q.state, R)); }); }
    assert.ok(T[0].state.over, `${k} ends, lost ${lose}, leaves ${leaves}`); if (!leaves) assert.deepEqual(T[0].log, T[1].log, k);
  }
});
test('asking a friend: yes brings both to the same seed and seats, no and silence do not hold you up', () => {
  const L = line(3), got = [], R = L.doors.map((door, i) => createRoom({ door, now: L.now, on: { asked: o => got.push(['asked', i, o]), go: o => got.push(['go', i, o]), no: () => got.push(['no', i]), late: () => got.push(['late', i]), gone: () => got.push(['gone', i]), word: (s, m) => got.push(['word', i, s, m.k]) } })), run = ms => { for (let t = 0; t < ms; t += 100) { L.pass(100); for (const r of R) r.tick(); } };
  assert.ok(R[0].ask('aaaa1', 'four', 0)); assert.equal(R[0].ask('aaaa2', 'four', 0), false, 'two seats'); run(500); const o = got.find(g => g[0] === 'asked'); assert.equal(o[1], 1); assert.equal(got.filter(g => g[0] === 'asked').length, 1, 'only who is asked hears it'); R[1].yes(o[2]); run(1200); const go = got.filter(g => g[0] === 'go'); assert.deepEqual(go.map(g => g[1]).sort(), [0, 1]); assert.equal(go[0][2].seed, go[1][2].seed); assert.deepEqual(go[0][2].ids, ['aaaa0', 'aaaa1']); assert.deepEqual(new Set(go.map(g => g[2].mine)), new Set([0, 1])); R[1].leave(); run(600); assert.ok(got.some(g => g[0] === 'word' && g[1] === 0 && g[3] === 'x')); R[0].leave(); got.length = 0;
  R[0].ask('aaaa1', 'cards', 0); R[0].ask('aaaa2', 'cards', 0); run(500); const l = got.filter(g => g[0] === 'asked'); assert.equal(l.length, 2); R[1].yes(l.find(g => g[1] === 1)[2]); R[2].no(l.find(g => g[1] === 2)[2]); run(1500); assert.equal(got.filter(g => g[0] === 'go').length, 2); R[0].leave(); R[1].leave(); run(500); got.length = 0; R[0].ask('aaaa1', 'race', 0); run(40000); assert.ok(got.some(g => g[0] === 'late' && g[1] === 0)); assert.ok(!got.some(g => g[0] === 'go'));
});
test('who is asked and still chooses gets new time, and who asked waits for it; who only looks is let go as always', () => {
  const L = line(2), got = [], R = L.doors.map((door, i) => createRoom({ door, now: L.now, on: { asked: o => got.push(['asked', i, o]), go: () => got.push(['go', i]), late: () => got.push(['late', i]), gone: () => got.push(['gone', i]) } })), run = ms => { for (let t = 0; t < ms; t += 100) { L.pass(100); for (const r of R) r.tick(); } }, names = () => got.map(g => g[0] + g[1]).join();
  R[0].ask('aaaa1', 'sky', 0); run(20000); const o = got[0][2]; for (let i = 0; i < 2; i++) { assert.equal(R[1].more(o), true); run(20000); } assert.equal(names(), 'asked1', 'a minute, and nobody gave up'); assert.ok(R[1].yes(o)); run(2000); assert.deepEqual(got.slice(1).map(g => g[0] + g[1]).sort(), ['go0', 'go1'], 'both begin');
  for (const r of R) r.leave(); run(500); got.length = 0; R[0].ask('aaaa1', 'sky', 0); run(25000); assert.equal(names(), 'asked1,gone1'); assert.equal(R[1].more(got[0][2]), false, 'too late is too late'); run(10000); assert.equal(names(), 'asked1,gone1,late0');
});
test('every game has its place, its words in English and Chinese, and you can stand there', () => {
  assert.deepEqual([...Object.keys(GAMES), 'party', 'climb', 'sky' /* the ring race: echo/skyrace */, ...ORDER].sort(), [...KEYS].sort()); for (const g of Object.values(GAMES)) for (const w of [g.name, g.tip]) { assert.equal(w.length, 2); assert.match(w[1], /[\u4e00-\u9fff]/); assert.doesNotMatch(w[0], /[\u4e00-\u9fff]/); } for (const w of Object.values(WORDS)) assert.equal(w.length, 2);
  for (const p of PARK) { assert.ok(byId[p.gate], p.gate); assert.ok(GAMES[p.game]); } assert.equal(new Set(PARK.map(p => p.game)).size, Object.keys(GAMES).length);
  const C = parkCourse(); for (const g of [...gates, { id: 'stage', x: STAGE[0], z: STAGE[1] }]) { assert.ok(Math.abs(floorAt(C, g.x, g.z, 1, 0.2)) < 0.15, `${g.id}: you can stand there`); for (const p of PARK) assert.ok(Math.hypot(byId[p.gate].x - g.x, byId[p.gate].z - g.z) > 7, `${g.id} and ${p.gate}: one button at a time`); }
});
test('the round walk: four games in order, arrows on free ground, and the calm park still has everybody', () => {
  const C = parkCourse({ level: 0 }), L = arrows(); assert.deepEqual(ROUND, PARK.slice(0, 4).map(p => p.gate)); assert.ok(L.length > 25 && L.length < 70, String(L.length));
  for (const [x, z] of [...L, BOARD]) { assert.ok(Math.abs(floorAt(C, x, z, 1, 0.2)) < 0.35, `${x} ${z}`); assert.ok(!C.solids.some(s => s.wall && (s.kind === 'cyl' ? Math.hypot(x - s.x, z - s.z) < s.r + 0.4 : Math.abs(x - s.x) < s.hx + 0.4 && Math.abs(z - s.z) < s.hz + 0.4)), `wall ${x} ${z}`); }
  ROUND.forEach((id, i) => { const [x, z] = LEGS[i].at(-1); assert.ok(Math.hypot(x - byId[id].x, z - byId[id].z) < 8, id); }); const long = LEGS.flat().slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - LEGS.flat()[i][0], p[1] - LEGS.flat()[i][1]), 0); assert.ok(long < 220, String(long));
  const all = [...Array(14).keys()]; assert.equal(all.filter(i => strolls(i, false)).length, 7); assert.equal(all.filter(i => strolls(i, true)).length, 14); calm.on = false; assert.equal(all.filter(i => strolls(i, false)).length, 14); assert.equal(reach(), 55); calm.on = true;
});

test('every game at a gate can be played: at the table or in the party frame', async () => { const { PARTY } = await import('../../web/sky/echo/party/list.js'); for (const k of Object.keys(GAMES)) assert.ok(PARTY[k] || RULES[k], k); });
test('again with a friend: the question reaches somebody who still looks at the result, but nobody in the middle of a round', () => {
  const L = line(2), got = []; let over = false; const R = L.doors.map((door, i) => createRoom({ door, now: L.now, on: { asked: o => got.push(['asked', i, o]), go: o => got.push(['go', i, o]), free: () => over } })), run = ms => { for (let t = 0; t < ms; t += 100) { L.pass(100); for (const r of R) r.tick(); } }, ask = () => { got.length = 0; R[0].leave(); R[0].ask('aaaa1', 'four', 0); run(600); return got.find(g => g[0] === 'asked'); };
  const o = ask(); R[1].yes(o[2]); run(1200); assert.ok(R[1].live && R[0].live); assert.equal(ask(), undefined, 'in the middle: not disturbed'); over = true; const q = ask(); assert.ok(q, 'the round is over: asked'); assert.ok(R[1].yes(q[2])); run(1200); const go = got.filter(g => g[0] === 'go'); assert.equal(go.length, 2); assert.equal(go[0][2].seed, go[1][2].seed); assert.equal(R[1].live.id, R[0].live.id);
});
test('a tap counts at the moment of the finger, also when the picture was late', async t => {
  const { createMoment } = await import('../../web/sky/echo/games/kit.js'); let now = 1000; t.mock.method(performance, 'now', () => now); const M = createMoment(); M.see(5); now = 1080; assert.ok(Math.abs(M.now() - 5.08) < 1e-9); assert.ok(Math.abs(M.now(940) - 4.94) < 1e-9, 'before the last picture'); assert.ok(Math.abs(M.now(5000) - 5.1) < 1e-9 && M.now(0) >= 4.7);
});
test('the clock counts the wall, not the pictures', async () => {
  const { createWall } = await import('../../web/sky/echo/games/clock.js');
  for (const fps of [8, 20, 60]) { let now = 5000, T = 0; const W = createWall(undefined, () => now); W.tick(); for (let i = 0; i < fps * 30; i++) { now += 1000 / fps; T += W.tick(); } assert.ok(Math.abs(T - 30) < 1e-6, `${fps}: ${T}`); }
  let now = 0; const W = createWall(undefined, () => now); W.tick(); now = 60000; assert.equal(W.tick(), 0.25, 'a phone that was put away does not jump ahead');
});
