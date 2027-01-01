// ECHO ISLES: stones and what they really are, the lanterns you make of them and what their light does, the elders, and the study
// page of every kind. The phone shows it, the server decides with it: both read this file.
// A lantern is a light, nothing else. Nobody is caught with it: an animal comes along when you helped it at home (habitat.js).
import { SPECIES, TEMPERS, HUES } from './species.js';
import { bandOf, LEVELS, WINDOW, GRACE, fit, likes } from './wilds.js';
import { MIN, skyAt } from './clock.js';
import { hash, rng, pick } from './rand.js';

// ------------------------------------------------------------------------------------------------ stones
// (`star` is the old id of sky iron: it stays, because it is in saved games. The owner, 27-12: no more stars to find.)
// What lies in the landscape. true: one line on what it is in the real world. n: so many at a time; back: when it is
// there again; hand: a companion of this family that you send to it brings one more.
export const MATERIALS = {
  reed: { name: ['Reed', '芦苇'], color: '#c9b46a', n: 2, back: 5 * MIN, hand: 'bloom', true: ['Reed is a tall grass with hollow stems. It grows at the waterside and keeps the water clean.', '芦苇是一种高高的草，茎是空心的。它长在水边，还能让水变干净。'] },
  quartz: { name: ['Quartz', '石英'], color: '#e8eef4', n: 1, back: 6 * MIN, hand: 'stone', true: ['Quartz is made of silicon and oxygen. Much of the sand on a beach is ground-up quartz.', '石英由硅和氧组成。海滩上的沙子有很多就是磨碎的石英。'] },
  jade: { name: ['Jade', '玉'], color: '#5fb48a', n: 1, back: 15 * MIN, hand: 'tide', true: ['Jade is the name of two stones: nephrite and jadeite. Nephrite is one of the toughest stones there are.', '玉其实是两种石头：软玉和硬玉。软玉是世上最坚韧的石头之一。'] },
  amber: { name: ['Amber', '琥珀'], color: '#e39a2d', n: 1, back: 25 * MIN, hand: 'ember', true: ['Amber is not a stone but tree resin, millions of years old. Sometimes there is an insect inside.', '琥珀不是石头，而是几百万年前的树脂，里面有时还留着一只小虫。'] },
  star: { name: ['Sky iron', '天铁'], color: '#8a6f60', n: 1, back: 120 * MIN, hand: 'dusk', true: ['This is a meteorite: stone or iron from space. The oldest are more than 4.5 billion years old, about as old as the sun.', '这是陨石：从太空落下的石头或铁。最古老的有四十五亿多年，和太阳差不多一样老。'] },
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
// of: what goes into one; every better one is built round the one before it.
// or: a second way to make it, for who has none of that. `make` first uses the first way.
// wide: how far it shines when you put it down, m. lead: how far a light out of it goes before you, m (null: all the way).
export const LANTERNS = {
  paper: { name: ['Paper lantern', '纸灯笼'], color: '#f4e3c0', wide: 4.5, lead: 35, of: { stones: { reed: 2, quartz: 1 } }, or: { crystals: 2 }, note: ['Reed for the paper, quartz for the light.', '芦苇做纸，石英发光。'] },
  jade: { name: ['Jade lantern', '玉灯笼'], color: '#6fc79b', wide: 6, lead: 70, of: { lanterns: { paper: 1 }, stones: { jade: 2 } }, note: ['Jade stays cool and gives a calm light.', '玉摸起来凉凉的，光也很安静。'] },
  gold: { name: ['Golden lantern', '金灯笼'], color: '#f0b23c', wide: 8, lead: 140, of: { lanterns: { jade: 1 }, stones: { amber: 2 } }, note: ['Light through amber has the color of gold.', '光透过琥珀，就成了金色。'] },
  sky: { name: ['Sky lantern', '天灯'], color: '#9aa6ff', wide: 11, lead: null, of: { lanterns: { gold: 1 }, stones: { star: 2 } }, note: ['Sky iron knows the way in the dark.', '天铁在黑暗中也认得路。'] },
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

// ------------------------------------------------------------------------------------------------ lanterns that stand somewhere
// p.lamps = [{ id, kind, land, at: [x, y, z] }]: yours, and they stay where you put them until you pick them up again.
// The phone and the server both use these three: o: { bag, lamps } -> { bag, lamps, id, back } (new ones; back: the kind that came back) or a word why not.
export const LAMPS = 6, MOST_LAMPS = 99; // one more than six, and the one that stood there longest comes back to your bag
const isAt = at => Array.isArray(at) && at.length === 3 && at.every(v => Number.isFinite(v) && Math.abs(v) < 2000);
const put = (bag, kind, n) => ({ ...bag, lanterns: { ...bag.lanterns, [kind]: (bag.lanterns[kind] | 0) + n } });
export function setLamp({ bag, lamps = [] }, { lantern, land, at }) {
  if (!Object.hasOwn(LANTERNS, lantern) || typeof land !== 'string' || !isAt(at)) return 'bad';
  if ((bag.lanterns[lantern] | 0) < 1) return 'no_lantern';
  let o = { bag: put(bag, lantern, -1), lamps, back: null }, n = 1;
  if (lamps.length >= LAMPS) { o = takeLamp(o, lamps[0].id); if (typeof o === 'string') return o; }
  while (o.lamps.some(l => l.id === 'l' + n)) n++;
  return { ...o, id: 'l' + n, lamps: [...o.lamps, { id: 'l' + n, kind: lantern, land, at: at.map(v => Math.round(v * 100) / 100) }] };
}
export function takeLamp({ bag, lamps = [] }, id) {
  const l = lamps.find(l => l.id === id);
  if (!l) return 'gone';
  if ((bag.lanterns[l.kind] | 0) >= MOST_LAMPS) return 'full'; // then it stays where it is
  return { bag: put(bag, l.kind, 1), lamps: lamps.filter(q => q !== l), id, back: l.kind };
}
export const leadLamp = ({ bag }, lantern) => (!Object.hasOwn(LANTERNS, lantern) ? 'bad' : (bag.lanterns[lantern] | 0) < 1 ? 'no_lantern' : { bag: put(bag, lantern, -1) }); // its light flies out and is gone

// ------------------------------------------------------------------------------------------------ elders
// Each zone has one home that belongs to an elder: always the same one, so you can learn where. Now and then he is there, for a
// quarter of an hour, the same for everybody. Twice as large, grown, stronger than anybody around, and he does not run away.
export const ELDER = { every: 48 * MIN, stays: 15 * MIN, chance: 0.5, above: 2, size: 2 }; // above: 2, not 5: with narrow bands five would be the animals of two areas further on
export function elderHome(area, homes) {
  const l = homes.filter(h => h.area === area && !h.near && !h.herd && h.kind !== 'air');
  return l.length ? l[hash('elder home', area) % l.length] : null;
}
export function eldersAt(ms, homes) { // like wildsAt, with elder: true
  const out = [];
  for (const area of new Set(homes.filter(h => !h.herd).map(h => h.area))) {
    const home = area === 'camp' ? null : elderHome(area, homes);
    if (!home) continue;
    const off = hash('elder off', area) % ELDER.every, n = Math.floor((ms - off) / ELDER.every), since = n * ELDER.every + off, seed = hash('elder', area, n), R = rng(seed);
    if (R() >= ELDER.chance || ms >= since + ELDER.stays) continue;
    const s = pick(R, SPECIES, s => (s.rarity === 'mythic' ? 0 : likes(s, area) * fit(home.kind, s.rig)));
    if (!s) continue;
    const until = since + ELDER.stays, tempers = Object.keys(TEMPERS);
    out.push({ id: `elder.${home.id}.${Math.floor(until / WINDOW)}`, home: home.id, slot: 0, area, species: s.id, stage: 1, level: Math.min(60, (bandOf(home.id) ?? LEVELS[area] ?? LEVELS.meadow)[1] + ELDER.above), temper: tempers[Math.floor(R() * tempers.length)], hue: pick(R, Object.keys(HUES), h => HUES[h].weight * (h === 'moon' ? 0 : 1)), seed, since, until, elder: true });
  }
  return out;
}
export const elderById = (id, ms, homes) => (typeof id === 'string' && id.startsWith('elder.') && (eldersAt(ms, homes).find(e => e.id === id) ?? eldersAt(ms - GRACE, homes).find(e => e.id === id))) || null;

// ------------------------------------------------------------------------------------------------ study pages
// Nine small stars for every kind, in any order and with no hurry. A page is one number: a bit for each star. Each star keeps its
// place in it for ever, also the ones that are no longer asked for (16: a fight you won).
export const STARS = [
  ['seen', ['Seen up close', '近距离看过']],
  ['day', ['Met by day', '白天遇见过']],
  ['night', ["Met at dusk or at night", '傍晚或夜里遇见过']],
  ['weather', ['Met in rain, mist or storm', '在雨、雾或暴风中遇见过']],
  ['strong', ['Saw its own talent', '见过它的本领']],
  ['caught', ['Became your friend', '成为你的伙伴']],
  ['fed', ['Gave it something to eat', '喂过它']],
  ['friend', ['Five hearts', '有五颗心']],
  ['grown', ['Grew up with you', '在你身边长大了']],
];
const INSTEAD = { strong: 'shown' }; // the same star without a fight. shown: a friend of this kind who fetched a stone of his own sort, or ate and is strong enough by now
const BIT = Object.fromEntries(['seen', 'day', 'night', 'weather', 'beaten', 'strong', 'caught', 'fed', 'friend', 'grown', 'helped', 'shown'].map((k, i) => [k, 1 << i])); BIT.big = 1 << 20; // big: no star, but the book knows that a grown one stood before you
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
