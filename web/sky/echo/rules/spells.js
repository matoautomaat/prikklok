// The spells of the traveller: what each one costs, does and how it grows, and what became of the older ones.
// Pure tables and small tests for the browser and the Echo function. What happens in a fight: combat/rt_spells.js.
// 60 ticks = 1 s. A row of four: rank I, II, III, IV. power is the unit of rt_hits.js (first cut of a sword: 15).

// how: press · hold (as long as the button is down) · toggle (on, and off again) · next (changes your next cuts or shots)
//    · move (carries only yourself). price in Adem: the whole price, or what a held one asks when it begins.
// pulse: what every beat of a held one costs. need: with how much a held one may begin.
// wind: ticks before it works. busy: ticks before you can do something else. breaks: a blow of this part of your life or more
// ends it (0: never). free: broken off in that time it costs nothing.
export const SPELLS = {
  1: { how: 'hold', price: 4, pulse: 4, need: 20, wind: 6, busy: 150, every: 12, beats: [9, 10, 11, 12], breaks: .08, reach: 11, jump: 5,
    power: [8.4, 8.6, 8.8, 9], targets: [1, 2, 3, 4], others: .6 },
  15: { how: 'press', price: 16, wind: 3, busy: 12, breaks: 0, reach: [7, 8, 9, 10], far: [4, 5, 6, 7] },
  21: { how: 'press', price: 22, wind: 2, busy: 18, breaks: 0, reach: [6, 7, 8, 9.5], width: 1.5,
    power: [44, 46, 48, 50], targets: [2, 2, 3, 3], others: .5, down: .9 },
  38: { how: 'hold', price: 32, wind: 0, busy: 192, least: 18, full: 66, breaks: .08, reach: 16, speed: 22,
    power: [62, 65, 68, 71], targets: [1, 2, 3, 4], others: .5, blast: [1.4, 1.9, 2.8, 3.5], down: .9 },
  39: { how: 'press', price: 28, wind: 0, busy: 20, breaks: 0, reach: [3, 3.6, 4.3, 5], power: [38, 40, 42, 44], targets: [3, 4, 5, 6], others: 1 },
  37: { how: 'press', price: 54, wind: 72, busy: 90, breaks: .08, reach: [7, 8, 9, 10], power: [80, 83, 86, 90], targets: [3, 4, 6, 8], others: 1, down: 1.1 },
  8: { how: 'press', price: 50, wind: 48, busy: 60, breaks: .08, reach: 10, at: 96, blast: [2.6, 3.1, 3.6, 4.2],
    power: [74, 77, 80, 84], targets: [3, 4, 5, 6], others: 1, down: 1 },
  16: { how: 'next', price: 20, wind: 8, busy: 8, breaks: 0, lasts: 360, copies: [1, 2, 3, 4], power: [26, 17, 13, 11] },
  40: { how: 'press', price: 40, wind: 12, busy: 20, breaks: 0, lasts: [480, 510, 540, 600], harder: [1.2, 1.24, 1.28, 1.32], more: 1.25 },
  41: { how: 'press', price: 42, wind: 14, busy: 14, breaks: 0, blades: [1, 2, 3, 4], blows: 9, every: 60, lives: 2, reach: 9, power: [8, 4.4, 3.2, 2.6] },
  25: { how: 'press', price: 36, wind: 12, busy: 18, breaks: 0, reach: [3.5, 4.5, 5.5, 7], heals: [.14, .17, .2, .24] },
  42: { how: 'next', price: 24, wind: 10, busy: 10, breaks: 0, lasts: 480, shots: [1, 2, 3, 4], arrows: [2, 3, 4, 5], reach: 14, power: [36, 21, 16, 13.5] },
  23: { how: 'toggle', price: 8, wind: 6, busy: 6, breaks: 0, carries: [.007, .0085, .01, .012] },
  43: { how: 'hold', price: 3, pulse: 4, need: 19, wind: 6, busy: 156, every: 15, beats: 10, breaks: .04, reach: [7, 8, 9, 10], slack: 2,
    power: [7.5, 7.8, 8.2, 8.6], targets: [1, 1, 2, 3], others: .6, back: .6, most: .012 },
  29: { how: 'press', price: 18, wind: 5, busy: 14, breaks: 0, reach: 4, power: [10, 10, 10, 10], targets: [6, 6, 6, 6], others: 1, throws: [3.5, 4.2, 5, 6], down: .9 },
  44: { how: 'press', price: 46, wind: 8, busy: 14, breaks: 0, lasts: [180, 220, 260, 300], slow: [.6, .55, .5, .45], boss: .7, again: 360 },
  45: { how: 'press', price: 42, wind: 24, busy: 26, breaks: 0, lasts: [720, 840, 1080, 1320], every: 78, lives: 4, reach: 10, power: [7, 6.6, 6.2, 6] },
  46: { how: 'hold', price: 44, wind: 0, busy: 240, breaks: .08, reach: 9, turns: [75, 125, 175], stays: [360, 480, 600, 780], again: 1200 },
  // These carry only yourself.
  9: { how: 'move', price: 30, wind: 6, busy: 17, breaks: 0, reach: 7 },
  19: { how: 'move', price: 14, wind: 6, busy: 17, breaks: 0, reach: 0 },
  20: { how: 'move', price: 14, wind: 6, busy: 17, breaks: 0, reach: 0 },
  28: { how: 'move', price: 20, wind: 6, busy: 17, breaks: 0, reach: 0 },
  33: { how: 'move', price: 12, wind: 3, busy: 12, breaks: 0, reach: 6 },
  // SPELLS-TWO. The eight newer ones; what they do: combat/rt_spells_two.js, their words: combat/rt_skills_two.js.
  // class: basic, medium or ultimate. gear: 'shield' (only with a shield) or 'close' (only with a weapon you hit with yourself). around: a circle
  // with you in the middle. stays: says `end` itself, later than your body is free. whole: once paid nothing breaks it off and nothing hurts you,
  // up to tick `free`: that is a scene (combat/spell_scene.js).
  // ultimate: short pictures from the front, then the blow
  47: { class: 'ultimate', how: 'press', price: 88, wind: 8, busy: 168, free: 146, breaks: 0, whole: true, around: true, reach: [9, 10, 11, 12],
    grab: 60, slam: 112, land: 120, power: [84, 88, 92, 98], targets: [5, 6, 8, 10], down: 1 },
  48: { class: 'ultimate', how: 'press', price: 90, wind: 8, busy: 104, free: 90, breaks: 0, whole: true, stays: true, around: true, reach: [10, 11, 12, 13],
    slash: 58, coil: 36, speed: 15, power: [88, 92, 96, 102], targets: [4, 5, 7, 9], down: 1 },
  49: { class: 'ultimate', how: 'press', price: 90, wind: 8, busy: 234, free: 172, breaks: 0, whole: true, around: true, reach: [8, 9, 10, 11],
    rush: 50, strokes: 8, each: 8, still: 14, power: [15, 15.6, 16.2, 17], last: [34, 36, 38, 42], targets: [4, 5, 6, 8] },
  // basic
  50: { class: 'basic', how: 'press', gear: 'shield', price: 16, wind: 14, busy: 26, breaks: 0, stays: true, reach: 10, speed: 17, jump: 5,
    power: [28, 26, 25, 25], targets: [1, 2, 3, 4], others: .8 },
  51: { class: 'basic', how: 'press', gear: 'close', price: 24, wind: 8, busy: 104, breaks: 0, around: true, reach: [2.6, 2.8, 3, 3.3],
    every: 18, turns: 4, power: [11, 11.6, 12.2, 13], last: [22, 23, 24, 26], targets: [4, 5, 6, 8] },
  // medium
  52: { class: 'medium', how: 'press', gear: 'close', price: 40, wind: 18, busy: 30, breaks: 0, stays: true, lasts: [420, 460, 500, 560],
    longer: 1.5, wider: 3.6, harder: [1.3, 1.34, 1.38, 1.44] },
  53: { class: 'medium', how: 'press', price: 44, wind: 46, busy: 100, breaks: .1, reach: [11, 12, 13, 14], width: [1.5, 1.6, 1.8, 2],
    every: 8, beats: 5, power: [17, 17.6, 18.4, 19.4], targets: [3, 4, 5, 6], others: .8 },
  54: { class: 'medium', how: 'press', price: 46, wind: 30, busy: 70, breaks: .1, reach: [8, 9, 10, 11], run: 26, blast: [2.6, 2.9, 3.2, 3.6],
    power: [70, 73, 76, 80], targets: [3, 4, 5, 6], others: .75, down: .9 },
};
export const isSpell = id => Object.hasOwn(SPELLS, id);
export const LAST = 54; // the highest number a set, a save or a recording may hold

