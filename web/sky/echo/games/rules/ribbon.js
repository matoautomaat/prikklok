// SMALL GAMES, the rules of RIBBON RUN: you run on a wide silk ribbon with three lanes. Run through the bells, go round the drums. There is always a way through,
// and it is never more than one lane further.
import { rng } from '../../rules/rand.js';

export const COUNT = 60, SPEED = 9; // rows, metres a second
export function rows(seed, v = 0) {
  const R = rng(seed), l = []; let t = 2.6, way = 1, stay = 2;
  for (let i = 0; i < COUNT; i++) { if (stay-- <= 0) { way = way === 1 ? (R() < 0.5 ? 0 : 2) : 1; stay = 1 + Math.floor(R() * 2); } const wall = [0, 0, 0]; for (let k = 0; k < 3; k++) if (k !== way && i > 2 && R() < Math.min(0.75, 0.25 + i * 0.012 + v * 0.1)) wall[k] = 1; l.push({ at: t, bell: way, wall }); t += Math.max(0.52, 0.86 - i * 0.006 - v * 0.04); }
  return l;
}
export const start = (seed, v = 0) => ({ game: 'ribbon', v, rows: rows(seed, v), lane: 1, i: 0, hits: [], row: 0, long: 0, points: 0, over: false });
export function move(g, d) { if (g.over || d !== 1 && d !== -1) return false; const n = Math.max(0, Math.min(2, g.lane + d)); if (n === g.lane) return false; g.lane = n; return true; }
export function step(g, t) { // -> what you ran into: 'bell' | 'bump' | 'by' (nothing), or null
  if (g.over) return null; if (g.i >= g.rows.length) { if (t > g.rows.at(-1).at + 1) g.over = true; return null; } const r = g.rows[g.i]; if (r.at > t) return null; const v = r.wall[g.lane] ? 'bump' : r.bell === g.lane ? 'bell' : 'by'; g.i++; g.hits.push(v);
  if (v === 'bell') { g.row++; g.long = Math.max(g.long, g.row); g.points += 1 + (g.row % 10 === 0 ? 5 : 0); } else if (v === 'bump') g.row = 0; return v;
}
export const rival = seed => 46 + Math.floor(rng(seed ^ 0x51f)() * 20);
export const most = COUNT + Math.floor(COUNT / 10) * 5;
