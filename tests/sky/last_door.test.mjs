// The old door of The Hundred Wicks: only for who still has a run lying there, and gone when that run is over.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lastDoor } from '../../web/sky/echo/cards/last.js';
test('without a run there is no door, and nothing of it is loaded', async () => {
  const lights = [], D = lastDoor({ store: { state: { wicks: { run: null } } } }, {}, lights); for (let i = 0; i < 5; i++) D.update(1, i); await new Promise(r => setTimeout(r, 50));
  assert.equal(D.near, null); assert.equal(D.busy, false); assert.equal(D.room, null); assert.deepEqual(D.AT, []); assert.equal(lights.length, 0); D.leave(); D.dispose();
  assert.ok(!/from '[^']*cards\/door\.js'/.test(readFileSync(new URL('../../web/sky/echo/castle.js', import.meta.url), 'utf8')));
});
