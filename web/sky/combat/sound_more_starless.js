// The sounds of 64 Starless Hour and 65 Altar of Still Water, all worked out here. 64: everything is sucked away, a clock slows down and stops, silence, one great blow.
// 65: a drop in a deep well, quick thin cuts, and a flame that takes hold of the water. A phone has no deep tones, so each has something above 200 Hz in it.
import { wave, air, grain, fall } from './sound_wave.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, exp, min, max, PI, tanh } = Math, TAU = PI * 2, S = SPELLS[64], W = SPELLS[65], s_ = n => n / 60;
const ping = (f, t, k) => (t > 0 ? min(1, t / .002) * exp(-t * k) * (.6 * sin(TAU * f * t) + .3 * sin(TAU * f * 2.41 * t) * exp(-t * k)) : 0);
export default {
  ids: [64, 65],
  make: {
    64: {
      suck: () => { const r = grain(641), len = s_(S.stop - S.wind); return wave(len, (t, s) => { const u = t / len; return u * u * (1.4 * air(s, r, .5 - .4 * u, .04) + .5 * sin(TAU * (420 - 260 * u) * t)); }, .55, .01); }, // it breaks off, as if cut
      clock: () => { const at = [0, .16, .36, .62, .96]; return wave(1.4, t => at.reduce((v, q, i) => v + ping(1500 - 170 * i, t - q, 26) * (1 - .1 * i), 0) + .5 * ping(310, t - .96, 5), .4, .1); },
      blow: () => { const r = grain(643), lo = {}; return wave(1.7, (t, s) => tanh(1.7 * (1.2 * fall(190, 42, 11, t) * exp(-t * 3.4) + .8 * air(s, r, .6, .1) * exp(-t * 11) + 2.4 * air(lo, r, .08, .008) * exp(-t * 2.6) + .5 * ping(880, t, 5) + .3 * ping(1318, t - .02, 4))), .95, .15); },
    },
    65: {
      drop: () => wave(1.1, t => .9 * min(1, t / .003) * exp(-t * 16) * sin(TAU * (520 * t + 260 * t * t * 6)) + .5 * ping(392, t - .05, 4) + .3 * ping(588, t - .09, 4), .5, .1),
      cut: () => { const r = grain(652); return wave(.16, (t, s) => 1.3 * air(s, r, .9, .4) * min(1, t / .004) * exp(-t * 34) + .45 * ping(2350, t, 30), .6); },
      fire: () => { const r = grain(653), lo = {}; return wave(1.5, (t, s) => tanh(1.5 * (1.1 * fall(150, 48, 9, t) * exp(-t * 4) + (.5 + .5 * sin(TAU * 11 * t + 2 * sin(TAU * 3 * t))) * 1.5 * air(s, r, .28, .03) * min(1, t / .05) * exp(-max(0, t - .4) * 3) + 1.6 * air(lo, r, .1, .01) * exp(-t * 2.4) + .3 * ping(740, t, 5))), .88, .2); },
    },
  },
  cue(ev, F, P) {
    const s = ev.stage;
    if (ev.skill === 64) { if (s === 'start') P.play(64, 'suck', .6); if (s === 'pulse') P.play(64, 'clock', .5); if (s === 'peak') P.play(64, 'blow', .95); }
    if (ev.skill === 65) { if (s === 'start') P.play(65, 'drop', .55); if (s === 'pulse' && ev.n) P.play(65, 'cut', .3, { rate: .88 + .08 * (ev.n * 5 % 4) }); if (s === 'peak') P.play(65, 'fire', .9); }
  },
};
