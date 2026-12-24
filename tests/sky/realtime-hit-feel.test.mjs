// What a blow and a coming blow feel like: the order of the hits, the lens, what you hear before an animal strikes, how many voices,
// and the small signs of things you made better. Loudness is worked out from the samples, nobody listened here. No GPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { WEIGH, LONGEST, PUSH, MATTER, createImpact, kindOf, weigh } from '../../web/sky/combat/view_impact.js';
import { MIX, RATE as FULL, boom, cry, hits, low, reply, ring, thump } from '../../web/sky/combat/sound_hits.js';
import { MOST, desk } from '../../web/sky/combat/sound_level.js';
import { LONG, RATE, SHORT, WAYS, createReady, habit, prepare, tick, wayOf } from '../../web/sky/combat/sound_ready.js';
import { TRICKS, trick } from '../../web/sky/combat/sound_tricks.js';
import { SHOWN, createTricks } from '../../web/sky/combat/view_tricks.js';
import { classOf } from '../../web/sky/combat/view_numbers.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const peak = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0), size = b => [].concat(b).reduce((s, v) => s + v, 0);
function above(a, hz, rate) { let l = 0, hi = 0, all = 0; const k = 1 - Math.exp(-2 * Math.PI * hz / rate); for (const v of a) { l += (v - l) * k; hi += (v - l) ** 2; all += v * v; } return hi / all; }

test('light < third < heavy < answer, in how far it gives way, the line, the bits, the ring of the phone and the loudness', () => {
  const order = ['light', 'third', 'heavy', 'answer'];
  for (const k of ['still', 'amp', 'cut', 'bits', 'push']) for (let i = 1; i < 4; i++) assert.ok(k === 'push' && i > 2 ? WEIGH[order[i]][k] >= WEIGH[order[i - 1]][k] : WEIGH[order[i]][k] > WEIGH[order[i - 1]][k], k + ' of ' + order[i]);
  for (let i = 1; i < 4; i++) assert.ok(size(WEIGH[order[i]].buzz) > size(WEIGH[order[i - 1]].buzz)); assert.ok(size(WEIGH.last.buzz) > size(WEIGH.answer.buzz));
  assert.equal(WEIGH.light.push, 0); for (const k in WEIGH) for (const crit of [false, true]) { const w = weigh(k, crit); assert.ok(w.push <= PUSH && PUSH <= .06 && w.still <= LONGEST && LONGEST <= .11, k); }
  assert.equal(kindOf({ answer: true, tier: 'heavy', heavy: true }), 'answer'); assert.equal(kindOf({ answer: true, tier: 'light', broke: true }), 'answer'); assert.equal(kindOf({ answer: true, braced: true }), 'braced');
  const loud = {}; for (const kind of [...order, 'last']) {
    const w = MIX[kind === 'last' ? 'light' : kind], s = new Float32Array(FULL * 1.6), add = (a, v) => { if (v) for (let i = 0; i < a.length && i < s.length; i++) s[i] += a[i] * v; };
    add(thump('fur', kind === 'heavy' || kind === 'answer'), w.body); add(ring(kind === 'third' ? 3 : 1), w.ring); add(low(), w.low); add(cry('vonkel', 0, 'hurt', 0), w.cry); add(reply(), w.reply); if (kind === 'last') add(boom(), 1.5);
    let e = 0; for (let i = 0; i < FULL * .4; i++) e += s[i] ** 2; loud[kind] = Math.sqrt(e / FULL / .4);
  }
  for (let i = 1; i < 4; i++) assert.ok(loud[order[i]] > loud[order[i - 1]], JSON.stringify(loud)); assert.ok(loud.last > loud.heavy, JSON.stringify(loud));
});

