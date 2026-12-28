// The sounds of 66 Dance of the Fire Dragon in a fight: recordings in the family of its film (files; art/sky/ult_sound/fight_66.py), and until those are there the ones worked out here.
// The blade catches fire and the mark lights up · three burning cuts, each a little lower · the dragon roars out of the sword · it has gone round. A phone has no deep tones, so each has something above 200 Hz in it.
import { wave, air, grain, fall } from './sound_wave.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, exp, min, max, PI, tanh } = Math, TAU = PI * 2, W = SPELLS[66], at = name => new URL(`../assets/spell/firedragon_${name}.mp3`, import.meta.url).href;
const ping = (f, t, k) => (t > 0 ? min(1, t / .002) * exp(-t * k) * (.6 * sin(TAU * f * t) + .3 * sin(TAU * f * 2.41 * t) * exp(-t * k)) : 0), growl = (f, t) => tanh(2.2 * (sin(TAU * f * t + 2.4 * sin(TAU * f * .5 * t)) + .5 * sin(TAU * f * 2.02 * t)) * (.7 + .3 * sin(TAU * 27 * t)));
// One caster: which sound at which moment. The first is held, so that it is gone at once when the spell breaks off. made: false without the sounds worked out here (a friend's cast)
export function caster(P, made = true) {
  let fire = null; const say = (name, vol, o) => P.play(66, 'r_' + name, vol, o) || made && P.play(66, name, vol, o), hush = () => { fire?.stop?.(.05); fire = null; };
  return { hush, get rings() { return !!fire; }, cue(id, s, n) {
    if (id !== 66) return; if (s === 'start') { hush(); fire = say('light', .6); } if (s === 'pulse' && n) { fire = null; say('cut', .6, { rate: 1.08 - .08 * n }); } if (s === 'land') say('roar', .75); if (s === 'peak') { fire = null; say('blow', .95); } if (s === 'break') hush(); if (s === 'end') fire = null;
  } };
}
let own = null, desk = null; const mine = P => { if (desk !== P) { own?.hush(); own = caster(desk = P); } return own; };
export default {
  ids: [66],
  files: { 66: { r_light: at('light'), r_cut: at('cut'), r_roar: at('roar'), r_blow: at('blow') } },
  make: { 66: {
    light: () => { const r = grain(661), lo = {}, m = (W.mark - W.wind) / 60; return wave((W.first - W.wind) / 60, (t, s) => 1.1 * air(s, r, .3, .03) * min(1, t / .02) * (.5 + .5 * exp(-t * 3) + .5 * t) + 1.2 * air(lo, r, .1, .01) * exp(-t * 3) + .5 * ping(294, t - m, 4) + .3 * ping(440, t - m, 5), .6, .1); },
    cut: () => { const r = grain(662), lo = {}; return wave(.42, (t, s) => tanh(1.6 * (1.3 * air(s, r, .7, .2) * min(1, t / .004) * exp(-t * 16) + .9 * air(lo, r, .2, .03) * exp(-t * 8) + .45 * ping(1180, t, 14) + .5 * fall(210, 70, 16, t) * exp(-t * 9))), .7, .05); },
    roar: () => { const r = grain(663); return wave(1.1, (t, s) => min(1, t / .05) * exp(-max(0, t - .4) * 3.4) * (.75 * growl(118 - 34 * t, t) + .9 * air(s, r, .35, .05)), .75, .2); },
    blow: () => { const r = grain(664), lo = {}; return wave(1.6, (t, s) => tanh(1.7 * (1.2 * fall(180, 44, 10, t) * exp(-t * 3.6) + 1.3 * air(s, r, .32, .04) * min(1, t / .01) * exp(-t * 2.6) + 1.9 * air(lo, r, .09, .01) * exp(-t * 2.6) + .35 * ping(587, t, 5))), .92, .2); },
  } },
  cue(ev, F, P) { if (ev.skill === 66) mine(P).cue(66, ev.stage, ev.n); },
  step(F, dt, P) { if (own?.rings && F.hero.action?.skill !== 66) own.hush(); }, // broken off
};
