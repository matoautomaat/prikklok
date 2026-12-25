// ECHO ISLES: what your hands hold. One hand or two, who can carry a shield, which skill asks for which weapon,
// and an own set of skills for every kind of weapon. Data and small sums only: the server and the tests read it too.
import { ownsSpell, playSet } from './spells.js';

export const KINDS = ['sword', 'greatsword', 'dual', 'katana', 'spear', 'staff', 'bow', 'hammer', 'gauntlets', 'book'];
export const HANDS = { sword: 1, greatsword: 2, dual: 2, katana: 2, spear: 2, staff: 2, bow: 2, hammer: 2, gauntlets: 2, book: 2 };
export const TWO = { defence: .05 }; // both hands on the weapon: what you get for the shield you leave at home
// Some kinds are done much sooner than others with the same traveller. This part of the force comes off, so that every kind,
// with everything you can learn for it, still gives a real fight. Measured with tests/sky/tools/tree-force.mjs, never guessed.
export const HEAVY = { staff: .12, hammer: .08, spear: .08, greatsword: .07, gauntlets: .07, book: .07 };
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
