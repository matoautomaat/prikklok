// THE DANCING LADLE, the hotpot restaurant of Bellwater (web/sky/places/hotpot_plan.js, web/sky/echo/hotpot/), without a picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/bellwater.js';
import { AT, BAR, BRIDGE, CHEF, COUNTER, DANCERS, FLOOR, HOST, JOIN, PLAZA, SEATS, TABLES, at, back, clear, inside } from '../../web/sky/places/hotpot_plan.js';
import { LADLE } from '../../web/sky/echo/hotpot/dance.js';
import { DANCES, NAMES, danceOf, fresh, poseOf } from '../../web/sky/echo/dances.js';
import { eighth } from '../../web/sky/echo/dance.js';
import { DO, LINES, NAME } from '../../web/sky/echo/hotpot/words.js';
import { createRope } from '../../web/sky/echo/hotpot/rope.js';
import { NOODLE, WISH, WORDS } from '../../web/sky/echo/hotpot/songs.js';
import { PARTS, air, figure, long, thick } from '../../web/sky/echo/hotpot/show.js';
import * as food from '../../web/sky/echo/hotpot/food.js';
import * as games from '../../web/sky/echo/hotpot/games.js';
import { MARKS, PANEL } from '../../web/sky/echo/hotpot/words.js';
import { heardOf, sayOf } from '../../web/sky/echo/table_me.js';

