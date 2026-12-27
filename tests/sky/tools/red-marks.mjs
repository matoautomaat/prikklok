// How often does a wild animal put a red mark on the floor, how many different ones does it have, and how often does it strike without one?
//   node tests/sky/tools/red-marks.mjs [fights for each kind] [--rules <folder like web/sky/>] [--levels 5,10,20,40] [--group 3] [--who normal]
// Per minute of fighting, all animals of that fight together. Programs play, not people.
import { pathToFileURL } from 'node:url';
import { rules, HERE } from './hunt-grid.mjs';
import { hunt } from './hunt-people.mjs';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1]; };
const from = opt('--rules', null), levels = opt('--levels', '5,10,20,40').split(',').map(Number), group = +opt('--group', 0), kind = opt('--who', 'normal'), n = +a[0] || 6, R = await rules(from ? pathToFileURL(from + '/').href : HERE);
console.log('species    red/min  different  plain/min  first red at s  most red at once');
const all = [];
for (const species of R.species) {
  const T = { t: 0, red: 0, plain: 0, ids: new Set(), first: [], most: 0 };
  for (const level of levels) for (let i = 1; i <= n; i++) {
    const seen = new Set(); let first = 0;
    const r = hunt(R, { species, kind, hero: level, foe: level, seed: i, echo: false, group, gear: 0, log: F => {
      let now = 0; for (const e of F.enemies) { const q = e.cue; if (!q) continue; if (!q.plain) now++; if (seen.has(q)) continue; seen.add(q); if (q.plain) T.plain++; else { T.red++; T.ids.add(q.id); first ||= F.t; } } T.most = Math.max(T.most, now);
    } });
    T.t += r.seconds; if (first) T.first.push(first);
  }
  const o = [T.red * 60 / T.t, T.ids.size, T.plain * 60 / T.t, T.first.reduce((x, y) => x + y, 0) / (T.first.length || 1), T.most]; all.push(o);
  console.log(species.padEnd(10), o.map((v, i) => v.toFixed(i === 1 || i === 4 ? 0 : 1).padStart(8)).join(' '), ' ', [...T.ids].join(' '));
}
console.log('mean'.padEnd(10), [0, 1, 2, 3, 4].map(i => (all.reduce((s, o) => s + o[i], 0) / all.length).toFixed(1).padStart(8)).join(' '));
