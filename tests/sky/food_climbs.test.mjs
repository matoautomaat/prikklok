// WOLKENTUIN: the food for the animals on the castle, by the real rules of sim.js: you get to each dish from below, and down again. The mountain: peak.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, C, W, p, I, step, place, run, walk, indoors } from './castle_walker.mjs';
import { F0, DZ } from '../../web/sky/places/castle.js';

const D = C.finds.filter(f => f.kind === 'dish'), near = {}, real = W.step.bind(W); // how close anybody came who was still alive; a find is yours within 1.5 m
W.step = a => { real(a); if (!(p.dead > 0)) for (const d of D) near[d.id] = Math.min(near[d.id] ?? 99, Math.hypot(p.x - d.x, p.y - d.y, p.z - d.z)); };
const isle = { x: 0, y: F0, z: DZ + 2 }; // where the climb ends; from there the rooms are a walk

test('every dish of the castle lies on the climb, on a way aside or in a room you walk to', () => {
  assert.equal(D.length, 6); assert.equal(walk(C.way, null, 0, true).stop, null); for (const o of C.side) assert.equal(walk(o.way, o.from, 0, true).stop, null, o.name);
  const inside = indoors(isle, D.map(d => ({ id: d.id, x: d.x, y: d.y, z: d.z }))); for (const d of D) assert.ok(near[d.id] < 1.2 || inside.find(q => q.id === d.id).d < 1.2, `${d.id}: ${near[d.id]?.toFixed(1)} m`);
});
test('and from each you come down again, on your feet', () => {
  for (const d of D) {
    let ok = false; for (let a = 0; a < 8 && !ok; a++) { place(d.x, d.y + 0.1, d.z); for (let t = 0; t < 25 && !ok; t += DT) { run(Math.sin(a * Math.PI / 4), Math.cos(a * Math.PI / 4)); I.jump = t % 1.5 < 0.2; step(); if (p.dead > 0) break; ok = !!p.ground && p.y < 1.5; } }
    if (!ok) ok = indoors(d, [{ id: 'isle', ...isle }])[0].d < 1.2; // out of the rooms to the grass before the castle; from there you fall softly (castle.test.mjs)
    assert.ok(ok, d.id);
  }
});
