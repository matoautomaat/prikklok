// WOLKENTUIN, the fair: the numbers of the rides. Where every car, gondola, mount and chair is at time t, and how it leans. Nothing but sums: no
// picture, so node can measure how a ride feels (tests/sky/fair.test.mjs), and every phone sees the same, because t is the clock of the world.
// A place is { x, y, z, f: [ahead], u: [up] }, y is where you sit. The tracks are soft lines through points (cubic B-splines: no jerk where two pieces meet).
const { sin, cos, min, max, sqrt, abs, PI, hypot, floor, round, exp, tan, atan } = Math, TAU = PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, soft = k => { k = clamp(k, 0, 1); return k * k * k * (k * (k * 6 - 15) + 10); }, mod = (a, b) => ((a % b) + b) % b;
export const place = () => ({ x: 0, y: 0, z: 0, f: [0, 0, 1], u: [0, 1, 0], v: 0, s: 0, roll: 0, loop: 0 });
const norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; };

// where everything stands (x east, z south), in metres of the land
export const AT = {
  arch: [0, 31], square: [0, -3], fountain: [0, -3, 4.2], wheel: [0, -34], carousel: [-27, 5], swing: [27, 5], pond: [-31, -24], ghost: [36, -24], tower: [41, 19], coaster: [-46, 18],
};

// ------------------------------------------------------------------ the big wheel: 16 gondolas, once round in 96 s, always turning
export const WHEEL = { x: AT.wheel[0], z: AT.wheel[1], y: 18.9, r: 15.7, n: 16, T: 96, seat: 1.62 }; // seat: how far below its axle you sit
export function wheel(i, t, o) {
  const a = TAU * (i / WHEEL.n + t / WHEEL.T), sway = 0.035 * sin(t * 0.8 + i * 1.7);
  o.x = WHEEL.x + WHEEL.r * sin(a) + WHEEL.seat * sin(sway); o.y = WHEEL.y - WHEEL.r * cos(a) - WHEEL.seat * cos(sway); o.z = WHEEL.z; o.f[0] = 0; o.f[1] = 0; o.f[2] = 1; o.u[0] = -sin(sway); o.u[1] = cos(sway); o.u[2] = 0; o.v = TAU * WHEEL.r / WHEEL.T; return o;
}
export const wheelAt = t => TAU * t / WHEEL.T; // how far it has turned
export const wheelNext = t => mod(-round(t / WHEEL.T * WHEEL.n), WHEEL.n); // which gondola is lowest

// ------------------------------------------------------------------ the carousel: eight mounts, round in 17 s, each up and down in its own time
export const CAROUSEL = { x: AT.carousel[0], z: AT.carousel[1], r: 4.7, n: 8, T: 17, y: 1.5, up: 0.32, beat: 3.4, floor: 0.45, deck: 6.2 };
export function mount(i, t, o) {
  const a = TAU * (i / CAROUSEL.n + t / CAROUSEL.T), p = TAU * t / CAROUSEL.beat + i * TAU * 0.375;
  o.x = CAROUSEL.x + CAROUSEL.r * sin(a); o.z = CAROUSEL.z + CAROUSEL.r * cos(a); o.y = CAROUSEL.y + CAROUSEL.up * sin(p); const n = 0.07 * cos(p); norm(Object.assign(o.f, [cos(a), n, -sin(a)])); o.u[0] = -cos(a) * n; o.u[1] = 1; o.u[2] = sin(a) * n; norm(o.u); o.v = TAU * CAROUSEL.r / CAROUSEL.T; return o;
}
// who carries you: [creature, form, how tall (m), where its back is: up and along, in its own height]. TALL: so far its feet hang under the middle of the stroke, so they never go through the deck
export const TALL = 0.72, MOUNTS = [['bambas', 0, 1.3, 0.74, -0.1], ['tingel', 0, 1.35, 0.76, -0.22], ['porsela', 0, 1.1, 1.1, -0.16], ['dakko', 0, 1.05, 1.1, -0.05], ['lumi', 0, 1.25, 0.9, -0.15], ['vonkel', 0, 1.2, 0.81, -0.1], ['mosso', 0, 1.1, 0.99, -0.26], ['inkra', 0, 1.0, 1.18, -0.2]];
export const saddle = i => MOUNTS[i][2] * MOUNTS[i][3] - TALL;
export const carouselAt = t => TAU * t / CAROUSEL.T;

