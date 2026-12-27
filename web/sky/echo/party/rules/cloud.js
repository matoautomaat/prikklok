// CLOUD HOP: nine clouds, on some of them lie coins. Everybody picks one at the same time and nobody sees yours; then all hop at once. Alone on it: the coins are yours.
// Two on one cloud: it turns grey and sinks with both. In the last two hops there is much more on them.
// s.g[k]: the coins on cloud k   s.at[i]: the cloud you are on   s.to[i]: the one you picked (-1: none yet)   s.k: which hop   s.f: 0 picking, 1 in the air, 2 what came of it   s.w: when that began   s.no[i]: 1 when you sink
import { HZ, base, rnd, between, emit } from './more.js';
export const secs = 33, hands = 'tap', GAP = 3.2, HOP = Array.from({ length: 9 }, (_, i) => [(i % 3 - 1) * GAP, (Math.floor(i / 3) - 1) * GAP]), PICK = 82, AIR = 18, SEE = 38, HOPS = 7;
export const seat = (s, i, k) => { const l = []; for (let j = 0; j < s.n; j++) if (s.to[j] === k) l.push(j); const n = l.length, a = l.indexOf(i) / Math.max(1, n) * 6.283 + 0.5; return n < 2 ? HOP[k] : [HOP[k][0] + Math.cos(a) * 0.62, HOP[k][1] + Math.sin(a) * 0.62]; }; // together on one: next to each other
function lay(s) { // never where somebody stands: whoever stays has nothing
  const free = []; for (let k = 0; k < 9; k++) { s.g[k] = 0; if (!s.at.includes(k)) free.push(k); } const rich = s.k >= HOPS - 2, n = Math.min(free.length, s.n + 1); for (let j = 0; j < n; j++) { const k = free.splice(Math.floor(rnd(s) * free.length), 1)[0]; s.g[k] = rich ? 3 + Math.floor(rnd(s) * 3) : j === 0 ? 5 : 1 + Math.floor(rnd(s) * 3.4); } s.to.fill(-1); s.no.fill(0); s.f = 0; s.w = s.t; for (let i = 0; i < s.n; i++) s.b[i][0] = s.t + Math.round(between(s, 14, PICK - 12));
}
export const start = (seed, n) => { const s = base(seed, n, secs, { g: Array(9).fill(0), at: [6, 8, 0, 2].slice(0, n), to: Array(n).fill(-1), no: Array(n).fill(0), k: 0, f: 0, w: 0 }); lay(s); for (let i = 0; i < n; i++) { [s.p[i].x, s.p[i].z] = HOP[s.at[i]]; s.p[i].a = 0; } return s; };
export function step(s, I) {
  const u = s.t - s.w;
  if (s.f === 0) { for (let i = 0; i < s.n; i++) { const c = I[i].c; if (I[i].tap && Number.isInteger(c) && c >= 0 && c < 9 && c !== s.to[i]) { s.to[i] = c; emit(s, 'pick', i, ...HOP[c]); } } if (u >= PICK) { for (let i = 0; i < s.n; i++) if (s.to[i] < 0) s.to[i] = s.at[i]; s.f = 1; s.w = s.t; emit(s, 'hop'); } }
  else if (s.f === 1) {
    const k = Math.min(1, u / AIR); for (let i = 0; i < s.n; i++) { const q = s.p[i], [x, z] = seat(s, i, s.to[i]), [a, b] = HOP[s.at[i]]; q.x = a + (x - a) * k; q.z = b + (z - b) * k; if (x !== a || z !== b) q.a = Math.atan2(x - a, z - b); }
    if (u >= AIR) { s.f = 2; s.w = s.t; for (let i = 0; i < s.n; i++) { const c = s.to[i], two = s.to.some((v, j) => j !== i && v === c); s.at[i] = c; s.p[i].a = 0; if (two) { s.no[i] = 1; emit(s, 'sink', i, s.p[i].x, s.p[i].z); } else if (s.g[c]) { const v = s.g[c]; s.pts[i] += v; s.g[c] = 0; emit(s, 'coin' + 'abcde'[v - 1], i, s.p[i].x, s.p[i].z); } } }
  } else if (u >= SEE) { if (++s.k >= HOPS) { s.over = 1; return; } for (let i = 0; i < s.n; i++) if (s.no[i]) { let c = 0; do c = Math.floor(rnd(s) * 9); while (s.at.some((v, j) => j !== i && v === c)); s.at[i] = c; [s.p[i].x, s.p[i].z] = HOP[c]; } lay(s); }
  if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) { // the more there lies, the more it wants it, but it is afraid of company
  const m = s.b[i]; if (s.f || m[2] === s.k + 1 || s.t < m[0]) return { x: 0, y: 0, tap: false, c: m[1] }; let sum = 0; for (const v of s.g) sum += v ? v + 0.6 : 0.12; let r = rnd(s) * sum, c = 0; for (let k = 0; k < 9; k++) { r -= s.g[k] ? s.g[k] + 0.6 : 0.12; if (r <= 0) { c = k; break; } } m[1] = c; m[2] = s.k + 1; return { x: 0, y: 0, tap: true, c };
}
