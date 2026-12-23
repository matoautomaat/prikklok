// loads the rules with some constants changed:  await load({ TEMPO: 20, 'STRONG': 1.4 }, { move: { mosso.. } })
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
const D = '/home/user/prikklok-turtle/web/sky/echo/rules/';
export async function load(sub = {}, edit = null) {
  const to = new URL(`./tmp/${process.pid}_${Math.floor(performance.now())}/`, import.meta.url).pathname; mkdirSync(to, { recursive: true });
  for (const f of readdirSync(D)) { if (!['field.js', 'moves.js', 'species.js', 'grow.js', 'rand.js'].includes(f)) continue; let s = readFileSync(D + f, 'utf8'); if (f === 'field.js') for (const k in sub) { const r = new RegExp(`\\b${k} = [-\\d.]+`); if (!r.test(s)) throw new Error(k); s = s.replace(r, `${k} = ${sub[k]}`); } writeFileSync(to + f, s); }
  const field = await import(to + 'field.js'), moves = await import(to + 'moves.js'), sp = await import(to + 'species.js'), rand = await import(to + 'rand.js');
  if (edit) edit({ ...field, ...moves, ...sp });
  return { ...field, ...moves, ...sp, ...rand };
}
export const mean = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), pc = x => (100 * x).toFixed(0) + '%', pickOf = (R, l) => l[Math.floor(R() * l.length)];
export const med = l => { l = l.slice().sort((a, b) => a - b); return `${l[l.length * .1 | 0]}/${l[l.length >> 1]}/${l[l.length * .9 | 0]}`; };
export function kit(L) {
  const T = Object.keys(L.TEMPERS), IDS = L.SPECIES.map(s => s.id);
  const mk = (R, species, level, more = {}) => ({ id: species, species, stage: level >= 12 ? 1 : 0, level, temper: T[Math.floor(R() * 5)], hue: 'plain', ...more });
  const score = (F, c) => { const p = F.preview(c.move, c.style); return (p.lo + p.hi) / 2 * p.hit; };
  const P = {
    think: F => F.advice(),
    random: (F, R) => { const l = F.choices(), m = l.filter(c => c.move); return m.length ? pickOf(R, m) : pickOf(R, l); },
    hits: (F, R) => { if (F.need === 'change') return pickOf(R, F.choices()); const l = F.choices().filter(c => c.move && c.style === 'normal'); return l.reduce((a, b) => (score(F, b) > score(F, a) ? b : a)); },
    style: st => (F, R) => { if (F.need === 'change') return F.advice(); const l = F.choices().filter(c => c.move), q = l.filter(c => c.style === st), Q = q.length ? q : l; return Q.reduce((a, b) => (score(F, b) > score(F, a) ? b : a)); },
    one: id => F => { if (F.need === 'change') return F.advice(); const l = F.choices().filter(c => c.move === id); return l.find(c => c.style === 'normal') ?? l[0] ?? F.advice(); },
  };
  function fight(o, player, R) { const F = L.createField(o); let n = 0; while (!F.done) { const c = player(F, R); if (!c || !F.act(c)) throw new Error('no choice ' + JSON.stringify(c) + F.need); if (++n > 300) throw new Error('endless'); } return F; }
  return { T, IDS, mk, P, fight };
}
