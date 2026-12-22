// CHEN'S GARDEN: the rules of what you can do there (timing and scores), and how loud what is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAT, PLATE, newMeal, onBeat, bite, MAT, newBounce, tapBounce, stepBounce, toMat, ROPE, newSwing, pushSwing, stepSwing, letGo, PONG, newPong, stepPong, HOOP, reachOf, shot, DISHES } from '../../web/sky/echo/resto_play.js';
import { levels, piece, all } from '../../web/sky/echo/resto_sound.js';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';
import { ICONS } from '../../web/sky/icons.js';
import { texts } from '../../web/sky/texts.js';
import { readFileSync } from 'node:fs';

const DT = 1 / 60;

test('eating: every tap is a bite, on the beat it is a bigger one, and tapping like mad does not help', () => {
  assert.ok(onBeat(BEAT * 3) < 1e-9 && Math.abs(onBeat(BEAT * 2.5) - BEAT / 2) < 1e-9);
  const m = newMeal('rice'); let taps = 0; for (let i = 1; m.left > 0; i++) { m.t = i * BEAT; assert.equal(bite(m), 2 > m.left + 2 ? 1 : 2); taps++; } assert.equal(taps, Math.ceil(PLATE / 2)); assert.equal(m.good, taps); assert.equal(bite(m), 0, 'the plate is empty');
  const n = newMeal('rice'); let bites = 0, t = 0; for (; n.left > 0; t += DT) { n.t = t; if (bite(n)) bites++; } assert.ok(t > 1.4, 'a plate takes a moment, whatever you do: ' + t); assert.ok(bites <= PLATE);
});

function jump(when, secs) { const b = newBounce(), seen = []; let top = 0; for (let t = 0; t < secs; t += DT) { if (when != null && b.air && toMat(b) < DT && b.v < 0) b.want = b.t + when; if (b.want && b.t >= b.want) { tapBounce(b); b.want = 0; } const e = stepBounce(b, DT); if (e) seen.push(e); top = Math.max(top, b.y); } return { b, seen, top }; }
test('trampoline: well timed goes higher, up to a limit; without a tap it dies down, and the end is soft', () => {
  const good = jump(0.06, 24), none = jump(null, 14); assert.ok(good.seen.includes('best')); assert.ok(good.top > 2.2 && good.top <= MAT.high + 0.05, 'top ' + good.top); assert.ok(good.b.row > 4);
  assert.ok(none.b.h <= MAT.low + 0.01 && !none.seen.includes('best')); const b = newBounce(); b.h = 2.5; b.v = 7; b.end = true; let e = null, t = 0; for (; e !== 'end' && t < 5; t += DT) e = stepBounce(b, DT); assert.equal(e, 'end'); assert.equal(b.y, 0);
});

test('swing: pushes at the bottom build it up, never over the top; without them it comes to rest', () => {
  const L = 1.75, s = newSwing(); let far = 0; for (let t = 0, was = s.a; t < 40; t += DT) { stepSwing(s, DT, L); if (Math.sign(was) !== Math.sign(s.a)) pushSwing(s); was = s.a; far = Math.max(far, Math.abs(s.a)); } assert.ok(far > 0.7 && far < 1.2, 'far ' + far);
  assert.equal(pushSwing({ a: 0.9, w: 1 }), 0, 'at the top a push does nothing'); const q = letGo({ a: 0.4, w: 2 }, L); assert.ok(q.f > 2.5 && q.up > 3);
  for (let t = 0; t < 90; t += DT) stepSwing(s, DT, L); assert.ok(Math.abs(s.a) < 0.12, 'rest ' + s.a); const k = newSwing(); for (let t = 0; t < 25; t += DT) stepSwing(k, DT, L, k.w > 0 ? 1 : -1); assert.ok(Math.abs(k.a) + Math.abs(k.w) > 0.4, 'the stick works too'); assert.ok(ROPE.most < 1);
});

