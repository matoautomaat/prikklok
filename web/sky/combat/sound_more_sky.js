// The sounds of 56 Skyhold: a swish that goes up in two steps, a soft fall, and one small answer for each spell that lands on somebody in the air.
import { wave, air, grain, fall } from './sound_spells.js';
const { sin, exp, min, PI } = Math, TAU = PI * 2, on = (t, s = .004) => t > 0 ? min(1, t / s) : 0;
const glass = (f, t, k) => t > 0 ? on(t, .003) * exp(-t * k) * (.6 * sin(TAU * f * t) + .22 * sin(TAU * f * 2.01 * t)) : 0;
export default {
  ids: [56],
  make: { 56: {
    swish: () => { const r = grain(561); return wave(.34, (t, s) => air(s, r, .06 + .9 * (t / .34) ** 2, .05) * sin(PI * min(1, t / .34)) ** 1.5, .4, .03); },
    lift: () => wave(1.1, (t, s) => { const u = min(1, t / .35), f = 146 * (1 + u * u * (3 - 2 * u)); s.p = (s.p || 0) + f / 32000; return on(t, .03) * exp(-t * 2.4) * (.5 * sin(TAU * s.p) + .25 * sin(TAU * s.p * 1.5 + .6 * sin(TAU * 5 * t))) + .3 * glass(587, t - .1, 5) + .26 * glass(880, t - .24, 5); }, .55, .08),
    drop: () => { const r = grain(562); return wave(.4, (t, s) => .9 * fall(140, 52, 14, t) * on(t, .004) * exp(-t * 11) + .6 * air(s, r, .3 * exp(-t * 9) + .03, .04) * exp(-t * 9), .6, .04); },
    fire: () => { const r = grain(563); return wave(.5, (t, s) => air(s, r, .45 * exp(-t * 6) + .04, .02) * on(t, .006) * exp(-t * 6) + .5 * fall(190, 60, 12, t) * exp(-t * 9), .65, .05); },
    ice: () => wave(.6, t => glass(1760, t, 9) + .7 * glass(2349, t - .05, 11) + .5 * glass(2960, t - .1, 12), .4, .05),
    lightning: () => { const r = grain(564); return wave(.3, (t, s) => { s.k = r() > .985 ? 1 : (s.k || 0) * .93; return (s.k * r() + .3 * sin(TAU * 960 * t)) * exp(-t * 12) * on(t, .001); }, .5, .03); },
  } },
  cue(ev, F, S) {
    if (ev.stage === 'wind') S.play(56, 'swish', .4, { lag: .12 });
    if (ev.stage === 'start') S.play(56, 'lift', .5);
    if (ev.stage === 'land') S.play(56, 'drop', .4);
    if (ev.stage === 'peak') S.play(56, ev.element === 'fire' || ev.element === 'ice' ? ev.element : 'lightning', .45);
  },
};
