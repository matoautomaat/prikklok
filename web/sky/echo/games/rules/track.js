// SMALL GAMES, the rules of driving: one car or paper boat on a closed course. You always go forward; the thumb steers. In a bend a charge fills; let go toward the way out and you surge.
// A place is s (metres along the middle) and u (metres beside it, + is right). The side is soft: it slows you a little and turns you back.
//   const C = course('garden')     const c = begin(C, lane)     drive(C, c, { steer -1..1, hold }, dt)     at(C, s) -> { x, z, a, k }
export const STEP = 1 / 60;
const BOOK = { // closed lines through these points, seen from above; w: half the width. Drawn by us, for this park
  garden: { w: 5.2, v: 22, big: 1.25, laps: 2, pts: [[0, 0], [0, -46], [16, -76], [48, -80], [66, -58], [58, -30], [76, -4], [70, 32], [38, 44], [22, 24], [6, 34]] },
  ember: { w: 5, v: 23, big: 1.2, laps: 2, pts: [[0, 10], [0, -40], [-22, -76], [-62, -78], [-78, -46], [-58, -14], [-74, 22], [-58, 58], [-20, 56]] },
  lantern: { w: 5.4, v: 14, big: 1.1, laps: 2, pts: [[0, 0], [0, -32], [18, -52], [42, -44], [44, -18], [62, 2], [48, 28], [20, 26]] },
  reed: { w: 5, v: 14, big: 1.1, laps: 2, pts: [[0, 0], [2, -36], [-18, -56], [-42, -44], [-36, -18], [-54, 4], [-40, 30], [-10, 26]] },
};
const made = {};
export function course(name) {
  if (made[name]) return made[name]; const { pts, ...o } = BOOK[name], n = pts.length, P = [], per = 40;
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < n; i++) for (let j = 0; j < per; j++) { const q = k => pts[(i + k + n) % n], t = j / per; P.push([cr(q(-1)[0], q(0)[0], q(1)[0], q(2)[0], t) * o.big, cr(q(-1)[1], q(0)[1], q(1)[1], q(2)[1], t) * o.big]); }
  // no bend is sharper than the wheel can turn at full speed: the line is rounded until it is so
  const M = P.length, sharp = () => { let m = 0; for (let i = 0; i < M; i++) { const a = P[(i + M - 9) % M], b = P[i], c = P[(i + 9) % M], x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - b[0], y2 = c[1] - b[1]; m = Math.max(m, Math.abs(Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2)) * 2 / (Math.hypot(x1, y1) + Math.hypot(x2, y2))); } return m; };
  for (let r = 0; r < 200 && sharp() * o.v > 1.12; r++) for (let e = 0; e < 4; e++) { const Q = P.map(q => q.slice()); for (let i = 0; i < M; i++) for (const d of [0, 1]) P[i][d] = (Q[(i + M - 6) % M][d] + Q[i][d] + Q[(i + 6) % M][d]) / 3; }
  const L = [0]; for (let i = 1; i <= P.length; i++) L.push(L[i - 1] + Math.hypot(P[i % P.length][0] - P[i - 1][0], P[i % P.length][1] - P[i - 1][1]));
  const len = L[P.length], N = Math.round(len), l = []; let j = 0; for (let i = 0; i < N; i++) { const s = i / N * len; while (L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j]), a = P[j], b = P[(j + 1) % P.length]; l.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, a: 0, k: 0 }); }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ds = len / N; for (let i = 0; i < N; i++) { const p = l[(i + N - 1) % N], q = l[(i + 1) % N]; l[i].a = Math.atan2(q.x - p.x, -(q.z - p.z)); } // a: 0 is north (-z), + turns right
  const raw = l.map((p, i) => wrap(l[(i + 1) % N].a - l[(i + N - 1) % N].a) / (2 * ds)); for (let i = 0; i < N; i++) { let v = 0; for (let d = -2; d <= 2; d++) v += raw[(i + d + N) % N]; l[i].k = v / 5; }
  return (made[name] = { name, ...o, len, N, l, total: len * o.laps });
}
export function at(C, s, o = {}) {
  const q = ((s % C.len) + C.len) % C.len / C.len * C.N, i = Math.floor(q) % C.N, t = q - Math.floor(q), p = C.l[i], n = C.l[(i + 1) % C.N]; let d = n.a - p.a; if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
  o.x = p.x + (n.x - p.x) * t; o.z = p.z + (n.z - p.z) * t; o.a = p.a + d * t; o.k = p.k + (n.k - p.k) * t; return o;
}
export const place = (C, s, u, o = {}) => { at(C, s, o); o.x += Math.cos(o.a) * u; o.z += Math.sin(o.a) * u; return o; };
export const begin = (C, lane = 0) => ({ s: 0, u: lane, h: 0, v: 0, y: 0, charge: 0, surge: 0, dir: 0, t: 0, bump: 0, fired: 0, done: 0 }); // h: how far the nose is turned from the course; y: turning now
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), O = {};
export function drive(C, c, i, dt = STEP) {
  if (c.done) return c; c.t += dt; const steer = clamp(i.steer || 0, -1, 1), hold = !!i.hold, k = at(C, c.s, O).k, bend = Math.abs(k) > 0.012, side = Math.sign(k);
  // the charge: fills while you hold in a bend and steer into it. Let go: the better your nose points along the course, the longer the surge
  const into = bend && steer * side > 0.3; if (hold && (into || c.charge > 0 && bend)) { c.charge = Math.min(1, c.charge + dt * (into ? 0.95 : 0.2)); c.dir = side; }
  if (!hold && c.charge > 0) { const on = clamp(1.25 - Math.abs(c.h) * 1.6, 0.25, 1); if (c.charge > 0.22) { c.surge = Math.max(c.surge, c.charge * on * 1.5); c.fired++; } c.charge = 0; }
  c.surge = Math.max(0, c.surge - dt); c.bump = Math.max(0, c.bump - dt * 2);
  const goal = C.v * (1 + (c.surge > 0 ? 0.34 : 0)) * (hold && c.charge > 0 ? 0.95 : 1), rate = goal > c.v ? (c.surge > 0 ? 2.6 : 1.15) : 1.4; c.v += (goal - c.v) * Math.min(1, dt * rate);
  c.y += (steer * (hold ? 1.62 : 1.3) - c.y) * Math.min(1, dt * 9); // the nose follows the thumb
  const near = 1 - c.u * k; c.h += (c.y - k * c.v * Math.cos(c.h) / Math.max(0.5, near)) * dt;
  c.h += (0 - c.h) * Math.min(1, dt * (Math.abs(steer) < 0.12 ? 2.6 : 0.5)); c.h = clamp(c.h, -0.95, 0.95); // it helps you straighten out
  c.s += c.v * Math.cos(c.h) / Math.max(0.5, near) * dt; c.u += c.v * Math.sin(c.h) * dt;
  const w = C.w - 0.9; if (Math.abs(c.u) > w) { const q = Math.sign(c.u); if (c.h * q > 0) { if (c.h * q > 0.16) c.bump = 1; c.v *= 1 - Math.min(0.2, c.h * q * 0.24); c.h *= -0.25; } c.v -= c.v * 0.22 * dt; c.u = q * w; }
  if (c.s >= C.total) { c.done = c.t - (c.s - C.total) / Math.max(1, c.v); c.s = C.total; } return c;
}
// Somebody who drives by itself: looks a little ahead, holds in the bends. skill 0..1
export function helm(C, c, skill = 0.7, lane = 0) {
  const far = at(C, c.s + 7 + c.v * 0.28, {}), k = far.k, want = clamp(k * 46, -1, 1) * C.w * 0.42 * skill + lane * (1 - skill * 0.5), steer = clamp(k * c.v / 1.3 + (want - c.u) * 0.16 - c.h * 1.5, -1, 1), hold = skill > 0.45 && Math.abs(at(C, c.s, {}).k) > 0.02 && c.charge < skill;
  return { steer, hold };
}
