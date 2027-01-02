// The sounds of 67 Heart of the Gale in a fight: recordings in the family of its film (files; art/sky/ult_sound/fight_67.py), and until those are there the ones worked out here.
// A long breath in, in which the wind comes near, and a moment of nothing · the dome: a deep push of air with a wide gust over it · leaves and drops that come down. A phone has no deep tones, so each has something above 200 Hz in it.
import { wave, air, grain, fall } from './sound_wave.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, exp, min, max, PI, tanh } = Math, TAU = PI * 2, W = SPELLS[67], at = name => new URL(`../assets/spell/gale_${name}.mp3`, import.meta.url).href;
// One caster: which sound at which moment. The breath is held, so that it is gone at once when the spell breaks off. made: false without the sounds worked out here (a friend's cast)
export function caster(P, made = true) {
  let breath = null; const say = (name, vol, o) => P.play(67, 'r_' + name, vol, o) || made && P.play(67, name, vol, o), hush = () => { breath?.stop?.(.05); breath = null; };
  return { hush, get rings() { return !!breath; }, cue(id, s) { if (id !== 67) return; if (s === 'start') { hush(); breath = say('breath', .65); } if (s === 'peak') { breath = null; say('burst', .95); } if (s === 'break') hush(); if (s === 'end') breath = null; } };
}
let own = null, desk = null; const mine = P => { if (desk !== P) { own?.hush(); own = caster(desk = P); } return own; };
export default {
  ids: [67],
  files: { 67: { r_breath: at('breath'), r_burst: at('burst') } },
  make: { 67: {
    breath: () => { const r = grain(671), lo = {}, long = (W.burst - W.wind) / 60, still = (W.hush - W.wind) / 60; return wave(long, (t, s) => { const u = min(1, t / still); return (1.3 * air(s, r, .08 + .34 * u, .03) * u * u + 1.5 * air(lo, r, .05 + .05 * u, .01) * u + .2 * sin(TAU * (220 + 110 * u) * t) * u * u) * min(1, t / .05) * exp(-max(0, t - still) * 26); }, .6, .04); },
    burst: () => { const r = grain(672), lo = {}, hi = {}; return wave(2, (t, s) => tanh(1.6 * (1.3 * fall(150, 42, 9, t) * exp(-t * 4.2) + 1.5 * air(s, r, .34 * exp(-t * 1.3) + .05, .04) * min(1, t / .012) * exp(-t * 1.9) + 1.8 * air(lo, r, .08, .01) * exp(-t * 2.4) + .35 * air(hi, r, .8, .5) * (.5 + .5 * sin(TAU * 13 * t) * sin(TAU * 5.3 * t)) * max(0, min(1, t - .3)) * exp(-max(0, t - .9) * 3))), .52 /* under the shout that goes with it */, .3); },
  } },
  cue(ev, F, P) { if (ev.skill === 67) mine(P).cue(67, ev.stage); },
  step(F, dt, P) { if (own?.rings && F.hero.action?.skill !== 67) own.hush(); }, // broken off
};