const C = makeCourse(), han = /\p{Script=Han}/u, flat = P => Object.values(P).flat();
const solid = C.solids.filter(s => !s.gone), box = s => s.hx != null;
// what stands in the way of somebody of 1.7 m whose feet are at y: nothing you can step on counts
const hits = (x, z, y, r = .28) => solid.filter(s => { if (s.gone || !(s.y > y + .4 && s.y - s.h < y + 1.7)) return false; const dx = x - s.x, dz = z - s.z; return box(s) ? Math.abs(dx) < s.hx + r && Math.abs(dz) < s.hz + r && !s.yaw : Math.hypot(dx, dz) < (s.r || 0) + r; });
test('a way from the bridge over the plaza, through the door, to the host, the sauce bar and every free table', () => {
  assert.ok(C.hotpot); const go = [[0, -12], [0, -6], [0, -2], [0, .1], [0, 1.5], [2.5, 3.1], [1.8, 5], [1.5, 7.6], [1.8, 10.5], [-1.8, 10.5], [-1.5, 7.6], [-3.2, 4.2]];
  for (const [a, b] of go) { const [x, z] = at(a, b); assert.deepEqual(hits(x, z, b < -6.6 ? .62 : FLOOR).map(s => s.name), [], a + ',' + b); }
  for (const s of SEATS) { const [x, z] = at(s.a - Math.sign(s.a) * 2.0, s.b); assert.ok(hits(x, z, FLOOR).length === 0 || s.table === 't4', 'beside ' + s.id); assert.ok(inside(...at(s.a, s.b).flatMap((v, i) => (i ? [1, v] : [v])))); }
  assert.ok(hits(...at(5, 0), FLOOR).some(s => s.name === 'hotpot wall')); assert.ok(hits(...at(BAR.a, BAR.b), FLOOR).length); assert.ok(hits(...at(COUNTER.a, COUNTER.b), FLOOR).length); assert.equal(hits(...at(...CHEF), FLOOR).length, 0); assert.equal(hits(...at(...HOST), FLOOR).length, 0);
});
test('nothing of the land stands in the house, and no home, find or camp lies there', () => {
  for (const k of ['homes', 'finds', 'chests', 'spots', 'wonders', 'decor', 'lanterns']) for (const q of C[k] || []) if (Number.isFinite(q.x)) assert.ok(clear(q.x, q.z), k + ' ' + (q.id || q.kind)); for (const s of solid) if (s.name === 'tree') assert.ok(clear(s.x, s.z)); assert.ok(clear(C.start.x, C.start.z));
  const [a, b] = back(...at(3, 7)); assert.ok(Math.abs(a - 3) + Math.abs(b - 7) < 1e-9); assert.ok(BRIDGE.x < AT.x);
});
test('indoors is indoors, the plaza and the roof are not', () => { for (const [a, b, y, v] of [[0, 1, .2, 1], [0, -2, .1, 0], [9, 14, .2, 1], [0, 7, 7.3, 0], [12, 7, .2, 0]]) { const [x, z] = at(a, b); assert.equal(inside(x, y, z), v, a + ',' + b + ',' + y); } });
test('the dance: a friend sees it, it is not in the list, hands and feet stay in reach, nothing jumps, and it ends as it began', () => {
  assert.equal(danceOf('dance.ladle'), 'ladle'); assert.ok(!NAMES.includes('ladle')); assert.equal(DANCES.ladle, LADLE); let was = null; const a = fresh(), N = 40;
  for (let i = 0; i <= LADLE.beats * 2 * N; i++) { poseOf('ladle', (i / N) % LADLE.beats, a); assert.ok(flat(a).every(Number.isFinite)); for (const f of [a.l, a.r]) assert.ok(f[1] > .06 && f[1] < .5); assert.ok(a.l[0] > a.r[0]); for (const h of [a.L, a.R]) assert.ok(Math.hypot(h[0], h[1] - 1.25, h[2]) < .62, 'beat ' + i / N + ' hand ' + h);
    const now = flat(a).slice(0, -1); if (was) now.forEach((v, j) => assert.ok(Math.abs(v - was[j]) < .07, `beat ${i / N} value ${j}: ${was[j]} to ${v}`)); was = now; }
  assert.ok(Math.abs(Math.sin(poseOf('ladle', LADLE.beats - 1e-6).spin / 2)) < .01); for (const r of [LADLE.lead, LADLE.bass, LADLE.bell, LADLE.chord, ...Object.values(LADLE.drum)]) assert.equal(r.length, LADLE.beats * 2, r);
  for (let i = 0; i < LADLE.beats * 2; i++) { let n = 0; eighth(() => n++, LADLE, i); assert.ok(n <= 8, 'eighth ' + i + ': ' + n); }
});
test('the crew stands on the plaza, apart, with room for you and a free way in', () => {
  const all = [...DANCERS, JOIN]; for (const [a, b] of all) assert.ok(Math.abs(a) < PLAZA.a - .5 && b > PLAZA.b0 + .5 && b < -1); for (const p of all) for (const q of all) if (p !== q) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.7); for (const [a] of DANCERS) assert.ok(Math.abs(a) > 1.4);
});
test('the dance line in the aisle: in front of every table, apart, nothing in the way, and the door stays free', async () => {
  const { lineAt } = await import('../../web/sky/echo/hotpot/staff.js'); for (const q of TABLES) { const l = [0, 1, 2, 3].map(i => lineAt(Math.sign(q.a), q.b, i)); for (const [a, b] of l) { const [x, z] = at(a, b); assert.deepEqual(hits(x, z, FLOOR).map(s => s.name), [], q.id + ' ' + a + ',' + b); assert.ok(b > 2.5); } for (let i = 1; i < 4; i++) assert.ok(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) > 1); }
});
test('every word in English and Chinese', () => { for (const w of [NAME, ...Object.values(DO), ...Object.values(PANEL), ...Object.values(MARKS), ...Object.values(LINES).flat(), ...Object.values(food.BROTHS).map(b => b.name), ...Object.values(food.DISHES).map(d => d.name), ...food.SAUCES.map(s => s.name), ...food.FRUIT.map(f => f.name)]) { assert.ok(w[0] && !han.test(w[0]), w[0]); assert.match(w[1], han); } });
test('the pot: first raw, then right, then too long; each dish has its own moment', () => {
  const times = new Set(); for (const [id, d] of Object.entries(food.DISHES)) { assert.ok(0 < d.from && d.from <= d.good && d.good < d.over && d.over < d.gone, id); times.add(d.good); const marks = []; for (let s = 0; s < d.gone + 3; s += .1) { const m = food.doneOf(id, s).mark; if (marks.at(-1) !== m) marks.push(m); } assert.equal(marks[0], 'raw', id); assert.equal(marks.at(-1), 'gone', id); assert.ok(marks.includes('right'), id); assert.deepEqual([...new Set(marks)], marks, id + ' ' + marks); }
  assert.ok(times.size > 4); for (const n of [1, 2, 3, 4]) { const l = Object.keys(food.BROTHS).slice(0, n), p = food.partsOf(l); assert.equal(p.length, 4); for (const k of l) assert.ok(p.includes(k)); }
  assert.equal(food.tasteOf([]), null); assert.ok(food.tasteOf([food.SAUCES[0].id, food.SAUCES[1].id]));
});
test('a meal: plates, the pot, raw goes back, nothing is lost, and every plate can be had again', () => {
  const M = food.createMeal(); assert.equal(M.put('beef'), -1); assert.ok(!M.pour(['nothing'])); assert.ok(M.pour(['chili', 'bone', 'chili', 'tomato', 'seaweed', 'coconut'])); assert.deepEqual(M.broths, ['chili', 'bone', 'tomato', 'seaweed']);
  assert.equal(M.order(food.MENU), food.PLATES); const i = M.put('beef'); assert.equal(i, 0); assert.equal(M.take(0).mark, 'raw'); assert.ok(M.pot[0], 'raw stays in'); M.step(food.DISHES.beef.good + .1); assert.deepEqual(M.take(0), { id: 'beef', mark: 'right' }); assert.equal(M.best, 1); assert.equal(M.take(0), null);
  for (let n = 0; n < 12; n++) for (const p of M.plates) M.put(p.id); assert.ok(M.full); assert.equal(M.pot.length, food.POTFUL); const gone = M.step(60); assert.equal(gone.length, food.POTFUL); assert.ok(!M.pot.some(Boolean)); for (const p of M.plates) p.left = 0; M.order(['beef', 'corn']); assert.deepEqual(M.plates.map(p => [p.id, p.left]), [['beef', food.DISHES.beef.n], ['corn', food.DISHES.corn.n]]);
  for (let n = 0; n < 20; n++) M.spoon('lime'); assert.equal(M.sauce.length, food.SPOONS); assert.equal(M.spoon('glue'), false);
});
test('what a friend hears of your table fits the line and comes back the same', () => {
  const all = Object.keys(food.BROTHS); for (const l of [[], ['chili'], all.slice(0, 4), all.slice(2, 6)]) for (const m of ['', 'n', 'y']) { const w = sayOf('t5.3', food.codeOf(l, m), 9), h = heardOf(w); assert.match(w, /^[a-z][a-z0-9_.-]{0,23}$/); assert.equal(h.id, 't5.3'); assert.equal(h.left, 9); assert.deepEqual(food.readCode(h.kind), { broths: l, more: m }); }
  for (const w of ['rice', 'hpxyz', 'hpabcdef', '', null]) assert.equal(food.readCode(w), null);
});
test('the games: every pair can be found, the cups end where they say', () => {
  let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647, C = games.newPairs(R); assert.equal(C.length, 12); assert.equal(games.flip(C, 0), 'up'); assert.equal(games.flip(C, 0), null); const j = C.findIndex((c, i) => i && c.id !== C[0].id); assert.equal(games.flip(C, j), 'miss'); assert.equal(games.flip(C, 11 === j ? 10 : 11), null); games.close(C); let last; for (const id of games.PAIRS) C.forEach((c, i) => { if (c.id === id) last = games.flip(C, i); }); assert.equal(last, 'won');
  for (let r = 0; r < 30; r++) { const c = games.newCups(R, r % 9); const at = [0, 1, 2].map(i => i === c.at); for (const [i, j] of c.swaps) [at[i], at[j]] = [at[j], at[i]]; assert.equal(at.indexOf(true), games.after(c)); assert.ok(c.swaps.length >= 4 && c.swaps.length <= 9); }
});
test('the dancing noodle: every beat has a figure or a hand, it starts in his hand, stays in the hall and never turns into a thread', () => {
  const l = Object.values(PARTS); for (let i = 1; i < l.length; i++) assert.ok(l[i][0] === l[i - 1][1], 'no gap between the parts');
  for (let b = 18; b < 38; b += .1) { assert.ok(figure(b)); const [x, y, z] = air(b, 0); assert.ok(Math.hypot(x, z) < 1.3 && y > .8 && y < 2.3); for (let u = 0; u <= 1; u += .02) { const p = air(b, u); assert.ok(p.every(Number.isFinite) && p[1] > 0 && p[1] < 2.5 && Math.hypot(p[0], p[2]) < 2.7, b + ' ' + u + ' ' + p); } }
  for (let b = 0; b < 46; b += .5) { assert.ok(long(b) >= .5 && long(b) <= 8); assert.ok(thick(long(b)) >= .02); }
  const R = createRope(40); R.lay([-.1, 1, 0], [.1, 1, 0]); for (let i = 0; i < 200; i++) R.step(i % 50 ? 1 / 60 : .3, { a: [-.5, 1.2, 0], b: [.5, 1.2, 0], length: 2.4, drag: 1.5, floor: 0 }); assert.ok(Math.abs(R.length - 2.4) < .15, 'also after a slow picture ' + R.length); for (let i = 1; i < 120; i += 3) assert.ok(R.P[i] >= 0 && R.P[i] < 1.3);
});
test('the two tunes are whole, and the song has its words in both languages', () => {
  for (const d of [NOODLE, WISH]) { const n = d.beats * 2; for (const [k, v] of Object.entries({ lead: d.lead, bass: d.bass, chord: d.chord, bell: d.bell, ...d.drum })) assert.equal(v.length, n, d.bpm + ' ' + k + ' ' + v.length); }
  assert.equal(WORDS.length, 4); for (const [en, zh] of WORDS) { assert.match(en, /^[\x20-\x7e]+$/); assert.match(zh, /[\u4e00-\u9fff]/); } assert.ok(WISH.once);
});
