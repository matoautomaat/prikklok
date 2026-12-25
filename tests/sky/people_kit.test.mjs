// WOLKENTUIN: the shapes of the village and of the restaurant (art/sky/crowd_parts). Is everybody in the pack, light enough for a phone, and does nobody stand like a doll?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { IDS } from '../../web/sky/echo/village_who.js';

const A = new URL('../../web/sky/assets/', import.meta.url), open = n => { const b = gunzipSync(readFileSync(new URL(n + '.pack', A))), k = b.readUInt32LE(4); return JSON.parse(b.subarray(8, 8 + k)); }, size = n => statSync(new URL(n, A)).size;
const V = open('village'), C = open('crowd'), GUESTS = [...Array(17)].map((_, i) => 'g' + String(i + 2).padStart(2, '0')).filter(g => C.extras.people[g]), STAFF = ['s1', 's2', 's3', 's4', 's5'];

test('whoever stands in the world is in the pack, and nobody is carried along for nothing', () => {
  const who = Object.keys(V.extras.people).sort(); assert.deepEqual(who, [...IDS].sort()); assert.equal(Object.keys(C.extras.people).length, 22); for (const s of STAFF) assert.ok(C.extras.people[s], s); assert.ok(GUESTS.length >= 16);
  for (const [h, p] of [[V, who], [C, Object.keys(C.extras.people)]]) for (const id of p) for (const n of [id, id + '~']) assert.ok(h.parts.some(q => q[0] === n), n);
});
test('near at most 5000 triangles, far at most 900', () => { for (const h of [V, C]) for (const [n, , f] of h.parts) assert.ok(n.endsWith('~') ? f <= 900 : f <= 5000, `${n}: ${f}`); });
test('the files stay small: the village lighter than it was, the restaurant at most a quarter more', () => {
  assert.ok(size('village.pack') + size('village.webp') < 778202, 'village'); assert.ok(size('village_s.webp') < 138570 * 1.25, 'village, phone'); assert.ok(size('crowd.pack') + size('crowd.webp') < 812541 * 1.25, 'restaurant'); assert.ok(size('crowd_s.webp') < 145402 * 1.25, 'restaurant, phone');
});
test('two arms of one person never hang alike; a hand goes to the hip only of who stands still with that hand free', async () => {
  const { register } = await import('node:module'); register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'data:text/javascript,export const bytes = async () => 0', shortCircuit: true } : n(s, c); }`));
  const { ease, loll } = await import('../../web/sky/echo/crowd_pack.js'); let hips = 0;
  for (let i = 0; i < 22; i++) { const P = { i, age: 3, lag: i % 2 ? 1 : -1 }, r = loll(P, 0, 1), l = loll(P, 1, 1); assert.ok(Math.abs(r.sw - l.sw) + Math.abs(r.bend - l.bend) > 0.04, 'person ' + i); assert.equal(Math.abs(loll(P, 0, 0).sw), 0); assert.ok(Math.abs(r.sw) < 0.2 && r.bend >= 0 && r.bend < 0.5); }
  const P = { i: 1 }, Q = { i: 1 }; for (let f = 0; f < 60 * 90; f++) { const e = ease(P, 1 / 60, 1, [true, true]); assert.ok(e.k.every(k => k >= 0 && k <= 1)); if (e.k[0] + e.k[1] > 0.9) hips++; assert.ok(!ease(Q, 1 / 60, f % 2, [false, false]).k.some(k => k > 0)); }
  assert.ok(hips > 60 * 5 && hips < 60 * 70, 'now and then: ' + hips / 60 + ' of 90 s'); for (let f = 0; f < 60; f++) ease(P, 1 / 60, 0, [true, true]); assert.deepEqual(P.ease.k, [0, 0], 'who starts to walk takes the hand off');
});
