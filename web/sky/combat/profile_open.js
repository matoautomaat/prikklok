// A fight in the open world. Who the animals are, the seed and your strength come from the ticket of the service
// (echo/rules/hunt.js, readyHunt). Only where everybody stood when it began comes from the phone. The phone and the service put
// them down with this same function, so both begin on exactly the same spot, or not at all.
//   placeOpen(C, ticket, open) -> { start, enemies, clock }
//   open.along: beside a friend (echo/mates_along.js): every animal at your own level, and as many as he fights
//   open = { at, startled, door (the great door of the mountain is open: read in profile_replay.js), shut (the Horned Gate before Ashyoke is shut: the same), start: { x, y, z, yaw, vx, vz }, animals: [{ id, x, y, z, yaw }] }   the first animal is the one it began with
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { combatGround } from './profile_ground.js';
import { bad } from './profile_path.js';
import { poseCourse } from '../kit.js';
import { groupOf, partOf } from '../echo/rules/mood.js';
import { isFoe } from '../echo/rules/species.js';
import { PACK_MOST } from '../echo/rules/wilds.js'; // PACKS
import { HOMES } from '../echo/rules/tale_foes.js'; // who stands before a hidden princess lives nowhere else
import { yardAt } from './rt_peril.js'; // PERIL
import { guests } from './rt_guests.js'; // the demons' numbers, once they are loaded

