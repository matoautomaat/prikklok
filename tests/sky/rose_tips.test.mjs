// The haunted house quest tells you what to do and how (the owner, 1-1: "too complicated, add more tips"): every part has its own line, the three small puzzles behind the
// thorns too, a tip comes when you reach a part and again when you stand still, and never while somebody talks or fights.
import test from 'node:test';
import assert from 'node:assert/strict';
import { questOf, questAt as plainly } from '../../web/sky/echo/rules/quests.js';
import { questAt, darkIn, rooms } from '../../web/sky/echo/quest_ask.js';
import { FIRST, STILL, TIPS, createTips, nextOf } from '../../web/sky/echo/rose/tips.js'; import { TALE } from '../../web/sky/echo/rules/tales.js';
const T = 1e12, c = tales => ({ s: { started: true, tales }, now: T, told: () => false, areas: [], level: 20, land: 'haunt' }), now = tales => { const v = questAt(questOf('rose'), c(tales)); return v.steps[v.n]; };
const R = o => ({ thorn: 3, rose: { n: 0, s: 0, c: 0, m: 0, t0: 1, d0: 0, until: 0, base: 0, ...o } });
const PARTS = [{}, { thorn: 1 }, { thorn: 2 }, R({}), R({ s: 1 }), R({ s: 1, m: 1 }), R({ s: 2 }), R({ s: 2, c: 5 }), R({ s: 3, c: 31 }), R({ s: 4, c: 31 }), R({ s: 5, c: 31 })];
test('every part says something else, in both languages, and short enough for the line', () => {
  const said = PARTS.map(q => now(q)); for (const k of [0, 1]) assert.equal(new Set(said.map(s => s.text[k])).size, PARTS.length); for (const s of said) { assert.ok(s.text[0].length <= 50, s.text[0]); assert.ok(s.text[1].length <= 20, s.text[1]); assert.equal(s.sub.length, 2); assert.match(s.sub[1], /[\u4e00-\u9fff]/); }
  assert.match(now({ thorn: 2 }).text[0], /rosebud/); assert.match(now(R({ s: 2, c: 5 })).text[0], /2 of 5/); assert.match(now(R({ s: 2, c: 5 })).sub[0], /dining room, music room, kitchen/);
});
test('only the words change: the step, what is done and the other stories stay', () => {
  for (const q of PARTS) { const a = plainly(questOf('rose'), c(q)), b = questAt(questOf('rose'), c(q)); assert.equal(b.n, a.n); assert.equal(b.mark, a.mark); assert.deepEqual(b.steps.map(s => [s.id, s.done, s.now]), a.steps.map(s => [s.id, s.done, s.now])); }
  const day = R({ n: 1, until: T + 9e6 }); assert.deepEqual(questAt(questOf('rose'), c(day)), plainly(questOf('rose'), c(day))); assert.deepEqual(darkIn(31), []); assert.equal(rooms(30)[0], 'hall');
});
test('a tip: when you come, again when nothing happens, not while you go on, not far away, not in a talk or a fight', () => {
  const said = [], me = { x: 0, z: 0 }; let s = { k: 'candles', did: 0, bits: 3 }; const P = createTips({ X: { me, ui: { say: m => said.push(m) } }, word: l => l[0], stage: () => s }), run = (sec, quiet = false) => { for (let i = 0; i < sec * 10; i++) P.update(.1, quiet); return said.length; };
  assert.equal(run(FIRST - 1), 0); assert.equal(run(2), 1); assert.match(said[0], /library, music room, kitchen/); assert.equal(run(STILL - 3), 1); s = { ...s, did: 7, bits: 7 }; assert.equal(run(STILL - 1), 1, 'another candle: you know how'); assert.equal(run(2), 2);
  assert.equal(run(90, true), 2); s = { k: 'stay', at: { x: 30, z: 0 }, r: 12 }; assert.equal(run(90), 2); me.x = 25; assert.equal(run(FIRST + 1), 3); s = null; assert.equal(run(90), 3);
  for (const k in TIPS) { assert.equal(TIPS[k].length, 2); assert.ok(TIPS[k][0].length <= 96, k); }
});
test('the marker of the first three puzzles always stands on the next root, clock or rosebud, never nowhere', () => {
  const at = [54, -26]; for (const q of TALE.thorn.steps) { const L = q.points ?? q.parts ?? q.spots; assert.ok(L.length, q.kind); for (let i = 0; i < L.length; i++) { const a = nextOf(q, q.kind === 'route' ? { state: L.slice(0, i) } : { state: [], next: i }); assert.equal(a.length, 3); for (const v of a) assert.ok(Number.isFinite(v), q.kind + i); assert.ok(Math.hypot(a[0] - at[0], a[1] - at[1]) < 16, `${q.kind} ${i}: ${a}`); } for (const p of [null, undefined, {}, { next: -1 }]) assert.ok(Number.isFinite(nextOf(q, p)[0])); }
  const r = TALE.thorn.steps[0]; assert.deepEqual(nextOf(r, { state: [0, 1] }), [...r.points[2], r.tops[2]]); assert.equal(nextOf(r, { state: r.points }), null); assert.equal(nextOf(null, null), null);
});
