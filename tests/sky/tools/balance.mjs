// The whole balance in one table: one animal and groups of three and five, at, under and above your level, three kinds of player.
//   node tests/sky/tools/balance.mjs [n for each of ten kinds: 4] [levels 5,14,22,24,40] [levels above -5,0,5] [sizes 1,3,5] [players good,normal,careless] [--rules <folder like web/sky/>] [--loose] [--herd '{"high":.5}']
// For each player: fights won, seconds, life left of who won, and the hardest single blow as a share of a whole life. --loose: three that only happen to stand together (rules from before the packs have only these).
// Programs on flat ground, not people: a comparison, never a promise.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './wild-lands.mjs';
const A = process.argv.slice(2), opt = n => { const i = A.indexOf('--' + n); return i < 0 ? null : A[i + 1]; }, W = pathToFileURL(path.resolve(opt('rules') || new URL('../../../web/sky', import.meta.url).pathname) + '/').href, R = await load(W), loose = A.includes('--loose'), first = A.findIndex(q => q.startsWith('--'));
const [n = '4', lv = '5,14,22,24,40', ab = '-5,0,5', sz = '1,3,5', wh = 'good,normal,careless'] = first < 0 ? A : A.slice(0, first), num = s => s.split(',').map(Number), pc = v => String(Math.round(100 * v)).padStart(3);
if (opt('herd')) Object.assign((await import(W + 'combat/rt_herd.js')).HERD, JSON.parse(opt('herd')));
const KINDS = ['bambas', 'vonkel', 'snippo', 'vliero', 'porsela', 'kwaki', 'trommo', 'oeli', 'mosso', 'lotil'];
for (const level of num(lv)) for (const above of num(ab)) for (const size of num(sz)) {
  if (level + above < 1 || loose && size > 4) continue; const row = [];
  for (const who of wh.split(',')) { const l = KINDS.flatMap(k => Array.from({ length: +n }, (_, i) => R.fight(k, who, { level, above, group: size, herd: size > 1 && !loose, seed: i * 31 + size, echo: size === 1 }))), w = l.filter(f => f.result === 'win'), mean = (l, f) => l.reduce((a, q) => a + f(q), 0) / (l.length || 1);
    row.push(`${pc(w.length / l.length)}% ${pc(mean(l, f => f.seconds) / 100)}s ${pc(mean(w, f => f.left))} max${pc(Math.max(...l.map(f => f.most)))}`); }
  console.log(`lv ${level} ${above >= 0 ? '+' : ''}${above} x${size}  ` + row.join('  |  ')); }
