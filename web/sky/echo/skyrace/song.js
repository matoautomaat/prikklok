// THE RING RACE: its music and its sounds, written here as numbers (echo/lands_sound.js plays them). Our own tune on five notes, a drum under it, 32 beats that go round.
const SR = 32000, TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12), BEAT = .42, BARS = 8;
const pluck = (b, t, m, v, d = .5) => { const i0 = t * SR | 0, n = Math.min(d * SR | 0, b.length - i0), w = TAU * hz(m) / SR; for (let i = 0; i < n; i++) { const e = (1 - i / n) ** 2.4 * Math.min(1, i / 60); b[i0 + i] += v * e * (Math.sin(w * i) + .42 * Math.sin(2 * w * i) * (1 - i / n) + .2 * Math.sin(3.01 * w * i) * (1 - i / n) ** 3); } };
const flute = (b, t, m, v, d) => { const i0 = t * SR | 0, n = Math.min(d * SR | 0, b.length - i0), w = TAU * hz(m) / SR; for (let i = 0; i < n; i++) { const u = i / n, e = Math.min(1, u * 9, (1 - u) * 6), vib = 1 + .0035 * Math.sin(TAU * 5.2 * i / SR) * Math.min(1, u * 3); b[i0 + i] += v * e * (Math.sin(w * i * vib) + .16 * Math.sin(2 * w * i)); } };
let seed = 5; const noise = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
const drum = (b, t, f, v, d) => { const i0 = t * SR | 0, n = Math.min(d * SR | 0, b.length - i0); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n; ph += f * (1 + 1.2 * (1 - u) ** 12) / SR; b[i0 + i] += v * (1 - u) ** 3 * Math.sin(TAU * ph); } }, tick = (b, t, v) => { const i0 = t * SR | 0, n = Math.min(SR * .05 | 0, b.length - i0); let l = 0; for (let i = 0; i < n; i++) { const x = noise(); b[i0 + i] += v * (1 - i / n) ** 4 * (x - l); l = x; } };
// D major in five notes. [beat, note, beats]
const TUNE = [[0, 74, .5], [.5, 76, .5], [1, 78, 1], [2, 81, 1.5], [3.5, 78, .5], [4, 83, 1], [5, 81, .5], [5.5, 78, .5], [6, 76, 2], [8, 78, .5], [8.5, 81, .5], [9, 83, 1], [10, 86, 1.5], [11.5, 83, .5], [12, 81, 1], [13, 78, 1], [14, 74, 2], [16, 86, 1], [17, 83, .5], [17.5, 86, .5], [18, 88, 1.5], [19.5, 86, .5], [20, 83, 1], [21, 81, 1], [22, 83, 2], [24, 81, .5], [24.5, 78, .5], [25, 76, 1], [26, 78, 1], [27, 81, 1], [28, 76, 1], [29, 78, .5], [29.5, 76, .5], [30, 74, 2]];
const BASS = [50, 47, 43, 45, 47, 43, 45, 50], RUN = [0, 7, 12, 16, 19, 16, 12, 7];
function* song(b) {
  for (const [q, m, l] of TUNE) { flute(b, q * BEAT, m, .15, l * BEAT * .96); pluck(b, q * BEAT, m + 12, .05, .4); yield; }
  for (let i = 0; i < BARS; i++) { const r = BASS[i], minor = r === 47; for (let k = 0; k < 8; k++) { pluck(b, (i * 4 + k / 2) * BEAT, r + 12 + (minor && RUN[k] === 16 ? 15 : RUN[k]), k ? .085 : .12, .42); } pluck(b, i * 4 * BEAT, r, .24, 1.1); pluck(b, (i * 4 + 2.5) * BEAT, r + 7, .15, .6); yield; for (const q of [0, 1.5, 2]) drum(b, (i * 4 + q) * BEAT, q ? 92 : 68, q ? .2 : .34, .3); for (let k = 0; k < 8; k++) tick(b, (i * 4 + k / 2) * BEAT, k % 2 ? .05 : .025); if (i % 4 === 3) for (const q of [3, 3.25, 3.5, 3.75]) drum(b, (i * 4 + q) * BEAT, 130 + q * 12, .12, .18); yield; }
}
const sweep = (b, d, f0, f1, v, up) => { let lo = 0, bd = 0; const n = Math.min(d * SR | 0, b.length); for (let i = 0; i < n; i++) { const u = i / n, g = 2 * Math.sin(Math.PI * Math.min(.24, (f0 + (f1 - f0) * u) / SR)); lo += g * bd; const hi = noise() - lo - .7 * bd; bd += g * hi; b[i] += v * bd * Math.sin(Math.PI * u ** up) ** 1.4; } };
export const SOUNDS = {
  '*song_skyrace': [BEAT * 32, .15, song],
  sr_ring: [.9, .2, b => { pluck(b, 0, 81, .4, .9); }],
  sr_boost: [1.1, .12, b => { sweep(b, 1.05, 380, 2600, .8, .6); }], sr_end: [2.4, .2, b => { for (const [t, m] of [[0, 74], [.14, 78], [.28, 81], [.42, 86], [.42, 78], [.42, 62]]) pluck(b, t, m, .3, 1.9); flute(b, .42, 86, .16, 1.6); }],
};
