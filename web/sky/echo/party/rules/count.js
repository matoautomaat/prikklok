// HOW MANY?: three times a colourful crowd runs past. Tap once for every chicken, not for cats and pandas. Then the chickens line up and are counted: right is three points, one off is one.
// One chicken may turn round and come back (it is still one), the last time a giant one stamps past and throws everybody over (it is one too), and then they all come at once and it counts double.
// s.d: who runs: [kind 0 chicken 1 cat 2 panda, the step it comes in, steps it takes, lane z, size (3: the giant), 1: it comes from the right, 1: it turns round halfway]   s.k: which time   s.f: 0 they run, 1 counting   s.w: when that began   s.m[i]: your taps   s.c: how many there were   s.e[i]: how far off you were, all times together: with as many points the one who was closest is before the other
import { base, rnd, between, emit } from './more.js';
export const secs = 33, hands = 'tap', TIMES = 3, RUN = 220, SHOW = 108, FROM = 6.4;
export const PLACES = [[-4.1, -1.15], [-1.4, -1.15], [1.4, -1.15], [4.1, -1.15]];
function crowd(s) { const n = [7, 9, 13][s.k], hens = [[3, 5], [4, 6], [5, 8]][s.k], c = hens[0] + Math.floor(rnd(s) * (hens[1] - hens[0] + 1)), kinds = Array.from({ length: n }, (_, k) => (k < c ? 0 : 1 + Math.floor(rnd(s) * 2))); s.d = []; for (let k = 0; k < n; k++) { const kind = kinds.splice(Math.floor(rnd(s) * kinds.length), 1)[0], long = Math.round(between(s, 62, 84) - s.k * 5), at = s.t + 6 + Math.round((RUN - long - 40) * (k + rnd(s) * 0.6) / n), turn = kind === 0 && s.k === 1 && !s.d.some(q => q[6]) ? 1 : 0; s.d.push([kind, at, turn ? Math.round(long * 1.5) : long, Math.round(between(s, 0, 9)) / 10, rnd(s) < 0.12 ? 1.9 : 1.3, s.k && rnd(s) < 0.3 ? 1 : 0, turn]); } if (s.k === TIMES - 1) { const g = s.d.findIndex(q => !q[0]), q = s.d[g]; q[1] = s.t + 70; q[2] = 105; q[3] = 0.2; q[4] = 3; } s.c = c; s.m.fill(0); s.f = 0; s.w = s.t; }
export const places = (pts, s) => pts.map((a, i) => 1 + pts.filter((b, j) => b > a || b === a && s.e[j] < s.e[i]).length);
export const start = (seed, n) => { const s = base(seed, n, secs, { d: [], k: 0, f: 0, w: 0, m: Array(n).fill(0), e: Array(n).fill(0), c: 0 }); s.p.forEach((p, i) => { [p.x, p.z] = PLACES[n === 2 ? i + 1 : i]; p.a = 0; }); crowd(s); return s; };
export const where = (q, t) => { const u = (t - q[1]) / q[2], side = q[5] ? -1 : 1; if (q[6]) { const v = u < 0.45 ? u / 0.45 * 0.62 : u < 0.55 ? 0.62 : 0.62 * (1 - (u - 0.55) / 0.45); return [(-FROM + v * 2 * FROM) * side, u, u < 0.5 ? side : -side]; } return [(-FROM + u * 2 * FROM) * side, u, side]; }; // x, how far (0..1 is on the way), which way it looks
export function step(s, I) {
  const u = s.t - s.w; for (let i = 0; i < s.n; i++) if (I[i].tap && !s.f && s.m[i] < 30) { s.m[i]++; s.p[i].c = 6; emit(s, 'one', i, s.m[i]); } else if (s.p[i].c > 0) s.p[i].c--;
  for (const q of s.d) if (q[4] === 3) for (let i = 0; i < s.n; i++) { const [x] = where(q, s.t), [w] = where(q, s.t - 1); if ((x - s.p[i].x) * (w - s.p[i].x) <= 0 && x !== w && s.t > q[1]) { s.p[i].h = 26; emit(s, 'over', i, s.p[i].x, s.p[i].z); } } for (const p of s.p) if (p.h > 0) p.h--; // you can still tap while you lie there
  if (!s.f && u >= RUN) { s.f = 1; s.w = s.t; emit(s, 'line'); }
  else if (s.f && u === 12 + s.c * 6) { for (let i = 0; i < s.n; i++) { const e = Math.abs(s.m[i] - s.c); s.e[i] += e; if (e < 2) { s.pts[i] += (e ? 1 : 3) * (s.k === TIMES - 1 ? 2 : 1); emit(s, e ? 'near' : 'right', i); } else emit(s, 'wrong', i); } }
  else if (s.f && u >= SHOW) { if (++s.k >= TIMES) { s.over = 1; return; } crowd(s); }
  if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) { // it taps when a chicken comes by its place, misses one now and then, once in a while takes a panda for a chicken, and sometimes counts the one that comes back twice
  const m = s.b[i], x = s.p[i].x * 0.4; if (s.f) { m[0] = 0; return { x: 0, y: 0, tap: false, c: -1 }; }
  for (const q of s.d) { const a = where(q, s.t - 1)[0], b = where(q, s.t)[0]; if ((a - x) * (b - x) <= 0 && a !== b && rnd(s) < (q[0] ? 0.05 : q[6] && s.t - q[1] > q[2] / 2 ? 0.3 : 0.89)) m[0]++; }
  if (m[0] > 0 && s.t >= m[1]) { m[0]--; m[1] = s.t + 7; return { x: 0, y: 0, tap: true, c: -1 }; } return { x: 0, y: 0, tap: false, c: -1 }; // one tap after the other, as with a thumb
}