const match = (err, seed = 1) => { let r = seed; const roll = () => (r = (r * 16807) % 2147483647) / 2147483647, g = newPong(), seen = []; for (let i = 0; i < 60 * 240 && g.phase !== 'end'; i++) { const tap = err != null && g.phase === 'here' && g.t + DT >= g.T + err && !g.tapped; if (tap) g.tapped = true; const e = stepPong(g, DT, tap, roll); if (e) { seen.push(e); if (e === 'back' || e === 'serve') g.tapped = false; } } return { g, seen }; };
test('table tennis: first to five; in time wins, asleep loses, and it is always over', () => {
  let won = 0; for (let k = 1; k <= 20; k++) { const { g, seen } = match(0, k * 77); assert.equal(g.phase, 'end'); assert.equal(Math.max(g.a, g.b), PONG.to); won += g.a > g.b; assert.ok(seen.includes('smash')); } assert.equal(won, 20);
  assert.equal(match(null).g.b, PONG.to); assert.equal(match(null).g.a, 0); let some = 0; for (let k = 1; k <= 20; k++) { const { g } = match(0.15, k * 31); some += g.a > g.b; } assert.ok(some >= 15, 'a little late is fine too: ' + some);
  const g = newPong(); for (let i = 0; i < 70; i++) stepPong(g, DT, false); assert.equal(g.phase, 'here'); g.t = g.T * 0.6; assert.equal(stepPong(g, DT, true), 'air'); g.t = g.T; assert.equal(stepPong(g, DT, true), null, 'who swung too soon needs a moment');
});

test('basket: let go when the rings meet', () => {
  assert.equal(reachOf(HOOP.round), 1); assert.equal(reachOf(0), 0); assert.ok(Math.abs(reachOf(HOOP.round * 1.5) - 0.5) < 1e-9); assert.deepEqual(shot(1), { in: true, clean: true, off: 0 }); assert.equal(shot(0.85, () => 0.1).in, true); assert.equal(shot(0.85, () => 0.9).in, false); assert.equal(shot(0.4).in, false);
});

test('the piece indoors: every bar is full, only five tones', () => {
  const { TUNE, UNDER, HARP } = piece(); assert.equal(TUNE.length, UNDER.length); for (const b of TUNE) { assert.equal(b.reduce((n, q) => n + q[1], 0), 8); for (const [m] of b) assert.ok(!m || [2, 4, 6, 9, 11].includes(m % 12), 'tone ' + m); } for (const k of UNDER) assert.equal(HARP[k].length, 8);
});

test('every sound is whole: no hole, no blow-up', () => {
  for (const [k, b] of all()) { let top = 0; for (const v of b) { assert.ok(Number.isFinite(v), k); top = Math.max(top, Math.abs(v)); } assert.ok(top > 0.05 && top < 8, k + ' ' + top); }
});

test('how loud: people indoors, water at the pond, nothing far away', () => {
  const at = (x, z) => levels(plan, yard, x, z, plan.inRoom(x, z)), bar = at(-7, -2), pond = at((yard.POND.box[0] + yard.POND.box[2]) / 2, yard.POND.box[3] + 1), gone = at(80, 90); assert.ok(bar.inn && bar.talk > 0.5 && bar.music === 1); assert.ok(pond.water > 0.6 && !pond.inn && pond.talk < 0.1); assert.equal(gone.away, 0); assert.equal(gone.talk + gone.water + gone.kitchen + gone.terrace, 0);
});

test('every word and every picture is there, in both languages', () => {
  const src = readFileSync(new URL('../../web/sky/echo/resto_play.js', import.meta.url), 'utf8'), nl = texts('nl'), zh = texts('zh'), keys = new Set([...src.matchAll(/(?:word|once)\('(\w+)'/g)].map(m => m[1])); for (const m of src.matchAll(/spot\('(\w+)'/g)) keys.add(m[1]); for (const k of ['up', 'stop', 'won', 'lost']) keys.add(k);
  for (const k of keys) assert.ok(nl.has('resto.' + k) && zh('resto.' + k) !== nl('resto.' + k) || k === 'score', k); for (const m of src.matchAll(/(?:word|once)\('\w+', ?(?:[^)]*, ?)?'(\w+)'\)/g)) assert.ok(ICONS.includes(m[1]), m[1]); for (const k in DISHES) assert.equal(DISHES[k].length, 2);
});
