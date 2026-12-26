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
// TOGETHER: who fights beside a friend has a part of the animal at his own level: a little above him at most, and never so far below that one blow ends it.
// So level 1 and level 40 are busy with the same animal for about as long. It is worth what that part was (hunt.js).
export const PART = { up: 2, down: 5 };
export const partOf = (level, wild) => Math.max(1, Math.max(level - PART.down, Math.min(level + PART.up, wild)));
const SHARE = [1, .7, .55, .45];
export const shareOf = n => SHARE[Math.max(1, Math.min(4, n)) - 1];
