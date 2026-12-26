// The DJ of Coral Beach: a record that goes round without a gap on a beat everybody shares, soft from far and dull behind a rock, silent in a fight; you choose at the stand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { DANCES, beatOf, tempo } from '../../web/sky/echo/dances.js';
import { FLOOR, STAGE } from '../../web/sky/places/skerry_beach.js';
import * as D from '../../web/sky/echo/beach/dj.js';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
const FILE = new URL('../../web/sky/assets/music/coral_nights.mp3', import.meta.url), T = D.TRACK;

test('the record: small, stereo, long enough for the loop and the music on both sides of it', () => {
  assert.ok(statSync(FILE).size < 1.3e6); const b = readFileSync(FILE); let i = 0, n = 0; const RATE = [44100, 48000, 32000], KBIT = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
  while (i + 4 < b.length && b[i] === 0xff && (b[i + 1] & 0xfe) === 0xfa) { const k = KBIT[b[i + 2] >> 4], r = RATE[b[i + 2] >> 2 & 3]; assert.equal(r, 44100); assert.notEqual(b[i + 3] >> 6, 3, 'stereo'); i += Math.floor(144000 * k / r) + (b[i + 2] >> 1 & 1); n++; }
  assert.equal(i, b.length, 'whole frames to the end'); assert.ok(n * 1152 / 44100 >= T.length + 2 * T.pad, 'long enough');
});
test('the loop is whole bars, and every dance ends as it began when the record goes round', () => {
  assert.equal(T.bars * 4 * 60 / T.bpm, T.length); for (const k in DANCES) if (!DANCES[k].song) assert.equal(T.bars * 4 % DANCES[k].beats, 0, k); // a dance with its own song is never danced to the record
  for (let ms = 0; ms < 9e4; ms += 700) { assert.ok(DANCES[D.danceAt(ms)]); assert.equal(D.danceAt(ms), D.danceAt(ms + 9e4 * 1e4)); const s = D.shineAt(ms); assert.ok(s >= 0 && s <= 1); assert.ok(Math.abs(s - D.shineAt(ms + 9e4 * 3)) < 1e-6); }
});
test('full on the dance floor, softer and duller with every step away, silent at the edge', () => {
  assert.ok(Math.hypot(FLOOR.x - STAGE.x, FLOOR.z - STAGE.z) + FLOOR.r <= D.FULL + .3); assert.equal(D.loudAt(8), 1); assert.equal(D.loudAt(D.HEARD), 0);
  for (let d = 1; d < D.HEARD; d++) { assert.ok(D.loudAt(d) <= D.loudAt(d - 1)); assert.ok(D.clearAt(d) <= D.clearAt(d - 1)); assert.ok(D.clearAt(d, 1) < D.clearAt(d) * .5 && D.clearAt(d, 1) > 300); }
});

