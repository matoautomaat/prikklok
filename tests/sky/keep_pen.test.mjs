// The group of a yard stays on it, so a fight begins with all of them: around dc5 the floor of the hall goes on, and who had walked off made the service refuse the whole group.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { pen } from '../../web/sky/echo/keep/foes.js';
import { YARDS } from '../../web/sky/echo/rules/keep_places.js';

test('who walks off its yard stays at the edge, where a fight may begin, and does not go on wanting to leave', () => {
  for (const q of YARDS) for (const [dx, dz] of [[12, 0], [-8, 11], [0, -9], [6, 6]]) {
    const b = { x: q.x + dx, z: q.z + dz, going: true, gx: q.x + dx * 2, gz: q.z + dz * 2, J: { on: false } }; pen(b, q);
    assert.ok(Math.hypot(b.x - q.x, b.z - q.z) <= q.half + 2, q.id); assert.ok(Math.hypot(b.gx - q.x, b.gz - q.z) <= q.half + 2, q.id); // half + 2: combat/profile_open.js
  }
});
test('who stands on it is left alone, and nobody is pulled out of the air', () => {
  const q = YARDS.find(y => y.id === 'dc5'), b = { x: q.x + 2, z: q.z - 3, going: true, gx: q.x, gz: q.z, J: { on: false } }, was = { ...b }; pen(b, q); assert.deepEqual(b, was);
  const j = { x: q.x + 9, z: q.z, J: { on: true } }; pen(j, q); assert.equal(j.x, q.x + 9);
});
