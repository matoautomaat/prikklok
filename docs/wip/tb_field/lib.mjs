export * from '/home/user/prikklok-turtle/web/sky/echo/rules/field.js';
export * from '/home/user/prikklok-turtle/web/sky/echo/rules/moves.js';
import { createField } from '/home/user/prikklok-turtle/web/sky/echo/rules/field.js';
import { SPECIES, BY_ID, FAMILIES, TEMPERS } from '/home/user/prikklok-turtle/web/sky/echo/rules/species.js';
import { rng, shuffle } from '/home/user/prikklok-turtle/web/sky/echo/rules/rand.js';
export { SPECIES, BY_ID, FAMILIES, rng, shuffle };
export const IDS = SPECIES.map(s => s.id), T = Object.keys(TEMPERS), mean = l => l.reduce((a, b) => a + b, 0) / (l.length || 1);
export const mk = (R, species, level, more = {}) => ({ id: species, species, stage: level >= 12 ? 1 : 0, level, temper: T[Math.floor(R() * 5)], hue: 'plain', ...more });
export const pickOf = (R, l) => l[Math.floor(R() * l.length)];
// players
export const P = {
  think: F => F.advice(),
  random: (F, R) => { const l = F.choices(), m = l.filter(c => c.move); return m.length ? pickOf(R, m) : pickOf(R, l); },
  strongest: (F, R) => { if (F.need === 'change') return F.advice(); const l = F.choices().filter(c => c.move && c.style === 'normal'); return l.reduce((a, b) => (F.preview(b.move).hi > F.preview(a.move).hi ? b : a)); },
  style: st => (F, R) => { if (F.need === 'change') return F.advice(); const l = F.choices().filter(c => c.move), q = l.filter(c => c.style === st); const L = q.length ? q : l; return L.reduce((a, b) => (score(F, b) > score(F, a) ? b : a)); },
  one: id => (F, R) => { if (F.need === 'change') return F.advice(); const l = F.choices().filter(c => c.move === id && c.style === 'normal'); return l[0] ?? F.advice(); },
};
const score = (F, c) => { const p = F.preview(c.move, c.style); return (p.lo + p.hi) / 2 * p.hit; };
export function fight(o, player, R) { const F = createField(o); let n = 0; while (!F.done) { const c = player(F, R); if (!c || !F.act(c)) throw new Error('no choice ' + JSON.stringify(c) + F.need); if (++n > 300) throw new Error('endless'); } return F; }
