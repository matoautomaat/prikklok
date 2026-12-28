// The sounds of 50 Returning Shield, 51 Whirl, 52 Long Blue Light and 54 Twin Star. From formulas, no recordings; tools: sound_spells.js.
import { wave, air, grain, fall } from './sound_wave.js';
const { sin, exp, min, max, PI, abs } = Math, TAU = PI * 2, swell = (t, a, b) => min(1, t / a) * min(1, max(0, b - t) / (b * .3));
const bell = (f, t, k) => t > 0 ? min(1, t / .002) * exp(-t * k) * (.5 * sin(TAU * f * t) + .35 * sin(TAU * f * 1.51 * t) + .25 * sin(TAU * f * 2.63 * t) * exp(-t * k)) : 0;
let whirling = null; // 51: the wind that is round you now
export default {
  ids: [50, 51, 52, 54],
  make: {
    50: {
      whirr: () => { const r = grain(501); return wave(.8, (t, s) => swell(t, .05, .8) * (.4 * air(s, r, .5, .25) + .55 * (sin(TAU * 1480 * t) + .5 * sin(TAU * 2217 * t)) * max(0, sin(TAU * 13 * t)) ** 2), .45, .06); }, // the rim sings as it turns
      clang: () => { const r = grain(502); return wave(.7, (t, s) => 1.1 * bell(880, t, 7) + .5 * bell(1320, t, 9) + .3 * fall(260, 90, 30, t) * exp(-t * 26) + .5 * air(s, r, .8, .4) * exp(-t * 50), .8, .05); },
      hold: () => { const r = grain(503); return wave(.35, (t, s) => .5 * fall(210, 80, 25, t) * exp(-t * 22) + .8 * bell(620, t, 13) + .4 * air(s, r, .4, .1) * exp(-t * 40), .6, .04); },
    },
    51: { // wind round you, and the breath of the dragon with the last turn
      whirl: () => { const r = grain(513); return wave(1.5, (t, s) => { const b = air(s, r, .06 + .05 * sin(TAU * 3.33 * t), .03); return swell(t, .3, 1.5) * (1.5 * b + .25 * sin(TAU * 74 * t) * (.6 + .4 * sin(TAU * 27 * t))); }, .32, .1); },
      turn: () => { const r = grain(511); return wave(.34, (t, s) => 1.4 * air(s, r, .16 + .5 * sin(PI * min(1, t / .3)), .1) * sin(PI * min(1, t / .34)) ** 1.5, .55, .03); },
      spirit: () => { const r = grain(514); return wave(.9, (t, s) => swell(t, .22, .9) * (1.1 * air(s, r, .12 + .1 * sin(PI * min(1, t / .9)), .05) + .22 * sin(TAU * 82 * t) * (.6 + .4 * sin(TAU * 27 * t))), .5, .08); },
      low: () => { const r = grain(512); return wave(.6, (t, s) => 1.3 * air(s, r, .5 * exp(-t * 5) + .08, .06) * min(1, t / .03) * exp(-t * 6) + .7 * fall(180, 55, 16, t) * exp(-t * 9), .8, .05); },
    },
    52: {
      grow: () => { const r = grain(521); return wave(1, (t, s) => { s.p = (s.p || 0) + 130 * 2 ** min(1.6, t * 2.6) / 32000; return swell(t, .25, 1) * (.4 * sin(TAU * s.p) + .3 * sin(TAU * s.p * 2.01) + .2 * sin(TAU * s.p * 3.02) + .5 * air(s, r, .5, .2)); }, .55, .08); },
      melt: () => wave(.8, t => [1568, 1318, 1046, 784, 659].reduce((o, f, i) => o + .4 * bell(f, t - i * .09, 9), 0), .35, .08),
    },
    54: {
      weave: () => wave(.7, t => swell(t, .35, .7) * (.35 * sin(TAU * (330 + 220 * t) * t) + .3 * sin(TAU * (495 + 330 * t) * t) * (.5 + .5 * sin(TAU * 14 * t)) + .2 * sin(TAU * (990 + 500 * t) * t)), .4, .05),
      dash: () => { const r = grain(542); return wave(.45, (t, s) => 1.2 * air(s, r, .2 + t, .08) * sin(PI * min(1, t / .45)), .5, .04); },
      burst: () => { const r = grain(543); return wave(1.2, (t, s) => 1.1 * fall(170, 42, 12, t) * exp(-t * 5) + air(s, r, .5 * exp(-t * 5) + .05, .05) * exp(-t * 5) + [784, 988, 1175, 1568].reduce((o, f, i) => o + .28 * bell(f, t - .03 - i * .045, 6), 0), .92, .08); },
    },
  },
  cue(ev, F, S) {
    const s = ev.stage;
    if (ev.skill === 50) { if (s === 'start') S.play(50, 'whirr', .55); if (s === 'pulse') S.play(50, 'clang', .7, { rate: 1 + .07 * ev.n }); if (s === 'land') S.play(50, 'hold', .6); }
    if (ev.skill === 51) { if (s === 'start') { whirling?.stop(.05); whirling = S.loop(51, 'whirl', .5, true); } if (s === 'break') { whirling?.stop(.12); whirling = null; } if (s === 'pulse') { S.play(51, 'turn', .55, { rate: .96 + .04 * ev.n }); if (ev.n === 4) S.play(51, 'spirit', .6); } /* the last turn before the low cut: there it is */ if (s === 'peak') S.play(51, 'low', .75); }
    if (ev.skill === 52) { if (s === 'start') S.play(52, 'grow', .55); if (s === 'end') S.play(52, 'melt', .35); }
    if (ev.skill === 54) { if (s === 'wind') S.play(54, 'weave', .5); if (s === 'start') S.play(54, 'dash', .5); if (s === 'peak') S.play(54, 'burst', .62); }
  },
};