export const TICKET = 180000; // so long a ticket is good, ms
export const REACH = { home: 16, first: 14, you: 10.5, echo: 3.5, speed: 8, lair: 24 };
// GIANT: where a giant fights from. The one of the lake floats before the bank; in a fight it is just inside the shore.
export const lairSpot = g => g.id === 'diepbek' ? { x: 32.5, y: g.stand.y, z: g.z, yaw: g.yaw } : { x: g.x, y: g.y, z: g.z, yaw: g.yaw };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const fine = (n, max = 640 /* the bull's yard lies 600 m east; what goes between two phones ends at 655 (net.js) */) => Number.isFinite(n) && Math.abs(n) <= max;
function position(p) {
  if (![p?.x, p?.y, p?.z, p?.yaw].every(n => fine(n))) bad();
  return { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
}
export const clockOf = at => at % 1440000 / 1000;

// BUSY: `life` of a wild animal says which visit it is (wilds.js). In a fight `life` says: a room of Lantern Deep; so it stays out, or all that makes a wild one harder is off.
// STORY FORM: `full` (its own level) and `need` are for the service only; `story` says that this fight is one below its own level.
export const fighter = ({ life: visit, full, need, ...who }) => who;

export function placeOpen(C, { animals, stats, land }, open) {
  if (!open || !Number.isSafeInteger(open.at) || !Array.isArray(open.animals) || !open.animals.length || open.animals.length > 8 || open.animals.length > (animals[0]?.herd > 1 ? PACK_MOST : 4) && !animals[0]?.demon) bad();
  const clock = clockOf(open.at);
  poseCourse(C, clock);
  const { floor, visible } = combatGround(C);
  const grounded = point => {
    const y = floor(point.x, point.z, point.y);
    if (!Number.isFinite(y) || Math.abs(y - point.y) > 1) bad('far');
    return { ...point, y };
  };
  const { vx = 0, vz = 0 } = open.start || {};
  if (!fine(vx, REACH.speed) || !fine(vz, REACH.speed) || Math.hypot(vx, vz) > REACH.speed + .001) bad();
  const start = { ...grounded(position(open.start)), vx, vz };
  const real = open.animals.filter(a => a?.id !== 'echo'), echo = open.animals.find(a => a?.id === 'echo');
  if (!real.length || real[0] !== open.animals[0] || new Set(real.map(a => a.id)).size !== real.length || echo && (real.length > 1 || open.animals.length > 2)) bad();
  const lead = animals.find(a => a.id === real[0].id);
  const beside = open.along === true && lead && !lead.boss && !lead.demon;
  if (!lead || !lead.boss && !lead.demon && !beside && real.length > (lead.herd || groupOf(stats.level, lead.area, land)) || echo && isFoe(lead.species)) bad();
  C.still = !!lead.boss; // BELLHART: no draught carries you off while a giant fights (places/bellwater.js); the land lets it blow again after it
  const startled = open.startled === true || undefined, enemies = [];
  if (lead.boss) { // GIANT: it lives in one place, and that is where it stands
    const g = C.guards?.find(q => q.id === lead.boss && q.giant), a = position(real[0]);
    if (!g || real.length > 1 || echo || distance(g, a) > 6) bad('far');
    const at = grounded(lairSpot(g));
    if (distance(start, at) > REACH.lair || !visible(start, at)) bad('far');
    if (lead.demon) return { start, enemies: [{ ...guests.strong(lead, lead.level), ...at, yard: { x: at.x, z: at.z }, yaw: Math.atan2(start.x - at.x, start.z - at.z) }], clock, keep: { at, half: g.half || 12, level: lead.level } }; // the demon castle: a lord in the middle of its court
    return { start, enemies: [{ ...fighter(lead), ...at, yard: yardAt(lead.boss, at, g.stand), yaw: Math.atan2(start.x - at.x, start.z - at.z) }], clock };
  }
  if (lead.demon) { // the demon castle: a group in its own yard (echo/rules/keep.js); the yard came with the ticket
    const Y = lead.yard, at = grounded({ x: Y.x, y: Y.y, z: Y.z }); if (echo || distance(start, at) > Y.half + REACH.you || !visible(start, at)) bad('far');
    for (const a of real) {
      const w = animals.find(q => q.id === a.id), p = w && grounded(position(a)); if (!w || !w.demon || w.home !== lead.home || distance(at, p) > Y.half + 2) bad();
      const { yard: _, at: __, ...who } = fighter(w); enemies.push({ ...guests.strong(who, w.level), ...p, ...(real.length > 1 ? { pack: real.length } : {}) });
    }
    return { start, enemies, clock, keep: { at, half: Y.half, level: Y.level, ...(Y.late ? { late: Y.late } : {}) } };
  }
  for (const a of real) {
    const w = animals.find(q => q.id === a.id), home = w && (C.homes.find(h => h.id === w.home) ?? HOMES[w.home]);
    if (!w || !home || w.home !== lead.home) bad();
    const at = grounded(position(a)), first = enemies[0] || at;
    if (distance(home, at) > REACH.home || distance(first, at) > REACH.first || !visible(first, at)) bad('far');
    if (at === first && (distance(start, at) > REACH.you || !visible(start, at))) bad('far');
    enemies.push({ ...fighter(w), ...at, ...(beside ? { level: partOf(stats.level, w.level), lives: w.level } : {}), startled, ...(real.length > 1 ? { pack: real.length, ...(beside && w.herd > 1 && { mates: true }) } : {}) });
  }
  if (echo) {
    const at = grounded(position(echo));
    if (distance(enemies[0], at) > REACH.echo || !visible(enemies[0], at)) bad('far');
    enemies.push({ ...at, id: 'echo', species: lead.species, level: beside ? partOf(stats.level, lead.level) : lead.level, family: lead.family, capturable: false, ...((lead.tale || lead.elder) && { tale: true }) }); // GAP: the Echo of one that stands firm stands firm too
  }
  return { start, enemies, clock, inside: C.homes.some(h => h.id === lead.home && h.area === 'haunt' && h.kind === 'wood') /* SIGHT: in a room of the haunted house */ };
}
// What a fight needs, made of the ticket and the beginning.
export function openSetup(C, ticket, open) {
  const { version, map, seed, stats, charge } = ticket; // no animal of yours stands in a fight, whatever the ticket says
  return { version, map, seed, stats, charge, companions: [], nonlethal: false, friends: true /* TOGETHER: rt_shared.js */, at: open?.at, ...placeOpen(C, ticket, open) };
}
