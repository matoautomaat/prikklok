// While you sit at a table no animal stands before you or your plate: yours walks aside, one of a friend goes thin.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { hides } from '../../web/sky/echo/seat_clear.js';
const S = { x: 0, y: 0, z: 0, px: 0, pz: 0.47 }, eye = { x: 1.8, y: 2, z: 1.6 }, at = (x, z, h = 1, r = 0.4) => hides(S, eye, { x, y: 0, z, r, h });
test('what stands between the lens and you, or on your own chair, hides you', () => { assert.ok(at(0.7, 0.62, 1.5) > 0.9); assert.ok(at(0, 0) > 0.9); assert.ok(at(0.4, 0.8) > 0.9, 'before the plate'); });
test('beside you, behind you, behind the lens and far away it hides nothing', () => { for (const [x, z] of [[-1.2, -1], [1.4, -1.2], [-1.3, 1.6], [3, 2.7], [9, 9]]) assert.equal(at(x, z), 0, x + ' ' + z); });
test('a small one near the lens is looked over, a tall one is not', () => { assert.equal(at(1.3, 1.15, 0.5), 0); assert.ok(at(1.3, 1.15, 2.2) > 0.9); });
test('nobody sits: nothing hides', () => assert.equal(hides(null, eye, { x: 0, y: 0, z: 0, r: 1, h: 2 }), 0));
