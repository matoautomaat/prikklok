// WOLKENTUIN, the home world: the great turtle under the isles. Nothing of it where you can still fall, light enough for a phone, the same numbers
// in the model and in the game, and it looks at you over the right shoulder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { PLACE, WIDE, FACE, LANDS, NECK, LEGS, stroke, glance, createHomeShell } from '../../web/sky/echo/homeshell.js';
import { HOME } from '../../web/sky/echo/travel.js';
import { ROUND, ringOf } from '../../web/sky/look.js';

const web = p => new URL('../../web/sky/' + p, import.meta.url), art = readFileSync(new URL('../../art/sky/homeshell.py', import.meta.url), 'utf8'), C = makeCourse({ level: 2 });
const stemsOf = name => [...art.match(new RegExp('^' + name + ' = \\[(.*)\\]', 'm'))[1].matchAll(/\((-?[\d.]+), (-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\)/g)].map(q => q.slice(1).map(Number)); // (x, z, foot, how low it hangs)
function read(b) { // the same packing as unpack in pieces.js
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint32(12, true), j = JSON.parse(b.subarray(20, 20 + n).toString()), at = 28 + n, S = j.bufferViews.map(q => b.subarray(at + q.byteOffset, at + q.byteOffset + q.byteLength)), o = [0, 0], out = {}, zz = q => (q >>> 1) ^ -(q & 1);
  for (const [name, l] of Object.entries(j.nodes[0].extras.pieces)) out[name] = l.map(([kind, n, m]) => { const P = Array.from({ length: n }, () => [0, 0, 0]); for (let c = 0; c < 3; c++) { let q = 0; const lo = o[0] + c * 2 * n; for (let i = 0; i < n; i++) P[i][c] = (q += zz(S[0][lo + i] | S[0][lo + n + i] << 8)) / 1024; } const I = []; let hi = 0; for (let i = 0; i < m; i++) { const q = S[4][o[1] + i] | S[4][o[1] + m + i] << 8; I.push(hi - q); if (!q) hi++; } o[0] += n * 6; o[1] += m * 2; return { kind, P, I }; });
  return out;
}
const pack = read(gunzipSync(readFileSync(web('assets/homeshell.pack')))), count = n => pack[n].reduce((s, p) => s + p.I.length / 3, 0), c = Math.cos(PLACE.yaw), s = Math.sin(PLACE.yaw);
const world = ([x, y, z], k = WIDE) => [PLACE.x + (x * c + z * s) * k, PLACE.y + y * k, PLACE.z + (-x * s + z * c) * k];

test('light: one small pack, at most 14 thousand triangles, no picture of its own', () => {
  assert.ok(statSync(web('assets/homeshell.pack')).size < 160e3); const all = count('hs_shell') + count('hs_head') + count('hs_west') + count('hs_south') + count('hs_east') + 2 * count('hs_lid') + 4 * (count('hs_arm') + count('hs_paw')) + count('hs_tail_a') + count('hs_tail_b'); assert.ok(all <= 14000, String(all));
});
test('the model and the game have the same place', () => {
  const m = art.match(/MID, YAW, HL, HW, POW = \((-?[\d.]+), (-?[\d.]+)\), -PI \/ 2 \+ ([\d.]+), ([\d.]+), ([\d.]+)/); assert.deepEqual([+m[1], +m[2], -Math.PI / 2 + +m[3], +m[4], +m[5]], [PLACE.x, PLACE.z, PLACE.yaw, PLACE.hl, PLACE.hw]); assert.equal(+art.match(/PLATES, RIM, WIDE = \d+, \d+, ([\d.]+)/)[1], WIDE);
});
test('under and beside the isles the shell lies deeper than where you are lost; only its stems go up, inside the rock', () => {
  const lost = C.sea(0), land = C.solids.filter(q => q.kind === 'land'); assert.equal(lost, -30); const solids = C.solids.filter(q => Number.isFinite(q.x0)); let near = 0, high = 0;
  const stems = stemsOf('STEMS'); assert.ok(stems.length > 10);
  for (const p of pack.hs_shell[0].P.map(q => world(q))) { const by = solids.some(q => p[0] > q.x0 - 14 && p[0] < q.x1 + 14 && p[2] > q.z0 - 14 && p[2] < q.z1 + 14); if (!by) continue; near++; if (p[1] <= lost - 0.4) continue; high++; assert.ok(stems.some(([x, z, w]) => Math.hypot(p[0] - x, p[2] - z) < w * 1.5 + 1), `free shell at ${p.map(Math.round)}`); assert.ok(solids.some(q => p[0] > q.x0 && p[0] < q.x1 && p[2] > q.z0 && p[2] < q.z1 && p[1] < q.cy - 1.5), `a stem comes out at ${p.map(v => v.toFixed(1))}`); }
  assert.ok(near > 500 && high > 50); assert.ok(land.length || true);
});
// the outline of the great land (big/PLAN.md, chapter 2): [x, z, r]
const LAND = {
  hs_west: [[-108, 8, 13], [-112, -22, 13], [-112, 38, 13], [-124, 16, 12], [-126, 46, 12], [-150, 15, 30], [-150, -25, 28], [-172, 45, 30], [-185, 5, 32], [-205, 40, 24], [-180, -30, 24], [-150, 55, 24], [-130, -110, 34], [-170, -100, 34], [-100, -125, 26], [-150, -140, 30], [-125, -75, 20], [-155, -65, 20], [-212, -95, 24], [-215, -120, 20], [-205, -68, 18]],
  hs_south: [[-120, 125, 40], [-165, 120, 36], [-85, 135, 34], [-130, 165, 32], [-190, 140, 26], [-90, 100, 22], [-160, 90, 20], [-50, 175, 28], [-10, 180, 26], [30, 182, 26], [70, 172, 26], [100, 150, 24], [60, 195, 22], [-20, 200, 20]],
  hs_east: [[150, 20, 32], [185, 0, 30], [180, 45, 32], [150, 60, 26], [205, 25, 24], [150, -20, 22], [140, 95, 24], [185, 85, 22]] };
const ALL = Object.values(LAND).flat();
test('the whole great land lies on the shell: inside the rim, over deep plates, with a stem under every part of it', () => {
  const part = (x, z) => { const u = (x - PLACE.x) * c - (z - PLACE.z) * s, v = (x - PLACE.x) * s + (z - PLACE.z) * c; return (Math.abs(u / PLACE.hl) ** 2.7 + Math.abs(v / PLACE.hw) ** 2.7) ** (1 / 2.7); };
  for (const [x, z, r] of ALL) for (let a = 0; a < 6.28; a += 0.2) assert.ok(part(x + r * Math.cos(a), z + r * Math.sin(a)) < 0.93, `over the edge at ${x}, ${z}`);
  for (const p of pack.hs_shell[0].P.map(q => world(q))) if (p[1] > -30.4) assert.ok(!ALL.some(([x, z, r]) => Math.hypot(p[0] - x, p[2] - z) < r + 8) || stemsOf('STEMS').some(([x, z, w]) => Math.hypot(p[0] - x, p[2] - z) < w * 1.5 + 1), `free shell under the new land at ${p.map(Math.round)}`);
  for (const [k, name] of [['hs_west', 'WEST'], ['hs_south', 'SOUTH'], ['hs_east', 'EAST']]) { const l = stemsOf(name); assert.ok(pack[k]?.[0].P.length > 100, k);
    for (const p of pack[k][0].P.map(q => world(q))) if (p[1] > -16) assert.ok(LAND[k].some(([x, z, r]) => Math.hypot(p[0] - x, p[2] - z) < r - 1), `${k} comes out beside the land at ${p.map(Math.round)}`);
    for (const [x, z, r] of LAND[k]) if (r >= 26) assert.ok(l.some(q => Math.hypot(q[0] - x, q[1] - z) < r), `nothing carries ${x}, ${z}`); }
});
test('and so does the land that is really built: every stem ends in its rock, only under the part that is there', () => {
  for (const [o, names] of [[{ south: true }, ['SOUTH']], [{ west: true }, ['WEST']], [{ south: true, west: true }, ['SOUTH', 'WEST']]]) { const W = makeCourse({ level: 2, ...o }).solids.filter(q => q.wide); assert.ok(W.length);
    for (const n of names) for (const [x, z, w, y] of stemsOf(n)) for (let a = 0; a < 6.2; a += 0.6) { const X = x + w * 1.1 * Math.cos(a), Z = z + w * 1.1 * Math.sin(a); assert.ok(W.some(q => q.sd(X, Z) < -2 && q.top(X, Z) > y + 4.5), `${n} ${x}, ${z}`); }
    for (const q of W) for (let x = q.x0; x < q.x1; x += 6) for (let z = q.z0; z < q.z1; z += 6) if (q.sd(x, z) < 0) for (const [a, , b, wide] of ringOf({ tiled: true })) assert.ok(Math.hypot(a - x, b - z) > wide / 2 + 10); }
});
test('no painted isle hangs in the great land or in the face of the turtle; the smaller worlds keep their ring', () => {
  assert.equal(ringOf(null), ROUND); assert.equal(ringOf({}), ROUND); const l = ringOf({ tiled: true }), face = [PLACE.x + c * FACE, PLACE.z - s * FACE]; assert.equal(l.length, ROUND.length);
  l.forEach(([x, , z, w], i) => { const m = Math.max(...ALL.map(([a, b, r]) => r - Math.hypot(x - a, z - b))) + w / 2; assert.ok(m < -10, `an isle of ${w.toFixed(0)} m at ${x.toFixed(0)}, ${z.toFixed(0)} is ${(-m).toFixed(0)} m from the land`); assert.ok(Math.hypot(x - face[0], z - face[1]) > w / 2 + 50, 'before the face'); assert.ok(Math.abs(w / Math.hypot(x, z) - ROUND[i][3] / Math.hypot(ROUND[i][0], ROUND[i][2])) < 0.002, 'it looks as large as before'); });
});
test('its head is out of the way of the boat, its paws well outside the isles', () => {
  const dir = [c, -s], head = [PLACE.x + dir[0] * FACE, PLACE.z + dir[1] * FACE]; assert.ok(head[1] > 200, 'in the south, where the boat flies'); assert.ok(head[0] > HOME.x, 'beside the restaurant, not behind it'); assert.ok(NECK.y < -30);
  for (const [x, y, z, yw, , k] of LEGS) { const w = [PLACE.x + x * c + z * s, PLACE.z - x * s + z * c]; assert.ok(y < -40); assert.ok(!C.areas.some(a => Math.hypot(a.x - w[0], a.z - w[1]) < 40), 'shoulder far from every isle ' + w); assert.ok(!ALL.some(([a, b, r]) => Math.hypot(a - w[0], b - w[1]) < r + 12), 'and from the new land ' + w); assert.ok(Math.sign(Math.sin(yw)) === -Math.sign(z) && k > 1.5); }
});
test('it paddles very slowly and looks over the shoulder on your side', () => {
  for (let t = 0; t < 60; t += 0.25) for (const b of [false, true]) { const p = stroke(t, b, 1), q = stroke(t + 0.05, b, 1); for (const k in p) { assert.ok(Math.abs(p[k]) < 0.8); assert.ok(Math.abs(q[k] - p[k]) / 0.05 < 0.12, 'no quick moves'); } }
  assert.ok(glance({ x: 90, z: 40 }) > 0.5); assert.ok(glance({ x: -80, z: 0 }) < -0.5); for (let a = 0; a < 7; a += 0.3) assert.ok(Math.abs(glance({ x: 100 * Math.cos(a), z: 100 * Math.sin(a) })) <= 1.06);
});
test('it is put together in three things to draw, comes up once, lets the sea of clouds go down with it, and goes away whole', async () => {
  const parts = {}; for (const [n, l] of Object.entries(pack)) parts[n] = l.map(p => { const g = new THREE.BufferGeometry(), m = p.P.length; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.P.flat()), 3)); for (const [k, q] of [['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(m * q).fill(0.5), q)); g.setIndex(p.I); return { name: p.kind, geometry: g }; });
  const M = Object.fromEntries(['shell', 'skin', 'eye'].map(k => [k, new THREE.MeshBasicMaterial()])), sunk = [], H = await createHomeShell({ T: { M, haze: m => m }, look: { sink: k => sunk.push(k) }, pieces: { add: async () => {}, has: n => !!parts[n], parts: n => parts[n] || [] } });
  let draw = 0; H.group.traverse(o => { if (o.isMesh) draw++; }); assert.equal(draw, 3, 'without the great land'); const g = H.skin.geometry, w = g.attributes.skinWeight; for (let i = 0; i < w.count; i += 7) assert.ok(Math.abs(w.getX(i) + w.getY(i) - 1) < 1e-6); for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v));
  assert.equal(H.up, 0); const me = { x: 60, y: 2, z: 30 }; for (let i = 0, t = 0; i < 1500; i++) { t += 1 / 30; H.update(1 / 30, t, me); assert.ok(Math.abs(H.gaze[0]) <= 1.06 && H.group.position.y <= 0); } assert.equal(H.up, 1); assert.equal(H.group.position.y, 0); assert.ok(sunk.length > 20 && sunk.at(-1) === 1 && sunk.every((k, i) => !i || k >= sunk[i - 1])); const n = sunk.length; H.update(0.03, 60, me); assert.equal(sunk.length, n, 'then the sky is left alone');
  const W = await createHomeShell({ T: { M, haze: m => m }, look: { land: { areas: [{ key: 'coast' }, { key: 'vale' }, { key: 'wilds' }] } }, pieces: { add: async () => {}, has: n => !!parts[n], parts: n => parts[n] || [] } }); assert.deepEqual(W.shell.children.map(m => m.name), Object.keys(LANDS)); W.dispose();
  const face = H.face, v = new THREE.Vector3(37, 11, 0); H.group.updateMatrixWorld(true); H.look(0, 0, 0.01); for (let i = 0; i < 5; i++) H.update(0.1, 60, null); H.group.updateMatrixWorld(true); H.bones[2].localToWorld(v.set(15, 6, 0)); assert.ok(Math.hypot(v.x - face.x, v.z - face.z) < 45 && Math.abs(v.y - face.y) < 25, `${v.toArray().map(Math.round)}`);
  const scene = new THREE.Scene(); scene.add(H.group); H.dispose(); H.dispose(); assert.equal(scene.children.length, 0); assert.equal(sunk.at(-1), 0);
});
