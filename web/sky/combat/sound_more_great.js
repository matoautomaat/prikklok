// The sounds of 47 Sky Hand, 48 Tide Dragon and 49 Cold Lines. All worked out from formulas, no recordings; tools: sound_spells.js.
import { wave, air, grain, fall } from './sound_wave.js';
const { sin, exp, min, max, PI, abs } = Math, TAU = PI * 2;
const glass = (f, t, k) => t > 0 ? exp(-t * k) * min(1, t / .002) * (.55 * sin(TAU * f * t) + .35 * sin(TAU * f * 2.76 * t) * exp(-t * k) + .18 * sin(TAU * f * 5.4 * t) * exp(-t * k * 2)) : 0;
const swell = (t, a, b) => min(1, t / a) * min(1, max(0, b - t) / (b * .3));
export default {
  ids: [47, 48, 49],
  make: {
    47: {
      rise: () => { const r = grain(471); return wave(1.5, (t, s) => { const u = t / 1.5, f = 98 * 2 ** (u * 1.3); s.p = (s.p || 0) + f / 32000; return swell(t, .5, 1.5) * (.4 * sin(TAU * s.p) + .28 * sin(TAU * s.p * 1.5) + .18 * sin(TAU * s.p * 3.01) + .9 * air(s, r, .05 + .3 * u, .03)); }, .6, .1); },
      hold: () => wave(1, t => swell(t, .12, 1) * (.4 * sin(TAU * 392 * t + 1.5 * sin(TAU * 6 * t)) + .3 * sin(TAU * 588 * t) + .2 * sin(TAU * 784.8 * t)), .35, .08),
      slam: () => { const r = grain(473); return wave(1.6, (t, s) => 1.2 * fall(120, 31, 9, t) * exp(-t * 2.9) + .7 * fall(330, 70, 22, t) * exp(-t * 14) + 1.1 * air(s, r, .3 * exp(-t * 4) + .03, .02) * exp(-t * 3.6), .95, .1); },
    },
    48: {
      gather: () => { const r = grain(481); return wave(1.1, (t, s) => swell(t, .7, 1.1) * (air(s, r, .1 + .25 * t, .04) * (.7 + .3 * sin(TAU * 7 * t)) + .16 * sin(TAU * (220 + 180 * t) * t)), .5, .08); },
      roar: () => { const r = grain(482); return wave(1.9, (t, s) => { const e = min(1, t / .09) * exp(-max(0, t - .5) * 2.1), f = 62 + 58 * sin(PI * min(1, t / 1.5)) + 5 * sin(TAU * 5.3 * t); s.p = (s.p || 0) + f / 32000; const saw = 2 * (s.p % 1) - 1; s.l = (s.l || 0) + (saw * (1 + .45 * sin(TAU * 27 * t)) - (s.l || 0)) * .11; s.m = (s.m || 0) + (s.l - (s.m || 0)) * .3; return e * (1.5 * s.m + .3 * sin(TAU * s.p * 4) * sin(TAU * 11 * t) + .75 * air(s, r, .16, .03)); }, .85, .12); },
      splash: () => { const r = grain(483); return wave(.75, (t, s) => 1.2 * air(s, r, .5 * exp(-t * 5) + .06, .05) * exp(-t * 6) * min(1, t / .004) + .8 * fall(170, 52, 18, t) * exp(-t * 9), .8, .05); },
    },
    49: {
      freeze: () => { const r = grain(491); return wave(.95, (t, s) => { const u = t / .95; return swell(t, .55, .95) * (.6 * air(s, r, .75, .5) * (.5 + .5 * abs(sin(t * 60 * u))) + .3 * sin(TAU * (900 + 1500 * u * u) * t) * u); }, .4, .06); },
      cut: () => { const r = grain(492); return wave(.2, (t, s) => 1.3 * air(s, r, .85, .35) * min(1, t / .006) * exp(-t * 26) + .45 * glass(1760, t, 22) + .4 * fall(420, 150, 40, t) * exp(-t * 30), .7); },
      open: () => { const r = grain(493), at = Array.from({ length: 11 }, (_, i) => .02 + i * .034 + .02 * abs(r())), f = at.map((_, i) => 1100 + 1900 * abs(r())); return wave(1.3, (t, s) => 1.1 * fall(150, 40, 14, t) * exp(-t * 5) + 1.1 * air(s, r, .7 * exp(-t * 4) + .05, .12) * exp(-t * 7) + at.reduce((o, q, i) => o + .3 * glass(f[i], t - q, 9), 0), .92, .08); },
      sheathe: () => { const r = grain(494); return wave(.7, (t, s) => .5 * air(s, r, .8, .5) * (t < .3 ? sin(PI * t / .3) * .7 : 0) + .9 * glass(1320, t - .3, 16) + .5 * fall(300, 120, 40, max(0, t - .3)) * (t > .3 ? exp(-(t - .3) * 40) : 0) + .35 * glass(2640, t - .33, 6), .5, .05); },
    },
  },
  cue(ev, F, S) {
    const s = ev.stage;
    if (ev.skill === 47) { if (s === 'start') S.play(47, 'rise', .55); if (s === 'pulse') S.play(47, 'hold', .4); if (s === 'peak') S.play(47, 'slam', .95); }
    if (ev.skill === 48) { if (s === 'start') S.play(48, 'gather', .5); if (s === 'pulse') S.play(48, 'beast', 1, { rate: 1.04 - .03 * ev.rank }) || S.play(48, 'roar', .85, { rate: 1.06 - .04 * ev.rank }); if (s === 'land') S.play(48, 'splash', .7, { rate: .92 + .16 * Math.random() }); }
    if (ev.skill === 49) { if (s === 'start') S.play(49, 'freeze', .5); if (s === 'pulse') S.play(49, 'cut', .55, { rate: .92 + .05 * ev.n }); if (s === 'peak') { S.play(49, 'open', 1.05); S.play(49, 'sheathe', .5, { lag: .62 }); } }
  },
};
