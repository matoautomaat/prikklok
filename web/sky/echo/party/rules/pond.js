// LOTUS BUMP: everybody floats in a bubble on a leaf that shrinks. Push the others into the pond. Three lives; who still has the most at the end wins.
// s.p[i].w: 0 on the leaf, > 0 in the water (steps until he is back), -1 out of lives.  s.p[i].g: steps that nobody can push him.  s.R: how large the leaf is
import { DT, HZ, base, rnd, between, emit, walk, toward, nearest, hypot, max, min } from './kit.js';
export const secs = 40, hands = 'stick', BIG = 6, SMALL = 2.7, BODY = 1.05;
export const start = (seed, n) => { const s = base(seed, n, secs, { R: BIG, o: 0 }); for (const q of s.p) { q.w = 0; q.g = 0; q.e = 0; } s.pts = Array(n).fill(3); return s; };
export function step(s, I) {
  s.R = BIG - (BIG - SMALL) * min(1, max(0, (s.t / HZ - 4) / (secs - 6)));
  for (let i = 0; i < s.n; i++) {
    const q = s.p[i]; if (q.w < 0) continue; if (q.w > 0) { if (--q.w === 0) { const a = i * 1.57; q.x = Math.sin(a) * 0.9; q.z = Math.cos(a) * 0.9; q.vx = q.vz = q.d = q.h = 0; q.g = 45; emit(s, 'back', i, q.x, q.z); } continue; }
    if (q.g > 0) q.g--; const f = q.h > 0; if (walk(q, I[i], { v: 4.7, acc: 0.11, dash: 11, long: 7, rest: 32 })) emit(s, 'dash', i, q.x, q.z); if (f) { q.vx *= 1.09; q.vz *= 1.09; } // a bubble rolls on: hard to stop
    if (hypot(q.x, q.z) > s.R + 0.35) { q.w = 48; q.d = q.h = 0; s.pts[i]--; emit(s, 'wet', i, q.x, q.z); if (s.pts[i] <= 0) { q.w = -1; q.e = s.o - s.n; s.o++; } }
  }
  for (let i = 0; i < s.n; i++) for (let j = i + 1; j < s.n; j++) { // two balls: they share their speed, and whoever dashes gives much more
    const a = s.p[i], b = s.p[j]; if (a.w || b.w) continue; let dx = b.x - a.x, dz = b.z - a.z; const d = hypot(dx, dz) || 0.01; if (d >= BODY * 2) continue; dx /= d; dz /= d; const o = BODY - d / 2; a.x -= dx * o; a.z -= dz * o; b.x += dx * o; b.z += dz * o;
    const va = a.vx * dx + a.vz * dz, vb = b.vx * dx + b.vz * dz, hit = va - vb; if (hit <= 0) continue; const pa = a.d > 0 ? 1.12 : 0.75, pb = b.d > 0 ? 1.12 : 0.75, ka = a.g ? 0 : 1, kb = b.g ? 0 : 1; a.vx -= dx * hit * pb * ka; a.vz -= dz * hit * pb * ka; b.vx += dx * hit * pa * kb; b.vz += dz * hit * pa * kb;
    if (hit > 5) { if (a.d > 0 && !b.g) { b.h = max(b.h, 7); b.d = 0; emit(s, 'bonk', j, b.x, b.z); } if (b.d > 0 && !a.g) { a.h = max(a.h, 7); a.d = 0; emit(s, 'bonk', i, a.x, a.z); } } else if (hit > 1.6) emit(s, 'boing', i, a.x, a.z);
  }
  if (s.o >= s.n - 1 || s.t >= s.end) s.over = 1;
}
// no lives left: who held on longest stands higher (e: -4 the first who was out)
export const places = (pts, s) => { const k = i => pts[i] * 10 + s.p[i].e; return pts.map((_, i) => 1 + pts.filter((_, j) => k(j) > k(i)).length); };
export function bot(s, i) { // it stays off the edge, looks for somebody between it and the water, and often dashes too early
  const q = s.p[i], m = s.b[i], out = hypot(q.x, q.z), edge = s.R - out; if (q.w) return { x: 0, y: 0 }; const go = hypot(q.vx, q.vz);
  if (edge < (m[1] > 0.35 ? 0.5 : 1.0) + go * 0.2 && (q.vx * q.x + q.vz * q.z > -0.2 || edge < 0.9)) { const [x, y] = toward(q, 0, 0); return { x, y, tap: edge < 0.4 && !q.c && rnd(s) < 0.12 && Math.sin(q.a) * q.x + Math.cos(q.a) * q.z < 0 }; }
  if (s.t >= m[2]) { const [j] = nearest(s, i, k => !s.p[k].w); m[0] = j; m[1] = between(s, -0.7, 0.7); m[2] = s.t + 12 + Math.round(rnd(s) * 26); } const e = s.p[m[0]]; if (!e || e.w) { const [x, y] = toward(q, m[1] * 2, m[1], 0.6); return { x, y }; }
  const [x, y] = toward(q, e.x + e.vx * 0.12 + m[1], e.z + e.vz * 0.12 - m[1], 0.62), d = hypot(e.x - q.x, e.z - q.z); return { x, y, tap: !q.c && d < 3.1 && (hypot(e.x, e.z) > out - 0.8) && rnd(s) < 0.024 };
}
