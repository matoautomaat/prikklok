// Only Bellwater has the stone lion turtle (web/sky/echo/stone_turtles.js); every other land keeps turtles.js and its own pictures.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
const E = new URL('../../web/sky/echo/', import.meta.url), A = new URL('../../web/sky/assets/', import.meta.url), read = f => readFileSync(new URL(f, E), 'utf8');
const names = f => { const b = gunzipSync(readFileSync(new URL(f, A))), j = b.subarray(20, 20 + b.readUInt32LE(12)).toString(); return new Set(j.match(/"[ls][tbs]_[a-z_0-9]+"/g)); };
test('nobody but the ferry fetches the stone turtle, and only for Bellwater or behind the map', () => {
  for (const f of readdirSync(E).filter(f => f.endsWith('.js') && !f.startsWith('stone_'))) { const s = read(f); if (f !== 'travel.js') assert.ok(!/['"/]stone_(turtles|body)\.js['"]/.test(s), f); }
  const s = read('travel.js'); assert.equal(s.split("import('./stone_turtles.js')").length, 2); assert.ok(!/^import .*stone_/m.test(s)); assert.ok(s.includes("if (here === 'bellwater') stony();") && s.includes("here === 'bellwater' && await stony() || T"));
});
test('the usual turtles know nothing of the stone one, and no name is in both packs', () => {
  for (const f of ['turtles.js', 'turtle_body.js', 'homeshell.js']) assert.ok(!/stone_|turtle_looks/.test(read(f)), f);
  for (const p of ['turtle', 'shellnear', 'lionturtle']) { const a = names(p + '.pack'), b = names('stone_' + p + '.pack'); assert.ok(a.size && b.size, p); for (const n of b) assert.ok(!a.has(n), n); }
});
