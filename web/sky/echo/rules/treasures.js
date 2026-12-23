// ECHO ISLES: what is there to find once and keep for ever: lucky cats, treasure chests, clothes and people. Plain data and plain
// counting, the same on the phone and on the server. Everything is fixed: what a chest holds is the same for everybody and written
// here, nothing is chance and nothing is for sale. Where a thing stands comes from the land itself (C.cats, C.treasures in places/).
//   cat id: `k_` + area + number; chest id: `t_` + area + number. A new one only at the end of its area: saved games know the ids.
import { WEAR_ID } from './wear.js';

// Every land in one list. live: false = not in the game yet, so it is not counted and not shown anywhere.
// cats: area -> how many. chests: gives = a thing to wear (rules/wear.js), people = somebody who comes out too, as soon as that one is live
export const LANDS = [
  { id: 'home', live: true, cats: { camp: 4, meadow: 9, grove: 9, falls: 9, ember: 8, crags: 8, moon: 8, resto: 5 }, chests: [
    { id: 't_meadow1', area: 'meadow', gives: 'straw' }, { id: 't_grove1', area: 'grove', gives: 'fox' }, { id: 't_falls1', area: 'falls', gives: 'u_koi' }, { id: 't_ember1', area: 'ember', gives: 'lamp' },
    { id: 't_crags1', area: 'crags', gives: 'wings' }, { id: 't_crags2', area: 'crags', gives: 'u_crane', people: 'noor' }, { id: 't_moon1', area: 'moon', gives: 'u_stars', people: 'elias' }, { id: 't_resto1', area: 'resto', gives: 'cook' }] },
  { id: 'temple', live: false, cats: { temple: 10 }, chests: [{ id: 't_temple1', area: 'temple', gives: 'basket' }, { id: 't_temple2', area: 'temple', gives: 'u_lotus' }] },
  { id: 'castle', live: false, cats: { castle: 10 }, chests: [{ id: 't_castle1', area: 'castle', gives: 'c_bloom' }, { id: 't_castle2', area: 'castle', gives: 'u_dragon' }] },
  { id: 'haunt', live: false, cats: { haunt: 10 }, chests: [{ id: 't_haunt1', area: 'haunt', gives: 'winter' }, { id: 't_haunt2', area: 'haunt', gives: 'u_lantern' }] },
  { id: 'fair', live: false, cats: { fair: 10 }, chests: [{ id: 't_fair1', area: 'fair', gives: 'shades' }, { id: 't_fair2', area: 'fair', gives: 'drum' }] },
];
// so many cats, and this is yours: known beforehand
export const MILESTONES = [{ n: 10, gives: 'panda' }, { n: 25, gives: 'c_wave' }, { n: 40, gives: 'kitten' }, { n: 60, gives: 'draco' }, { n: 100, gives: 'crown' }];
// People to find. by 'meet': go to them; they come along when your strongest friend is `level` or higher. by 'chest': see above.
// by 'giants': the last secret, when all the giants have bowed. live: false = nobody hears of them (secret: only ???)
export const PEOPLE_FOUND = [
  { id: 'asami', by: 'meet', level: 15, gives: 'flowers', live: true, name: ['Asami', '朝美'] },
  { id: 'masker', by: 'giants', secret: true, live: false, name: ['De Maskerkoning', '面具王'] },
  { id: 'noor', by: 'chest', live: false, name: ['Noor', '努尔'] },
  { id: 'elias', by: 'chest', live: false, name: ['Elias', '伊莱亚斯'] },
];
export const PERSON = Object.fromEntries(PEOPLE_FOUND.map(q => [q.id, q]));

const live = LANDS.filter(l => l.live);
export const CATS = live.flatMap(l => Object.entries(l.cats).flatMap(([area, n]) => Array.from({ length: n }, (_, i) => ({ id: `k_${area}${i + 1}`, area })))); // those that are really there
export const TREASURES = live.flatMap(l => l.chests);
const CAT = new Set(CATS.map(c => c.id)), CHEST = new Map(TREASURES.map(c => [c.id, c]));
export const isCat = id => CAT.has(id), isChest = id => CHEST.has(id), chestOf = id => CHEST.get(id) ?? null;
export const milestones = () => MILESTONES.filter(m => m.n <= CATS.length); // only what can be reached now

const NONE = () => ({ cats: [], treasures: [], owned: { wear: [], people: [] } });
export const found = s => { const n = NONE(); return { cats: s?.cats ?? n.cats, treasures: s?.treasures ?? n.treasures, owned: { wear: s?.owned?.wear ?? [], people: s?.owned?.people ?? [] } }; }; // an old save has none of it
export const catsOf = s => found(s).cats.filter(isCat).length;
export const nextStone = s => milestones().find(m => m.n > catsOf(s)) ?? null;

// Everything that belongs to what you found, given only when you do not have it: calling it twice gives nothing twice, and what a
// later version adds to a chest you opened long ago comes to you by itself. -> { ...the three, fresh: { wear, people } }
export function settle(s) {
  const f = found(s), n = f.cats.filter(isCat).length, wear = f.owned.wear.slice(), people = f.owned.people.slice(), fresh = { wear: [], people: [] };
  const give = (l, k, id) => { if (id && !l.includes(id)) { l.push(id); fresh[k].push(id); } };
  for (const m of MILESTONES) if (n >= m.n) give(wear, 'wear', m.gives);
  for (const id of f.treasures) { const c = chestOf(id); if (!c) continue; give(wear, 'wear', c.gives); if (PERSON[c.people]?.live) give(people, 'people', c.people); }
  for (const q of PEOPLE_FOUND) if (q.gives && people.includes(q.id)) give(wear, 'wear', q.gives);
  return { cats: f.cats, treasures: f.treasures, owned: { wear, people }, fresh };
}
export const takeCat = (s, id) => (isCat(id) ? settle({ ...found(s), cats: found(s).cats.includes(id) ? found(s).cats : [...found(s).cats, id] }) : settle(s));
export const openChest = (s, id) => (isChest(id) ? settle({ ...found(s), treasures: found(s).treasures.includes(id) ? found(s).treasures : [...found(s).treasures, id] }) : settle(s));
// somebody you stand before: { joined, need, best, ...the three, fresh }
export function meetSomebody(s, id, best) {
  const q = PERSON[id], f = found(s); if (!q?.live || q.by !== 'meet') return null;
  const had = f.owned.people.includes(id), joined = had || best >= q.level;
  const r = settle(joined && !had ? { ...f, owned: { ...f.owned, people: [...f.owned.people, id] } } : f); if (joined && !had) r.fresh.people.unshift(id);
  return { had, joined, need: q.level, best, ...r };
}
export const strongest = list => (list ?? []).reduce((m, c) => Math.max(m, c.level | 0), 0);
export const wearName = id => WEAR_ID[id]?.name ?? null;
