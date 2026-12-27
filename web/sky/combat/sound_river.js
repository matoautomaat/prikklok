// The sound of 53 Blue River: a recording of the whole scene (assets/spell/river.mp3). Until it is there, or without it, one made piece. Seconds after the first tick that counts:
// 0 the line is drawn · OPEN it opens and the river runs · SHUT it closes with one clear tone.
import { wave, air, grain, fall } from './sound_wave.js';
const { sin, exp, min, max, PI } = Math, TAU = PI * 2;
export const OPEN = (48 - 8) / 60, SHUT = (98 - 8) / 60; // open, shut and wind of SPELLS[53], as numbers: this file runs on the thread that makes the sounds, without the rules (tests/sky/sound_river.test.mjs)
const bell = (f, t, k) => t > 0 ? min(1, t / .003) * exp(-t * k) * (.6 * sin(TAU * f * t) + .3 * sin(TAU * f * 2.76 * t) * exp(-t * k)) : 0;
const LOUD = .85; // how loud the whole piece is
export default {
  ids: [53],
  files: { 53: { take: new URL('../assets/spell/river.mp3', import.meta.url).href } },
  make: { 53: { scene: () => { const r = grain(531); return wave(SHUT + .8, (t, s) => {
    const z = air(s, r, t < OPEN ? .5 : .24, .05), q = t - OPEN;
    if (q < 0) { const u = t / OPEN; s.p = (s.p || 0) + (392 + 392 * u * u) / 32000; return .3 * u * (sin(TAU * s.p) + .5 * sin(TAU * s.p * 1.5)) + .45 * z * u * u; } // a rising thread
    const run = min(1, q / .03) * (t < SHUT ? 1 : exp(-(t - SHUT) * 9)); s.w = (s.w || 0) + (70 + 9 * sin(TAU * 3.1 * q)) / 32000;
    return run * (1.05 * z * (.75 + .25 * sin(TAU * 5.3 * q)) + .42 * sin(TAU * s.w) + .2 * sin(TAU * s.w * 3.01)) + .9 * fall(190, 46, 12, q) * exp(-q * 6) + .35 * bell(784, q, 5) + .4 * bell(1175, t - SHUT, 5) + .25 * bell(1568, t - SHUT - .05, 6);
  }, .9, .1); } } },
  cue(ev, F, S) { if (ev.skill === 53 && ev.stage === 'start') S.play(53, 'take', 1) || S.play(53, 'scene', LOUD); },
};
