// The sounds of 57 Hound of the Deep: the heel, stone that breaks, a paw, the roar, the breath, the beam and the floor that closes. All from formulas; tools: sound_spells.js.
import { wave, air, grain, fall } from './sound_spells.js';
const { sin, exp, min, max, PI, abs } = Math, TAU = PI * 2, swell = (t, a, b) => min(1, t / a) * min(1, max(0, b - t) / (b * .3));
export default { ids: [57], make: { 57: {
  turn: () => { const r = grain(570); return wave(.75, (t, s) => .8 * swell(t, .35, .75) * air(s, r, .12 + .3 * t, .05) + .12 * swell(t, .4, .75) * sin(TAU * (140 + 260 * t) * t), .4, .06); },
  heel: () => { const r = grain(571); return wave(1.1, (t, s) => 1.1 * fall(210, 47, 26, t) * exp(-t * 6) + .9 * air(s, r, .5, .12) * exp(-t * 34) + .3 * sin(TAU * 73.4 * t) * sin(TAU * 1.5 * t) * exp(-t * 2.2), .8, .1); },
  crack: () => { const r = grain(572), at = Array.from({ length: 15 }, (_, i) => .01 + i * .05 + .035 * abs(r())), f = at.map(() => 180 + 520 * abs(r())); return wave(1.3, (t, s) => { let o = .75 * air(s, r, .045, .012) * swell(t, .5, 1.3) * 2; for (let i = 0; i < 15; i++) { const u = t - at[i]; if (u > 0 && u < .12) o += .5 * fall(f[i], f[i] * .35, 60, u) * exp(-u * 48); } return o + .7 * air(s.q ||= {}, r, .8, .3) * exp(-t * 11); }, .75, .1); },
  paw: () => { const r = grain(573); return wave(1, (t, s) => 1.3 * fall(150, 34, 17, t) * exp(-t * 5.2) + 1.1 * air(s, r, .32 * exp(-t * 7) + .03, .03) * exp(-t * 7), .9, .08); },
  roar: () => { const r = grain(574); return wave(1.7, (t, s) => { const e = min(1, t / .06) * exp(-max(0, t - .75) * 2.7), f = 49 + 34 * sin(PI * min(1, t / 1.3)) + 3 * sin(TAU * 8 * t); s.p = (s.p || 0) + f / 32000; s.h = (s.h || 0) + f * 1.493 / 32000; const saw = 2 * (s.p % 1) - 1, two = 2 * (s.h % 1) - 1; s.l = (s.l || 0) + ((saw + .8 * two) * (1 + .7 * sin(TAU * 38 * t)) - (s.l || 0)) * .16; s.m = (s.m || 0) + (s.l - (s.m || 0)) * .42; return e * (1.35 * s.m + .95 * air(s, r, .22 + .1 * sin(TAU * 31 * t), .05) * (1 + .5 * sin(TAU * 38 * t))); }, .95, .12); },
  breath: () => { const r = grain(575); return wave(.55, (t, s) => { const u = t / .55; return u * u * (1.5 * air(s, r, .1 + .45 * u, .06) + .3 * sin(TAU * (90 + 400 * u * u) * t)) * min(1, (.55 - t) / .04); }, .6, .03); },
  beam: () => { const r = grain(576); return wave(1.35, (t, s) => { const e = min(1, t / .015) * min(1, max(0, 1.08 - t) / .16 + .0) + .25 * exp(-t * 3), f = 58 + 2 * sin(TAU * 13 * t); s.p = (s.p || 0) + f / 32000; const saw = 2 * (s.p % 1) - 1; s.l = (s.l || 0) + (saw - (s.l || 0)) * .2; return e * (.75 * s.l + .3 * sin(TAU * s.p * 6 + 2.2 * sin(TAU * 29 * t)) + 1.25 * air(s, r, .3, .04) * (.8 + .2 * sin(TAU * 23 * t))) + 1.1 * fall(260, 40, 20, t) * exp(-t * 7); }, .92, .1); },
  shut: () => { const r = grain(577); return wave(1.5, (t, s) => .9 * swell(t, .5, 1.05) * air(s, r, .05, .012) * 2.2 + (t > .72 ? 1.1 * fall(120, 36, 16, t - .72) * exp(-(t - .72) * 5.5) : 0) + .22 * fall(95, 48, 1.6, t) * swell(t, .3, 1.5), .75, .12); },
} }, cue(ev, F, S) {
  const s = ev.stage, big = ev.big ? .88 : 1;
  if (s === 'start') { S.play(57, 'turn', .4); S.play(57, 'heel', .8, { lag: 34 / 60 }); S.play(57, 'crack', .75, { lag: 62 / 60 }); }
  if (s === 'pulse') { if (ev.n === 4) S.play(57, 'shut', .75); else if (ev.n === 3) S.play(57, 'roar', .95, { rate: big }); else S.play(57, 'paw', .8, { rate: ev.n === 1 ? 1 : .9 }); if (ev.n === 3) S.play(57, 'breath', .55, { lag: 32 / 60 }); }
  if (s === 'peak') S.play(57, 'beam', .95);
} };
