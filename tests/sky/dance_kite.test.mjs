// WOLKENTUIN: Kite Weather, the dance with a recorded song (web/sky/echo/dance_kite.js, dance_song.js, art/sky/kite_song.py), without a picture and without a loudspeaker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { DANCES, NAMES, SIX, beatOf, fresh, poseOf } from '../../web/sky/echo/dances.js';
import { createDancer, pose } from '../../web/sky/echo/dance_body.js';
import { createSong, frontOf, lengthOf, LEAD, PAD } from '../../web/sky/echo/dance_song.js';
import { FILES } from '../../web/sky/files.js';
import { FACES } from '../../web/sky/people.js';
import { ICONS } from '../../web/sky/icons.js';

const K = DANCES.kite, STEP = 1 / 60, flat = P => Object.values(P).flat(), file = new URL('../../web/sky/assets/song/kite.mp3', import.meta.url);
const ball = f => { const s = Math.sin(f[3]), c = Math.cos(f[3]), out = -0.05 * s + 0.12 * c; return [f[0] + out * Math.sin(f[4]), f[1] - 0.05 * c - 0.12 * s, f[2] + out * Math.cos(f[4])]; }; // where the ball of the foot is
test('32 beats of its own: verse, climb, the kite, and home again without a jump', () => {
  assert.equal(K.beats, 32); assert.ok(K.bpm >= 105 && K.bpm <= 112); assert.ok(lengthOf(K) > 17 && lengthOf(K) < 20); assert.deepEqual(NAMES.filter(k => DANCES[k].song), ['kite']); assert.ok(!SIX.includes('kite'));
  const a = flat(poseOf('kite', 0, fresh())), z = flat(poseOf('kite', 32 - 1e-7, fresh())); a.forEach((v, i) => assert.ok(Math.abs(v - z[i]) < 1e-3, 'number ' + i));
  const top = b => Math.max(poseOf('kite', b, fresh()).L[1], poseOf('kite', b, fresh()).R[1]); assert.ok(top(4) < 1.2 && top(18) > 1.2 && top(20) > top(18) && top(22) > top(20) && top(27.2) > 1.55, 'the hands climb');
  for (const [up, down] of [[23.72, 24], [24.72, 25]]) assert.ok(poseOf('kite', up, fresh()).R[1] - poseOf('kite', down, fresh()).R[1] > 0.35, 'a pull on ' + down);
  for (let i = 0; i < 320; i++) { const g = K.gaze(i / 10); assert.ok(g.every(Number.isFinite)); assert.ok(FACES[K.face(i / 10)], K.face(i / 10)); }
});
test('a foot on the floor stands still: only a foot in the air goes somewhere', () => {
  const P = fresh(), was = {}; let moved = 0, air = 0; for (let i = 0; i <= 32 / STEP; i++) { poseOf('kite', i * STEP, P); let up = 0; for (const x of ['l', 'r']) { const b = ball(P[x]); assert.ok(b[1] > 0.034, 'never in the floor'); if (b[1] > 0.0355) up++; else if (was[x] && was[x][1] <= 0.0355) assert.ok(Math.hypot(b[0] - was[x][0], b[2] - was[x][2]) < 1e-3, `${x} slides at ${i * STEP}`); if (was[x]) moved += Math.hypot(b[0] - was[x][0], b[2] - was[x][2]); was[x] = b; } if (up === 2) air++; }
  assert.ok(moved > 3, 'and he does step: ' + moved); assert.equal(air * STEP < 0.3, true, 'always one foot on the floor');
});
function doll() { const bones = {}, mk = (n, p, x, y, z) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); p?.add(b); return bones[n] = b; }, H = mk('hips', null, 0, 0.865, 0), s = mk('spine', H, 0, 0.1, 0), c = mk('chest', s, 0, 0.13, 0), k = mk('neck', c, 0, 0.19, 0); mk('head', k, 0, 0.08, 0);
  for (const [x, d] of [['l', 1], ['r', -1]]) { const h = mk('hand_' + x, mk('forearm_' + x, mk('upperarm_' + x, mk('shoulder_' + x, c, d * 0.03, 0.13, 0), d * 0.11, 0, 0), d * 0.136, -0.164, 0), d * 0.136, -0.164, 0); mk('fingers_' + x, h, d * 0.05, -0.06, 0); mk('thumb_' + x, h, d * 0.02, -0.02, 0.03); mk('toe_' + x, mk('foot_' + x, mk('shin_' + x, mk('thigh_' + x, H, d * 0.095, -0.04, 0), 0, -0.37, 0), 0, -0.37, 0), 0, -0.05, 0.12); } return { bones }; }
