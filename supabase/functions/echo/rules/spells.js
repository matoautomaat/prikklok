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
  46: { how: 'hold', price: 44, wind: 0, busy: 240, breaks: .08, reach: 9, turns: [90, 150, 210], stays: [360, 480, 600, 780], again: 1200 },
  // These carry only yourself.
  9: { how: 'move', price: 30, wind: 6, busy: 17, breaks: 0, reach: 7 },
  19: { how: 'move', price: 14, wind: 6, busy: 17, breaks: 0, reach: 0 },
  20: { how: 'move', price: 14, wind: 6, busy: 17, breaks: 0, reach: 0 },
  28: { how: 'move', price: 20, wind: 6, busy: 17, breaks: 0, reach: 0 },
  33: { how: 'move', price: 12, wind: 3, busy: 12, breaks: 0, reach: 6 },
};
export const isSpell = id => Object.hasOwn(SPELLS, id);
export const LAST = 46; // the highest number a set, a save or a recording may hold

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
const OPENS = { 1: 1, 16: 1, 38: 1, 23: 1, 19: 1, 21: 2, 29: 2, 42: 2, 15: 3, 9: 4, 44: 4, 25: 5, 39: 5, 20: 6, 8: 8, 40: 9, 37: 10, 41: 11, 43: 11, 45: 13, 46: 14 };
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

// ---------- what your hands hold. One hand or two, who can carry a shield, which skill asks for which weapon,
// and an own set of skills for every kind of weapon. Data and small sums only: the server and the tests read it too.

export const KINDS = ['sword', 'greatsword', 'dual', 'katana', 'spear', 'staff', 'bow', 'hammer', 'gauntlets', 'book'];
export const HANDS = { sword: 1, greatsword: 2, dual: 2, katana: 2, spear: 2, staff: 2, bow: 2, hammer: 2, gauntlets: 2, book: 2 };
export const TWO = { defence: .05 }; // both hands on the weapon: what you get for the shield you leave at home
// Some kinds are done much sooner than others with the same traveller. This part of the force comes off, so that every kind,
// with everything you can learn for it, still gives a real fight. Measured with tests/sky/tools/tree-force.mjs, never guessed.
export const HEAVY = { staff: .12, hammer: .08, spear: .08, greatsword: .07, gauntlets: .1, book: .07 };
// What a skill asks for. Not in this list: goes with every weapon.
export const NEEDS = { 37: 'magic', 39: 'magic', 44: 'magic', 15: 'blade', 41: 'blade', 21: 'melee', 40: 'melee', 29: 'shield', 42: 'bow' };
export const GROUP = {
  magic: ['staff', 'book'], blade: ['sword', 'katana', 'dual'], bow: ['bow'], shield: ['sword'],
  melee: ['sword', 'greatsword', 'dual', 'katana', 'spear', 'hammer', 'gauntlets'],
};
export const PLACES = 3; // so many skills go into a fight. A save holds four numbers, as it always did: the fourth is the first to fill in
const STANDBY = [1, 16, 38, 23, 19]; // open at level 1 and good with everything: they fill an empty place

export const canShield = kind => HANDS[kind] === 1;
export const holds = (h, items) => { const kind = items[h.gear.weapon]?.family || 'sword'; return { kind, shield: canShield(kind) && !!h.gear.offhand }; };
export const fits = (id, { kind, shield }) => { const n = NEEDS[id]; return !n || GROUP[n].includes(kind) && (n !== 'shield' || shield); };

// Your choice of three as a save keeps it: four numbers, so a page or a service from before this can read it too.
export const keep = (set, old = []) => set.length > PLACES ? set.slice() : [...set, [old[PLACES], ...old, ...STANDBY].find(id => id && !set.includes(id))];

// The three that really go into the fight, in the same places. What does not go with this weapon waits in the set.
export function playKit(set, h, held) {
  const all = playSet(set, h.level, h.sovereign), out = all.slice(0, PLACES), used = new Set(out.filter(id => fits(id, held))), spare = [...all.slice(PLACES), ...STANDBY];
  return out.map(id => {
    if (fits(id, held)) return id;
    const k = spare.find(k => !used.has(k) && fits(k, held) && ownsSpell(h, k)); used.add(k); return k;
  }).filter(Boolean);
}
// h.skills is always the set of the weapon you hold. The others wait here.
export function swapKit(h, was, now) {
  if (was === now) return;
  h.kits = { ...h.kits, [was]: h.skills.slice() };
  if (h.kits[now]) { h.skills = h.kits[now].slice(); delete h.kits[now]; }
}

// ---------- the skill tree. Six branches, every spell in one of them, and small lasting things between them.
// You get one point for every level. Nothing here is for sale or for luck, and everything can be taken back for nothing.

