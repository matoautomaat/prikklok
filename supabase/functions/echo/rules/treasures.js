// ECHO ISLES: what is there to find once and keep for ever: lucky cats, treasure chests, clothes and people. Plain data and plain
// counting, the same on the phone and on the server. Everything is fixed: what a chest holds is the same for everybody and written
// here, nothing is chance and nothing is for sale. Where a thing stands comes from the land itself (C.cats, C.treasures in places/).
//   cat id: `k_` + area + number; chest id: `t_` + area + number. A new one only at the end of its area: saved games know the ids.
import { WEAR_ID } from './wear.js';
import { FAMILIES } from './species.js';

// Every land in one list. live: false = not in the game yet, so it is not counted and not shown anywhere.
// cats: area -> how many. chests: gives = a thing to wear (rules/wear.js), people = somebody who comes out too, as soon as that one is live
export const LANDS = [
  { id: 'home', live: true, cats: { camp: 4, meadow: 9, grove: 9, falls: 9, ember: 8, crags: 8, moon: 8, resto: 5 }, chests: [
    { id: 't_meadow1', area: 'meadow', gives: 'straw' }, { id: 't_grove1', area: 'grove', gives: 'fox' }, { id: 't_falls1', area: 'falls', gives: 'u_koi' }, { id: 't_ember1', area: 'ember', gives: 'lamp' },
    { id: 't_crags1', area: 'crags', gives: 'wings' }, { id: 't_crags2', area: 'crags', gives: 'u_crane', people: 'noor' }, { id: 't_moon1', area: 'moon', gives: 'u_stars', people: 'elias' }, { id: 't_resto1', area: 'resto', gives: 'cook' }] },
  { id: 'peak', live: true, cats: { peak: 10 }, chests: [{ id: 't_peak1', area: 'peak', gives: 'basket' }, { id: 't_peak2', area: 'peak', gives: 'u_lotus' }] },
  { id: 'castle', live: true, cats: { castle: 10 }, chests: [{ id: 't_castle1', area: 'castle', gives: 'c_bloom' }, { id: 't_castle2', area: 'castle', gives: 'u_dragon' }] },
  { id: 'haunt', live: true, cats: { haunt: 10 }, chests: [{ id: 't_haunt1', area: 'haunt', gives: 'winter' }, { id: 't_haunt2', area: 'haunt', gives: 'u_lantern' }] },
  { id: 'fair', live: true, cats: { fair: 10 }, chests: [{ id: 't_fair1', area: 'fair', gives: 'shades' }, { id: 't_fair2', area: 'fair', gives: 'drum' }] },
];
// so many cats, and this is yours: known beforehand
export const MILESTONES = [{ n: 10, gives: 'panda' }, { n: 25, gives: 'c_wave' }, { n: 40, gives: 'kitten' }, { n: 60, gives: 'draco' }, { n: 100, gives: 'crown' }];
// People to find. by 'meet': go to them; they come along when your strongest friend is `level` or higher. free: everybody may be them from the start (the owner, 29-12: "unlock asami everyone"); who meets them still gets what they give. by 'chest': see above.
// by 'giants': the last secret, when all the giants have bowed. live: false = nobody hears of them (secret: only ???)
export const PEOPLE_FOUND = [
  { id: 'asami', by: 'meet', level: 0, free: true, gives: 'flowers', live: true, name: ['Asami', '朝美'] },
  { id: 'masker', by: 'giants', secret: true, live: true, name: ['The Mask King', '面具王'] },
  { id: 'noor', by: 'chest', live: false, name: ['Noor', '努尔'] },
  { id: 'elias', by: 'chest', live: false, name: ['Elias', '伊莱亚斯'] },
];
export const PERSON = Object.fromEntries(PEOPLE_FOUND.map(q => [q.id, q]));
export const mayBe = (s, id) => !Object.hasOwn(PERSON, id) || !!PERSON[id].free || !!s?.owned?.people?.includes(id); // may you walk around as this one? Also in a game saved long ago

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

