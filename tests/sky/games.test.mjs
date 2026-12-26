// The small games of the park and the fair (web/sky/echo/games): the rules, the table that is the same on every phone, and what may be said on the line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../../web/sky/echo/rules/rand.js';
import * as memory from '../../web/sky/echo/games/rules/memory.js';
import * as four from '../../web/sky/echo/games/rules/four.js';
import * as cards from '../../web/sky/echo/games/rules/cards.js';
import * as bell from '../../web/sky/echo/games/rules/bell.js';
import * as track from '../../web/sky/echo/games/rules/track.js';
import * as post from '../../web/sky/echo/games/rules/post.js';
import * as sluice from '../../web/sky/echo/games/rules/sluice.js';
import * as ribbon from '../../web/sky/echo/games/rules/ribbon.js';
import * as moon from '../../web/sky/echo/games/rules/moon.js';
import { gameWord, KEYS } from '../../web/sky/echo/games/word.js';
import { createTable } from '../../web/sky/echo/games/table.js';
import { createRoom } from '../../web/sky/echo/games/room.js';
import { GAMES, PARK, FAIR, COURSES, VIEWS, WORDS } from '../../web/sky/echo/games/list.js';
import { byId, makeCourse as parkCourse } from '../../web/sky/places/park.js';
import { ROUND, LEGS, BOARD, arrows, calm, reach, strolls } from '../../web/sky/echo/games/calm.js';
import { JETTIES, MATS, makeCourse } from '../../web/sky/places/fair.js';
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
test('Bell Skip: on the beat is good, asleep is wet, no two ripples closer than a hop, two at once in sight', () => {
  for (let seed = 0; seed < 50; seed++) { const at = bell.ripples(seed); assert.deepEqual(at, bell.ripples(seed)); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= bell.HOP); assert.ok(at.at(-1) > 22 && at.at(-1) < 60, String(at.at(-1))); }
  const run = off => { const s = bell.start(3); let t = 0; const told = new Set(); while (!s.over && t < 90) { t += 1 / 60; const i = s.i; if (i < s.at.length && off != null && t >= s.at[i] + off && !told.has(i)) { told.add(i); bell.hop(s, t); } bell.step(s, t); assert.ok(bell.shown(s).length <= 2); if (s.i < s.at.length) assert.equal(bell.shown(s)[0], s.i); } return s; };
  const good = run(0), late = run(0.15), none = run(null); assert.equal(good.points, bell.most); assert.equal(good.long, bell.COUNT); assert.ok(late.points > 60 && late.points < good.points); assert.equal(none.points, 0); assert.ok(none.hits.every(h => h === 'wet')); assert.ok(bell.rival(3) < bell.most);
});
test('the courses: a round of 25 to 90 seconds, no bend too sharp, the charge pays, the side is soft', () => {
  for (const l of Object.values(COURSES)) for (const name of l) {
    const C = track.course(name), run = f => { const c = track.begin(C, 2); while (!c.done && c.t < 120) { track.drive(C, c, f(c)); assert.ok(Math.abs(c.u) <= C.w && c.v >= 0 && Number.isFinite(c.s)); } return c; };
    for (const p of C.l) assert.ok(Math.abs(p.k) * C.v < 1.3, name); const sharp = run(c => track.helm(C, c, 0.9)), plain = run(c => ({ ...track.helm(C, c, 0.9), hold: false })), none = run(() => ({ steer: 0 })), wild = run(c => ({ steer: Math.sin(c.t * 3), hold: c.t % 1 < 0.5 }));
    assert.ok(sharp.done > 25 && sharp.done < plain.done - 1.5, `${name} ${sharp.done} ${plain.done}`); assert.ok(sharp.fired > 4); for (const c of [plain, none, wild]) assert.ok(c.done > 25 && c.done < 90, `${name} ${c.done}`);
  }
});
test('the line: only the small words of a game get through', () => {
  const id = 'abcdefgh', ok = [{ k: 'ask', id, to: 'abcd1234ef', g: 'four', v: 0 }, { k: 'in', id }, { k: 'go', id, g: 'cards', v: 0, seed: 5, ids: ['aaaa1', 'bbbb2'], at: 1e12 }, { k: 'l', id, n: 0, l: [1, 2, 99] }, { k: 'p', id, s: 10.5, u: -2, h: 0.1 }, { k: 'd', id, s: 31.2 }, { k: 'q', id, d: '["in",1]' }, { k: 'x', id }];
  for (const m of ok) assert.deepEqual(gameWord({ ...m, more: '<b>' }), m);
  for (const m of [null, 5, {}, [], { k: 'in' }, { k: 'in', id: 'ABCDEFGH' }, { ...ok[0], g: 'dice' }, { ...ok[0], v: 1.5 }, { ...ok[2], ids: ['aaaa1'] }, { ...ok[2], ids: ['aaaa1', 'aaaa1'] }, { ...ok[2], seed: -1 }, { ...ok[3], l: [1000] }, { ...ok[3], l: Array(41).fill(1) }, { ...ok[3], l: ['1'] }, { ...ok[4], s: NaN }, { ...ok[4], u: Infinity }, { k: 'prize', id }, { k: 'q', id }, { k: 'q', id, d: 5 }, { k: 'q', id, d: '[' }, { k: 'q', id, d: '["\u4f60"]' }, { k: 'q', id, d: '[\n]' }, { k: 'q', id, d: 'a'.repeat(1601) }]) assert.equal(gameWord(m), null, JSON.stringify(m));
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
test('every game has its place, its words in English and Chinese, and you can stand there', () => {
  assert.deepEqual(Object.keys(GAMES).sort(), [...KEYS].sort()); for (const g of Object.values(GAMES)) for (const w of [g.name, g.tip]) { assert.equal(w.length, 2); assert.match(w[1], /[\u4e00-\u9fff]/); assert.doesNotMatch(w[0], /[\u4e00-\u9fff]/); } for (const w of Object.values(WORDS)) assert.equal(w.length, 2);
  for (const p of PARK) { assert.ok(byId[p.gate], p.gate); assert.ok(GAMES[p.game]); if (COURSES[p.game]) assert.ok(COURSES[p.game][p.v]); } assert.equal(new Set([...PARK, ...FAIR].map(p => p.game)).size, KEYS.length); const C = makeCourse(); for (const o of FAIR) { const [x, z] = JETTIES[o.id] || MATS[o.id], y = JETTIES[o.id] ? 0.12 : 0; assert.ok(Math.abs(floorAt(C, x, z, 1, 0.2) - y) < 0.03, o.id); if (!y) assert.ok(!C.decor.some(d => d.part !== 'banner' && Math.hypot(d.x - x, d.z - z) < 1.6), `${o.id}: free ground`); for (const q of FAIR) if (q !== o) { const [a, b] = JETTIES[q.id] || MATS[q.id]; assert.ok(Math.hypot(a - x, b - z) > 5.2, `${o.id} and ${q.id}: one button at a time`); } }
});
test('the round walk: four games in order, arrows on free ground, and the calm park still has everybody', () => {
  const C = parkCourse({ level: 0 }), L = arrows(); assert.deepEqual(ROUND, PARK.slice(0, 4).map(p => p.gate)); assert.ok(L.length > 25 && L.length < 70, String(L.length));
  for (const [x, z] of [...L, BOARD]) { assert.ok(Math.abs(floorAt(C, x, z, 1, 0.2)) < 0.35, `${x} ${z}`); assert.ok(!C.solids.some(s => s.wall && (s.kind === 'cyl' ? Math.hypot(x - s.x, z - s.z) < s.r + 0.4 : Math.abs(x - s.x) < s.hx + 0.4 && Math.abs(z - s.z) < s.hz + 0.4)), `wall ${x} ${z}`); }
  ROUND.forEach((id, i) => { const [x, z] = LEGS[i].at(-1); assert.ok(Math.hypot(x - byId[id].x, z - byId[id].z) < 8, id); }); const long = LEGS.flat().slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - LEGS.flat()[i][0], p[1] - LEGS.flat()[i][1]), 0); assert.ok(long < 220, String(long));
  const all = [...Array(14).keys()]; assert.equal(all.filter(i => strolls(i, false)).length, 7); assert.equal(all.filter(i => strolls(i, true)).length, 14); calm.on = false; assert.equal(all.filter(i => strolls(i, false)).length, 14); assert.equal(reach(), 55); calm.on = true;
});

