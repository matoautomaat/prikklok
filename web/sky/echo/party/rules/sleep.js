// SLEEPING NIAN: everybody steals steamed buns from under the nose of the beast, all at the same time: one tap, one bun. Every bun makes a little noise. Whoever takes the one
// that wakes it loses all buns of this round; the others keep theirs. Quiet for a while and it sinks back into sleep. Three rounds.
// s.k: round   s.f: 0 stealing, else steps left of the roar or the rest   s.m: the noise   s.l: how much it bears this time (nobody knows)   s.g: buns in your arms   s.w: steps left of this round   s.x: who woke it
import { HZ, base, rnd, between, emit, DT, min, max } from './kit.js';
export const secs = 46, hands = 'tap', AT = [[-3.5, 0.9], [3.5, 0.9], [-2.3, 3.2], [2.3, 3.2]], TIME = 11 * HZ, FULL = 100;
const calm = s => { s.m = 0; s.l = between(s, 62, 100); s.g.fill(0); s.w = TIME; s.f = 0; s.x = -1; };
export const start = (seed, n) => { const s = base(seed, n, secs, { k: 0, f: 0, m: 0, l: 90, w: TIME, x: -1, g: Array(n).fill(0) }); s.p.forEach((q, i) => { [q.x, q.z] = AT[i]; q.a = Math.atan2(-q.x, 1 - q.z); }); calm(s); return s; };
export function step(s, I) {
  for (let i = 0; i < s.n; i++) { const q = s.p[i]; if (q.c > 0) q.c--; if (q.h > 0) { q.h--; q.vx *= 0.93; q.vz *= 0.93; } else { q.vx = (AT[i][0] - q.x) * 5; q.vz = (AT[i][1] - q.z) * 5; } q.x += q.vx * DT; q.z += q.vz * DT; }
  if (s.f > 0) { if (--s.f === 0) { if (s.k >= 2) s.over = 1; else { s.k++; calm(s); emit(s, 'again'); } } return; }
  s.m = max(0, s.m - 0.13); if (--s.w <= 0) { bank(s, -1); emit(s, 'safe'); s.f = 40; return; }
  for (let i = 0; i < s.n; i++) if (I[i].tap && !s.p[i].c) { s.p[i].c = 6; s.g[i]++; s.m += between(s, 4.2, 7.6) * (4 / (s.n + 0.6)) ** 0.6; emit(s, 'bun', i, s.p[i].x, s.p[i].z);
    if (s.m > s.l) { s.x = i; bank(s, i); const q = s.p[i], l = Math.hypot(q.x, q.z + 1); q.h = 46; q.vx = q.x / l * 7; q.vz = (q.z + 1) / l * 5; emit(s, 'roar', i, q.x, q.z); s.f = 78; return; } }
}
function bank(s, but) { s.g.forEach((v, i) => { if (i !== but) s.pts[i] += v; }); }
export function bot(s, i) { // brave or careful, another one every round; the noisier the beast, the longer it waits, but not always
  const m = s.b[i]; if (s.f || s.p[i].c) return {}; if (m[2] !== s.k + 1) { m[2] = s.k + 1; m[0] = between(s, 52, 118); m[1] = between(s, 0.045, 0.085); } const u = min(1, s.m / m[0]); return { tap: rnd(s) < m[1] * (1 - u * u) + 0.002 };
}
