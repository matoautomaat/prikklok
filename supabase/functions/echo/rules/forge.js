// Wolkentuin: what dust is for. Three uses, all chosen by the player and none of them chance: bring back a thing you took apart
// (hero.js), make a thing you never had, or make a thing you own better. Nothing here runs out, waits or gets lost.
export const STEPS = 3;
// The first step also wakes the effect below, so it is cheap: with your first boots after two won fights.
export const improvePrice = (rarity, step) => (rarity + 2) * [0, 1, 3, 6][step];
const MAKE = [3, 6, 10, 16, 28, 44, 64];
export const makePrice = (rarity, perk) => MAKE[rarity] + (perk ? 32 : 0);
// What every won fight gives besides the thing itself: one, one more against somebody of about your own level (from 25 on nobody
// is stronger, so that is enough), one more when others fell with it. A giant you have beaten before: four.
export const winDust = (level, hero, boss, more = 0) => boss ? 4 : 1 + (level >= Math.min(hero, 25) - 8 ? 1 : 0) + (more > 0 ? 1 : 0);

// Five small effects, one for each of these places on the body. They wake with the first step and are decided in the fight itself
// (combat/rt_tricks.js reads its numbers here). They hang on something you do well, never on luck.
export const TRICKS = {
  boots: { id: 'spring', name: ['Bounce Back', '借力'], text: ['Dodge at the last moment and your next strike hits even harder.', '极限闪避后，下一次攻击威力更强。'], lasts: 2, power: 1.33 },
  gloves: { id: 'burst', name: ['Aftershock', '余震'], text: ['Your heavy strike on a creature with a broken guard sends out a shock of the element already on it.', '重击破防的对手，会引爆它身上已有的元素。'], range: 2.4, power: 16 },
  necklace: { id: 'inhale', name: ['Deep Breath', '吐纳'], text: ['Let two elements meet and your spells charge a little.', '触发元素反应时，技能获得少量充能。'], points: 6, again: 1.5 },
  artifact: { id: 'opening', name: ['Teamwork', '默契'], text: ['When your friend hits a creature, your next heavy strike lands harder and breaks its guard sooner.', '伙伴命中后，你的下一次重击更强，也更容易让对手破防。'], lasts: 3, force: 26, power: 1.25 },
  cloak: { id: 'tailwind', name: ['Tailwind', '顺风'], text: ['Strike back right after a last-moment dodge and you walk faster for a while.', '极限闪避后立即反击，短暂提升移速。'], within: 1.2, lasts: 1.6, speed: 1.2 },
};
export const TRICK = Object.fromEntries(Object.values(TRICKS).map(q => [q.id, q]));
