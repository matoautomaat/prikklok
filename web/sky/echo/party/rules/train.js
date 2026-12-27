// LAST SEAT: the little train of the park has fewer seats than there are people. It rolls in, the lamps over its doors run round, stop, and some doors open: run in. One seat each.
// Who is left waves the train goodbye. Now and then a train does not stop at all. The last one has a single golden seat.
// s.k: which train   s.f: 0 it comes, 1 the doors are open, 2 it leaves   s.w: when that began   s.g[k]: door k: 0 shut, 1 open, 2 + i somebody sits there   s.o: how many doors will open   s.i[i]: which door you sat down at (-1: on the platform)
// s.e: 1: this train goes on without stopping   s.c: how many sat down
import { base, rnd, between, emit, walk, crash, toward, nearest, clamp, min, max, abs, floor, round } from './more.js';
export const secs = 40, hands = 'stick', DOORS = 5, GAP = 2.4, EDGE = -2.55, WIDE = 6, FRONT = 3.0, TRAINS = 7, COME = 62, OPEN = 96, GO = 40, GIVE = [3, 2, 1];
export const doorX = k => (k - (DOORS - 1) / 2) * GAP;
const PLAN = [3, 3, 2, 3, 2, 2, 1];
function next(s) { const last = s.k === TRAINS - 1; s.f = 0; s.w = s.t; s.c = 0; s.g.fill(0); s.i.fill(-1); s.o = max(1, min(s.n - 1, PLAN[s.k])); s.e = !last && s.k > 0 && !s.x && (rnd(s) < 0.4 || s.k === 4) ? 1 : 0; if (s.e) s.x = 1; emit(s, 'come'); }
export const start = (seed, n) => { const s = base(seed, n, secs, { g: Array(DOORS).fill(0), i: Array(n).fill(-1), k: 0, f: 0, w: 0, o: 1, e: 0, x: 0, c: 0 }); s.p.forEach((p, i) => { p.x = (i - (n - 1) / 2) * 2.2; p.z = 1.2; p.a = Math.PI; }); next(s); s.ev = []; return s; };
export function step(s, I) {
  const u = s.t - s.w; for (let i = 0; i < s.n; i++) { const p = s.p[i]; if (s.i[i] >= 0) { p.vx = p.vz = 0; p.x = doorX(s.i[i]); p.z = EDGE - 1.2; p.a = 0; continue; } if (walk(p, I[i], { v: 5.6, dash: 12, long: 6, rest: 40 })) emit(s, 'dash', i, p.x, p.z); if (abs(p.x) > WIDE) { p.x = clamp(p.x, -WIDE, WIDE); p.vx = 0; } if (p.z > FRONT || p.z < EDGE) { p.z = clamp(p.z, EDGE, FRONT); p.vz = 0; } }
  crash(s, { r: 0.55, push: 8.5, stun: 13, skip: i => s.i[i] >= 0, on(i, j, x, z) { emit(s, 'bonk', j, x, z); } });
  if (s.f === 0 && s.e) { if (u === 30) emit(s, 'honk'); if (u >= 84) { emit(s, 'gone'); s.e = 0; s.w = s.t; emit(s, 'come'); } } // it only thunders past; the real one comes behind it
  else if (s.f === 0 && u >= COME) { s.f = 1; s.w = s.t; const l = s.g.map((v, k) => k); for (let j = 0; j < s.o; j++) s.g[l.splice(floor(rnd(s) * l.length), 1)[0]] = 1; emit(s, 'open'); }
  else if (s.f === 1) {
    for (let j = 0; j < s.n; j++) { const i = (j + s.k) % s.n, p = s.p[i]; if (s.i[i] >= 0 || p.h || p.z > EDGE + 0.45) continue; const k = s.g.findIndex((v, k) => v === 1 && abs(doorX(k) - p.x) < 0.78); if (k < 0) continue; s.g[k] = 2 + i; s.i[i] = k; const v = s.o === 1 ? (s.k === TRAINS - 1 ? 5 : 3) : GIVE[s.c]; s.c++; s.pts[i] += v; emit(s, 'sit' + 'abcde'[v - 1], i, p.x, p.z); }
    if (s.c >= s.o || u >= OPEN) { s.f = 2; s.w = s.t; emit(s, 'leave'); }
  } else if (s.f === 2 && u >= GO) { if (++s.k >= TRAINS) { s.over = 1; return; } const was = s.i.slice(); next(s); for (let i = 0; i < s.n; i++) if (was[i] >= 0) { Object.assign(s.p[i], { x: clamp((i - (s.n - 1) / 2) * 2.2 + between(s, -0.5, 0.5), -WIDE, WIDE), z: between(s, 0.8, 1.8), h: 0, d: 0, a: Math.PI }); emit(s, 'back', i, s.p[i].x, s.p[i].z); } }
  if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) { // it strolls about, runs to the open door that is nearest to it, sometimes to one where somebody else will be first
  const p = s.p[i], m = s.b[i]; if (s.i[i] >= 0) return { x: 0, y: 0, tap: false };
  if (s.f === 1) { let best = -1, d = 1e9; if (m[2] !== s.k + 100) { m[2] = s.k + 100; m[1] = s.t + round(between(s, 0, 3)); m[0] = -1; } if (s.t < m[1]) return { x: 0, y: 0, tap: false }; if (m[0] < 0 || s.g[m[0]] !== 1) { s.g.forEach((v, k) => { if (v !== 1) return; let e = abs(doorX(k) - p.x) + between(s, 0, 1.6); for (let j = 0; j < s.n; j++) if (j !== i && s.i[j] < 0 && abs(doorX(k) - s.p[j].x) < abs(doorX(k) - p.x) - 0.8) e += 1.5; if (e < d) { d = e; best = k; } }); m[0] = best; } if (m[0] < 0) return { x: 0, y: 0, tap: false }; const side = abs(doorX(m[0]) - p.x), [x, y] = toward(p, doorX(m[0]), side > 0.7 ? EDGE + 0.7 : EDGE - 0.6), [j, e] = nearest(s, i, k => s.i[k] < 0); return { x, y, tap: !p.c && (side > 1.7 && abs(p.vx) > 3 && rnd(s) < 0.22 || side < 0.5 && p.z - EDGE > 1.2 && rnd(s) < 0.1 || j >= 0 && e < 1.7 && rnd(s) < 0.04) }; }
  if (s.t >= m[1] || m[2] > 99) { m[2] = 0; m[0] = between(s, -2.7, 2.7); m[1] = s.t + 20 + round(rnd(s) * 30); } const [x, y] = toward(p, m[0], -1.0, 0.6); return { x, y, tap: false };
}