function lens(reduced, blows, shake = true) { // blows: [tick, tier]; returns how far the lens was moved at most, and how often it set off
  const camera = new T.PerspectiveCamera(); const nothing = () => {}, ink = new Proxy({}, { get: () => nothing });
  const I = createImpact({ ink, beast: () => null, floor: () => 0, you: () => null, cam: { shake }, camera, input: { tick: nothing } }), P = { x: 0, y: 0, z: 0 }, E = { id: 'a', species: 'vonkel', x: 0, y: 0, z: 2, hp: 50, max: 90 }, F = { player: P, enemies: [E], hero: {} };
  let most = 0, was = 0, starts = 0, up = false; I.settle(F, 1 / 60); I.draw(F, 1 / 60, { reduced });
  for (let i = 0; i < 90; i++) {
    for (const [at, tier, more] of blows) if (at === i) I.hit({ type: 'hit', to: E, from: P, species: 'vonkel', x: 0, y: 0, z: 2, tier, heavy: tier === 'heavy', combo: 3, amount: 9, ...more }, new T.Vector3(0, .8, 1.6));
    I.settle(F, 1 / 60); I.draw(F, 1 / 60, { reduced }); camera.position.set(0, 0, 0); I.look();
    const d = camera.position.length(); most = Math.max(most, d); if (d > was + 1e-4 && !up) { starts++; up = true; } if (d < was - 1e-4) up = false; was = d;
  }
  return { most, starts, turned: Math.abs(camera.quaternion.x) + Math.abs(camera.quaternion.y) + Math.abs(camera.quaternion.z) };
}
test('the lens: small, never turns, one push for two heavy blows close together, and none at all with less movement', () => {
  const one = lens(false, [[4, 'heavy']]), two = lens(false, [[4, 'heavy'], [12, 'heavy']]), light = lens(false, [[4, 'light']]);
  assert.ok(one.most > .02 && one.most <= .09, String(one.most)); assert.equal(light.most, 0); assert.equal(one.turned, 0); assert.ok(two.most <= one.most + 1e-9, 'not added up'); assert.equal(two.starts, one.starts, 'no second push');
  for (const more of [{}, { answer: true }, { crit: true }]) assert.equal(lens(true, [[4, 'heavy', more]]).most, 0); assert.equal(lens(false, [[4, 'heavy']], false).most, 0, 'also with the shake off');
});

test('every kind prepares each blow with its own sound: short, soft edges, heard on a phone, no two the same', () => {
  const seen = new Map();
  for (const { id } of SPECIES) for (const way of WAYS) for (const long of [false, true]) {
    const a = prepare(id, way, long, 0), key = a.subarray(300, 2500).reduce((h, v) => Math.imul(h, 31) + Math.round(v * 400) | 0, 7), name = id + ' ' + way + long;
    assert.equal(a.length, Math.ceil((long ? LONG : SHORT) * RATE)); assert.ok(a.every(Number.isFinite) && peak(a) <= .81 && peak(a) > .1, name); assert.ok(Math.abs(a[0]) < .01 && Math.abs(a[a.length - 1]) < .03, name + ' does not click');
    assert.ok(above(a, 300, RATE) > .3, name + ' on a phone ' + above(a, 300, RATE)); assert.ok(above(a, 5000, RATE) < .5, name + ' is not shrill'); assert.ok(!seen.has(key), name + ' = ' + seen.get(key)); seen.set(key, name);
  }
  assert.ok(new Set(Object.values(MATTER).map(m => m[0])).size >= 6); const t = tick(); assert.ok(t.length / RATE < .1 && above(t, 300, RATE) > .7);
  assert.equal(wayOf({ light: true, id: 'nip', move: 'tail' }), 'bite'); assert.equal(wayOf({ id: 'flare', move: 'breath' }), 'bite'); assert.equal(wayOf({ move: 'slam' }), 'slam');
});

