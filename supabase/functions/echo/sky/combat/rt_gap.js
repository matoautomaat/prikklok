// What a level is worth in a fight (the owner, 26-12-2026: "level 4 monsters take just as long as level 12 or 20 monsters").
// gap = the level of the animal less yours. One rule for both sides:
//   your blows   far below you it falls in three or four, a little below in half the time, above you they stay what they are
//   its blows    far below you they hardly hurt. Above you: what rt_beat.js and rt_keen.js already add, and HURT on top of it
// ABOVE YOU (the owner, 29-12-2026: "monsters much higher than you, should never be impossible to kill, you still do normal damage, but just thier ability does much
// more damage"; it takes the place of the wall of 26-12): your blows do what they always do, whatever its level; it only has more life. Its normal attack, which nobody can
// dodge, hurts like that of an animal hardly above your own level (`plain`). Its abilities, which you can see coming and walk or roll away from, take a fixed share of your
// life at the least, whatever you wear (`ability`): a fifth three levels above you, not quite half from five; the quick blows of a string a part of that (`light`).
// NEVER ONE (the owner, 27-12-2026: "i dont want one shot mechanic when overlevled"; it takes the place of his wish of the day before): not you, not they. An animal
// far below you takes three blows, a little less far four; only an ultimate may fell it at once. And whatever its level, one blow of its leaves you half your life.
// Ordinary animals of the open world only. A giant feels the gap too, but slowly and never so that one blow is enough. Lantern Deep, the Hundred Wicks,
// practice and the examples of the skill page have their own measure. No clock and no chance: the service plays the same fight again.
import { Math } from './rt_exact.js';
import { isUltimate } from '../echo/rules/spells.js';
export const GAP = {
  one: 12, few: 8, quick: [.34, .25], never: .5,     // so many levels below you: three blows are enough · four · and no blow takes more than this share, from either side
  weak: [1, 1.15, 1.3, 1.5, 1.7, 1.9, 2.2, 2.6],     // 0 to 7 below: so much more your blows do
  top: 14,                                          // further above you nothing grows any more
  even: { from: 12, to: 40, more: .04 },             // the life of the animals grows faster than your arm: this keeps a fight with an equal about ten seconds
  firm: { one: .2, few: .1, most: .25 },             // an old one (elder) and who stands before a hidden princess (tale): quick when far below you, never in one blow: about five
  gentle: 3, grown: 7,                              // somebody new: the first three levels above you cost nothing extra, less and less so until level seven
  soft: [1, .9, .8, .7, .55, .45, .35, .28, .2, .15, .1, .07], none: .04, hurt: .02, // what its blows do: 0 to 11 below, from 12 below, more for each level above
ability: [0, 0, .1, .22, .36, .46, .48], light: .8, plain: 2, // for 0 to 6 levels above you, and further the same as 6
  ultimate: { gap: 2, alone: .66, pack: 1 },         // an ultimate may take so much at once from an animal up to two levels above you: it fells an ordinary group
  giant: { share: .6 /* its fight is five times as long: so much of `ability` */, weak: .05, most: 2, soft: .035, low: .3, hurt: .03, high: 1.4 },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), other = (F, e) => F.stage || e.helper || e.dummy || e.drill || e.demon && !F.horde?.keep || e.life !== undefined || !(F.stats.level > 0);
export const gapOf = (F, e) => other(F, e) ? null : Math.round(e.level - F.stats.level);
const above = (F, g) => Math.max(0, Math.min(GAP.top, g) - GAP.gentle * clamp((GAP.grown - F.stats.level) / (GAP.grown - 1), 0, 1));
const along = (F, g, l) => { const n = Math.min(l.length - 1, above(F, g)), i = Math.floor(n), a = l[i], b = l[Math.min(l.length - 1, i + 1)]; return a + (b - a) * (n - i); };
export const plainBy = (F, e) => { const g = gapOf(F, e); return g > GAP.plain ? F.stats.level + GAP.plain : e.level; }; // as of which level its normal attack hurts
export const neverBy = (F, e) => gapOf(F, e) === null ? Infinity : GAP.never * F.hero.max; // NEVER ONE
export const leastBy = (F, e, s) => { const g = gapOf(F, e), q = e.cue || e.blow; return g > 0 && !(s || q)?.plain ? along(F, g, GAP.ability) * (e.boss ? GAP.giant.share : q?.light ? GAP.light : 1) : 0; }; // at least this share of your life for an ability of its, s: the blow
// -> k: times what your blow does, least: at least this share of its life for a real blow (no burning, no echo), most: no blow takes more than this share
const PLAIN = { k: 1, least: 0, most: .5 }, FREE = { k: 1, least: 0, most: Infinity };
export function mine(F, e, skill = 0) {
  const g = gapOf(F, e), free = e.boss || e.dummy || e.helper || e.demon; if (g === null) return free ? FREE : PLAIN; const G = GAP.giant;
  if (e.boss) return { k: g < 0 ? Math.min(G.most, 1 - G.weak * g) : 1, least: 0, most: Infinity };
  const even = 1 + GAP.even.more * clamp(Math.min(e.level, F.stats.level) /* above you: what you do to an equal */ - GAP.even.from, 0, GAP.even.to - GAP.even.from);
  const most = isUltimate(skill) && g <= GAP.ultimate.gap ? e.pack > 1 ? GAP.ultimate.pack : GAP.ultimate.alone : .5;
  if (g > 0) return { k: even, least: 0, most };
  const n = -g, k = even * GAP.weak[Math.min(n, GAP.weak.length - 1)];
  if ((e.elder || e.tale) && n >= GAP.few) return { k, least: n >= GAP.one ? GAP.firm.one : GAP.firm.few, most: GAP.firm.most };
  return n >= GAP.few ? { k, least: GAP.quick[n >= GAP.one ? 0 : 1], most: isUltimate(skill) ? 1 : GAP.never } : { k, least: 0, most };
}
export function theirs(F, e) {
  const g = gapOf(F, e); if (g === null) return 1; const G = GAP.giant;
  if (e.boss) return g < 0 ? Math.max(G.low, 1 + G.soft * g) : Math.min(G.high, 1 + G.hurt * g);
  return g > 0 ? 1 + GAP.hurt * above(F, g) : -g < GAP.soft.length ? GAP.soft[-g] : GAP.none;
}