// Adem: one source for all of them.
export const BREATH = { most: 100, start: 60, second: 4, only: 6.5, wait: 3, still: 2, cut: 2, third: 5, perfect: 12 };
export const priceOf = (id, cdr = 0) => Math.round((SPELLS[id]?.need ?? SPELLS[id]?.price ?? 0) * (1 - Math.min(.4, cdr) / 2) * 10) / 10;

// An older spell plays as its first follower, or as the second when that one is in the set already. Saves keep the old number.
export const BECOMES = {
  2: [21, 29], 3: [1, 39], 4: [40, 16], 5: [37, 8], 6: [38, 39], 7: [16, 40], 10: [8, 39], 11: [29, 44], 12: [42, 38], 13: [44, 46], 14: [44, 8],
  17: [29, 8], 18: [43, 15], 22: [37, 29], 24: [23, 40], 26: [23, 29], 27: [1, 43], 30: [8, 37], 31: [42, 1], 32: [41, 45], 34: [41, 16], 35: [43, 23], 36: [37, 8],
};
const ELSE = [1, 16, 38, 23, 19];
// The level at which each one opens. Nowhere later than an older spell that it follows did, so nobody can lose one.
const OPENS = { 1: 1, 16: 1, 38: 1, 23: 1, 19: 1, 21: 2, 29: 2, 42: 2, 15: 3, 9: 4, 44: 4, 25: 5, 39: 5, 20: 6, 8: 8, 40: 9, 37: 10, 41: 11, 43: 11, 45: 13, 46: 14, 50: 2, 51: 3, 53: 5, 52: 6, 54: 7, 47: 8, 48: 10, 49: 12 };
export const opensAt = id => OPENS[BECOMES[id]?.[0] ?? id] ?? 61; // 61: only after the Iron Sovereign
export const ownsSpell = (h, id) => Number.isInteger(id) && id > 0 && id <= LAST && (!!h.sovereign || h.level >= opensAt(id));

// Four numbers as they are saved -> four different spells you own, in the same places.
export function playSet(set, level = 60, sovereign = false) {
  const h = { level, sovereign }, out = set.map(id => isSpell(id) ? id : 0), used = new Set(out);
  set.forEach((id, i) => {
    if (out[i]) return;
    out[i] = [...BECOMES[id] || [], ...ELSE].find(k => !used.has(k) && ownsSpell(h, k)) || 0;
    used.add(out[i]);
  });
  return out.filter(Boolean);
}
// How often you used it, with what you did with the spells it follows.
export function usesOf(h, id) {
  let before = 0;
  for (const [old, [first]] of Object.entries(BECOMES)) if (first === id) before = Math.max(before, h.uses?.[old] || 0);
  return Math.min(20, (h.uses?.[id] || 0) + before);
}
export const RANKS = [0, 4, 10, 20];
export const rankOf = uses => uses >= 20 ? 4 : uses >= 10 ? 3 : uses >= 4 ? 2 : 1;
// What a new traveller begins with. Everything in it opens at level 1.
export const STARTER_SETS = [[1, 16, 38, 23], [38, 23, 1, 16], [16, 1, 19, 23]];
