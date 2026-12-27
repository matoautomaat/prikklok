import { test } from 'node:test'; import assert from 'node:assert/strict';
import { beyond, short, whyLost } from '../../web/sky/combat/beyond.js'; import { GIANTS } from '../../web/sky/echo/rules/giants.js';
const en = (a, b) => a, zh = (a, b) => b;
test('who is far above you is marked, and after a loss you hear why; a fair fight only gets the usual word', () => {
  assert.deepEqual([20, 24, 25, 27, 28, 47].map(l => beyond(l, 20)), [0, 0, 1, 1, 2, 2]); assert.equal(beyond(30, undefined), 0);
  assert.match(whyLost([{ level: 30 }], 20, en), /30.*20/); assert.match(whyLost([{ level: 12 }, { level: 47 }], 20, zh), /47.*20/); assert.equal(whyLost([{ level: 22 }], 20, en), null); assert.equal(whyLost([{ level: 90, dummy: true }], 20, en), null); assert.equal(whyLost([], 20, en), null);
});
test('on the narrow bar a giant has a short name, so its level fits behind it', () => {
  for (const g of GIANTS) for (const n of g.name || []) assert.ok(short(n).length > 0 && short(n).length <= 22, short(n)); assert.equal(short('Ozmarel, the Wax Magistrate'), 'Ozmarel');
});
