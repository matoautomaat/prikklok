// The story of the snow leads through the Horned Gate, so nobody of level 36 to 38 may be stuck before it for good. Scripted players, not people: tools/horned-gate.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gate } from './tools/horned-gate.mjs';
const R = await gate({ n: 96, at: [36, 38, 41] }), of = (l, k) => R.find(r => r.level === l && r.kind === k), say = r => JSON.stringify(r);
test('who plays with care gets through at 36 and 38 within a few tries, always; at 41 nearly everybody at once', () => {
  for (const l of [36, 38]) for (const k of ['good', 'normal']) { const r = of(l, k); assert.equal(r.stuck, 0, say(r)); assert.ok(r.tries <= 4, say(r)); }
  for (const k of ['good', 'normal']) assert.ok(of(41, k).gate >= 90, say(of(41, k))); assert.ok(of(41, 'careless').gate >= 60, say(of(41, 'careless')));
});
test('it is still a gate: at 38 three guards beat an ordinary player now and then, and the two of the camp are easier', () => { const r = of(38, 'normal'); assert.ok(r.gate >= 30 && r.gate <= 95 /* 96 fights instead of 24: 90 % with the old normal attack, 92 % with the new one */, say(r)); assert.ok(r.camp > r.gate, say(r)); assert.ok(r.one > r.gate, say(r)); });
