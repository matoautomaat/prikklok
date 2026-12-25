// SMALL GAMES, the rules of BELL SKIP: ripples of water run toward you on a beat; hop over each one as it reaches your feet.
// Times are in seconds from the first beat. The same seed gives the same water.
import { rng } from '../../rules/rand.js';

export const BEAT = 0.62, LEAD = 2.6, COUNT = 34, FINE = 0.085, GOOD = 0.19, HOP = 0.4, SPEED = 6.4; // seconds a beat, before the first ripple, ripples, seconds beside the beat, how long a hop lasts, metres a second
const PHRASES = [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [1.5, 1.5, 1], [2, 2], [1, 2, 1]];
export function ripples(seed) { // when each reaches your feet. The first eight are even, so that you can hear and see the beat
  const R = rng(seed), l = [0]; let p = [1, 1, 1, 1, 2, 1, 1]; while (l.length < COUNT) { if (!p.length) p = PHRASES[Math.floor(R() * (l.length > 14 ? 6 : 3))].slice(); l.push(l[l.length - 1] + p.shift()); }
  return l.map(b => LEAD + b * BEAT);
}
export const start = (seed, seats = 1) => ({ game: 'bell', seats, at: ripples(seed), i: 0, hits: [], row: 0, long: 0, points: 0, hop: -9, over: false });
// what lies closest to this hop: 'fine' | 'good' | 'early' | 'late' | null when no water is near
export function hop(s, t) {
  if (s.over || t - s.hop < 0.22) return null; s.hop = t; const d = t - s.at[s.i]; if (s.i >= s.at.length) return null;
  if (d < -GOOD - 0.14) return null; // much too soon: just a hop, the ripple can still be taken
  const a = Math.abs(d), v = a <= FINE ? 'fine' : a <= GOOD ? 'good' : d < 0 ? 'early' : 'late'; done(s, v); return v;
}
function done(s, v) { s.hits.push(v); s.i++; if (v === 'fine' || v === 'good') { s.row++; s.long = Math.max(s.long, s.row); s.points += (v === 'fine' ? 3 : 2) + (s.row % 10 === 0 ? 5 : 0); } else s.row = 0; }
export function step(s, t) { // a ripple that went by without a hop: wet feet, nothing worse. -> 'wet' or null
  if (s.over) return null; if (s.i >= s.at.length) { if (t > s.at[s.at.length - 1] + 0.9) s.over = true; return null; }
  if (t > s.at[s.i] + GOOD + 0.02) { done(s, 'wet'); return 'wet'; } return null;
}
export const shown = s => (s.i >= s.at.length ? [] : [s.i, s.i + 1].filter(i => i < s.at.length)); // only the next two: the third comes when the first has gone by
export const rival = seed => 58 + Math.floor(rng(seed ^ 0x51f)() * 26); // the points of somebody who is quite good
export const most = COUNT * 3 + Math.floor(COUNT / 10) * 5;
