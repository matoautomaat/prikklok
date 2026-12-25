// WOK TOGETHER: every shape of the kitchen game, made in code. No three.js here, so it also runs in node.
// A shape = { P, N, C, I }: points (metres), directions, colours (r g b 0..255 as painted, and what it is made of), triangles. y up, its foot at 0.
// What it is made of (the fourth number of a colour): MATT, GLOSS (glazed, wet), METAL, GLOW (gives light itself).
//   foodOf(id, state)   state: 'raw' | 'cut' | 'ready' | 'burnt'    THINGS[name]()   everything else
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

// ---------------------------------------------------------------- food: big, few parts, one clear colour each. About half a metre wide: it has to be seen from ten metres up
const spots = (n, r, f) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.4, q = r * sqrt((i + 0.5) / n); f(cos(a) * q, sin(a) * q, i, a); } };
const dumpling = (S, c, k) => S.turn([[0, 0], [0.105, 0.005], [0.115, 0.045], [0.07, 0.10], [0.0, 0.115]], 9, c, k).at(0, 0.085, 0, {}, q => { for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.042; q.at(x, 0.012 - abs(i - 2) * 0.014, 0, { yaw: 0.5, roll: (2 - i) * 0.25 }, r => r.ball(0.026, 0.03, 0.045, shade(c, 1.03), k, 5, 3)); } });
const FOOD = {
  dough: {
    raw: S => S.ball(0.22, 0.12, 0.2, '#f0dcae', MATT, 11, 6, { top: '#fff4d8' }).at(0.17, 0, 0.13, {}, q => q.ball(0.09, 0.065, 0.085, '#f0dcae', MATT, 8, 4, { top: '#fff4d8' })),
    cut: S => { for (const [x, z] of [[-0.13, -0.09], [0.13, -0.09], [0, 0.13]]) S.at(x, 0, z, {}, q => { q.turn([[0.125, 0], [0.13, 0.016], [0.115, 0.03], [0, 0.03]], 11, '#f7e8c4'); q.at(0, 0.026, 0, {}, r => r.ball(0.066, 0.03, 0.066, '#e88a7c', MATT, 7, 3, { top: '#f2a294' })); }); },
    ready: S => { for (const [x, z, a] of [[-0.13, -0.08, 0.3], [0.13, -0.09, -0.3], [0, 0.12, 0]]) S.at(x, 0, z, { yaw: a, s: [1.25, 1.35, 1.1] }, q => dumpling(q, '#fff3d6', GLOSS)); },
  },
  rice: {
    raw: S => { S.turn([[0.15, 0], [0.2, 0.05], [0.2, 0.14], [0.175, 0.19], [0.2, 0.225], [0.17, 0.24], [0.15, 0.2]], 11, '#c79a5c', MATT, { wave: 0.04, waves: 5 }); S.at(0, 0.17, 0, {}, q => q.ball(0.16, 0.085, 0.16, '#efe7d2', MATT, 10, 3, { half: true, top: '#ffffff' })); S.at(0, 0.075, 0, {}, q => q.turn([[0.207, 0], [0.207, 0.05]], 11, '#c0392b', MATT, { wave: 0.04, waves: 5 })); },
    ready: S => { S.ball(0.2, 0.17, 0.2, '#e9e4d8', MATT, 12, 5, { half: true, top: '#ffffff', lump: 0.03 }); spots(16, 0.17, (x, z, i, a) => S.at(x, 0.165 * sqrt(max(0, 1 - (x * x + z * z) / 0.04)) - 0.008, z, { yaw: a * 3 }, q => q.ball(0.032, 0.012, 0.016, '#ffffff', GLOSS, 4, 2))); },
  },
  egg: {
    raw: S => { for (const [x, z, a, c] of [[-0.09, 0.02, 0.5, '#e0a873'], [0.1, -0.05, -0.6, '#efc696'], [0.06, 0.14, 1.2, '#e8b684']]) S.at(x, 0, z, { yaw: a }, q => q.ball(0.115, 0.085, 0.085, c, GLOSS, 9, 6, { top: '#ffe6c8' })); },
    ready: S => { S.turn([[0.235, 0], [0.24, 0.018], [0.2, 0.036], [0, 0.04]], 14, '#ffffff', GLOSS, { wave: 0.09, waves: 5 }); for (const [x, z, r] of [[-0.06, -0.03, 0.095], [0.095, 0.06, 0.075]]) S.at(x, 0.03, z, {}, q => q.ball(r, r * 0.75, r, '#ffb300', GLOSS, 9, 3, { half: true, top: '#ffd83a' })); },
  },
  chicken: {
    raw: S => { S.at(-0.04, 0, 0, { yaw: 0.5 }, q => { q.ball(0.2, 0.1, 0.145, '#ee9c8c', GLOSS, 10, 6, { top: '#ffc4b4' }); q.rope([[0.15, 0.09, 0], [0.32, 0.085, 0]], [0.05, 0.028], '#fff1dc', MATT, 6); for (const z of [-0.026, 0.026]) q.at(0.33, 0.045, z, {}, r => r.ball(0.038, 0.038, 0.034, '#fff6e6', MATT, 6, 4)); }); },
    cut: S => { for (const [x, z, a] of [[-0.14, -0.1, 0.3], [0.05, -0.13, -0.2], [0.16, 0.02, 0.6], [-0.05, 0.05, 0.9], [-0.17, 0.12, 0.1], [0.08, 0.15, 0.4]]) S.at(x, 0, z, { yaw: a }, q => q.box(0.125, 0.085, 0.11, '#f0a090', GLOSS, { b: 0.024, top: '#ffc9bb' })); },
    ready: S => { spots(8, 0.18, (x, z, i, a) => S.at(x, i > 5 ? 0.05 : 0, z, { yaw: a }, q => q.ball(0.082, 0.056, 0.068, '#d8580f', GLOSS, 6, 4, { top: '#ff9a2c', lump: 0.1 }))); },
  },
  pepper: {
    raw: S => { S.at(0, 0, 0, {}, q => { q.turn([[0.04, 0], [0.125, 0.01], [0.17, 0.12], [0.165, 0.21], [0.11, 0.25], [0.03, 0.225]], 12, '#e02a1c', GLOSS, { wave: 0.09, waves: 4 }); q.at(0, 0.22, 0, {}, r => { r.turn([[0.075, 0], [0.06, 0.03], [0, 0.035]], 8, '#3f8f35'); r.rope([[0, 0.02, 0], [0.015, 0.075, 0], [0.05, 0.11, 0.0]], [0.026, 0.022, 0.024], '#4ca33f', MATT, 5); }); }); },
    cut: S => { const ring = (x, y, z, a, t, r) => S.at(x, y, z, { yaw: a, tip: t }, q => q.turn([[r, 0], [r, 0.045], [r * 0.7, 0.045], [r * 0.7, 0]], 10, '#ef3a26', GLOSS, { wave: 0.1, waves: 4 })); ring(-0.1, 0, -0.07, 0, 0, 0.115); ring(0.12, 0, -0.05, 0.6, 0.1, 0.105); ring(-0.01, 0.02, 0.11, 0.3, 0.12, 0.115); for (const [x, z, a] of [[-0.17, 0.12, 0.5], [0.17, 0.13, -0.6], [0.02, -0.16, 0.1]]) S.at(x, 0, z, { yaw: a }, q => q.box(0.13, 0.04, 0.045, '#ff5a3a', GLOSS, { b: 0.012 })); },
  },
  beef: {
    raw: S => { S.at(0, 0, 0, { yaw: 0.35 }, q => { q.turn([[0.225, 0], [0.24, 0.035], [0.225, 0.075, '#fbe3cf'], [0.185, 0.08, '#fbe3cf']], 13, '#f4d6c0', MATT, { wave: 0.12, waves: 2 }); q.at(0, 0.079, 0, {}, r => r.turn([[0.187, 0], [0, 0.008]], 13, '#c4232b', GLOSS, { wave: 0.12, waves: 2 })); for (const [x, z, a] of [[-0.07, 0.03, 0.4], [0.06, -0.03, -0.5], [0.05, 0.08, 0.2]]) q.at(x, 0.084, z, { yaw: a }, r => r.box(0.13, 0.006, 0.018, '#f7c9bd', MATT, { b: 0 })); }); },
    cut: S => { for (let i = 0; i < 6; i++) S.at((i % 3 - 1) * 0.145 + (i > 2 ? 0.03 : 0), 0, i > 2 ? 0.105 : -0.1, { yaw: 0.35 + (i % 2) * 0.2, roll: 0.1 }, q => { q.box(0.09, 0.055, 0.19, '#c1272d', GLOSS, { b: 0.016, top: '#dc4246' }); q.at(0, 0.054, 0.0, {}, r => r.box(0.02, 0.006, 0.16, '#ffd9cc', MATT, { b: 0 })); }); },
    ready: S => { for (let i = 0; i < 7; i++) S.at(cos(i * 2.4) * 0.115 * sqrt(i / 2.4), i > 4 ? 0.045 : 0, sin(i * 2.4) * 0.115 * sqrt(i / 2.4), { yaw: i * 1.3, roll: 0.12 }, q => q.box(0.1, 0.055, 0.19, '#6e3216', GLOSS, { b: 0.02, top: '#8f4a22' })); spots(7, 0.15, (x, z) => S.at(x, 0.095, z, {}, q => q.ball(0.013, 0.008, 0.01, '#fff1c4', MATT, 4, 2))); },
  },
  broccoli: {
    raw: S => tree(S, 1.5, '#2f7d3a', '#4f9f48', '#a9cf7e'),
    cut: S => { for (const [x, z, a] of [[-0.13, -0.08, 0], [0.13, -0.08, 1], [0, 0.12, 2]]) S.at(x, 0, z, { yaw: a }, q => tree(q, 0.82, '#2f7d3a', '#4f9f48', '#a9cf7e')); },
    ready: S => { for (const [x, z, a] of [[-0.13, -0.09, 0], [0.13, -0.09, 1], [0, 0.11, 2], [-0.17, 0.12, 1], [0.17, 0.11, 1]]) S.at(x, 0, z, { yaw: a }, q => tree(q, a ? 0.82 : 0.9, '#3dbb35', '#8af04e', '#d8f59a', GLOSS)); },
  },
  fish: {
    raw: S => S.at(0.02, 0, 0, { yaw: 0.45 }, q => { q.ball(0.23, 0.065, 0.115, '#6f9fba', GLOSS, 12, 5, { top: '#a9d3e6' }); q.at(-0.21, 0.05, 0, {}, r => { for (const s of [-1, 1]) r.at(-0.045, 0, s * 0.055, { yaw: s * 0.7 }, u => u.box(0.15, 0.028, 0.07, '#5588a6', GLOSS, { b: 0.01 })); }); for (const z of [-0.062, 0.062]) q.at(0.15, 0.092, z, {}, r => { r.ball(0.027, 0.02, 0.027, '#ffffff', GLOSS, 6, 3); r.at(0, 0.024, 0, {}, u => u.ball(0.014, 0.01, 0.014, '#16222c', GLOSS, 5, 2)); }); q.at(-0.03, 0.115, 0, {}, r => r.box(0.13, 0.04, 0.02, '#5588a6', GLOSS, { b: 0.006 })); }),
    cut: S => { for (const [x, z] of [[-0.14, -0.03], [0.01, 0.01], [0.16, 0.05]]) S.at(x, 0, z, { yaw: 0.25 }, q => { q.box(0.12, 0.075, 0.3, '#5f93b0', GLOSS, { b: 0.02, top: '#ffd3c4' }); q.at(0, 0.074, 0, {}, r => r.box(0.016, 0.007, 0.24, '#ffffff', MATT, { b: 0 })); }); },
    ready: S => { for (const [x, z] of [[-0.14, -0.03], [0.01, 0.01], [0.16, 0.05]]) S.at(x, 0, z, { yaw: 0.25 }, q => q.box(0.125, 0.085, 0.31, '#e6d9bd', GLOSS, { b: 0.028, top: '#fffdf2' })); for (const [x, z, a, c] of [[-0.1, -0.06, 0.9, '#ff9d2e'], [0.06, 0.02, 0.2, '#ff9d2e'], [0.13, 0.12, -0.6, '#ff9d2e'], [-0.02, 0.1, 1.5, '#58b83c'], [0.1, -0.08, 0.5, '#58b83c'], [-0.13, 0.08, -0.4, '#58b83c']]) S.at(x, 0.084, z, { yaw: a }, q => q.box(0.15, 0.022, 0.026, c, GLOSS, { b: 0.006 })); },
  },
  scallion: {
    raw: S => S.at(0, 0, 0, { yaw: 0.5 }, q => { for (let i = 0; i < 5; i++) { const z = (i - 2) * 0.042, y = 0.03 + (i % 2) * 0.03; q.rope([[-0.25, y, z * 0.8], [-0.1, y, z], [0.06, y, z * 1.15], [0.27, y + 0.01, z * 2.2]], [0.028, 0.026, 0.025, 0.012], ['#ffffff', '#e9f7d0', '#58ba3f', '#2f9434'], MATT, 5); } q.at(-0.03, 0, 0, {}, r => r.box(0.04, 0.1, 0.24, '#d8352a', MATT, { b: 0.02 })); }),
    cut: S => spots(14, 0.2, (x, z, i) => S.at(x, i < 5 ? 0.045 : 0, z, { yaw: i, tip: (i % 3 - 1) * 0.35 }, q => q.turn([[0.043, 0], [0.043, 0.05], [0.022, 0.05], [0.022, 0.03]], 7, i % 3 ? '#4fb53a' : '#a8e27c', GLOSS))),
  },
  noodle: {
    raw: S => S.at(0, 0, 0, { yaw: 0.5 }, q => { for (let i = 0; i < 9; i++) { const y = 0.03 + (i > 4 ? 0.045 : 0), z = i > 4 ? (i - 6.5) * 0.045 : (i - 2) * 0.045; q.rope([[-0.25, y, z * 1.25], [0, y, z * 0.85], [0.25, y, z * 1.25]], 0.022, i % 2 ? '#f2c65a' : '#ffe08a', MATT, 4, { cap: '#fff2c0' }); } q.at(0, 0, 0, {}, r => r.box(0.075, 0.108, 0.215, '#c8322b', MATT, { b: 0.02 })); }),
    ready: S => { for (const [r, y, c] of [[0.185, 0.035, '#f0b93c'], [0.135, 0.07, '#ffd765'], [0.08, 0.1, '#ffe48c']]) S.rope(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU * 1.02; return [cos(a) * r * (1 + 0.09 * sin(a * 3)), y + 0.014 * sin(a * 4), sin(a) * r]; }), 0.036, c, GLOSS, 5, { open: true }); S.ball(0.16, 0.045, 0.16, '#e2a52f', GLOSS, 9, 3); S.at(0, 0.1, 0, {}, q => q.ball(0.05, 0.026, 0.05, '#ffeaa0', GLOSS, 7, 3)); },
  },
  duck: {
    raw: S => S.at(-0.02, 0, 0, { yaw: 0.45 }, q => { q.ball(0.21, 0.115, 0.155, '#9a3a12', GLOSS, 11, 6, { top: '#dc7128' }); for (const s of [-1, 1]) { q.at(0.13, 0.05, s * 0.1, { yaw: -s * 0.35 }, r => { r.ball(0.095, 0.06, 0.06, '#a8441a', GLOSS, 7, 4, { top: '#e07c30' }); r.rope([[0.07, 0.06, 0], [0.17, 0.07, 0]], [0.028, 0.02], '#fff0d8', MATT, 5); }); q.at(-0.05, 0.08, s * 0.135, { yaw: s * 0.4 }, r => r.ball(0.09, 0.035, 0.04, '#8c3410', GLOSS, 6, 3)); } q.rope([[-0.18, 0.12, 0], [-0.27, 0.15, 0.02], [-0.3, 0.1, 0.05]], [0.05, 0.038, 0.034], '#b04c1c', GLOSS, 6); }),
    cut: S => { for (let i = 0; i < 6; i++) S.at((i - 2.5) * 0.072, 0.012 * (i % 2), 0.02 * abs(i - 2.5) - 0.02, { yaw: (i - 2.5) * 0.09, roll: -0.42 }, q => { q.box(0.05, 0.06, 0.3, '#f2c795', MATT, { b: 0.01, top: '#ffe0b8' }); q.at(0.034, 0.003, 0, {}, r => r.box(0.024, 0.068, 0.31, '#a63e12', GLOSS, { b: 0.012, top: '#d4641f' })); }); },
  },
  pancake: {
    raw: S => { for (let i = 0; i < 4; i++) S.at(0.012 * sin(i * 2), i * 0.036, 0.012 * cos(i * 3), {}, q => q.turn([[0.2, 0], [0.215, 0.015], [0.2, 0.034], [0, 0.036]], 13, i % 2 ? '#d9c08c' : '#ead7a8', MATT)); S.at(0, 0.144, 0, {}, q => q.turn([[0.06, 0], [0, 0.004]], 7, '#fffbe8')); },
    ready: S => { for (const [x, z, a, t] of [[-0.09, -0.05, 0, 0], [0.1, -0.03, 1, 0.12], [0, 0.09, 2, 0.16]]) S.at(x, t * 0.16, z, { yaw: a, tip: t }, q => { q.turn([[0.165, 0], [0.172, 0.01], [0.16, 0.022], [0, 0.026]], 12, '#ffeec2', MATT); for (const [u, v, r] of [[-0.06, 0.04, 0.034], [0.05, 0.06, 0.026], [0.03, -0.06, 0.038], [-0.07, -0.06, 0.022], [0.1, -0.005, 0.02]]) q.at(u, 0.026, v, {}, w => w.turn([[r, 0], [0, 0.004]], 6, '#c8803a')); }); },
  },
  cucumber: {
    raw: S => S.at(0, 0, 0, { yaw: 0.55 }, q => { q.rope([[-0.27, 0.075, 0.03], [-0.23, 0.075, 0.02], [-0.1, 0.078, -0.012], [0.08, 0.078, -0.014], [0.22, 0.075, 0.02], [0.27, 0.075, 0.035]], [0.03, 0.062, 0.078, 0.078, 0.062, 0.03], ['#9cc76a', '#3f8f3f', '#22702f', '#22702f', '#3f8f3f', '#e9d25a'], GLOSS, 8); for (let i = 0; i < 6; i++) q.at(-0.18 + i * 0.072, 0.145 - abs(i - 2.5) * 0.004, 0.02 * (i % 2 ? 1 : -1), {}, r => r.ball(0.012, 0.008, 0.012, '#8cc868', MATT, 4, 2)); }),
    cut: S => { for (const [x, z, y, t] of [[-0.14, -0.09, 0, 0], [0.03, -0.12, 0, 0.12], [0.17, -0.03, 0, 0.1], [-0.05, 0.05, 0.02, 0.18], [0.1, 0.12, 0.01, 0.15], [-0.16, 0.12, 0, 0.05]]) S.at(x, y, z, { tip: t }, q => { q.turn([[0.092, 0], [0.092, 0.036]], 11, '#23772f', GLOSS); q.at(0, 0.036, 0, {}, r => { r.turn([[0.092, 0, '#2f8f3a'], [0.076, 0.003, '#c9f0a4'], [0.045, 0.004, '#eaffce'], [0, 0.004, '#d3f2a6']], 11, '#c9f0a4', GLOSS); }); }); },
  },
};
function tree(S, s, dark, light, stem, k = MATT) { S.at(0, 0, 0, { s }, q => { q.turn([[0.035, 0], [0.045, 0.03], [0.05, 0.09]], 7, stem, k); for (const [x, y, z, r] of [[0, 0.105, 0, 0.072], [0.07, 0.075, 0.02, 0.055], [-0.06, 0.075, 0.045, 0.055], [-0.035, 0.075, -0.065, 0.055], [0.035, 0.07, 0.07, 0.048]]) q.at(x, y, z, {}, u => u.ball(r, r * 0.72, r, dark, k, 6, 3, { top: light, lump: 0.09 })); }); return S; }
const kept = new Map();
export function foodOf(id, state) {
  const key = id + state; if (kept.has(key)) return kept.get(key); const F = FOOD[id] || FOOD.dough; let S = make();
  if (state === 'burnt') { S.add(foodOf(id, F.ready ? 'ready' : 'cut')); for (let i = 0; i < S.C.length; i += 4) { const l = (S.C[i] + S.C[i + 1] + S.C[i + 2]) / 765, h = (i / 4 * 7919 % 13) / 13, q = 20 + l * 26 + h * 14; S.C[i] = q * 1.12; S.C[i + 1] = q * 0.96; S.C[i + 2] = q * 0.94; S.C[i + 3] = MATT; } spots(5, 0.14, (x, z, i) => S.at(x, 0.075, z, { yaw: i }, q => q.box(0.07, 0.012, 0.02, i % 2 ? '#ff5a1a' : '#c43208', GLOW, { b: 0 }))); }
  else { (F[state] || (state === 'cut' ? F.raw : F.cut || F.raw))(S); S.ground(0.05, 0.74); }
  kept.set(key, S); return S;
}
export const stateOf = (food, n, steps) => (n < 0 ? 'burnt' : n >= steps.length ? (steps.at(-1) === 'cut' ? 'cut' : 'ready') : n ? 'cut' : 'raw');

