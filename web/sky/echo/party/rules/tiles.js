// TILE STEP: sixteen great tiles show their pictures, then turn over. One picture is called: run to a tile that had it. All the others fall, with whoever stands on them.
// Every time there are fewer right ones, so it gets crowded. Jump: a leap over a gap, and whoever is hit by it sits down.
// s.g[k]: the picture on tile k (0 dragon, 1 lotus, 2 bamboo, 3 moon)   s.k: which time   s.f: 0 look, 1 run, 2 the wrong ones are gone   s.w: when that began   s.c: the picture that is called   s.o[i]: 1 while you fall   s.first: who was first on a right one (-1 nobody)
import { base, rnd, between, emit, walk, crash, toward, nearest, clamp, floor, abs } from './more.js';
export const secs = 34, hands = 'stick', SIZE = 2.6, HALF = 5.2, LOOK = [80, 74, 74, 70, 66], RUN = [84, 78, 74, 70, 66], GONE = 50, RIGHT = [5, 4, 3, 2, 1], TIMES = 5;
export const tileAt = (x, z) => { const i = floor(x / SIZE + 2), j = floor(z / SIZE + 2); return i < 0 || j < 0 || i > 3 || j > 3 ? -1 : j * 4 + i; }, centre = k => [(k % 4 - 1.5) * SIZE, (floor(k / 4) - 1.5) * SIZE];
function lay(s) { const l = Array.from({ length: 16 }, (_, k) => k); s.c = floor(rnd(s) * 4); let r = RIGHT[s.k], o = 0; while (l.length) { const k = l.splice(floor(rnd(s) * l.length), 1)[0]; s.g[k] = r-- > 0 ? s.c : (s.c + 1 + o++ % 3) % 4; } s.f = 0; s.w = s.t; s.first = -1; }
export const start = (seed, n) => { const s = base(seed, n, secs, { g: Array(16).fill(0), k: 0, f: 0, w: 0, c: 0, o: Array(n).fill(0), first: -1 }); lay(s); return s; };
export function step(s, I) {
  const u = s.t - s.w; for (let i = 0; i < s.n; i++) { const p = s.p[i]; if (s.o[i]) { p.vx = p.vz = 0; continue; } if (walk(p, I[i], { v: 6, dash: 12.5, long: 8, rest: 34 })) emit(s, 'leap', i, p.x, p.z); const R = HALF - 0.35; if (abs(p.x) > R) { p.x = clamp(p.x, -R, R); p.vx = 0; } if (abs(p.z) > R) { p.z = clamp(p.z, -R, R); p.vz = 0; } }
  crash(s, { r: 0.55, push: 8, stun: 14, skip: i => s.o[i] > 0, on(i, j, x, z) { emit(s, 'bonk', j, x, z); } });
  const right = i => s.g[tileAt(s.p[i].x, s.p[i].z)] === s.c;
  if (s.f === 0 && u >= LOOK[s.k]) { s.f = 1; s.w = s.t; emit(s, 'call', -1, s.c); }
  else if (s.f === 1) { if (s.first < 0 && u > 8) for (let j = 0; j < s.n; j++) { const i = (j + s.k) % s.n; if (right(i)) { s.first = i; s.pts[i]++; emit(s, 'first', i); break; } } if (u >= RUN[s.k]) { s.f = 2; s.w = s.t; emit(s, 'drop'); for (let i = 0; i < s.n; i++) if (right(i)) { s.pts[i] += 2; emit(s, 'stay', i); } } }
  else if (s.f === 2) { if (u < GONE - 8) for (let i = 0; i < s.n; i++) if (!s.o[i] && !(s.p[i].d > 0) && !right(i)) { s.o[i] = 1; emit(s, 'fall', i, s.p[i].x, s.p[i].z); } if (u >= GONE) { if (++s.k >= TIMES) { s.over = 1; return; } for (let i = 0; i < s.n; i++) if (s.o[i]) { s.o[i] = 0; const [x, z] = centre([5, 6, 9, 10][i]); Object.assign(s.p[i], { x: x + between(s, -0.6, 0.6), z: z + between(s, -0.6, 0.6), h: 0, d: 0 }); emit(s, 'back', i, s.p[i].x, s.p[i].z); } lay(s); } }
  if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) { // it remembers most of them; when it does not, it runs after somebody
  const q = s.p[i], m = s.b[i]; if (s.o[i]) return { x: 0, y: 0, tap: false };
  if (s.f === 1) { if (m[2] !== s.k + 1) { m[2] = s.k + 1; const ok = rnd(s) < 0.8 - s.k * 0.04, l = s.g.map((v, k) => k).filter(k => (ok ? s.g[k] === s.c : s.g[k] !== s.c)); let best = l[0], d = 1e9; for (const k of l) { const [x, z] = centre(k), e = Math.hypot(x - q.x, z - q.z) + between(s, 0, 3); if (e < d) { d = e; best = k; } } const [x, z] = centre(best); m[0] = x + between(s, -0.7, 0.7); m[1] = z + between(s, -0.7, 0.7); } if (s.t - s.w < 9 + i * 2) return { x: 0, y: 0, tap: false }; const [j, d] = nearest(s, i, k => !s.o[k]); if (j >= 0 && d < 1.8 && !q.c && rnd(s) < 0.03) { const [x, y] = toward(q, s.p[j].x, s.p[j].z); return { x, y, tap: true }; } const [x, y] = toward(q, m[0], m[1], 0.9); return { x, y, tap: false }; }
  if (s.f === 0) { if (s.t % 40 === i * 7) { m[0] = between(s, -3, 3); m[1] = between(s, -3, 3); } const [x, y] = toward(q, m[0], m[1], 0.5); return { x, y, tap: false }; } return { x: 0, y: 0, tap: false };
}
