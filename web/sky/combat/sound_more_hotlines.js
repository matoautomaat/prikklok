// The sounds of 60 Hot Lines. All worked out from formulas, no recordings; tools: sound_wave.js. Heat: low and grainy, where Cold Lines rings like glass.
//   drag: the point over the ground, it starts to burn · stroke: one stroke, a hiss that bends · hang: the wire · tight: it is pulled · snap: one line goes · last: the heavy one · cool: the ground
import { wave, air, grain, fall } from './sound_wave.js';
import { beats } from './hotlines_when.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, exp, PI, min, max } = Math, TAU = PI * 2, S60 = SPELLS[60], K = 1 / 60, { clench: CLENCH } = beats(S60);
const pops = (s, r, often, keep) => { if ((r() + 1) / 2 < often) s.q = r(); s.q = (s.q || 0) * keep; return s.q; }; // crackling: now and then a tick that dies away
let done = null;
const say = (S, name, vol, o) => S.play(60, 'r_' + name, vol, o) || S.play(60, name, vol, o);
export default {
  ids: [60],
  make: { 60: {
    drag: () => { const r = grain(601), r2 = grain(602); return wave(.8, (t, s) => { const u = t / .8, e = min(1, t / .1) * (1 - u) ** .6; return e * (1.3 * air(s, r, .12 + .3 * u, .03) * (.7 + .3 * sin(TAU * 23 * t)) + 1.1 * pops(s, r2, .004, .985) + .3 * sin(TAU * (74 + 46 * u) * t)); }, .6, .06); },
    stroke: () => { const r = grain(603), r2 = grain(604); return wave(.34, (t, s) => { const u = t / .34, e = min(1, t / .012) * exp(-t * 9); return e * (1.5 * air(s, r, .22 + .4 * sin(PI * min(1, u * 1.6)), .12) + .45 * fall(310, 150, 16, t)) + .5 * exp(-t * 6) * pops(s, r2, .006, .97); }, .6, .04); },
    hang: () => { const r = grain(605); return wave(.92, (t, s) => { const e = min(1, t / .45) * (t > .78 ? max(0, 1 - (t - .78) / .13) : 1); return e * (.4 * sin(TAU * 110 * t + .8 * sin(TAU * 5 * t)) + .3 * sin(TAU * 164.8 * t) + .22 * sin(TAU * 221.5 * t) + .5 * pops(s, r, .0015, .98)); }, .34, .05); },
    tight: () => wave(.16, t => { const u = t / .16; return min(1, t / .02) * (.5 * sin(TAU * (180 + 520 * u * u) * t) + .3 * sin(TAU * (271 + 700 * u * u) * t)); }, .34, .008),
    snap: () => { const r = grain(606); return wave(.16, (t, s) => 1.5 * air(s, r, .7 * exp(-t * 30) + .12, .1) * exp(-t * 32) * min(1, t / .001) + .9 * fall(520, 130, 55, t) * exp(-t * 26) + .25 * sin(TAU * 740 * t) * exp(-t * 40), .8, .01); },
    last: () => { const r = grain(607), r2 = grain(608); return wave(1.7, (t, s) => 1.25 * fall(170, 36, 13, t) * exp(-t * 3.4) + 1.2 * air(s, r, .5 * exp(-t * 7) + .035, .02) * exp(-t * 4) * min(1, t / .002) + .5 * fall(640, 90, 40, t) * exp(-t * 18) + .55 * pops(s, r2, .003, .985) * min(1, t / .2) * exp(-t * 2), .95, .2); },
    heart: () => { const r = grain(611); return wave(.8, (t, s) => Math.tanh(1.7 * (fall(260, 62, 17, t) * exp(-t * 4.6) + .5 * fall(390, 124, 17, t) * exp(-t * 6))) * min(1, t / .002) + .5 * air(s, r, .6, .2) * exp(-t * 30), .9, .2); }, // the body under the heavy one
    cool: () => { const r = grain(609), r2 = grain(610); return wave(1.5, (t, s) => { const e = min(1, t / .08) * (1 - t / 1.5) ** 1.6; return e * (.9 * air(s, r, .5, .3) + 1.2 * pops(s, r2, .0035, .97)); }, .4, .2); },
  } },
  // Recordings: files: { 60: { r_stroke: address, r_hang, r_snap, r_last, r_cool, r_drag, r_tight } }. As long as one is not there the formula of the same name plays.
  cue(ev, F, S) {
    if (ev.skill !== 60) return; const s = ev.stage;
    if (s === 'start') { done = null; say(S, 'drag', .55, { lag: .1 }); } if (s === 'pulse') say(S, 'stroke', .5, { rate: .86 + .045 * ev.n + (ev.n % 2 ? .05 : 0) }); if (s === 'pulse' && ev.n === 2) say(S, 'hang', .4); if (s === 'peak') { say(S, 'heart', .45); say(S, 'last', .92); say(S, 'cool', .4, { lag: .35 }); }
  },
  step(F, dt, S) { // the ripple follows the clock of the fight, so it stays with the picture on a slow phone too
    const a = F.hero.action; if (a?.skill !== 60 || !a.paid) { done = null; return; } const n = Math.round(a.t / K); done ||= { a, i: -1 }; if (done.a !== a) done = { a, i: -1 };
    while (done.i < S60.strokes - 1 && n >= CLENCH + max(0, done.i) * S60.snap - (done.i < 0 ? 6 : 0)) { if (done.i < 0) say(S, 'tight', .4); else say(S, 'snap', .5, { rate: .9 + .05 * done.i }); done.i++; }
  },
};
