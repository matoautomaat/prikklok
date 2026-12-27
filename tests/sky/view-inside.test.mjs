// A big animal and the lens: thin while the lens is inside it, whole from a step away, and small ones always whole.
import test from 'node:test';
import assert from 'node:assert/strict';
import { thinFor, SEEN } from '../../web/sky/combat/view_inside.js';
const cow = { h: 2.7, r: .68 }, at = { x: 3, y: 1, z: -2 };
test('inside it: a thin shape, but never gone', () => assert.equal(thinFor(at, cow, { x: 3.2, y: 2.4, z: -2 }), SEEN));
test('from a step away, over its head or under the ground: whole', () => { for (const eye of [{ x: 5, y: 2.4, z: -2 }, { x: 3, y: 5.5, z: -2 }, { x: 3, y: .4, z: -2 }]) assert.equal(thinFor(at, cow, eye), 1); });
test('it goes softly from one to the other', () => { let was = SEEN; for (let d = .5; d < 2; d += .05) { const k = thinFor(at, cow, { x: 3 + d, y: 2, z: -2 }); assert.ok(k >= was && k - was < .12, `${d}: ${was} -> ${k}`); was = k; } assert.equal(was, 1); });
test('a small one never turns thin', () => assert.equal(thinFor(at, { h: 1.2, r: .4 }, { x: 3, y: 1.5, z: -2 }), 1));
