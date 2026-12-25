// The spells of the traveller: what each one costs, does and how it grows, and what became of the older ones.
// Pure tables and small tests for the browser and the Echo function. What happens in a fight: combat/rt_spells.js.
// A new spell has its own file and one line in spells_more.js: docs/spells/NEW-SPELL.md.
// 60 ticks = 1 s. A row of four: rank I, II, III, IV. power is the unit of rt_hits.js (first cut of a sword: 15).

// how: press · next (changes your next cuts or shots) · move (carries only yourself). Nothing is held down any more.
// class: how it charges. wind: ticks before it works. busy: ticks before you can do something else. breaks: a blow of this part
// of your life or more ends it (0: never). Broken off before it works it costs nothing.
import { MORE } from './spells_more.js';

// basic: fast, up to three uses wait for you · medium: slower, one use · ultimate: long, one use, with a scene of its own
export const CLASSES = ['basic', 'medium', 'ultimate'];
const CLASS = {
  basic: [1, 15, 21, 38, 16, 42, 25, 33], medium: [39, 23, 41, 45, 43, 46, 29, 9, 19, 20, 28], ultimate: [37, 8, 40, 44],
};
export const SPELLS = {
  1: { how: 'press', wind: 6, busy: 12, every: 16, beats: [8, 9, 10, 11], breaks: 0, reach: 11, jump: 5,
    power: [6.4, 6, 5.7, 5.5], targets: [1, 2, 3, 4], others: .6 },
  15: { how: 'press', wind: 3, busy: 12, breaks: 0, reach: [7, 8, 9, 10], far: [4, 5, 6, 7], power: [40, 43, 46, 50] },
  21: { how: 'press', wind: 2, busy: 24, breaks: 0, reach: [6, 7, 8, 9.5], width: 1.5,
    power: [46, 49, 52, 55], targets: [2, 2, 3, 3], others: .5, down: .9 },
  38: { how: 'press', wind: 16, busy: 24, breaks: 0, reach: 16, speed: 22,
    power: [50, 53, 56, 60], targets: [1, 2, 3, 4], others: .5, blast: [1.4, 1.9, 2.8, 3.5], down: .9 },
  39: { how: 'press', wind: 0, busy: 20, breaks: 0, reach: [3, 3.6, 4.3, 5], power: [74, 78, 82, 86], targets: [3, 4, 5, 6], others: 1 },
  37: { how: 'press', wind: 48, busy: 66, breaks: 0, reach: [7, 8, 9, 10], power: [170, 178, 186, 196], targets: [3, 4, 6, 8], others: 1, down: 1.1 },
  8: { how: 'press', wind: 36, busy: 48, breaks: 0, reach: 10, at: 84, blast: [2.6, 3.1, 3.6, 4.2],
    power: [165, 173, 181, 190], targets: [3, 4, 5, 6], others: 1, down: 1 },
  16: { how: 'next', wind: 8, busy: 8, breaks: 0, lasts: 360, copies: [1, 2, 3, 4], power: [46, 25, 18, 14.5] },
  // The bear: your blows become claws, wide and heavy, and you feel more. Other spells wait until you are yourself again.
  40: { how: 'press', wind: 12, busy: 20, breaks: 0, lasts: [600, 660, 720, 840], harder: [1.7, 1.78, 1.86, 1.95], more: 1.25, claws: 3.3 },
  41: { how: 'press', wind: 14, busy: 14, breaks: 0, blades: [1, 2, 3, 4], blows: 9, every: 60, lives: 2, reach: 9, power: [9.4, 5.2, 3.8, 3.1] },
  // A red globe of life on the ground: whoever walks over it and needs it, takes it.
  25: { how: 'press', wind: 8, busy: 16, breaks: 0, reach: 1.7, heals: [.1, .11, .12, .13], lasts: [720, 840, 960, 1200], near: 1.15, most: 3 },
  42: { how: 'next', wind: 10, busy: 10, breaks: 0, lasts: 480, shots: [1, 2, 3, 4], arrows: [2, 3, 4, 5], reach: 14, power: [46, 25, 18, 14.5] },
  23: { how: 'press', wind: 6, busy: 6, breaks: 0, lasts: [480, 540, 600, 720], holds: [.16, .19, .22, .26] },
  43: { how: 'press', wind: 6, busy: 160, every: 15, beats: 10, breaks: 0, reach: [7, 8, 9, 10], slack: 2,
    power: [8.4, 8.8, 9.2, 9.6], targets: [1, 1, 2, 3], others: .6, back: .6, most: .012 },
  29: { how: 'press', wind: 24, busy: 34, breaks: 0, reach: [4.5, 5, 5.5, 6], power: [44, 47, 50, 54], targets: 8, others: 1, throws: [3.5, 4.2, 5, 6], wall: 14, down: .9 },
  // The pond remembers every blow you give while it lies there, and gives them all once more when it closes.
  44: { how: 'press', wind: 8, busy: 14, breaks: 0, lasts: [300, 330, 360, 420], again: [.8, .9, 1, 1.1], power: [70, 74, 78, 84], reach: 14 },
  45: { how: 'press', wind: 24, busy: 26, breaks: 0, lasts: [720, 840, 1080, 1320], every: 78, lives: 4, reach: 10, power: [10, 9, 7.8, 7] },
  46: { how: 'press', wind: 0, busy: 240, breaks: .08, reach: 9, turns: [60, 80, 110], stays: [360, 480, 600, 780], again: 1200 },
  // For so long every dodge is ready at once, and the place you leave becomes a small cloud that bursts.
  19: { how: 'press', wind: 6, busy: 10, breaks: 0, lasts: [360, 390, 420, 480], clouds: [3, 4, 5, 6], power: [30, 25, 22, 20], blast: 2.4, fuse: 24, ready: .3 },
  // These carry only yourself.
  9: { how: 'move', wind: 6, busy: 17, breaks: 0, reach: 7 },
  20: { how: 'move', wind: 6, busy: 17, breaks: 0, reach: 0 },
  28: { how: 'move', wind: 6, busy: 17, breaks: 0, reach: 0 },
  33: { how: 'move', wind: 3, busy: 12, breaks: 0, reach: 6 },
};
for (const [name, ids] of Object.entries(CLASS)) for (const id of ids) SPELLS[id].class = name;
export const FIRST = 47, LAST = 61; // numbers for spells from their own file; LAST is the highest a set, a save or a recording may hold (62 and 63 are orders)
for (const m of MORE) {
  if (!Number.isInteger(m.id) || m.id < FIRST || m.id > LAST || Object.hasOwn(SPELLS, m.id)) throw new Error('spell number: ' + m.id);
  if (!CLASSES.includes(m.class) || !(m.opens >= 1 && m.opens <= 60)) throw new Error('class or level of spell ' + m.id);
  SPELLS[m.id] = { how: 'press', wind: 6, busy: 18, breaks: 0, reach: 0, ...m.numbers, class: m.class };
}
export const isSpell = id => Object.hasOwn(SPELLS, id);
export const classOf = id => SPELLS[id]?.class || 'medium';