// ---- the things to discover (places/discover.js): what you find at the things to discover, once and for ever, the same for everybody. A finer land gives a finer stone, never more
// than a small present: the joy is the place itself. Only these kinds have something to keep; at the others you just are.
//   giftOf({ kind, level })   -> what `x.give` takes, or null (a gate gives nothing: that it stays open is the present)
//   answerOf(id)              -> how the three stones of a ruin have to stand: 0 the sun, 1 the fish, 2 the mountain, from left to right
export const KEEPS = ['cave', 'wreck', 'ruin', 'gate', 'tree', 'den', 'shrine'];
const TURNS = [[1, 0, 2], [2, 0, 1], [0, 2, 1], [1, 2, 0], [2, 1, 0], [0, 1, 2]];
export function answerOf(id) { let n = 7; for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 9973; return TURNS[n % TURNS.length]; }
export function giftOf({ kind, level = 1 }) {
  const k = level < 12 ? 0 : level < 26 ? 1 : 2; // how fine
  if (kind === 'cave') return { crystals: 3 + k };
  if (kind === 'wreck') return { dumplings: 3, stones: [{ amber: 1 }, { amber: 2 }, { star: 1 }][k] };
  if (kind === 'ruin') return { stones: [{ jade: 2 }, { jade: 1, star: 1 }, { star: 2 }][k] };
  if (kind === 'den') return { dumplings: 2, stones: [{ amber: 2 }, { amber: 1, star: 1 }, { star: 2 }][k] };
  if (kind === 'shrine') return { crystals: 3 + k, stones: [{ quartz: 1 }, { jade: 1 }, { star: 1 }][k] };
  if (kind === 'tree') return { stones: [{ quartz: 2 }, { jade: 2 }, { jade: 1, star: 1 }][k] };
  return null;
}
export const right = (row, answer) => row.kind !== 'ruin' || Array.isArray(answer) && answer.length === 3 && answerOf(row.id).every((v, i) => v === answer[i]);
// how the list of a player is after this one: { discovered, again } or { discovered, gift }, or null: the stones are not right
export function discover(p, row, answer) {
  const had = p.discovered ?? [];
  if (had.includes(row.id)) return { discovered: had, again: true };
  if (!right(row, answer)) return null;
  return { discovered: [...had, row.id], gift: giftOf(row) };
}

// ---- FOOD: what your animals eat, where it comes from and what it does. (Here and not in a file of its own: the first picture may not ask for more scripts.)
// (The owner, 27-12: food was too easy; it belongs to exploring, chests and
// quests, and letting an animal evolve has to mean something.) Pure data and plain counting, the same on the phone and on the server.
//   three kinds   a snack (the dumplings in the bag: `bag.dumplings`): a little growth, for everybody
//                 a favourite dish (`bag.dishes[family]`): much growth for its own family, some for the others
//                 a feast (`bag.feasts[family]`): needed once to evolve one animal of that family, and good for nothing else, so it cannot be wasted
//   where from    MEALS: what you get once for something you did (a temple, a story, a secret place). The service looks in the save what is done and what
//                 was given (`p.meals`): so an old save gets its feasts by itself, and nobody gets one twice, however often a page asks.
//                 DISHES, FEASTS_AT: what is hidden in the lands, by land. Where: hideFood at the end of ../../kit.js; this table says what is in it.
//   what returns  one dish spot a family (SPRINGS) and one feast a family, from its giant or its hard temple, once in 20 hours. Never less by staying away.

