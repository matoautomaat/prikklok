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
  basic: [1, 15, 21, 38, 16, 42, 25, 33], medium: [39, 23, 41, 45, 43, 46, 29, 9, 19, 20, 28], ultimate: [37, 8, 40],
};
export const SPELLS = {
  1: { how: 'press', wind: 6, busy: 12, every: 16, beats: [8, 9, 10, 11], breaks: 0, reach: 11, jump: 5,
    power: [6.4, 6, 5.7, 5.5], targets: [1, 2, 3, 4], others: .6 },
  15: { how: 'press', wind: 3, busy: 12, breaks: 0, reach: [7, 8, 9, 10], far: [4, 5, 6, 7], power: [40, 43, 46, 50] },
  21: { how: 'press', wind: 2, out: 16, back: 22, busy: 38, breaks: 0, reach: [6, 7, 8, 9.5], width: 1.5,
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
  45: { how: 'press', wind: 24, busy: 26, breaks: 0, lasts: [720, 840, 1080, 1320], every: 78, lives: 4, reach: 10, power: [10, 9, 7.8, 7] },
  46: { how: 'press', wind: 0, busy: 240, breaks: .08, reach: 9, turns: [60, 80, 110], stays: [360, 480, 600, 780], again: 1200 },
  // You ride a small cloud: faster, and the next dodge is ready at once as long as you have storm clouds to leave behind. A storm cloud
  // waits (fuse, ticks) and strikes when a body comes near; the cloud under you bursts at the end (last, wide). All together as much as before.
  19: { how: 'press', wind: 6, busy: 10, breaks: 0, lasts: [360, 390, 420, 480], clouds: [3, 4, 5, 6], power: [22, 19, 17, 15.5], last: [24, 24, 25, 27], blast: 2.6, arm: 12, fuse: 150, ready: .3, pace: 1.35, wide: 3.4 },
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
  2: [21, 29], 3: [1, 39], 4: [40, 16], 5: [37, 8], 6: [38, 39], 7: [16, 40], 10: [8, 39], 11: [29, 16], 12: [42, 38], 13: [8, 46], 14: [8, 37],
  17: [29, 8], 18: [43, 15], 22: [37, 29], 24: [23, 40], 26: [23, 29], 27: [1, 43], 30: [8, 37], 31: [42, 1], 32: [41, 45], 34: [41, 16], 35: [43, 23], 36: [37, 8], 44: [8, 37],
};
const ELSE = [1, 16, 38, 23, 19];
// The level at which each one opens. Nowhere later than an older spell that it follows did, so nobody can lose one.
const OPENS = { 1: 1, 16: 1, 38: 1, 23: 1, 19: 1, 21: 2, 29: 2, 42: 2, 15: 3, 9: 4, 8: 4, 25: 5, 39: 5, 20: 6, 40: 9, 37: 10, 41: 11, 43: 11, 45: 13, 46: 14 };
for (const m of MORE) OPENS[m.id] = m.opens;
export const opensAt = id => OPENS[BECOMES[id]?.[0] ?? id] ?? 61; // 61: only after the Iron Sovereign
export const ownsSpell = (h, id) => Number.isInteger(id) && id > 0 && (isSpell(id) || Object.hasOwn(BECOMES, id)) && (!!h.sovereign || h.level >= opensAt(id));

// ---- at most one ultimate in a set, the unseen fourth place counts too. Here and nowhere else; hero.js asks it before it saves a set.
export const isUltimate = id => SPELLS[id]?.class === 'ultimate';
export const ultimatesIn = set => set.filter(isUltimate);
export const mayCarry = set => ultimatesIn(set).length <= 1;
// What takes the place of a second one: the strongest you own that is no ultimate, asks for no special weapon and does something to the other.
const BEST = Object.keys(SPELLS).map(Number).filter(id => !isUltimate(id) && SPELLS[id].how === 'press' && !SPELLS[id].gear)
  .sort((a, b) => (SPELLS[b].class === 'medium') - (SPELLS[a].class === 'medium') || opensAt(b) - opensAt(a) || a - b);

// Four numbers as they are saved -> four different spells you own, in the same places. The first ultimate stays, one that you chose yourself
// before one that an older spell became. The save itself stays as it is until you choose again.
export function playSet(set, level = 60, sovereign = false) {
  const h = { level, sovereign }, great = set.find(isUltimate) || 0, out = set.map(id => isSpell(id) && (!isUltimate(id) || id === great) ? id : 0), used = new Set(out);
  let full = !!great;
  set.forEach((id, i) => {
    if (out[i]) return;
    const after = isSpell(id) ? [] : BECOMES[id] || [], second = isUltimate(id) || full && after.some(isUltimate);
    out[i] = [...after, ...second ? BEST : [], ...ELSE].find(k => !used.has(k) && !(full && isUltimate(k)) && ownsSpell(h, k)) || 0;
    used.add(out[i]); full ||= isUltimate(out[i]);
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

// ---- OWN SPELLS. Each of the drawn travellers has an element and three spells nobody else can choose or cast: basic, medium, ultimate.
// What is not in here is for everybody. A traveller you made yourself ('own') has no element and no spells of its own.
// Who you play stands in the save (h.who). A save from before has none: until the phone has said who it is, everything stays as it was.
export const PERSONS = {
  lan: { of: ['wind'], spells: [42, 20, 47], force: { 47: 1.3, 42: 1.1 }, name: ['Wind', '风'] },
  asami: { of: ['water', 'ice'], spells: [25, 52, 48], force: { 48: .7 }, name: ['Water', '水'] },
  xin: { of: ['fire'], spells: [38, 39, 8], name: ['Fire', '火'] },
  bo: { of: ['physical', 'gravity'], spells: [50, 41, 40], force: { 50: 1.4, 41: 1.8 }, name: ['Earth', '土'] },
  masker: { of: ['shadow'], spells: [15, 43, 37], force: { 15: 1.1, 43: 1.4, 37: 1.2 }, name: ['Shadow', '影'] },
};
// force: what a spell of his does more or less, so that nobody is much stronger than somebody else (tests/sky/tools/own-force.mjs measures it).
export const AFFINITY = .15; // so much more a spell of your own element does; your own three always count as yours
const OWNER = Object.fromEntries(Object.entries(PERSONS).flatMap(([who, q]) => q.spells.map(id => [id, who])));
export const ownerOf = id => OWNER[id] ?? null; // null: for everybody
export const mayUse = (who, id) => !who || !OWNER[id] || OWNER[id] === who;
// For everybody, the best first. The last list is open at level 1, so there are always four.
const FREE = { basic: [21, 1, 16], medium: [54, 53, 29, 23, 19], ultimate: [49, 53] }, REST = [1, 16, 23, 19];
// A saved set -> the four this person plays: another person's spell becomes your own of that class, else the best free one of that class.
export function setFor(h, set = h.skills) {
  const all = playSet(set, h.level, h.sovereign); if (!h.who) return all;
  const used = new Set(all.filter(id => mayUse(h.who, id)));
  return all.map(id => {
    if (mayUse(h.who, id)) return id;
    const c = classOf(id), same = FREE[c].filter(k => classOf(k) === c), mine = PERSONS[h.who]?.spells[CLASSES.indexOf(c)];
    const k = [mine, ...same, ...REST].find(k => k && !used.has(k) && ownsSpell(h, k)); used.add(k); return k;
  });
}
// What somebody learned, without what only another person can use.
export const forWho = (who, tree) => Object.fromEntries(Object.entries(tree).filter(([k]) => mayUse(who, parseInt(k, 10) || 0)));

// ---------- what your hands hold. One hand or two, who can carry a shield, which skill asks for which weapon,
// and an own set of skills for every kind of weapon. Data and small sums only: the server and the tests read it too.

export const KINDS = ['sword', 'greatsword', 'dual', 'katana', 'spear', 'staff', 'bow', 'hammer', 'gauntlets', 'book', 'wand'];
export const HANDS = { sword: 1, greatsword: 2, dual: 2, katana: 2, spear: 2, staff: 2, bow: 2, hammer: 2, gauntlets: 2, book: 2, wand: 1 };
export const TWO = { defence: .05 }; // both hands on the weapon: what you get for the shield you leave at home
// Some kinds are done much sooner than others with the same traveller. This part of the force comes off, so that every kind,
// with everything you can learn for it, still gives a real fight. Measured with tests/sky/tools/tree-force.mjs, never guessed.
export const HEAVY = { staff: .09, hammer: .02, greatsword: .03, gauntlets: .08, book: .04, bow: .03 };
// What a skill asks for. Not in this list: goes with every weapon.
export const NEEDS = { 37: 'magic', 39: 'magic', 15: 'blade', 41: 'blade', 21: 'melee', 40: 'melee', 29: 'shield', 42: 'bow', 50: 'shield', 51: 'melee', 52: 'melee' };
export const GROUP = {
  magic: ['staff', 'book', 'wand'], blade: ['sword', 'katana', 'dual'], bow: ['bow'], shield: ['sword', 'wand'],
  melee: ['sword', 'greatsword', 'dual', 'katana', 'spear', 'hammer', 'gauntlets'],
};
export const PLACES = 3; // so many skills go into a fight. A save holds four numbers, as it always did: the fourth is the first to fill in
const STANDBY = [1, 16, 38, 23, 19]; // open at level 1 and good with everything: they fill an empty place

export const canShield = kind => HANDS[kind] === 1;
export const mineOf = h => PERSONS[h.who]?.spells || []; // your own three go with every weapon; only the blue blade wants something to strike with
export const holds = (h, items) => { const kind = items[h.gear.weapon]?.family || 'sword'; return { kind, shield: canShield(kind) && !!h.gear.offhand, mine: mineOf(h) }; };
export const fits = (id, { kind, shield, mine }) => { const n = NEEDS[id]; return !n || mine?.includes(id) && SPELLS[id].gear !== 'close' || GROUP[n].includes(kind) && (n !== 'shield' || shield); };

// Your choice of three as a save keeps it: four numbers, so a page or a service from before this can read it too.
export const keep = (set, old = [], who) => set.length > PLACES ? set.slice() : [...set, [old[PLACES], ...old, ...STANDBY].find(id => id && mayUse(who, id) && !set.includes(id) && !(isUltimate(id) && set.some(isUltimate)))];

// The three that really go into the fight, in the same places. What does not go with this weapon waits in the set.
// What does not go with your weapon: your saved fourth, else a free one. A person first gets one of the same class, or one that strikes.
export function playKit(set, h, held) {
  const all = setFor(h, set), out = all.slice(0, PLACES), used = new Set(out.filter(id => fits(id, held))), spare = [...all.slice(PLACES), ...STANDBY];
  return out.map(id => {
    if (fits(id, held)) return id;
    const c = classOf(id), k = (h.who ? [...all.slice(PLACES).filter(k => classOf(k) === c), 54, 21, ...spare] : spare).find(k => !used.has(k) && (!isUltimate(k) || c === 'ultimate') && fits(k, held) && ownsSpell(h, k) && mayUse(h.who, k)); used.add(k); return k;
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
  { id: 'dance', spec: 0, spells: [21, 15, 40, 41, 51, 52, 49], gifts: ['hand', 'wrist', 'swing'] },
  { id: 'storm', spec: 1, spells: [1, 38, 39, 8, 37, 48], gifts: ['spark', 'staff'] },
  { id: 'guard', spec: 2, spells: [23, 29, 50, 59], gifts: ['tough', 'stand', 'arm', 'thick'] },
  { id: 'shade', spec: 3, spells: [16, 42, 45, 54], gifts: ['eye', 'gap', 'string', 'calm'] },
  { id: 'wind', spec: 4, spells: [19, 9, 20, 28, 33, 47, 56], gifts: ['feet', 'start'] },
  { id: 'life', spec: 5, spells: [25, 43, 46, 53, 55], gifts: ['skin', 'long', 'drink'] },
];
// what one rank adds. kinds: only with these weapons. shield: only with a shield on your arm
export const GIFTS = {
  hand: { name: ['Steady hand', '稳手'], add: { attack: .015 }, kinds: ['sword', 'greatsword', 'dual', 'katana', 'spear', 'hammer', 'gauntlets'] },
  wrist: { after: 'hand', name: ['Loose wrist', '灵腕'], add: { attackSpeed: .02 }, kinds: ['sword', 'dual', 'katana', 'gauntlets'] },
  swing: { after: 'hand', name: ['Full swing', '满势'], add: { critDamage: .05, staggerResist: .04 }, kinds: ['greatsword', 'spear', 'hammer'] },
  spark: { name: ['Spark', '星火'], add: { elemental: .03 } },
  staff: { after: 'spark', name: ['Old staff', '法杖心得'], add: { elemental: .025, charge: .06 }, kinds: ['staff', 'book', 'wand'] },
  tough: { name: ['Tough', '坚韧'], add: { hp: 6 } },
  arm: { after: 'tough', name: ['Shield arm', '盾臂'], add: { guard: 3, defence: .01 }, shield: true },
  stand: { after: 'tough', name: ['Stand firm', '站稳'], add: { defence: .01, staggerResist: .08 } },
  thick: { after: 'stand', name: ['Thick skin', '厚皮'], add: { resist: .03 } },
  eye: { name: ['Sharp eye', '锐眼'], add: { crit: .01 } },
  gap: { after: 'eye', name: ['Weak spot', '破绽'], add: { critDamage: .05 } },
  string: { after: 'eye', name: ['Tight string', '紧弦'], add: { attackSpeed: .02, crit: .005 }, kinds: ['bow'] },
  calm: { after: 'gap', name: ['Cool head', '冷静'], add: { calm: 1 } },
  feet: { name: ['Light feet', '轻足'], add: { speed: .02 } },
  start: { after: 'feet', name: ['Head start', '先机'], add: { start: 1.5 } },
  skin: { name: ['Soft strength', '柔劲'], add: { defence: .015 } },
  drink: { after: 'skin', name: ['Dew of life', '甘露'], add: { leech: .005 } },
  long: { after: 'skin', name: ['Quick spirit', '灵动'], add: { charge: .05 } },
};
// What the page calls the class of a spell (classOf)
export const CLASS_NAMES = { basic: ['Basic', '基础'], medium: ['Medium', '进阶'], ultimate: ['Ultimate', '终极'] };
export const TOP = { spell: 4, gift: 3 };
// How far a spell can be learned. One that only carries you has no ranks: no point can be lost on it.
export const topOf = id => SPELLS[id]?.how === 'move' ? 1 : TOP.spell;
export const branchOf = key => BRANCHES.find(b => b.gifts.includes(key) || b.spells.includes(+key));
const before = key => GIFTS[key]?.after || null; // a gift for one kind of weapon never stands in the way of another
export const pointsOf = h => h.level;
export const earned = (h, id) => rankOf(usesOf(h, +id)); // +: the keys of a tree are text
export const rankIn = (h, id) => Math.max(earned(h, id), h.tree?.[id] || 1);
export const costOf = (h, tree = h.tree || {}) => Object.entries(tree).reduce((n, [k, r]) => n + (GIFTS[k] ? r : UP.test(k) ? k.endsWith('e') ? 1 : r : Math.max(0, r - earned(h, k))), 0);
export const freeOf = h => pointsOf(h) - costOf(h);
export const wants = before;

// ---------- what you improve about one spell, with the same points. Beside its rank (stronger) three more lines, in the same tree:
//   '38c': 1   uses that can wait, on top of what everybody has, four at the most     '38f': 2   so many steps faster
//   '38e': 1   one element added to it, 1 fire or 2 lightning; choosing the other one costs nothing
// In a fight it stands in stats.up[id] = { need, store, added }.
export const UP = /^([1-9][0-9]?)([cfe])$/, FAST = [1, .9, .8, .7], MOST_USES = { basic: 4, medium: 4, ultimate: 4 }, ELEMENTS = ['fire', 'lightning'];
// The spells that can carry one: what strikes under its own number, and the shield of light. A spell that has that element itself has only the other.
const CARRIES = { fire: [23, 1, 15, 21, 42, 43, 29, 19, 37, 47, 48, 49, 50, 51, 53, 54, 59], lightning: [23, 38, 39, 8, 15, 21, 42, 43, 29, 19, 37, 47, 48, 49, 50, 51, 53, 54, 59] };
export const elementsOf = id => ELEMENTS.filter(k => CARRIES[k].includes(+id));
export const topUp = (id, line) => (line === 'c' ? MOST_USES[classOf(id)] - storeOf(id) : line === 'f' ? FAST.length - 1 : elementsOf(id).length ? 1 : 0); // steps you can buy
export function upsOf(h, ids) {
  const out = {};
  for (const id of ids) {
    const c = h.tree?.[id + 'c'], f = h.tree?.[id + 'f'], e = h.tree?.[id + 'e']; if (!c && !f && !e) continue;
    out[id] = { ...(f && { need: FAST[f] }), ...(c && { store: storeOf(id) + c }), ...(e && { added: ELEMENTS[e - 1] }) };
  }
  return out;
}

// Is this whole tree allowed? '' or the refusal. One answer for learning, taking back one and taking back all.
export function judge(h, tree) {
  if (!tree || typeof tree !== 'object' || Array.isArray(tree) || Object.keys(tree).length > 160) return 'bad';
  for (const [k, r] of Object.entries(tree)) {
    const up = UP.exec(k);
    if (up) {
      const id = +up[1]; if (!isSpell(id) || !Number.isInteger(r) || r < 1 || (up[2] === 'e' ? !elementsOf(id).includes(ELEMENTS[r - 1]) : r > topUp(id, up[2]))) return 'bad';
      if (!ownsSpell(h, id) || !mayUse(h.who, id)) return 'locked'; continue;
    }
    const gift = Object.hasOwn(GIFTS, k), spell = !gift && Object.hasOwn(SPELLS, k);
    if (!gift && !spell || !Number.isInteger(r) || r < (gift ? 1 : 2) || r > (gift ? TOP.gift : topOf(k))) return 'bad';
    if (spell && !(ownsSpell(h, +k) && mayUse(h.who, +k))) return 'locked';
    if (gift && before(k) && !tree[before(k)]) return 'locked';
  }
  return costOf(h, tree) > pointsOf(h) ? 'not_ready' : '';
}
// one rank more, or one less with everything that hung on it. Gives a new tree, for judge() or for the page
export function more(h, key) { const t = { ...h.tree }; t[key] = GIFTS[key] || UP.test(key) ? (t[key] || 0) + 1 : rankIn(h, key) + 1; return t; }
export function less(h, key) {
  const t = { ...h.tree };
  if (UP.test(key)) { if (t[key] > 1 && !key.endsWith('e')) t[key]--; else delete t[key]; return t; }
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
