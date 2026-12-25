// The sounds of a blow: every kind its own voice, loud enough on a phone, never too loud together, never too many.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AT_ONCE, BODY, CALLS, CLOSING, closing, ELEMENTS, MIX, RATE, VOICE, cry, hits, home, low, ping, ring, snap, stars, thump, tock } from '../../web/sky/combat/sound_hits.js';
import { MATTER, WEIGH } from '../../web/sky/combat/view_impact.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const peak = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
function carries(a) { let lp = 0, hi = 0, all = 0; const k = 1 - Math.exp(-2 * Math.PI * 300 / RATE); for (const v of a) { lp += (v - lp) * k; hi += (v - lp) ** 2; all += v * v; } return hi / all; }
// Where the weight of the sound lies, in Hz (a small spectrum, 40 places from 120 to 7600).
const middle = a => { let E = 0, S = 0; for (let j = 0; j < 40; j++) { const f = 120 * 1.112 ** j, c = 2 * Math.cos(2 * Math.PI * f / RATE); let e = 0; for (let o = 0; o + 512 <= a.length; o += 512) { let p = 0, q = 0; for (let i = 0; i < 512; i++) { const v = a[o + i] + c * p - q; q = p; p = v; } e += p * p + q * q - c * p * q; } E += e * f; S += e * f * f; } return S / E; };

test('all 19 kinds and the giants have their own cry for hit, hurt, surprise, dizzy and goodbye', () => {
  const seen = new Map();
  for (const id of [...SPECIES.map(s => s.id), 'nian', 'krakel', 'diepbek', 'donderwiek', 'holle']) {
    assert.ok(VOICE[id] && MATTER[id] && BODY[MATTER[id][0]], id);
    for (const call in CALLS) for (let n = 0; n < CALLS[call]; n++) {
      const a = cry(id, 0, call, n); assert.ok(a.every(Number.isFinite), id); assert.ok(peak(a) <= .87 && peak(a) > .3, id + call + peak(a));
      assert.ok(a.length / RATE < 1.1, 'short'); assert.ok(Math.abs(a[a.length - 1]) < .02, 'ends in silence');
      const key = a.subarray(200, 1400).reduce((h, v) => Math.imul(h, 31) + Math.round(v * 500) | 0, 7); assert.ok(!seen.has(key), id + ' ' + call + n + ' = ' + seen.get(key)); seen.set(key, id + call + n);
    }
    const z = closing(id); assert.ok(CLOSING[id] && peak(z) > .25 && peak(z) <= .62 && z.length / RATE < 1, id + ' has its own last sound');
    assert.ok(carries(cry(id, 0, 'hit', 0)) > .5, id + ' is heard on a phone');
    assert.ok(middle(cry(id, 1, 'hurt', 0)) < middle(cry(id, 0, 'hurt', 0)), id + ' has a lower voice when it is grown');
  }
  assert.ok(middle(cry('vliero', 0, 'hit', 0)) > 2 * middle(cry('mosso', 0, 'hit', 0)));
});

test('everything of one blow together stays under the ceiling', () => {
  const add = (sum, a, vol, lag = 0) => { const o = Math.round(lag * RATE); for (let i = 0; i < a.length; i++) if (o + i < sum.length) sum[o + i] += a[i] * vol; };
  const loud = {};
  for (const kind of ['braced', 'light', 'third', 'heavy']) {
    const w = MIX[kind], sum = new Float32Array(RATE); add(sum, thump('stone', kind === 'heavy'), w.body); if (w.ring) add(sum, ring(kind === 'third' ? 3 : 1), w.ring); if (w.low) add(sum, low(), w.low); if (w.tock) add(sum, tock(), w.tock); if (w.cry) add(sum, cry('dakko', 0, 'hurt', 0), w.cry, .028);
    let e = 0; for (let i = 0; i < RATE * .2; i++) e += sum[i] ** 2; loud[kind] = Math.sqrt(e / RATE / .2); assert.ok(peak(sum) * .9 < 1.9, kind + ' ' + peak(sum)); // the limiter behind it takes the last bit (threshold -9 dB, 9:1)
  }
  assert.ok(loud.braced < loud.light && loud.light < loud.third && loud.third < loud.heavy, JSON.stringify(loud));
  for (const f of [low, tock, ping, snap, stars, home, ...Object.values(ELEMENTS)]) { const a = f(); assert.ok(peak(a) <= .93 && a.every(Number.isFinite)); }
});

function speakers() {
  const played = [], node = () => ({ connect() {}, gain: { value: 1 } });
  const ctx = { currentTime: 1, sampleRate: 48000, createGain: node, createDynamicsCompressor: () => ({ ...node(), threshold: {}, ratio: {}, attack: {}, release: {}, knee: {} }),
    createBuffer: (c, n, r) => { const d = new Float32Array(n); return { duration: n / r, getChannelData: () => d }; }, createBufferSource: () => ({ playbackRate: {}, connect() {}, start(t) { played.push({ b: this.buffer, t, s: this }); }, stop() { this.cut = true; } }) };
  return { ctx, played, tap: { ctx, sfx: {}, loud: 1 } };
}
test('ready before the first blow, no cry with a blow (the owner: it hurt the ears), one when its move is broken and never the same twice in a row, at most so many at once, silent when muted', () => {
  const { ctx, played, tap } = speakers(), audio = { tap }, s = hits(audio), one = { id: 'a', species: 'vonkel', hp: 90, max: 100 }, player = {}, F = { enemies: [one], player, t: 0 };
  s.ready(F); let pictures = 0; while (s.waiting) { s.update(F); pictures++; } assert.ok(pictures < 45, pictures + ' pictures'); const made = s.made;
  const cries = []; for (let i = 0; i < 24; i++) { ctx.currentTime += .4; played.length = 0; assert.equal(s.cue({ type: 'hit', to: one, combo: 1 + i % 2, tier: 'light', element: 'physical' }, F), true); assert.equal(played.length, 2, 'the blow and its ring, no cry'); }
  for (let i = 0; i < 24; i++) { ctx.currentTime += 1; played.length = 0; s.cue({ type: 'interrupt', to: one }, F); assert.equal(played.length, 2); cries.push(played[1].b); }
  for (let i = 1; i < cries.length; i++) assert.notEqual(cries[i], cries[i - 1]); assert.equal(new Set(cries).size, CALLS.wow);
  for (const element of Object.keys(ELEMENTS)) for (const tier of Object.keys(WEIGH)) if (MIX[tier]) s.cue({ type: 'hit', to: one, combo: 3, tier, element, crit: true, heavy: true }, F);
  assert.ok(s.voices <= AT_ONCE); assert.equal(s.made, made, 'nothing has to be made during a blow');
  for (const type of ['interrupt', 'stagger', 'death']) { ctx.currentTime += 3; played.length = 0; assert.equal(s.cue({ type, to: one }, F), true); assert.ok(played.length >= 2, type); }
  tap.loud = 0; played.length = 0; assert.equal(s.cue({ type: 'hit', to: one, tier: 'light' }, F), false); assert.equal(played.length, 0); s.ready(null);
});
