// Sounds that came with the new form of some spells: the clouds (19), the red globe (25), the bear (40), the pond giving back (44).
// All from formulas; tools: sound_spells.js.
import { wave, air, grain, fall } from './sound_spells.js';
const { sin, exp, min, max, PI } = Math, TAU = PI * 2, on = (t, s = .004) => t > 0 ? min(1, t / s) : 0;
const drop = (f, t, k) => t > 0 ? on(t, .003) * sin(TAU * (f * t + f * .9 * t * t)) * exp(-t * k) : 0;
let blows = null;
export default {
  ids: [19, 25, 40, 44],
  make: {
    19: {
      puff: () => wave(.46, t => { const p = (q, f) => q > 0 && q < .2 ? sin(PI * q / .2) ** .7 * (1 - q * 2.5) * (.8 * sin(TAU * (f * q + 420 * q * q)) + .12 * sin(TAU * 2 * f * q)) : 0; return p(t, 262) + .85 * p(t - .15, 392); }, .5), // two soft steps up, round as a cloud
      step: () => wave(.2, t => sin(PI * min(1, t / .19)) * (1 - t * 3) * sin(TAU * (392 * t + 420 * t * t)), .35),
      burst: () => { const r = grain(192); return wave(.7, (t, s) => { const crack = t < .16 ? (.35 + .65 * (sin(TAU * 31 * t + 9 * sin(TAU * 13 * t)) > .1)) * exp(-t * 15) : 0; return 1.2 * air(s, r, .62, .3) * crack * on(t, .001) + .75 * fall(130, 44, 9, max(0, t - .02)) * on(t - .02, .006) * exp(-max(0, t - .02) * 6.5) * (.8 + .2 * sin(TAU * 17 * t)); }, .75); }, // a small crack, and thunder that rolls away under it
      wave: () => { const r = grain(193); return wave(.95, (t, s) => { const u = min(1, t / .5); return 1.1 * air(s, r, .08 + .34 * sin(PI * u), .06) * sin(PI * min(1, t / .8)) ** .8 * exp(-t * 2) + .7 * fall(165, 52, 8, t) * on(t, .006) * exp(-t * 6); }, .8, .05); }, // your own cloud: soft and wide
    },
    25: {
      lay: () => wave(.6, t => drop(330, t, 9) + .6 * drop(495, t - .12, 8), .42),
      take: () => wave(.9, t => .7 * drop(440, t, 5) + .6 * drop(554, t - .08, 5) + .6 * drop(659, t - .16, 4.5), .55, .1),
    },
    40: {
      claw: () => { const r = grain(401); return wave(.3, (t, s) => { const u = min(1, t / .16); return 1.3 * air(s, r, .5 - .3 * u, .12) * sin(PI * u) + .8 * fall(190, 58, 24, t - .05) * on(t - .05, .004) * exp(-max(0, t - .05) * 18); }, .8); },
    },
    44: {
      back: () => { const r = grain(441); return wave(1.1, (t, s) => .9 * fall(150, 46, 9, t) * on(t, .01) * exp(-t * 5) + .9 * air(s, r, .1 + .3 * exp(-t * 6), .02) * on(t, .02) * exp(-t * 5) + .4 * drop(392, t - .12, 6) + .3 * drop(588, t - .22, 6), .85, .1); },
    },
  },
  cue(ev, F, S) {
    const s = ev.stage;
    if (ev.skill === 19) { if (s === 'start') S.play(19, 'puff', .5); if (s === 'pulse') S.play(19, 'step', .32); if (s === 'land') S.play(19, 'burst', .55); if (s === 'peak') S.play(19, 'wave', .6); }
    if (ev.skill === 25) { if (s === 'start') S.play(25, 'lay', .45); if (s === 'peak') S.play(25, 'take', .55); }
    if (ev.skill === 44 && s === 'peak') S.play(44, 'back', .7);
  },
  step(F, dt, S) { const a = F.hero.action; if (F.hero.rage && a?.kind === 'swing' && a.pulses && blows !== a) { blows = a; S.play(40, 'claw', .55, { rate: a.combo === 3 ? .85 : 1 + a.combo * .05 }); } },
};
