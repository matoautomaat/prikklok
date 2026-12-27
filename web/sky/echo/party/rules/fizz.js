// HOT LANTERN: one of you has the fizzing lantern. Touch somebody and it is theirs. Boom: a heart less. The fuse is shorter every time.
// The lantern of the last ten seconds is a big one: it costs two hearts, so it is decided at the end and not by hair.
// s.z: how long each had it. s.w: who has it (-1: nobody, it is on its way)   s.f: steps until the boom   s.l: how long this fuse was   s.k: booms so far   s.q: steps nobody can be touched   s.s: who had it last
import { HZ, base, rnd, between, emit, walk, hold, crash, toward, nearest, hypot, max } from './kit.js';
const R = 6.25, FUSE = [8, 7, 6, 5, 4.2, 3.6]; export const BIG = 10, secs = 38, hands = 'stick';
export const start = (seed, n) => { const s = base(seed, n, secs, { w: -1, f: 0, l: 240, k: 0, q: 30, s: -1, z: Array(n).fill(0) }); s.pts = Array(n).fill(5); return s; };
export function step(s, I) {
  for (let i = 0; i < s.n; i++) { const has = s.w === i; if (walk(s.p[i], I[i], { v: has ? 6.5 : 5.7, dash: 12.5, long: 6, rest: has ? 30 : 48 })) emit(s, 'dash', i, s.p[i].x, s.p[i].z); hold(s.p[i], R); }
  if (s.q > 0) s.q--; if (s.w < 0) { if (s.q <= 0 && s.t < s.end - 2 * HZ) { let i = Math.floor(rnd(s) * s.n); if (i === s.s) i = (i + 1) % s.n; s.w = i; s.l = s.f = Math.round((FUSE[s.k] ?? 3.2) * between(s, 0.85, 1.15) * HZ); s.q = 12; emit(s, 'yours', i, s.p[i].x, s.p[i].z); } } else {
    if (s.q <= 0) for (let j = 0; j < s.n; j++) if (j !== s.w && hypot(s.p[j].x - s.p[s.w].x, s.p[j].z - s.p[s.w].z) < 1.5) { const q = s.p[j]; s.w = j; s.q = 16; q.h = 9; q.vx = q.vz = q.d = 0; emit(s, 'pass', j, q.x, q.z); break; } // whoever gets it stands still for a moment: you can get away
    s.z[s.w]++; if (--s.f <= 0) { const i = s.w, q = s.p[i]; const big = s.t > s.end - BIG * HZ; s.pts[i] = max(0, s.pts[i] - (big ? 2 : 1)); s.k++; emit(s, big ? 'bang' : 'boom', i, q.x, q.z); for (let j = 0; j < s.n; j++) { const p = s.p[j], d = hypot(p.x - q.x, p.z - q.z) || 1; if (j === i) { p.h = 34; p.vx = p.vz = 0; } else if (d < 3) { p.h = 10; p.vx = (p.x - q.x) / d * 7; p.vz = (p.z - q.z) / d * 7; } } s.s = i; s.w = -1; s.q = 42; }
  }
  crash(s, { r: 0.7 }); if (s.t >= s.end && s.w < 0 || s.t >= s.end) s.over = 1;
}
// the same hearts: who carried it the shortest time stands higher
export const places = (pts, s) => pts.map((a, i) => 1 + pts.filter((b, j) => b > a || b === a && s.z[j] < s.z[i]).length);
export function bot(s, i) { // with the lantern it runs after the nearest; without it, away from who has it, along the wall, and it forgets to look now and then
  const q = s.p[i], m = s.b[i]; if (s.w === i) { if (s.t >= m[2]) { m[0] = nearest(s, i)[0]; m[2] = s.t + 20 + Math.round(rnd(s) * 24); } const e = s.p[m[0]] || q, [x, y] = toward(q, e.x + e.vx * 0.15, e.z + e.vz * 0.15, 0.93); return { x, y, tap: !q.c && hypot(e.x - q.x, e.z - q.z) < 3.4 && rnd(s) < 0.07 }; }
  if (s.w < 0) { if (s.t >= m[2]) { m[0] = between(s, -4, 4); m[1] = between(s, -4, 4); m[2] = s.t + 30; } const [x, y] = toward(q, m[0], m[1], 0.5); return { x, y }; }
  const e = s.p[s.w], d = hypot(e.x - q.x, e.z - q.z); if (d > 5.5) return { x: 0, y: 0 }; if (s.t >= m[2]) { m[1] = rnd(s) < 0.5 ? -1 : 1; m[2] = s.t + 18 + Math.round(rnd(s) * 34); m[0] = rnd(s) < 0.2 ? 0.35 : 0.95; }
  let x = (q.x - e.x) / (d || 1), y = (q.z - e.z) / (d || 1); const o = hypot(q.x, q.z); if (o > R - 1.6) { const k = (o - R + 1.6) / 1.6 * 1.5; x += -q.x / o * k - q.z / o * m[1] * k; y += -q.z / o * k + q.x / o * m[1] * k; } const l = max(1, hypot(x, y)); return { x: x / l * m[0], y: y / l * m[0], tap: !q.c && d < 2.2 && rnd(s) < 0.05 };
}
