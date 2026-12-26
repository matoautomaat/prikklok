// The pictures of worn things in the bag are the things themselves, each set its own.   node --test tests/sky/item_worn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../../web/sky/echo/rules/hero.js';
import { styleOf } from '../../web/sky/echo/helm.js';
import { wornShape } from '../../web/sky/echo/item_worn.js';

const worn = Object.keys(ITEMS).filter(id => ['helmet', 'chest', 'gloves', 'boots', 'cloak'].includes(ITEMS[id].slot));
test('every worn thing has a picture of its own shape, sound and light enough to paint', () => {
  assert.ok(worn.length >= 36); const seen = new Map();
  for (const id of worn) {
    assert.notEqual(styleOf(id), null, id); const s = wornShape(id, 0.4); assert.ok(s, id); assert.equal(s.position.length, s.color.length); assert.equal(s.position.length % 9, 0); assert.ok(s.own > 0 && s.own <= s.position.length, id);
    assert.ok(s.position.every(Number.isFinite) && s.color.every(v => v >= 0 && v < 4), id); assert.ok(s.position.length / 9 < 1900, `${id}: ${s.position.length / 9}`);
    const shape = `${s.own} ${Array.from(s.position.subarray(0, s.own), v => Math.round(v * 500)).join()}`, dye = Array.from(s.color.subarray(0, 90), v => Math.round(v * 100)).join(); for (const [k, other] of seen) if (ITEMS[k].slot === ITEMS[id].slot) assert.ok(other[0] !== shape && other[1] !== dye, `${id} looks as ${k}`); seen.set(id, [shape, dye]);
  }
});
test('what is not worn has no such picture', () => { for (const id of ['sword0', 'necklace3', 'ring1', 'artifact2', '__proto__', undefined]) assert.equal(wornShape(id), null); });
