// the real trainers against a believable party: levels a bit under the hard one of that temple
import { load, kit, mean, pc, med } from './load.mjs';
import { TRAINERS, trainerTeam } from '/home/user/prikklok-turtle/web/sky/echo/rules/temples.js';
const L = await load(), { IDS, mk, P, fight } = kit(L), R = L.rng(5), seed = () => Math.floor(R() * 4e9), N = 150;
console.log('trainer'.padEnd(14), 'theirs'.padEnd(18), 'party', '  hits  think  random   (same level as their best; then one lower for hits)');
for (const t of TRAINERS) { const top = Math.max(...t.team.map(c => c[2])), n = Math.min(6, t.team.length + 1), size = t.area === 'meadow' && t.rank === 'easy' ? 2 : n, res = [];
  for (const [p, d] of [['hits', 0], ['think', 0], ['random', 0], ['hits', -2], ['think', -2]]) { const w = [], c = []; for (let k = 0; k < N; k++) { const F = fight({ seed: seed(), mine: L.shuffle(R, IDS).slice(0, size).map((s, i) => mk(R, s, Math.max(1, top + d - (i > 2 ? 1 : 0)))), theirs: trainerTeam(t), kind: 'trainer', skill: t.skill }, P[p], R); w.push(+F.result.won); c.push(F.log.length); } res.push(`${p}${d || ''} ${pc(mean(w))}`.padEnd(14)); if (p === 'think' && !d) res.push('(' + med(c) + ')'); }
  console.log(t.id.padEnd(14), t.team.map(c => c[2] + (c[4] ? 'E' : '')).join(',').padEnd(18), size, res.join(' ')); }
