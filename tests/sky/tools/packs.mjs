// Packs of two to five (combat/rt_herd.js): how hard is a pack of your own level for one careful player, for a careless one, and for two friends?
//   node tests/sky/tools/packs.mjs [--n fights for each kind] [--at 8,12,20,30] [--size 2,3,4,5] [--above 0] [--who good,normal,..] [--mates normal,careless or none] [--gear rarity] [--set best|plain] [--saved 1: whole ultimates you walk in with] [--great 57: which one] [--herd '{"blow":[..]}': try other numbers]
// The players are those of wild-lands.mjs. Programs, not people: a comparison, never a promise. Flat ground.
import { load, sum } from './wild-lands.mjs';
import { HERD } from '../../../web/sky/combat/rt_herd.js';
import { fileURLToPath } from 'node:url';
export const KINDS = ['bambas', 'vonkel', 'snippo', 'vliero', 'porsela', 'kwaki', 'trommo', 'oeli', 'mosso', 'lotil'];
export async function packs() {
  const R = await load();
  return (size, who, level, { n = 2, mates = false, above = 0, ...more } = {}) => sum(KINDS.flatMap(k => Array.from({ length: n }, (_, i) => R.fight(k, who, { level, above, group: size, herd: true, mates, seed: i * 31 + size, ...more }))));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; }, nums = s => s.split(',').map(Number), run = await packs(), n = +opt('--n', 3), above = +opt('--above', 0), who = opt('--who', 'good,normal,careless,clumsy,press').split(','), pals = opt('--mates', 'normal,careless').split(',').filter(k => k !== 'none'), gear = opt('--gear', null), set = opt('--set', null), more = { ...(gear != null && { gear: +gear }), ...(set && { set }), saved: +opt('--saved', 0), great: +opt('--great', 0) };
  Object.assign(HERD, JSON.parse(opt('--herd', '{}'))); const f = s => `${String(s.wins).padStart(3)}% ${String(s.sec).padStart(3)}s ${String(s.left).padStart(2)} left`;
  for (const level of nums(opt('--at', '8,12,20,30'))) for (const size of nums(opt('--size', '2,3,4,5')))
    console.log(`level ${level} pack ${size}: ` + who.map(w => w + ' ' + f(run(size, w, level, { n, above, ...more }))).join(' | ') + (pals.length ? ' || with a friend: ' + pals.map(w => w + ' ' + f(run(size, w, level, { n, above, mates: true, ...more }))).join(' | ') : ''));
}
