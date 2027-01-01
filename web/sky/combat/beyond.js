// "Dangerous": from how many levels above you, and what is said when you lost there. Your blows do what they always do, only its abilities hurt far more (rt_gap.js). The mark on the plates is the same everywhere (interface.js).
//   beyond(4 levels above) -> 0 fine, 1 hard, 2 ☠: two or three of its abilities and you lie there        whyLost(enemies, mine, word) -> one line, or null when it was a fair fight
export const HARD = 5, WALL = 8, beyond = (level, mine) => !(mine > 0) ? 0 : level >= mine + WALL ? 2 : level >= mine + HARD ? 1 : 0;
export function whyLost(enemies, mine, word) {
  const top = (enemies || []).reduce((m, e) => e.dummy || e.id === 'echo' ? m : Math.max(m, e.level || 0), 0); if (!beyond(top, mine)) return null;
  return word(`Level ${top} against your ${mine}: you can beat it, but its red abilities hit very hard. Roll out of them`, `对手 ${top} 级，你 ${mine} 级：能打赢，但它的红色技能很痛，记得闪避`);
}
export const short = name => name.split(/[,，]/)[0]; // "Ozmarel, the Wax Magistrate" on a narrow bar: his level has to stay in sight