function stand({ x = STAGE.x + 4, z = STAGE.z, solids = [], dance } = {}) { // a sound card that only writes down what it is asked
  const log = { on: 0, off: 0, at: [], music: [] }, param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} }), node = o => ({ connect() {}, disconnect() {}, ...o });
  const ctx = { currentTime: 0, sampleRate: 48000, createBufferSource: () => node({ context: ctx, start(t, o) { log.on++; log.at.push([t, o]); }, stop() { log.off++; } }), createBiquadFilter: () => (log.low = node({ frequency: param(), Q: param() })), createGain: () => node({ gain: param() }), createStereoPanner: () => node({ pan: param() }), decodeAudioData: async () => ({ duration: 90.4 }) };
  const audio = { quiet: false, music: m => log.music.push(m), hush(on, who, keep) { if (this.quiet === on) return; this.quiet = on; if (!keep) this.music(on ? 'off' : 'walk'); } /* as audio.js: who asks for silence is counted there */, tap: { ctx, mus: node(), musWet: node(), loud: 1, music: .6 } }, me = { x, y: 0, z }; let now = 1.8e12 + 12345;
  const J = D.createDJ({ X: { C: { ground: () => 0, solids }, me, audio, dance, same: { now: () => now }, w: { scene: new THREE.Group(), camera: new THREE.PerspectiveCamera() } }, get: async () => new ArrayBuffer(8) });
  return { J, log, audio, me, ctx, run(s, fight = false) { let r; for (let i = 0; i < s * 60; i++) { now += 1000 / 60; ctx.currentTime += 1 / 60; r = J.update(1 / 60, fight); } return r; }, jump(ms) { now += ms; }, now: () => now };
}
const tick = () => new Promise(r => setTimeout(r, 5));
test('it starts in the bar where everybody is, once, and steps back in when the shared clock moves', async () => {
  const S = stand(); D.PICKS.includes(S.J.pick) && S.J.set('night'); S.run(.1); await tick(); S.run(3); assert.equal(S.log.on, 1); assert.ok(S.J.level > .95);
  const [t, o] = S.log.at[0], run = (o - T.pad + S.ctx.currentTime - t) % T.length, want = S.now() / 1000 % T.length; assert.ok(Math.abs(run - want) < .04, `${run} ${want}`); assert.equal(tempo.bpm, T.bpm); assert.ok(Math.abs(beatOf(DANCES.shore, S.now()) - S.now() / 625 % 16) < 1e-6);
  S.jump(700); S.run(1); assert.equal(S.log.on, 2); S.run(100); assert.equal(S.log.on, 2, 'round the corner of the loop without starting again'); S.J.dispose(); assert.equal(tempo.bpm, 0);
});
test('silent in a fight and in the background, back a little later; far away it stops', async () => {
  const S = stand(); S.J.set('night'); S.run(.1); await tick(); S.run(2); assert.ok(S.J.playing); S.run(.1, true); assert.ok(!S.J.playing); S.run(5, true); assert.ok(!S.J.playing); S.run(1); assert.ok(!S.J.playing, 'first you hear that you won'); S.run(3); assert.ok(S.J.playing);
  const tap = S.audio.tap; S.audio.tap = null; S.run(.1); assert.ok(!S.J.playing); S.audio.tap = tap; S.run(.5); assert.ok(S.J.playing); S.audio.tap.music = 0; S.run(.1); assert.ok(!S.J.playing, 'music is off in the settings'); S.audio.tap.music = .6; S.run(.5); S.me.x = STAGE.x + D.HEARD + 1; S.run(.1); assert.ok(!S.J.playing); S.J.dispose();
});
test('a rock in between makes it dull and softer, a palm does not', async () => {
  const x = STAGE.x + 30, rock = r => [{ kind: 'cyl', x: x - 5, z: STAGE.z, r, y: 4.6, h: 5 }], res = []; for (const solids of [[], rock(.3), rock(3)]) { const S = stand({ x, solids }); S.J.set('night'); S.run(.1); await tick(); S.run(4); res.push([S.J.level, S.log.low.frequency.value]); S.J.dispose(); }
  assert.deepEqual(res[1], res[0]); assert.ok(res[2][0] < res[0][0] * .75); assert.ok(res[2][1] < res[0][1] * .4);
});
test('the button: another track, silence, and round again; the music of the land waits only while something plays', async () => {
  const S = stand(); S.J.set('night'); S.run(.1); await tick(); S.run(1); const seen = [S.J.label]; S.J.hold(true); assert.equal(S.audio.quiet, true); S.J.next(); assert.equal(S.run(.1), false); assert.ok(!S.J.playing); assert.equal(tempo.bpm, 0); seen.push(S.J.label); S.J.next(); seen.push(S.J.label); S.J.hold(false); assert.equal(S.audio.quiet, false); assert.deepEqual(S.log.music, ['off', 'walk']); S.J.next(); assert.equal(S.J.pick, 'night');
  assert.equal(new Set(seen).size, 3); for (const k of D.PICKS) for (const [en, cn] of Object.values(D.SAY[k])) { assert.match(en, /^[ -~]+$/); assert.match(cn, /[一-鿿]/); } S.J.dispose();
});
test('a dance with a song of its own: the record waits, and comes back in the bar where everybody is', async () => {
  let tune = ''; const S = stand({ dance: () => ({ tune }) }); S.J.set('night'); S.run(.1); await tick(); S.run(1); assert.ok(S.J.playing); tune = 'shore'; S.run(1); assert.ok(S.J.playing, 'a dance on his beat');
  for (const k of ['kite', 'fan']) { tune = k; assert.equal(S.run(1), true, 'the music of the land stays away'); assert.ok(!S.J.playing, k); tune = ''; S.run(1); assert.ok(S.J.playing); } assert.equal(S.log.on, 3); S.J.dispose();
});
