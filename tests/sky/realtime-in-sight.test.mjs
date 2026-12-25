// Who steps out of the picture in a fight, and that you never do yourself; and the second animal of a group on an upright phone.
// node --test tests/sky/realtime-in-sight.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { inTheWay } from '../../web/sky/aside.js';

test('you yourself stay in the picture, however far ahead your opponent stands', () => {
  const me = { x: 0, y: 0, z: 0 }, eye = { x: 0, y: 4, z: -8 };
  for (const d of [1, 2, 3, 5, 8, 14]) for (const x of [-2, 0, 2]) for (const was of [false, true]) assert.equal(inTheWay({ ...me }, eye, me, { x, y: 0, z: d }, was), false, `${d} m, ${x}`);
  assert.equal(inTheWay({ x: .1, y: .8, z: .1 }, eye, me, { x: 0, y: 0, z: 5 }), false, 'also in a jump');
});
test('somebody else in that line does step out, also behind you', () => {
  const me = { x: 0, y: 0, z: 0 }, eye = { x: 0, y: 4, z: -8 }, foe = { x: 0, y: 0, z: 5 };
  assert.ok(inTheWay({ x: 0, y: 0, z: -3 }, eye, me, null)); assert.ok(inTheWay({ x: .2, y: 0, z: 2 }, eye, me, foe)); assert.ok(!inTheWay({ x: 4, y: 0, z: 2 }, eye, me, foe));
});
