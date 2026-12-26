// The demon castle in its painted stone (echo/keep/stones.js): you still stand exactly on the ground, every pack model it asks for exists, light and picture stay apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { draw, maker } from '../../web/sky/echo/keep/pieces.js';
import { dress } from '../../web/sky/echo/keep/stones.js';
import { TILES } from '../../web/sky/echo/demon/tiles.js';
import { createLava } from '../../web/sky/echo/keep/lava.js';
import { rng } from '../../web/sky/echo/rules/rand.js';

const thin = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) thin.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(3 * n).fill(.01), n)); // stands for a model
const asked = new Set(), A = { low: true, few: true, map: {}, parts: n => { asked.add(n); return [{ geometry: thin }]; } }, made = (look, o) => { const M = maker(true), q = { look, x: 0, y: 0, z: 0, ...o }; assert.equal(dress(M, q, rng(5), A), true, look); return { M, g: M.done(-7) }; };
const FLOORS = { kp_slab: [{ hx: 5, hz: 4, h: 1.2 }, { hx: 12.4, hz: 12.4, h: 2.4, what: 'court' }], kp_way: [{ hx: 5, hz: 1.3, h: 1 }, { hx: 1.3, hz: 5.2, h: 1 }], kp_round: [{ r: 1.8, h: .7 }, { r: 14.4, h: 3, what: 'hall' }], kp_sink: [{ r: 1.75, h: 1.4 }] };

test('what you stand on: its top is y and nothing of the floor lies outside the ground', () => {
  for (const [look, l] of Object.entries(FLOORS)) for (const o of l) { const { g } = made(look, o), P = g.attributes.position, m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), R = rng(3), ray = new THREE.Raycaster();
    for (let i = 0; i < P.count; i++) { assert.ok(P.getY(i) <= .031, look); if (P.getY(i) > -.01) { const x = P.getX(i), z = P.getZ(i); assert.ok(o.r ? Math.hypot(x, z) <= o.r + .02 : Math.abs(x) <= o.hx + .03 && Math.abs(z) <= o.hz + .03, look + ' ' + x + ' ' + z); } }
    for (let i = 0; i < 60; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * .95, x = o.r ? Math.cos(a) * o.r * q : (R() * 2 - 1) * o.hx * .98, z = o.r ? Math.sin(a) * o.r * q : (R() * 2 - 1) * o.hz * .98; ray.set(new THREE.Vector3(x, 1, z), new THREE.Vector3(0, -1, 0)); const hit = ray.intersectObject(m)[0]; assert.ok(hit && Math.abs(hit.point.y) < .031, look + ' has a hole at ' + x + ' ' + z); } }
});
test('sound numbers, a picture for every point, and light only where light is meant', () => {
  for (const [look, l] of Object.entries(FLOORS)) for (const o of l) { const { g } = made(look, o); for (const k of ['position', 'normal', 'color', 'uv']) assert.ok(g.attributes[k].array.every(Number.isFinite), look + k); assert.equal(g.attributes.uv.count, g.attributes.position.count); for (let i = 0; i < g.attributes.color.count; i++) assert.ok(g.attributes.color.getX(i) <= 7.01, 'stone is not light'); }
  const M = maker(true); draw(M, { look: 'kp_brazier' }, rng(1)); const g = M.done(-7), c = g.attributes.color; let lit = 0; for (let i = 0; i < c.count; i++) if (c.getX(i) > 8) lit++; assert.ok(lit > 0 && lit < c.count / 2, 'an old piece keeps its coals');
});
test('the models exist in the pack, and each has a light form', async () => {
  for (const look of ['kp_gate', 'kp_leaf', 'kp_keepout', 'kp_brazier', 'dk_bell']) made(look, {}); made('kp_tower', { r: 2.6, h: 44 }); for (const h of [7, 13, 22]) made('kp_spike', { r: 3, h });
  const { readFileSync } = await import('node:fs'), { gunzipSync } = await import('node:zlib'), b = gunzipSync(readFileSync(new URL('../../web/sky/assets/demon.pack', import.meta.url))), json = b.subarray(20, 20 + b.readUInt32LE(12)).toString(); for (const n of asked) { assert.ok(json.includes(`"${n}"`), n); assert.ok(json.includes(`"${n}_lo"`), n + '_lo'); }
  for (const t of Object.values(TILES)) assert.ok(t.length === 6 && t[0] < t[2] && t[1] < t[3] && t[3] <= 1);
});
test('lava falls end in the lake', () => {
  const v = { value: 0 }, L = createLava({ U: { fogN: v, fogCol: v, glow: v, sunDir: v } }, [{ x: 0, y: -7, z: 0, hx: 9, hz: 9 }], [{ x: 1, y: 4, z: 1, foot: -7, a: .5, wide: .8 }]); L.mesh.geometry.computeBoundingBox(); const b = L.mesh.geometry.boundingBox; assert.ok(Math.abs(b.min.y + 7) < 1e-5 && Math.abs(b.max.y - 4) < 1e-5); L.dispose();
});
