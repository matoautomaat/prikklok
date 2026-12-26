// What a level is worth in a fight (the owner, 26-12-2026: "level 4 monsters take just as long as level 12 or 20 monsters").
// gap = the level of the animal less yours. One rule for both sides:
//   your blows   far below you it falls at once, a little below in half the time, above you every level costs more time
//   its blows    far below you they hardly hurt. Above you: what rt_beat.js and rt_keen.js already add, and HURT on top of it
// Ordinary animals of the open world only. A giant feels the gap too, but slowly and never so that one blow is enough. Lantern Deep, the Hundred Wicks,
// practice and the examples of the skill page have their own measure. No clock and no chance: the service plays the same fight again.
import { Math } from './rt_exact.js';
export const GAP = {
  one: 12, few: 8,                                  // so many levels below you: one plain blow is enough · at most two
  weak: [1, 1.15, 1.3, 1.5, 1.7, 1.9, 2.2, 2.6],     // 0 to 7 below: so much more your blows do
  strong: .1667, top: 14,                           // each level above: so much longer it lasts
  even: { from: 12, to: 40, more: .04 },             // the life of the animals grows faster than your arm: this keeps a fight with an equal about ten seconds
  firm: { one: .2, few: .1, most: .25 },             // an old one (elder) and who stands before a hidden princess (tale): quick when far below you, never in one blow: about five
  gentle: 3, grown: 7,                              // somebody new: the first three levels above you cost nothing extra, less and less so until level seven
  soft: [1, .9, .8, .7, .55, .45, .35, .28, .2, .15, .1, .07], none: .04, hurt: .02, // what its blows do: 0 to 11 below, from 12 below, more for each level above
  giant: { weak: .05, most: 2, strong: .035, least: .6, soft: .035, low: .3, hurt: .03, high: 1.4 },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), other = (F, e) => F.stage || e.helper || e.dummy || e.drill || e.demon && !F.horde?.keep || e.life !== undefined || !(F.stats.level > 0);
export const gapOf = (F, e) => other(F, e) ? null : Math.round(e.level - F.stats.level);
const above = (F, g) => Math.max(0, Math.min(GAP.top, g) - GAP.gentle * clamp((GAP.grown - F.stats.level) / (GAP.grown - 1), 0, 1));
// -> k: times what your blow does, least: at least this share of its life for a real blow (no burning, no echo), most: no blow takes more than this share
const PLAIN = { k: 1, least: 0, most: .5 }, FREE = { k: 1, least: 0, most: Infinity };
export function mine(F, e) {
  const g = gapOf(F, e), free = e.boss || e.dummy || e.helper || e.demon; if (g === null) return free ? FREE : PLAIN; const G = GAP.giant;
  if (e.boss) return { k: g < 0 ? Math.min(G.most, 1 - G.weak * g) : Math.max(G.least, 1 / (1 + G.strong * g)), least: 0, most: Infinity };
  const even = 1 + GAP.even.more * clamp(e.level - GAP.even.from, 0, GAP.even.to - GAP.even.from);
  if (g > 0) return { k: even / (1 + GAP.strong * above(F, g)), least: 0, most: .5 };
  const n = -g, k = even * GAP.weak[Math.min(n, GAP.weak.length - 1)];
  if ((e.elder || e.tale) && n >= GAP.few) return { k, least: n >= GAP.one ? GAP.firm.one : GAP.firm.few, most: GAP.firm.most };
  return n >= GAP.one ? { k, least: 1, most: 1 } : n >= GAP.few ? { k, least: .5, most: 1 } : { k, least: 0, most: .5 };
}
export function theirs(F, e) {
  const g = gapOf(F, e); if (g === null) return 1; const G = GAP.giant;
  if (e.boss) return g < 0 ? Math.max(G.low, 1 + G.soft * g) : Math.min(G.high, 1 + G.hurt * g);
  return g > 0 ? 1 + GAP.hurt * above(F, g) : -g < GAP.soft.length ? GAP.soft[-g] : GAP.none;
}
