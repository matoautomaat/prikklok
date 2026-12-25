// ECHO ISLES: the skill tree. Six branches, every spell in one of them, and small lasting things between them.
// You get one point for every level. Nothing here is for sale or for luck, and everything can be taken back for nothing.
import { SPELLS, opensAt, ownsSpell, rankOf, usesOf } from './spells.js';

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
export { opensAt };
