// THE DEMON CASTLE: which group stands on a yard, and what more comes. Only words and numbers, imports nothing: the phone and the service both read it.
//   groupFor(yard, R) -> { who: [[species, props?, statue?], ...], late?: { how, who: [...], left, after } }      R: dice of that life of the yard
// who     stands there. The first in the middle, a level above the others. statue: it seems to be one, it wakes in the fight (combat/rt_late.js)
// late    comes in the middle of the fight: when only `left` of the others stand, or after `after` seconds. how:
//         lava  they climb over the edge out of the lava · drop  they let themselves fall from above · gate  a door of iron opens and they run out
// Never more than GROUP together, those who still come counted along; and never more than ROOM on their feet at once (combat/rt_late.js).
// A yard may say more itself (keep_places.js): who: [...] (always these), band: a level to choose from, how: which way in fits there (its edge is lava, has a wall ...)
export const GROUP = 8;
// which ways in there are at a yard: only what is really there. door, perch: on which side of it they stand (x, z), a side where no road goes. A yard's own words go before these
export const WAYS = {
  dc1: { how: ['lava', 'drop'], perch: [0, 1] }, dc2: { how: ['gate', 'lava', 'drop'], door: [0, -1], perch: [0, 1] }, dc3: { how: ['lava'] }, dc4: { how: ['gate', 'lava', 'drop'], door: [0, 1], perch: [0, -1] },
  dc6: { how: ['gate', 'lava', 'drop'], door: [-1, 0], perch: [0, 1] }, dc7: { how: ['gate', 'lava', 'drop'], door: [-1, 0], perch: [0, 1] }, dc8: { how: ['gate', 'lava', 'drop'], door: [1, 0], perch: [-1, 0] },
  dc9: { how: ['gate', 'lava', 'drop'], door: [0, -1], perch: [-1, 0] }, dc10: { how: ['gate', 'lava', 'drop'], door: [-1, 0], perch: [0, 1] },
  dc5: { how: ['drop'] }, dc11: { how: ['drop'] }, dc12: { how: ['drop'], perch: [-1, 0] }, // dc5 and dc11 lie in the keep: there they fall from the dark above
};
export const wayOf = y => ({ ...WAYS[y.id], ...(y.how ? { how: y.how } : {}), ...(y.door ? { door: y.door } : {}), ...(y.perch ? { perch: y.perch } : {}) });
const imps = n => Array.from({ length: n }, () => 'wickimp'), late = (how, who, left = 1, after = 14) => ({ how, who, left, after }), stone = (id, props = null) => [id, props, true];
// from which level. Every step teaches one thing more: first who to strike first, then who comes behind you, then both
export const BANDS = [
  { from: 0, packs: [{ who: imps(5) }, { who: ['wickblister', ...imps(3)] }, { who: ['wickcantor', ...imps(3)] }, { who: imps(3), late: late('lava', imps(2)) }] },
  { from: 11, packs: [{ who: ['wickslag', 'wickcantor', ...imps(2)] }, { who: ['wickblister', 'wickblister', ...imps(3)] }, { who: ['wickpurse', ...imps(3)] }, { who: imps(3), late: late('gate', ['wickblister', ...imps(2)]) }, { who: ['wickcantor', ...imps(2)], late: late('drop', ['wickslag']) }] },
  { from: 15, packs: [{ who: ['wickcrawl', ...imps(3)] }, { who: ['wickslag', ...imps(2)], late: late('lava', ['wickcrawl']) }, { who: [stone('wickwarden'), 'wickcantor', ...imps(2)] }, { who: ['wickblister', ...imps(3)], late: late('gate', ['wickslag', 'wickimp']) }] },
  { from: 20, packs: [{ who: ['wicktoller', ...imps(4)] }, { who: ['wicklamp', ...imps(4)] }, { who: ['wickwarden', 'wickcantor', ...imps(2)], late: late('drop', ['wickkite']) }, { who: ['wickstilt', ...imps(3)] }, { who: ['wickcrawl', 'wickimp', 'wickimp'], late: late('lava', ['wickcrawl', 'wickimp']) }, { who: [stone('wicktoller'), 'wickslag', ...imps(2)] }] },
  { from: 26, packs: [{ who: ['wickstilt', 'wickcantor', ...imps(2)], late: late('gate', imps(3)) }, { who: ['wickkite', 'wickslag', 'wickimp'], late: late('lava', ['wickcrawl', 'wickimp']) }, { who: [stone('wickwarden'), 'wicktwin', ...imps(2)] }, { who: ['wicktwin', 'wickblister', ...imps(2)], late: late('drop', ['wickkite']) }] },
  { from: 32, packs: [{ who: ['wicktwin', 'wickkite', ...imps(3)] }, { who: ['wickstilt', 'wickcrawl', ...imps(2)], late: late('lava', ['wickcrawl', 'wickimp']) }, { who: [stone('wicktoller'), 'wickblister', 'wickcantor', ...imps(2)] }, { who: [['wickslag', ['smoulder']], ...imps(3)], late: late('gate', ['wicktwin', 'wickimp']) }, { who: ['wickwarden', 'wicklamp', ...imps(3)], late: late('drop', ['wickkite']) }, { who: ['halberdier', 'wickcantor', 'wickimp'], late: late('gate', imps(3)) }] },
  { from: 38, packs: [{ who: ['wickstilt', 'wicktwin', ...imps(2)], late: late('drop', ['wickkite', 'wickkite']) }, { who: ['halberdier', 'wickcantor', ...imps(2)], late: late('gate', ['wickblister', ...imps(2)]) }, { who: [['wickcrawl', ['smoulder']], 'wickcrawl', 'wickimp'], late: late('lava', ['wickcrawl', 'wickimp', 'wickimp']) }, { who: [stone('halberdier'), 'wickstilt', 'wickimp', 'wickimp'] }] },
];
// one strong one holds a small slab; now and then it only seems to be a statue. It is alone for a few seconds, then its company comes (alone it was too easy: 9 of 10 careless ones won)
const helps = (how, ...who) => late(how, who, 0, 5);
export const GUARDS = [
  { from: 0, packs: [{ who: ['wicktoller'] }, { who: ['wickwarden'] }, { who: [['wickslag', ['smoulder']]] }, { who: [stone('wicktoller')] }] },
  { from: 15, packs: [{ who: ['wicktoller'], late: helps('lava', 'wickcantor', ...imps(2)) }, { who: [stone('wickwarden')], late: helps('lava', 'wickcrawl', 'wickimp') }, { who: [['wickslag', ['smoulder']]], late: helps('lava', 'wickcantor', ...imps(2)) }, { who: ['wickstilt'], late: helps('lava', ...imps(3)) }, { who: ['halberdier'], late: helps('lava', 'wickcantor', ...imps(2)) }] },
  { from: 20, packs: [{ who: ['wickstilt'], late: helps('lava', ...imps(3)) }, { who: [stone('wickwarden')], late: helps('lava', 'wickcrawl', 'wickimp') }, { who: ['halberdier'], late: helps('lava', 'wickcantor', ...imps(2)) }] },
  { from: 32, packs: [{ who: ['halberdier'], late: helps('drop', 'wickkite', ...imps(2)) }, { who: [stone('halberdier')], late: helps('drop', 'wickcantor', ...imps(2)) }, { who: [['wickstilt', ['smoulder']]], late: helps('drop', 'wickkite', 'wickimp') }] },
];
const bandOf = (list, level) => { let best = list[0]; for (const b of list) if (level >= b.from) best = b; return best; };
export function groupFor(y, R) {
  const all = bandOf(y.role === 'guard' ? GUARDS : BANDS, y.band ?? y.level).packs, way = wayOf(y), l = way.how ? all.filter(p => !p.late || way.how.includes(p.late.how)) : all, k = Math.floor(R() * l.length), p = y.who ? { who: y.who, late: y.late } : l[k];
  const who = p.who.slice(0, GROUP), more = p.late ? p.late.who.slice(0, GROUP - who.length) : [];
  return more.length ? { who, late: { ...p.late, who: more, ...(way.door ? { door: way.door } : {}) } } : { who };
}
