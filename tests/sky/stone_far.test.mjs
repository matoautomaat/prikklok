// The small Bellwater turtle in the sky of the other lands is the stone one (web/sky/echo/stone_far.js): light, small to fetch, and the usual one stays when it does not come.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { stoneSky } from '../../web/sky/echo/stone_far.js';
const A = new URL('../../web/sky/', import.meta.url), file = f => readFileSync(new URL(f, A)), info = f => { const b = gunzipSync(file('assets/' + f)), n = b.readUInt32LE(12); return JSON.parse(b.subarray(20, 20 + n).toString()).nodes[0].extras.pieces; }, tris = l => l.reduce((s, p) => s + p[2] / 3, 0);

test('no more triangles than the usual one, two things to draw, 70 kB at most', () => {
  const p = info('stone_far.pack').ls_sky_bellwater; assert.equal(p.length, 2); assert.ok(tris(p) <= 4777, `${tris(p)}`); assert.ok(file('assets/stone_far.pack').length < 70000);
  assert.ok(!/webp|stone_turtles|stone_body/.test(file('echo/stone_far.js').toString().replace(/^\/\/.*$/gm, '')), 'no great pictures for a far one');
});
test('every other land asks for it, once, and without it the usual one stays', async () => {
  assert.equal(file('echo/travel.js').toString().split('stoneSky(').length, 2); const f = { key: 'bellwater', body: {}, live: {}, dispose() { f.over = true; } }, was = f.body, w = console.warn; console.warn = () => {};
  try { assert.equal(await stoneSky({ f, look: {}, pieces: { add: async () => { throw new Error('no line'); } }, veil: {}, haze: m => m }), null); } finally { console.warn = w; } assert.equal(f.body, was); f.dispose(); assert.ok(f.over && f.gone);
  assert.equal(await stoneSky({ f, look: {}, pieces: { add: async () => {} }, veil: {}, haze: m => m }) ?? null, f.gone ? null : 0);
});
