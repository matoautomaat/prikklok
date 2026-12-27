// The great ship: you can board as soon as its picture is made, also when gather.js has joined some of its pieces (they then have an empty layer mask for good).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shown } from '../../web/sky/echo/berth.js';

test('the ship is ready when look.js no longer waits for it, whatever the layers of its pieces say', () => {
  const ship = { traverse(f) { f({ material: {}, layers: { mask: 0 } }); } }, waits = new Set([ship]), look = { isWaiting: g => waits.has(g) };
  assert.equal(shown(look, ship), false); waits.clear(); assert.equal(shown(look, ship), true, 'a joined piece does not hold it up'); assert.equal(shown({}, ship), true);
});
test('berth.js does not read layer masks', () => { assert.doesNotMatch(readFileSync(new URL('../../web/sky/echo/berth.js', import.meta.url), 'utf8'), /layers\.mask/); });
