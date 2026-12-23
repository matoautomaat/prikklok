// players with a habit of their own: do they get to the crown, and how often do they lose on the way?   node odd.mjs [hours]
import { pace } from './pace.mjs';
const H = +(process.argv[2] ?? 6);
for (const [n, c, o] of [['clever', 0.95, {}], ['usual', 0.5, {}], ['asleep', 0.1, {}], ['one friend only', 0.6, { solo: 1 }], ['never catches', 0.6, { nocatch: true }]]) for (const s of [1, 2]) {
  const r = await pace(s, H, c, o), hard = r.log.filter(l => /hard/.test(l)); console.log(n.padEnd(16), s, ['meadow', 'grove', 'falls', 'ember', 'crags', 'moon', 'crown'].map(z => { const l = hard.filter(x => x.includes(z)), w = l.find(x => x.includes('won')); return `${z} ${w ? w.trim().split(' ')[0] : '-'}m ${l.length}x`; }).join(' | '), ` lost ${r.cnt.lost} of ${r.cnt.fights}, level ${r.lvl.toFixed(1)}`); }
