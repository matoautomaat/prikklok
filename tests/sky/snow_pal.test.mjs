// Tuantuan, the living snowman: his size and his shape, his eight sounds, and that he does what the quest, the trail and the film ask of him.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createPal, FAST, HEIGHT } from '../../web/sky/echo/snow/pal.js';
import { ACTS } from '../../web/sky/echo/snow/pal_acts.js';
import { SOUNDS } from '../../web/sky/echo/snow/pal_sounds.js';
import { createVoice } from '../../web/sky/echo/snow/pal_voice.js';
import { readPack } from '../../web/sky/echo/beasts.js';
const SKY = new URL('../../web/sky/', import.meta.url), raw = readFileSync(new URL('assets/snow_pal.pack', SKY)), DT = 1 / 60;
const look = { toon: () => new THREE.MeshLambertMaterial(), Q: { outline: true, shadow: true }, U: {} };
async function make(more = {}) { const scene = new THREE.Scene(), K = { w: { scene, look }, me: { x: 0, y: 0, z: 3 }, tier: 'low', ...more }, T = createPal(K, { get: async () => raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), picture: async () => new THREE.Texture() }); assert.ok(T.place(0, 0, 0, 0) === T); T.update(DT); assert.equal(await T.ready, true); T.next = 1e9; return { T, scene, K }; }
const run = (T, sec, f = null) => { for (let i = 0, n = Math.round(sec / DT); i < n; i++) { f?.(i * DT); T.update(DT); } }, healthy = T => { scan(T); };
function scan(T) { const m = T.root.getObjectByName('Tuantuan').children[0].children.find(o => o.isSkinnedMesh); for (const x of m.skeleton.boneMatrices) assert.ok(Number.isFinite(x) && Math.abs(x) < 9, 'a bone is lost'); }

