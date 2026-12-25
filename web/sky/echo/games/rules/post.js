// SMALL GAMES, the rules of SKY POST: you hang under a balloon that drifts on by itself, and let letters fall on the lit rings below. The mark on the ground
// shows where a letter would come down now; the wind pushes it to and fro. s: metres along the way, t: seconds. The same seed gives the same way.
import { rng } from '../../rules/rand.js';

export const V = 6.5, COUNT = 18, FALL = 0.8, FINE = 0.8, GOOD = 1.9, AHEAD = 7, FAR = 34; // metres a second, rings, how long a letter falls, metres beside the middle, how far before you it lands, how far the first ring is
const KIND = [{ wind: 1.2, sway: 0 }, { wind: 1.9, sway: 0.9 }, { wind: 2.6, sway: 1.5 }];
export function rings(seed, v = 0) { const R = rng(seed), l = []; let s = FAR; for (let i = 0; i < COUNT; i++) { l.push({ s, side: Math.round((R() * 2 - 1) * 26) / 10, sway: i > 3 ? KIND[v % 3].sway * (0.6 + R() * 0.4) : 0, turn: R() * 6 }); s += V * (2.1 + R() * 0.9 - i * 0.02); } return l; }
export const start = (seed, v = 0) => ({ game: 'post', v, rings: rings(seed, v), gust: rng(seed ^ 0x3c1)() * 6, i: 0, hits: [], row: 0, long: 0, points: 0, last: -9, over: false });
export const wind = (g, t) => KIND[g.v % 3].wind * Math.min(1, t / 6) * Math.sin(t * 0.8 + g.gust);
export const aim = (g, t) => V * t + AHEAD + wind(g, t);
export const spot = (g, i, t) => g.rings[i].s + g.rings[i].sway * Math.sin(t * 1.1 + g.rings[i].turn);
function done(g, v) { g.hits.push(v); g.i++; if (v === 'fine' || v === 'good') { g.row++; g.long = Math.max(g.long, g.row); g.points += (v === 'fine' ? 3 : 2) + (g.row % 10 === 0 ? 5 : 0); } else g.row = 0; }
// -> { v: 'fine' | 'good' | 'early' | 'late', i, s } or null: no ring is near yet, the letter stays in your bag
export function drop(g, t) { if (g.over || t - g.last < 0.35 || g.i >= g.rings.length) return null; const i = g.i, s = aim(g, t), d = s - spot(g, i, t), a = Math.abs(d); if (d < -5) return null; g.last = t; const v = a <= FINE ? 'fine' : a <= GOOD ? 'good' : d < 0 ? 'early' : 'late'; done(g, v); return { v, i, s }; }
export function step(g, t) { if (g.over) return null; if (g.i >= g.rings.length) { if (t > g.last + 1.6 && V * t > g.rings.at(-1).s - AHEAD) g.over = true; return null; } if (aim(g, t) > spot(g, g.i, t) + GOOD + 0.6) { g.last = t; done(g, 'miss'); return 'miss'; } return null; }
export const rival = seed => 28 + Math.floor(rng(seed ^ 0x51f)() * 14);
export const most = COUNT * 3 + Math.floor(COUNT / 10) * 5;