// Charging. A spell fills by hitting with your weapon and by nothing else: no waiting, no spell that fills another.
// cut, third: points for a blow that lands; more: for every further body in it, at most `extra` of them; perfect: a dodge at the last moment.
export const POINTS = { cut: 1, third: 1.5, more: .5, extra: 2, perfect: 3 };
// need: points for one use · store: uses that wait for you · start: uses you begin a fight with
export const CHARGE = { basic: { need: 7, store: 3, start: 1 }, medium: { need: 16, store: 1, start: 0 }, ultimate: { need: 40, store: 1, start: 0 } };
// up: what you improved about this one spell, { need: times (.8 fills faster), store: uses that can wait }. It stands in stats.up[id]; without it: as above
export const needOf = (id, cdr = 0, up = null) => Math.round((SPELLS[id]?.need ?? CHARGE[classOf(id)].need) * (up?.need ?? 1) * (1 - Math.min(.4, cdr) / 2) * 10) / 10;
export const storeOf = (id, up = null) => up?.store ?? CHARGE[classOf(id)].store;

// An older spell plays as its first follower, or as the second when that one is in the set already. Saves keep the old number.
export const BECOMES = {
  2: [21, 29], 3: [1, 39], 4: [40, 16], 5: [37, 8], 6: [38, 39], 7: [16, 40], 10: [8, 39], 11: [29, 44], 12: [42, 38], 13: [44, 46], 14: [44, 8],
  17: [29, 8], 18: [43, 15], 22: [37, 29], 24: [23, 40], 26: [23, 29], 27: [1, 43], 30: [8, 37], 31: [42, 1], 32: [41, 45], 34: [41, 16], 35: [43, 23], 36: [37, 8],
};
const ELSE = [1, 16, 38, 23, 19];
// The level at which each one opens. Nowhere later than an older spell that it follows did, so nobody can lose one.
const OPENS = { 1: 1, 16: 1, 38: 1, 23: 1, 19: 1, 21: 2, 29: 2, 42: 2, 15: 3, 9: 4, 44: 4, 25: 5, 39: 5, 20: 6, 8: 8, 40: 9, 37: 10, 41: 11, 43: 11, 45: 13, 46: 14 };
for (const m of MORE) OPENS[m.id] = m.opens;
export const opensAt = id => OPENS[BECOMES[id]?.[0] ?? id] ?? 61; // 61: only after the Iron Sovereign
export const ownsSpell = (h, id) => Number.isInteger(id) && id > 0 && (isSpell(id) || Object.hasOwn(BECOMES, id)) && (!!h.sovereign || h.level >= opensAt(id));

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
export const STARTER_SETS = [[1, 38, 23, 16], [38, 16, 19, 1], [16, 1, 19, 23]];
