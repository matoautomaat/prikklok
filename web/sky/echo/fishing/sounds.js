// FISHING: its small sounds, written here as numbers (echo/lands_sound.js plays them).
const SR = 32000, TAU = Math.PI * 2; let seed = 11; const noise = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
const sweep = (b, t, d, f0, f1, v, up = 1) => { let lo = 0, bd = 0; const i0 = t * SR | 0, n = Math.min(d * SR | 0, b.length - i0); for (let i = 0; i < n; i++) { const u = i / n, g = 2 * Math.sin(Math.PI * Math.min(.24, (f0 + (f1 - f0) * u) / SR)); lo += g * bd; bd += g * (noise() - lo - .7 * bd); b[i0 + i] += v * bd * Math.sin(Math.PI * u ** up) ** 1.4; } };
const drop = (b, t, f0, f1, v, d) => { const i0 = t * SR | 0, n = Math.min(d * SR | 0, b.length - i0); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n; ph += (f0 + (f1 - f0) * u) / SR; b[i0 + i] += v * (1 - u) ** 2 * Math.min(1, i / 50) * Math.sin(TAU * ph); } };
const note = (b, t, m, v, d) => { const f = 440 * 2 ** ((m - 69) / 12), i0 = t * SR | 0, n = Math.min(d * SR | 0, b.length - i0); for (let i = 0; i < n; i++) b[i0 + i] += v * (1 - i / n) ** 2.4 * Math.min(1, i / 70) * (Math.sin(TAU * f * i / SR) + .35 * Math.sin(TAU * 2 * f * i / SR)); };
export const SOUNDS = {
  fs_cast: [.6, .34, b => { sweep(b, 0, .55, 500, 2600, .8, .7); }], fs_plop: [.5, .42, b => { drop(b, .01, 300, 820, .6, .13); drop(b, .1, 420, 1150, .28, .1); sweep(b, 0, .4, 900, 500, .3, .5); }],
  fs_nibble: [.25, .26, b => { drop(b, 0, 520, 900, .5, .08); drop(b, .1, 560, 980, .34, .07); }], fs_bite: [.8, .5, b => { drop(b, 0, 240, 760, .8, .16); sweep(b, .02, .6, 1100, 400, .6, .4); note(b, .02, 84, .24, .6); note(b, .1, 88, .2, .6); }],
  fs_reel: [.24, .2, b => { for (let k = 0; k < 4; k++) drop(b, k * .055, 1500, 900, .5, .018); }], fs_run: [.7, .3, b => { for (let k = 0; k < 20; k++) drop(b, k * .032, 2000 - k * 25, 1300, .42, .014); sweep(b, 0, .6, 700, 300, .3, .6); }],
  fs_splash: [1, .5, b => { sweep(b, 0, .95, 1500, 380, .95, .35); for (let k = 0; k < 7; k++) drop(b, .12 + k * .09, 500 + k * 90, 900 + k * 120, .2, .07); }], fs_land: [1.8, .4, b => { for (const [t, m] of [[0, 74], [.11, 78], [.22, 81], [.36, 86], [.36, 78]]) note(b, t, m, .34, 1.3); }],
};
