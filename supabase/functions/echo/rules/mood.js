// Red or yellow: does this animal attack first? Nothing here is saved or sent: the phone works it out again every time from who the
// animal is, where it lives and how far you are. The first line that fits decides. Everything is yellow round the place where
// somebody new begins, for somebody who has hardly fought, and for whoever is far stronger than the animal (not the bold ones).
//   moodOf(wild, home, hero, start) -> 'red' | 'yellow'     hero: { level, wins }
//   groupOf(level, area, land) -> how many real neighbours may fight at once (jobs() of the fight says what each of them does)
//   shareOf(n) -> what each of n beaten animals is worth in experience
export const PEACE = 40, NEW = { level: 3, wins: 2 }, ABOVE = 8;
const soft = area => area === 'meadow' || area === 'camp';
export function moodOf(wild, home, hero, start) {
  if (!wild || !home) return 'yellow';
  if (start && (home.x - start.x) * (home.x - start.x) + (home.z - start.z) * (home.z - start.z) < PEACE * PEACE) return 'yellow';
  if (!(hero?.level >= NEW.level) || !(hero.wins >= NEW.wins)) return 'yellow';
  if (hero.level - wild.level >= ABOVE && !home.fierce && !wild.elder && wild.temper !== 'brave') return 'yellow'; // the bold ones come at anybody, however strong: a strong player also has somebody to fight
  if (home.fierce) return 'red'; // a home where somebody bad-tempered lives, whoever it is (places/peak.js)
  if (home.fierce === false) return 'yellow'; // and one where everybody leaves you alone
  const t = wild.temper;
  if (t === 'shy') return 'yellow';
  if (wild.elder) return soft(wild.area) ? 'yellow' : 'red';
  if (t === 'brave') return 'red';
  if (t === 'proud') return soft(wild.area) ? 'yellow' : 'red';
  if (t === 'playful') return wild.area === 'moon' || wild.area === 'crown' ? 'red' : 'yellow';
  return 'yellow';
}
export function groupOf(level, area, land) {
  const n = level >= 12 ? 4 : level >= 8 ? 3 : level >= 4 ? 2 : 1;
  return Math.min(n, soft(area) ? 2 : land === 'peak' ? 3 : 4);
}
// TOGETHER: who fights beside a friend has a part of the animal at his own level: a little above him at most. Far below him it
// is as weak for him as when he is alone (combat/rt_gap.js): his part falls at once, and the other one keeps his own. It is worth what that part was (hunt.js).
export const PART = { up: 2 };
export const partOf = (level, wild) => Math.max(1, Math.min(level + PART.up, wild));
const SHARE = [1, .7, .55, .45];
export const shareOf = n => SHARE[Math.max(1, Math.min(4, n)) - 1];

// ================ LEVELS
// (Here and not in a file of its own: the first picture has a fixed number of scripts, tests/sky/files.test.mjs.)
// What a level costs and what it is worth outside the fight (the owner, 26-12-2026: "now we leveled way too fast"). The fight itself: combat/rt_gap.js.
//   ANIMALS  so many animals of your own level bring you to the next one
//   worthOf  what an animal of another level is worth to you: far below you hardly anything
//   heldOf   what you wear above your level works partly until you have grown into it
//   rebase   once for everybody who played before: above level 10 you start again at 10, and everything you own stays
export const TOP_LEVEL = 60;
const ANIMALS = [[1, 2], [4, 6], [5, 10], [10, 20], [20, 35], [35, 60], [60, 100]];
export const oneOf = level => 35 + level * 2; // the experience of one ordinary animal
export const animalsFor = level => { const i = Math.max(1, ANIMALS.findIndex(q => q[0] >= level)), [a, n] = ANIMALS[i - 1], [b, m] = ANIMALS[i]; return n + (m - n) * (level - a) / (b - a); };
export const nextXP = level => level >= TOP_LEVEL ? 0 : Math.round(animalsFor(level) * oneOf(level));

const BELOW = [1, .95, .9, .8, .65, .5, .38, .28, .18, .12, .08, .05], NEARLY_NOTHING = .02;
const REACH = 10; // more than ten levels above you counts as ten: no single win lifts you through half the game
export const GIANT_PART = 1 / 3; // a giant of your own level: a third of a level
// -> experience for one that has fallen. share: one of several beaten together
export function worthOf({ level, boss, mine, share = 1 }) {
  const at = Math.min(level, mine + REACH), gap = at - mine;
  if (boss) return Math.max(1, Math.round((nextXP(Math.min(TOP_LEVEL - 1, at)) * GIANT_PART) * (gap < 0 ? Math.max(.1, 1 + .06 * gap) : 1) * share));
  return Math.max(1, Math.round(oneOf(at) * (gap < 0 ? BELOW[-gap] ?? NEARLY_NOTHING : 1 + .03 * gap) * share));
}

// What you wear together may be stronger than your level: up to this much of each it counts in full, above it for a part. So nobody is naked, nothing is
// refused or taken off, a better thing stays the better one, and it grows into its full force with you. From FREE on there is no limit at all.
export const WORN = { attack: .45, elemental: .5, crit: .42, critDamage: .3, cdr: .2, leech: .06, hp: 60, defence: .12, resist: .42 }, FREE = 36, REST = .3;
const roomOf = (level, k) => !(level > 0) || level >= FREE ? Infinity : (WORN[k] ?? Infinity) * (1 + Math.max(0, level - 10) / 13);
export const heldOf = (level, sum) => Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, (v - roomOf(level, k)) * (1 - REST)]).filter(([, v]) => v > 1e-9)); // what comes off

// ---- once. h.lv: 2, this save has been looked at. h.before: what it was, so it can be put back: { level, xp, tree, per: { who: tree } }
export const START = 10, START_SHOWN = 12, MARK = 2;
export const reachOf = h => Math.max(h.level, h.before?.level || 0); // the spells you had opened stay yours
// shown: one player (known to the service only by a mark, server.js) starts at 12, and her own screen goes on counting from her old level: h.ahead is the
// difference. It is for the eye alone: only shownOf and the pages read it, no rule does (tests/echo/levels.test.mjs).
export const shownOf = (h, level = h.level) => level + (h?.ahead > 0 ? h.ahead : 0);
export function rebase(h, shown = false) {
  if (!h || h.lv >= MARK) return false;
  const start = shown ? START_SHOWN : START; h.lv = MARK; if (!(h.level > start)) return false;
  const per = Object.fromEntries(Object.entries(h.per || {}).filter(([, q]) => q?.tree && Object.keys(q.tree).length).map(([who, q]) => [who, q.tree]));
  h.before = { level: h.level, xp: h.xp || 0, tree: h.tree || {}, ...(Object.keys(per).length && { per }) };
  if (shown) h.ahead = h.level - start;
  h.level = start; h.xp = 0; h.next = nextXP(start); h.tree = {};
  if (h.per) h.per = Object.fromEntries(Object.entries(h.per).map(([who, q]) => [who, q?.tree ? { ...q, tree: {} } : q]));
  return true;
}
// The way back, for the one who looks after the saves. Nobody calls it by himself.
export function undoRebase(h) {
  const b = h?.before; if (!b) return false;
  h.level = b.level; h.xp = b.xp; h.next = nextXP(b.level); h.tree = { ...b.tree };
  for (const who in b.per || {}) if (h.per?.[who]) h.per[who] = { ...h.per[who], tree: { ...b.per[who] } };
  delete h.before; delete h.ahead; return true;
}
