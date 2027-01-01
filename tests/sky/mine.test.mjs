// What the browser keeps of one player, on a phone with two of them (echo/mine.js).   node --test tests/sky/mine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mine, mineIs } from '../../web/sky/echo/mine.js';
import { createRespawn } from '../../web/sky/echo/respawn.js';
import { forgetRests, restOf, wonAt } from '../../web/sky/combat/giant_rest.js';

const box = o => { const M = new Map(Object.entries(o)); return { M, getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, String(v)), removeItem: k => M.delete(k) }; };
test('a colleague takes over what was kept under the old name, once; a guest on the same phone neither sees nor takes it', () => {
  const B = box({ 'echo.giants': JSON.stringify([['nian', 1e6]]), 'echo.fell': '[]', 'echo.yards': '[]' }); globalThis.window = { localStorage: B }; try {
    mineIs('guest', false); forgetRests(); assert.equal(restOf('nian', 1e6 + 1000), 0); wonAt('krakel', 1e6); assert.ok(B.M.has('echo.giants.guest')); assert.ok(B.M.has('echo.giants'), 'still there for the colleague');
    mineIs('staff'); /* the page is not loaded again */ assert.ok(restOf('nian', 1e6 + 1000) > 0); assert.equal(restOf('krakel', 1e6 + 1000), 0); assert.ok(!B.M.has('echo.giants')); forgetRests(); assert.ok(restOf('nian', 1e6 + 1000) > 0, 'and it stays');
    mineIs('other'); forgetRests(); assert.equal(restOf('nian', 1e6 + 1000), 0);
    const w = { home: 'h', slot: 0, id: 'h.0.1', species: 'mosso' }; mineIs('staff'); createRespawn({ now: () => 1e6, memory: mine(B) }).fell(w); assert.ok(createRespawn({ now: () => 1e6, memory: mine(B) }).left(w) > 0); mineIs('guest', false); assert.equal(createRespawn({ now: () => 1e6, memory: mine(B) }).left(w), null);
  } finally { mineIs(''); forgetRests(); delete globalThis.window; }
});
