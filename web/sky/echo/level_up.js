// WOLKENTUIN: what a level brings: a point, and the spells that open. The card after a fight says it (combat/view_win.js), the page of your skills looks ahead.
import { SKILLS } from '../combat/rt_skills.js';
import { SPELLS, mayUse, opensAt } from './rules/spells.js';
import { say } from './words_you.js';

const ALL = Object.keys(SPELLS).map(Number), order = (a, b) => opensAt(a) - opensAt(b);
export const brings = (from, to, who) => ({ level: to, points: Math.max(0, to - from), spells: ALL.filter(id => opensAt(id) > from && opensAt(id) <= to && mayUse(who, id)).sort(order) });
export const nextUp = (level, who) => { const at = Math.min(...ALL.filter(id => mayUse(who, id)).map(opensAt).filter(n => n > level && n <= 60)); return Number.isFinite(at) ? { level: at, spells: brings(at - 1, at, who).spells } : null; }; // the next level at which something opens

export function lineOf(from, to, zh, who) { // what it says, apart from the page: { level, points, spells, text }
  const b = brings(from, to, who), pts = say(zh, b.points === 1 ? 'sk.point' : 'sk.points', { n: b.points });
  return { ...b, text: say(zh, 'sk.level', { n: to }), pts, names: b.spells.map(id => (zh ? SKILLS[id].zh : SKILLS[id].name)) };
}
