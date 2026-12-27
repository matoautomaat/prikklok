// DUMPLING RAIN: dumplings fall out of the great steamer in the sky; stand on the shadow and they land in your basket. Dash into somebody and three of theirs jump out.
// s.d: what is in the air: [x, z, the step it lands, kind (0 plain, 1 gold), from x, from z, from the sky 0 | out of a basket 1]
import { HZ, base, rnd, between, emit, left, walk, hold, crash, toward, nearest, hypot, max, min, cos, sin } from './kit.js';
const R = 6.2, REACH = 1.25, FALL = 54;
export const secs = 30, hands = 'stick';
export const start = (seed, n) => base(seed, n, secs, { d: [], w: 20 });
export function step(s, I) {
  for (let i = 0; i < s.n; i++) { if (walk(s.p[i], I[i], { v: 5.8, dash: 13 })) emit(s, 'dash', i, s.p[i].x, s.p[i].z); hold(s.p[i], R); }
  crash(s, { r: 0.72, on(i, j, x, z) {
    const n = min(3, s.pts[j]); s.pts[j] -= n; emit(s, 'bonk', j, x, z);
    for (let k = 0; k < n && s.d.length < 16; k++) { const a = between(s, 0, 6.283), l = between(s, 1.4, 2.8), q = s.p[j]; let X = q.x + cos(a) * l, Z = q.z + sin(a) * l; const d = hypot(X, Z); if (d > R - 0.4) { X *= (R - 0.4) / d; Z *= (R - 0.4) / d; } s.d.push([X, Z, s.t + 26 + k * 3, 0, q.x, q.z, 1]); }
  } });
  const T = left(s), wild = T < 6; if (--s.w <= 0 && T > 1.9 && s.d.length < 14) { // the last six seconds it pours
    const a = between(s, 0, 6.283), l = Math.sqrt(rnd(s)) * (R - 0.5), g = T < 9 && T > 3 && rnd(s) < 0.22 && !s.d.some(q => q[3]); s.d.push([cos(a) * l, sin(a) * l, s.t + FALL, g ? 1 : 0, 0, 0, 0]); s.w = Math.round((wild ? 5 : 11 - s.t / 200) * between(s, 0.7, 1.3) * (4 / (s.n + 1)) ** 0.5);
  }
  for (let k = s.d.length - 1; k >= 0; k--) { const q = s.d[k]; if (q[2] > s.t) continue; let who = -1, m = REACH; for (let i = 0; i < s.n; i++) { const d = hypot(s.p[i].x - q[0], s.p[i].z - q[1]); if (d < m && !s.p[i].h) { m = d; who = i; } } if (who >= 0) { s.pts[who] += q[3] ? 5 : 1; emit(s, q[3] ? 'gold' : 'catch', who, q[0], q[1]); } else emit(s, 'splat', -1, q[0], q[1]); s.d.splice(k, 1); }
  if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) { // it looks for the shadow it can still reach, sometimes the wrong one, and now and then it wants yours
  const q = s.p[i], m = s.b[i]; if (s.t >= m[2]) { let best = null, v = -1e9; for (const o of s.d) { const d = hypot(o[0] - q.x, o[1] - q.z), t = (o[2] - s.t) / HZ; if (d / 5 > t + 0.25) continue; const k = (o[3] ? 7 : 0) - d - t * 1.2 + between(s, 0, 4.5); if (k > v) { v = k; best = o; } } m[0] = best ? best[0] + between(s, -0.7, 0.7) : between(s, -3, 3); m[1] = best ? best[1] + between(s, -0.7, 0.7) : between(s, -3, 3); m[2] = s.t + 14 + Math.round(rnd(s) * 14); }
  const [j, d] = nearest(s, i); if (j >= 0 && d < 2.4 && !q.c && s.pts[j] > 1 && rnd(s) < 0.012) { const [x, y] = toward(q, s.p[j].x, s.p[j].z); return { x, y, tap: true }; }
  const [x, y] = toward(q, m[0], m[1], 0.86); return { x, y, tap: false };
}