// spec: the number of the lesson in hero.js that is the root of the branch. spells and gifts in the order in which they hang.
export const BRANCHES = [
  { id: 'dance', spec: 0, spells: [21, 15, 40, 41], gifts: ['hand', 'wrist', 'swing'] },
  { id: 'storm', spec: 1, spells: [1, 38, 39, 8, 37], gifts: ['spark', 'staff'] },
  { id: 'guard', spec: 2, spells: [23, 29, 44], gifts: ['tough', 'stand', 'arm', 'thick'] },
  { id: 'shade', spec: 3, spells: [16, 42, 45], gifts: ['eye', 'gap', 'string', 'calm'] },
  { id: 'wind', spec: 4, spells: [19, 9, 20, 28, 33], gifts: ['feet', 'start'] },
  { id: 'life', spec: 5, spells: [25, 43, 46], gifts: ['skin', 'long', 'drink', 'bond'] },
];
// what one rank adds. kinds: only with these weapons. shield: only with a shield on your arm
export const GIFTS = {
  hand: { name: ['Vaste hand', '稳手'], add: { attack: .015 }, kinds: ['sword', 'greatsword', 'dual', 'katana', 'spear', 'hammer', 'gauntlets'] },
  wrist: { after: 'hand', name: ['Losse pols', '灵腕'], add: { attackSpeed: .02 }, kinds: ['sword', 'dual', 'gauntlets'] },
  swing: { after: 'hand', name: ['Volle zwaai', '满势'], add: { critDamage: .05, staggerResist: .04 }, kinds: ['greatsword', 'katana', 'spear', 'hammer'] },
  spark: { name: ['Vonk', '星火'], add: { elemental: .02 } },
  staff: { after: 'spark', name: ['Oude staf', '法杖心得'], add: { elemental: .015, charge: .03 }, kinds: ['staff', 'book'] },
  tough: { name: ['Taai', '坚韧'], add: { hp: 6 } },
  arm: { after: 'tough', name: ['Schildarm', '盾臂'], add: { guard: 3, defence: .01 }, shield: true },
  stand: { after: 'tough', name: ['Stevig staan', '站稳'], add: { staggerResist: .08 } },
  thick: { after: 'stand', name: ['Dikke huid', '厚皮'], add: { resist: .03 } },
  eye: { name: ['Scherp oog', '锐眼'], add: { crit: .01 } },
  gap: { after: 'eye', name: ['Zwakke plek', '破绽'], add: { critDamage: .05 } },
  string: { after: 'eye', name: ['Strakke pees', '紧弦'], add: { attackSpeed: .02, crit: .005 }, kinds: ['bow'] },
  calm: { after: 'gap', name: ['Koel hoofd', '冷静'], add: { calm: 4 } },
  feet: { name: ['Lichte voeten', '轻足'], add: { speed: .02 } },
  start: { after: 'feet', name: ['Volle borst', '满息'], add: { start: 5 } },
  skin: { name: ['Zachte kracht', '柔劲'], add: { defence: .015 } },
  drink: { after: 'skin', name: ['Levensdauw', '甘露'], add: { leech: .005 } },
  long: { after: 'skin', name: ['Lange adem', '长息'], add: { charge: .05 } },
  bond: { after: 'long', name: ['Vriendenband', '伙伴情'], add: { bond: 2 } },
};
// The class of a spell (`class` in SPELLS). '' = not decided: the page shows nothing.
export const CLASSES = { basic: ['Basis', '基础'], medium: ['Middel', '进阶'], ultimate: ['Meesterkracht', '绝技'] };
export const classOf = id => SPELLS[id]?.class || '';
export const TOP = { spell: 4, gift: 3 };
// How far a spell can be learned. One that only carries you has no ranks: no point can be lost on it.
export const topOf = id => SPELLS[id]?.how === 'move' ? 1 : TOP.spell;
export const branchOf = key => BRANCHES.find(b => b.gifts.includes(key) || b.spells.includes(+key));
const before = key => GIFTS[key]?.after || null; // a gift for one kind of weapon never stands in the way of another
export const pointsOf = h => h.level;
export const earned = (h, id) => rankOf(usesOf(h, +id)); // +: the keys of a tree are text
export const rankIn = (h, id) => Math.max(earned(h, id), h.tree?.[id] || 1);
export const costOf = (h, tree = h.tree || {}) => Object.entries(tree).reduce((n, [k, r]) => n + (GIFTS[k] ? r : Math.max(0, r - earned(h, k))), 0);
export const freeOf = h => pointsOf(h) - costOf(h);
export const wants = before;

// Is this whole tree allowed? '' or the refusal. One answer for learning, taking back one and taking back all.
export function judge(h, tree) {
  if (!tree || typeof tree !== 'object' || Array.isArray(tree) || Object.keys(tree).length > 60) return 'bad';
  for (const [k, r] of Object.entries(tree)) {
    const gift = Object.hasOwn(GIFTS, k), spell = !gift && Object.hasOwn(SPELLS, k);
    if (!gift && !spell || !Number.isInteger(r) || r < (gift ? 1 : 2) || r > (gift ? TOP.gift : topOf(k))) return 'bad';
    if (spell && !ownsSpell(h, +k)) return 'locked';
    if (gift && before(k) && !tree[before(k)]) return 'locked';
  }
  return costOf(h, tree) > pointsOf(h) ? 'not_ready' : '';
}
// one rank more, or one less with everything that hung on it. Gives a new tree, for judge() or for the page
export function more(h, key) { const t = { ...h.tree }; t[key] = GIFTS[key] ? (t[key] || 0) + 1 : rankIn(h, key) + 1; return t; }
export function less(h, key) {
  const t = { ...h.tree };
  if (!GIFTS[key]) { if (t[key] > Math.max(2, earned(h, key) + 1)) t[key]--; else delete t[key]; return t; }
  if (t[key] > 1) { t[key]--; return t; }
  const off = k => { delete t[k]; for (const q in GIFTS) if (GIFTS[q].after === k && t[q]) off(q); }; off(key); return t;
}
export function gifts(h, { kind, shield }) {
  const sum = {};
  for (const [k, r] of Object.entries(h.tree || {})) {
    const g = GIFTS[k]; if (!g || g.kinds && !g.kinds.includes(kind) || g.shield && !shield) continue;
    for (const [s, n] of Object.entries(g.add)) sum[s] = (sum[s] || 0) + n * r;
  }
  return sum;
}