// ---- the four festival games: the same seed gives the same round, a perfect player gets everything, standing still never wins, a round is 25 to 90 seconds
const DT = 1 / 60, festival = {
  post(seed, v, plays) { const g = post.start(seed, v); let t = 0; while (!g.over && t < 120) { t += DT; if (plays && g.i < g.rings.length && Math.abs(post.aim(g, t) - post.spot(g, g.i, t)) < 0.4) post.drop(g, t); post.step(g, t); } return { g, t, most: post.most }; },
  sluice(seed, v, plays) { const g = sluice.start(seed, v); let t = 0; while (!g.over && t < 120) { t += DT; if (plays) for (const s of [0, 1]) { const b = g.boats.slice(g.i).find(q => q.side === s); if (b && b.at - t < 0.8 && g.gate[s] !== b.kind) sluice.turn(g, s); } sluice.step(g, t); } return { g, t, most: sluice.most }; },
  ribbon(seed, v, plays) { const g = ribbon.start(seed, v); let t = 0; while (!g.over && t < 120) { t += DT; const r = g.rows[g.i]; if (plays && r && r.at - t < 0.4 && r.bell !== g.lane) ribbon.move(g, Math.sign(r.bell - g.lane)); ribbon.step(g, t); } return { g, t, most: ribbon.most }; },
  moon(seed, v, plays) { const g = moon.start(seed, v); while (!g.over && g.t < 120) { const d = g.drops.slice(g.i).find(q => q.kind !== moon.INK); moon.step(g, plays && d ? d.x : 0); } return { g, t: g.t, most: moon.most(seed) }; },
};
test('festival games: everything can be had, doing nothing does not win, 25 to 90 seconds', () => {
  for (const [k, play] of Object.entries(festival)) for (const v of [0, 1, 2]) for (let seed = 1; seed <= 60; seed++) {
    const a = play(seed, v, true), b = play(seed, v, false), R = { post, sluice, ribbon, moon }[k].rival(seed), n = `${k} ${v} ${seed}`; assert.ok(a.g.over && b.g.over, n); assert.equal(a.g.points, a.most, n); assert.ok(a.t > 25 && a.t < 90, `${n}: ${a.t}`); assert.ok(R < a.most, `${n}: the other can be beaten`); assert.ok(b.g.points < R, `${n}: ${b.g.points} without playing, ${R}`); assert.deepEqual(play(seed, v, true).g, a.g);
  }
});
test('festival games: always a way through, and nonsense does nothing', () => {
  for (let seed = 1; seed < 80; seed++) { let l = null; for (const r of ribbon.rows(seed, 2)) { assert.equal(r.wall[r.bell], 0); if (l) { assert.ok(Math.abs(r.bell - l.bell) <= 1); assert.ok(r.at - l.at >= 0.5); } l = r; } const q = { 0: -9, 1: -9 }; for (const b of sluice.boats(seed, 2)) { assert.ok(b.at - q[b.side] >= 0.999); q[b.side] = b.at; } }
  const r = ribbon.start(1); assert.equal(ribbon.move(r, 2), false); assert.equal(ribbon.move(r, NaN), false); const s = sluice.start(1); assert.equal(sluice.turn(s, 2), false); assert.equal(sluice.turn(s, '0'), false); const m = moon.start(1); moon.step(m, NaN); moon.step(m, Infinity); assert.ok(Math.abs(m.x) <= moon.WIDE); const p = post.start(1); assert.equal(post.drop(p, 0.1), null, 'no ring near: the letter stays');
  const t = post.rings(1)[0].s; for (let k = 0; k < 40; k++) post.drop(p, 1 + k * 0.01); assert.ok(p.i <= 1 && t > 0, 'tapping fast does not empty the bag');
});
test('every game that moves has a picture of its own that exists', async () => { const { existsSync } = await import('node:fs'); for (const [k, [file]] of Object.entries(VIEWS)) { assert.ok(GAMES[k], k); assert.ok(existsSync(new URL('../../web/sky/echo/games/' + file.slice(2), import.meta.url)), file); } for (const k of KEYS) assert.ok(VIEWS[k] || RULES[k], k); });
