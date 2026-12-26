// The sound of 58 Thunder Wyrm. Half of the spell is heard: two sparks for the two hand signs, far thunder while the day goes, the thread from the hand, the roar of the beast,
// then nothing at all for a breath, the air that tears while it dives, and the stroke: a crack right on it, and thunder that rolls away for almost three seconds.
// Worked out here; over the crack lies the storm of Arc Lightning (assets/arc, docs/CREDITS.md) as soon as it is there. A phone cannot make the deepest tones, so each has something above 200 Hz in it.
import { wave, air, grain, fall } from './sound_wave.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, exp, min, max, PI, tanh } = Math, TAU = PI * 2, R = SPELLS[58], K = 1 / 60, at = s => max(0, s - R.wind * K), bump = (t, a, b) => t <= a || t >= b ? 0 : sin(PI * (t - a) / (b - a));
const arc = name => new URL('../assets/arc/' + name + '.mp3', import.meta.url).href;
const snaps = (s, r, often, k) => { if (r() > 1 - often) s.g = 1; s.g = (s.g || 0) * k; return s.g; };
// thunder: slow air whose strength jumps as if it came from many clouds, more of the low the longer it lasts
const roll = (seed, len, rush, peak, first = 0) => { const r = grain(seed), c = grain(seed + 1), lo = {}, mid = {}; return wave(len, (t, s) => {
  if (!(t < s.next)) { s.next = t + .05 + .09 * (1 + c()); s.want = .35 + .65 * Math.abs(c()); } s.h = (s.h ?? 1) + ((s.want ?? 1) - (s.h ?? 1)) * .0016; const e = rush(t);
  return tanh(1.5 * e * (7 * air(lo, r, .05, .004) * s.h + 2.3 * air(mid, r, .16, .03) * s.h * s.h + .55 * sin(TAU * (41 * t + .8 * sin(TAU * 2.1 * t))) * s.h + .3 * sin(TAU * 83 * t + 2 * sin(TAU * 3.3 * t)) * s.h) + first * exp(-t * 9) * air(s, r, .5, .1)); }, peak, .35); };
export default {
  ids: [58],
  files: { 58: { storm: arc('contact'), tail: arc('release') } },
  make: { 58: {
    signs: () => { const r = grain(581); return wave(.55, (t, s) => { const z = air(s, r, .75, .3), q = t - .27; return z * exp(-t * 34) + (q > 0 ? 1.25 * z * exp(-q * 26) + .3 * fall(1650, 520, 30, q) * exp(-q * 24) : 0) + .3 * fall(980, 420, 34, t) * exp(-t * 28) + .5 * z * snaps(s, r, .0012, .9965); }, .62, .05); },
    dark: () => roll(582, 2.1, t => bump(t, 0, 2.1) * (.35 + .65 * min(1, t / .9)), .62),
    thread: () => { const r = grain(584); return wave(1.5, (t, s) => { const z = air(s, r, .85, .35), g = snaps(s, r, .0016, .9955), e = min(1, t / .05) * (1 - .45 * t); return e * (1.5 * z * g + .16 * sin(TAU * 118 * t) * (sin(TAU * 59 * t) > .2 ? 1 : .2) + .1 * z) + .5 * exp(-t * 18) * fall(300, 1900, 14, t); }, .42, .12); },
    eyes: () => wave(.7, t => min(1, t * 30) * exp(-t * 5) * (sin(TAU * 98 * t) + .7 * sin(TAU * 103.8 * t) + .5 * sin(TAU * 207 * t) + .25 * sin(TAU * 311 * t)), .5, .2),
    roar: () => { const r = grain(586), c = grain(587), lo = {}; return wave(1.12, (t, s) => { // a throat as wide as a valley with thunder in it
      const u = t / 1.12, f = 74 * (1 + .55 * sin(PI * min(1, u * 1.25)) - .28 * u) * (1 + .03 * sin(TAU * 9 * t)); s.p = (s.p || 0) + f / 32000; s.n = (s.n || 0) + (c() - (s.n || 0)) * .004; let v = 0; for (let h = 1; h < 11; h++) { const w = (f * h - 520) / 330, y = (f * h - 1250) / 420; v += sin(TAU * s.p * h) / h * (.55 + 2.1 * exp(-w * w) + 1.3 * exp(-y * y)); }
      return tanh(1.35 * min(1, t / .07) * max(0, 1 - u) ** .45 * (v * (.62 + .38 * sin(TAU * 31 * t)) * (1 + 6 * s.n) + 5 * air(lo, r, .06, .006) + 1.5 * air(s, r, .4, .06) * (.5 + .5 * sin(TAU * 31 * t)))); }, .88, .1); },
    dive: () => { const r = grain(594), lo = {}, len = (R.strike - R.dive) * K; return wave(len, (t, s) => { const u = t / len, z = air(s, r, .25 + .6 * u, .12); s.p = (s.p || 0) + (210 + 900 * u * u) / 32000; return u ** 1.7 * (1.5 * z + 2.4 * air(lo, r, .09, .01) + .22 * sin(TAU * s.p) * (.6 + .4 * sin(TAU * 47 * t))); }, .8, .03); }, // louder and higher until it is there
    crack: () => { const r = grain(588), lo = {}; return wave(.62, (t, s) => { const z = air(s, r, .95, .22), q = max(0, t - .038), w = max(0, t - .085); // three tears in a tenth of a second, and the blow under them
      return tanh(2.2 * (2.1 * z * exp(-t * 48) + (q > 0 ? 1.7 * z * exp(-q * 34) : 0) + (w > 0 ? 1.4 * z * exp(-w * 13) : 0) + 1.1 * fall(420, 52, 22, t) * exp(-t * 7) + 3.4 * air(lo, r, .12, .01) * exp(-t * 6))); }, .97, .2); },
    roll: () => roll(590, 2.9, t => min(1, t / .02) * exp(-t * .95) * (1 + .35 * sin(TAU * 1.15 * t + .6) * min(1, t * 2)), .9, .8),
    jump: () => { const r = grain(592); return wave(.3, (t, s) => { const z = air(s, r, .85, .3); return z * exp(-t * 20) + .9 * z * snaps(s, r, .004, .993) + .3 * fall(1400, 300, 22, t) * exp(-t * 18); }, .5, .06); },
  } },
  cue(ev, F, S) {
    if (ev.stage === 'start') { S.play(58, 'signs', .42, { lag: at(.15) }); S.play(58, 'dark', .5, { lag: at(.5) }); S.play(58, 'thread', .36, { lag: at(1.08) }); S.play(58, 'eyes', .4, { lag: at(1.28) }); S.play(58, 'roar', .62, { lag: at(1.48) }); } // it is over before the silence
    if (ev.stage === 'pulse' && !ev.n) S.play(58, 'dive', .6, { lag: (R.dive - R.quiet) * K });
    if (ev.stage === 'peak') { S.play(58, 'crack', .85); S.play(58, 'storm', .4); S.play(58, 'roll', .72, { lag: .07 }); S.play(58, 'tail', .3, { lag: .5 }); }
    if (ev.stage === 'pulse' && ev.n) S.play(58, 'jump', .34, { rate: 1 + .12 * (ev.n % 2 ? 1 : -1), pan: (ev.n - 2) * .4 });
  },
};
