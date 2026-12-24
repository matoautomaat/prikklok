// WOLKENTUIN: what the one you play feels: a face at the right moment, eyes that go to what is near, and a small voice that is mostly silent.
//   node --test tests/sky/feel.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createFeel, nearby, DROWSY } from '../../web/sky/echo/feel.js';
import { createThroat, voices, WHO, KINDS } from '../../web/sky/echo/voices.js';
import { createAudio } from '../../web/sky/audio.js';

const real = globalThis.fetch; globalThis.fetch = async u => (String(u).startsWith('file:') ? new Response(fs.readFileSync(fileURLToPath(String(u).split('?')[0]))) : real(u));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} }); globalThis.self ??= globalThis;
const { createPeople, PEOPLE, FACES } = await import('../../web/sky/people.js');
const dice = (s = 7) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const at = o => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, ground: {}, ...o });
function rig({ sights = null, heard = true, R = dice() } = {}) {
  const said = [], X = {}, F = createFeel({ R, sights, audio: () => ({ voice() {}, grunt: (k, o) => { if (heard) said.push([k, o.vol]); return heard; } }) }), s = { p: at(), who: 'lan', still: 0, idle: 0, night: 0, busy: false, lens: null };
  return { F, X, s, said, go(sec, each) { for (let t = 0; t < sec; t += 1 / 30) { each?.(t); F.update(1 / 30, s, X); } return X.feel.now; } };
}

/* ---------- the voice ---------- */
test('everybody you can be has a voice of his own, with every kind in it', () => {
  assert.deepEqual(Object.keys(WHO).sort(), Object.keys(PEOPLE).sort()); const none = () => () => {}, S = voices({ V: none, N: none, air: none, rnd: (a, b) => (a + b) / 2 }); for (const w in WHO) for (const k of KINDS) assert.ok(S[`g_${w}_${k}`][1] <= 1.6 && S[`g_${w}_${k}`][0] <= 0.3, `${w} ${k}: short and soft`);
  const f = Object.values(WHO).map(q => q.f).sort((a, b) => a - b); for (let i = 1; i < f.length; i++) assert.ok(f[i] / f[i - 1] > 1.2, 'you hear who it is');
});
test('a jump is nearly always heard, a second jump in the air too, and the other sounds stay rare', () => {
  for (const seed of [1, 2, 3, 4, 5]) { const T = createThroat(dice(seed)); let n = 0, up = 0, high = 0; for (let t = 0; t < 120; t += 1.2) { n++; if (T.ask('jump', t) > 0) up++; if (T.ask('leap', t + 0.45) > 0) high++; } assert.ok(up / n > 0.85, `${up} of ${n}`); assert.ok(high / n > 0.85, `${high} of ${n}`); }
  for (const seed of [1, 2, 3]) { const T = createThroat(dice(seed)); let n = 0, v = 0; for (let t = 0; t < 300; t += 0.9) { n++; if (T.ask('climb', t) > 0) v++; } assert.ok(v >= 5 && v <= n / 5, `${v} of ${n}`); }
  assert.equal(createThroat().ask('song', 1), 0);
});
test('a hard landing is mostly heard, a hit always, and every loudness stays soft', () => {
  const T = createThroat(dice(3)); let n = 0; for (let t = 0; t < 600; t += 20) { const v = T.ask('land', t); if (v) n++; assert.ok(v <= 1); } assert.ok(n >= 18, String(n)); for (let t = 700; t < 720; t += 2) assert.ok(T.ask('ouch', t) > 0);
});
function pretend() {
  let now = 0; const made = [], par = () => { const p = { value: 0 }; for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'setTargetAtTime', 'cancelScheduledValues']) p[k] = () => p; return p; }, node = () => ({ connect: q => q, disconnect() {}, gain: par(), pan: par(), frequency: par(), Q: par(), delayTime: par(), threshold: par(), ratio: par(), attack: par(), release: par(), knee: par(), playbackRate: par() });
  const ctx = { state: 'running', sampleRate: 48000, destination: {}, get currentTime() { return now; }, made, async suspend() {}, async resume() {}, async close() {}, pass(dt) { now += dt; }, createBuffer: (c, n, r) => { const d = Array.from({ length: c }, () => new Float32Array(n)); return { length: n, numberOfChannels: c, duration: n / r, getChannelData: i => d[i] }; }, createBufferSource() { const s = node(); return Object.assign(s, { start() { made.push(s); }, stop() {} }); } };
  for (const k of ['Gain', 'StereoPanner', 'WaveShaper', 'DynamicsCompressor', 'BiquadFilter', 'Convolver', 'Delay']) ctx['create' + k] = node; return ctx;
}
test('the machine: real sound for each of the five, never the same one twice, only the voice you have is kept, and it follows the sound setting', () => {
  const ctx = pretend(), A = createAudio(ctx); try {
    assert.equal(A.grunt('jump'), false, 'nobody yet'); for (const w in WHO) {
      A.voice(w); const mine = () => A.test.sizes().filter(([k]) => k.startsWith('g_')); let last = null; for (const k of KINDS) for (let i = 0; i < 3; i++) { ctx.pass(2); const n = ctx.made.length; assert.equal(A.grunt(k, { vol: 0.8 }), true, `${w} ${k}`); const b = ctx.made[n].buffer, d = b.getChannelData(0); let top = 0; for (const x of d) { assert.ok(Number.isFinite(x)); top = Math.max(top, Math.abs(x)); } assert.ok(top > 0.03 && top < 0.7, `${w} ${k} ${top}`); if (k !== 'yawn') assert.notEqual(b, last); last = b; }
      assert.ok(mine().every(([k]) => k.startsWith(`g_${w}_`))); assert.ok(mine().reduce((a, [, b]) => a + b, 0) < 2.2e6);
    }
    A.voice('somebody'); assert.equal(A.grunt('jump'), true, 'who has no voice keeps the last one'); A.set({ sfx: 0 }); const n = ctx.made.length; assert.equal(A.grunt('jump'), false); assert.equal(ctx.made.length, n); A.set({ sfx: 1 }); assert.equal(A.grunt('song'), false);
  } finally { A.close(); } assert.equal(A.grunt('jump'), false);
});

