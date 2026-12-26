// THE DEMON CASTLE: who stands where. Pure; the phone and the service work it out from the clock, so everybody meets the same demons.
//   YARDS   [{ id, land, x, y, z, half, level, role?, who?: [[species, props?], ...] }]   (keep_places.js) a flat place for a group; half: metres to each side
//   foesAt(ms, land) -> [foe]      who stands in the yards of that land now      foeById(id, ms) -> foe or null (also just after it changed)
//   armOf(level, foes) -> the level you fight them at
//   packOf(id)       -> the yard a foe's id belongs to, or null                  payOf(foe) -> what it is worth, 1 is one ordinary animal
// A yard is taken again every 90 seconds, like the busy homes of the other lands (wilds.js): the id says which life it is, one reward a life.
// A foe is what a ticket of hunt.js needs; its yard goes along, so the fight knows the ground it is made for.
import { WINDOW, LIFE, GRACE } from './wilds.js';
import { BY_ID } from './species.js';
import { hash, rng } from './rand.js';
import { YARDS } from './keep_places.js';

export const GROUP = 8;
export { YARDS };
// deeper: from which level. The first ones are easy to read, the later ones ask you to choose whom to strike first
export const BANDS = [
  { from: 0, packs: [['wickimp', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wickblister', 'wickimp', 'wickimp', 'wickimp'], ['wickcantor', 'wickimp', 'wickimp', 'wickimp']] },
  { from: 40, packs: [['wickslag', 'wickcantor', 'wickimp', 'wickimp'], ['wickblister', 'wickblister', 'wickimp', 'wickimp', 'wickimp'], ['wickslag', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wickpurse', 'wickimp', 'wickimp', 'wickimp']] },
  { from: 44, packs: [['wicktoller', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wicklamp', 'wickimp', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wickwarden', 'wickcantor', 'wickimp', 'wickimp'], ['wickkite', 'wickslag', 'wickimp']] },
  { from: 48, packs: [['wicktwin', 'wickkite', 'wickimp', 'wickimp', 'wickimp'], ['wickwarden', 'wicklamp', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wicktoller', 'wickblister', 'wickcantor', 'wickimp', 'wickimp'], [['wickslag', ['smoulder']], 'wickimp', 'wickimp', 'wickimp', 'wickimp']] },
];
// one strong one holds a small slab alone
export const GUARDS = [['wicktoller'], ['wickwarden'], [['wickslag', ['smoulder']]]];
const PAY = { wickimp: .15, wicktoller: .8, wicklamp: .6, wickwarden: .6 };
export const payOf = w => (PAY[w.species] ?? .4) * (w.props ? 1.6 : 1);

// Whoever comes to the castle fights at the level of who stands there, and in the first courts a little above it: no wall (combat/rt_gap.js), everybody can
// begin, and how far you get is how well you play. Who is higher already stays so. What you win is counted from your own level (hunt.js).
const LEAD = [[40, 4], [43, 3], [46, 2], [49, 1]]; // up to that level: so many above it
export const armOf = (level, foes) => { const top = Math.max(...foes.map(w => w.level)); return Math.max(level, top + (LEAD.find(q => top <= q[0] + 1)?.[1] ?? 0)); };

const yard = id => YARDS.find(y => y.id === id) || null;
export const packOf = id => { const m = typeof id === 'string' && id.length < 60 && /^keep\.([a-z0-9_]+)\.\d\.\d+\.\d+$/.exec(id); return m ? yard(m[1]) : null; };
const RING = [[1, 0], [.7071, .7071], [0, 1], [-.7071, .7071], [-1, 0], [-.7071, -.7071], [0, -1], [.7071, -.7071]]; // eight directions as plain numbers: no sine here
function stand(y, ms) {
  const off = hash('keep', y.id) % WINDOW, n = Math.floor((ms - off) / WINDOW), life = Math.floor((ms - off - n * WINDOW) / LIFE), seed = hash('keep', y.id, n, life), R = rng(seed);
  const band = [...BANDS].reverse().find(b => y.level >= b.from), one = y.role === 'guard' ? GUARDS : band.packs, who = (y.who || one[Math.floor(R() * one.length)]).slice(0, GROUP), turn = Math.floor(R() * 8);
  return who.map((q, k) => {
    const [species, props = null] = Array.isArray(q) ? q : [q], r = k ? 1.7 + .5 * (k % 3) : 0, [dx, dz] = RING[(turn + k * 3) % 8]; // the strongest in the middle, the others loosely round it
    return { id: `keep.${y.id}.${k}.${life}.${n}`, home: y.id, slot: k, area: 'keep', species, family: BY_ID[species].family, stage: 0, level: y.level + (k ? 0 : 1), temper: 'proud', hue: 'plain', seed: seed + k, demon: true, pay: payOf({ species, props }), ...(props ? { props } : {}),
      yard: { x: y.x, y: y.y, z: y.z, half: y.half, level: y.level }, at: { x: Math.round((y.x + dx * r) * 100) / 100, y: y.y, z: Math.round((y.z + dz * r) * 100) / 100 }, since: off + n * WINDOW + life * LIFE, until: off + n * WINDOW + (life + 1) * LIFE };
  });
}
export const foesAt = (ms, land) => YARDS.filter(y => y.land === land).flatMap(y => stand(y, ms));
export function foeById(id, ms) { const y = packOf(id); return y ? stand(y, ms).find(w => w.id === id) ?? stand(y, ms - GRACE).find(w => w.id === id) ?? null : null; }
