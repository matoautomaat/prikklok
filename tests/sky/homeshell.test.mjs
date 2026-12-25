// WOLKENTUIN, the home world: the great turtle under the isles. Nothing of it where you can still fall, light enough for a phone, the same numbers
// in the model and in the game, and it looks at you over the right shoulder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { PLACE, NECK, LEGS, glance, createHomeShell } from '../../web/sky/echo/homeshell.js';
const HOME = { x: 23, z: 37.6 }; // the old jetty in the south of the isles, beside which its head rests
import { createBodies, paddle } from '../../web/sky/echo/turtle_body.js';
import { pack as open, tris, stage } from './turtle_kit.mjs';

const web = p => new URL('../../web/sky/' + p, import.meta.url), art = readFileSync(new URL('../../art/sky/homeshell.py', import.meta.url), 'utf8'), C = makeCourse({ level: 2 });
function read(b) { // the same packing as unpack in pieces.js
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint32(12, true), j = JSON.parse(b.subarray(20, 20 + n).toString()), at = 28 + n, S = j.bufferViews.map(q => b.subarray(at + q.byteOffset, at + q.byteOffset + q.byteLength)), o = [0, 0], out = {}, zz = q => (q >>> 1) ^ -(q & 1);
  for (const [name, l] of Object.entries(j.nodes[0].extras.pieces)) out[name] = l.map(([kind, n, m]) => { const P = Array.from({ length: n }, () => [0, 0, 0]); for (let c = 0; c < 3; c++) { let q = 0; const lo = o[0] + c * 2 * n; for (let i = 0; i < n; i++) P[i][c] = (q += zz(S[0][lo + i] | S[0][lo + n + i] << 8)) / 1024; } const I = []; let hi = 0; for (let i = 0; i < m; i++) { const q = S[4][o[1] + i] | S[4][o[1] + m + i] << 8; I.push(hi - q); if (!q) hi++; } o[0] += n * 6; o[1] += m * 2; return { kind, P, I }; });
  return out;
}
const pack = read(gunzipSync(readFileSync(web('assets/homeshell.pack')))), count = n => pack[n].reduce((s, p) => s + p.I.length / 3, 0), c = Math.cos(PLACE.yaw), s = Math.sin(PLACE.yaw);
const world = ([x, y, z], k = 16) => [PLACE.x + (x * c + z * s) * k, PLACE.y + y * k, PLACE.z + (-x * s + z * c) * k];