// ---------------------------------------------------------------- everything else
const WOOD = '#e9bf7c', LIGHT = '#ffe2ab', DARKW = '#8d5527', RED = '#c22a22', GOLD = '#f2b63a', STEEL = '#b9c6cf', IRON = '#3b3a40', CREAM = '#fff6e4';
export const THINGS = {
  // the top of one place on a counter: w wide, d deep. Lighter than anything on the floor, with a dark seam round it
  tile: (w, d, o = {}) => { const S = make(); S.box(w, 0.13, d, '#b9803f', MATT, { b: 0.022, top: o.top || LIGHT, omit: o.omit || '' }); for (const i of [-1, 0, 1]) S.at(i * w * 0.27, 0.1302, 0, {}, q => q.box(0.008, 0.001, d * 0.8, '#f1cb8d', MATT, { b: 0, omit: 'xXzZ' })); return S; },
  board: () => { const S = make(); S.box(0.56, 0.055, 0.5, '#a8642a', MATT, { b: 0.02, top: '#cf8a45' }); for (const z of [-0.12, 0.03, 0.16]) S.at(0, 0.0552, z, {}, q => q.box(0.46, 0.001, 0.012, '#b97434', MATT, { b: 0, omit: 'xXzZ' })); return S; },
  knife: () => { const S = make(); S.at(0, 0, 0, {}, q => { q.box(0.018, 0.125, 0.25, '#dfe9ef', METAL, { b: 0.004, top: '#8fa2ae' }); q.at(0, 0.07, 0.2, {}, r => r.box(0.045, 0.05, 0.17, '#7a2b1c', GLOSS, { b: 0.014 })); }); return S; }, // it stands on its edge, the grip along z
  ring: () => { const S = make(); S.turn([[0.31, 0], [0.31, 0.035], [0.25, 0.035], [0.25, 0]], 16, IRON, METAL); for (let i = 0; i < 4; i++) S.at(cos(i * PI / 2 + PI / 4) * 0.27, 0, sin(i * PI / 2 + PI / 4) * 0.27, { yaw: -i * PI / 2 }, q => q.box(0.07, 0.055, 0.07, '#57565d', METAL, { b: 0.01 })); S.turn([[0.25, 0.012], [0, 0.012]], 12, '#ff7a1c', GLOW); return S; },
  wok: () => { const S = make(); S.turn([[0.1, 0], [0.22, 0.035], [0.33, 0.12], [0.36, 0.165, '#8b8f98'], [0.335, 0.17, '#a4a8b0'], [0.30, 0.125, '#4a4a52'], [0.19, 0.055, '#54545d'], [0, 0.035, '#5c5c66']], 18, '#2f2e34', METAL); S.rope([[0.33, 0.15, 0], [0.42, 0.18, 0], [0.55, 0.215, 0]], [0.028, 0.03, 0.036], ['#2f2e34', '#a8622c', '#c67a3a'], MATT, 6); S.rope([[-0.35, 0.16, -0.07], [-0.42, 0.18, -0.05], [-0.42, 0.18, 0.05], [-0.35, 0.16, 0.07]], 0.018, '#3a3940', METAL, 5); return S; },
  pot: () => { const S = make(); S.turn([[0.26, 0], [0.285, 0.02], [0.285, 0.23, '#d3dfe6'], [0.31, 0.24, '#f2f7fa'], [0.31, 0.262, '#f2f7fa'], [0.262, 0.262, '#eef4f7'], [0.262, 0.17, '#7e8e99']], 18, STEEL, METAL); S.turn([[0.287, 0.09], [0.287, 0.125]], 18, '#c8322b', GLOSS); for (const s of [-1, 1]) S.rope([[0.05, 0.2, s * 0.28], [0.045, 0.21, s * 0.36], [-0.045, 0.21, s * 0.36], [-0.05, 0.2, s * 0.28]], 0.02, '#4a4a52', METAL, 5); return S; },
  water: () => { const S = make(); S.turn([[0.263, 0], [0, 0.004]], 14, '#a9e2ee', GLOSS); spots(7, 0.2, (x, z, i) => S.at(x, 0, z, {}, q => q.ball(0.026, 0.014, 0.026, '#f2fdff', GLOSS, 6, 2, { half: true }))); return S; },
  steamer: () => { const S = make(); for (const y of [0, 0.105]) { S.turn([[0.275, y], [0.285, y + 0.01], [0.285, y + 0.095], [0.25, y + 0.1, '#ffe3a6'], [0.25, y + 0.02, '#b98338']], 18, y ? '#e0aa57' : '#d0954a', MATT); S.turn([[0.289, y + 0.035], [0.289, y + 0.065]], 18, '#8f5a24', MATT); } S.turn([[0.25, 0.13], [0, 0.13]], 14, '#c4914a', MATT); for (let i = -2; i < 3; i++) S.at(i * 0.09, 0.131, 0, {}, q => q.box(0.035, 0.006, 0.36, '#e6be7a', MATT, { b: 0, omit: 'xXzZ' })); return S; },
  lid: () => { const S = make(); S.turn([[0.285, 0], [0.29, 0.03, '#a86c2c'], [0.27, 0.045, '#a86c2c'], [0.2, 0.085, '#f0c272'], [0.08, 0.112, '#ffdb93'], [0, 0.115, '#ffdb93']], 18, '#9a6126', MATT); for (let i = 0; i < 8; i++) S.at(0, 0, 0, { yaw: i * PI / 4 }, q => q.rope([[0.06, 0.118, 0], [0.19, 0.094, 0], [0.27, 0.05, 0]], 0.009, '#c48a3e', MATT, 3, { open: true })); S.at(0, 0.11, 0, {}, q => { q.turn([[0.03, 0], [0.028, 0.03], [0.052, 0.045], [0.05, 0.068], [0, 0.078]], 9, RED, GLOSS); }); return S; },
  plate: () => { const S = make(); S.turn([[0.13, 0], [0.24, 0.03, '#ffffff'], [0.262, 0.045, '#3f7fd0'], [0.245, 0.052, '#3f7fd0'], [0.225, 0.043, '#ffffff'], [0.15, 0.022, '#f4f8fb'], [0, 0.022, '#ffffff']], 20, '#dfe8ee', GLOSS); return S; },
  bowl: () => { const S = make(); S.turn([[0.1, 0], [0.12, 0.02], [0.2, 0.07], [0.245, 0.15, '#ffffff'], [0.255, 0.165, '#d8352a'], [0.235, 0.168, '#d8352a'], [0.222, 0.14, '#ffffff']], 20, '#f4f8fb', GLOSS); S.turn([[0.226, 0.128], [0, 0.128]], 16, '#d98a2b', GLOSS); return S; },
  dirty: () => { const S = make(); S.turn([[0.13, 0], [0.24, 0.03, '#cfc6b0'], [0.262, 0.045, '#8b8f86'], [0.245, 0.052, '#8b8f86'], [0.225, 0.043, '#d6cdb6'], [0.15, 0.022, '#d6cdb6'], [0, 0.022, '#d6cdb6']], 16, '#aba48f', MATT); for (const [x, z, r, c] of [[0.06, 0.05, 0.085, '#8a4a1c'], [-0.09, 0.03, 0.065, '#a8641f'], [0.0, -0.1, 0.07, '#6d7a2c'], [0.14, -0.07, 0.04, '#8a4a1c']]) S.at(x, 0.024, z, {}, q => q.turn([[r, 0], [r * 0.8, 0.012], [0, 0.014]], 7, c, GLOSS, { wave: 0.2, waves: 3 })); return S; },
  sink: () => { const S = make(); S.box(0.78, 0.13, 0.66, '#cfdbe2', METAL, { b: 0.03, top: '#eaf2f6' }); S.at(0, 0.131, 0.03, {}, q => { q.turn([[0.3, 0, '#8fa4b0'], [0.275, 0.004, '#4aa9d4'], [0, 0.004, '#8fdcf2']], 4, '#8fa4b0', GLOSS, { from: PI / 4, to: PI / 4 + TAU }); }); return S; },
  tap: () => { const S = make(); S.turn([[0.05, 0], [0.045, 0.03], [0.026, 0.04]], 8, '#c9d5dc', METAL); S.rope([[0, 0.03, 0], [0, 0.2, 0], [0, 0.255, 0.05], [0, 0.245, 0.13], [0, 0.2, 0.15]], 0.026, '#d7e2e8', METAL, 6); for (const s of [-1, 1]) S.at(s * 0.1, 0, 0, {}, q => { q.turn([[0.028, 0], [0.028, 0.05], [0.045, 0.055], [0.04, 0.08], [0, 0.085]], 7, s < 0 ? '#d8402f' : '#3a86d0', GLOSS); }); return S; },
  foam: () => { const S = make(); for (const [x, z, r] of [[-0.17, 0.1, 0.07], [-0.08, 0.17, 0.05], [0.16, -0.05, 0.06], [0.19, 0.12, 0.075], [-0.2, -0.05, 0.05], [0.05, 0.19, 0.055]]) S.at(x, 0, z, {}, q => q.ball(r, r * 0.6, r, '#ffffff', GLOSS, 7, 3, { half: true })); return S; },
  rack: () => { const S = make(); S.box(0.64, 0.05, 0.56, '#4f94c4', GLOSS, { b: 0.02, top: '#8fc4e6' }); S.at(0, 0.051, 0, {}, q => q.turn([[0.25, 0, '#dff1fb'], [0.215, 0.002, '#dff1fb'], [0.21, 0.001, '#6faed6'], [0, 0.001, '#6faed6']], 18, '#dff1fb', GLOSS)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.at(x * 0.285, 0.04, z * 0.245, {}, q => q.turn([[0.022, 0], [0.022, 0.13], [0, 0.145]], 6, '#f4fbff', METAL)); return S; },
  // a wooden box, its mouth tilted to the room (the room lies at +z)
  crate: () => { const S = make(); S.at(0, 0.03, 0, { tip: 0.2 }, q => { const W = 0.31, D = 0.27; for (const [x, z, w, d] of [[0, D, 2 * W + 0.05, 0.05], [0, -D, 2 * W + 0.05, 0.05], [W, 0, 0.05, 2 * D], [-W, 0, 0.05, 2 * D]]) q.at(x, 0, z, {}, r => { r.box(w, 0.085, d, '#b06a2c', MATT, { b: 0.008, top: '#d99a56' }); r.at(0, 0.1, 0, {}, u => u.box(w, 0.085, d, '#c67d38', MATT, { b: 0.01, top: '#efb673' })); }); for (const [x, z] of [[W, D], [-W, D], [W, -D], [-W, -D]]) q.at(x, 0, z, {}, r => r.box(0.07, 0.2, 0.07, '#8d5021', MATT, { b: 0.012, top: '#b87839' })); q.at(0, 0.075, 0, {}, r => r.box(2 * W, 0.01, 2 * D, '#6f4320', MATT, { b: 0, top: '#6f4320', omit: 'xXzZ' })); }); return S; },
  // here the dishes go out: red lacquer, a gold edge, arrows that point to the guests. It looks along +z (out)
  hatch: () => { const S = make(); S.box(1.62, 0.13, 0.62, '#8e1712', GLOSS, { b: 0.03, top: '#d6362a' }); for (const z of [-0.27, 0.27]) S.at(0, 0.128, z, {}, q => q.box(1.54, 0.014, 0.035, GOLD, METAL, { b: 0.004 })); for (const x of [-0.42, 0, 0.42]) S.at(x, 0.1315, -0.02, {}, q => { for (const s of [-1, 1]) q.at(s * 0.058, 0, 0.0, { yaw: s * 0.75 }, r => r.box(0.055, 0.004, 0.22, '#ffe39a', GLOW, { b: 0, omit: 'xXzZ' })); }); return S; },
  bell: () => { const S = make(); S.turn([[0.12, 0], [0.12, 0.018], [0.1, 0.024]], 12, '#6d1a14', GLOSS); S.turn([[0.1, 0.024], [0.098, 0.06], [0.07, 0.1], [0.02, 0.116], [0, 0.116]], 12, GOLD, METAL); S.at(0, 0.112, 0, {}, q => q.ball(0.022, 0.018, 0.022, '#fff0b8', METAL, 6, 3)); return S; },
  back: () => { const S = make(); S.box(0.56, 0.8, 0.74, '#5f7687', GLOSS, { b: 0.02, top: '#8ba4b6' }); S.at(0, 0.801, 0, {}, q => { for (const [x, z, w, d] of [[0, 0.33, 0.52, 0.045], [0, -0.33, 0.52, 0.045], [0.24, 0, 0.045, 0.66], [-0.24, 0, 0.045, 0.66]]) q.at(x, 0, z, {}, r => r.box(w, 0.06, d, '#46596a', GLOSS, { b: 0.012, top: '#6d8598' })); }); return S; },
  bin: () => { const S = make(); S.turn([[0.2, 0], [0.235, 0.52, '#4c7a55'], [0.26, 0.53, '#7fb487'], [0.26, 0.57, '#7fb487'], [0.215, 0.57, '#5e9168'], [0.205, 0.38, '#1a211c'], [0, 0.38, '#141815']], 14, '#3c6345', GLOSS); for (const y of [0.13, 0.34]) S.turn([[0.212 + y * 0.055, y], [0.22 + y * 0.055, y + 0.02], [0.212 + y * 0.055, y + 0.045]], 14, '#5e9168', GLOSS); return S; },
  hook: () => { const S = make(); S.box(0.4, 0.8, 0.42, '#8e1712', MATT, { b: 0.02, top: '#e8e0d0' }); S.at(0, 0.801, 0, {}, q => q.turn([[0.165, 0, '#d8352a'], [0.13, 0.002, '#d8352a'], [0.128, 0.001, '#fff6e4'], [0, 0.001, '#fff6e4']], 14, '#d8352a', MATT)); return S; },
  spray: () => { const S = make(); S.turn([[0.105, 0], [0.115, 0.02], [0.115, 0.24], [0.09, 0.3], [0.045, 0.325]], 12, '#e01f1a', GLOSS); S.turn([[0.117, 0.09], [0.117, 0.18]], 12, '#ffffff', MATT); S.at(0, 0.32, 0, {}, q => { q.box(0.07, 0.05, 0.07, '#26262b', METAL, { b: 0.01 }); q.at(0, 0.05, 0.04, { tip: -0.25 }, r => r.box(0.045, 0.025, 0.17, '#3a3a42', METAL, { b: 0.008 })); }); S.rope([[0, 0.34, 0.03], [0.09, 0.35, 0.07], [0.15, 0.26, 0.09], [0.15, 0.15, 0.12], [0.1, 0.12, 0.2]], [0.018, 0.018, 0.018, 0.02, 0.036], '#26262b', MATT, 5); return S; },
  // a trolley for two things: w wide (x), d long (z)
  cart: (w, d) => { const S = make(); S.box(w, 0.1, d, '#8a4a20', MATT, { b: 0.015 }); S.at(0, 0.36, 0, {}, q => q.box(w * 0.94, 0.05, d * 0.96, '#a4602c', MATT, { b: 0.01, top: '#c98a4c' })); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { S.at(x * (w / 2 - 0.05), 0.08, z * (d / 2 - 0.06), {}, q => q.box(0.06, 0.62, 0.06, '#8a4a20', MATT, { b: 0.01, omit: 'Yy' })); } for (const z of [-1, 1]) S.rope([[-w * 0.36, 0.66, z * (d / 2 + 0.005)], [-w * 0.36, 0.7, z * (d / 2 + 0.09)], [w * 0.36, 0.7, z * (d / 2 + 0.09)], [w * 0.36, 0.66, z * (d / 2 + 0.005)]], 0.022, GOLD, METAL, 5); return S; },
  wheel: () => { const S = make(); S.at(0, 0, 0, { roll: PI / 2 }, q => { q.turn([[0.1, -0.03], [0.105, 0], [0.1, 0.03], [0.05, 0.036, '#e8b23e'], [0, 0.036, '#e8b23e']], 10, '#2c2a2e', MATT); q.turn([[0, -0.036, '#e8b23e'], [0.05, -0.036, '#e8b23e'], [0.1, -0.03, '#2c2a2e']], 10, '#e8b23e', MATT); }); return S; },
};
