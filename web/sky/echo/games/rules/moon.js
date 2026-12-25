// SMALL GAMES, the rules of MOON CATCH: the moon lets small lights fall; you slide along the jetty with a basket. A star is worth more, an ink drop makes the row begin again.
import { rng } from '../../rules/rand.js';

export const COUNT = 46, WIDE = 3.6, RUN = 9.5, REACH = 0.95, STEP = 1 / 60, FALL = 2.3, LIGHT = 0, STAR = 1, INK = 2; // lights, how far you can go to each side, metres a second, how wide the basket is, seconds a drop is in the air
export function drops(seed, v = 0) {
  const R = rng(seed), l = []; let t = 2.8, x = 0; const go = Math.max(0.62, 0.95 - v * 0.08);
  for (let i = 0; i < COUNT; i++) { const dt = Math.max(go, 1.2 - i * 0.012), far = Math.min(4.4, RUN * dt * 0.6); let n = x + (R() * 2 - 1) * far; if (Math.abs(n) > WIDE - 0.2) n = x - (n - x) * 0.7; n = Math.max(-WIDE + 0.2, Math.min(WIDE - 0.2, n)); t += dt; l.push({ at: t, x: n, kind: i % 7 === 6 ? STAR : LIGHT }); if (i > 4 && R() < 0.26 + v * 0.07) { const q = n > 0 ? n - 2.6 - R() * 1.6 : n + 2.6 + R() * 1.6; if (Math.abs(q) <= WIDE) l.push({ at: t, x: q, kind: INK }); } x = n; }
  return l;
}
export const start = (seed, v = 0) => ({ game: 'moon', v, drops: drops(seed, v), t: 0, x: 0, i: 0, hits: [], row: 0, long: 0, points: 0, over: false });
export function step(g, want, dt = STEP) { // want: where the thumb would have you. -> [{ i, v: 'catch' | 'star' | 'ink' | 'gone' | 'by' }]
  if (g.over) return []; g.t += dt; const to = Math.max(-WIDE, Math.min(WIDE, Number.isFinite(want) ? want : g.x)), d = to - g.x, m = RUN * dt; g.x += Math.abs(d) < m ? d : Math.sign(d) * m; const out = [];
  while (g.i < g.drops.length && g.drops[g.i].at <= g.t) { const q = g.drops[g.i], hit = Math.abs(q.x - g.x) <= (q.kind === INK ? REACH * 0.7 : REACH), v = q.kind === INK ? (hit ? 'ink' : 'by') : hit ? (q.kind === STAR ? 'star' : 'catch') : 'gone'; g.hits.push(v); if (v === 'catch' || v === 'star') { g.row++; g.long = Math.max(g.long, g.row); g.points += (v === 'star' ? 4 : 1) + (g.row % 10 === 0 ? 5 : 0); } else if (v !== 'by') g.row = 0; out.push({ i: g.i++, v }); }
  if (g.i >= g.drops.length && g.t > g.drops.at(-1).at + 1) g.over = true; return out;
}
export const rival = seed => 42 + Math.floor(rng(seed ^ 0x51f)() * 18);
export const most = seed => drops(seed).reduce((s, q) => s + (q.kind === STAR ? 4 : q.kind === LIGHT ? 1 : 0), 0) + Math.floor(COUNT / 10) * 5;
