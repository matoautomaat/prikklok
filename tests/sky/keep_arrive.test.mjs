// A yard of the demon castle fights as a whole, also when you stand in it while they still climb up.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { createArrive, WAIT } from '../../web/sky/echo/keep/arrive.js';
const home = { id: 'dc10' }, one = (more = {}) => ({ wild: { demon: true }, home, here: true, B: {}, come: 0, fade: 1, ...more });

test('the first waits while another climbs up, fades in or has no body yet', () => {
  for (const q of [{ come: .4 }, { fade: .1 }, { B: null }]) { const A = createArrive(), a = one(), b = one(q); assert.equal(A.up(a, [a, b], 10), false); Object.assign(b, one()); assert.equal(A.up(a, [a, b], 11), true); }
});
test('it never waits longer than a few seconds, and then again for the next group', () => {
  const A = createArrive(), a = one(), b = one({ B: null }); assert.equal(A.up(a, [a, b], 10), false); assert.equal(A.up(a, [a, b], 10 + WAIT), true);
  assert.equal(A.up(a, [a], 20), true); assert.equal(A.up(a, [a, b], 30), false);
});
test('who left, fell or fights already does not hold it up; nor does another yard; other animals never wait', () => {
  const a = one(); for (const q of [{ here: false, B: null }, { bye: true, fade: 0 }, { inCombat: true, fade: 0 }, { won: true, B: null }, { home: { id: 'dc2' }, B: null }]) assert.equal(createArrive().up(a, [a, one(q)], 5), true);
  const w = one({ wild: {} }); assert.equal(createArrive().up(w, [w, one({ B: null })], 5), true);
});