/* ---------- the face ---------- */
test('every face is there, and a face that is asked for by hand goes before everything', () => {
  for (const [k, l] of Object.entries(FACES)) assert.ok(l.length === 2 && l.every(n => Number.isInteger(n) && n >= 0 && n < 8), k);
  const src = fs.readFileSync(new URL('../../web/sky/echo/feel.js', import.meta.url), 'utf8'); for (const m of src.matchAll(/react\((\[.*?\]\]|'\w+')/g)) for (const w of m[1].matchAll(/'(\w+)'/g)) assert.ok(FACES[w[1]], w[1]);
});
test('a hard landing: eyes shut and teeth, then a breath, then yourself again; a soft one does nothing', () => {
  const G = rig(); G.go(1); G.F.on({ type: 'land', v: -8 }); assert.equal(G.go(0.1), ''); G.F.on({ type: 'land', v: -20 }); assert.equal(G.go(0.1), 'squeeze'); assert.equal(G.go(0.4), 'puff'); assert.equal(G.go(0.6), '');
});
test('a jump makes a face only when it is heard; a gem makes you glad, a bounce surprises you first', () => {
  const Q = rig({ heard: false }); Q.go(1); for (let i = 0; i < 40; i++) { Q.F.on({ type: 'jump', k: 'jump' }); assert.equal(Q.go(0.05), ''); Q.go(2); } const G = rig(); let n = 0; for (let i = 0; i < 40; i++) { const k = G.said.length; G.F.on({ type: 'jump', k: 'jump' }); assert.equal(G.go(0.05), G.said.length > k ? 'hup' : ''); n += G.said.length > k; G.go(3); } assert.ok(n > 32, String(n));
  G.F.on({ type: 'gem' }); assert.equal(G.go(0.1), 'happy'); G.go(3); G.F.on({ type: 'bounce' }); assert.equal(G.go(0.1), 'wow'); assert.equal(G.go(0.6), 'happy'); assert.equal(G.go(1.5), '');
});
test('leaning on a rock: teeth together, now and then a breath, a strain that is heard, and it stops at once', () => {
  const G = rig(); G.go(1); G.X.push = 1; const seen = new Set(); G.go(8, () => seen.add(G.X.feel?.now)); assert.ok(seen.has('effort') && seen.has('puff')); const n = G.said.length; assert.ok(n >= 1 && n <= 4, String(n)); assert.ok(G.said.every(q => q[0] === 'push')); G.X.push = 0; assert.equal(G.go(0.4), ''); G.go(4); assert.equal(G.said.length, n);
});
test('nothing to do for a long time: heavy eyes and a yawn, at night sooner; the first step and you are awake', () => {
  const G = rig(); let yawned = false; const idle = t => { G.s.still = G.s.idle = t; if (G.X.feel?.now === 'yawn') yawned = true; }; G.go(DROWSY.day - 1, idle); assert.equal(G.X.feel.mood, ''); G.go(DROWSY.day + 30, t => idle(t + 1)); assert.equal(G.X.feel.mood, 'sleepy'); assert.ok(yawned); G.s.still = G.s.idle = 0; G.go(0.6); assert.deepEqual([G.X.feel.mood, G.X.feel.now], ['', '']);
  const N = rig(); N.s.night = 1; N.s.still = N.s.idle = DROWSY.night + 1; N.go(0.2); assert.equal(N.X.feel.mood, 'sleepy'); N.s.busy = true; N.go(0.2); assert.equal(N.X.feel.mood, '', 'not while something happens');
});

