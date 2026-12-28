// The demon castle in its painted stone (echo/keep/stones.js): you still stand exactly on the ground, every pack model it asks for exists, light and picture stay apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { draw, maker } from '../../web/sky/echo/keep/pieces.js';
import { dress } from '../../web/sky/echo/keep/stones.js';
import { TILES } from '../../web/sky/echo/demon/tiles.js';
import { createLava } from '../../web/sky/echo/keep/lava.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { unpack } from '../../web/sky/pieces.js';
import { listOf, between } from '../../web/sky/echo/demon/way.js';
import { extras } from '../../web/sky/echo/demon/scenery.js';
import { makeCourse } from '../../web/sky/places/castle.js';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const file = gunzipSync(readFileSync(new URL('../../web/sky/assets/demon.pack', import.meta.url))), len = file.readUInt32LE(12), J = JSON.parse(file.subarray(20, 20 + len).toString()), REAL = await unpack(J.nodes[0].extras.pieces, J.bufferViews.map(v => new Uint8Array(file.subarray(28 + len + (v.byteOffset || 0), 28 + len + (v.byteOffset || 0) + v.byteLength))), 1e9);

const thin = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) thin.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(3 * n).fill(.01), n)); // stands for a model
const asked = new Set(), A = { low: true, few: true, map: {}, has: () => true, parts: n => { asked.add(n); return n === 'dk_bridge' ? REAL.get('dk_bridge_lo') : [{ geometry: thin }]; } }, made = (look, o) => { const M = maker(true), q = { look, x: 0, y: 0, z: 0, ...o }; assert.equal(dress(M, q, rng(5), A), true, look); return { M, g: M.done(-7) }; };
const FLOORS = { kp_slab: [{ hx: 5, hz: 4, h: 1.2 }, { hx: 12.4, hz: 12.4, h: 2.4, what: 'court' }], kp_way: [{ hx: 5, hz: 1.3, h: 1 }, { hx: 1.3, hz: 5.2, h: 1 }], kp_round: [{ r: 1.8, h: .7 }, { r: 14.4, h: 3, what: 'hall' }], kp_sink: [{ r: 1.75, h: 1.4 }] };

