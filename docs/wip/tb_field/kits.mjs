// what is a move worth? every kind with four of its eight at random, both sides clever: how much more often it wins with this one
import { load, kit, mean, pc, pickOf } from './load.mjs';
const sub = JSON.parse(process.argv[2] || '{}'), N = +process.argv[3] || 6000, L = await load(sub), { IDS, mk, P, fight } = kit(L), R = L.rng(5), seed = () => Math.floor(R() * 4e9);
const W = {}, used = {}, S = {};
const some = () => { const id = pickOf(R, IDS), lv = 23; let m; do m = L.shuffle(R, L.learnsOf(id).map(l => l.move)).slice(0, 4); while (!m.some(x => L.MOVES[x].power >= 40)); return mk(R, id, lv, { moves: m }); };
for (let k = 0; k < N; k++) { const a = some(), b = some(), F = fight({ seed: seed(), mine: [a], theirs: [b], kind: 'trainer', skill: 'master' }, P.think, R), w = +F.result.won; for (const [c, v] of [[a, w], [b, 1 - w]]) { (S[c.species] ??= []).push(v); for (const m of c.moves) (W[c.species + '.' + m] ??= []).push(v); } for (const c of F.log) used[c.move] = (used[c.move] || 0) + 1; }
const by = {}; for (const k in W) { const [s, m] = k.split('.'); (by[m] ??= []).push([mean(W[k]) - mean(S[s]), s]); }
console.log(Object.entries(by).map(([m, l]) => [m, mean(l.map(x => x[0])), l]).sort((a, b) => b[1] - a[1]).map(([m, v, l]) => `${m.padEnd(12)} ${(v * 100).toFixed(0).padStart(4)}  used ${String(used[m] ?? 0).padStart(5)}  ${l.map(([x, s]) => `${s} ${(x * 100).toFixed(0)}`).join(', ')}`).join('\n'));
console.log(IDS.map(i => i + ' ' + pc(mean(S[i]))).join(' '));
