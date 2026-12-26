// LANTERN NIGHT: all together. Forty lanterns, one fire. Your torch lights three by walking past them, then it wants new fire from the hearth in the middle.
// The button throws all the sparks you still have at the lanterns round you. Now and then the wind goes along a row and blows some out. All burning: everybody wins.
// s.l: for each lantern who lit it (1 and up), 0: dark   s.f[i]: how many lights are left in your torch   s.g: the coming gust [from side 0 x | 1 z, where, the step it blows]   s.w: how many winds have been
import { HZ, base, rnd, between, emit, walk, crash, hypot, max, min, places as rank } from './kit.js';
export const POST = [[-9.2, -6.2], [-7, -6.2], [-4.8, -6.2], [-2.4, -6.2], [0, -6.2], [2.4, -6.2], [4.8, -6.2], [7, -6.2], [9.2, -6.2], [-9.2, -4], [9.2, -4], [-9.2, -1.8], [9.2, -1.8], [-9.2, 1.8], [9.2, 1.8], [-9.2, 4], [9.2, 4], [-9.2, 6.2], [-7, 6.2], [-4.8, 6.2], [-2.4, 6.2], [0, 6.2], [2.4, 6.2], [4.8, 6.2], [7, 6.2], [9.2, 6.2], [-6.4, -1.4], [-6.2, 1.2], [6.4, 1.4], [6.2, -1.2], [-3.8, -3.6], [3.8, 3.6], [-3.8, 2.4], [3.8, -2.4], [-1.9, -2.6], [1.9, 2.6], [-1.9, 2.6], [1.9, -2.6], [-4.9, 0.2], [4.9, -0.2]];
export const HEDGE = [[-6.6, -3.6, 3.4, 0.9], [6.6, -3.6, 3.4, 0.9], [-6.6, 3.4, 3.4, 0.9], [6.6, 3.4, 3.4, 0.9], [-3.4, -1, 0.9, 3], [3.4, 1, 0.9, 3], [0, -4.4, 3.2, 0.9], [0, 4.4, 3.2, 0.9], [-8, 0, 0.9, 2.4], [8, 0, 0.9, 2.4]]; // x, z, wide, deep: the same as the model (docs/party/places.json)
export const FULL = 3, GUST = 8, WARN = 45, WIDE = 1.5, X = 9.75, Z = 6.85;
const REACH = 1.15, BURST = 3.6, HEARTH = 2.15, BODY = 0.38, WINDS = [5,10,15,20,25,30,35,40];
export const secs = 45, hands = 'stick';
export const lit = s => { let n = 0; for (const v of s.l) if (v) n++; return n; };
export const start = (seed, n) => base(seed, n, secs, { l: Array(POST.length).fill(0), f: Array(n).fill(FULL), g: [0, 0, 0], w: 0 });
export const places = (pts, s) => (lit(s) === s.l.length ? pts.map(() => 1) : rank(pts)); // together
function solid(p) { // hedges and the hearth
  p.x = max(-X, min(X, p.x)); p.z = max(-Z, min(Z, p.z));
  for (const [x, z, w, d] of HEDGE) { const a = w / 2 + BODY, b = d / 2 + BODY, u = p.x - x, v = p.z - z; if (Math.abs(u) >= a || Math.abs(v) >= b) continue; if (a - Math.abs(u) < b - Math.abs(v)) p.x = x + (u < 0 ? -a : a); else p.z = z + (v < 0 ? -b : b); }
  const d = hypot(p.x, p.z) || 1, r = 1.16 + BODY; if (d < r) { p.x *= r / d; p.z *= r / d; }
}
function light(s, i, k) { s.l[k] = i + 1; s.f[i]--; s.pts[i]++; emit(s, 'light', i, POST[k][0], POST[k][1]); }
export function step(s, I) {
  for (let i = 0; i < s.n; i++) {
    const p = s.p[i]; walk(p, I[i], { v: 4.6, dash: 0 }); solid(p);
    if (s.f[i] < FULL && hypot(p.x, p.z) < HEARTH) { s.f[i] = FULL; emit(s, 'fire', i, p.x, p.z); }
    for (let k = 0; k < POST.length && s.f[i] > 0; k++) if (!s.l[k] && hypot(POST[k][0] - p.x, POST[k][1] - p.z) < REACH) light(s, i, k);
    if (I[i].tap && !p.c && s.f[i] > 0) { const n = POST.map((q, k) => [hypot(q[0] - p.x, q[1] - p.z), k]).filter(q => !s.l[q[1]] && q[0] < BURST).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, s.f[i]); p.c = 20; emit(s, 'spark', i, p.x, p.z); for (const q of n) light(s, i, q[1]); if (n.length) s.f[i] = 0; }
  }
  crash(s, { r: 0.5 }); for (const p of s.p) solid(p);
  const next = WINDS[s.w]; if (next && !s.g[2] && s.t >= next * HZ - WARN) { const side = rnd(s) < 0.5 ? 0 : 1; s.g = [side, side ? between(s, -7, 7) : between(s, -4.5, 4.5), s.t + WARN]; emit(s, 'wind', -1, 0, 0); }
  if (s.g[2] && s.t >= s.g[2]) { const [side, at] = s.g, l = POST.map((q, k) => [Math.abs(q[side ? 0 : 1] - at), k]).filter(q => s.l[q[1]] && q[0] < WIDE).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, GUST); for (const q of l) s.l[q[1]] = 0; s.g = [0, 0, 0]; s.w++; emit(s, 'blow', -1, side ? at : 0, side ? 0 : at); }
  if (lit(s) === POST.length) { s.over = 1; emit(s, 'all', -1, 0, 0); } else if (s.t >= s.end) s.over = 1;
}
// a way round the hedges for a computer player: straight on, or by the corner that costs least
const cut = (ax, az, bx, bz, [x, z, w, d]) => { let a = 0, b = 1; for (const [p, v, c, h] of [[ax, bx - ax, x, w / 2 + BODY - 0.02], [az, bz - az, z, d / 2 + BODY - 0.02]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(p - c) >= h) return false; continue; } const u = (c - h - p) / v, o = (c + h - p) / v; a = max(a, min(u, o)); b = min(b, max(u, o)); } return a < b; };
export function way(p, x, z) {
  const free = (ax, az, bx, bz) => !HEDGE.some(h => cut(ax, az, bx, bz, h)); if (free(p.x, p.z, x, z)) return [x, z]; let best = [x, z], m = 1e9;
  for (const [hx, hz, w, d] of HEDGE) for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = hx + a * (w / 2 + 0.55), v = hz + b * (d / 2 + 0.55), l = hypot(u - p.x, v - p.z); if (Math.abs(u) > X || Math.abs(v) > Z || l < 0.2 || !free(p.x, p.z, u, v)) continue; const c = l + hypot(x - u, z - v) + (free(u, v, x, z) ? 0 : 4); if (c < m) { m = c; best = [u, v]; } } return best;
}
export function bot(s, i) { // each looks after his own side first; no fire left: to the hearth
  const p = s.p[i], m = s.b[i];
  if (s.t >= m[2] || s.f[i] && m[0] >= 0 && s.l[m[0]] || !s.f[i] && m[0] >= 0) { let best = -1, v = 1e9; if (s.f[i]) for (let k = 0; k < POST.length; k++) if (!s.l[k]) { const q = POST[k], c = hypot(q[0] - p.x, q[1] - p.z) + between(s, 0, 2.6) + (s.p.some((o, j) => j !== i && s.b[j][0] === k) ? 5 : 0); if (c < v) { v = c; best = k; } } m[0] = best; m[2] = s.t + 60; }
  const q = m[0] >= 0 ? POST[m[0]] : [0, 0], [x, z] = way(p, q[0], q[1]), dx = x - p.x, dz = z - p.z, d = hypot(dx, dz) || 1; let near = 0; for (let k = 0; k < POST.length; k++) if (!s.l[k] && hypot(POST[k][0] - p.x, POST[k][1] - p.z) < BURST) near++;
  return { x: dx / d * 0.92, y: dz / d * 0.92, tap: s.f[i] > 0 && near >= s.f[i] && s.f[i] < 3 && rnd(s) < 0.05 };
}
