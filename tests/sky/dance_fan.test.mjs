// WOLKENTUIN: Big Fan, the street dance that friends end in one pose (web/sky/echo/dance_fan.js, art/sky/fan_song.py), without a picture and without a loudspeaker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { DANCES, SIX, beatOf, fresh, poseOf, tempo } from '../../web/sky/echo/dances.js';
import { createDancer } from '../../web/sky/echo/dance_body.js';
import { ALONE, BESIDE, places } from '../../web/sky/echo/dance_fan.js';
import { lengthOf, LEAD } from '../../web/sky/echo/dance_song.js';
import { FILES } from '../../web/sky/files.js';
import { FACES } from '../../web/sky/people.js';
import { ICONS } from '../../web/sky/icons.js';

const K = DANCES.fan, flat = P => Object.values(P).flat(), at = (b, G) => poseOf('fan', b, fresh(), G), PARTS = [undefined, { turn: 2.5, level: 0, side: -1, n: 3 }, { turn: -1, level: 1, side: 1, n: 2 }, { turn: 0, level: 0.5, side: 0, n: 3 }];
const ball = f => { const s = Math.sin(f[3]), c = Math.cos(f[3]), out = -0.05 * s + 0.12 * c; return [f[0] + out * Math.sin(f[4]), f[1] - 0.05 * c - 0.12 * s, f[2] + out * Math.cos(f[4])]; };
test('32 beats, low, no jump in the numbers, whatever your place in the fan is', () => {
  assert.equal(K.beats, 32); assert.ok(K.bpm >= 110 && K.bpm <= 120); assert.ok(!SIX.includes('fan')); assert.ok(ICONS.includes(K.icon)); assert.ok(K.lead.length === 64 && K.bass.length === 64);
  for (const G of PARTS) { let was = flat(at(0, G)); for (let i = 1; i <= 6400; i++) { const now = flat(at((i / 200) % 32, G)); now.forEach((v, j) => { assert.ok(Number.isFinite(v)); assert.ok(Math.abs(v - was[j]) < 0.075, `number ${j} jumps at ${i / 200}: ${v - was[j]}`); }); was = now; } }
  let low = 0; for (let b = 0; b < 24; b += 0.25) low += at(b).y / 96; assert.ok(low < -0.13, 'bent knees: ' + low); for (let i = 0; i < 320; i++) { assert.ok(K.gaze(i / 10).every(Number.isFinite)); assert.ok(FACES[K.face(i / 10)]); }
});
test('a foot on the floor stands still, in the two jumps both go', () => {
  for (const G of PARTS) { const P = fresh(), was = {}; for (let i = 0; i <= 32 * 60; i++) { const b = (i / 60) % 32; poseOf('fan', b, P, G); let up = 0; for (const x of ['l', 'r']) { const q = ball(P[x]), s = Math.sin(P.spin), c = Math.cos(P.spin), w = [q[0] * c + q[2] * s, q[1], q[2] * c - q[0] * s]; assert.ok(w[1] > 0.034, 'never in the floor ' + b); if (w[1] > 0.0365) up++; else if (was[x] && was[x][1] <= 0.0365) assert.ok(Math.hypot(w[0] - was[x][0], w[2] - was[x][2]) < 0.004, `${x} slides at ${b}`); was[x] = w; } if (up === 2) assert.ok(b > 27.2 && b < 28 || b > 31.2 && b < 32, 'both in the air at ' + b); } }
});
test('who is what in the fan: the same on every phone, in front low, behind high, each to his own side, and they all look one way', () => {
  const F = [{ id: 'c', x: 0, z: 1.5, yaw: 0.1 }, { id: 'a', x: 1.6, z: 0, yaw: -0.3 }, { id: 'b', x: -1.6, z: -1.4, yaw: 0.2 }], P = places(F), Q = places([F[2], F[0], F[1]].map(q => ({ ...q, x: q.x + 0.02, z: q.z - 0.02 }))); assert.deepEqual([...P.keys()].sort(), ['a', 'b', 'c']);
  for (const q of F) { const a = P.get(q.id), b = Q.get(q.id); assert.equal(a.level, b.level); assert.equal(a.side, b.side); assert.ok(Math.abs(q.yaw + a.turn - (F[0].yaw + P.get('c').turn)) < 1e-9, 'one way'); } assert.equal(P.get('c').level, 0); assert.equal(P.get('b').level, 1); assert.equal(P.get('a').side, 1); assert.equal(P.get('b').side, -1);
  const y = id => at(29.5, P.get(id)).y; assert.ok(y('c') < y('a') - 0.1 && y('a') < y('b') - 0.1, 'low, middle, high'); const l = at(29.5, P.get('a')), r = at(29.5, P.get('b')); assert.ok(l.L[0] > 0.5 && l.R[0] > -0.15 && r.R[0] < -0.5 && r.L[0] < 0.15, 'the arms go out to his own side');
  assert.equal(places([F[0]]).get('c'), ALONE); assert.equal(places([F[0], { id: 'z', x: 0, z: 1.5 + BESIDE + 0.1, yaw: 0 }]).get('z'), ALONE); assert.equal(places([F[0], { id: 'y', x: 0, z: 5, yaw: 0 }, { id: 'z', x: 0, z: 8.5, yaw: 0 }]).get('z').n, 3, 'a chain of friends is one fan');
  const E = places(F, { x: 9, z: 0 }); for (const q of F) assert.ok(Math.abs(Math.sin(q.yaw + E.get(q.id).turn) - 1) < 0.01, 'to who looks'); assert.equal(E.get('a').level, 0, 'nearest to you is low'); assert.equal(E.get('b').level, 1); assert.equal(E.get('c').side, -1);
  const face = places([{ id: 'a', x: 0, z: 0, yaw: 0 }, { id: 'b', x: 0, z: 2, yaw: Math.PI }]); assert.equal(face.get('a').turn, 0); assert.ok(Math.abs(Math.abs(face.get('b').turn) - Math.PI) < 1e-6); for (const q of face.values()) assert.ok(Object.values(q).every(Number.isFinite));
});
function doll() { const bones = {}, mk = (n, p, x, y, z) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); p?.add(b); return bones[n] = b; }, H = mk('hips', null, 0, 0.865, 0), s = mk('spine', H, 0, 0.1, 0), c = mk('chest', s, 0, 0.13, 0), k = mk('neck', c, 0, 0.19, 0); mk('head', k, 0, 0.08, 0);
  for (const [x, d] of [['l', 1], ['r', -1]]) { const h = mk('hand_' + x, mk('forearm_' + x, mk('upperarm_' + x, mk('shoulder_' + x, c, d * 0.03, 0.13, 0), d * 0.11, 0, 0), d * 0.136, -0.164, 0), d * 0.136, -0.164, 0); mk('fingers_' + x, h, d * 0.05, -0.06, 0); mk('thumb_' + x, h, d * 0.02, -0.02, 0.03); mk('toe_' + x, mk('foot_' + x, mk('shin_' + x, mk('thigh_' + x, H, d * 0.095, -0.04, 0), 0, -0.37, 0), 0, -0.37, 0), 0, -0.05, 0.12); } return { bones }; }
