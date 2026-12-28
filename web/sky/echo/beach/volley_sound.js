// Coral Beach, the match: its sounds, worked out here (no recording). A hand on the ball, a smash, hands at the net, sand, the net, a few people who clap.
import { learn } from '../lands_sound.js';
const SR = 32000, { sin, exp, PI, min, abs } = Math; let s = 90210; const rnd = () => (s = s * 16807 % 2147483647) / 1073741823.5 - 1;
const thud = (b, t, f, v, d, drop = .35) => { let p = 0; const i0 = t * SR | 0, n = min(b.length - i0, d * 5 * SR | 0); for (let i = 0; i < n; i++) { const u = i / SR; p += 2 * PI * f * (1 + drop * exp(-u * 60)) / SR; b[i0 + i] += v * sin(p) * exp(-u / d) * min(1, i / 40); } };
const hiss = (b, t, lo, hi, v, d, a = .002) => { let x = 0, y = 0; const i0 = t * SR | 0, n = min(b.length - i0, d * 6 * SR | 0), h = min(.9, 2 * PI * hi / SR), l = min(.9, 2 * PI * lo / SR); for (let i = 0; i < n; i++) { const u = i / SR; x += h * (rnd() - x); y += l * (x - y); b[i0 + i] += v * (x - y) * min(1, u / a) * exp(-u / d); } };
export const SOUNDS = {
  vb_tap: [.12, .2, b => { hiss(b, 0, 500, 2400, .5, .02, .004); }], // the arms go: at once, under your finger
  vb_dig: [.3, .42, b => { thud(b, 0, 165, .7, .05); hiss(b, 0, 300, 1500, .7, .018); }],
  vb_set: [.25, .26, b => { thud(b, 0, 250, .6, .035, .2); hiss(b, 0, 700, 2600, .35, .012); thud(b, .012, 255, .3, .03, .2); }],
  vb_smash: [.5, .62, b => { thud(b, 0, 118, 1, .07, .9); hiss(b, 0, 500, 5200, 1.5, .02); hiss(b, .02, 200, 900, .5, .08); }],
  vb_block: [.45, .55, b => { thud(b, 0, 140, .8, .06, .6); hiss(b, 0, 600, 4200, 1.2, .016); thud(b, .02, 96, .5, .08); }],
  vb_sand: [.7, .42, b => { hiss(b, 0, 250, 2400, .9, .09, .006); hiss(b, .05, 900, 5000, .4, .12, .02); thud(b, 0, 74, .5, .05); }],
  vb_net: [.6, .3, b => { for (let i = 0; i < 5; i++) hiss(b, i * .045, 900, 3600, .5 * exp(-i * .4), .02); thud(b, 0, 90, .3, .07); }],
  vb_clap: [1.9, .34, b => { for (let i = 0; i < 46; i++) { const t = .02 + 1.55 * i / 46 + abs(rnd()) * .05, v = .55 * (1 - i / 60) * (.6 + .4 * abs(rnd())); hiss(b, t, 700 + 300 * abs(rnd()), 2300 + 900 * abs(rnd()), v, .012); } }],
  vb_cheer: [1.8, .3, function* (b) { for (let i = 0; i < 9; i++) { const t = .05 + .22 * abs(rnd()), f = 260 + 260 * abs(rnd()), d = .7 + .5 * abs(rnd()), i0 = t * SR | 0, n = min(b.length - i0, d * SR | 0); let p = 0, q = 0, x = 0, y = 0; for (let j = 0; j < n; j++) { const u = j / n; p += f * (1 + .22 * sin(PI * min(1, u * 1.3)) + .012 * sin(j / SR * 38 + i)) / SR; q = (p % 1) * 2 - 1; x += .16 * (q - x); y += .05 * (x - y); b[i0 + j] += .13 * (x - y) * min(1, u * 9) * (1 - u) ** .7; } yield; } for (let i = 0; i < 40; i++) hiss(b, .1 + 1.5 * i / 40, 800, 2700, .3 * (1 - i / 50), .011); }], // a few people on the beach: "ooh"
  vb_point: [.7, .28, b => { [[0, 659], [.11, 880]].forEach(([t, f]) => { thud(b, t, f, .5, .12, 0); thud(b, t, f * 2.01, .14, .06, 0); }); }], vb_lost: [.6, .22, b => { [[0, 440], [.14, 349]].forEach(([t, f]) => { thud(b, t, f, .5, .11, 0); }); }],
};
learn(SOUNDS);
