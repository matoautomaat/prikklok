// THE SMALL ACTS (echo/acts): the kit every shape of them is made with, in code. No three.js here, so it also runs in node.
// A shape = { P, N, C, I }: points (metres), directions, colours (r g b 0..255 as painted, and what it is made of), triangles. y up, its foot at 0.
// What it is made of (the fourth number of a colour): MATT, GLOSS (glazed, wet), METAL, GLOW (gives light itself).
export const MATT = 0, GLOSS = 85, METAL = 170, GLOW = 255;
const { PI, sin, cos, hypot, min, max, abs, sqrt, atan2 } = Math, TAU = PI * 2, lerp = (a, b, k) => a + (b - a) * k;
const rgb = new Map(), hex = c => { if (Array.isArray(c)) return c; let v = rgb.get(c); if (!v) { const n = parseInt(c.slice(1), 16); rgb.set(c, v = [n >> 16, n >> 8 & 255, n & 255]); } return v; };
export const shade = (c, k) => hex(c).map(v => max(0, min(255, v * k))), blend = (a, b, k) => { const q = hex(b); return hex(a).map((v, i) => lerp(v, q[i], k)); };

// ---------------------------------------------------------------- the kit
export function make() {
  const P = [], N = [], C = [], I = []; let M = [1, 0, 0, 0, 1, 0, 0, 0, 1], T = [0, 0, 0]; const stack = [];
  const S = {
    P, N, C, I,
    // inside f everything stands at x, y, z, turned: yaw (round), tip (forward), roll (sideways), and s times as big
    at(x, y, z, o, f) {
      const { yaw = 0, tip = 0, roll = 0, s = 1 } = o, a = [cos(yaw), sin(yaw)], b = [cos(tip), sin(tip)], c = [cos(roll), sin(roll)], [sx, sy, sz] = Array.isArray(s) ? s : [s, s, s];
      const R = [a[0] * c[0] + a[1] * b[1] * c[1], -a[0] * c[1] + a[1] * b[1] * c[0], a[1] * b[0], b[0] * c[1], b[0] * c[0], -b[1], -a[1] * c[0] + a[0] * b[1] * c[1], a[1] * c[1] + a[0] * b[1] * c[0], a[0] * b[0]];
      stack.push([M, T]); const m = M, t = T; M = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M.push((m[i * 3] * R[j] + m[i * 3 + 1] * R[3 + j] + m[i * 3 + 2] * R[6 + j]) * [sx, sy, sz][j]);
      T = [0, 1, 2].map(i => m[i * 3] * x + m[i * 3 + 1] * y + m[i * 3 + 2] * z + t[i]); f(S); [M, T] = stack.pop(); return S;
    },
    p(x, y, z, nx, ny, nz, c, k = MATT) {
      P.push(M[0] * x + M[1] * y + M[2] * z + T[0], M[3] * x + M[4] * y + M[5] * z + T[1], M[6] * x + M[7] * y + M[8] * z + T[2]);
      const l = i => hypot(M[i], M[i + 3], M[i + 6]) ** 2 || 1, a = nx / l(0), b = ny / l(1), d = nz / l(2), n = [M[0] * a + M[1] * b + M[2] * d, M[3] * a + M[4] * b + M[5] * d, M[6] * a + M[7] * b + M[8] * d], h = hypot(...n) || 1; N.push(n[0] / h, n[1] / h, n[2] / h); const q = hex(c); C.push(q[0], q[1], q[2], k); return P.length / 3 - 1;
    },
    tri(a, b, c) { // whichever way round: it looks where its points look
      const v = (i, j) => P[i * 3 + j], u = [0, 1, 2].map(j => v(b, j) - v(a, j)), w = [0, 1, 2].map(j => v(c, j) - v(a, j)), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (hypot(...n) < 1e-9) return;
      const d = [0, 1, 2].reduce((s, j) => s + n[j] * (N[a * 3 + j] + N[b * 3 + j] + N[c * 3 + j]), 0); if (d >= 0) I.push(a, b, c); else I.push(a, c, b);
    },
    quad(a, b, c, d) { S.tri(a, b, c); S.tri(a, c, d); },
    // a round thing: l = [[radius, height, colour?, what?], ...] from the foot up, over the rim, and down inside. Sharp corners stay sharp
    turn(l, n = 12, col = '#ffffff', k = MATT, o = {}) {
      const { from = 0, to = TAU, wave = 0, waves = 0 } = o, whole = to - from > TAU - 1e-6, m = whole ? n : n + 1; let c = col, w = k;
      const seg = []; for (let i = 0; i + 1 < l.length; i++) { const dx = l[i + 1][0] - l[i][0], dy = l[i + 1][1] - l[i][1], h = hypot(dx, dy) || 1; seg.push([dy / h, -dx / h]); }
      const soft = i => i > 0 && i < seg.length && seg[i - 1][0] * seg[i][0] + seg[i - 1][1] * seg[i][1] > 0.6, mean = i => { const a = seg[i - 1], b = seg[i], x = a[0] + b[0], y = a[1] + b[1], h = hypot(x, y); return [x / h, y / h]; };
      seg.forEach((e, i) => { c = l[i + 1][2] || c; w = l[i + 1][3] ?? w; const na = soft(i) ? mean(i) : e, nb = soft(i + 1) ? mean(i + 1) : e, ring = (q, v, cc) => Array.from({ length: m }, (_, j) => { const a = from + (to - from) * j / n, r = q[0] * (1 + wave * cos(a * waves)); return S.p(cos(a) * r, q[1], sin(a) * r, cos(a) * v[0], v[1], sin(a) * v[0], cc, w); }), A = ring(l[i], na, i && l[i][2] || c), B = ring(l[i + 1], nb, c); for (let j = 0; j < (whole ? n : n); j++) { const q = (j + 1) % m; S.quad(A[j], A[q], B[q], B[j]); } }); return S;
    },
    ball(rx, ry = rx, rz = rx, col = '#ffffff', k = MATT, n = 8, h = 5, o = {}) { // stands on its foot; o.top: another colour above; o.lump: uneven
      const { top, lump = 0, half = false } = o, a0 = half ? PI / 2 : PI, rows = []; for (let i = 0; i <= h; i++) { const a = a0 * (1 - i / h), r = sin(a), y = cos(a); rows.push(Array.from({ length: i === h || (i === 0 && !half) ? 1 : n }, (_, j) => { const b = TAU * j / n + (i % 2) * PI / n, u = 1 + lump * sin(j * 2.4 + i * 1.7); return S.p(rx * r * cos(b) * u, half ? ry * y : ry * (1 + y), rz * r * sin(b) * u, r * cos(b) / rx, y / ry, r * sin(b) / rz, top ? blend(col, top, max(0, min(1, y * 1.6 + 0.3))) : col, k); })); }
      for (let i = 0; i < h; i++) { const A = rows[i], B = rows[i + 1]; for (let j = 0; j < n; j++) { const q = (j + 1) % n; if (A.length === 1) S.tri(A[0], B[j], B[q]); else if (B.length === 1) S.tri(A[j], A[q], B[0]); else if (i % 2) { S.tri(A[j], A[q], B[q]); S.tri(A[j], B[q], B[j]); } else { S.tri(A[j], A[q], B[j]); S.tri(A[q], B[q], B[j]); } } } return S;
    },
    box(w, h, d, col, k = MATT, o = {}) { // its foot at 0; b: how wide the slanted edge is; top, front: another colour; omit: sides you never see
      const { b = min(w, h, d) * 0.18, top, omit = '' } = o, X = w / 2, Z = d / 2, t = top || shade(col, 1.12), e = shade(top || col, 1.22); if (!omit.includes('Y')) { S.quad(S.p(-X + b, h, -Z + b, 0, 1, 0, t, k), S.p(X - b, h, -Z + b, 0, 1, 0, t, k), S.p(X - b, h, Z - b, 0, 1, 0, t, k), S.p(-X + b, h, Z - b, 0, 1, 0, t, k)); if (b > 0) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = nx ? [[X * nx, h - b, -Z], [X * nx, h - b, Z], [(X - b) * nx, h, Z - b], [(X - b) * nx, h, -Z + b]] : [[-X, h - b, Z * nz], [X, h - b, Z * nz], [X - b, h, (Z - b) * nz], [-X + b, h, (Z - b) * nz]]; S.quad(...A.map(q => S.p(...q, nx, 1, nz, e, k))); } }
      for (const [n, nx, nz] of [['X', 1, 0], ['x', -1, 0], ['Z', 0, 1], ['z', 0, -1]]) { if (omit.includes(n)) continue; const A = nx ? [[X * nx, 0, -Z], [X * nx, 0, Z], [X * nx, h - b, Z], [X * nx, h - b, -Z]] : [[-X, 0, Z * nz], [X, 0, Z * nz], [X, h - b, Z * nz], [-X, h - b, Z * nz]]; S.quad(...A.map((q, i) => S.p(...q, nx, 0, nz, i < 2 ? shade(col, 0.78) : col, k))); } return S;
    },
    rope(l, r, col, k = MATT, n = 5, o = {}) { // along points; r: thickness, or one for every point
      const at = i => (Array.isArray(r) ? r[i] : r), rings = l.map((p, i) => { const a = l[max(0, i - 1)], b = l[min(l.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = hypot(...d) || 1; d.forEach((v, j) => { d[j] = v / h; }); let u = abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; const f = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = u.map((v, j) => v - f * d[j]); const g = hypot(...u); u = u.map(v => v / g); const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], c = Array.isArray(col) && Array.isArray(col[0]) || Array.isArray(col) && typeof col[0] === 'string' ? col[i] : col;
        return Array.from({ length: n }, (_, j) => { const a = TAU * j / n, q = [0, 1, 2].map(m => u[m] * cos(a) + v[m] * sin(a)); return S.p(p[0] + q[0] * at(i), p[1] + q[1] * at(i), p[2] + q[2] * at(i), ...q, c, k); }); });
      for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) S.quad(rings[i][j], rings[i][(j + 1) % n], rings[i + 1][(j + 1) % n], rings[i + 1][j]);
      if (!o.open) for (const [e, s] of [[0, 1], [l.length - 1, -1]]) { const a = l[e], b = l[e + s], d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], c0 = o.cap || (Array.isArray(col) && typeof col[0] !== 'number' ? col[e] : col), g = rings[e].map((_, j) => { const i = rings[e][j]; return S.p(...unsent(P, i, M, T), ...d, c0, k); }); for (let j = 1; j + 1 < n; j++) S.tri(g[0], g[j], g[j + 1]); } return S;
    },
    add(g, tint, k = 0) { const n = P.length / 3; for (let i = 0; i < g.P.length / 3; i++) { const c = [g.C[i * 4], g.C[i * 4 + 1], g.C[i * 4 + 2]]; S.p(g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2], g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2], tint ? blend(c, tint, k) : c, g.C[i * 4 + 3]); } for (const i of g.I) I.push(i + n); return S; },
    // darker below, as if something stands around it
    ground(h = 0.1, k = 0.72) { for (let i = 0; i < P.length / 3; i++) { const q = lerp(k, 1, max(0, min(1, P[i * 3 + 1] / h))); if (C[i * 4 + 3] !== GLOW) for (let j = 0; j < 3; j++) C[i * 4 + j] *= q; } return S; },
  };
  return S;
}
// a point back to where it was before the turning, to use it a second time
function unsent(P, i, M, T) { const x = P[i * 3] - T[0], y = P[i * 3 + 1] - T[1], z = P[i * 3 + 2] - T[2], [a, b, c, d, e, f, g, h, k] = M, D = a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g) || 1; return [((e * k - f * h) * x + (c * h - b * k) * y + (b * f - c * e) * z) / D, ((f * g - d * k) * x + (a * k - c * g) * y + (c * d - a * f) * z) / D, ((d * h - e * g) * x + (b * g - a * h) * y + (a * e - b * d) * z) / D]; }
// a skin: f(u, v) -> [x, y, z] over a grid of nu x nv, colour(u, v) -> what a colour is. It works out by itself which way it looks (out: a point it looks away from)
export function skin(nu, nv, f, colour, k = MATT, out = [0, 0, 0]) {
  const S = make(), e = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = f(u, v), a = f(min(1, u + e), v), b = f(max(0, u - e), v), c = f(u, min(1, v + e)), d = f(u, max(0, v - e)), x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], y = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = hypot(...n); if (l < 1e-14) { n = [0, 1, 0]; l = 1; } const w = n[0] * (p[0] - out[0]) + n[1] * (p[1] - out[1]) + n[2] * (p[2] - out[2]) < 0 ? -l : l; S.p(...p, n[0] / w, n[1] / w, n[2] / w, colour(u, v), k); }
  const m = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) S.quad(j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i); return S;
}
