// The furniture of the haunted house and the lens: what stands before a small animal opens, the rest and the floor stay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { covers, createCover, MOST, LEFT } from '../../web/sky/echo/haunt_cover.js';
import { thinFor, SEEN, CLOSE } from '../../web/sky/combat/view_inside.js';
const barrel = ['barrel', 0, 0, .45, .45, 9.2, 1], small = { x: 0, y: 9.2, z: -1.2 }, eye = { x: 0, y: 11.2, z: 4 };
const run = (G, n, eye, list) => { for (let i = 0; i < n; i++) G.step(1 / 60, eye, list); return G.uniforms; };
test('a barrel covers what stands behind it, not what stands beside it, before it or under another floor', () => {
  assert.equal(covers(barrel, eye, small), true);
  for (const p of [{ x: 2, y: 9.2, z: -1.2 }, { x: 0, y: 9.2, z: 1.5 }]) assert.equal(covers(barrel, eye, p), false);
  const G = createCover([barrel]); assert.equal(run(G, 30, eye, [{ ...small, y: 5.2 }]).uCover.value, 0);
});
test('it opens softly, leaves a little of itself and the floor under it, and closes again', () => {
  const G = createCover([barrel]), U = run(G, 1, eye, [small]); assert.ok(U.uTop.value[2] > 0 && U.uTop.value[2] < .3); run(G, 30, eye, [small]);
  assert.ok(Math.abs(U.uTop.value[2] - (1 - LEFT)) < 1e-6); assert.ok(U.uTop.value[0] > 9.2, 'the floor stays'); run(G, 40, eye, []); assert.equal(U.uCover.value, 0); assert.equal(U.uTop.value[2], 0);
});
test('never more pieces than the shader can hold', () => { const G = createCover(Array.from({ length: 9 }, (_, i) => ['barrel', 0, i * .2, .4, .4, 9.2, 1])); assert.equal(run(G, 5, eye, [small]).uCover.value, MOST); });
test('the material asks for the boxes once, inside main, dots or not', () => { for (const even of [true, false]) { const s = createCover([barrel]).frag('varying vec3 vW;\nvoid main() { gl_FragColor = vec4(1.0); }', even); assert.equal(s.match(/void main/g).length, 1); assert.match(s, /covered\(\)[^}]*}?[^}]*\n?}\s*$/); assert.equal((s.match(/{/g) || []).length, (s.match(/}/g) || []).length); } });
test('in a room one of a metre and a half goes thin too, right before the lens and between it and you only', () => {
  const B = { h: 1.69, r: .5 }, eye = { x: 0, y: 1.6, z: -3.6 }, me = { x: 0, y: 0, z: 0 };
  assert.ok(thinFor({ x: 0, y: 0, z: -2 }, B, eye, me) < .5); assert.equal(thinFor({ x: 2, y: 0, z: -2 }, B, eye, me), 1); assert.equal(thinFor({ x: 0, y: 0, z: 1.5 }, B, eye, me), 1);
  assert.equal(thinFor({ x: 0, y: 0, z: -2 }, B, eye), 1); assert.equal(thinFor({ x: 0, y: 0, z: -2 }, { h: .7, r: .3 }, eye, me), 1); const far = { x: 0, y: 1.6, z: -9 }; assert.equal(thinFor({ x: 0, y: 0, z: -9 + CLOSE + .1 }, B, far, me), 1); assert.ok(SEEN > 0);
});
