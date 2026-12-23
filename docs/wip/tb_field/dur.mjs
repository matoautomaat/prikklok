import { load, kit, mean, pc, med } from './load.mjs';
const sub = JSON.parse(process.argv[2] || '{}'), lv = +process.argv[3] || 6, N = 10;
const L = await load(sub), { IDS, mk, P, fight } = kit(L), R = L.rng(3), seed = () => Math.floor(R() * 4e9);
console.log(''.padEnd(9), IDS.map(b => b.slice(0, 6).padStart(8)).join(''));
for (const a of IDS) console.log(a.padEnd(9), IDS.map(b => { const t = [], w = []; for (let k = 0; k < N; k++) { const F = fight({ seed: seed(), mine: [mk(R, a, lv)], theirs: [mk(R, b, lv)], kind: 'trainer', skill: 'master' }, P.think, R); t.push(F.log.length); w.push(+F.result.won); } return `${mean(t).toFixed(1)}/${(mean(w) * 100).toFixed(0)}`.padStart(8); }).join(''), L.movesOf({ species: a, level: lv }).join(' '));