export const SNACK_XP = 26, DISH_XP = 200, DISH_OTHER = 80, FEAST_REST = 20 * 36e5, SPRING_BACK = 20 * 36e5;
export const ONCE = 1e13; // ms: "never again", as a number, so that an old page can count with it too
export const LIMIT_DISHES = 99, LIMIT_FEASTS = 20;
export const DISH = {
  ember: ['Chili noodles', '香辣面'], bloom: ['Bamboo dumplings', '竹笋饺'], stone: ['Clay-pot rice', '煲仔饭'],
  storm: ['Crispy pancake', '香脆葱油饼'], tide: ['Lotus soup', '莲藕汤'], dusk: ['Moon cake', '月饼'],
};
export const FEAST = {
  ember: ['Fire hotpot feast', '火锅盛宴'], bloom: ['Spring garden feast', '春日花园宴'], stone: ['Mountain stew feast', '山珍炖锅宴'],
  storm: ['Cloud bun feast', '云包盛宴'], tide: ['Pearl river feast', '珍珠河宴'], dusk: ['Lantern night feast', '灯夜盛宴'],
};
const M = (id, feast, hint, by, more = {}) => ({ id, feast, hint, by, ...more });
// any: whichever comes first, a temple, a big chest or a step of a story: so everybody has the first feast early, wherever you begin.
// by: { temple } | { tale, steps } | { find } (a discovery). feast: a family, 'first' (that of the friend you began with) or null. `hint` is what the book says.
export const MEALS = [
  M('first', 'first', ['Help Shepherd Timo in the meadow, or open a big chest.', '去草地帮帮牧人小田，或者打开一个大宝箱。'], { temple: 'meadow.easy', any: true }, { land: 'isles', dishes: 3 }),
  M('wmeadow', 'storm', ['Help Tea picker Hanna in the meadow.', '去草地帮帮采茶人阿禾。'], { temple: 'meadow.hard' }, { land: 'isles' }),
  M('wfalls', 'tide', ['Help Bridge builder Shan at the waterfalls.', '去瀑布帮帮造桥人阿山。'], { temple: 'falls.hard' }, { land: 'isles' }),
  M('wember', 'ember', ['Help Bell maker Ilse in the fire hills.', '去火山丘帮帮铸钟人阿伊丝。'], { temple: 'ember.hard' }, { land: 'isles' }),
  M('wcrags', 'stone', ['Help Rope maker Wei on the high crags.', '去高崖帮帮编绳人阿维。'], { temple: 'crags.hard' }, { land: 'isles' }),
  M('wmoon', 'dusk', ['Help Reed piper Lan by the Ink Pond.', '去墨池帮帮芦笛手阿澜。'], { temple: 'moon.hard' }, { land: 'isles' }),
  M('stree', 'bloom', ['An old hollow tree on the home island hides it.', '家乡岛上的一棵老空心树里藏着它。'], { find: 'is_tree' }, { land: 'isles' }),
  M('sship', 'tide', ['A stranded ship by the home island has it on board.', '家乡岛边搁浅的船上有它。'], { find: 'is_ship' }, { land: 'isles' }),
  M('scave', 'dusk', ['A singing cave by the Haunted House keeps it.', '幽灵古宅里会唱歌的山洞藏着它。'], { find: 'hn_cave' }, { land: 'haunt' }),
  M('tfrog', null, null, { tale: 'frog', steps: 2 }, { land: 'isles', snacks: 4, dishes: 1, family: 'bloom' }),
  M('tapple', 'bloom', ['Finish the story of Sable in Bellwater Reach.', '完成钟水湾乌苓的故事。'], { tale: 'apple', steps: 4 }, { land: 'bellwater', snacks: 4 }),
  M('tcarpet', 'storm', ['Finish the story of the carpet in Bellwater Reach.', '完成钟水湾飞毯的故事。'], { tale: 'carpet', steps: 3 }, { land: 'bellwater', snacks: 4 }),
  M('tsoldier', 'stone', ['Finish the story of Lin Shuo on Giants\' Mountain.', '完成巨兽山林朔的故事。'], { tale: 'soldier', steps: 4 }, { land: 'peak', snacks: 4 }),
  M('tarcher', null, null, { tale: 'archer', steps: 4 }, { land: 'peak', snacks: 4 }),
  M('treader', 'ember', ['Finish the story of Maud by the Sky Castle.', '完成天空城堡墨德的故事。'], { tale: 'reader', steps: 3 }, { land: 'castle', snacks: 4 }),
  M('tthorn', 'dusk', ['Finish the story of Elowen by the Haunted House.', '完成幽灵古宅艾萝温的故事。'], { tale: 'thorn', steps: 3 }, { land: 'haunt', snacks: 4 }),
  M('tsea', 'tide', ['Finish the story of Neris on the Ebbstone Coast.', '完成退潮石岸海璃的故事。'], { tale: 'sea', steps: 3 }, { land: 'skerry', snacks: 4 }),
  M('tice', 'storm', ['Finish the story of the ice on the Ebbstone Coast.', '完成退潮石岸冰雪的故事。'], { tale: 'ice', steps: 5 }, { land: 'skerry', snacks: 4 }),
];
const row = (land, pre, l) => l.split(' ').map((family, i) => ({ id: `${pre}_dish${i + 1}`, land, family }));
export const DISHES = [ // in this order for ever: saved games know the ids. A new one only at the end of its land
  ...row('isles', 'is', 'bloom ember tide stone storm bloom ember tide stone storm bloom ember stone storm'),
  ...row('castle', 'cs', 'tide ember tide tide ember tide'), ...row('peak', 'pk', 'stone dusk stone stone dusk'),
  ...row('haunt', 'hn', 'dusk dusk dusk dusk dusk dusk'), ...row('fair', 'fa', 'ember ember'),
  ...row('bellwater', 'bw', 'bloom bloom storm bloom bloom'), ...row('skerry', 'sk', 'storm tide storm tide'),
];
export const SPRINGS = ['is_dish1', 'is_dish2', 'is_dish3', 'is_dish4', 'is_dish5', 'hn_dish1']; // one a family: these fill again, the others are there once
export const FEASTS_AT = ['bloom', 'ember', 'tide', 'stone', 'storm'].map((family, i) => ({ id: `is_feast${i + 1}`, land: 'isles', family }));
export const FEAST_AGAIN = { storm: 'meadow.hard', bloom: 'grove.hard', tide: 'falls.hard', ember: 'ember.hard', stone: 'crags.hard', dusk: 'moon.hard' }; // the peaceful way to one more: his puzzle once again
const HIDDEN = new Map([...DISHES, ...FEASTS_AT].map(d => [d.id, d]));
export const familyAt = id => HIDDEN.get(id)?.family ?? null; // what is in a find of kind 'dish' or 'feast'
export const dishBack = id => (SPRINGS.includes(id) ? SPRING_BACK : ONCE);

