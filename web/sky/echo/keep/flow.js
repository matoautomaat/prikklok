// THE LAVA: how it runs. A lake with stones in it becomes a small map: which way the lava goes, how fast, how hot, how far the nearest stone is.
// It is worked out like water that seeks its way: it comes in at the west side and at the springs, it goes out over the east side, and nothing goes through a stone.
// The bed is uneven, so the current gathers in streams that part and meet again. Same stones, same map: nothing here is by chance.
//   const F = createFlow({ x, z, hx, hz }, { walls, floors, springs })   F.step() -> true when done   F.vx F.vz F.hot F.near   F.at(x, z, out)   F.pack() -> bytes
//     walls: [x0, z0, x1, z1, ...] lines where stone goes through the surface;  floors: [{ x, z, hx, hz } or { x, z, r }] what hangs above it;  springs: [{ x, z, r, q }]
import { rng } from '../rules/rand.js';
const { min, max, abs, hypot, exp, sqrt, floor, ceil } = Math, CELL = 1, FAST = 2.6, FAR = 8;
export const SPEED = FAST, REACH = FAR;

export function lattice(R, q) { // soft noise that goes on at its edges
  const g = Float32Array.from({ length: q * q }, () => R()), s = k => k * k * (3 - 2 * k), m = i => ((i % q) + q) % q;
  return (x, y) => { const i = floor(x), j = floor(y), f = s(x - i), h = s(y - j), a = m(j) * q, b = m(j + 1) * q, c = m(i), d = m(i + 1); return (g[a + c] * (1 - f) + g[a + d] * f) * (1 - h) + (g[b + c] * (1 - f) + g[b + d] * f) * h; };
}

