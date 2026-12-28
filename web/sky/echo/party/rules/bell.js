// BELL SKIP: two fat beasts turn one long rope, everybody stands in it side by side. One finger: jump.
// Every turn you jump gives 1, exactly in time gives 2, the golden turn gives 3 more. Tripped: you sit out one turn, nothing else. The beasts slow down and speed up to fool you.
// s.a: how far the rope is round, 0..1 (at 0 it is at your feet)   s.v: how much of a round in one step   s.k: which turn   s.g: 1 when this turn is golden
// s.j[i]: steps still in the air   s.o[i]: turns to sit out   s.l[i]: turns in a row
import { base, rnd, between, emit, left } from './kit.js';
export const AIR = 16, X = [-3.75, -1.25, 1.25, 3.75], FEET = 0.95;
export const secs = 35, hands = 'tap';
export const high = (s, i, back = 0) => { const k = (s.j[i] + back) / AIR; return k > 0 && k < 1 ? 7.2 * k * (1 - k) : 0; };
export const place = (n, i) => (n === 4 ? X[i] : (i - (n - 1) / 2) * 2.5);
export function start(seed, n) { const s = base(seed, n, secs, { a: 0.02, v: 1 / 54, k: 0, g: 0, j: Array(n).fill(0), o: Array(n).fill(0), l: Array(n).fill(0) }); s.p.forEach((p, i) => { p.x = place(n, i); p.z = 0; p.a = 0; }); return s; }
export function step(s, I) {
  for (let i = 0; i < s.n; i++) {
    const p = s.p[i]; if (p.h > 0) p.h--; if (s.j[i] > 0) s.j[i]--;
    if (I[i].tap && !s.j[i] && !s.o[i]) { s.j[i] = AIR; emit(s, 'jump', i, p.x, 0); }
  }
  const was = s.a; s.a += s.v;
  if (was < 0.5 && s.a >= 0.5) { // overhead: from here on it has the speed with which it comes down. That can be seen half a round long
    const u = 1 - left(s) / secs, slow = 48 - 20 * u, d = rnd(s), k = s.k < 3 ? 1 : d < 0.16 ? 1.45 : d < 0.36 ? 0.78 : 1; s.v = 1 / Math.max(23, slow * k); s.g = s.k > 2 && rnd(s) < 0.17 ? 1 : 0; if (s.g) emit(s, 'shine', -1, 0, 0);
  }
  if (s.a >= 1) {
    s.a -= 1; s.k++; let all = true;
    for (let i = 0; i < s.n; i++) {
      const p = s.p[i]; if (s.o[i] > 0) { s.o[i]--; all = false; continue; }
      if (high(s, i) < FEET) { s.o[i] = 1; s.l[i] = 0; p.h = 24; s.j[i] = 0; all = false; emit(s, 'trip', i, p.x, 0); continue; }
      const top = Math.abs(s.j[i] - AIR / 2) <= 2; s.l[i]++; s.pts[i] += (top ? 2 : 1) + (s.g ? 3 : 0); emit(s, s.g ? 'gold' : top ? 'fine' : 'over', i, p.x, 0);
    }
    emit(s, all ? 'whip' : 'pass', -1, 0, 0); s.g = 0;
  }
  if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) { // looks when the rope will be there, and is wrong by a step or three; a sudden change fools it more
  const m = s.b[i]; if (m[0] !== s.k + 1 && s.a > 0.5) { m[0] = s.k + 1; const wrong = s.v > 1 / 30 ? 6.4 : 5; m[1] = AIR / 2 + 3.5 + between(s, -wrong, wrong) + (rnd(s) < 0.15 ? between(s, -8, 8) : 0); m[2] = 1; }
  const tap = m[2] === 1 && s.a > 0.5 && (1 - s.a) / s.v <= m[1]; if (tap) m[2] = 0; return { x: 0, y: 0, tap };
}
