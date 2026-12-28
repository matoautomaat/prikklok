// A friend who has just come into the land and has not walked yet: his animals stand behind and beside him, never in him (web/sky/echo/mates_walk.js).
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWalk } from '../../web/sky/echo/mates_walk.js';
const body = () => ({ root: { visible: true }, at: null, fade() {}, walk() {}, lookAt() {}, do() {}, place(x, y, z) { this.at = [x, y, z]; } });
function play(moves, yaw = .7) {
  const made = [], beasts = { ready: () => true, make: () => { const b = body(); made.push(b); return b; }, free() {} };
  const w = { scene: { add() {}, remove() {} }, camera: { position: { x: 50, y: 5, z: 50 } } }, W = createWalk({ C: { near: () => [] }, w, beasts: () => beasts });
  const F = { x: 3, y: 0, z: -4, o: { yaw }, c: { root: { visible: true } }, P: { id: 'b', mates: [{ species: 'dakko', stage: 1, hue: 0 }, { species: 'porsela', stage: 1, hue: 0 }] } };
  for (const [vx, vz, s] of moves) for (let t = 0; t < s; t += 1 / 30) { F.x += vx / 30; F.z += vz / 30; W.update([{ F, n: 2 }], 1 / 30, false); }
  return { F, made };
}
const off = ({ F, made }) => made.map(b => Math.hypot(b.at[0] - F.x, b.at[2] - F.z));
test('he came and stands still: his animals stand clear of him', () => { for (const yaw of [0, .7, 2, -2.6]) for (const d of off(play([[0, 0, 4]], yaw))) assert.ok(d > 1.4, 'only ' + d.toFixed(2) + ' m away'); });
test('he walks and stops: still clear of him', () => { for (const s of [.5, 1, 2.5, 4]) for (const d of off(play([[0, 0, 1], [0, 3, s], [0, 0, 4]]))) assert.ok(d > 1, 'only ' + d.toFixed(2) + ' m away'); });