export function createFlow(lake, { walls = [], floors = [], springs = [] } = {}) {
  const W = max(16, ceil(lake.hx * 2 / CELL / 4) * 4), H = max(16, ceil(lake.hz * 2 / CELL / 4) * 4), n = W * H, X0 = lake.x - lake.hx, Z0 = lake.z - lake.hz, sx = W / (lake.hx * 2), sz = H / (lake.hz * 2);
  const solid = new Uint8Array(n), bed = new Float32Array(n), near = new Float32Array(n), vx = new Float32Array(n), vz = new Float32Array(n), hot = new Float32Array(n), add = new Float32Array(n), shade = new Float32Array(n); let P = null, done = false;
  const jobs = [];
  jobs.push(() => {
    for (let i = 0; i < walls.length; i += 4) { const a = (walls[i] - X0) * sx, b = (walls[i + 1] - Z0) * sz, c = (walls[i + 2] - X0) * sx, d = (walls[i + 3] - Z0) * sz, k = ceil(max(abs(c - a), abs(d - b)) * 2) + 1; for (let j = 0; j <= k; j++) { const x = floor(a + (c - a) * j / k), y = floor(b + (d - b) * j / k); if (x >= 0 && y >= 0 && x < W && y < H) solid[y * W + x] = 1; } }
    // what lies inside a ring of stone is stone as well: only what can be reached from the side is lava
    const seen = new Uint8Array(n), q = []; for (let y = 0; y < H; y++) for (const x of [0, W - 1]) { const i = y * W + x; if (!solid[i]) { seen[i] = 1; q.push(i); } } for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { const i = y * W + x; if (!solid[i] && !seen[i]) { seen[i] = 1; q.push(i); } }
    while (q.length) { const i = q.pop(), x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < n && !seen[j] && !solid[j]) { seen[j] = 1; q.push(j); } }
    for (let i = 0; i < n; i++) { if (!seen[i]) solid[i] = 1; near[i] = solid[i] ? 0 : 1e3; }
    const D = Math.SQRT2; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let d = near[i]; if (x) d = min(d, near[i - 1] + 1); if (y) { d = min(d, near[i - W] + 1); if (x) d = min(d, near[i - W - 1] + D); if (x < W - 1) d = min(d, near[i - W + 1] + D); } near[i] = d; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; let d = near[i]; if (x < W - 1) d = min(d, near[i + 1] + 1); if (y < H - 1) { d = min(d, near[i + W] + 1); if (x) d = min(d, near[i + W - 1] + D); if (x < W - 1) d = min(d, near[i + W + 1] + D); } near[i] = d; }
  });
  jobs.push(() => { // the bed: ridges of soft noise are the beds of the streams; under a floor it is shallow, so most of it goes round
    const R = rng(77), a = lattice(R, 64), b = lattice(R, 64), c = lattice(R, 64), wide = 26, ridge = v => max(0, 1 - abs(v * 2 - 1) * 2.9);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, u = X0 + (x + .5) / sx + 4096, w = Z0 + (y + .5) / sz + 4096, k = c(u / 9, w / 9) - .5, p = ridge(a(u / (wide * 1.7) + k * .35, w / wide + k * .5)), q = ridge(b(u / (wide * 1.25) - k * .3, w / (wide * .8) + k * .4)), r = max(p, q * .92); bed[i] = solid[i] ? 0 : .03 + r ** 1.5 * 1.25 + .03 * c(u / 5, w / 5); }
    for (const f of floors) { const rx = f.hx ?? f.r, rz = f.hz ?? f.r, m = 5; for (let y = max(0, floor((f.z - rz - m - Z0) * sz)); y < min(H, (f.z + rz + m - Z0) * sz); y++) for (let x = max(0, floor((f.x - rx - m - X0) * sx)); x < min(W, (f.x + rx + m - X0) * sx); x++) { const u = X0 + (x + .5) / sx - f.x, w = Z0 + (y + .5) / sz - f.z, d = f.hx === undefined ? hypot(u, w) - f.r : hypot(max(0, abs(u) - rx), max(0, abs(w) - rz)), i = y * W + x; if (d <= 0) bed[i] *= .3; shade[i] = max(shade[i], (f.calm ?? 0) * max(0, 1 - max(0, d) / m)); } }
    for (const s of springs) { const r = max(1.2, s.r || 2), l = []; for (let y = max(0, floor((s.z - r - Z0) * sz)); y < min(H, (s.z + r - Z0) * sz + 1); y++) for (let x = max(0, floor((s.x - r - X0) * sx)); x < min(W, (s.x + r - X0) * sx + 1); x++) { const i = y * W + x, d = hypot(X0 + (x + .5) / sx - s.x, Z0 + (y + .5) / sz - s.z); if (d < r && !solid[i]) l.push(i); } for (const i of l) add[i] += (s.q ?? 1) * 1.1 / l.length; }
  });
  // the height of the lava everywhere, first coarse, then finer (each time what was found is the start of the next)
  const level = (k, rounds) => { const w = W / k, h = H / k; let B, A, S, p;
    jobs.push(() => { B = new Float32Array(w * h); A = new Float32Array(w * h); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = floor(y / k) * w + floor(x / k); B[j] += bed[y * W + x] / k / k; A[j] += add[y * W + x]; }
      p = new Float32Array(w * h); const o = P; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p[y * w + x] = o ? o[floor(y / 2) * (w / 2) + floor(x / 2)] : 1 - (x + .5) / w; P = p; });
    const some = k === 1 ? 3 : k === 2 ? 10 : 40; for (let r = 0; r < rounds; r += some) jobs.push(() => { for (let q = 0; q < some; q++) for (let c = 0; c < 2; c++) for (let y = 0; y < h; y++) for (let x = (y + c) & 1; x < w; x += 2) { const i = y * w + x, b = B[i]; if (b < 1e-4) continue; let s = A[i] / w, t = 0, j, m; // springs: what comes in here
        if (x) { j = i - 1; m = B[j] * b * 2 / (B[j] + b); s += p[j] * m; t += m; } else { s += b * 2; t += b * 2; } if (x < w - 1) { j = i + 1; m = B[j] * b * 2 / (B[j] + b); s += p[j] * m; t += m; } else t += b * 2;
        if (y) { j = i - w; m = B[j] * b * 2 / (B[j] + b); s += p[j] * m; t += m; } if (y < h - 1) { j = i + w; m = B[j] * b * 2 / (B[j] + b); s += p[j] * m; t += m; } p[i] += (s / t - p[i]) * 1.72; } }); };
  level(4, 160); level(2, 90); level(1, 60);
  jobs.push(() => { const m = (i, j) => bed[i] * bed[j] * 2 / (bed[i] + bed[j] || 1), l = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (solid[i]) continue; const a = x ? m(i, i - 1) * (P[i - 1] - P[i]) : null, b = x < W - 1 ? m(i, i + 1) * (P[i] - P[i + 1]) : null, c = y ? m(i, i - W) * (P[i - W] - P[i]) : 0, d = y < H - 1 ? m(i, i + W) * (P[i] - P[i + W]) : 0; vx[i] = ((a ?? b) + (b ?? a)) / 2; vz[i] = (c + d) / 2; l.push(hypot(vx[i], vz[i])); }
    l.sort((a, b) => a - b); const top = l[floor(l.length * .93)] || 1, rank = s => { let a = 0, b = l.length; while (a < b) { const c = (a + b) >> 1; if (l[c] < s) a = c + 1; else b = c; } return a / l.length; }; // heat goes by rank: whatever stones stand there, about a third is river and the rest has a skin
    // the strongest streams run at full speed; the rest is lifted, so that nothing stands still
    for (let i = 0; i < n; i++) { const s = hypot(vx[i], vz[i]); if (!s) continue; const k = min(1, s / top), q = .2 + (FAST - .25) * k ** .85; hot[i] = rank(s) ** 1.65; vx[i] *= q / s; vz[i] *= q / s; } });
  jobs.push(() => { for (const f of [vx, vz, hot]) { const o = f.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, t = 0; const i = y * W + x; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= W || v >= H || solid[v * W + u]) continue; const k = (2 - abs(a)) * (2 - abs(b)); s += o[v * W + u] * k; t += k; } f[i] = t ? s / t : 0; } }
    for (let i = 0; i < n; i++) { hot[i] = min(1, hot[i] * (1 - .45 * shade[i])); }
    for (const s of springs) { const r = max(1.2, s.r || 2) * 2.1; for (let y = max(0, floor((s.z - r - Z0) * sz)); y < min(H, (s.z + r - Z0) * sz); y++) for (let x = max(0, floor((s.x - r - X0) * sx)); x < min(W, (s.x + r - X0) * sx); x++) { const i = y * W + x, d = hypot(X0 + (x + .5) / sx - s.x, Z0 + (y + .5) / sz - s.z) / r; if (d < 1 && !solid[i]) hot[i] = max(hot[i], .95 * min(1, (1 - d) * 1.6)); } } // where it comes in it is hottest
    done = true; });
  return {
    W, H, vx, vz, hot, near, solid, step() { jobs.shift()?.(); return done; }, all() { while (!done) jobs.shift()(); return this; },
    at(x, z, o) { const u = floor((x - X0) * sx), w = floor((z - Z0) * sz); if (u < 0 || w < 0 || u >= W || w >= H) { o.near = 0; o.x = o.z = o.hot = 0; return o; } const i = w * W + u; o.x = vx[i]; o.z = vz[i]; o.hot = hot[i]; o.near = near[i] / sx; return o; },
    pack() { const d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { d[i * 4] = 127.5 + vx[i] / FAST * 127; d[i * 4 + 1] = 127.5 + vz[i] / FAST * 127; d[i * 4 + 2] = hot[i] * 255; d[i * 4 + 3] = min(1, near[i] / sx / FAR) * 255; } return d; },
  };
}
// the lines where the triangles of a shape go through the height y
export function cut(P, y, out = []) { for (let i = 0; i + 8 < P.length; i += 9) { const h = [P[i + 1] - y, P[i + 4] - y, P[i + 7] - y]; if (h[0] > 0 === h[1] > 0 && h[1] > 0 === h[2] > 0) continue; for (let k = 0; k < 3; k++) { const a = i + k * 3, b = i + (k + 1) % 3 * 3, p = h[k], q = h[(k + 1) % 3]; if (p > 0 === q > 0) continue; const u = p / (p - q); out.push(P[a] + (P[b] - P[a]) * u, P[a + 2] + (P[b + 2] - P[a + 2]) * u); } } return out; }
