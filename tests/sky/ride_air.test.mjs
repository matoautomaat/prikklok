// WOLKENTUIN: every animal that carries you has a jump and a way of gliding of its own (echo/ride_air.js). node --test tests/sky/ride_air.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { RIDES } from '../../web/sky/echo/rules/grow.js';
import { seatOf } from '../../web/sky/echo/ride_seat.js';
import { AIR, airOf, createAir } from '../../web/sky/echo/ride_air.js';
import { CH } from '../../web/sky/echo/beasts/_move.js';

const KINDS = Object.keys(RIDES), I = Object.fromEntries(CH.map((k, i) => [k, i]));
// one jump and one glide, as ride_move.js tells it, and what the body adds to itself every picture
function play(kind, turn = 0) {
  const A = createAir(), S = { on: 1, air: 0, glide: 0, vy: 0, press: 0, turn }, rows = [], DT = 1 / 60; A.set(kind);
  const run = (n, f) => { for (let i = 0; i < n; i++) { f?.(i); const a = new Float32Array(CH.length); A.touch(a, S, DT); rows.push(a); } };
  run(10); S.air = 1; S.vy = 10; run(45, () => { S.vy -= 27 * DT; }); S.air = 0; S.vy = 0; A.landed(1); run(40); S.air = S.glide = 1; S.vy = -2; run(200); return rows;
}
test('every animal that carries you has a line of its own, and nobody else has one', () => { assert.deepEqual(Object.keys(AIR).sort(), [...KINDS].sort()); });
test('no two of them jump, or glide, the same way', () => {
  const pose = (k, l) => JSON.stringify(l.map(n => airOf(k).P[n]).concat(l.map(n => airOf(k).air[n])));
  for (const l of [['leap', 'tuck', 'reach', 'rise', 'top', 'fall'], ['hang', 'glide']]) assert.equal(new Set(KINDS.map(k => pose(k, l) + JSON.stringify([airOf(k).beat, airOf(k).wave, airOf(k).push]))).size, KINDS.length);
});
test('a heavy one bends deeper and comes up slower than a light one', () => { for (const a of ['mosso', 'geodor', 'trommo']) for (const b of ['lumi', 'vonkel', 'vliero', 'tingel']) { assert.ok(airOf(a).push > airOf(b).push, `${a} ${b}`); assert.ok(airOf(a).quick < airOf(b).quick, `${a} ${b}`); } });
test('what floats flies with you, and lies over in a bend', () => { for (const k of KINDS) if (seatOf(k).hover) { assert.ok(airOf(k).fly && airOf(k).bank > 0, k); const l = play(k, 3).at(-1)[I.lean], r = play(k, -3).at(-1)[I.lean]; assert.ok(Math.abs(l - r) > airOf(k).bank, k); } });
test('it is smooth, it ends, and on the ground nothing of it is left', () => {
  for (const k of KINDS) { const R = play(k); for (let i = 1; i < R.length; i++) R[i].forEach((v, j) => { assert.ok(Number.isFinite(v), k); const big = ['x', 'y', 'z', 'up', 'sq', 'wf', 'lid', 'wide', 'open'].includes(CH[j]) || /^[fh][lr][xyz]$/.test(CH[j]); assert.ok(Math.abs(v - R[i - 1][j]) < (big ? 0.2 : 24), `${k} ${CH[j]} jumps ${(v - R[i - 1][j]).toFixed(2)} at ${i}`); });
    const A = createAir(), S = { on: 1, air: 0, glide: 0, vy: 0, press: 0, turn: 0 }; A.set(k); A.landed(1); let a; for (let i = 0; i < 90; i++) { a = new Float32Array(CH.length); A.touch(a, S, 1 / 60); } assert.ok(a.every(v => Math.abs(v) < 0.5), k + ' stands still again'); }
});
