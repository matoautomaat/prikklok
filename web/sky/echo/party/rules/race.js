// SHELL DASH: four shell carts on one small round road by the sea. The cart goes where your thumb points and slides through the bends; the bright strips throw you forward.
// The button is a dash: whoever you hit spins round. The furthest after 35 seconds wins; the points are pieces of the road, six in a lap.
// s.q[i]: how far, in turns of the angle round the island   s.z[i]: steps that a strip still pushes   s.w[i]: until this step the same strip does nothing
import { base, between, rnd, emit, left, walk, crash, places as rank, hypot, atan2, sin, cos } from './kit.js';
export const A = 6.9, B = 4, OUT = [9, 6.1], IN = [4.8, 1.95], STRIPS = [[0.4, 0.4], [2.35, -0.45], [3.55, 0.35], [5.5, -0.35]], PIECE = Math.PI / 3, BODY = 0.7;
export const secs = 35, hands = 'stick';
export const spot = (th, lane = 0) => [cos(th) * (A + lane * 2), sin(th) * (B + lane * 2)];
const angle = (x, z) => atan2(z / B, x / A);
export const at = i => [2 - (i >> 1) * 1.9 + (i % 2) * 0.7, B + (i % 2 ? 0.95 : -0.85)];
export function start(seed, n) { const s = base(seed, n, secs, { q: Array(n).fill(0), z: Array(n).fill(0), w: Array(n).fill(0) }); s.p.forEach((p, i) => { [p.x, p.z] = at(i); p.a = Math.PI / 2; s.q[i] = -angle(p.x, p.z) + Math.PI / 2; }); return s; }
function edge(p) { // the rim outside, the island inside: you slide along both
  for (const [[a, b], k] of [[[OUT[0] - BODY, OUT[1] - BODY], 1], [[IN[0] + BODY, IN[1] + BODY], -1]]) {
    const e = hypot(p.x / a, p.z / b); if ((e - 1) * k <= 0) continue; if (e < 0.01) { p.x = a; continue; } p.x /= e; p.z /= e; const nx = p.x / (a * a), nz = p.z / (b * b), l = hypot(nx, nz), o = (p.vx * nx + p.vz * nz) / l * k; if (o > 0) { p.vx -= nx / l * o * k * 1.25; p.vz -= nz / l * o * k * 1.25; }
  }
}
export function step(s, I) {
  let first = -99, last = 99; for (const u of s.q) { first = Math.max(first, u); last = Math.min(last, u); }
  const wild = left(s) < 8;
  for (let i = 0; i < s.n; i++) {
    const p = s.p[i], was = angle(p.x, p.z); if (s.z[i] > 0) s.z[i]--;
    const help = Math.min(1.6, Math.max(0, first - s.q[i] - 0.15) * 1.4); // who is behind rolls a little lighter
    if (walk(p, I[i], { v: (s.z[i] ? 8 : 5.9) + help, acc: s.z[i] ? 0.13 : 0.085, dash: 11.5, long: 8, rest: wild ? 45 : 80 })) emit(s, 'dash', i, p.x, p.z);
    edge(p); let d = was - angle(p.x, p.z); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; s.q[i] += d;
    if (s.t >= s.w[i]) for (const q of STRIPS) { const [x, z] = spot(...q); if (hypot(p.x - x, p.z - z) < 1.05) { s.z[i] = 20; s.w[i] = s.t + 30; emit(s, 'zoom', i, p.x, p.z); } }
    const n = Math.max(s.pts[i], Math.floor(s.q[i] / PIECE)); if (n > s.pts[i]) { s.pts[i] = n; if (n % 6 === 0) emit(s, 'lap', i, p.x, p.z); }
  }
  crash(s, { r: 0.72, push: 6.5, stun: 20, on: (i, j, x, z) => emit(s, 'bonk', j, x, z) }); for (const p of s.p) edge(p);
  if (s.t >= s.end) s.over = 1;
}
export const places = (pts, s) => rank(s.q.map(u => Math.round(u * 20)));
export function bot(s, i) { // looks a little ahead along the road, on a lane of its own that wanders
  const p = s.p[i], m = s.b[i]; if (s.t >= m[2]) { m[0] = between(s, -0.6, 0.6); m[1] = between(s, 0.42, 0.72); m[2] = s.t + 30 + Math.round(rnd(s) * 40); }
  const X = p.x + p.vx * 0.3, Z = p.z + p.vz * 0.3, [x, z] = spot(angle(X, Z) - m[1], m[0]), dx = x - X, dz = z - Z, d = hypot(dx, dz) || 1; const o = Math.max(...s.q.filter((_, j) => j !== i)), k = s.q[i] > o - 0.1 ? 0.82 : 0.94; return { x: dx / d * k, y: dz / d * k, tap: !p.c && rnd(s) < 0.012 };
}