const none = () => Object.fromEntries(Object.keys(FAMILIES).map(f => [f, 0])), has = (o, k) => Object.prototype.hasOwnProperty.call(o ?? {}, k);
export const isFamily = f => typeof f === 'string' && has(FAMILIES, f);
export const emptyFood = () => ({ dishes: none(), feasts: none() });
export const dishXp = (family, of) => (family === of ? DISH_XP : DISH_OTHER);
// what you give without choosing, from the button beside it: its favourite when you have it, else snacks to the next level, five at most
export const foodFor = (family, bag, left) => (bag?.dishes?.[family] > 0 ? { dish: family } : bag?.dumplings > 0 && left > 0 ? { n: Math.min(bag.dumplings, 5, Math.max(1, Math.ceil(left / SNACK_XP))) } : null);
const began = p => (p.treasures ?? []).length > 0 || Object.values(p.temples ?? {}).some(Boolean) || Object.values(p.tales ?? {}).some(n => n > 0);
export const doneMeal = (m, p) => (m.by.any && began(p) ? true : m.by.temple ? !!p.temples?.[m.by.temple] : m.by.tale ? (p.tales?.[m.by.tale] | 0) >= m.by.steps : (p.discovered ?? []).includes(m.by.find));
export const firstFamily = (list, BY_ID) => BY_ID[(list.find(c => c.from === 'camp') ?? list[0])?.species]?.family ?? 'bloom';
// What this player still has to get for what is done -> [{ id, snacks, dishes: { family: n }, feasts: { family: n } }]; and it is written down as given.
export function dueMeals(p, first, old = false) { // old: from before the food had to be found. Its snacks were given already then, the feasts were not
  const had = p.meals ??= [], out = [];
  for (const m of MEALS) if (!had.includes(m.id) && doneMeal(m, p)) {
    had.push(m.id); const f = m.feast === 'first' ? first : m.feast, g = { id: m.id };
    if (m.snacks && !old) g.dumplings = m.snacks;
    if (m.dishes && !old) g.dishes = { [m.family ?? f]: m.dishes };
    if (f) g.feasts = { [f]: 1 };
    if (g.dumplings || g.dishes || g.feasts) out.push(g);
  }
  return out;
}
// Star pieces somebody saved for evolving become feasts, once: a set of 18 is one. The pieces themselves stay stored, for a page of before.
export const oldFeasts = shards => Object.fromEntries(Object.keys(FAMILIES).map(f => [f, Math.floor(Math.max(0, shards?.[f] | 0) / 18)]).filter(([, n]) => n));
export const oldDishes = shards => Object.fromEntries(Object.keys(FAMILIES).map(f => [f, Math.floor(Math.max(0, shards?.[f] | 0) % 18 / 6)]).filter(([, n]) => n)); // what is left over: a favourite dish for every six
export const oldSnacks = shards => Object.keys(FAMILIES).reduce((n, f) => n + Math.max(0, shards?.[f] | 0) % 6, 0); // and one snack for each piece that is left after that
// The same, worked out by the page from the save, for who had an old page open when the service said it, once. null: nothing to tell
export const wasSaved = bag => { if (!bag?.feasts || !Object.values(bag.shards || {}).some(n => n > 0)) return null; const n = oldSnacks(bag.shards); return { feasts: oldFeasts(bag.shards), dishes: oldDishes(bag.shards), ...(n && bag.dumplings < 299 && { dumplings: n }) }; };
// One more feast of a family, from its giant or its hard temple: once in 20 hours for each family, however you earn it.
export function feastAgain(p, family, now) {
  const at = p.feastAt ??= {}; if (!isFamily(family) || now - (at[family] ?? -Infinity) < FEAST_REST) return null;
  at[family] = now; return { feasts: { [family]: 1 } };
}
// What the book says and the map marks for this animal: the first thing that is still to be found -> { kind: 'feast' | 'dish', id, land, hint?, by? } or null
export function nextFood(c, family, s, level, first) { // s: the state on the phone { bag, meals, back }, level: from which it may evolve, first: firstFamily()
  const open = l => l.find(d => d.family === family && !s.back?.[d.id]);
  if (!c.stage && c.level >= level - 2 && !(s.bag?.feasts?.[family] > 0)) {
    const m = MEALS.find(q => (q.feast === family || q.feast === 'first' && first === family) && !(s.meals ?? []).includes(q.id)), at = open(FEASTS_AT);
    if (m) return { kind: 'feast', id: m.id, land: m.land, hint: m.hint, by: m.by };
    if (at) return { kind: 'feast', id: at.id, land: at.land };
    return { kind: 'feast', id: FEAST_AGAIN[family], land: 'isles', by: { temple: FEAST_AGAIN[family] } };
  }
  const d = open(DISHES); return d ? { kind: 'dish', id: d.id, land: d.land } : null;
}