// ------------------------------------------------------------------ the swings: the crown turns faster and slower, and the chairs swing out with it
export const SWING = { x: AT.swing[0], z: AT.swing[1], y: 8.3, r: 4.8, n: 14, L: 5.3, w: 0.86, dw: 0.2, T: 34, lean: 0.085 };
export const swingAt = t => SWING.w * t - SWING.dw * SWING.T / TAU * cos(TAU * t / SWING.T);
export const swingOut = t => { const w = SWING.w + SWING.dw * sin(TAU * (t - 0.9) / SWING.T); let a = 0.4; for (let i = 0; i < 5; i++) a = atan(w * w * (SWING.r + SWING.L * sin(a)) / 9.8); return a; }; // the chairs follow a little later
export function chair(i, t, o) {
  const a = swingAt(t) + TAU * i / SWING.n, q = swingOut(t), tilt = SWING.lean, b = a - t * 0.31, px = SWING.r * sin(a), pz = SWING.r * cos(a), py = SWING.y + SWING.r * tilt * cos(b); // the crown leans, and where it leans to goes round slowly
  const e = q + tilt * 0.8 * cos(b), rx = sin(a), rz = cos(a);
  o.px = SWING.x + px; o.py = py; o.pz = SWING.z + pz; o.x = o.px + SWING.L * sin(e) * rx; o.y = py - SWING.L * cos(e); o.z = o.pz + SWING.L * sin(e) * rz; o.u[0] = -sin(e) * rx; o.u[1] = cos(e); o.u[2] = -sin(e) * rz; o.f[0] = rz; o.f[1] = 0; o.f[2] = -rx; o.v = SWING.w * (SWING.r + SWING.L * sin(e)); return o;
}

// ------------------------------------------------------------------ the tower: a car on each side, one of them always down. Slowly up, a look round, and down
export const TOWER = { x: AT.tower[0], z: AT.tower[1], r: 1.75, top: 25, T: 20, stay: 5, seat: 1.05 };
const FALL = (() => { // how high after the start (s): up in 6.6 s, still for 1.6 s, then let go, caught softly, and the last bit slowly
  const dt = 1 / 120, n = round((TOWER.T - TOWER.stay) / dt), y = new Float64Array(n + 2); let v = 0, h = 0, k = 0; const up = 6.6, wait = 1.5, t1 = up + wait;
  for (let i = 0; i <= n; i++) { const t = i * dt; if (t < t1) { h = TOWER.top * soft(t / up); v = 0; } else { const q = t - t1, a = q < 0.25 ? -8.2 * soft(q / 0.25) : h > 11.5 && !k ? -8.2 : (k ||= q, mix(-8.2, 17.5, soft((q - k) / 0.35))); v += a * dt; if (k && v > -1.9) v = mix(v, -min(1.9, max(0, h) * 0.95), 1 - exp(-dt * 9)); h += v * dt; if (h < 0) h = v = 0; } y[i] = h; }
  const end = y[n]; for (let i = 0; i <= n + 1; i++) y[i] = max(0, (y[min(i, n)] - end * soft((i * dt - t1 - 2.5) / 4))); return { dt, y, n };
})();
export const towerUp = q => { q -= TOWER.stay; if (q <= 0) return 0; const i = q / FALL.dt, j = min(FALL.n, floor(i)), k = i - j; return mix(FALL.y[j], FALL.y[min(FALL.n, j + 1)], k); };
export const towerQ = (i, t) => mod(t + i * TOWER.T / 4, TOWER.T); // seconds since this one came down
export function cabin(i, t, o) { const a = i * PI / 2, y = towerUp(towerQ(i, t)); o.x = TOWER.x + TOWER.r * sin(a); o.z = TOWER.z + TOWER.r * cos(a); o.y = TOWER.seat + y; o.f[0] = sin(a); o.f[1] = 0; o.f[2] = cos(a); o.u[0] = o.u[2] = 0; o.u[1] = 1; o.v = (y - towerUp(towerQ(i, t) - 0.02)) / 0.02; return o; }

// ------------------------------------------------------------------ the pond: three boats that sail about by themselves (yours is played on your own phone)
export const POND = { x: AT.pond[0], z: AT.pond[1], r: 11.5, y: -0.42, boat: 1.05, n: 3, dock: [9.2, 6.4] };
export function sailor(i, t, o) {
  const p = q => { const w = [0.23, -0.19, 0.27][i], a = q * w + i * 2.1 + 0.7, r = [7.6, 5.2, 3.4][i] + 1.1 * sin(q * 0.17 + i * 2); return [POND.x + r * sin(a) + 1.3 * sin(q * 0.07 + i), POND.z + r * 0.9 * cos(a) + 1.1 * cos(q * 0.09 + i * 2)]; };
  const [x, z] = p(t), [x1, z1] = p(t + 0.35), l = hypot(x1 - x, z1 - z) || 1; o.x = x; o.z = z; o.y = POND.y + 0.05 * sin(t * 1.7 + i); o.f[0] = (x1 - x) / l; o.f[1] = 0; o.f[2] = (z1 - z) / l; o.u[0] = 0.03 * sin(t * 1.3 + i); o.u[1] = 1; o.u[2] = 0.03 * cos(t * 1.1 + i); norm(o.u); o.v = l / 0.35; return o;
}