/* ---------- the eyes ---------- */
test('you look at what is near and before you, not behind you and not far; you smile at a friend, and after a while you look ahead again', () => {
  let l = [{ k: 'far', x: 0, y: 1, z: 30 }, { k: 'back', x: 0, y: 1, z: -2 }]; const G = rig({ sights: q => q.push(...l.map(o => ({ ...o }))) }); G.go(4); assert.equal(G.X.feel.at, null);
  l.push({ k: 'pet', x: 1, y: 0.4, z: 2, like: true }); let on = 0, off = 0, smile = 0; G.go(30, () => { const F = G.X.feel; if (F.at) { on++; assert.ok(Math.abs(F.at.x - 1) < 1e-9); if (F.mood === 'smile') smile++; } else off++; }); assert.ok(on > 150 && off > 60, `${on} ${off}`); assert.equal(smile, on); l = []; G.go(1); assert.equal(G.X.feel.at, null);
});
test('something rare: big eyes the first time, not again', () => {
  const G = rig({ sights: q => q.push({ k: 'king', x: 0, y: 1, z: 3, wow: true }) }); let n = 0, was = ''; G.go(40, () => { const f = G.X.feel?.now; if (f === 'wow' && was !== 'wow') n++; was = f; }); assert.equal(n, 1);
});
test('a part that looks by itself is left alone, and for a picture you look into the lens', () => {
  const G = rig({ sights: () => assert.fail('nobody asked') }); G.X.look = [1, 1, 1]; G.go(2); G.X.look = null; G.s.lens = { x: 1, y: 2, z: 3 }; G.go(0.2); assert.deepEqual({ ...G.X.feel.at }, { x: 1, y: 2, z: 3 });
});
test('what is around: animals, people, guests and a lucky cat, only near ones, and a part that is not there is no trouble', () => {
  assert.deepEqual(nearby({}, at(), []), []); const b = (x, more) => ({ id: x, B: {}, b: { x, y: 0, z: 1, h: 0.6 }, ...more });
  const l = nearby({ pack: { list: [b(1), b(2, { taken: true }), b(40)] }, home: { list: [] }, wild: { list: new Map([['a', b(3, { wild: { stage: 0 } })], ['b', b(3, { wild: { elder: true } })], ['c', b(3, { bye: 1 })]]) }, village: { folk: [{ i: 0, P: { on: true, x: 2, y: 0, z: 0, size: 1 } }, { i: 1, P: { on: false, x: 0, y: 0, z: 0 } }] }, resto: { at: { x: 1, y: 0, z: 1 }, crowd: { folk: () => [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0, off: true }] } }, finds: { cats: [{ id: 'k', x: 1, y: 0, z: 1, vis: 1 }, { id: 'l', x: 1, y: 0, z: 1, vis: 0 }] } }, at(), [], [{ k: 's', x: 0, y: 0, z: 2 }]);
  assert.deepEqual(l.map(q => q.k), ['p1', 'wa', 'wb', 'v0', 'r0', 'ck', 's']); assert.deepEqual(l.filter(q => q.wow).map(q => q.k), ['wb', 'ck']); assert.ok(l.every(q => [q.x, q.y, q.z].every(Number.isFinite)));
});

