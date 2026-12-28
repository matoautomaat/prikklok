// How hard is the demon castle for a good, an ordinary and a careless player? The same three as in hunt-giants.mjs, on the real ground of the castle, with the
// ticket of the service (who fights alone has more strength and life).   One command:
//   node tests/sky/tools/keep-people.mjs [all | dc1,knell,...] [--n fights each] [--above -1,0,3] [--gear 0..6] [--first seed] [--who normal] [--saved 3: ultimates you walk in with]
// Two together: everybody fights his own part with his own ticket (echo/mates_along.js, mates_pack.js), so each has exactly this chance; there is no other number.
// Programs, not people. A comparison, never a promise.
import { pathToFileURL } from 'node:url';
import '../../../web/sky/combat/rt_keep.js';
import { aloneStats, giantFor } from '../../../web/sky/echo/rules/hunt.js';
import { foesAt, YARDS } from '../../../web/sky/echo/rules/keep.js';
import { COURTS } from '../../../web/sky/echo/rules/keep_places.js';
import { openSetup } from '../../../web/sky/combat/profile_open.js';
import { fightPath } from '../../../web/sky/combat/profile_path.js';
import { HUNT_VERSION } from '../../../web/sky/combat/profile_version.js';
import { makeCourse } from '../../../web/sky/places/castle.js';
import { load, WHO } from './hunt-giants.mjs';

const T0 = 1.8e12, C = makeCourse(), R = await load();
export const PLACES = [...YARDS, ...COURTS];
export function fight(id, who, { seed = 1, above = 0, gear = 2, watch = null, saved = 0 } = {}) {
  const q = PLACES.find(o => o.id === id), lord = COURTS.includes(q), at = T0 + seed * 90000 + 40000, foes = lord ? [giantFor({ lair: { id, at }, giants: {} }, id, at, {})] : foesAt(at, 'castle').filter(f => f.home === id); if (!foes.length) return null;
  const given = fightPath(C, openSetup(C, { version: HUNT_VERSION, map: C.seed, seed: 5 + seed * 7919, land: 'castle', animals: foes, stats: aloneStats(R.stats(q.level + above, gear)) }, { at, start: q.stand || { x: q.x + q.half - 1, y: q.y, z: q.z, yaw: -Math.PI / 2 }, animals: foes.map(f => ({ id: f.id, ...(lord ? { x: q.x, y: q.y, z: q.z, yaw: q.yaw } : { ...f.at, yaw: 0 }) })) }));
  return { ...R.fight('nian', who, { seed, given, watch, saved }), first: foes[0].species, many: foes.length };
}
export function many(id, who, n, { first = 0, ...o } = {}) {
  const l = Array.from({ length: n }, (_, i) => fight(id, who, { ...o, seed: first + i + 1 })).filter(Boolean), won = l.filter(r => r.result === 'win'), mid = k => won.map(r => r[k]).sort((a, b) => a - b)[won.length >> 1] || 0;
  return { share: Math.round(100 * won.length / l.length), seconds: Math.round(mid('seconds')), left: Math.round(100 * mid('left')), open: l.filter(r => !['win', 'lose'].includes(r.result)).length, l };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const flag = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, ids = !process.argv[2] || process.argv[2] === 'all' || process.argv[2].startsWith('--') ? PLACES.map(q => q.id) : process.argv[2].split(',');
  for (const id of ids) for (const above of String(flag('above', '0')).split(',').map(Number)) {
    const line = String(flag('who', Object.keys(WHO).reverse().join())).split(',').map(who => { const r = many(id, who, +flag('n', 40), { above, gear: +flag('gear', 2), first: +flag('first', 0), saved: +flag('saved', 0) }); return `${who} ${String(r.share).padStart(3)}% ${String(r.seconds).padStart(3)}s left ${String(r.left).padStart(3)}%${r.open ? ' open ' + r.open : ''}`; });
    console.log(`${id.padEnd(8)} level ${String(PLACES.find(q => q.id === id).level).padEnd(2)} you ${above < 0 ? '' : '+'}${above}  ${line.join('   ')}`);
  }
}
