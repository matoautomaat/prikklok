// WOLKENTUIN, the lion turtles: they live (swim, breathe, look, blink, call), nothing jumps, and the land on their back stays where it is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync, existsSync, readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createBodies, paddle, PHASE, BODY, JOINT } from '../../web/sky/echo/turtle_body.js';
import { createTurtleVoice, tone, CALL } from '../../web/sky/echo/turtle_voice.js';
import { pack, tris, file, stage, points } from './turtle_kit.mjs';

const P = pack('lionturtle'), N = pack('shellnear'), haze = m => m, whole = l => 2 * tris(P['lb_head_' + l]) + 4 * tris(P['lb_limb_' + l]) + tris(P['lb_tail_' + l]) + 2 * tris(P['lb_trunk_' + l]) + 2 * (tris(P['lb_lid_u_' + l]) + tris(P['lb_lid_d_' + l])) + 2 * tris(P['lb_hair_' + l]);
const live = async (tier, o = {}) => { const s = stage(tier), B = await createBodies({ ...s, haze }); return { ...s, B, b: B.make({ level: B.level, ...o }) }; };

test('sharp on a PC, light on a phone, very light far away', () => {
  const shell = tris(N.lt_shell) + tris(N.lt_growth); assert.ok(whole('h') + shell <= 95000, `PC ${whole('h') + shell}`); assert.ok(whole('m') + shell <= 45000, `phone ${whole('m') + shell}`); assert.ok(whole('f') <= 3400, `far ${whole('f')}`); assert.ok(whole('h') > 2.4 * whole('m'));
  assert.ok(statSync(file('lionturtle.pack')).size < 900e3); assert.ok(statSync(file('shellnear.pack')).size < 450e3); for (const f of ['lion', 'scute', 'mane']) { assert.ok(statSync(file(f + '_s.webp')).size < 220e3, f + '_s'); assert.ok(statSync(file(f + '.webp')).size < 900e3, f); } for (const f of ['lion_n', 'scute_n']) { assert.ok(statSync(file(f + '.webp')).size < 900e3, f); assert.ok(!existsSync(file(f + '_s.webp')), 'a phone never loads ' + f); }
});
test('a stroke goes round without a jump, pulls slowly, and never two paws the same', () => {
  for (const back of [false, true]) for (let u = 0; u < 2; u += 0.005) { const p = paddle(u, 1, back), q = paddle(u + 0.005, 1, back), r = paddle(u + 1, 1, back); for (const k in p) { assert.ok(Math.abs(p[k] - q[k]) < (k === 'pull' ? 0.05 : 0.03), k); assert.ok(Math.abs(p[k] - r[k]) < 1e-9, k); assert.ok(Math.abs(p[k]) <= 1, k); } }
  assert.equal(new Set(PHASE).size, 4); assert.ok(paddle(0.2, 1).yaw * paddle(0.2, -1).yaw < 0, 'left is the mirror of right');
});
test('its bones: every point hangs on them for exactly one, and at rest the mouth is shut', async () => {
  for (const tier of ['low', 'medium', 'high']) { const { b } = await live(tier); assert.equal(b.bones.length, 33); for (const m of b.meshes) { const w = m.geometry.attributes.skinWeight, i = m.geometry.attributes.skinIndex; if (!w) continue; for (let k = 0; k < w.count; k += 5) { assert.ok(Math.abs(w.getX(k) + w.getY(k) + w.getZ(k) + w.getW(k) - 1) < 1e-5); assert.ok(i.getX(k) < 33 && i.getW(k) < 33); } } assert.ok(b.bones[6].rotation.z > JOINT.open * 0.5); assert.equal(b.meshes.some(m => m.name === 'lt_mane'), tier !== 'low'); assert.equal(!!b.wake, false); b.dispose(); }
});
test('it moves all the time, slowly, and never jumps: ten minutes of living', async () => {
  const { b } = await live('medium', { puffs: true }); let was = null, most = 0, far = 0, blinks = 0, shut = false, t = 0; const me = { x: 60, y: 1, z: 20 }, first = points(b.meshes[1], 97), lid = b.bones[7]; assert.ok(b.wake);
  for (let i = 0; i < 12000; i++) { t += 0.05; if (i === 3000) b.open(CALL.long); if (i === 6000) b.look(1.15, 0.2, 3); b.update(0.05, t, me); const q = b.bones.map(o => [o.rotation.x, o.rotation.y, o.rotation.z]); if (was) q.forEach((a, j) => { if (j > 6 && j < 13) return; for (let k = 0; k < 3; k++) most = Math.max(most, Math.abs(a[k] - was[j][k])); }); was = q; const s = lid.rotation.z < 0; if (s && !shut) blinks++; shut = s; assert.ok(Math.abs(b.gaze[0]) <= BODY.turn + 1e-9); }
  assert.ok(most < 0.075, `at most ${most.toFixed(3)} rad in 1/20 s`); assert.ok(blinks > 60 && blinks < 260, `blinks ${blinks}`); b.group.updateMatrixWorld(true); points(b.meshes[1], 97).forEach((p, i) => { far = Math.max(far, p.distanceTo(first[i])); }); assert.ok(far > 3, 'the paws are somewhere else');
});
test('only the animal moves: nothing of it ever comes over the land you stand on (loose hair only over the very edge, above your head)', async () => {
  const { b } = await live('medium'); let t = 0; for (const [a, n] of [[0, 0], [1.15, 0.36], [-1.15, 0.36], [1.15, -0.3], [0.5, 0.36]]) { b.look(a, n, 0.01); for (let i = 0; i < 4; i++) b.update(0.05, t += 0.05, null); for (let i = 0; i < 11; i++) { b.update(0.05, t += 1.05, null); if (b.gaze[0] !== a) b.look(a, n, 0.01); b.group.updateMatrixWorld(true); for (const m of b.meshes) if (m.isSkinnedMesh) for (const p of points(m, 23)) assert.ok(p.y < -0.5 || Math.hypot(p.x / 75, p.z / 55) > (m.name === 'lt_mane' && p.y > 2 ? 0.88 : 0.96), `${m.name} at ${p.toArray().map(v => v.toFixed(1))} looking ${a}`); } }
});
test('what grows on the rim stands beyond the land, not in the way of anybody', () => { for (const p of N.lt_growth) { const A = p.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i) * 8, y = A.getY(i) * 8, z = A.getZ(i) * 8; assert.ok(Math.hypot(x / 75, z / 55) > 1.0 || y < -2, `${[x, y, z].map(Math.round)}`); } } });
test('face and mane are left out of the picture only when nothing of them can be in it', async () => {
  const { b } = await live('medium', { spec: { ...BODY } }), l = b.meshes.filter(m => m.frustumCulled && m.isSkinnedMesh); assert.deepEqual(l.map(m => m.name).sort(), ['lt_head', 'lt_mane']); let t = 0; for (const [a, n] of [[0, 0], [1.15, 0.36], [-1.15, 0.36], [1.15, -0.3]]) { b.look(a, n, 0.01); for (let i = 0; i < 8; i++) { b.update(0.05, t += 1.05, null); b.group.updateMatrixWorld(true); for (const m of l) for (const p of points(m, 11)) assert.ok(p.distanceTo(m.boundingSphere.center) < m.boundingSphere.radius - 3, `${m.name} ${p.distanceTo(m.boundingSphere.center)}`); } }
});
test('when the mouth opens nothing hangs like a string between the two jaws', async () => {
  for (const tier of ['medium', 'high']) { const { b } = await live(tier), m = b.meshes.find(o => o.name === 'lt_head'), I = m.geometry.index, jaw = b.bones[6], p = [0, 1, 2].map(() => new THREE.Vector3());
    const edges = z => { jaw.rotation.z = z; b.group.updateMatrixWorld(true); const l = []; for (let i = 0; i < I.count; i += 3) { p.forEach((v, k) => m.getVertexPosition(I.getX(i + k), v)); l.push([Math.max(p[0].distanceTo(p[1]), p[1].distanceTo(p[2]), p[2].distanceTo(p[0])), p[0].x, Math.abs(p[0].z)]); } return l; };
    const shut = edges(JOINT.open), wide = edges(-0.35), front = Math.max(...shut.map(q => q[1])) - 9, long = wide.filter((q, i) => shut[i][1] > front && q[0] - shut[i][0] > 1.5); assert.equal(long.length, 0, `${tier}: ${long.length} stretched, ${long[0]?.map(v => v.toFixed(1))}`); b.dispose(); }
});
test('it looks at you with its eyes, blinks shut on request, and opens its mouth for the call', async () => {
  const { b } = await live('high'), me = { x: 70, y: 1, z: 40 }; let best = 0, t = 0; for (let i = 0; i < 2400; i++) { b.update(0.05, t += 0.05, me); best = Math.max(best, -b.gaze[0]); } const [a] = b.glance(me); assert.ok(a < 0, 'you are on its right'); assert.ok(best > 0.25, 'it turned to you: ' + best);
  b.close(1); b.update(0.05, t += 0.05, me); assert.ok(b.bones[7].rotation.z < 0); b.open(4); let jaw = 1; for (let i = 0; i < 80; i++) { b.update(0.05, t += 0.05, me); jaw = Math.min(jaw, b.bones[6].rotation.z); } assert.ok(jaw < -0.1); b.update(0.05, t, me); assert.equal(b.calling, -1);
});
test('the voice: low, softly in and out, silent while nothing may sound', () => {
  assert.equal(createTurtleVoice(() => null).call(), false); assert.equal(createTurtleVoice(() => ({ tap: null })).call({ far: true }), false); assert.ok(tone(0).g === 0 && tone(1).g < 1e-9); for (let u = 0; u <= 1; u += 0.01) { const q = tone(u), r = tone(Math.min(1, u + 0.01)); assert.ok(q.f > 35 && q.f < 90 && q.g <= 1); assert.ok(Math.abs(q.g - r.g) < 0.12); assert.ok(tone(u, 2).f < q.f); } assert.ok(CALL.every[0] >= 180, 'only now and then');
});
test('an old lion: the joints are those it was made with, the eyes slant, the nose breathes and hair moves', async () => {
  const py = readFileSync(new URL('../../art/sky/turtle_head.py', import.meta.url), 'utf8'), l = py.match(/^N0, N1, N2, HJ = (.*?)#/m)[1].match(/A\([^)]*\)/g).map(q => q.slice(2, -1).split(',').map(Number)); assert.deepEqual([JOINT.n0, JOINT.n1, JOINT.n2, JOINT.head], l); assert.equal(JOINT.slant, +py.match(/SLANT = ([\d.]+)/)[1]);
  const { b } = await live('medium'), face = b.meshes.find(m => m.name === 'lt_head'), mane = b.meshes.find(m => m.name === 'lt_mane'), L = face.geometry.attributes.aLoose; let nose = 0, wind = 0; for (let i = 0; i < L.count; i++) { if (L.getX(i) < -0.3) nose++; if (L.getX(i) > 0.2) wind++; } assert.ok(nose > 8, `nostrils ${nose}`); assert.ok(wind > 200, `mane ${wind}`); assert.ok(mane.geometry.attributes.aLoose.count > 1000);
  b.update(0.05, 1, null); assert.ok(b.bones[7].rotation.x * b.bones[8].rotation.x < 0, 'left mirrors right'); assert.ok(JOINT.open - b.bones[6].rotation.z < 0.05, 'the mouth is shut'); assert.ok(b.bones[6].rotation.z < JOINT.open, 'and not pressed');
});
