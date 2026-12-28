// In the fight of the Slag Yard no column of the rim stands between the lens and you. node --test tests/sky/yard_aside.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { stoneOf, stands, aside, SINK } from '../../web/sky/echo/peak_yard_art.js'; import { YARD } from '../../web/sky/places/peak.js';
const { sin, cos, hypot, PI } = Math;
for (const low of [true, false]) test(`every column is one piece (${low ? 'phone' : 'full'}), the floor and the rock belong to none`, () => {
  const g = stoneOf(low), P = g.attributes.position.array, Q = g.attributes.rim.array; assert.equal(Q.length / 2, P.length / 3); const L = new Map(); let high = 0;
  for (let v = 0; v < P.length / 3; v++) { const x = Q[v * 2], z = Q[v * 2 + 1]; if (!x && !z) { if (P[v * 3 + 1] > .5) high++; continue; } assert.ok(hypot(x, z) > 11.5, 'on the rim'); assert.ok(hypot(P[v * 3] - x, P[v * 3 + 2] - z) < 1.8); L.set(x + ',' + z, 1); }
  assert.equal(high, 0, 'all that is high is a column'); assert.ok(L.size > 90);
});
test('whoever stands at the edge with the lens behind the stones: what is before you is down, what is behind you and beside the picture stands', () => {
  for (let a = 0; a < 2 * PI; a += .3) { const me = { x: 11 * sin(a), z: 11 * cos(a) }, cam = { x: 19 * sin(a), z: 19 * cos(a) }; assert.equal(stands(cam, me, 14.5 * sin(a), 14.5 * cos(a)), 0); assert.equal(stands(cam, me, 14.5 * sin(a), 14.5 * cos(a), 0), 1, 'no fight: it stands'); assert.equal(stands(cam, me, -14.5 * sin(a), -14.5 * cos(a)), 1); assert.equal(stands(cam, me, 14.5 * sin(a + .6), 14.5 * cos(a + .6)), 1); }
  const me = { x: 0, z: 0 }, cam = { x: 0, z: 8 }; for (let i = 0; i < 40; i++) assert.equal(stands(cam, me, 14 * sin(i), 14 * cos(i)) < 1, hypot(14 * sin(i) , 0) < SINK.wide + SINK.soft && cos(i) > 0, 'only behind the lens');
});
test('it goes softly, and only in a fight', () => {
  const m = {}, A = aside(m), me = { x: 1, z: 2 }; A.now(false, me, .1); assert.equal(A.u.value.z, 0); A.now(true, me, .1); assert.ok(A.u.value.z > .3 && A.u.value.z < .5); for (let i = 0; i < 9; i++) A.now(true, me, .1); assert.equal(A.u.value.z, 1); for (let i = 0; i < 9; i++) A.now(false, me, .1); assert.equal(A.u.value.z, 0);
  const s = { uniforms: {}, vertexShader: 'void main() {\n#include <begin_vertex>\n}' }; m.onBeforeCompile(s); assert.match(s.vertexShader, /attribute vec2 rim/); assert.match(s.vertexShader, /transformed\.y = mix/); assert.equal(m.customProgramCacheKey(), '|aside');
  assert.match(readFileSync(new URL('../../web/sky/echo/peak_yard.js', import.meta.url), 'utf8'), /clear\.now\(lord\.fighting, me, dt\)/);
});
