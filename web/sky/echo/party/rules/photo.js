// PICTURE DAY: a camera with wings flies round the square. Where its light falls is the best place: who is closest to the middle at the flash gets three, everybody else in the light one.
// NOW: the last second and a half before the flash. Whoever presses then jumps into the picture from wherever they stand; who lands on somebody bumps them aside. At any other moment the button is a push.
// Later it likes to change its mind, always before NOW begins: once the button lights up, the light stays.
// s.c: [camera x, z, light x, z, light x, z it goes to, the step it flashes, flashes so far, 1: it will change its mind]   s.l: who was in the last picture: place in it per player (0: not in it)
import { HZ, base, rnd, between, emit, left, walk, crash, toward, nearest, hypot, max, clamp } from './more.js';
const X = 5.3, Z = 3.3; export const secs = 34, hands = 'stick', LIGHT = 2.5, LONG = 88, NOW = 45, FLY = 9, REST = 32; // a rest longer than REST: this was a jump
export const now = s => s.c[6] - s.t > 0 && s.c[6] - s.t <= NOW, jumps = q => q.d > 0 && q.c > REST;
const next = s => { const c = s.c; let x, z, k = 0; do { x = between(s, -4, 4); z = between(s, -1.8, 1.5); } while (hypot(x - c[2], z - c[3]) < 3.4 && k++ < 9); c[4] = x; c[5] = z; };
export const start = (seed, n) => { const s = base(seed, n, secs, { c: [0, 4, 0, 0, 0, 0.6, LONG + 20, 0, 0], l: Array(n).fill(0) }); return s; };
export function step(s, I) {
  const c = s.c; for (let i = 0; i < s.n; i++) { const p = s.p[i], air = jumps(p); if (I[i].tap && now(s) && !air && p.c <= REST) { const x = c[4] - p.x, z = c[5] - p.z, d = hypot(x, z) || 1, l = max(0, d - 0.5) / d * HZ / FLY; p.h = 0; p.d = FLY + 1; p.c = NOW + REST; p.vx = x * l; p.vz = z * l; p.a = Math.atan2(x, z); emit(s, 'jump', i, p.x, p.z); }
    if (walk(p, I[i], { v: 5.4, dash: 13, rest: REST })) emit(s, 'dash', i, p.x, p.z); if (air && !p.d) p.vx = p.vz = 0; if (p.x > X || p.x < -X) { p.x = clamp(p.x, -X, X); p.vx = 0; } if (p.z > Z || p.z < -Z) { p.z = clamp(p.z, -Z, Z); p.vz = 0; } }
  crash(s, { r: 0.62, push: now(s) ? 5 : 9, stun: 15, skip: i => jumps(s.p[i]) && s.p[i].d > 2, on(i, j, x, z) { emit(s, 'bonk', j, x, z); } });
  c[2] += (c[4] - c[2]) * 0.085; c[3] += (c[5] - c[3]) * 0.085; c[0] += (c[2] * 0.55 - c[0]) * 0.08; c[1] += (c[3] + 4.8 - c[1]) * 0.08;
  const u = c[6] - s.t; if (c[8] && u === NOW + 20) { c[8] = 0; next(s); emit(s, 'away', -1, c[4], c[5]); } if (u === 45 || u === 30 || u === 15) emit(s, 'beep', -1, u);
  if (u <= 0) { const l = s.p.map((p, i) => [hypot(p.x - c[2], p.z - c[3]) + (p.h > 0 ? 0.6 : 0), i]).filter(q => q[0] < LIGHT).sort((a, b) => a[0] - b[0]); s.l.fill(0); l.forEach(([, i], k) => { s.l[i] = k + 1; s.pts[i] += k ? 1 : 3; emit(s, k ? 'also' : 'front', i, s.p[i].x, s.p[i].z); }); c[7]++; emit(s, 'flash', -1, c[2], c[3]); const T = left(s), long = T < 9 ? 46 : max(62, LONG - c[7] * 4); next(s); c[6] = s.t + long > s.end - 4 ? s.end + 99 : s.t + long; c[8] = c[7] > 2 && T >= 9 && rnd(s) < 0.4 ? 1 : 0; }
  if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) { // it walks to the light, a little beside it, looks up late, and gives a push when somebody is in the way
  const q = s.p[i], m = s.b[i], c = s.c; if (now(s) && q.c <= REST && rnd(s) < 0.03) return { x: 0, y: 0, tap: true }; if (s.t >= m[2]) { m[0] = between(s, -0.6, 0.6) + c[4]; m[1] = between(s, -0.6, 0.6) + c[5]; m[2] = s.t + 8 + Math.round(rnd(s) * 16); }
  const [j, d] = nearest(s, i); if (j >= 0 && d < 2 && !q.c && !now(s) && rnd(s) < 0.02) { const [x, y] = toward(q, s.p[j].x, s.p[j].z); return { x, y, tap: true }; } const [x, y] = toward(q, m[0], m[1], 0.95); return { x, y, tap: false };
}
