// THE DEMON CASTLE: who stands where. Pure; the phone and the service work it out from the clock, so everybody meets the same demons.
//   YARDS   [{ id, land, x, y, z, half, level, role?, who?: [[species, props?], ...] }]   (keep_places.js) a flat place for a group; half: metres to each side
//   foesAt(ms, land) -> [foe]      who stands in the yards of that land now      foeById(id, ms) -> foe or null (also just after it changed)
//   packOf(id)       -> the yard a foe's id belongs to, or null                  payOf(foe) -> what it is worth, 1 is one ordinary animal
// A yard is taken again every 90 seconds, like the busy homes of the other lands (wilds.js): the id says which life it is, one reward a life.
// A foe is what a ticket of hunt.js needs; its yard goes along, so the fight knows the ground it is made for.
import { WINDOW, LIFE, GRACE } from './wilds.js';
import { BY_ID } from './species.js';
import { hash, rng } from './rand.js';
import { YARDS } from './keep_places.js';
import { BANDS, GROUP, GUARDS, groupFor } from './keep_groups.js'; // who stands where, and who comes later

export { YARDS, GROUP, BANDS, GUARDS };
const PAY = { wickimp: .15, wicktoller: .8, wicklamp: .6, wickwarden: .6, wickstilt: .6, halberdier: 1 };
export const payOf = w => (PAY[w.species] ?? .4) * (w.props ? 1.6 : 1);

const yard = id => YARDS.find(y => y.id === id) || null;
export const packOf = id => { const m = typeof id === 'string' && id.length < 60 && /^keep\.([a-z0-9_]+)\.\d\.\d+\.\d+$/.exec(id); return m ? yard(m[1]) : null; };
const RING = [[1, 0], [.7071, .7071], [0, 1], [-.7071, .7071], [-1, 0], [-.7071, -.7071], [0, -1], [.7071, -.7071]]; // eight directions as plain numbers: no sine here
function stand(y, ms) {
  const off = hash('keep', y.id) % WINDOW, n = Math.floor((ms - off) / WINDOW), life = Math.floor((ms - off - n * WINDOW) / LIFE), seed = hash('keep', y.id, n, life), R = rng(seed);
  const { who, late } = groupFor(y, R), turn = Math.floor(R() * 8), more = late ? late.who.reduce((n, q) => n + payOf({ species: Array.isArray(q) ? q[0] : q, props: Array.isArray(q) && q[1] }), 0) / who.length : 0; // who comes later has no reward of its own: those that stand here are worth it
  return who.map((q, k) => {
    const [species, props = null, statue = false] = Array.isArray(q) ? q : [q], r = k ? 1.7 + .5 * (k % 3) : 0, [dx, dz] = RING[(turn + k * 3) % 8]; // the strongest in the middle, the others loosely round it
    return { id: `keep.${y.id}.${k}.${life}.${n}`, home: y.id, slot: k, area: 'keep', species, family: BY_ID[species].family, stage: 0, level: y.level + (k ? 0 : 1), temper: 'proud', hue: 'plain', seed: seed + k, demon: true, pay: Math.round((payOf({ species, props }) + more) * 1000) / 1000, ...(props ? { props } : {}), ...(statue ? { statue } : {}),
      yard: { x: y.x, y: y.y, z: y.z, half: y.half, level: y.level, ...(late ? { late } : {}) }, at: { x: Math.round((y.x + dx * r) * 100) / 100, y: y.y, z: Math.round((y.z + dz * r) * 100) / 100 }, since: off + n * WINDOW + life * LIFE, until: off + n * WINDOW + (life + 1) * LIFE };
  });
}
export const foesAt = (ms, land) => YARDS.filter(y => y.land === land).flatMap(y => stand(y, ms));
export function foeById(id, ms) { const y = packOf(id); return y ? stand(y, ms).find(w => w.id === id) ?? stand(y, ms - GRACE).find(w => w.id === id) ?? null : null; }