// ------------------------------------------------------------------ a track: a closed soft line through points, and how fast you are where
const DS = 0.5;
function spline(P) { // points -> places every DS metres
  const n = P.length, raw = [], at = (i, u) => { const a = P[mod(i - 1, n)], b = P[mod(i, n)], c = P[mod(i + 1, n)], d = P[mod(i + 2, n)], u2 = u * u, u3 = u2 * u, w = [(1 - u) ** 3 / 6, (3 * u3 - 6 * u2 + 4) / 6, (-3 * u3 + 3 * u2 + 3 * u + 1) / 6, u3 / 6]; return [0, 1, 2].map(k => a[k] * w[0] + b[k] * w[1] + c[k] * w[2] + d[k] * w[3]); };
  for (let i = 0; i < n; i++) for (let j = 0; j < 40; j++) raw.push(at(i, j / 40)); const m = raw.length, len = new Float64Array(m + 1); for (let i = 0; i < m; i++) { const a = raw[i], b = raw[(i + 1) % m]; len[i + 1] = len[i] + hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); }
  const L = len[m], N = round(L / DS), ds = L / N, p = []; let j = 0; for (let i = 0; i < N; i++) { const s = i * ds; while (len[j + 1] < s) j++; const k = (s - len[j]) / (len[j + 1] - len[j]), a = raw[j], b = raw[(j + 1) % m]; p.push([mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]); }
  return { p, L, N, ds };
}
const blur = (a, N, r) => { let b = a; for (let pass = 0; pass < 3; pass++) { const c = new Float64Array(N); let sum = 0; for (let i = -r; i <= r; i++) sum += b[mod(i, N)]; for (let i = 0; i < N; i++) { c[i] = sum / (2 * r + 1); sum += b[(i + r + 1) % N] - b[mod(i - r, N)]; } b = c; } return b; };
// speed(track) -> how fast (m/s) at every step, without start and stop; home: metres along the line where it stands still
export function makeTrack(P, { speed, home, stay, bank = 1, go = 1.7, stop = 2.6, loop = null, seat = 0.62, most = 24, spin = 1.7 }) {
  const T = spline(P), { p, N, ds, L } = T, I = i => mod(i, N), f = [], c = []; T.home = home; T.seat = seat;
  for (let i = 0; i < N; i++) { const a = p[I(i - 1)], b = p[I(i + 1)]; f.push(norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]])); }
  for (let i = 0; i < N; i++) { const a = f[I(i - 2)], b = f[I(i + 2)]; c.push([0, 1, 2].map(k => (b[k] - a[k]) / (4 * ds))); } // which way it bends, 1/m
  T.w = new Float64Array(N); if (loop) for (let i = 0; i < N; i++) { const q = p[i], d = hypot(q[2] - loop.z, q[1] - loop.y); T.w[i] = q[0] > loop.x0 && abs(q[2] - loop.z) < loop.r * 1.6 && (q[1] > loop.y - loop.r * 0.55 || abs(q[2] - loop.z) < loop.r * 0.5) && c[i][1] ** 2 + c[i][2] ** 2 > 0.002 ? 1 : 0; void d; } T.w = blur(T.w, N, round(3 / ds));
  let v = speed(T); for (let i = 0; i < N; i++) { const k = hypot(...c[i]) || 1e-6; v[i] = min(v[i], sqrt(most / k), spin / k); } v = blur(v, N, round(3.5 / ds)); // never so fast that a bend would throw the lens about
  // banking: up is where your weight would point to if the car were a bowl of soup
  const g = 9.8, U = [0, 1, 2].map(() => new Float64Array(N)); for (let i = 0; i < N; i++) { const q = v[i] * v[i], t = f[i], k = T.w[i], cl = hypot(...c[i]) || 1, h = hypot(t[0], t[2]) || 1, sx = -t[2] / h, sz = t[0] / h, lat = clamp((c[i][0] * sx + c[i][2] * sz) * q * bank, -13, 13); const a = [lat * sx, g, lat * sz], l = hypot(...a); for (let j = 0; j < 3; j++) U[j][i] = mix(a[j] / l, c[i][j] / cl, k); }
  const B = U.map(a => blur(a, N, round(2.5 / ds))); T.f = f; T.u = f.map((t, i) => { const u = [B[0][i], B[1][i], B[2][i]], d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; return norm([u[0] - d * t[0], u[1] - d * t[1], u[2] - d * t[2]]); });
  // when you are where: from standing at home, round, to standing at home
  const hi = round(home / ds), M = N * 24, sub = ds / 24, V = s => { const a = v[I(hi + floor(s / ds))], b = v[I(hi + floor(s / ds) + 1)], k = s / ds - floor(s / ds); return min(mix(a, b, k), sqrt(2 * go * s + 0.0004), sqrt(2 * stop * max(0, L - s) + 0.0004)); };
  const time = new Float64Array(M + 1); for (let i = 0; i < M; i++) time[i + 1] = time[i] + sub / max(0.02, (V(i * sub) + V((i + 1) * sub)) / 2); T.ride = time[M]; T.stay = stay; T.T = T.ride + stay; T.v = v;
  const DT = 1 / 30, K = Math.ceil(T.ride / DT), tab = new Float64Array(K + 2); let j = 0; for (let i = 0; i <= K; i++) { const t = min(T.ride, i * DT); while (j < M - 1 && time[j + 1] < t) j++; tab[i] = (j + clamp((t - time[j]) / (time[j + 1] - time[j]), 0, 1)) * sub; } tab[K] = tab[K + 1] = L; T.tab = blurEnds(tab, K); T.dt = DT; T.K = K; return T;
}
const blurEnds = (a, K) => { const b = a.slice(); for (let i = 3; i <= K - 3; i++) b[i] = (a[i - 2] + a[i + 2] + 4 * (a[i - 1] + a[i + 1]) + 6 * a[i]) / 16; return b; };
export function along(T, q) { q = clamp(q, 0, T.ride); const x = q / T.dt, i = min(T.K - 1, floor(x)), k = x - i, a = T.tab[max(0, i - 1)], b = T.tab[i], c = T.tab[i + 1], d = T.tab[min(T.K, i + 2)]; return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k); } // seconds since it left -> metres
export function rail(T, s, o) { // the place at s metres from home
  const x = mod(T.home + s, T.L) / T.ds, i = floor(x), k = x - i, N = T.N, j = m => mod(i + m, N), a = T.p[j(-1)], b = T.p[j(0)], c = T.p[j(1)], d = T.p[j(2)], q = n => 0.5 * (2 * b[n] + (c[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * k * k + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * k * k * k);
  o.x = q(0); o.y = q(1); o.z = q(2); const f0 = T.f[j(0)], f1 = T.f[j(1)], u0 = T.u[j(0)], u1 = T.u[j(1)]; for (let n = 0; n < 3; n++) { o.f[n] = mix(f0[n], f1[n], k); o.u[n] = mix(u0[n], u1[n], k); } norm(o.f); norm(o.u); o.v = mix(T.v[j(0)], T.v[j(1)], k); o.loop = mix(T.w[j(0)], T.w[j(1)], k); o.s = s; return o;
}
// where a car is: train i of the n that go round one after the other, back: metres behind the first car
export function car(T, i, n, t, back, o) { const q = mod(t + i * T.T / n, T.T), s = q < T.stay ? 0 : along(T, q - T.stay); rail(T, s - back, o); o.q = q; return o; }
export const here = (T, i, n, t) => mod(t + i * T.T / n, T.T) < T.stay; // it stands at the platform

// ------------------------------------------------------------------ the roller coaster: up the west side, over the edge in the north, through the falling water, the loop in the east, and home over the gate
const LOOP = (() => { // a loop that bends in and out softly: how strongly it bends goes as 1 - cos
  const L = 92, n = 900, q = []; let a = 0, z = 0, y = 0; for (let i = 0; i <= n; i++) { if (i % 50 === 0) q.push([3.4 * soft(i / n), y, z]); a += TAU / n * (1 - cos(TAU * (i + 0.5) / n)) ; z += cos(a) * L / n; y += sin(a) * L / n; } return q;
})();
const AX = 58.6, AZ = -26, AY = 1.3, END = LOOP[LOOP.length - 1][2];
export const RING = { x0: AX - 4, z: AZ + END / 2, y: AY + Math.max(...LOOP.map(q => q[1])) / 2, r: Math.max(...LOOP.map(q => q[1])) / 2, top: AY + Math.max(...LOOP.map(q => q[1])) };
const HALL = [[-46, 1, 38], [-46, 1, 32], [-46, 1, 26], [-46, 1, 20], [-46, 1, 14], [-46.2, 1.1, 8]];
const UP = [[-47.6, 2, 1.5], [-50.6, 4.9, -5], [-54.2, 8.7, -11.8], [-57, 12.7, -18.8], [-57.4, 16.7, -26.2], [-54.8, 20.5, -33], [-49.8, 23.6, -38.6], [-43.2, 25, -42.8], [-36, 24.8, -46]];
const OVER = [[-28.6, 22, -49.4], [-21, 16, -53.4], [-13.2, 8.6, -57.8], [-5, 1.6, -62], [4, -3.2, -65], [13.6, -5, -66], [23.2, -4.2, -65], [32.2, -1.4, -62], [40.6, 2, -57], [48, 3.4, -50], [53.8, 2.6, -42], [57.2, 1.6, -34]];
const BACK = [[AX + 3.4, AY + 0.2, AZ + END + 7], [60.6, 3.8, 28], [56.6, 7.4, 33.4], [50.2, 10.8, 37], [42.8, 11.8, 38.6], [35.2, 9.8, 38.4], [27.6, 6.8, 37.6], [19.8, 6.4, 37.2], [12, 7.9, 37.4], [4, 9, 37.8], [-4, 9, 38], [-12, 7.8, 38.4], [-20, 5.6, 39.6], [-28, 3.4, 41.6], [-35.4, 1.8, 43.2], [-41.6, 1.1, 43]];
const loop = LOOP.map(q => [AX + q[0], AY + q[1], AZ + q[2]]), under = [0.2, 0.4, 0.6, 0.8, 1].map(k => [AX + 3.4 * k, AY + 0.15, AZ + (END + 2) * k]).slice(0, -1);
const FAST = T => { const { p, N, ds } = T, v = new Float64Array(N); let top = 0; for (let i = 0; i < N; i++) if (p[i][1] > p[top][1]) top = i; let e = 0; for (let j = 0; j < N; j++) { const i = mod(top + j, N), y = p[i][1]; e = sqrt(max(30, 36 + 2 * 8.4 * (p[top][1] - y) - j * ds * 0.30)); const left = T.L - ds * mod(i - round(T.home / ds), N); v[i] = min(e, i > round(T.home / ds) && i <= top ? 6.2 : 99, left < 40 ? 4.6 + left * 0.32 : 99); } for (let i = round(T.home / ds); i <= top + 6; i++) v[i] = min(v[i], 6.2); return v; };
const CALM = T => FAST(T).map(x => 4.4 + (x - 4.4) * 0.36);
let made = {}; export const COASTER = { n: 5, cars: 3, gap: 2.35, home: 20, x: -46, z: 18 };
export const coaster = kind => made[kind] ||= makeTrack([...HALL, ...UP, ...OVER, ...(kind === 'fast' ? loop : [loop[0], ...under]), ...BACK], { speed: kind === 'fast' ? FAST : CALM, home: COASTER.home, stay: kind === 'fast' ? 4.6 : 2.6, bank: kind === 'fast' ? 0.72 : 0.42, loop: kind === 'fast' ? RING : null });

// ------------------------------------------------------------------ the ghost train: past the front, in at the left, up and down between painted walls, out at the right
export const GHOST = { x: AT.ghost[0], z: AT.ghost[1], n: 6, hx: 10.2, z0: -10.2, z1: 8, home: 9, v: 2.5 }; // the house: x - hx .. x + hx, z + z0 .. z + z1
export const ghost = () => made.ghost ||= makeTrack([[7.2, 6], [7.2, 9.6], [5.4, 12], [1.6, 12.6], [-2, 12.6], [-5.4, 12], [-7.2, 9.6], [-7.2, 6], [-7.2, 2], [-7.2, -2], [-7.2, -5.4], [-6.4, -7.8], [-4.6, -7.8], [-3, -6.6], [-2.5, -3.6], [-2.5, 0], [-2.5, 3], [-1.7, 5.4], [0, 6], [1.7, 5.4], [2.5, 3], [2.5, 0], [2.5, -3.6], [3, -6.6], [4.6, -7.8], [6.4, -7.8], [7.2, -5.4], [7.2, -2], [7.2, 2]].map(([x, z]) => [GHOST.x + x, 0.3, GHOST.z + z]), { speed: T => new Float64Array(T.N).fill(GHOST.v), home: 8.2, stay: 4, bank: 0, go: 1.4, stop: 1.6, seat: 0.5 });
