// The small acts in Chen's Garden (web/sky/echo/acts): the steps, the shapes, the places, the words for friends and the texts. No browser needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ACTS, THINGS, PLACES, SHELF, begin, step, push, tap, tick, follow, word, heard, attended } from '../../web/sky/echo/acts/rules.js';
import { shape, NAMES } from '../../web/sky/echo/acts/shapes.js';
import { paint, idle, thing, LENS, HINT, WIDE } from '../../web/sky/echo/acts/paint.js';
import { ONCE } from '../../web/sky/echo/acts/sound.js';
import { cleanDoing } from '../../web/sky/echo/mates_say.js';
import { KEYS, texts } from '../../web/sky/texts.js';
import * as plan from '../../web/sky/places/resto_plan.js';
const KINDS = Object.keys(ACTS), DT = 1 / 30;
function play(kind, hand, most = 90) { const S = begin(kind), out = []; let t = 0; while (!S.done && t < most) { hand(S, t); tick(S, DT, out); t += DT; } return { S, t, out }; }

test('every act is done in 5 to 20 seconds by an easy thumb', () => {
  for (const k of KINDS) { const { S, t, out } = play(k, S => push(S, 1.35 * DT)); assert.ok(S.done, k); assert.ok(t >= 5 && t <= 20, `${k}: ${t.toFixed(1)} s`); assert.equal(out.at(-1), 'done'); assert.deepEqual(out.filter(e => e !== 'mark' && e !== 'done'), ACTS[k].steps.map(s => s.n), k); assert.equal(out.filter(e => e === 'mark').length, ACTS[k].steps.reduce((n, s) => n + (s.marks || 0), 0), k + ' marks'); }
});
test('tapping works as well, and nobody can rush it', () => {
  for (const k of KINDS) { let n = 0; const a = play(k, (S, t) => { if (t > n * 0.4) { n++; tap(S); } }); assert.ok(a.S.done && a.t < 32, `${k} by tapping: ${a.t.toFixed(1)}`); const b = play(k, S => push(S, 50)), least = ACTS[k].steps.reduce((s, q) => s + (q.auto || q.least), 0); assert.ok(b.t >= least * 0.9, `${k}: ${b.t.toFixed(1)} of ${least.toFixed(1)}`); }
});
test('a thumb that rests lets everything rest: nothing fails, nothing runs away', () => {
  for (const k of KINDS) { const S = begin(k); for (let i = 0; i < 12; i++) { push(S, 0.05); tick(S, DT); } for (let i = 0; i < 90; i++) tick(S, DT); const i = S.i, q = S.q; for (let n = 0; n < 9000; n++) tick(S, DT); if (step(S).need) { assert.equal(S.i, i); assert.ok(Math.abs(S.q - q) < 1e-6); } assert.equal(S.done, false); push(S, -5); push(S, NaN); assert.ok(S.w >= 0); }
});
test('friends: the words fit and what comes in is checked', () => {
  for (const k of KINDS) for (let p = 0; p < PLACES[k].length; p++) for (let i = 0; i < ACTS[k].steps.length; i++) { const w = word(k, p, { i }); assert.equal(cleanDoing([w, '', 0]).what, w); const h = heard(w); assert.deepEqual([h.kind, h.place, h.i], [k, p, i]); }
  for (const n in THINGS) { for (const w of ['carry.' + n, 'pass.' + n]) { assert.equal(cleanDoing([w, '', 0]).what, w); assert.ok(heard(w)); } for (const s of plan.SEATS) { const w = `gave.${n}.${s.id}`; assert.equal(cleanDoing([w, '', 0]).what, w); assert.equal(heard(w).seat, s.id); } }
  for (const w of ['', null, 'act', 'act.fold', 'act.nope.0.1', 'act.fold.0.99', 'act.constructor.0.0', 'carry.x', 'carry.toString', 'gave.tea', 'gave.tea.zz.1', 'sit', 'cook', 'wok']) assert.equal(heard(w), null, String(w));
  const S = begin('fold'); for (let i = 0; i < 300; i++) follow(S, heard('act.cut.1.0'), DT); assert.equal(S.kind, 'cut'); assert.equal(S.i, 0); assert.ok(S.q > 0.9 && S.q <= 1); follow(S, heard('act.cut.1.2'), DT); assert.equal(S.i, 2); assert.ok(S.q < 0.1);
});
test('every shape is whole', () => {
  const all = [...NAMES.map(n => [n]), ['veg', 0, 0], ['veg', 0, 30], ['veg', 1, 0], ['veg', 1, 34], ['slice', 0], ['slice', 1], ['dumpling', 0, 0, 0], ['dumpling', 8, 0, 0], ['dumpling', 14, 14, 0], ['dumpling', 14, 28, 1]];
  for (const a of all) { const s = shape(...a), n = s.P.length / 3; assert.ok(n > 3 && s.I.length % 3 === 0 && s.I.length > 0, a.join()); assert.ok([...s.P, ...s.N, ...s.C].every(Number.isFinite), a.join()); assert.ok([...s.I].every(i => i >= 0 && i < n), a.join()); assert.ok(s.I.length / 3 < 4200, `${a}: ${s.I.length / 3}`); for (const v of s.P) assert.ok(Math.abs(v) < 0.5, a.join()); }
});
// a heap that only counts and checks
const heap = () => { const H = { tris: 0, base() {}, put(s, ...n) { assert.ok(s?.P); assert.ok(n.slice(0, 8).every(v => v === undefined || Number.isFinite(v)), 'put ' + n); H.tris += s.I.length / 3; }, tube(x, y, z, l, n = 18) { assert.ok(l.every(q => Number.isFinite(q[0]) && Number.isFinite(q[1]))); H.tris += (l.length - 1) * n * 2 + n; }, rope(l, r, c, n = 5) { assert.ok(l.flat().every(Number.isFinite)); H.tris += (l.length - 1) * n * 2; }, disc(...n) { assert.ok(n.slice(0, 4).every(Number.isFinite)); H.tris += 12; } }; return H; };
test('every moment of every act can be drawn, the hands stay within reach, and it stays light', () => {
  for (const k of KINDS) for (const side of [1, -1]) { const S = begin(k), F = { l: [0, 0, 0], r: [0, 0, 0], top: 0.9 }, M = {}; let most = 0, t = 0; while (!S.done && t < 90) { push(S, 0.04); tick(S, DT); t += DT; const L = heap(), W = heap(); paint(k, S, { L, W, F, side, t, M, dt: DT, low: true, pot: [-side * 0.31, 0.62], sink: [side * -0.24, 0.5] }); most = Math.max(most, L.tris + W.tris); for (const h of [F.l, F.r]) { assert.ok(h.every(Number.isFinite)); assert.ok(Math.hypot(h[0], h[1] - 1.2, h[2]) < 0.85, `${k} ${step(S).n} ${h}`); } } assert.ok(S.done); assert.ok(most < 24000, `${k}: ${most}`); }
  let all = 0; for (const k of KINDS) { const L = heap(), W = heap(); idle(k, L, W, { L, W, side: 1, t: 0, low: true, pot: [-0.3, 0.6], sink: [0, 0.5] }); all += L.tris + W.tris; } assert.ok(all < 26000, 'at rest ' + all);
  for (const n in THINGS) for (const left of [1, 0.6, 0.12, 0]) { const L = heap(), W = heap(); thing(n, L, W, 0, 0, 0, 0.4, left, 3); assert.ok(L.tris + W.tris < 9000, n + (L.tris + W.tris)); assert.ok(WIDE[n]); }
});
test('the places are in the kitchen and behind the bar, and nobody stands in anybody', () => {
  const K = plan.KITCHEN.box, B = plan.BAR.behind, l = []; for (const k of KINDS) { assert.ok(LENS[k]); for (const P of PLACES[k]) { const inK = P.x > K[0] && P.x < K[2] && P.z > K[1] && P.z < K[3], inB = P.x > B[0] && P.x < B[2] && P.z > B[1] && P.z < B[3]; assert.ok(inK || inB, k); for (const q of l) assert.ok(Math.hypot(q.x - P.x, q.z - P.z) > 0.5, `${k} too near`); l.push(P); } }
  for (const k of ['fold', 'cut', 'noodles', 'wash']) assert.equal(PLACES[k].length, 2, 'side by side: ' + k); assert.equal(SHELF.length, 2);
});
test('texts in English and Chinese, a hint for every step you do yourself', () => {
  const en = texts('en'), zh = texts('zh'), both = k => { assert.ok(KEYS.includes(k), k); const v = [en(k), zh(k)]; assert.ok(v?.[0] && v?.[1], k); assert.match(v[1], /[\u4e00-\u9fff]/, k); }; for (const k of KINDS) { both('act.' + k); both(`act.${k}.how`); for (const s of ACTS[k].steps) if (s.need) assert.ok(HINT[s.n], s.n); assert.ok(ACTS[k].thing in THINGS); } for (const n in THINGS) both('act.thing.' + n); for (const k of ['stop', 'give', 'pass', 'carry', 'carry.plates', 'thanks', 'plates.done']) both('act.' + k); assert.ok(ONCE.thanks && ONCE.done);
});
test('the kitchen game is gone: no orders, no clock, no score, no way in', () => {
  assert.equal(existsSync(new URL('../../web/sky/echo/kitchen', import.meta.url)), false); const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
  for (const f of ['echo/resto.js', 'main.js', 'texts.js', 'early.js', 'echo/resto_kitchen.js']) assert.doesNotMatch(read(f), /kitchen\/door|kitchen\/index|do\.cook/, f); assert.doesNotMatch(read('echo/acts/index.js') + read('echo/acts/rules.js'), /localStorage|removeItem|setInterval|Date\.now/); // what somebody once had stays where it is: nothing here writes or wipes
});
test('a guest can be served as soon as the waiter has done his work there, not only when he is back at the bar', () => {
  const food = { id: 'b1.5', kind: 'soup' }, plate = { id: 'b1.5', clear: true }, next = { id: 'b1.7', clear: true };
  assert.equal(attended([{ job: food, list: [food] }], 'b1.5'), true); assert.equal(attended([{ job: next, list: [next, plate] }], 'b1.5'), true); assert.equal(attended([{ job: food }], 'b1.5'), true);
  plate.done = true; assert.equal(attended([{ job: plate, list: [plate, next] }], 'b1.5'), false); assert.equal(attended([{ job: plate, list: [plate, next] }], 'b1.7'), true);
  assert.equal(attended([{ job: { bill: {} } }, { job: null, list: null }, {}], 'b1.5'), false); assert.equal(attended(undefined, 'b1.5'), false);
});
