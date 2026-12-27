// Does a won fight in the haunted house ever end unwon because an animal lost its way behind a door? The real rooms, walking and rules, no browser.
//   node tests/sky/tools/lost-fights.mjs [--n 200 fights in each room] [--rooms vault,jars] [--walk | --leave] [--level 45] [--list]
// The player stands where they stand and strikes whatever comes; with --walk they run a few metres off now and then, with --leave they run away for good after three seconds. A program plays, not a person.
import '../../../web/sky/combat/rules.js'; // first: the files of the fight need each other in this order
import { makeCourse } from '../../../web/sky/places/haunt.js';
import { combatGround } from '../../../web/sky/combat/profile_ground.js';
import { fightPath, HUNT_VERSION } from '../../../web/sky/combat/profile_path.js';
import { load } from './wild-lands.mjs';
import { ROOMS, KINDS } from './house.mjs';
import { fileURLToPath } from 'node:url';

let longest = 0; const roll = s => () => (s = s * 16807 % 2147483647) / 2147483647, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export async function rooms() {
  const R = await load(), C = makeCourse(); C.late?.(); const { floor, visible } = combatGround(C), stands = (x, y, z) => { const f = floor(x, z, y); return Math.abs(f - y) < .4 ? f : null; };
  return function fight(room, { seed = 1, size = 3, level = 45, foes: low = 21, species = KINDS[seed % KINDS.length], walk = false, leave = false, most = 90, each = null } = {}) {
    const H = C.homes.find(h => h.id === 'hn_' + room), rand = roll(seed * 7919 + 13), r = (a, b) => a + (b - a) * rand(), foes = []; let me = null;
    for (let i = 0; foes.length < size && i < 400; i++) { const a = r(0, 6.283), d = r(0, H.r + .8), x = H.x + Math.sin(a) * d, z = H.z + Math.cos(a) * d, y = stands(x, H.y, z); if (y === null || foes.some(q => far(q, { x, z }) < .9) || foes[0] && !visible(foes[0], { x, y, z })) continue; foes.push({ ...R.real(species, low, seed + i), id: 'w' + foes.length, home: H.id, x, y, z, yaw: 0, pack: size, herd: size, ...(!foes.length && { chief: true }) }); }
    for (let i = 0; !me && i < 800; i++) { const a = r(0, 6.283), d = r(1.6, 3), x = foes[0].x + Math.sin(a) * d, z = foes[0].z + Math.cos(a) * d, y = stands(x, H.y, z); if (y !== null && visible({ x, y, z }, foes[0])) me = { x, y, z }; } if (!me || foes.length < size) return null;
    const path = fightPath(C, { version: HUNT_VERSION, map: C.seed, start: { ...me, yaw: Math.atan2(foes[0].x - me.x, foes[0].z - me.z), vx: 0, vz: 0 }, clock: 100, enemies: foes, stats: R.stats(level), seed: seed * 31 + 7, inside: true }), { F } = path;
    if (!F.enemies.some(e => F.visible(e, F.player))) return null; // a fight begins only when one of them sees you
    let next = 0, go = null, till = 0, blind = 0, was = new Map(), jumps = 0;
    while (!F.result && F.t < most) {
      const I = { x: 0, z: 0 }; if (F.t > next) { next = F.t + r(.3, .6); I.attack = true; if (walk && F.t > till && rand() < .12) { go = r(0, 6.283); till = F.t + r(.4, 1.1); } } if (leave && F.t > 3) { I.attack = false; if (F.t > till) { till = F.t + 1.5; let b = -1; for (let k = 0; k < 16; k++) { const w = k * .3927, q = path.F.player; let m = 0; for (let v = .4; v < 7; v += .4) { const o = { x: q.x + Math.sin(w) * v, z: q.z + Math.cos(w) * v }, y = floor(o.x, o.z, q.y); if (Math.abs(y - q.y) > .5 || !visible(q, { ...o, y })) break; m = v; } const u = Math.min(...F.enemies.filter(e => e.hp > 0).map(e => far(e, { x: q.x + Math.sin(w) * m, z: q.z + Math.cos(w) * m }))); if (u > b) { b = u; go = w; } } } }
      if (go !== null && F.t < till) { I.x = Math.sin(go); I.z = Math.cos(go); } else go = null;
      path.advance(I); blind = Math.max(blind, F.blind || 0); for (const e of F.enemies) { const q = was.get(e); if (q && e.hp > 0 && far(q, e) > .6) jumps++; was.set(e, { x: e.x, z: e.z }); } for (const e of F.enemies) longest = Math.max(longest, e.trod?.path.length || 0); each?.(F);
    }
    const down = F.enemies.filter(e => e.hp <= 0).length; return { seed, species, result: F.result || 'time', t: +F.t.toFixed(1), down, blind: +blind.toFixed(1), jumps, at: F.enemies.filter(e => e.hp > 0).map(e => [e.x, e.z].map(v => +v.toFixed(1))) };
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; }, fight = await rooms(), n = +opt('--n', 200), sum = { fights: 0, unwon: 0 };
  for (const room of opt('--rooms', ROOMS.join(',')).split(',')) { const l = []; for (let i = 1; i <= n; i++) { const q = fight(room, { seed: i, size: 2 + i % 2, walk: A.includes('--walk'), leave: A.includes('--leave'), level: +opt('--level', 45) }); if (q) l.push(q); } const c = k => l.filter(q => q.result === k).length, lost = l.filter(q => q.result === 'escape' && q.blind > 8.9); sum.fights += l.length; sum.unwon += lost.length;
    console.log(room.padEnd(10), 'fights', l.length, '| won', c('win'), '| lost', c('lose'), '| ended unseen', lost.length, '| ended otherwise', c('escape') - lost.length, '| no end', c('time'), '| longest unseen', Math.max(...l.map(q => q.blind)), 's | mean', (l.reduce((a, q) => a + q.t, 0) / l.length).toFixed(1), 's | placed back', l.reduce((a, q) => a + q.jumps, 0)); if (A.includes('--list')) for (const q of lost) console.log('   ', JSON.stringify(q)); }
  console.log('ALL', JSON.stringify(sum), 'longest path', longest);
}
