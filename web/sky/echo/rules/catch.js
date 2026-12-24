// ECHO ISLES: everything round the fight. Stones and what they really are, the lanterns you make of them, how likely a
// creature comes along (and why, in words), how much it has noticed you, the elders, and the study page of every kind.
// The phone shows it, the server decides with it: both read this file.
import { SPECIES, BY_ID, TEMPERS, HUES } from './species.js';
import { LEVELS, WINDOW, GRACE, fit, likes } from './wilds.js';
import { MIN, skyAt } from './clock.js';
import { hash, rng, pick } from './rand.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const round = x => Math.round(x * 1000) / 1000;

// ------------------------------------------------------------------------------------------------ stones
// What lies in the landscape. true: one line on what it is in the real world. n: so many at a time; back: when it is
// there again; hand: a companion of this family that you send to it brings one more.
export const MATERIALS = {
  reed: { name: ['Riet', '芦苇'], color: '#c9b46a', n: 2, back: 5 * MIN, hand: 'bloom', true: ['Riet is een hoog gras met holle stengels. Het groeit aan de waterkant en houdt het water schoon.', '芦苇是一种高高的草，茎是空心的。它长在水边，还能让水变干净。'] },
  quartz: { name: ['Kwarts', '石英'], color: '#e8eef4', n: 1, back: 6 * MIN, hand: 'stone', true: ['Kwarts bestaat uit silicium en zuurstof. Veel zand op het strand is fijngemalen kwarts.', '石英由硅和氧组成。海滩上的沙子有很多就是磨碎的石英。'] },
  jade: { name: ['Jade', '玉'], color: '#5fb48a', n: 1, back: 15 * MIN, hand: 'tide', true: ['Jade is de naam van twee stenen: nefriet en jadeïet. Nefriet is een van de taaiste stenen die er zijn.', '玉其实是两种石头：软玉和硬玉。软玉是世上最坚韧的石头之一。'] },
  amber: { name: ['Barnsteen', '琥珀'], color: '#e39a2d', n: 1, back: 25 * MIN, hand: 'ember', true: ['Barnsteen is geen steen maar hars van bomen, miljoenen jaren oud. Soms zit er een insect in.', '琥珀不是石头，而是几百万年前的树脂，里面有时还留着一只小虫。'] },
  star: { name: ['Sterrensteen', '星石'], color: '#8f9bf0', n: 1, back: 120 * MIN, hand: 'dusk', true: ['Dit is een meteoriet: steen of ijzer uit de ruimte. De oudste zijn ruim 4,5 miljard jaar oud, ongeveer zo oud als de zon.', '这是陨石：从太空落下的石头或铁。最古老的有四十五亿多年，和太阳差不多一样老。'] },
};
// How many places with what in every zone. Each place has an id (`s_grove_jade2`); where it stands comes from the map,
// which puts a thing at that id. The server knows the ids already, so the two can be made apart from each other.
export const LIE = {
  camp: { reed: 2, quartz: 2 },
  meadow: { reed: 5, quartz: 4 },
  grove: { reed: 3, quartz: 2, amber: 3 },          // resin: under old trees
  falls: { reed: 4, quartz: 2, jade: 3 },           // jade rolls down with the river
  ember: { quartz: 4, amber: 2, jade: 1 },
  crags: { quartz: 4, jade: 3, star: 1 },
  moon: { reed: 2, jade: 2, star: 2 },
  crown: { amber: 2, jade: 2, star: 2 },            // the crown is the top of the dark peak
};
// The other lands. Apart from LIE, because an animal there comes from one of the zones above (`leaves` in hunt.js).
export const LIE_LANDS = {
  castle: { reed: 3, quartz: 3, jade: 2, amber: 2 },
  peak: { reed: 3, quartz: 4, jade: 1 },
};
export const LODES = Object.entries({ ...LIE, ...LIE_LANDS }).flatMap(([area, l]) => Object.entries(l).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => ({ id: `s_${area}_${kind}${i + 1}`, area, kind }))));