test('small and light: 14 bones, 4500 / 1650 / 560 triangles, one picture', () => {
  assert.ok(raw.length <= 150000, raw.length); const f = readPack(new Uint8Array(gunzipSync(raw))).find(Boolean), t = f.ranges.map(r => r[1] / 3); assert.ok(f.bones.length <= 14); assert.ok(t[0] <= 4500 && t[1] <= 1650 && t[2] <= 560, t.join()); let top = 0; for (let i = 1; i < f.geo.P.length; i += 3) top = Math.max(top, f.geo.P[i]); assert.ok(top > 1.1 && top < 1.3 && HEIGHT === 1.05);
  const n = Object.fromEntries(f.bones.map((b, i) => [i, b[0]])); for (let i = 0; i < f.geo.P.length / 3; i++) if (f.geo.W[i * 4] < 255) for (let k = 0; k < 3; k++) if (f.geo.W[i * 4 + k]) assert.ok(/^(hips|chest|head|p[lr][12])$/.test(n[f.geo.J[i * 4 + k]]), 'snow must not hang on his hat');
});
test('eight sounds after each other in a file of at most 60 kB', () => {
  const size = readFileSync(new URL('assets/say/pal.mp3', SKY)).length; assert.ok(size <= 60000, size); assert.deepEqual(Object.keys(SOUNDS).sort(), ['happy', 'hello', 'la', 'look', 'sad', 'sneeze', 'tired', 'wow']); let end = 0; for (const [k, [a, d]] of Object.entries(SOUNDS)) { assert.ok(a >= end - .001 && d > .4 && d < 2, k); end = a + d; } assert.ok(end <= size / 5000 + .1);
});
test('his voice: softer further away, silent beyond 22 metres and when the game is silent', async () => {
  const said = [], c = { currentTime: 0, createGain: () => ({ gain: { value: 1, setTargetAtTime() {} }, connect() {}, disconnect() {} }), createBufferSource: () => ({ playbackRate: { value: 1 }, connect() {}, start(...a) { said.push(a); }, stop() {} }), decodeAudioData(b, ok) { ok({}); } }, audio = { tap: { ctx: c, sfx: {}, wet: {}, loud: 1 } }, V = createVoice({ audio, me: { x: 0, z: 0 } }, { get: async () => new ArrayBuffer(8) });
  V.load(); await new Promise(ok => setTimeout(ok, 5)); V.say('happy', { x: 1, z: 0 }); assert.ok(V.say('happy', { x: 1, z: 0 }, true)); assert.equal(said.at(-1)[1], SOUNDS.happy[0]); assert.equal(V.say('happy', { x: 40, z: 0 }, true), false); audio.tap = null; assert.equal(V.say('happy'), false); assert.equal(createVoice({}).say('sad'), false); V.dispose();
});
test('everything he can do ends by itself and leaves every bone where it belongs', async () => {
  const { T } = await make(); for (const k in ACTS) { let done = false; T.do(k, { id: 'leaf', then: () => { done = true; } }); run(T, ACTS[k].loop ? 2 : ACTS[k].long / 2); healthy(T); if (ACTS[k].loop) T.stop(); else run(T, ACTS[k].long / 2 + .1); assert.ok(done, k); healthy(T); } T.dispose();
});
test('pop, sneeze and offer are promises; a cap under the snow before he comes up', async () => {
  const { T } = await make(); T.do('hide'); run(T, 1); assert.equal(T.what, 'hide'); assert.ok(T._.out[T._.AT.up] < -.8); for (const f of [() => T.pop(), () => T.sneeze(), () => T.offer('shell'), () => T.offer('tea'), () => T.offer('nothing like this')]) { let ok = false; const p = f().then(() => { ok = true; }); run(T, 7.2); await p; assert.ok(ok); } assert.ok(Math.abs(T._.out[T._.AT.up]) < .05); T.dispose();
});
test('slow he hops, quick he rolls, and he stands up again the right way round', async () => {
  const { T } = await make(); let z = 0; const go = v => () => { z += v * DT; T.place(0, 0, z, 0); }; run(T, 1.5, go(1.6)); assert.ok(!T.rolls); run(T, 1.5, go(FAST + 1.5)); assert.ok(T.rolls); healthy(T); run(T, 1.2, go(0)); assert.ok(!T.rolls); run(T, 2, go(0)); healthy(T); T.ball(true); run(T, .5); assert.ok(T.rolls); T.ball(null); run(T, 2); assert.ok(!T.rolls); T.dispose();
});
test('rolled up he is a clean ball: snow on it, scarf round it, the rest inside, the hat above; boots come out only when he is nearly upright', async () => {
  const { T } = await make(), m = T.root.getObjectByName('Tuantuan').children[0].children.find(o => o.isSkinnedMesh), g = m.geometry.attributes.pfT, seen = new Set(); let z = 0; const go = v => () => { z += v * DT; T.place(0, 0, z, 0); };
  for (let i = 0; i < g.count; i++) { const k = g.getW(i), r = Math.hypot(g.getX(i), g.getY(i) - .30, g.getZ(i)); seen.add(k); if (k === 1) assert.ok(Math.abs(r - .335) < 1e-4, r); else if (k === 4) assert.ok(r > .3355 && r < .3655, r); else if (k) assert.ok(r < 1e-4, r); } assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4]);
  run(T, 1, go(1.6)); const hat = new THREE.Vector3(), bone = readPack(new Uint8Array(gunzipSync(raw))).find(Boolean).bones, i = bone.findIndex(b => b[0] === 'x_bowl'), b = bone[i], M = new THREE.Matrix4();
  const high = () => { hat.set(b[2], b[3], b[4]).applyMatrix4(M.fromArray(m.skeleton.boneMatrices, i * 16)); assert.ok(hat.y > .50, hat.y); }; for (let k = 0; k < 90; k++) { go(5.2)(); T.update(DT); high(); } assert.equal(T._.face.ball, 1); assert.equal(T._.face.boots, 1);
  let n = 0; for (let k = 0; k < 120; k++) { T.update(DT); high(); if (T.rolls && T._.face.boots < .98) { n++; const a = T._.angle % (Math.PI * 2), off = Math.min(a, Math.PI * 2 - a); assert.ok(off < .45, off); } } assert.ok(!T.rolls); assert.equal(T._.face.boots, 0);
});
test('habits come every 12 to 20 seconds, and never while somebody speaks, whatever the dice say', async t_ => {
  let seed = 1; t_.mock.method(Math, 'random', () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }); // twenty throws, each the same every time
  for (let n = 1; n <= 20; n++) {
    seed = n * 7919; const { T } = await make({ land: 'skerry' }); const saw = []; let was = '', t = 0; T.next = 1; run(T, 75, () => { t += DT; const b = ['sneeze', 'offer', 'tea'].includes(T.what) ? T.what : ''; if (b && b !== was) saw.push([b, t]); was = b; }); assert.ok(saw.length >= 3 && saw.length <= 6, saw.length); for (let i = 1; i < saw.length; i++) { assert.notEqual(saw[i][0], saw[i - 1][0]); assert.ok(saw[i][1] - saw[i - 1][1] >= 11.9); assert.notEqual(saw[i][0], 'tea', 'iced tea is for warm lands'); }
    T.next = 99; for (let i = 0; T.what && i < 20 / DT; i++) T.update(DT); assert.equal(T.what, '', 'what he was doing comes to an end'); T.next = 0; run(T, .1); assert.ok(T.busy, 'a habit begins as soon as he has nothing else to do'); T.quiet = true; assert.ok(!T.busy); T.next = 0; run(T, 25); assert.ok(!T.busy); T.dispose();
  }
});
test('from outside: sad, bowl, give and sing go up and come back without a trace', async () => {
  const { T, scene } = await make(); T.quiet = true; run(T, 1); const rest = [...T._.out]; for (const k of ['sad', 'bowl', 'give', 'sing']) { T[k](1); run(T, 1); healthy(T); if (k === 'sad') assert.ok(T._.out[T._.AT.big] < -.1); if (k === 'bowl') assert.ok(T._.out[T._.AT.bu] > .1); if (k === 'give') assert.ok(scene.getObjectByName('snow feather').visible); T[k](0); run(T, 1.5); } assert.equal(scene.getObjectByName('snow feather').visible, false); T._.out.forEach((x, i) => assert.ok(Math.abs(x - rest[i]) < .09, `channel ${i}`)); T.float(true); run(T, 1); assert.ok(T.floats); T.float(false); run(T, 1); T.dispose();
});
test('where he stands long a frost flower grows, and at the end nothing of him is left', async () => {
  const { T, scene } = await make(); T.quiet = true; run(T, 12.5); assert.ok(scene.getObjectByName('snow flower')?.visible); assert.ok(T.calls >= 1 && T.calls <= 4 && T.tris > 500); let told = false; T.do('sit', { then: () => { told = true; } }); T.fade(0); run(T, .1); T.end(); T.end(); T.update(DT); assert.ok(told); assert.equal(scene.children.length, 0);
});
test('he hurts nobody and he stands in no list', () => {
  const src = readdirSync(new URL('echo/snow/', SKY)).filter(f => f.startsWith('pal')).map(f => readFileSync(new URL('echo/snow/' + f, SKY), 'utf8')).join('\n'); assert.ok(!/combat\/|rules\/|team\.js|trade/.test(src)); assert.ok(!readFileSync(new URL('echo/rules/species.js', SKY), 'utf8').includes('snow_pal'));
});
