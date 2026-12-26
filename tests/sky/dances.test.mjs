// WOLKENTUIN: the dances and the list of friends (web/sky/echo/dances.js, dance_body.js, dance.js, online.js), without a picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { DANCES, NAMES, SIX, WORD, danceOf, beatOf, poseOf, fresh } from '../../web/sky/echo/dances.js';
import { createDancer, pose } from '../../web/sky/echo/dance_body.js';
import { eighth } from '../../web/sky/echo/dance.js';
import { cleanDoing } from '../../web/sky/echo/mates_say.js';
import { rowsOf, beside, LAND } from '../../web/sky/echo/online.js';
import { LANDS } from '../../web/sky/courses.js';

const flat = P => Object.values(P).flat();
test('six dances with notes and two with a recorded song (dance_kite.test.mjs, dance_fan.test.mjs), each with a name in English and Chinese, whole bars, and a word that the line lets through', () => {
  assert.ok(SIX.length <= 6); assert.deepEqual(NAMES.filter(k => !SIX.includes(k)), ['kite', 'fan']); assert.equal(NAMES[0], 'sunny');
  for (const k of NAMES) { const d = DANCES[k]; assert.match(d.name[0], /^[A-Z][A-Za-z ]+$/); assert.match(d.name[1], /\p{Script=Han}/u); assert.equal(d.beats % 4, 0); for (const r of [d.lead, d.bass, d.bell, ...Object.values(d.drum)].filter(Boolean)) assert.equal(d.beats * 2 % r.length, 0, k + ' ' + r); assert.equal(cleanDoing([WORD + k, 'idle', 5]).what, WORD + k); assert.equal(danceOf(WORD + k), k); }
  for (const w of ['dance.', 'dance.constructor', 'dance.toString', 'sunny', '', null, 7, 'book']) assert.equal(danceOf(w), '');
});
test('hands and feet stay where arms and legs reach, and nothing jumps, also not over the end of the dance', () => {
  for (const k of NAMES) { const d = DANCES[k], a = fresh(); for (let i = 0; i < d.beats * 40; i++) {
    poseOf(k, i / 40, a); assert.ok(flat(a).every(Number.isFinite)); for (const f of [a.l, a.r]) assert.ok(f[1] > 0.06 && f[1] < 0.5, k + ' foot ' + f); assert.ok(a.l[0] > a.r[0], k + ': the legs do not cross'); assert.ok(a.y > -0.32 && a.y < 0.22);
  }
    let ms = 0; const D = createDancer(() => ms), c = doll(); D.set(k); let was = null; for (let i = 0; i < d.beats * 60000 / d.bpm * 0.06 * 1.2; i++) { ms += 1000 / 60; D.body(c, 1 / 60); if (i < 5) continue; const now = flat(D.P).slice(0, -1); if (was) now.forEach((v, j) => assert.ok(Math.abs(v - was[j]) < 0.2, `${k} ${D.beat} number ${j}`)); was = now; }
    assert.ok(Math.abs(Math.sin(poseOf(k, d.beats - 1e-6).spin / 2)) < 0.01, k + ' ends as it began'); }
});
test('the same beat for everybody, whoever began first', () => {
  const at = 1.798e12; for (const k of NAMES) { const d = DANCES[k]; assert.equal(beatOf(d, at + 12345), beatOf(d, at + 12345)); const step = 60000 / d.bpm; assert.ok(Math.abs((beatOf(d, at + step) - beatOf(d, at) + d.beats) % d.beats - 1) < 0.01); assert.ok(beatOf(d, -5) >= 0); }
});
function doll() { // the bones of rig.py, near enough
  const bones = {}, mk = (n, p, x, y, z) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); p?.add(b); return bones[n] = b; }; const H = mk('hips', null, 0, 0.865, 0), s = mk('spine', H, 0, 0.1, 0), c = mk('chest', s, 0, 0.13, 0), k = mk('neck', c, 0, 0.19, 0); mk('head', k, 0, 0.08, 0);
  for (const [x, d] of [['l', 1], ['r', -1]]) { mk('hand_' + x, mk('forearm_' + x, mk('upperarm_' + x, mk('shoulder_' + x, c, d * 0.03, 0.13, 0), d * 0.11, 0, 0), d * 0.136, -0.164, 0), d * 0.136, -0.164, 0); mk('toe_' + x, mk('foot_' + x, mk('shin_' + x, mk('thigh_' + x, H, d * 0.095, -0.04, 0), 0, -0.37, 0), 0, -0.37, 0), 0, -0.05, 0.12); } return { bones };
}
test('the feet stand where the dance puts them, no bone breaks, and it flows in and out', () => {
  const c = doll(), at = new THREE.Vector3(), P = fresh(); for (const k of NAMES) for (let i = 0; i < DANCES[k].beats * 8; i++) { const b = i / 8; pose(c, k, b); c.bones.hips.updateMatrixWorld(true); poseOf(k, b, P); for (const [x, f] of [['l', P.l], ['r', P.r]]) { c.bones['foot_' + x].getWorldPosition(at); const s = Math.sin(P.spin), o = Math.cos(P.spin), w = [f[0] * o + f[2] * s, f[1], f[2] * o - f[0] * s]; assert.ok(Math.hypot(at.x - w[0], at.y - w[1], at.z - w[2]) < 0.05, `${k} ${b} foot ${x} ${at.toArray()} ${w}`); } for (const n in c.bones) assert.ok(Math.abs(c.bones[n].quaternion.length() - 1) < 1e-3, n); }
  let ms = 0; const D = createDancer(() => ms); D.set('sunny'); for (let i = 0; i < 20; i++) D.body(c, 0.05); assert.equal(D.on, 1); D.set('moon'); for (let i = 0; i < 20; i++) D.body(c, 0.05); assert.equal(D.name, 'moon'); D.set(''); for (let i = 0; i < 20; i++) D.body(c, 0.05); assert.equal(D.on, 0); assert.equal(D.name, '');
});
test('every dance has a tune, never more than eight notes at once', () => {
  for (const k of NAMES) { const d = DANCES[k]; let all = 0; for (let i = 0; i < d.beats * 2; i++) { let n = 0; eighth((w, m, v, l, o) => { n++; assert.ok(['pp', 'gz', 'fl', 'bs', 'bl', 'd_ta', 'd_fr', 'd_wd', 'd_sh', 'd_tap'].includes(w), w); assert.ok(m === 0 || m > 25 && m < 100, w + m); assert.ok(v > 0 && v < 0.6); assert.equal(o.to, 'hand'); }, d, i); assert.ok(n <= 8); all += n; } assert.ok(all > d.beats, k); }
});
test('the list: one line for each person, those with you first, and every land has a name', () => {
  for (const k of LANDS) assert.ok(LAND[k]?.[1], k); const F = n => ({ P: { id: 'x' + n, name: n, look: { who: 'bo' } }, o: {} }), P = (id, name, here) => ({ id, name, who: 'xin', here, doing: '' });
  const L = rowsOf([P('1', 'Bo', 'peak'), P('2', 'An', 'isles'), P('3', 'An', 'fair')], [F('An'), F('Cy')], 'isles'); assert.deepEqual(L.map(r => [r.name, r.here, !!r.F]), [['An', 'isles', true], ['Cy', 'isles', true], ['An', 'fair', false], ['Bo', 'peak', false]]);
  assert.equal(rowsOf([P('1', 'Bo', 'peak')], [F('Bo')], 'isles').length, 1); // sailed away a moment ago
});
test('beside a friend: on a floor at his height, else where he stands', () => {
  const o = { x: 3, y: 2, z: 4, yaw: 1 }, a = beside(o, () => 2.1); assert.ok(Math.abs(Math.hypot(a.x - 3, a.z - 4) - 1.6) < 1e-6); assert.equal(a.y, 2.1); assert.deepEqual(beside(o, () => -1e9), o);
});