// ------------------------------------------------------------------------------------------------ lanterns
// k: how much better the chance gets. of: what goes into one; every better one is built round the one before it.
// or: a second way to make it, for who has none of that. `make` first uses the first way.
export const LANTERNS = {
  paper: { name: ['Papieren lantaarn', '纸灯笼'], color: '#f4e3c0', k: 1, of: { stones: { reed: 2, quartz: 1 } }, or: { crystals: 2 }, note: ['Riet voor het papier, kwarts voor het licht.', '芦苇做纸，石英发光。'] },
  jade: { name: ['Jade lantaarn', '玉灯笼'], color: '#6fc79b', k: 1.6, of: { lanterns: { paper: 1 }, stones: { jade: 2 } }, note: ['Jade blijft koel en geeft rustig licht.', '玉摸起来凉凉的，光也很安静。'] },
  gold: { name: ['Gouden lantaarn', '金灯笼'], color: '#f0b23c', k: 2.5, of: { lanterns: { jade: 1 }, stones: { amber: 2 } }, note: ['Licht door barnsteen heeft de kleur van goud.', '光透过琥珀，就成了金色。'] },
  sky: { name: ['Hemellantaarn', '天灯'], color: '#9aa6ff', k: 4.5, of: { lanterns: { gold: 1 }, stones: { star: 2 } }, note: ['Een sterrensteen kent de weg in het donker.', '星石在黑暗中也认得路。'] },
};
const each = (of, f) => { for (const bag in of) if (typeof of[bag] === 'number') f(null, bag, of[bag]); else for (const k in of[bag]) f(bag, k, of[bag][k]); }; // (null, 'crystals', 2) or ('stones', 'reed', 2)
const times = (of, bag) => { let n = of ? Infinity : 0; each(of, (b, k, need) => { n = Math.min(n, Math.floor(((b ? bag[b]?.[k] : bag[k]) | 0) / need)); }); return n; };
export const canMake = (kind, bag) => times(LANTERNS[kind].of, bag) + times(LANTERNS[kind].or, bag); // how many of these you can make now
export function make(kind, bag, n = 1) { // -> the bag after it (a new one)
  const { of, or } = LANTERNS[kind], out = { ...bag, stones: { ...bag.stones }, lanterns: { ...bag.lanterns } }, first = or ? Math.min(n, times(of, bag)) : n;
  const take = (way, n) => { if (n) each(way, (b, k, need) => { const o = b ? out[b] : out; o[k] = (o[k] | 0) - need * n; }); };
  take(of, first); take(or, n - first);
  out.lanterns[kind] = (out.lanterns[kind] | 0) + n;
  return out;
}
// what goes into the next one, for the screen: [{ bag: 'stones' | 'lanterns' | 'crystals', kind, need, have }]. The second way
// only when that is the one that can be made now.
export function needs(kind, bag) {
  const { of, or } = LANTERNS[kind], out = []; each(or && !times(of, bag) && times(or, bag) ? or : of, (b, k, need) => out.push({ bag: b ?? k, kind: k, need, have: (b ? bag[b]?.[k] : bag[k]) | 0 }));
  return out;
}

