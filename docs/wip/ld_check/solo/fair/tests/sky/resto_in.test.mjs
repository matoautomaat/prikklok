// The rooms of Chen's Garden: every chair is free of tables and things, the files stay small, and every dish has a full and a simple shape.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return n(s, c); } export async function load(u, c, n) { return u.includes('three-wok') ? { format: 'module', shortCircuit: true, source: 'export default {}' } : n(u, c); }`));
const { SOLIDS, FOODS } = await import('../../web/sky/echo/resto_in.js');
const { SEATS, TABLES, inRoom } = await import('../../web/sky/places/resto_plan.js');
const file = n => new URL('../../web/sky/assets/' + n, import.meta.url);

test('every chair stands in a room and nothing stands in it', () => {
  assert.equal(SEATS.length, 86);
  for (const s of SEATS) {
    assert.ok(inRoom(s.x, s.z), s.id);
    for (const o of SOLIDS) if (!/^seat/.test(o.name || '')) { const c = Math.cos(o.yaw || 0), n = Math.sin(o.yaw || 0), dx = s.x - o.x, dz = s.z - o.z, d = o.kind === 'cyl' ? Math.hypot(dx, dz) - o.r : Math.hypot(Math.max(Math.abs(dx * c - dz * n) - o.hx, 0), Math.max(Math.abs(dx * n + dz * c) - o.hz, 0)); assert.ok(d > 0.05, `${s.id} in ${o.name || o.kind} at ${o.x}, ${o.z}`); }
  }
  assert.equal(new Set(TABLES.map(t => t[0])).size, TABLES.length);
});
test('the pack and the sheets are inside the limits and complete', () => {
  assert.ok(statSync(file('resto_in.pack')).size < 450e3); assert.ok(statSync(file('resto_in.webp')).size < 300e3); assert.ok(statSync(file('resto_in_s.webp')).size < 150e3);
  let b = readFileSync(file('resto_in.pack')); if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b); const head = b.subarray(0, 60000).toString('latin1');
  for (const f of FOODS) for (const k of ['plate_', 'food_', 'far_']) assert.ok(head.includes(k + f), k + f);
});
