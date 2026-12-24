// ECHO ISLES: what your hands hold. One hand or two, who can carry a shield, which skill asks for which weapon,
// and a set of four skills for every kind of weapon. Data and small sums only: the server and the tests read it too.
import { ownsSpell, playSet } from './spells.js';

export const KINDS = ['sword', 'greatsword', 'dual', 'katana', 'spear', 'staff', 'bow', 'hammer', 'gauntlets', 'book'];
export const HANDS = { sword: 1, greatsword: 2, dual: 2, katana: 2, spear: 2, staff: 2, bow: 2, hammer: 2, gauntlets: 2, book: 2 };
export const TWO = { attack: .04, defence: .02 }; // both hands on the weapon: what you get for the shield you leave at home
// What a skill asks for. Not in this list: goes with every weapon.
export const NEEDS = { 37: 'magic', 39: 'magic', 44: 'magic', 15: 'blade', 41: 'blade', 21: 'melee', 40: 'melee', 29: 'shield', 42: 'bow' };
export const GROUP = {
  magic: ['staff', 'book'], blade: ['sword', 'katana', 'dual'], bow: ['bow'], shield: ['sword'],
  melee: ['sword', 'greatsword', 'dual', 'katana', 'spear', 'hammer', 'gauntlets'],
};
const STANDBY = [1, 16, 38, 23, 19]; // open at level 1 and good with everything: they fill an empty place

export const canShield = kind => HANDS[kind] === 1;
export const holds = (h, items) => { const kind = items[h.gear.weapon]?.family || 'sword'; return { kind, shield: canShield(kind) && !!h.gear.offhand }; };
export const fits = (id, { kind, shield }) => { const n = NEEDS[id]; return !n || GROUP[n].includes(kind) && (n !== 'shield' || shield); };

// The four that really go into the fight, in the same places. What does not go with this weapon waits in the set.
export function playKit(set, h, held) {
  const out = playSet(set, h.level, h.sovereign), used = new Set(out.filter(id => fits(id, held)));
  return out.map(id => {
    if (fits(id, held)) return id;
    const k = STANDBY.find(k => !used.has(k) && ownsSpell(h, k)); used.add(k); return k;
  }).filter(Boolean);
}
// h.skills is always the set of the weapon you hold. The others wait here.
export function swapKit(h, was, now) {
  if (was === now) return;
  h.kits = { ...h.kits, [was]: h.skills.slice() };
  if (h.kits[now]) { h.skills = h.kits[now].slice(); delete h.kits[now]; }
}