test('wrists, fingers and shoulders join in here, and only here', () => {
  const c = doll(), still = n => Math.abs(c.bones[n].quaternion.w) > 1 - 1e-9; let bent = 0, up = 0; for (let b = 0; b < 32; b += 0.25) { for (const n in c.bones) c.bones[n].quaternion.identity(); pose(c, 'kite', b); if (!still('hand_l') && !still('fingers_r')) bent++; if (!still('shoulder_l')) up++; for (const n in c.bones) assert.ok(Math.abs(c.bones[n].quaternion.length() - 1) < 1e-3, n); } assert.ok(bent > 120 && up > 60, bent + ' ' + up);
  for (const n in c.bones) c.bones[n].quaternion.identity(); for (const k of SIX) for (let b = 0; b < DANCES[k].beats; b++) { pose(c, k, b); for (const n of ['hand_l', 'hand_r', 'shoulder_l', 'fingers_l', 'thumb_r']) assert.ok(still(n), k + ' ' + n); }
  let ms = 0; const D = createDancer(() => ms); D.set('kite'); assert.equal(D.look(0, 0, 0, 0), undefined); for (let i = 0; i < 30; i++) { ms += 16; D.body(c, 0.016); } const g = D.look(1, 2, 3, 0); assert.ok(g[2] > 6 && Math.abs(g[0] - 1) < 4); D.set('moon'); for (let i = 0; i < 60; i++) D.body(c, 0.016); assert.equal(D.look(0, 0, 0, 0), undefined);
});
test('the song: small, in the list of files, long enough for the loop, and the picture for its button is there', () => {
  assert.ok(statSync(file).size < 200000); assert.ok(FILES['song/kite.mp3']); assert.ok(ICONS.includes(K.icon)); const b = readFileSync(file); let i = 0, n = 0; while (i + 4 < b.length) { assert.equal(b[i], 0xff); const br = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][b[i + 2] >> 4], pad = b[i + 2] >> 1 & 1; assert.equal(b[i + 2] >> 2 & 3, 0, '44100'); i += Math.floor(144000 * br / 44100) + pad; n++; }
  assert.ok((n - 1) * 1152 / 44100 >= lengthOf(K) + 2 * LEAD, 'frames'); assert.equal(lengthOf(K) * 44100, 784000); assert.equal(frontOf(K, lengthOf(K) + 2 * LEAD), LEAD); assert.equal(frontOf(K, lengthOf(K) + 2 * LEAD + 0.034), LEAD + PAD);
});

function desk() { // a sound card of numbers
  const log = [], par = v => ({ value: v, cancelScheduledValues() {}, setTargetAtTime(x) { this.value = x; } }), ctx = { currentTime: 5, log, createGain: () => ({ gain: par(1), connect() {}, disconnect() {} }), decodeAudioData(b, ok) { ok({ duration: lengthOf(K) + 2 * LEAD }); }, createBufferSource() { const s = { playbackRate: par(1), connect() {}, start(t, o) { s.from = o; s.on = true; log.push(s); }, stop() { s.on = false; } }; return s; } }; return ctx;
}
const card = () => { const ctx = desk(), T = { ctx, mus: {}, music: 1, loud: 1 }, w = { ms: 1.8e12, asked: [], tap: T }; w.S = createSong({ audio: { get tap() { return w.tap; } }, clock: () => w.ms, get: async u => { w.asked.push(u); if (w.none) throw Error('no'); return new ArrayBuffer(8); } }); w.go = (s, vol = 1, d = K) => { for (let i = 0; i < s * 50; i++) { w.ms += 20; ctx.currentTime += 0.02; w.S.play(d, vol); } }; w.on = () => ctx.log.filter(s => s.on); w.ctx = ctx; return w; }, tick = () => new Promise(r => setTimeout(r, 5));
test('asked for once and only when somebody dances it; it begins on the beat of the clock and there is one of it', async () => {
  const w = card(); w.S.play(null); assert.equal(w.asked.length, 0); w.tap.music = 0; w.go(0.1); assert.equal(w.asked.length, 0, 'music off'); w.tap.music = 1; w.go(0.1); await tick(); assert.equal(w.asked.length, 1); assert.match(w.asked[0], /assets\/song\/kite\.mp3$/); w.go(0.1); const s = w.on()[0]; assert.equal(w.on().length, 1); assert.ok(Math.abs((s.from - LEAD) - (w.ms / 1000 - 0.08) % lengthOf(K)) < 0.03, 'on the beat'); assert.ok(s.loop && Math.abs(s.loopEnd - s.loopStart - lengthOf(K)) < 1e-9);
  assert.ok(Math.abs((s.from - LEAD) * K.bpm / 60 - beatOf(K, w.ms - 80)) < 0.06, 'the same beat as the legs'); w.go(40); assert.equal(w.S.starts, 1, 'twice round and never begun again'); w.go(1, 0.3); assert.equal(w.on().length, 1); w.S.play(null); assert.equal(w.on().length, 0); w.go(0.2); assert.equal(w.asked.length, 1); assert.equal(w.on().length, 1);
});
test('it stays on the beat: a little faster or slower for a little, again on the beat after a sleep, on a new sound card too', async () => {
  const w = card(); w.go(0.1); await tick(); w.go(1); w.ms += 40; w.go(0.1); assert.notEqual(w.on()[0].playbackRate.value, 1); w.go(12); assert.equal(w.S.starts, 1); assert.ok(Math.abs(w.S.off) < 0.02); assert.equal(w.on()[0].playbackRate.value, 1); w.ms += 7000; w.go(0.1); assert.equal(w.S.starts, 2); assert.equal(w.on().length, 1); assert.ok(Math.abs(w.S.off) < 0.02);
  w.tap = null; w.go(0.2); const c = desk(); w.tap = { ctx: c, mus: {} }; w.go(0.1); assert.equal(c.log.length, 1, 'unpacked again for the new one'); assert.equal(w.asked.length, 1);
});
test('no file: it says so, and the notes of the game play instead', async () => { const w = card(); w.none = true; w.go(0.1); await tick(); w.go(0.1); assert.equal(w.S.failed(K), true); assert.equal(w.on().length, 0); w.go(5); assert.equal(w.asked.length, 1); w.ms += 61000; w.none = false; assert.equal(w.S.failed(K), false); w.go(0.1); await tick(); w.go(0.1); assert.equal(w.asked.length, 2); assert.equal(w.on().length, 1, 'a minute later once more'); assert.ok(K.lead.length === 64 && K.bass.length === 64); });
