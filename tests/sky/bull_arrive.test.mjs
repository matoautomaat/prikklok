// The Horned Kingdom on the lightest setting: its far streets come one at a time (echo/bull/houses.js).     node --test tests/sky/bull_arrive.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { nextOf } from '../../web/sky/echo/bull/houses.js';
const piece = (x, z) => ({ o: { geometry: { userData: {} } }, at: [[x, z]] }), me = { x: 0, z: 0 };
test('a far street waits until the one before it has its simpler form, or a moment has passed', () => {
  const q = [piece(80, 0), piece(90, 0)], last = piece(70, 0).o;
  assert.equal(nextOf([], null, 9, 0, me), -1); assert.equal(nextOf(q, null, 0, 0, me), 0, 'the first one comes at once');
  assert.equal(nextOf(q, last, 1, .5, me), -1); last.geometry.userData.lite = { forms: [] }; assert.equal(nextOf(q, last, 1, .5, me), -1, 'asked for, not there yet');
  last.geometry.userData.lite = { forms: [{}] }; assert.equal(nextOf(q, last, 1, .5, me), 0); assert.equal(nextOf(q, piece(70, 0).o, 9, .5, me), 0, 'a street behind you never gets one: then after a moment');
});
test('the street you walk into does not wait, whatever its turn is', () => { const q = [piece(80, 0), piece(-60, 0)]; assert.equal(nextOf(q, piece(70, 0).o, 1, .9, { x: -30, z: 0 }), 1); });
test('all of them come, and in a few seconds', () => { const q = Array.from({ length: 16 }, (_, i) => piece(100 + i, 0)); let t = 0, since = 0, last = null; for (; q.length && t < 60; t += 1 / 30) { const i = nextOf(q, last, t, since, me); if (i >= 0) { last = q.splice(i, 1)[0].o; since = t; } } assert.ok(!q.length && t < 26, t.toFixed(1)); });
