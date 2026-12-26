// PEARL MAGNET: you sit on a magnet and pearls come along by themselves. Bring them home to the bowl of your colour. The more you pull, the slower you go.
// The button gives one strong pull: every pearl near you comes, and two at most that somebody else had.
// s.q: the pearls: [x, z, vx, vz, kind (0 white: 1, 1 gold: 3), who pulls it (-1 nobody), the step from which another may have it (until then it falls, or is yours)]
import { DT, base, rnd, between, emit, left, walk, hold, crash, toward, hypot, max, min, cos, sin } from './kit.js';
export const R = 7.4, C = 4.808, HOMES = [[-C, -C], [C, -C], [C, C], [-C, C]], BOWL = 1.35, FALL = 24, PULL = 4.3, REST = 90, FULL = 14;
const NEAR = 2.3, KEEP = 3.4, WORTH = [1, 3];
export const secs = 40, hands = 'stick';
export const load = (s, i) => { let n = 0; for (const q of s.q) if (q[5] === i) n++; return n; };
function drop(s, gold) { // a pearl falls into the basin, never on a bowl
  let x = 0, z = 0; for (let k = 0; k < 8; k++) { const a = between(s, 0, 6.283), l = between(s, 0.6, 6.4); x = cos(a) * l; z = sin(a) * l; if (HOMES.every(h => hypot(h[0] - x, h[1] - z) > 2.6)) break; }
  s.q.push([x, z, 0, 0, gold ? 1 : 0, -1, s.t + FALL]);
}
export function start(seed, n) { const s = base(seed, n, secs, { q: [], w: 30 }); for (let i = 0; i < n; i++) Object.assign(s.p[i], { x: HOMES[i][0] * 0.62, z: HOMES[i][1] * 0.62 }); for (let k = 0; k < 8; k++) drop(s, false); return s; }
export function step(s, I) {
  for (let i = 0; i < s.n; i++) {
    const p = s.p[i]; walk(p, I[i], { v: max(3.7, 5.9 - load(s, i) * 0.32), acc: 0.17, dash: 0 }); hold(p, R);
    if (!I[i].tap || p.c) continue; p.c = REST; let stole = -1, may = 2; // no more than two of somebody else
    for (const q of s.q) if (q[5] !== i && s.t >= q[6] && hypot(q[0] - p.x, q[1] - p.z) < PULL) { if (q[5] >= 0) { if (!may) continue; may--; stole = q[5]; } q[5] = i; q[6] = s.t + 40; }
    emit(s, 'pull', i, p.x, p.z); if (stole >= 0) emit(s, 'steal', stole, s.p[stole].x, s.p[stole].z);
  }
  crash(s, { r: 0.8 });
  const T = left(s), wild = T < 8; if (--s.w <= 0 && T > 2 && s.q.length < FULL) { drop(s, T > 4 && rnd(s) < 0.14 && s.q.every(q => !q[4])); s.w = Math.round((wild ? 11 : 21) * between(s, 0.7, 1.3)); }
  for (const q of s.q) {
    if (q[5] < 0 && s.t < q[6]) continue; // still falling
    let p = s.p[q[5]], far = p ? hypot(p.x - q[0], p.z - q[1]) : 0;
    if (s.t >= q[6]) { if (p && far > KEEP) { p = null; q[5] = -1; } if (!p) { let m = NEAR; for (let i = 0; i < s.n; i++) { const d = hypot(s.p[i].x - q[0], s.p[i].z - q[1]); if (d < m) { m = d; q[5] = i; p = s.p[i]; } } if (p) q[6] = s.t + 8; } }
    if (p) { const x = p.x + sin(p.a) * 1.5 - q[0], z = p.z + cos(p.a) * 1.5 - q[1]; q[2] += (x * 7 - q[2]) * 0.22; q[3] += (z * 7 - q[3]) * 0.22; const l = hypot(q[2], q[3]), k = l > 13 ? 13 / l : 1; q[2] *= k; q[3] *= k; } else { q[2] *= 0.92; q[3] *= 0.92; }
    q[0] += q[2] * DT; q[1] += q[3] * DT; const d = hypot(q[0], q[1]); if (d > R) { q[0] *= R / d; q[1] *= R / d; }
  }
  for (let a = 0; a < s.q.length; a++) for (let b = a + 1; b < s.q.length; b++) { const p = s.q[a], q = s.q[b]; if (p[5] < 0 || q[5] < 0) continue; const x = q[0] - p[0], z = q[1] - p[1], d = hypot(x, z), r = 0.62; if (d < r && d > 0.001) { const o = (r - d) / d / 2; p[0] -= x * o; p[1] -= z * o; q[0] += x * o; q[1] += z * o; } }
  for (let k = s.q.length - 1; k >= 0; k--) { const q = s.q[k], i = q[5]; if (i < 0 || hypot(q[0] - HOMES[i][0], q[1] - HOMES[i][1]) > BOWL) continue; s.pts[i] += WORTH[q[4]]; emit(s, q[4] ? 'gold' : 'home', i, HOMES[i][0], HOMES[i][1]); s.q.splice(k, 1); }
  if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) { // three or four pearls, then home; sometimes it wants yours
  const p = s.p[i], m = s.b[i], n = load(s, i), T = left(s), h = HOMES[i];
  if (s.t >= m[2]) {
    const enough = 2 + (s.r >>> 3) % 3; if (n >= enough || n && T < 5) { m[0] = h[0]; m[1] = h[1]; m[2] = s.t + 30; }
    else { let best = null, v = -1e9; for (const q of s.q) { if (q[5] === i) continue; const k = (q[4] ? 5 : 0) - (q[5] >= 0 ? 6 : 0) - hypot(q[0] - p.x, q[1] - p.z) + between(s, 0, 4); if (k > v) { v = k; best = q; } } m[0] = best ? best[0] : between(s, -4, 4); m[1] = best ? best[1] : between(s, -4, 4); m[2] = s.t + 18 + Math.round(rnd(s) * 24); }
  }
  let tap = false; if (!p.c && rnd(s) < 0.09) { let k = 0; for (const q of s.q) if (q[5] !== i && s.t >= q[6] && hypot(q[0] - p.x, q[1] - p.z) < PULL) k += q[5] >= 0 ? 0.7 : 1; tap = k >= 2; }
  const [x, y] = toward(p, m[0], m[1], 0.95); return { x, y, tap };
}
