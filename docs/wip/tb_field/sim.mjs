import * as L from './lib.mjs';
const { P, mk, fight, rng, IDS, mean, BY_ID, FAMILIES } = L, N = +process.argv[2] || 1500, R = rng(7);
const pc = x => (100 * x).toFixed(0) + '%', seed = () => Math.floor(R() * 4e9);
const med = l => { l.sort((a, b) => a - b); return `${l[l.length * .1 | 0]} / ${l[l.length >> 1]} / ${l[l.length * .9 | 0]}`; };
// 1. one on one, thinking against master, all pairs
for (const lv of [3, 6, 10, 16, 24]) {
  const w = {}, turns = [], use = {}, styles = { normal: 0, quick: 0, strong: 0 }; let all = 0, win = 0, brk = 0;
  for (let n = 0; n < N; n++) {
    const a = L.pickOf(R, IDS), b = L.pickOf(R, IDS), F = fight({ seed: seed(), mine: [mk(R, a, lv)], theirs: [mk(R, b, lv)], kind: 'trainer', skill: 'master' }, P.think, R);
    turns.push(F.log.length); all++; win += F.result.won;
    for (const [s, won] of [[a, F.result.won], [b, !F.result.won]]) { w[s] ??= [0, 0]; w[s][0] += won; w[s][1]++; }
    for (const c of F.log) { use[c.move] = (use[c.move] || 0) + 1; styles[c.style]++; if (c.move === 'breathe') brk++; }
  }
  const tot = styles.normal + styles.quick + styles.strong;
  console.log(`L${lv} won ${pc(win / all)} turns ${med(turns)} styles n${pc(styles.normal / tot)} q${pc(styles.quick / tot)} s${pc(styles.strong / tot)}`);
  console.log('  ', IDS.map(i => `${i} ${pc(w[i][0] / w[i][1])}`).join('  '));
  console.log('  ', Object.entries(use).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pc(v / tot)}`).join(' '));
}
