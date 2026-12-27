// The sounds of 61 Summon Enlightenment, all worked out here: a deep temple bell when the palms meet, a low choir that hums under the unfolding of the arms, then nothing at all for a breath; the first
// palm like thunder in the earth; the storm; and one more bell that rings out over the silence. A phone cannot make the deepest tones, so each has something above 200 Hz in it.
import { wave, air, grain, fall } from './sound_wave.js';
import { short, LONG } from './hotlines_when.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, exp, min, max, PI, tanh } = Math, TAU = PI * 2, R = SPELLS[61], B = short(R), W = R.wind / 60;
// a great bell: its hum a third below, the strike tone, a minor third, a fifth and an octave that slowly beat against each other
const bell = (f, len, peak, soft) => { const r = grain(611); return wave(len, (t, s) => { let v = 0; for (const [h, a, k] of [[.5, .55, .55], [.5025, .45, .6], [1, .9, 1.1], [1.0035, .6, 1.2], [1.2, .5, 1.7], [1.5, .28, 2.2], [2, .42, 2.4], [2.67, .2, 3.6], [3.98, .12, 5.5]]) v += a * sin(TAU * f * h * t) * exp(-t * k); return min(1, t / soft) * v + .5 * air(s, r, .3, .1) * exp(-t * 60); }, peak, .4); };
// men's voices far away, mouths closed: four of them on two notes, each a little beside the other
const choir = (len, rise, away, peak) => { const N = [[98, 0], [98.7, 1.3], [146.8, 2.1], [147.9, .4], [196, 3]]; return wave(len, (t, s) => { let v = 0; N.forEach(([f, p], i) => { const w = f * t + .35 * sin(TAU * 4.7 * t + p) * f / 130; for (let h = 1; h < 7; h++) { const q = f * h, a = exp(-(((q - 260) / 190) ** 2)) + .28 * exp(-(((q - 640) / 160) ** 2)); v += a * sin(TAU * w * h + p * h) / (1 + .25 * h) * (i > 3 ? .5 : 1); } }); return v * min(1, t / rise) ** 1.5 * min(1, max(0, len - t) / away); }, peak, .02); };
const thud = (seed, len, f, peak) => { const r = grain(seed), c = grain(seed + 1), lo = {}; return wave(len, (t, s) => tanh(1.8 * (1.3 * fall(f, f * .3, 14, t) * exp(-t * 4.2) + 4.6 * air(lo, r, .07, .006) * exp(-t * 3) + 1.1 * air(s, c, .5, .08) * exp(-t * 24) + .5 * fall(420, 110, 26, t) * exp(-t * 13))), peak, .2); };
const storm = (seed, len, peak) => { const r = grain(seed), c = grain(seed + 3), lo = {}; return wave(len, (t, s) => { const u = t / len, every = .075 - .045 * u; if (!(t < s.next)) { s.next = t + every * (.7 + .6 * Math.abs(c())); s.at = t; s.f = 150 + 90 * c(); s.g = .55 + .45 * Math.abs(c()); } const q = t - s.at; return tanh(1.5 * (s.g * (fall(s.f, s.f * .4, 30, q) * exp(-q * 24) + 1.3 * air(s, r, .4, .06) * exp(-q * 34)) + 3.6 * air(lo, r, .06, .006) * (.4 + .6 * u))) * min(1, t / .02) * min(1, (len - t) / .1); }, peak, .05); };
const HUM = B.hush - B.sky - .02, RAIN = B.rain[1] - B.rain[0] + .12;
export default {
  ids: [61],
  make: { 61: {
    bell: () => bell(130.8, 2.15, .62, .003), // over before the silence
    hum: () => choir(HUM, 1.1, .3, .5),
    first: () => thud(612, 1.7, 160, .97),
    storm: () => storm(614, RAIN, .8),
    last: () => thud(617, 1.5, 210, .9),
    over: () => bell(98, 3.6, .6, .006),
  } },
  cue(ev, F, S) {
    if (ev.skill !== 61) return; const s = ev.stage;
    if (s === 'start') { S.play(61, 'bell', .5, { lag: max(0, B.join + .3 - W) }); S.play(61, 'hum', .5, { lag: max(0, B.sky - W) }); }
    if (s === 'peak') { S.play(61, 'first', .92); S.play(61, 'storm', .62, { lag: B.rain[0] - B.first - .04 }); }
    if (s === 'land') { S.play(61, 'last', .72); S.play(61, 'over', .5, { lag: .12 }); }
  },
  // The finale: when each sound falls, for who plays it: [seconds, name, how loud, rate]. The same sounds; nothing between the silence and the first palm.
  finale: [[LONG.join + .5, 'bell', .55, 1], [LONG.sky, 'hum', .5, 1], [LONG.arms[1] - 1.9, 'hum', .55, 1.122], [LONG.first, 'first', .85, .8], [LONG.rain[0] - .04, 'storm', .45, .82], [LONG.all, 'last', .8, .9], [LONG.all + .2, 'over', .6, .94]],
};