function speakers() {
  const played = [], cut = [], pans = [], node = () => ({ connect() {}, gain: { value: 1, setTargetAtTime() {}, cancelScheduledValues() {} } });
  const ctx = { currentTime: 0, sampleRate: 48000, createGain: node, createStereoPanner: () => { const p = { ...node(), pan: { value: 0 } }; pans.push(p); return p; }, createDynamicsCompressor: () => ({ ...node(), threshold: {}, ratio: {}, attack: {}, release: {}, knee: {} }),
    createBuffer: (c, n, r) => { const d = new Float32Array(n); return { duration: n / r, length: n, getChannelData: () => d }; }, createBufferSource: () => ({ playbackRate: {}, connect() {}, start(at, from) { played.push({ b: this.buffer, at, from, rate: this.playbackRate.value, s: this }); }, stop() { cut.push(this); } }) };
  return { ctx, played, cut, pans, audio: { tap: { ctx, sfx: {}, loud: 1 } } };
}
function coming(where, set = {}) {
  const S = speakers(), E = { id: 'a', species: 'vonkel', hp: 9, x: 0, y: 0, z: 2, cue: null }, F = { enemies: [E], player: {} }, R = createReady(S.audio, () => where); let n = 0; do R.update(F, false); while (R.waiting && n++ < 99);
  return { ...S, E, F, R, begin(q) { E.cue = { t: 0, duration: 1, lock: .4, id: 'flare', move: 'breath', ...set, ...q }; }, run(ticks, still = false) { for (let i = 0; i < ticks; i++) { if (E.cue) E.cue.t += 1 / 60; S.ctx.currentTime += 1 / 60; R.update(F, still); } } };
}
test('you hear it coming: it ends as the line stands still, a tick follows, from its own side, and it stops when you break it off', () => {
  let G = coming({ x: -.8, back: false }); G.begin(); G.run(2); assert.equal(G.played.length, 1); assert.ok(G.R.speaks(G.E)); assert.ok(G.pans[0].pan.value < -.3, 'from the left');
  const p = G.played[0], over = p.at + (p.b.duration - p.from) / p.rate; assert.ok(Math.abs(over - .4) < .04, 'ends at the line: ' + over); G.run(40); assert.equal(G.played.length, 2, 'and one tick'); assert.equal(G.cut.length, 0);
  G = coming({ x: .8, back: true }); G.begin(); G.run(2); assert.ok(G.pans[0].pan.value > .6, 'behind you further aside'); G.run(8); G.E.cue = null; G.run(1); assert.equal(G.cut.length, 1, 'broken off: quiet'); G.run(30); assert.equal(G.played.length, 1);
  G = coming(null); G.begin({ move: 'meteor' }); G.run(4); assert.equal(G.played.length, 1, 'a way it seldom uses is made at once'); G.run(3, true); assert.equal(G.cut.length, 1, 'a pause is quiet');
  G = coming(null); G.E.hp = 0; G.begin(); G.run(30); assert.equal(G.played.length, 0, 'the beaten are silent'); G = coming(null); G.E.boss = true; G.begin(); G.run(30); assert.equal(G.played.length, 1, 'a giant has its own voice, only the tick is the same');
  const none = createReady({}, null); none.update({ enemies: [] }, false); none.update(null, false);
});

test('never more than ' + MOST + ' voices: the least important gives way, a warning stays', () => {
  const { ctx, audio, cut } = speakers(), D = desk(audio.tap), src = () => ({ stop() { cut.push(this); } }), g = { gain: { setTargetAtTime() {} } }; ctx.currentTime = 1; const warn = src(), soft = src();
  assert.ok(D.claim('warn', .1, warn, g, 1, 9)); assert.ok(D.claim('small', .1, soft, g, 1, 9)); for (let i = 0; i < 60; i++) D.claim('hit', .3 + i / 100, src(), g, 1, 9);
  assert.ok(D.voices.length <= MOST && MOST <= 20); assert.equal(cut[0], soft); assert.ok(!cut.includes(warn)); assert.equal(D.claim('small', 1, src(), g, 1, 9), false); ctx.currentTime = 10; assert.ok(D.claim('small', .1, src(), g, 10, 11)); assert.equal(D.voices.length, 1);
  assert.equal(desk(audio.tap), D, 'one desk for everybody');
});

