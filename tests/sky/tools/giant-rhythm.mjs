// The rhythm of a giant: how much of a fight it strikes, stands and walks, for each part of the fight. Whole fights by the scripted players of hunt-giants.mjs.
//   node tests/sky/tools/giant-rhythm.mjs <giant> [--n fights each] [--who good,normal,careless] [--first 1000: other fights] [--rules <folder like web/sky/>]
// strikes: it winds up or strikes (and the short gaps inside a pattern) · stands: open, breathing · walks: everything else · rest: seconds between two patterns
import { pathToFileURL, fileURLToPath } from 'node:url';
import { load, ALL } from './hunt-giants.mjs';
export function measure(R, id, kind, n, more = {}) {
  const P = [1, 2, 3].map(() => ({ strikes: 0, stands: 0, walks: 0, all: 0, far: 0, moved: 0, rests: [], longest: 0 })), l = [];
  for (let i = 0; i < n; i++) {
    let was = null, gap = 0, row = 0;
    l.push(R.fight(id, kind, { seed: i + 1 + (more.first || 0), live: true, ...more, watch(F) {
      const e = F.primary, q = P[e.phase - 1], busy = !!(e.cue || e.string); q.all++;
      if (busy) q.strikes++; else if (e.open > 0) q.stands++; else q.walks++;
      if (busy) { if (gap > 6) q.rests.push(gap / 60); gap = 0; row++; q.longest = Math.max(q.longest, row); } else { gap++; row = 0; }
      const d = Math.hypot(e.x - F.player.x, e.z - F.player.z); if (d > 7) q.far++; if (was && !busy) q.moved += Math.hypot(e.x - was.x, e.z - was.z); was = { x: e.x, z: e.z };
    } }));
  }
  return { l, P };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; }, n = +opt('--n', 20), first = +opt('--first', 0), who = opt('--who', 'good,normal,careless').split(','), from = opt('--rules', null), list = args.filter(a => !a.startsWith('-'));
  const R = await load(from ? pathToFileURL(from + '/').href : undefined), pc = (a, b) => String(Math.round(100 * a / Math.max(1, b))).padStart(3);
  for (const id of list.length ? list : ALL) for (const kind of who) {
    const { l, P } = measure(R, id, kind, n, { first }), w = l.filter(q => q.result === 'win'), mid = a => (a = [...a].sort((x, y) => x - y))[a.length >> 1] || 0, mean = f => l.reduce((a, q) => a + f(q), 0) / n;
    console.log(id.padEnd(10), kind.padEnd(8), 'wins', pc(w.length, n) + '%', 'won in', mid(w.map(q => q.seconds)).toFixed(0).padStart(3) + 's', 'left', pc(w.reduce((a, q) => a + q.left, 0), w.length) + '%', 'lost at', mid(l.filter(q => q.result !== 'win').map(q => q.seconds)).toFixed(0).padStart(3) + 's',
      P.filter(q => q.all).map((q, i) => ` | ${i + 1}: strikes ${pc(q.strikes, q.all)} stands ${pc(q.stands, q.all)} walks ${pc(q.walks, q.all)} rest ${mid(q.rests).toFixed(1)}s row ${(q.longest / 60).toFixed(0)}s far ${pc(q.far, q.all)}`).join(''), ' hits', Object.entries(l.reduce((a, q) => { for (const [k, v] of Object.entries(q.hits)) a[k] = (a[k] || 0) + v / n; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', '), ' phase s', [0, 1, 2].map(i => mean(q => q.phase[i] / 60).toFixed(0)).join('/'));
  }
}
