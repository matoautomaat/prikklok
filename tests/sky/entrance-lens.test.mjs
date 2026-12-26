// The lens of a giant's entrance (combat/entrance_lens.js): each its own path, and never in rock or under the floor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createLens, PATHS, shotsOf, NEAR } from '../../web/sky/combat/entrance_lens.js';
import { ALL, planOf } from '../../web/sky/combat/entrance.js';

const FLOOR = 0, land = { kind: 'land', top: () => FLOOR, sd: () => -50, h: 9, cx: 0, cz: 0, x0: -99, x1: 99, z0: -99, z1: 99 };
function film(id, C, seen, aspect = 844 / 390) {
  const P = planOf(id, seen), cam = { now: { x: 0, y: 2, z: 8, yaw: 0, pitch: 0, dist: 5 }, orbit(o) { this.o = o; }, cut(o) { this.o = o; }, glide() {} }, camera = new PerspectiveCamera(50, aspect), h = 8;
  const B = { h, root: { position: { x: 0, y: 0, z: 0 } } }, bone = (o, b, n) => { o.x = 0; o.y = n === 'head' ? h * .4 : h * .3; o.z = 1.5; return o; };
  const L = createLens({ C, camera, cam, me: { x: 0, y: 0, z: 5 }, K: { q: {}, r: {}, bone } }), out = []; L.begin({ id, x: 0, y: 0, z: 0, yaw: 0 }, B, P); for (let t = 1 / 30; t < P.end; t += 1 / 30) { L.frame(t, 1 / 30, true); out.push({ t, ...cam.o }); } return out;
}
test('every giant with an entrance has a path of its own, from its first second to its last', () => {
  for (const id of Object.keys(ALL)) { assert.ok(PATHS[id], id); const P = planOf(id), s = shotsOf(id, P); assert.equal(s[0].a, 0, id); assert.equal(s.at(-1).b, P.end, id); for (let i = 1; i < s.length; i++) assert.ok(s[i].a - s[i - 1].b > -1e-9 && s[i].a - s[i - 1].b < .3 && s[i].b > s[i].a, `${id}, shot ${i}`); }
  assert.equal(new Set(Object.values(PATHS).map(p => JSON.stringify(p))).size, Object.keys(PATHS).length);
});
test('it stays above a floor that is higher than its path', () => {
  const C = { near: () => [land], solids: [land] }; land.top = () => 1.2; for (const id of Object.keys(ALL)) for (const seen of [false, true]) for (const o of film(id, C, seen)) assert.ok(o.y >= 1.2 + NEAR - 1e-6, `${id} at ${o.t.toFixed(1)} s: ${o.y.toFixed(2)}`); land.top = () => FLOOR;
});
