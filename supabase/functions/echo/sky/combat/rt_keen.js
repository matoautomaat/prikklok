// How much a wild animal asks of you (the owner, 26-12-2026: ordinary and red ones "way too easy"). First how it fights, then how hard it hits. Its life stays as it was.
//   pace    it waits less between two strings. The opening after a string keeps its whole length: your turn stays your turn
//   heavy   more often a string with its clear, heavy blow in it
//   force   what a blow does to you
// k: grows from level FROM to FULL, the very first animals notice nothing. up: 0 at your own level, 1 when it is five levels above you (the red number on its name); it counts in full from your own level NEW + 1.
// Not for giants, helpers, practice, the examples of the skill page and Lantern Deep: they have their own measure. No clock, no chance of its own.
import { Math } from './rt_exact.js';
export const KEEN = { from: 2, full: 12, red: 5, new: 6, most: 1.6, group: .5,
  pace: [.1, .3], heavy: [.6, 6], quick: [1.6, 1], great: [3.2, 10], less: .6, till: [14, 36], blow: [.55, .2] }; // each: at your own level, and so much more when it is red
// Some kinds are easy to walk away from, some are always at your heels.
export const TEMPER = {
  theepo: 2.6, geodor: 1.8, kwaki: 1.2, lumi: 1.5, dakko: 1.5, tingel: 1.25, zijdra: 1.2, trommo: 1.3, mosso: 1.25, zegella: 1.15, porsela: 1, bambas: 1.05,
  oeli: .85, lotil: .9, vonkel: .9, snippo: .9, inkra: .95,
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const keen = (F, e) => {
  if (F.stage || e.boss || e.helper || e.dummy || e.drill || e.life !== undefined) return null;
  const k = clamp((e.level - KEEN.from) / (KEEN.full - KEEN.from), 0, 1) * (e.pack > 1 || e.index ? KEEN.group : 1);
  return { k, up: k * clamp((e.level - F.stats.level) / KEEN.red, 0, KEEN.most) * clamp((F.stats.level - 1) / KEEN.new, 0, 1) };
};
const of = (F, e, [a, b]) => { const q = keen(F, e); return q ? a * q.k + b * q.up : 0; };
export const paceOf = (F, e) => 1 / (1 + of(F, e, KEEN.pace));
export const heavyOf = (F, e) => 1 + of(F, e, KEEN.heavy);
export const forceOn = (F, e) => {
  const q = keen(F, e); if (!q) return 1; const [a, b] = e.cue && !e.cue.light ? KEEN.great : KEEN.quick, [x, y] = KEEN.till;
  return 1 + (a * q.k + b * q.up) * (1 - KEEN.less * clamp((e.level - x) / (y - x), 0, 1)) * (TEMPER[e.species] || 1);
};
// One blow never takes more of your life than this: at your own level the third one is too many, of a red one the second.
export const mostOn = (F, e) => { const q = keen(F, e); return q ? (KEEN.blow[0] + KEEN.blow[1] * Math.min(1, q.up)) * F.hero.max : Infinity; };