test('nobody changes places in the middle of the pose, and only this dance has places', () => {
  assert.deepEqual(Object.keys(DANCES).filter(k => DANCES[k].group), ['fan']); let ms = 0; const c = doll(), D = createDancer(() => ms), go = b => { ms = (3200 + b) * 60000 / K.bpm; for (let i = 0; i < 30; i++) D.body(c, 0.016); return D.P.y; }, A = PARTS[1], B = PARTS[2]; D.set('fan');
  D.part = A; go(20); const low = go(29); D.part = B; assert.equal(go(29), low, 'not now'); go(33); assert.ok(go(61) > low + 0.2, 'in the next round'); assert.ok(Math.abs(D.P.spin - B.turn) < 1e-6);
});
test('the song: small, in the list, long enough, and the parts of the dance are the beats of the drum', () => {
  const file = new URL('../../web/sky/assets/song/fan.mp3', import.meta.url), b = readFileSync(file); assert.ok(statSync(file).size < 200000); assert.ok(FILES['song/fan.mp3']); let i = 0, n = 0; while (i + 4 < b.length) { assert.equal(b[i], 0xff); i += Math.floor(144000 * [0, 32, 40, 48, 56, 64, 80, 96, 112, 128][b[i + 2] >> 4] / 44100) + (b[i + 2] >> 1 & 1); n++; }
  assert.equal(Math.round(lengthOf(K) * 44100 * 1e6) / 1e6, 756000); assert.ok((n - 1) * 1152 / 44100 >= lengthOf(K) + 2 * LEAD); for (const q of [1, 2, 3, 5]) assert.ok(Math.min(at(q).L[1], at(q).R[1]) < 1.03, 'a fist is down on ' + q);
});
test('where a DJ plays a dance with its own song keeps its own beat, the others go on his', () => {
  const ms = 1.8e12 + 4321; try { tempo.bpm = 96; for (const k of Object.keys(DANCES)) { const d = DANCES[k], b = ms / 60000 * (d.song ? d.bpm : 96) % d.beats; assert.ok(Math.abs(beatOf(d, ms) - b) < 1e-6, k); } } finally { tempo.bpm = 0; }
});
