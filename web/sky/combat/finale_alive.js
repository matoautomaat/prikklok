// FULL: the long film of a great spell whose star lives on (rt_full.js: `live`). The film itself is the one of finale_<id>.js; at CUT, on the blow and before anything that would be his end, it stops, all that it drew
// goes away, and one last look follows: he stands there, struck, still on his feet. Then the lens glides back and the fight goes on where it was. finale.js asks for it; a film that has no second here is cut at its last tenth.
import { clamp, smooth } from './spell_kit.js';

// second of the film: the blow is there, he is still whole
export const CUT = { 8: 8.6, 37: 8.9, 40: 8.86, 47: 9.3, 48: 8.6, 49: 10.42, 53: 8.3, 55: 7.6, 57: 5.38, 58: 10.02, 59: 8.62, 60: 8.62, 61: 10.8, 64: 20.82, 65: 18.9, 66: 16.9, 67: 11.2 };
export const LASTS = 2.1; // seconds of that last look
export const cutOf = def => Math.min(CUT[def.id] ?? def.long * .9, def.long);
// what still glows on him: the colour of that film
const HUE = { 8: 0xff8a3a, 37: 0xffd060, 40: 0xbfe4ff, 47: 0x7dffc4, 48: 0x3aa4ff, 49: 0x9be6ff, 53: 0x3a9cff, 55: 0xcfe6ff, 57: 0xff5a30, 58: 0x6aa8ff, 59: 0xff9a50, 60: 0x3dff8c, 61: 0xffd24a, 64: 0xb48cff, 65: 0xb070ff, 66: 0xff5a2a, 67: 0x8fdcc0 };

export function alive(S, from) {
  const hue = HUE[S.def.id] || 0xffe08a, c = S.kit.right.clone(), u = t => clamp((t - from) / LASTS), long = from + LASTS;
  return { long, shots: [
    { from, to: from + .6, on: 'foe', dark: .3, hot: .15, ease: 'out', keys: [[from, [7.5, 1.6, 14.5], [0, 4, 0], 58, .05], [from + .6, [7, 2, 14], [0, 3.9, 0], 56, .02]] },
    { from: from + .6, to: long, on: 'foe', dark: .12, ease: 'soft', keys: [[from + .6, [7, 2, 14], [0, 3.9, 0], 56, .02], [long, [5.5, 3.4, 17.5], [0, 3.7, 0], 56, 0]] }],
  step(t, dt) {
    const k = u(t), hard = 1 - smooth(k * 2.2), left = 1 - smooth((k - .15) / .6), f = S.foe; f.mood(k < .72 ? 'hit' : 'stand'); f.push(.9 * smooth((t - from) / .14) * (1 - smooth((k - .45) / .5))); f.tint(hue, .9 * left);
    if (S.at(from)) { S.flash(.85, '#fff'); S.shake(.4); S.dust(f.p, 16, 1.2 + 2.4 * f.k, 0xcdbfa6); }
    f.chest(c); S.glow(c, (1.6 + 1.4 * hard) * f.k, hue, .7 * left); if (dt && k < .6) S.sparks(c, S.low ? 2 : 4, 3 + 4 * f.k, hue, .7);
    S.dark(.35 * hard, .2 * hard);
  } };
}