/* ---------- on the figure ---------- */
const mat = () => { const m = new THREE.MeshBasicMaterial(), c = m.clone.bind(m); m.sk = { u: { skQ: { value: new THREE.Vector4() } } }; m.clone = () => { const q = c(); q.sk = { u: { skQ: { value: new THREE.Vector4() } } }; return q; }; return m; };
const P = await createPeople(new THREE.Scene(), { toon: mat, tier: 'high', U: { wind: { value: new THREE.Vector3(1, 0, 0.3) } } });
test('the figure: an own mouth from the first picture, it blinks, the eyes go where you look and closed eyes look nowhere', async () => {
  for (const who of Object.keys(PEOPLE)) {
    const f = P.make('t', { who, palette: 0, umbrella: 0 }, { me: true }); for (let k = 0; k < 3; k++) await Promise.all(f.pics.map(p => p.ready)); const u = f.sight; assert.deepEqual(u.skCell.value.toArray(), [0, 0, 0, 0], `${who}: the mouth of the drawing itself`);
    let T = 1; const go = (sec, X, each) => { for (let k = 0; k < sec * 30; k++) { P.pose(f, at({ speed: 0, glide: false, dead: 0 }), 0, 0, 0, 0, 1 / 30, T += 1 / 30, X); f.root.updateMatrixWorld(true); each?.(); } };
    let shut = 0, n = 0; go(20, {}, () => { n++; if (f.cell === 2) shut++; assert.ok(Math.abs(u.skLook.value.x) < 0.07 && Math.abs(u.skLook.value.y) < 0.11); }); assert.ok(shut > 2 && shut < n * 0.12, `${who} blinks ${shut} of ${n}`);
    const far = { feel: { now: '', mood: '', at: { x: 3, y: 1.4, z: 0.4 } } }; let most = 0; go(0.5, far, () => { most = Math.max(most, u.skLook.value.x); }); assert.ok(most > 0.015, `${who} ${most}`); go(1, { feel: { now: 'shut', mood: '', at: { x: 3, y: 1.4, z: 0.4 } } }); assert.equal(u.skLook.value.x, 0); assert.equal(f.cell, 2);
    go(0.3, { feel: { now: 'yawn', mood: '', at: null } }); assert.deepEqual([f.cell, f.lips], FACES.yawn); go(0.3, { face: 'happy', feel: { now: 'yawn', mood: 'sleepy', at: null } }); assert.deepEqual([f.cell, f.lips], FACES.happy, 'by hand goes first'); go(0.1, { feel: { now: '', mood: '', at: { x: NaN, y: 0, z: 0 } } }); assert.ok(Number.isFinite(u.skLook.value.x));
  }
});
