// Red or yellow: does this animal attack first? Nothing here is saved or sent: the phone works it out again every time from who the
// animal is, where it lives and how far you are. The first line that fits decides. Everything is yellow round the place where
// somebody new begins, for somebody who has hardly fought, and for whoever is far stronger than the animal (not the bold ones).
//   moodOf(wild, home, hero, start) -> 'red' | 'yellow'     hero: { level, wins }
//   groupOf(level, area, land) -> how many real neighbours may fight at once (jobs() of the fight says what each of them does)
//   shareOf(n) -> what each of n beaten animals is worth in experience
export const PEACE = 40, NEW = { level: 3, wins: 2 }, ABOVE = 8;
export const LANDING = { r: 72, hero: 12, wild: 20 }; // the first 60 m of road from any landing (and the homes beside it): who is 20 or more waits there until a player of 12 or lower strikes; its level still stands in red
const soft = area => area === 'meadow' || area === 'camp';
export function moodOf(wild, home, hero, start) {
  if (!wild || !home) return 'yellow';
  if (start && (home.x - start.x) * (home.x - start.x) + (home.z - start.z) * (home.z - start.z) < PEACE * PEACE) return 'yellow';
  if (!(hero?.level >= NEW.level) || !(hero.wins >= NEW.wins)) return 'yellow';
  if (start && hero.level <= LANDING.hero && wild.level >= LANDING.wild && (home.x - start.x) * (home.x - start.x) + (home.z - start.z) * (home.z - start.z) < LANDING.r * LANDING.r) return 'yellow'; // before `fierce`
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
// Far above him a friend is no way round the wall (rt_gap.js: WALL): more than `under` + `up` levels above you, your part comes no lower than `under` below what it really is.
export const PART = { up: 2, under: 12 };
export const partOf = (level, wild) => Math.max(1, Math.min(wild, Math.max(level + PART.up, wild - PART.under)));
const SHARE = [1, .7, .55, .45, .42];
export const shareOf = n => SHARE[Math.max(1, Math.min(SHARE.length, n)) - 1];
// One that fell, of so many you fought together: what it is worth. The service pays it and the screen says it (combat/integration.js): `mine` is the level you began the fight with.
export const fallenXP = ({ level, mine, many = 1, leads = false }) => worthOf({ level, mine, share: shareOf(many) * (leads ? 1.5 : 1) });

// ================ LEVELS
// (Here and not in a file of its own: the first picture has a fixed number of scripts, tests/sky/files.test.mjs.)
// What a level costs and what it is worth outside the fight (the owner, 26-12-2026: "now we leveled way too fast"). The fight itself: combat/rt_gap.js.
//   ANIMALS  so many animals of your own level bring you to the next one (27-12-2026, the owner: "a bit too slow": a third fewer)
//   worthOf  what an animal of another level is worth to you: far below you hardly anything
//   heldOf   what you wear above your level works partly until you have grown into it
//   rebase   once for everybody who played before: above level 10 you start again at 10, and everything you own stays
export const TOP_LEVEL = 60;
const ANIMALS = [[1, 2], [4, 5], [5, 7], [10, 13], [20, 23], [35, 39], [60, 65]];
export const oneOf = level => 35 + level * 2; // the experience of one ordinary animal
export const animalsFor = level => { const i = Math.max(1, ANIMALS.findIndex(q => q[0] >= level)), [a, n] = ANIMALS[i - 1], [b, m] = ANIMALS[i]; return n + (m - n) * (level - a) / (b - a); };
export const nextXP = level => level >= TOP_LEVEL ? 0 : Math.round(animalsFor(level) * oneOf(level));

const BELOW = [1, .95, .9, .8, .65, .5, .38, .28, .18, .12, .08, .05], NEARLY_NOTHING = .02;
const REACH = 10; // more than ten levels above you counts as ten: no single win lifts you through half the game
export const MORE = 1.25, GIANT_PART = .8; // the owner, 28-12-2026: "monsters should give a bit more xp, and bosses much more": an animal a quarter more than oneOf, a giant of your own level most of a level (it was a third)
// -> experience for one that has fallen. share: one of several beaten together
export function worthOf({ level, boss, mine, share = 1 }) {
  const at = Math.min(level, mine + REACH), gap = at - mine;
  if (boss) return Math.max(1, Math.round((nextXP(Math.min(TOP_LEVEL - 1, at)) * GIANT_PART) * (gap < 0 ? Math.max(.1, 1 + .06 * gap) : 1) * share));
  return Math.max(1, Math.round(oneOf(at) * MORE * (gap < 0 ? BELOW[-gap] ?? NEARLY_NOTHING : 1 + .03 * gap) * share));
}

// What you wear together may be stronger than your level: up to this much of each it counts in full, above it for a part. So nobody is naked, nothing is
// refused or taken off, a better thing stays the better one, and it grows into its full force with you. From FREE on there is no limit at all.
export const WORN = { attack: .45, elemental: .16, crit: .2, critDamage: .12, cdr: .14, leech: .06, hp: 60, defence: .1, resist: .12, cut: .05 }, FREE = 36, REST = .3;
const roomOf = (level, k) => !(level > 0) || level >= FREE ? Infinity : (WORN[k] ?? Infinity) * (1 + Math.max(0, level - 10) / 13);
export const heldOf = (level, sum) => Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, (v - roomOf(level, k)) * (1 - REST)]).filter(([, v]) => v > 1e-9)); // what comes off