test('what you stand on: its top is y and nothing of the floor lies outside the ground', () => {
  for (const [look, l] of Object.entries(FLOORS)) for (const o of l) { const { g } = made(look, o), P = g.attributes.position, m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), R = rng(3), ray = new THREE.Raycaster();
    for (let i = 0; i < P.count; i++) { if (look === 'kp_way' && P.getY(i) > .031) { assert.ok(Math.abs(P.getX(i)) > o.hx - .02 || Math.abs(P.getZ(i)) > o.hz - .02, 'a post stands on the bridge'); assert.ok(Math.abs(P.getX(i)) < o.hx + 1 && Math.abs(P.getZ(i)) < o.hz + 1); continue; } assert.ok(P.getY(i) <= .031, look); if (P.getY(i) > -.01 && look !== 'kp_way') { const x = P.getX(i), z = P.getZ(i); assert.ok(o.r ? Math.hypot(x, z) <= o.r + .02 : Math.abs(x) <= o.hx + .03 && Math.abs(z) <= o.hz + .03, look + ' ' + x + ' ' + z); } }
    for (let i = 0; i < 60; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * .95, x = o.r ? Math.cos(a) * o.r * q : (R() * 2 - 1) * o.hx * .98, z = o.r ? Math.sin(a) * o.r * q : (R() * 2 - 1) * o.hz * .98; ray.set(new THREE.Vector3(x, 1, z), new THREE.Vector3(0, -1, 0)); const hit = ray.intersectObject(m)[0]; assert.ok(hit && Math.abs(hit.point.y) < .031, look + ' has a hole at ' + x + ' ' + z); } }
});
test('sound numbers, a picture for every point, and light only where light is meant', () => {
  for (const [look, l] of Object.entries(FLOORS)) for (const o of l) { const { g } = made(look, o); for (const k of ['position', 'normal', 'color', 'uv']) assert.ok(g.attributes[k].array.every(Number.isFinite), look + k); assert.equal(g.attributes.uv.count, g.attributes.position.count); for (let i = 0; i < g.attributes.color.count; i++) assert.ok(g.attributes.color.getX(i) <= 7.01, 'stone is not light'); }
  const M = maker(true); draw(M, { look: 'kp_brazier' }, rng(1)); const g = M.done(-7), c = g.attributes.color; let lit = 0; for (let i = 0; i < c.count; i++) if (c.getX(i) > 8) lit++; assert.ok(lit > 0 && lit < c.count / 2, 'an old piece keeps its coals');
});
test('the models exist in the pack, and each has a light form', async () => {
  for (const look of ['kp_gate', 'kp_leaf', 'kp_keepout', 'kp_brazier', 'dk_bell']) made(look, {}); made('kp_tower', { r: 2.6, h: 44 }); for (const h of [7, 13, 22]) made('kp_spike', { r: 3, h });
  made('kp_tower', { r: 2.2, h: 34 }); made('kp_tower', { r: 2.8, h: 50 }); for (const n of [1, 2, 3, 4]) made('dk_sign', { n }); made('kp_keepin', { r: 14, h: 30, R: 15.2 }); for (const look of ['dk_lord', 'dk_banner', 'kp_candles']) made(look, {}); made('dk_wall', { n: 2 }); const json = file.subarray(20, 20 + len).toString(); for (const n of asked) { assert.ok(json.includes(`"${n}"`), n); assert.ok(json.includes(`"${n}_lo"`), n + '_lo'); }
  for (const t of Object.values(TILES)) assert.ok(t.length === 6 && t[0] < t[2] && t[1] < t[3] && t[3] <= 1);
});
test('lava falls end in the lake', () => {
  const v = { value: 0 }, L = createLava({ U: { fogN: v, fogCol: v, glow: v, sunDir: v } }, [{ x: 0, y: -7, z: 0, hx: 9, hz: 9 }], [{ x: 1, y: 4, z: 1, foot: -7, a: .5, wide: .8 }]); L.mesh.geometry.computeBoundingBox(); const b = L.mesh.geometry.boundingBox; assert.ok(Math.abs(b.min.y + 7) < 1e-5 && Math.abs(b.max.y - 4) < 1e-5); L.dispose();
});
test('what stands beside the way stands beside it: not on a floor, not within three metres of one, and a bridge has no posts on the next floor', () => {
  const D = makeCourse().demon, out = (x, z, y = -1e9) => Math.min(...D.parts.filter(({ s }) => s.y > y).map(({ s }) => s.hx === undefined ? Math.hypot(x - s.x, z - s.z) - s.r : Math.max(Math.abs(x - s.x) - s.hx, Math.abs(z - s.z) - s.hz)));
  const l = extras(D); assert.ok(l.length > 8); const wall = D.COURTS[3], up = q => q.y >= wall.y && Math.hypot(q.x - wall.x, q.z - wall.z) < 20; // up on the keep there is only the parapet
  for (const q of l) if (!q.own && q.look !== 'dk_sign' && q.look !== 'dk_wall' && q.look !== 'kp_spike') assert.ok(up(q) ? out(q.x, q.z, q.y - 5) > .9 : out(q.x, q.z) > 2.5, `${q.look} ${q.x} ${q.z}`); for (const q of l.filter(q => q.look === 'dk_wall')) for (let i = -q.n * 4; i <= q.n * 4; i += 1) assert.ok(out(q.x + i, q.z) > 2.5, 'the wall');
  const ways = listOf(D).filter(q => q.look === 'kp_way'); let n = 0; for (const q of ways) for (const { s } of D.parts) if (s.x !== q.x || s.z !== q.z) if (q.free(s.x - q.x, .5, s.z - q.z)) n++; assert.ok(n >= ways.length); for (const q of ways) assert.equal(q.free(0, .01, 0), false);
});
test('the great ladle of Old Knell stands behind the lens: upright it hangs up to 16 m outside the corner you stand in', () => {
  const D = makeCourse().demon, q = D.COURTS[0], l = extras(D).filter(o => o.look === 'dk_foundry'); assert.equal(l.length, 1);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const k of [9, 12]) { const x = q.x + a * (q.half + k), z = q.z + b * (q.half + k), o = l[0], c = Math.cos(o.yaw), s = Math.sin(o.yaw), u = Math.abs((x - o.x) * c - (z - o.z) * s) - 7.3, v = Math.abs((x - o.x) * s + (z - o.z) * c) - 3.2; assert.ok(Math.max(u, v) > 3, `${a} ${b} ${k}`); }
});
test('the moving parts: the axe is as deep as what hits and hardly wider, its frame leaves the way free, the lift has its top at y', async () => {
  const f = gunzipSync(readFileSync(new URL('../../web/sky/assets/demon3.pack', import.meta.url))), n = f.readUInt32LE(12), j = JSON.parse(f.subarray(20, 20 + n).toString()), P = await unpack(j.nodes[0].extras.pieces, j.bufferViews.map(v => new Uint8Array(f.subarray(28 + n + (v.byteOffset || 0), 28 + n + (v.byteOffset || 0) + v.byteLength))), 1e9);
  const D = makeCourse().demon, L = listOf(D); for (const low of [true, false]) { const B = { low, few: low, map: {}, has: k => P.has(k), parts: k => P.get(low ? k + '_lo' : k) }, box = q => { const M = maker(true); assert.equal(dress(M, { ...q, x: 0, y: 0, z: 0 }, rng(5), B), true); const g = M.done(-1e3); g.computeBoundingBox(); return [g, g.boundingBox]; };
    for (const h of L.filter(q => q.look === 'kp_hammer')) { const [, b] = box(h); assert.ok(Math.abs(b.min.y + h.L + h.r) < .15, 'depth ' + b.min.y); assert.ok(b.max.z >= h.r && b.max.z < h.r + .6, 'as wide as it hits ' + b.max.z); assert.ok(b.max.x < 1, 'thin'); }
    for (const q of L.filter(q => q.look === 'kp_gallows')) { const [g] = box(q), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 3) assert.ok(Math.abs(p.getX(i)) > 2.6, 'the way is free'); }
    const l = L.find(q => q.what === 'glide'), [, b] = box(l); assert.ok(Math.abs(b.max.y) < .02 && b.max.x >= l.r - .02 && b.max.x < l.r + .1, 'lift ' + b.max.x + ' ' + b.max.y); for (const q of L.filter(q => q.look === 'kp_bearing')) box(q); }
});
test('a mouth or a perch beside a yard steps aside only when it stands between the lens and you', () => {
  const me = { x: 0, y: 0, z: 0 }, c = { x: 0, y: 6, z: 10 }, den = z => ({ x: 0, y: 0, z }); assert.equal(between(c, me, den(6), 2.7, 4.8), true); assert.equal(between(c, me, den(-6), 2.7, 4.8), false); assert.equal(between(c, me, { x: 5, y: 0, z: 6 }, 2.7, 4.8), false); assert.equal(between({ x: 0, y: 12, z: 10 }, me, den(8), 2.7, 4.8), false, 'you look over it');
  const D = makeCourse().demon, l = listOf(D).filter(q => /^kp_(den|perch)$/.test(q.look)); assert.ok(l.length > 12); for (const q of l) assert.ok(q.s.show === 1 && q.s.x === q.x && q.s.yaw === q.yaw);
});