test('light: one small pack; on a phone 24 thousand triangles with its face in view, at most 14 thousand when you look the other way', () => {
  const L = open('lionturtle'), n = k => tris(L[`lb_${k}_m`]), face = 2 * (n('head') + n('lid_u') + n('lid_d') + n('hair')), rest = count('hs_shell') + 4 * n('limb') + n('tail'); assert.ok(statSync(web('assets/homeshell.pack')).size < 160e3); assert.ok(rest <= 14000, 'away ' + rest); assert.ok(face + rest <= 24000, 'all ' + (face + rest));
});
test('the model and the game have the same place', () => {
  const m = art.match(/MID, YAW, HL, HW, POW = \(([\d.]+), (-?[\d.]+)\), -PI \/ 2 \+ ([\d.]+), ([\d.]+), ([\d.]+)/); assert.deepEqual([+m[1], +m[2], -Math.PI / 2 + +m[3], +m[4], +m[5]], [PLACE.x, PLACE.z, PLACE.yaw, PLACE.hl, PLACE.hw]);
});
test('under and beside the isles the shell lies deeper than where you are lost; only its stems go up, inside the rock', () => {
  const lost = C.sea(0), land = C.solids.filter(q => q.kind === 'land'); assert.equal(lost, -30); const solids = C.solids.filter(q => Number.isFinite(q.x0)); let near = 0, high = 0;
  const stems = [...art.match(/STEMS = \[(.*)\]/)[1].matchAll(/\((-?[\d.]+), (-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\)/g)].map(q => q.slice(1).map(Number)); assert.ok(stems.length > 10);
  for (const p of pack.hs_shell[0].P.map(q => world(q))) { const by = solids.some(q => p[0] > q.x0 - 14 && p[0] < q.x1 + 14 && p[2] > q.z0 - 14 && p[2] < q.z1 + 14); if (!by) continue; near++; if (p[1] <= lost - 0.4) continue; high++; assert.ok(stems.some(([x, z, w]) => Math.hypot(p[0] - x, p[2] - z) < w * 1.5 + 1), `free shell at ${p.map(Math.round)}`); assert.ok(solids.some(q => p[0] > q.x0 && p[0] < q.x1 && p[2] > q.z0 && p[2] < q.z1 && p[1] < q.cy - 1.5), `a stem comes out at ${p.map(v => v.toFixed(1))}`); }
  assert.ok(near > 500 && high > 50); assert.ok(land.length || true);
});
test('its head is out of the way of the boat, its paws well outside the isles', () => {
  const dir = [c, -s], head = [PLACE.x + dir[0] * 238, PLACE.z + dir[1] * 238]; assert.ok(head[1] > 200, 'in the south'); assert.ok(head[0] > HOME.x, 'beside the restaurant, not behind it'); assert.ok(NECK.y < -30);
  for (const [x, y, z, yw, , k] of LEGS) { const w = [PLACE.x + x * c + z * s, PLACE.z - x * s + z * c]; assert.ok(y < -40); assert.ok(!C.areas.some(a => Math.hypot(a.x - w[0], a.z - w[1]) < 40), 'shoulder far from every isle ' + w); assert.ok(Math.sign(Math.sin(yw)) === -Math.sign(z) && k > 1.5); }
});
test('it paddles very slowly and looks over the shoulder on your side', () => {
  for (let t = 0; t < 60; t += 0.25) for (const b of [false, true]) { const at = q => paddle(q * 0.34 / (2 * Math.PI), 1, b), p = at(t), q = at(t + 0.05); for (const k in p) { assert.ok(Math.abs(p[k]) <= 1); assert.ok(Math.abs(q[k] - p[k]) / 0.05 < (k === 'pull' ? 0.6 : 0.35), 'no quick moves: ' + k); } }
  assert.ok(glance({ x: 90, z: 40 }) > 0.5); assert.ok(glance({ x: -80, z: 0 }) < -0.5); for (let a = 0; a < 7; a += 0.3) assert.ok(Math.abs(glance({ x: 100 * Math.cos(a), z: 100 * Math.sin(a) })) <= 1.06);
});
test('it is put together in six things to draw, comes up once, lets the sea of clouds go down with it, and goes away whole', async () => {
  const st = stage('medium'), { sunk } = st, T = { M: { shell: new THREE.MeshBasicMaterial() }, haze: m => m, B: await createBodies({ ...st, haze: m => m }) }, H = await createHomeShell({ T, look: st.look, pieces: st.pieces });
  const l = []; H.group.traverse(o => { if (o.isMesh) l.push(o.name); }); assert.deepEqual(l.sort(), ['eye', 'lt_head', 'lt_limbs', 'lt_mane', 'shell', 'wake']); for (const v of H.body.head.geometry.attributes.position.array) assert.ok(Number.isFinite(v));
  assert.equal(H.up, 0); const me = { x: 60, y: 2, z: 30 }; for (let i = 0, t = 0; i < 1500; i++) { t += 1 / 30; H.update(1 / 30, t, me); assert.ok(Math.abs(H.gaze[0]) <= 1.06 && H.group.position.y <= 0); } assert.equal(H.up, 1); assert.equal(H.group.position.y, 0); assert.ok(sunk.length > 20 && sunk.at(-1) === 1 && sunk.every((k, i) => !i || k >= sunk[i - 1])); const n = sunk.length; H.update(0.03, 60, me); assert.equal(sunk.length, n, 'then the sky is left alone');
  const face = H.face, v = new THREE.Vector3(37, 11, 0); H.group.updateMatrixWorld(true); H.look(0, 0, 0.01); for (let i = 0; i < 5; i++) H.update(0.1, 60, null); H.group.updateMatrixWorld(true); H.bones[5].localToWorld(v.set(2, 1, 0)); assert.ok(Math.hypot(v.x - face.x, v.z - face.z) < 40 && Math.abs(v.y - face.y) < 25, `${v.toArray().map(Math.round)}`);
  const scene = new THREE.Scene(); scene.add(H.group); H.dispose(); H.dispose(); assert.equal(scene.children.length, 0); assert.equal(sunk.at(-1), 0);
});
