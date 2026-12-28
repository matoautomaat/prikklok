// A big animal and the lens: thin while the lens is inside it, whole from a step away, and small ones always whole.
import test from 'node:test';
import assert from 'node:assert/strict';
import { thinFor, SEEN } from '../../web/sky/combat/view_inside.js';
const cow = { h: 2.7, r: .68 }, at = { x: 3, y: 1, z: -2 };
test('inside it: a thin shape, but never gone', () => assert.equal(thinFor(at, cow, { x: 3.2, y: 2.4, z: -2 }), SEEN));
test('from a step away, over its head or under the ground: whole', () => { for (const eye of [{ x: 5, y: 2.4, z: -2 }, { x: 3, y: 5.5, z: -2 }, { x: 3, y: .4, z: -2 }]) assert.equal(thinFor(at, cow, eye), 1); });
test('it goes softly from one to the other', () => { let was = SEEN; for (let d = .5; d < 2; d += .05) { const k = thinFor(at, cow, { x: 3 + d, y: 2, z: -2 }); assert.ok(k >= was && k - was < .12, `${d}: ${was} -> ${k}`); was = k; } assert.equal(was, 1); });
test('a small one never turns thin', () => assert.equal(thinFor(at, { h: 1.2, r: .4 }, { x: 3, y: 1.5, z: -2 }), 1));
test('between the lens and you: thin, wherever it stands on the way', () => {
  const eye = { x: 0, y: 3.6, z: -6.2 }, me = { x: 0, y: 0, z: 0 }, guard = { h: 3.3, r: .84 };
  for (const z of [-4, -2.5, -1.4]) { assert.ok(Math.abs(thinFor({ x: 0, y: 0, z }, guard, eye, me) - SEEN) < 1e-9, `at ${z}`); assert.equal(thinFor({ x: 0, y: 0, z }, guard, eye), 1, 'nobody to look at: whole'); }
  for (const [x, z] of [[2, -2.5], [-1.6, -1], [0, 1.4], [1.3, 0], [0, 3]]) assert.equal(thinFor({ x, y: 0, z }, guard, eye, me), 1, `beside or behind you it is whole: ${x} ${z}`);
  assert.equal(thinFor({ x: 0, y: -6, z: -2.5 }, guard, eye, me), 1, 'on a floor below'); assert.equal(thinFor({ x: 0, y: 5, z: -2.5 }, guard, eye, me), 1, 'on a floor above');
  assert.equal(thinFor({ x: 0, y: 0, z: -2.5 }, { h: 1.2, r: .4 }, eye, me), 1, 'a small one');
});
test('it walks past before you without a jump', () => { const eye = { x: 0, y: 3.6, z: -6.2 }, me = { x: 0, y: 0, z: 0 }, B = { h: 3.3, r: .84 }; for (const to of [t => ({ x: t, y: 0, z: -2.5 }), t => ({ x: .2, y: 0, z: t - 3.6 })]) { let was = null; for (let t = -3; t <= 3; t += .05) { const k = thinFor(to(t), B, eye, me); if (was !== null) assert.ok(Math.abs(k - was) < .2, `${t}: ${was} -> ${k}`); was = k; } } });