// ------------------------------------------------------------------------------------------------ catching
export const BASE = { common: 0.7, uncommon: 0.45, rare: 0.22, mythic: 0.08 }; // the same level, awake and well, a paper lantern
export const MOST = 0.95;
const MORE = { tenth: 0.06, status: 0.2, unseen: 0.35, page: 0.2, trust: 0.6, lower: 0.03 }; // each a part of BASE, so a rare one stays rare
const LESS = { level: 0.08, least: 0.12, elder: 0.5 };
export const ODDS = [[0.72, ['heel goede kans', '机会很大']], [0.48, ['goede kans', '机会不错']], [0.27, ['redelijke kans', '有些机会']], [0.1, ['kleine kans', '机会较小']], [0, ['heel kleine kans', '机会很小']]];
const WHY = {
  far: ['hij is veel sterker dan jouw team', '它比你的队伍强得多'], above: ['hij is sterker dan jouw team', '它比你的队伍强一些'],
  mythic: ['bijna niemand heeft er ooit een gezien', '几乎没有人见过它'], rare: ['deze soort is zeldzaam', '这个种类很稀有'], uncommon: ['deze soort is kieskeurig', '这个种类有点挑剔'],
  elder: ['een oude kiest zelf met wie hij meegaat', '长老只跟自己选中的人走'], seen: ['hij let goed op', '它很警觉'],
  below: ['jouw team is sterker', '你的队伍更强'], hurt: ['hij is moe', '它累了'], status: ['hij is even van slag', '它现在有点不对劲'], unseen: ['hij heeft je niet gezien', '它没有发现你'],
  page: ['je kent deze soort goed', '你很了解这个种类'], trust: ['hij kent je al een beetje', '它已经有点认识你了'], lantern: ['zo een lantaarn ziet hij niet vaak', '这样的灯笼它不常见到'], calm: ['hij is nieuwsgierig', '它很好奇'], near: ['het scheelde maar weinig', '就差一点点'],
};
// o: { species or rarity, level, best (the highest level of your party), left 0..1 (its health), status, elder, lantern,
//      unseen (from behind), page (its study page is full), trust 0..1 (it got away before, or you won a fight), few (your first friends) }
// -> { chance, word, why, line, good, bad }: 0..0.95; and for the screen [nl, zh]: "kleine kans: hij is veel sterker dan jouw team";
// good and bad: what helped most and what stood in the way most, for after the throw
export function catchChance(o) {
  const rarity = o.rarity ?? BY_ID[o.species].rarity, up = (o.level | 0) - (o.best ?? o.level | 0), left = clamp(o.left ?? 1, 0, 1), k = LANTERNS[o.lantern ?? 'paper'].k, good = [], bad = [];
  if (up < 0) good.push([Math.min(10, -up) * MORE.lower, 'below']);
  if (left < 0.95) good.push([Math.round((1 - left) * 10) * MORE.tenth, 'hurt']);
  if (o.status) good.push([MORE.status, 'status']);
  if (o.unseen) good.push([MORE.unseen, 'unseen']);
  if (o.page) good.push([MORE.page, 'page']);
  if (o.trust > 0) good.push([Math.min(1, o.trust) * MORE.trust, 'trust']);
  const high = up > 0 ? Math.max(LESS.least, 1 - up * LESS.level) : 1;
  let chance = BASE[rarity] * (1 + good.reduce((n, g) => n + g[0], 0)) * high * (o.elder ? LESS.elder : 1) * k;
  if (o.few && (rarity === 'common' || rarity === 'uncommon') && !o.elder) chance = MOST; // the first friends come almost by themselves
  chance = round(Math.min(MOST, chance));
  // the one thing that counts most, in words
  if (k > 1) good.push([k - 1, 'lantern']);
  if (up > 0) bad.push([high, up > 3 ? 'far' : 'above']);
  if (rarity !== 'common') bad.push([BASE[rarity] / BASE.common, rarity]);
  if (o.elder) bad.push([LESS.elder, 'elder']);
  if (left >= 0.95 && !o.unseen) bad.push([0.68, 'seen']);
  good.sort((a, b) => b[0] - a[0]); bad.sort((a, b) => a[0] - b[0]);
  const fine = chance >= ODDS[1][0], word = ODDS.find(w => chance >= w[0])[1], why = WHY[fine ? good[0]?.[1] ?? 'calm' : bad[0]?.[1] ?? 'near'];
  return { chance, word, why, line: [`${word[0]}: ${why[0]}`, `${word[1]}：${why[1]}`], good: WHY[good[0]?.[1] ?? 'calm'], bad: WHY[o.few && chance === MOST ? 'near' : bad[0]?.[1] ?? 'near'] };
}
// for createField and playField, only for a fight that was begun before catching left the fights: luck comes with the answer of `fight` ({ page, trust, few, full }), so phone and server
// count with the same. Your basket is full: nothing to throw.
export const catchingOf = (luck = {}) => (luck?.full ? null : info => catchChance(oddsIn(luck, info)).chance);
export const oddsIn = (luck, { foe, best, lantern }) => ({ ...luck, rarity: foe.rarity, species: foe.species, level: foe.level, left: foe.left, status: !!foe.status, elder: !!foe.elder, best, lantern }); // the same for the words on the screen: catchChance(oddsIn(luck, info)).line

// ------------------------------------------------------------------------------------------------ sneaking
// How much it would notice of you when you go on like this, 0..1. distance in metres, speed in metres a second (walking 2.2,
// running 5), crouch and grass true or false, side: 1 you are in front of it .. -1 behind it, temper: a shy one hears more.
export function noticeOf({ distance, speed = 0, crouch = false, grass = false, side = 1, temper = 'calm' }) {
  const reach = (5 + (TEMPERS[temper]?.near ?? 4)) * (0.35 + 0.325 * (clamp(side, -1, 1) + 1)) * (0.45 + 0.25 * Math.min(6, speed)) * (crouch ? 0.6 : 1) * (grass ? 0.7 : 1);
  return clamp(1.5 - distance / reach, 0, 1); // right beside `reach` it already looks up; at half of it, it has seen you
}
// from what it noticed (seen) towards that, dt seconds later: up in a second or so, down again slowly
export const noticing = (seen, goal, dt) => (goal > seen ? Math.min(goal, seen + dt * 0.9) : Math.max(goal, seen - dt * 0.22));
export const EYE = [0.25, 0.55, 0.9]; // the small eye: closed, half open, open, it sees you
export const eyeOf = seen => EYE.filter(e => seen >= e).length; // 0..3
export const isUnseen = (seen, side) => seen < EYE[1] && side < -0.2; // from behind, before it looks round: `unseen: true` in `catch`

