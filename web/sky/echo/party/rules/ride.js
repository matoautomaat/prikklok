// NIAN RIDE: one sits on the round beast and rolls after the others; they run, and jump over it. After eight seconds somebody else may ride, so everybody rides once.
// Who rides: 1 for everybody you roll over. Who runs: 2 when the beast never touched you in that turn.
// s.o: the order of riding   s.k: which turn   s.w: steps before the beast begins to roll   s.m: steps left in this turn   s.j[i]: steps still in the air   s.f[i]: safe until this step   s.g[i]: was hit in this turn
import { HZ, DT, base, rnd, between, emit, walk, hold, crash, toward, hypot, atan2, sin, cos } from './kit.js';
export const R = 7.3, BALL = 1.1, AIR = 22, TURN = 8 * HZ, WAIT = 30;
const TOUCH = BALL + 0.42;
export const secs = 40, hands = 'stick';
export const rider = s => s.o[s.k];
export const high = (s, i, back = 0) => { const k = (s.j[i] + back) / AIR; return k > 0 && k < 1 ? 10.4 * k * (1 - k) : 0; }; // how high somebody is
function mount(s) { const i = rider(s), p = s.p[i]; s.m = TURN; s.w = WAIT; for (let q = 0; q < s.n; q++) { s.g[q] = 0; s.f[q] = 0; } s.j[i] = 0; Object.assign(p, { vx: 0, vz: 0, h: 0, d: 0, c: 0 }); emit(s, 'mount', i, p.x, p.z); }
export function start(seed, n) {
  const s = base(seed, n, n * (TURN + WAIT) / HZ, { o: Array.from({ length: n }, (_, i) => i), k: 0, w: WAIT, m: TURN, j: Array(n).fill(0), f: Array(n).fill(0), g: Array(n).fill(0) });
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)), q = s.o[i]; s.o[i] = s.o[j]; s.o[j] = q; }
  s.p.forEach((p, i) => { const a = i * 6.283 / n + 0.8; p.x = cos(a) * 5.2; p.z = sin(a) * 5.2; p.a = atan2(-p.x, -p.z); }); const p = s.p[rider(s)]; p.x = p.z = 0; p.a = 0; mount(s); return s;
}
export function step(s, I) {
  const r = rider(s), b = s.p[r];
  for (let i = 0; i < s.n; i++) {
    const p = s.p[i];
    if (i === r) { // heavy: quick once it rolls, slow to turn; the button gives it a push
      if (s.w > 0) { p.vx = p.vz = 0; if (hypot(I[i].x, I[i].y) > 0.15) p.a = atan2(I[i].x, I[i].y); continue; }
      const was = [p.vx, p.vz]; if (walk(p, I[i], { v: 7, acc: 0.055, dash: 10.5, long: 9, rest: 60 })) emit(s, 'rush', i, p.x, p.z); if (hold(p, R - 0.6) && hypot(...was) > 5 && s.t - s.f[i] > 12) { emit(s, 'wall', i, p.x, p.z); s.f[i] = s.t; } continue;
    }
    if (s.j[i] > 0) s.j[i]--; walk(p, I[i], { v: s.j[i] ? 5.6 : 4.9, acc: s.j[i] ? 0.06 : 0.24, dash: 0 }); hold(p, R);
    if (I[i].tap && !p.c && !p.h && !s.j[i]) { s.j[i] = AIR; p.c = AIR + 14; emit(s, 'jump', i, p.x, p.z); }
  }
  crash(s, { r: 0.6, skip: i => i === r || s.j[i] > 0 });
  if (s.w > 0) { s.w--; for (let i = 0; i < s.n; i++) if (i !== r) { const p = s.p[i], x = p.x - b.x, z = p.z - b.z, d = hypot(x, z) || 1; if (d < 2.6) { p.x = b.x + x / d * 2.6; p.z = b.z + z / d * 2.6; hold(p, R); } } } // everybody gets a little room first
  else {
    for (let i = 0; i < s.n; i++) {
      if (i === r || s.t < s.f[i]) continue; const p = s.p[i], x = p.x - b.x, z = p.z - b.z, d = hypot(x, z) || 1; if (d > TOUCH) continue;
      if (high(s, i) > 0.85) { if (s.g[i] !== 2) { emit(s, 'over', i, p.x, p.z); if (!s.g[i]) s.g[i] = 2; } continue; }
      s.pts[r]++; s.g[i] = 1; p.h = 26; s.j[i] = 0; p.vx = x / d * 11 + b.vx * 0.4; p.vz = z / d * 11 + b.vz * 0.4; s.f[i] = s.t + 54; emit(s, 'roll', i, p.x, p.z);
    }
    if (--s.m <= 0) { for (let i = 0; i < s.n; i++) if (i !== r && s.g[i] !== 1) { s.pts[i] += 2; emit(s, 'clean', i, s.p[i].x, s.p[i].z); } if (s.k + 1 >= s.n) s.over = 1; else { // the next one climbs on, this one jumps off beside it
      const q = s.p[s.o[s.k + 1]], X = b.x, Z = b.z, a = atan2(q.x - X, q.z - Z); q.x = X; q.z = Z; b.x = X + sin(a) * 2.6; b.z = Z + cos(a) * 2.6; b.vx = b.vz = 0; hold(b, R); s.k++; mount(s); } }
  }
  if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) {
  const p = s.p[i], m = s.b[i], r = rider(s), b = s.p[r];
  if (i === r) { // it goes for whoever is near, a little ahead of him, and not always the right one
    if (s.t >= m[2]) { let v = 1e9; for (let j = 0; j < s.n; j++) if (j !== i && s.t >= s.f[j] - 12) { const d = hypot(s.p[j].x - p.x, s.p[j].z - p.z) + between(s, 0, 1); if (d < v) { v = d; m[0] = j; } } m[1] = between(s, 0.25, 0.55); m[2] = s.t + 24 + Math.round(rnd(s) * 24); }
    const q = s.p[Math.max(0, Math.min(s.n - 1, Math.round(m[0])))], [x, y] = toward(p, q.x + q.vx * m[1] - p.vx * 0.2, q.z + q.vz * m[1] - p.vz * 0.2, 1); return { x, y, tap: !p.c && hypot(q.x - p.x, q.z - p.z) < 4 && rnd(s) < 0.15 };
  }
  const x = p.x - b.x, z = p.z - b.z, d = hypot(x, z) || 1, come = -(b.vx * x + b.vz * z) / d, near = d < 5.4; // away from it, sideways, and not into the straw
  if (s.t >= m[2]) { m[0] = rnd(s) < 0.5 ? -1 : 1; m[1] = between(s, 0.5, 1.6); m[2] = s.t + 20 + Math.round(rnd(s) * 30); }
  let X = near ? x / d - z / d * m[0] * 0.8 : -p.x * 0.12 - z / d * m[0] * 0.4, Z = near ? z / d + x / d * m[0] * 0.8 : -p.z * 0.12 + x / d * m[0] * 0.4; const e = hypot(p.x, p.z); if (e > R - 1.6) { X -= p.x / e * 1.1; Z -= p.z / e * 1.1; } const l = hypot(X, Z) || 1, k = near ? 1 : 0.5;
  return { x: X / l * k, y: Z / l * k, tap: -come > 2.5 && d < 2.6 + m[1] * 1.3 && rnd(s) < 0.5 };
}
