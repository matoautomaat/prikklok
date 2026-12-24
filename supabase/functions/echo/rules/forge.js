// Wolkentuin: what dust is for. Three uses, all chosen by the player and none of them chance: bring back a thing you took apart
// (hero.js), make a thing you never had, or make a thing you own better. Nothing here runs out, waits or gets lost.
export const STEPS = 3;
// The first step also wakes the effect below, so it is cheap: with your first boots after two won fights.
export const improvePrice = (rarity, step) => (rarity + 2) * [0, 1, 3, 6][step];
const MAKE = [3, 6, 10, 16, 24, 34, 46];
export const makePrice = (rarity, perk) => MAKE[rarity] + (perk ? 16 : 0);
// What every won fight gives besides the thing itself: stronger animals a little more, and one for each other that fell with it.
export const winDust = (level, boss, more = 0) => boss ? 6 : 1 + Math.min(3, Math.floor(level / 10)) + Math.min(3, more);

// Five small effects, one for each of these places on the body. They wake with the first step and are decided in the fight itself
// (combat/rt_tricks.js reads its numbers here). They hang on something you do well, never on luck.
export const TRICKS = {
  boots: { id: 'spring', name: ['Veerkracht', '借力'], text: ['Ontwijk op het laatste moment en je volgende slag is een derde sterker.', '极限闪避后，下一次攻击威力提升三分之一。'], lasts: 2, power: 1.33 },
  gloves: { id: 'burst', name: ['Naschok', '余震'], text: ['Je zware slag op een duizelig dier geeft een schok van het element dat er al op zit.', '重击失衡的对手，会引爆它身上已有的元素。'], range: 2.4, power: 16 },
  necklace: { id: 'inhale', name: ['Diepe adem', '吐纳'], text: ['Laat twee elementen samenkomen en je krijgt wat adem terug.', '触发元素反应时，恢复少量灵息。'], breath: 6, again: 1.5 },
  artifact: { id: 'opening', name: ['Samenspel', '默契'], text: ['Raakt je vriend een dier, dan brengt je volgende zware slag het sneller uit balans.', '伙伴命中后，你的下一次重击更容易让对手失衡。'], lasts: 3, force: 16 },
  cloak: { id: 'tailwind', name: ['Wind mee', '顺风'], text: ['Sla terug vlak na een ontwijking op het laatste moment en je loopt even sneller.', '极限闪避后立即反击，短暂提升移速。'], within: 1.2, lasts: 1.6, speed: 1.2 },
};
export const TRICK = Object.fromEntries(Object.values(TRICKS).map(q => [q.id, q]));