// ---- once. h.lv: 2, this save has been looked at. h.before: what it was, so it can be put back: { level, xp, who, tree, per: { who: tree } } (who: whose tree it is)
export const START = 10, START_SHOWN = 12, MARK = 2;
export const reachOf = h => Math.max(h.level, h.before?.level || 0); // the spells you had opened stay yours
// h.ahead: a number for the screen only. No rule reads it (tests/echo/levels.test.mjs). It melts away towards the top, where the screen and the level are one.
export const shownOf = (h, level = h.level) => h?.ahead > 0 && level < TOP_LEVEL ? Math.max(level, Math.min(TOP_LEVEL - 1, level + Math.ceil(h.ahead * Math.min(1, (TOP_LEVEL - level) / (TOP_LEVEL - START_SHOWN))))) : level;
const filled = tree => !!tree && Object.keys(tree).length > 0;
const treesOf = h => Object.fromEntries(Object.entries(h.per || {}).filter(([, q]) => filled(q?.tree)).map(([who, q]) => [who, q.tree]));
const asItIs = h => { const per = treesOf(h); return { level: h.level, xp: h.xp || 0, ...(h.who && { who: h.who }), tree: h.tree || {}, ...(filled(per) && { per }) }; };
export function rebase(h, shown = false) {
  if (!h || h.lv >= MARK) return false;
  const start = shown ? START_SHOWN : START; h.lv = MARK; if (!(h.level > start)) return false;
  h.before = asItIs(h);
  if (shown) h.ahead = h.level - start;
  h.level = start; h.xp = 0; h.next = nextXP(start); h.tree = {};
  if (h.per) h.per = Object.fromEntries(Object.entries(h.per).map(([who, q]) => [who, q?.tree ? { ...q, tree: {} } : q]));
  return true;
}
// The way back, for the one who looks after the saves. Nobody calls it by himself. Everybody you can be gets the own points of before; what stood there until
// now goes to h.undone. Who has climbed past the old level already keeps the new one, and the points given out since then.
export function undoRebase(h) {
  const b = h?.before; if (!b) return false;
  const now = asItIs(h), past = h.level > b.level || h.level === b.level && now.xp >= b.xp, had = { ...b.per }; had[b.who || h.who || ''] = b.tree;
  const back = (who, tree) => (had[who] && !(past && filled(tree)) ? { ...had[who] } : tree);
  if (!past) { h.level = b.level; h.xp = b.xp; } h.next = nextXP(h.level);
  h.tree = back(h.who || '', h.tree) || {};
  if (h.per) h.per = Object.fromEntries(Object.entries(h.per).map(([who, q]) => { const tree = back(who, q?.tree); return [who, tree ? { ...q, tree } : q]; }));
  h.undone = now; delete h.before; delete h.ahead; return true;
}
