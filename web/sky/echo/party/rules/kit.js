// PARTY PLAZA, the rules every game shares. Pure and always the same for the same seed and the same thumbs: every phone runs them, one phone is right.
// A state is plain data (numbers, short words, lists) and small: written down it stays under 1500 characters, because it travels six times a second.
//   s.t: steps so far (30 a second)   s.end: the last step   s.r: the dice   s.n: how many play   s.p[i]: { x, z, vx, vz, a (which way), d (dashing), c (rest after it), h (stunned) }
//   s.pts[i]: the points   s.b[i]: what a computer player has in mind   s.ev: what just happened, for the ear and the eye   s.over: 1 when it is done
export const HZ = 30, DT = 1 / HZ, SPOTS = [[-2.6, 1.8], [2.6, 1.8], [-2.6, -1.8], [2.6, -1.8]];
const { hypot, atan2, max, min, sin, cos, floor, sqrt } = Math;
export function base(seed, n, secs, more = {}) { return { t: 0, end: secs * HZ, r: seed >>> 0, n, over: 0, pts: Array(n).fill(0), p: Array.from({ length: n }, (_, i) => ({ x: SPOTS[i][0], z: SPOTS[i][1], vx: 0, vz: 0, a: atan2(-SPOTS[i][0], -SPOTS[i][1]), d: 0, c: 0, h: 0 })), b: Array.from({ length: n }, () => [0, 0, 0]), u: Array.from({ length: n }, () => [0, 0, 0, 0, 0]), ev: [], ...more }; }
export function rnd(s) { s.r = (s.r + 0x6d2b79f5) >>> 0; let t = s.r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const between = (s, a, b) => a + (b - a) * rnd(s);
export function emit(s, k, i = -1, x = 0, z = 0) { s.ev.push([s.t, k, i, x, z]); if (s.ev.length > 6) s.ev.shift(); } // k: a short word. The eye sees each one once
export const left = s => max(0, (s.end - s.t) / HZ);
// one player goes where the thumb points. v: metres a second, acc: how quickly; dash: speed of a dash (0: no dash), rest: steps until the next one. true: a dash began
export function walk(q, I, { v = 5.2, acc = 0.24, dash = 11.5, long = 6, rest = 36 } = {}) {
  let began = false; if (q.c > 0) q.c--;
  if (q.h > 0) { q.h--; q.vx *= 0.88; q.vz *= 0.88; } else if (q.d > 0) { q.d--; if (!q.d) { q.vx *= 0.55; q.vz *= 0.55; } } else {
    const l = hypot(I.x, I.y), k = l > 1 ? 1 / l : 1; q.vx += (I.x * k * v - q.vx) * acc; q.vz += (I.y * k * v - q.vz) * acc; if (l > 0.15) q.a = atan2(I.x, I.y);
    if (I.tap && dash && !q.c) { q.d = long; q.c = rest; q.vx = sin(q.a) * dash; q.vz = cos(q.a) * dash; began = true; }
  }
  q.x += q.vx * DT; q.z += q.vz * DT; return began;
}
export function hold(q, R) { const d = hypot(q.x, q.z); if (d <= R) return false; q.x *= R / d; q.z *= R / d; const o = (q.vx * q.x + q.vz * q.z) / (R * R); if (o > 0) { q.vx -= q.x * o; q.vz -= q.z * o; } return true; } // nobody leaves the round floor
// who runs into whom: they never stand inside each other; whoever dashes into somebody knocks them over. on(i, j, x, z): i knocked j
export function crash(s, { r = 0.5, push = 8, stun = 16, on = () => {}, skip = () => false } = {}) {
  for (let i = 0; i < s.n; i++) for (let j = i + 1; j < s.n; j++) {
    const a = s.p[i], b = s.p[j]; if (skip(i) || skip(j)) continue; let dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz); if (d >= r * 2) continue; if (d < 0.01) { dx = 1; dz = 0; d = 1; } dx /= d; dz /= d; const o = r - hypot(b.x - a.x, b.z - a.z) / 2; a.x -= dx * o; a.z -= dz * o; b.x += dx * o; b.z += dz * o;
    const hit = (f, g, m, n, q) => { if (!(f.d > 0) || g.h > 0) return; f.d = 0; f.vx *= 0.2; f.vz *= 0.2; g.d = 0; g.h = stun; g.vx = dx * q * push; g.vz = dz * q * push; on(m, n, (a.x + b.x) / 2, (a.z + b.z) / 2); }; hit(a, b, i, j, 1); hit(b, a, j, i, -1);
  }
}
export const toward = (q, x, z, k = 1) => { const dx = x - q.x, dz = z - q.z, d = hypot(dx, dz); return d < 0.12 ? [0, 0] : [dx / d * k, dz / d * k]; };
export const nearest = (s, i, ok = () => true) => { let best = -1, m = 1e9; for (let j = 0; j < s.n; j++) if (j !== i && ok(j)) { const d = hypot(s.p[j].x - s.p[i].x, s.p[j].z - s.p[i].z); if (d < m) { m = d; best = j; } } return [best, m]; };
// place 1 is best; the same points share a place
export const places = pts => pts.map(a => 1 + pts.filter(b => b > a).length);
export { hypot, atan2, max, min, sin, cos, floor, sqrt };
