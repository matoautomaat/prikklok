// THE DEMON CASTLE: who stands where. Pure; the phone and the service work it out from the clock, so everybody meets the same demons.
//   YARDS   [{ id, land, x, y, z, half, level, who?: [[species, props?], ...] }]   a flat place for a group; half: metres to each side. The ground team fills it
//   foesAt(ms, land) -> [foe]      who stands in the yards of that land now      foeById(id, ms) -> foe or null (also just after it changed)
//   packOf(id)       -> the yard a foe's id belongs to, or null                  payOf(foe) -> what it is worth, 1 is one ordinary animal
// A yard is taken again every 90 seconds, like the busy homes of the other lands (wilds.js): the id says which life it is, one reward a life.
// A foe is what a ticket of hunt.js needs; its yard goes along, so the fight knows the ground it is made for.
import { WINDOW, LIFE, GRACE } from './wilds.js';
import { BY_ID } from './species.js';
import { hash, rng } from './rand.js';

export const GROUP = 8;
export const YARDS = []; // until the castle stands
// deeper: from which level. The first ones are easy to read, the later ones ask you to choose whom to strike first
export const BANDS = [
  { from: 0, packs: [['wickimp', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wickblister', 'wickimp', 'wickimp', 'wickimp'], ['wickcantor', 'wickimp', 'wickimp', 'wickimp']] },
  { from: 24, packs: [['wickslag', 'wickcantor', 'wickimp', 'wickimp'], ['wickblister', 'wickblister', 'wickimp', 'wickimp', 'wickimp'], ['wickslag', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wickpurse', 'wickimp', 'wickimp', 'wickimp']] },
  { from: 30, packs: [['wicktoller', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wicklamp', 'wickimp', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wickwarden', 'wickcantor', 'wickimp', 'wickimp'], ['wickkite', 'wickslag', 'wickimp']] },
  { from: 36, packs: [['wicktwin', 'wickkite', 'wickimp', 'wickimp', 'wickimp'], ['wickwarden', 'wicklamp', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wicktoller', 'wickblister', 'wickcantor', 'wickimp', 'wickimp'], [['wickslag', ['smoulder']], 'wickimp', 'wickimp', 'wickimp', 'wickimp']] },
];
const PAY = { wickimp: .15, wicktoller: .8, wicklamp: .6, wickwarden: .6 };
export const payOf = w => (PAY[w.species] ?? .4) * (w.props ? 1.6 : 1);

const yard = id => YARDS.find(y => y.id === id) || null;
export const packOf = id => { const m = typeof id === 'string' && id.length < 60 && /^keep\.([a-z0-9_]+)\.\d\.\d+\.\d+$/.exec(id); return m ? yard(m[1]) : null; };
function stand(y, ms) {
  const off = hash('keep', y.id) % WINDOW, n = Math.floor((ms - off) / WINDOW), life = Math.floor((ms - off - n * WINDOW) / LIFE), seed = hash('keep', y.id, n, life), R = rng(seed);
  const band = [...BANDS].reverse().find(b => y.level >= b.from), who = (y.who || band.packs[Math.floor(R() * band.packs.length)]).slice(0, GROUP), turn = R() * 6.28;
  return who.map((q, k) => {
    const [species, props = null] = Array.isArray(q) ? q : [q], r = k ? 1.7 + .5 * (k % 3) : 0, a = turn + k * 2.39996; // the strongest in the middle, the others loosely round it
    return { id: `keep.${y.id}.${k}.${life}.${n}`, home: y.id, slot: k, area: 'keep', species, family: BY_ID[species].family, stage: 0, level: y.level + (k ? 0 : 1), temper: 'proud', hue: 'plain', seed: seed + k, demon: true, pay: payOf({ species, props }), ...(props ? { props } : {}),
      yard: { x: y.x, y: y.y, z: y.z, half: y.half, level: y.level }, at: { x: Math.round((y.x + Math.sin(a) * r) * 100) / 100, y: y.y, z: Math.round((y.z + Math.cos(a) * r) * 100) / 100 }, since: off + n * WINDOW + life * LIFE, until: off + n * WINDOW + (life + 1) * LIFE };
  });
}
export const foesAt = (ms, land) => YARDS.filter(y => y.land === land).flatMap(y => stand(y, ms));
export function foeById(id, ms) { const y = packOf(id); return y ? stand(y, ms).find(w => w.id === id) ?? stand(y, ms - GRACE).find(w => w.id === id) ?? null : null; }
