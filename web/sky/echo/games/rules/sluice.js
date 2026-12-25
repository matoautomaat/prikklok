// SMALL GAMES, the rules of TWIN SLUICES: lantern boats come down two streams. Each stream has a gate: it sends a boat to the outside (the sun pond) or to the
// middle (the moon pond). One tap turns the gate of that side. A boat goes the way the gate stands when it gets there.
import { rng } from '../../rules/rand.js';

export const COUNT = 32, RUN = 4.2, SUN = 0, MOON = 1; // boats, seconds from the bend to the gate, what a boat is (and which way a gate stands)
export function boats(seed, v = 0) {
  const R = rng(seed), l = [], last = [-9, -9]; let t = 3.4, side = 0;
  for (let i = 0; i < COUNT; i++) { if (R() < 0.62) side = 1 - side; let kind = R() < 0.5 ? SUN : MOON; const both = i > 10 && R() < 0.22 + v * 0.08; let at = both ? t : t + Math.max(0.78, 1.65 - i * 0.03 - v * 0.1) + R() * 0.25; if (both) side = 1 - l.at(-1).side; at = Math.max(at, last[side] + 1.0); last[side] = at; t = Math.max(t, at); const own = l.filter(b => b.side === side).slice(-2); if (own.length === 2 && own.every(b => b.kind === kind)) kind = 1 - kind; /* never three alike in one stream: the gates want a hand */ l.push({ at, side, kind }); }
  return l.sort((a, b) => a.at - b.at);
}
export const start = (seed, v = 0) => ({ game: 'sluice', v, boats: boats(seed, v), gate: [SUN, MOON], i: 0, hits: [], row: 0, long: 0, points: 0, over: false });
export function turn(g, side) { if (g.over || side !== 0 && side !== 1) return false; g.gate[side] = 1 - g.gate[side]; return true; }
export function step(g, t) { // -> the boats that went through a gate just now: [{ i, side, way, ok }]
  const out = []; while (g.i < g.boats.length && g.boats[g.i].at <= t) { const b = g.boats[g.i], way = g.gate[b.side], ok = way === b.kind; b.way = way; g.hits.push(ok); if (ok) { g.row++; g.long = Math.max(g.long, g.row); g.points += 2 + (g.row % 10 === 0 ? 5 : 0); } else g.row = 0; out.push({ i: g.i++, side: b.side, way, ok }); }
  if (g.i >= g.boats.length && t > g.boats.at(-1).at + 1.8) g.over = true; return out;
}
export const rival = seed => 44 + Math.floor(rng(seed ^ 0x51f)() * 18);
export const most = COUNT * 2 + Math.floor(COUNT / 10) * 5;
