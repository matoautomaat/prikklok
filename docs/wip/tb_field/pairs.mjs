import { load, kit, mean, pc, med } from './load.mjs';
const sub = JSON.parse(process.argv[2] || '{}'), N = +process.argv[3] || 6, show = process.argv[4] === 'grid';
const L = await load(sub), { IDS, mk, P, fight } = kit(L), R = L.rng(3), seed = () => Math.floor(R() * 4e9);
const tot = Object.fromEntries(IDS.map(i => [i, []]));
for (const lv of [3, 6, 10, 16, 24]) {
  const W = {}, turns = [], st = { normal: 0, quick: 0, strong: 0 }, grid = {}; let n = 0, first = 0;
  for (const a of IDS) for (const b of IDS) for (let k = 0; k < N; k++) {
    const F = fight({ seed: seed(), mine: [mk(R, a, lv)], theirs: [mk(R, b, lv)], kind: 'trainer', skill: 'master' }, P.think, R), w = F.result.won ? 1 : 0;
    turns.push(F.log.length); (W[a] ??= []).push(w); (W[b] ??= []).push(1 - w); (grid[a + b] ??= []).push(w); n++; first += w; for (const c of F.log) st[c.style]++;
  }
  const s = st.normal + st.quick + st.strong;
  console.log(`L${lv} side0 ${pc(first / n)} turns ${med(turns)} n${pc(st.normal / s)} q${pc(st.quick / s)} s${pc(st.strong / s)} | ${IDS.map(i => { const v = mean(W[i]); tot[i].push(v); return i + ' ' + pc(v); }).join(' ')}`);
  if (show) for (const a of IDS) console.log('   ', a.padEnd(9), IDS.map(b => pc(mean(grid[a + b])).padStart(5)).join(''));
}
console.log('all'.padEnd(6), IDS.map(i => i + ' ' + pc(mean(tot[i]))).join(' '));
