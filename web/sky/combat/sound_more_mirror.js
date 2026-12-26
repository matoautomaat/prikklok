// The sounds of 55 Mirror Self: a struck glass that opens, breaking, and small glass falling. From formulas, no recordings; tools: sound_spells.js.
import { wave, air, grain } from './sound_wave.js';
const { sin, exp, min, max, PI, abs } = Math, TAU = PI * 2;
const glass = (f, t, k) => t > 0 ? exp(-t * k) * min(1, t / .002) * (.55 * sin(TAU * f * t) + .3 * sin(TAU * f * 2.71 * t) * exp(-t * k) + .16 * sin(TAU * f * 5.2 * t) * exp(-t * k * 2)) : 0;
export default { ids: [55], make: { 55: {
  open: () => { const r = grain(551); return wave(1.7, (t, s) => { const u = t / 1.7, e = min(1, t / .02) * min(1, (1.7 - t) / .3); return .7 * glass(660, t, 2.6) + .4 * glass(990, t - .12, 2.8) + e * (.22 * u * sin(TAU * 330 * t + 2 * u * sin(TAU * 5 * t)) + .16 * u * sin(TAU * 495.6 * t) + .3 * air(s, r, .75, .5) * u * u); }, .55, .1); },
  crack: () => { const r = grain(552), at = Array.from({ length: 16 }, (_, i) => .015 + i * .045 + .03 * abs(r())), f = at.map(() => 1300 + 2300 * abs(r())); return wave(1.35, (t, s) => 1.2 * air(s, r, .9, .3) * min(1, t / .002) * exp(-t * 20) + .5 * glass(880, t, 7) + at.reduce((o, q, i) => o + .28 * glass(f[i], t - q, 12), 0), .75, .08); },
  gone: () => { const r = grain(553), at = Array.from({ length: 10 }, (_, i) => i * .055 + .03 * abs(r())); return wave(1.1, t => at.reduce((o, q, i) => o + .3 * glass(2400 - i * 130, t - q, 10), 0), .45, .08); },
  step: () => wave(.35, t => glass(1480, t, 13) + .5 * glass(1976, t - .05, 14), .35, .05),
} }, cue(ev, F, S) {
  const s = ev.stage; if (ev.again) return; if (ev.copy) { if (s === 'peak') S.play(55, 'step', .12, { rate: 1 + .09 * ev.copy }); return; } // three copies, one sound of glass: the others only a small answer when they cast
  if (s === 'wind') S.play(55, 'open', .55); if (s === 'start') S.play(55, 'crack', .75); if (s === 'end') S.play(55, 'gone', .5); if (s === 'peak') S.play(55, 'step', .28, { rate: .94 + .12 * Math.random() }); if (s === 'land') S.play(55, 'step', .3, { rate: .8 });
} };