// ------------------------------------------------------------------------------------------------ elders
// Each zone has one home that belongs to an elder: always the same one, so you can learn where. Now and then he is there, for a
// quarter of an hour, the same for everybody. Twice as large, grown, stronger than anybody around, and he does not run away.
export const ELDER = { every: 48 * MIN, stays: 15 * MIN, chance: 0.5, above: 5, size: 2 };
export function elderHome(area, homes) {
  const l = homes.filter(h => h.area === area && !h.near && h.kind !== 'air');
  return l.length ? l[hash('elder home', area) % l.length] : null;
}
export function eldersAt(ms, homes) { // like wildsAt, with elder: true
  const out = [];
  for (const area of new Set(homes.map(h => h.area))) {
    const home = area === 'camp' ? null : elderHome(area, homes);
    if (!home) continue;
    const off = hash('elder off', area) % ELDER.every, n = Math.floor((ms - off) / ELDER.every), since = n * ELDER.every + off, seed = hash('elder', area, n), R = rng(seed);
    if (R() >= ELDER.chance || ms >= since + ELDER.stays) continue;
    const s = pick(R, SPECIES, s => (s.rarity === 'mythic' ? 0 : likes(s, area) * fit(home.kind, s.rig)));
    if (!s) continue;
    const until = since + ELDER.stays, tempers = Object.keys(TEMPERS);
    out.push({ id: `elder.${home.id}.${Math.floor(until / WINDOW)}`, home: home.id, slot: 0, area, species: s.id, stage: 1, level: (LEVELS[area] ?? LEVELS.meadow)[1] + ELDER.above, temper: tempers[Math.floor(R() * tempers.length)], hue: pick(R, Object.keys(HUES), h => HUES[h].weight * (h === 'moon' ? 0 : 1)), seed, since, until, elder: true });
  }
  return out;
}
export const elderById = (id, ms, homes) => (typeof id === 'string' && id.startsWith('elder.') && (eldersAt(ms, homes).find(e => e.id === id) ?? eldersAt(ms - GRACE, homes).find(e => e.id === id))) || null;

// ------------------------------------------------------------------------------------------------ study pages
// Nine small stars for every kind, in any order and with no hurry. A page is one number: a bit for each star. Each star keeps its
// place in it for ever, also the ones that are no longer asked for (16: a fight you won).
export const STARS = [
  ['seen', ['Van dichtbij bekeken', '近距离看过']],
  ['day', ['Overdag ontmoet', '白天遇见过']],
  ['night', ["In de schemer of 's nachts ontmoet", '傍晚或夜里遇见过']],
  ['weather', ['Bij regen, mist of storm ontmoet', '在雨、雾或暴风中遇见过']],
  ['strong', ['Een krachtige zet gezien', '看过它沉稳地出招']],
  ['caught', ['Een vriend van je geworden', '成为你的伙伴']],
  ['fed', ['Een dumpling gegeven', '喂过它饺子']],
  ['friend', ['Vijf hartjes', '有五颗心']],
  ['grown', ['Bij jou groot geworden', '在你身边长大了']],
];
const INSTEAD = { strong: 'shown' }; // the same star without a fight. shown: a friend of this kind who fetched a stone of his own sort, or ate and is strong enough by now
const BIT = Object.fromEntries(['seen', 'day', 'night', 'weather', 'beaten', 'strong', 'caught', 'fed', 'friend', 'grown', 'helped', 'shown'].map((k, i) => [k, 1 << i]));
export const PAGE_GIFT = { lanterns: { gold: 1 } }; // a full page, once
export const hasStar = (page, star) => !!((page | 0) & (BIT[star] | BIT[INSTEAD[star]])); // either way
export const isFull = page => STARS.every(([k]) => hasStar(page, k));
export const starsOf = page => STARS.filter(([k]) => hasStar(page, k)).length;
// Until 24-12-2026 a page asked for a won fight as well (ten stars). Pages where only that one was missing are full since then: their present
// is still to come, once (core.js, renew).
export const fullByNow = pages => Object.values(pages ?? {}).filter(q => isFull(q) && !(q & (BIT.beaten | BIT.helped))).length;
export const withStars = (page, stars) => stars.reduce((n, k) => n | (BIT[k] ?? 0), page | 0);
export function meetingStars(ms) { // which stars you get for meeting one at this moment
  const s = skyAt(ms);
  return [s.phase === 'dusk' || s.phase === 'night' ? 'night' : 'day', ...(['rain', 'mist', 'storm'].includes(s.weather) ? ['weather'] : [])];
}