test('the five small effects are drawn and heard, short, and gone again', () => {
  const calls = [], ink = new Proxy({}, { get: (_, k) => (...a) => calls.push([k, ...a]) }), camera = new T.PerspectiveCamera(); camera.position.set(0, 2, -4); camera.updateMatrixWorld(true);
  const W = createTricks({ ink, camera }), F = { player: { x: 0, y: 0, z: 0, yaw: .3 } }, drawn = new Map();
  for (const id of Object.keys(TRICKS)) for (const few of [false, true]) {
    assert.ok(SHOWN[id] <= .4); W.cue({ type: 'trick', trick: id, element: 'fire', radius: 2.4, y: 0 }, new T.Vector3(0, .7, 2)); calls.length = 0; let n = 0; while (W.showing && n++ < 60) W.draw(F, 1 / 60, { reduced: few, low: few });
    assert.ok(n <= 26 && calls.length > 10, id); assert.ok(calls.flat(2).every(v => typeof v !== 'number' || Number.isFinite(v))); if (few) assert.ok(calls.length <= drawn.get(id), id + ' draws no more on a slow phone'); else drawn.set(id, calls.length);
    const notes = trick({ trick: id, element: 'ice' }); assert.ok(notes.length && notes.every(([f, to, len, vol, wave, lag = 0]) => f > 90 && to > 90 && lag + len < .6 && vol <= .3 && f < 2400 && wave), id);
  }
  W.cue({ trick: 'nothing' }, new T.Vector3()); assert.equal(W.showing, 0); assert.deepEqual(trick({ trick: 'nothing' }), []); assert.equal(drawn.size, 5); W.cue({ trick: 'burst' }, new T.Vector3()); W.clear(); assert.equal(W.showing, 0);
  assert.notDeepEqual(trick({ trick: 'burst', element: 'fire' }), trick({ trick: 'burst', element: 'ice' })); assert.ok(habit({ k: 'broken' }).length === 2 && habit({ k: 'dip' }).length && !habit({ k: 'unknown' }).length);
});

test('numbers: the answer and the last blow have their own look, a blocked answer has not', () => {
  const to = { hp: 5 }; assert.equal(classOf({ type: 'hit', answer: true, to, tier: 'heavy' }), 'answer'); assert.equal(classOf({ type: 'hit', combo: 1, answer: true, to: { hp: 0 } }), 'last'); assert.equal(classOf({ type: 'hit', combo: 1, tier: 'light', to }), ''); assert.equal(classOf({ type: 'hit', combo: 1, tier: 'light', to: { id: 'echo', hp: 0 } }), '', 'its double is not the last blow'); assert.notEqual(classOf({ type: 'hit', answer: true, braced: true, to }), 'answer');
});

test('half way it calls once, in its own voice: wild, tired and sly do not sound alike', () => {
  const S = speakers(), K = hits(S.audio), E = { id: 'a', species: 'vonkel', hp: 40, max: 90 }, F = { enemies: [E], player: {} }, heard = [];
  K.ready(F); for (let i = 0; i < 400; i++) K.update(F, false); K.cue({ type: 'hit', to: E, tier: 'light', combo: 1, element: 'physical' }, F);
  for (const mood of ['wild', 'tired', 'sly']) { S.ctx.currentTime += 3; const n = S.played.length; assert.equal(K.cue({ type: 'mood', from: E, to: E, mood }, F), true); assert.equal(S.played.length, n + 1, mood); heard.push(S.played.at(-1)); }
  assert.notEqual(heard[0].b, heard[1].b); assert.ok(heard[2].rate > heard[0].rate * 1.1 && heard[1].rate < heard[0].rate);
  const n = S.played.length; K.cue({ type: 'mood', to: E, mood: 'unknown' }, F); assert.equal(S.played.length, n);
});
