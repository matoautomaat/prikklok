// The shell you walk through to the empress is only a picture: it must not stand before the lens in her fight (echo/peak_way.js, gateAway). node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { gateAway } from '../../web/sky/echo/peak_way.js';
import { GATE } from '../../web/sky/places/peak_way.js';
const g = { ...GATE, y: 0 }, c = Math.cos(g.yaw), s = Math.sin(g.yaw), at = (x, y, z) => ({ x: g.x + x * c + z * s, y, z: g.z - x * s + z * c }); // across it, and out of it towards who comes
test('it goes while the lens stands in it, and in a fight while it stands between the lens and you', () => {
  assert.ok(gateAway(g, at(0, 4, 0), at(0, 0, -6), false)); assert.ok(gateAway(g, at(1, 4, 5), at(0, 0, -6), true)); assert.ok(gateAway(g, at(-7, 6, 2), at(-5, 0, -8), true));
});
test('it stands for who walks up to it, for who has it behind the lens, and seen from the side', () => {
  assert.ok(!gateAway(g, at(0, 3, 12), at(0, 0, 7), false)); assert.ok(!gateAway(g, at(0, 3, 5), at(0, 0, -1), false)); assert.ok(!gateAway(g, at(0, 4, -6), at(0, 0, -14), true)); assert.ok(!gateAway(g, at(14, 4, 2), at(4, 0, -9), true)); assert.ok(!gateAway(g, at(0, 14, 1), at(0, 0, -9), true));
});
