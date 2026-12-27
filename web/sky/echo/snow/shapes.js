// WOLKENTUIN, the palace of ice: the builder. One builder is one mesh for the card. Everything in it is made of pieces, and every piece knows where it grows from and when.
//   const m = builder()
//   m.piece('gate', rank, anchor)     what follows belongs to this part. rank 0..1: how late in the time of that part. anchor: [x, y, z], or p => [x, y, z] (then what is not born yet has to lie flat)
//   m.ink((x, y, z, ny) => [r, g, b]) colours 0..1     m.fx(glow, deep) 0..1: how much honey light it gives when it is lit; how deep the ice is
//   m.grid(nu, nv, (u, v) => [x, y, z], o)     m.box(...)  m.lathe(...)  m.shard(...)  m.eave(...)  m.round(...)  m.feather(...)  m.rail(...)
//   m.done() -> BufferGeometry, with position, normal, color, uv, aAnchor, aBirth (t0, seconds, how far the piece reaches from its anchor in m; below 0: it climbs, above 0: a burst), aFx
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { GROW } from './cues.js';

const { sin, cos, PI, abs, min, max, hypot, floor } = Math, TAU = PI * 2;
const between = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647; // always the same row of chances
const CUE = Object.fromEntries(GROW.map(([id, t0, sec, kind]) => [id, { t0, sec, burst: kind === 'burst' }]));
// moments that are not in GROW: columns come one a beat, new panes freeze behind the disc
export const EXTRA = { col: i => ({ t0: 39 + .75 * i, sec: 2.25 }), pane: { hall: 62.6, ceiling: 66.35, terrace: 67.45 } };
export function birth(id, rank = 0) { const c = CUE[id]; if (!c) throw new Error('snow: no moment ' + id); return c.burst ? [c.t0 + min(.25, c.sec * .4) * rank, c.sec - min(.25, c.sec * .4), 1] : [c.t0 + c.sec * .58 * rank, c.sec * .42, 0]; } // climbs and unfolds: the last piece begins at 58 % and is ready exactly at the end

export const KIND = { ice: 0, frost: 1, feather: 2, lattice: 3 };
export function builder() {
  const P = [], N = [], C = [], U = [], A = [], B = [], F = [], O = [], W = [], S_ = [], I = [], parts = {}; let id = '', at = null, b = [0, 1, 0], ink = () => [.6, .7, .8], glow = 0, deep = 0, kind = 0, part_ = 0, box_ = null;
  const v = (p, n, u = 0, w = 0) => { // one corner
    const a = typeof at === 'function' ? at(p) : at; P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); A.push(a[0], a[1], a[2]); B.push(b[0], b[1], b[2]); F.push(glow, m.core ?? deep); O.push(m.open === 'ring' ? .4 : m.open ? w : 0); W.push(kind); S_.push(part_); if (!m.own) { const f = abs(n[1]) > .75; u = f ? p[0] : (p[0] * n[2] - p[2] * n[0]) / (hypot(n[0], n[2]) || 1); w = f ? -p[2] : p[1]; } U.push(u, w); const c = ink(p[0], p[1], p[2], n[1], u, w); C.push(c[0], c[1], c[2]);
    for (let k = 0; k < 3; k++) { if (p[k] < box_[k]) box_[k] = p[k]; if (p[k] > box_[k + 3]) box_[k + 3] = p[k]; } return P.length / 3 - 1;
  };
  const m = {
    parts, roof: null, open: false, own: false, core: null, get tris() { return I.length / 3; }, get corners() { return P.length / 3; },
    piece(name, rank = 0, anchor = [0, 0, 0], time = null) { part_++; id = name; at = anchor; b = time ? [time.t0, time.sec, time.burst ? 1 : 0] : birth(name, clamp(rank)); box_ = (parts[id] ||= { box: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }).box; return m; },
    ink(f) { ink = f; return m; }, fx(g = 0, d = 0, k = 'ice') { glow = g; deep = d; kind = KIND[k]; return m; },
    // a sheet; its front is where u x v points
    grid(nu, nv, f, { flat = false, flip = false, uv = null, both = false } = {}) {
      const p = [], e = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(f(i / nu, j / nv)); const q = (i, j) => p[j * (nu + 1) + i], sign = flip ? -1 : 1, was = m.own; m.own = was || !!uv; const T = (u, w) => (uv ? uv(u, w) : [u, w]);
      const cross = (a, b, c, d) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], X = d[0] - c[0], Y = d[1] - c[1], Z = d[2] - c[2]; let n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]; const l = hypot(...n) || 1; return n.map(k => k / l * sign); };
      const tri = (a, b, c) => (flip ? I.push(a, c, b) : I.push(a, b, c));
      if (flat) { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = q(i, j), b = q(i + 1, j), c = q(i, j + 1), d = q(i + 1, j + 1), n = cross(a, d, b, c), k = [v(a, n, ...T(i / nu, j / nv)), v(b, n, ...T((i + 1) / nu, j / nv)), v(c, n, ...T(i / nu, (j + 1) / nv)), v(d, n, ...T((i + 1) / nu, (j + 1) / nv))]; tri(k[0], k[1], k[3]); tri(k[0], k[3], k[2]); } m.own = was; return m; }
      const side = s => { const from = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, w = j / nv, n = cross(f(max(0, u - e), clamp(w, e, 1 - e)), f(min(1, u + e), clamp(w, e, 1 - e)), f(clamp(u, e, 1 - e), max(0, w - e)), f(clamp(u, e, 1 - e), min(1, w + e))); v(q(i, j), s > 0 ? n : n.map(k => -k), ...T(u, w)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = from + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (s > 0) { tri(a, b, d); tri(a, d, c); } else { tri(a, d, b); tri(a, c, d); } } };
      side(1); if (both) side(-1); m.own = was; return m;
    },
    quad(a, b, c, d, o) { return m.grid(1, 1, (u, w) => [0, 1, 2].map(k => mix(mix(a[k], b[k], u), mix(d[k], c[k], u), w)), o); }, // a b c d round, seen from the front against the clock
    face(a, b, c, d, deep = 1, edge = .12) { // a b c d against the clock; four triangles round a deep middle
      const e = (p, q, r) => { const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], X = r[0] - p[0], Y = r[1] - p[1], Z = r[2] - p[2], n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X], l = hypot(...n) || 1; return n.map(k => k / l); }, n = e(a, b, c), o = [0, 1, 2].map(k => (a[k] + b[k] + c[k] + d[k]) / 4); m.core = edge; const k = [a, b, c, d].map(p => v(p, n)); m.core = deep; const mid = v(o, n); m.core = null; for (let i = 0; i < 4; i++) I.push(k[i], k[(i + 1) % 4], mid); return m;
    },
    // skip: faces that nobody sees: b(elow) t(op) l r f k
    box(x0, y0, z0, x1, y1, z1, skip = 'b') {
      const q = (s, ...p) => { if (!skip.includes(s)) m.quad(...p, { flat: true }); };
      q('f', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q('k', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); q('r', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); q('l', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
      q('t', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); q('b', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return m;
    },
    // turned round an upright line. list: [radius, height] from below
    lathe(x, z, n, list, { flat = false, turn = 0, wave = null, from = 0, to = 1 } = {}) {
      const nv = list.length - 1, rm = max(...list.map(q => q[0])), uv = !flat && abs(list[nv][1] - list[0][1]) > rm * .4; return m.grid(n, nv, (u, w) => { const k = min(nv - 1, floor(w * nv + 1e-6)), f = w * nv - k, a = mix(from, to, u) * TAU + turn, r = mix(list[k][0], list[k + 1][0], f) * (wave ? wave(a) : 1), y = mix(list[k][1], list[k + 1][1], f); return [x + sin(a) * r, y, z + cos(a) * r]; }, { flat, uv: uv ? (u, w) => [mix(from, to, u) * TAU * rm, mix(list[0][1], list[nv][1], w)] : null });
    },
    // a raw block of glacier: broken faces, leaning, the top cut off askew
    shard(x, z, y0, h, r, { n = 5, lean = [0, 0], seed = 1, cut = .5, slim = .72, wide = 1, root = 1 } = {}) {
      const R = dice(floor(abs(x * 71 + z * 131 + h * 17 + seed * 997)) + 11), turn = R() * TAU, J = Array.from({ length: n }, () => [.8 + R() * .42, (R() - .5) * .7 / n * TAU]), up = R() * TAU, bend = [0, .3 + R() * .12, .72 + R() * .1, 1], thick = [root, .94 + R() * .14, mix(1, slim, .7) + R() * .08, slim * .8];
      const p = (i, k) => { const [j, d] = J[i % n], a = turn + i / n * TAU + d, t = bend[k], q = r * j * thick[k], s = sin(a), c = cos(a); return [x + s * q * wide + lean[0] * t * t, y0 + h * t - (k === 3 ? cut * r * (1 + cos(a - up)) * .9 : 0) + (k === 1 || k === 2 ? (R1(i, k) - .5) * h * .07 : 0), z + c * q + lean[1] * t * t]; }, R1 = (i, k) => abs(sin((i % n) * 12.9 + k * 78.2 + seed)) % 1;
      for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) m.face(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), 1, k === 2 ? .02 : .2);
      const top = [x + lean[0], y0 + h - cut * r * .55, z + lean[1]]; for (let i = 0; i < n; i++) { const a = p(i, 3), b = p(i + 1, 3); m.tri(a, b, top); } return m;
    },
    tri(a, b, c) { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], X = c[0] - a[0], Y = c[1] - a[1], Z = c[2] - a[2]; let n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]; const l = hypot(...n) || 1; n = n.map(k => k / l); I.push(v(a, n, 0, 0), v(b, n, 1, 0), v(c, n, .5, 1)); return m; },
    // one feather of ice: lies along d (outward, sideways 0), hangs a little, its tip up
    feather(p, yaw, l, w, { rise = -.25, curl = .35, both = true } = {}) {
      const s = sin(yaw), c = cos(yaw); return m.grid(2, 2, (u, t) => { const k = (u - .5) * 2, h = w * (t < .5 ? mix(.75, 1, t * 2) : mix(1, 0, (t - .5) * 2)) * k * .5, o = l * (t + (t === .5 ? .06 : 0)), y = rise * l * t + curl * l * t * t - abs(k) * w * .12; return [p[0] + s * o + c * h, p[1] + y, p[2] + c * o - s * h]; }, { both, flip: false });
    },
    // a swept roof over a square: outer half sizes ox, oz at height y0, inner ones ix, iz at y1; the corners lift. Every strip folds out from its top
    eave(name, { x = 0, z = 0, ix, iz, ox, oz, y0, y1, lift = 1, n = 7, nv = 3, thick = .28, r0 = 0, r1 = 1, feathers = true, sides = 'fkrl', fl = .9, sweep = 1.8, gap = null }) { // gap: { side, half }: an opening so wide in the middle of that side (the round stair goes up through it)
      const Y = (u, w) => y0 + (y1 - y0) * (1 - w) ** sweep + lift * abs(u) ** 4 * w * w, up = (u, w) => 1 + .05 * abs(u) ** 5 * w;
      const S = { f: (u, w) => [x + u * mix(ix, ox, w) * up(u, w), Y(u, w), z + mix(iz, oz, w) * up(u, w)], k: (u, w) => [x - u * mix(ix, ox, w) * up(u, w), Y(u, w), z - mix(iz, oz, w) * up(u, w)], r: (u, w) => [x + mix(ix, ox, w) * up(u, w), Y(u, w), z - u * mix(iz, oz, w) * up(u, w)], l: (u, w) => [x - mix(ix, ox, w) * up(u, w), Y(u, w), z + u * mix(iz, oz, w) * up(u, w)] };
      const { top_, edge_, under_ } = m.dress(), long = hypot(max(ox - ix, oz - iz), y1 - y0);
      for (const s of sides) { const L = s === 'f' || s === 'k' ? ox : oz, cut = gap?.side === s, k = max(3, Math.round(n * L / max(ox, oz))) | (cut ? 1 : 0), hole = cut ? 1 / k : -1, in_ = L === ox ? ix : iz, f = hole < 0 ? S[s] : (u, w) => { const r = mix(in_, L, w), t = Math.sign(u) * min(1, (gap.half + max(0, abs(u) - hole) / (1 - hole) * (r - gap.half)) / r); return S[s](t, w); }, yaw = { f: 0, k: PI, r: PI / 2, l: -PI / 2 }[s];
        for (let i = 0; i < k; i++) { const a = i / k * 2 - 1, b_ = (i + 1) / k * 2 - 1, mid = (a + b_) / 2, top = f(mid, 0); if (hole > 0 && abs(mid) < 1e-6) continue; m.piece(name, mix(r0, r1, abs(mid) * .8 + .1), top);
          top_(); m.grid(1, nv, (u, w) => f(mix(a, b_, u), w), { flip: true, uv: (u, w) => [mix(a, b_, u) * L, -w * long] }); edge_(); const e = u => f(mix(a, b_, u), 1), low = u => { const q = e(u); return [q[0], q[1] - thick, q[2]]; }, back = u => { const q = f(mix(a, b_, u), .12); return [q[0], min(q[1] - thick, y0 + thick * .4), q[2]]; };
          m.grid(1, 1, (u, w) => between(low(u), e(u), w)); under_(); m.grid(1, 1, (u, w) => between(low(u), back(u), w), { flip: true }); edge_();
          if (feathers) for (const [o, g, d] of [[.27, 1, 0], [.76, .92, .07]]) { const p = e(o); m.feather([p[0], p[1] - d - .02, p[2]], yaw + mid * .22, fl * g, L * 2 / k * .62, { rise: -.42, curl: .5 }); } } }
      // the four ridges, ending in a curl
      for (const [a, b_] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { if (!sides.includes(b_ > 0 ? 'f' : 'k') || !sides.includes(a > 0 ? 'r' : 'l')) continue; m.piece(name, mix(r0, r1, .95), [x + a * ix, y1, z + b_ * iz]); m.tube(4, t => { const w = min(1, t / .86), q = [x + a * mix(ix, ox, w) * up(1, w), Y(1, w) + .1, z + b_ * mix(iz, oz, w) * up(1, w)], e = max(0, t - .86) / .14; return [q[0] + a * e * .5, q[1] + e * e * .75, q[2] + b_ * e * .5]; }, t => mix(.2, t > .9 ? .05 : .13, t), 7); }
      return m;
    },
    dress() { const on = (c, g, d, n) => () => { if (!m.roof) return; ink = c; m.fx(g, d, n); }; return m.roof ? { top_: on(m.roof.top, 0, .1, 'feather'), edge_: on(m.roof.edge, 0, 0), under_: on(m.roof.under, m.roof.warm || 0, .35) } : { top_() {}, edge_() {}, under_() {} }; },
    // the same over a round or a star of c corners
    round(name, { x = 0, z = 0, c = 6, ri, ro, y0, y1, lift = .6, n = 4, nv = 3, thick = .2, r0 = 0, r1 = 1, feathers = true, turn = 0, fl = .6, sweep = 1.8 }) {
      const all = c * n, near = a => { const q = ((a - turn) / TAU * c % 1 + 1) % 1; return abs(q - .5) * 2; }, R = (a, w) => mix(ri, ro, w) * mix(1, 1 / cos((near(a) ** 1) * PI / c) * cos(PI / c), .8) * (1 + .1 * near(a) ** 6 * w), f = (a, w) => [x + sin(a) * R(a, w), y0 + (y1 - y0) * (1 - w) ** sweep + lift * near(a) ** 5 * w * w, z + cos(a) * R(a, w)];
      const { top_, edge_, under_ } = m.dress(), long = hypot(ro - ri, y1 - y0);
      for (let i = 0; i < all; i++) { const a = turn + i / all * TAU, b_ = turn + (i + 1) / all * TAU, mid = (a + b_) / 2; m.piece(name, mix(r0, r1, (1 - abs(((mid / TAU + .5) % 1 + 1) % 1 - .5) * 2) * .7 + .1), f(mid, 0)); top_(); m.grid(1, nv, (u, w) => f(mix(a, b_, u), w), { flip: true, uv: (u, w) => [mix(a, b_, u) * ro, -w * long] }); edge_(); const e = u => f(mix(a, b_, u), 1), low = u => { const q = e(u); return [q[0], q[1] - thick, q[2]]; }, back = u => { const q = f(mix(a, b_, u), .1); return [q[0], y0 - thick * .2, q[2]]; }; m.grid(1, 1, (u, w) => between(low(u), e(u), w)); under_(); m.grid(1, 1, (u, w) => between(low(u), back(u), w), { flip: true }); edge_(); if (feathers) { const p = e(.5); m.feather([p[0], p[1] - .03, p[2]], mid, fl, TAU * ro / all * .95, { rise: -.42, curl: .5 }); } }
      return m;
    },
    // a round stick along a line; it keeps its sides turned the same way
    tube(n, f, r, seg = 8, { flat = false } = {}) {
      const R = typeof r === 'function' ? r : () => r, F_ = t => { const a = f(max(0, t - .002)), b = f(min(1, t + .002)), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, k = d.map(q => q / l), h = abs(k[1]) > .95 ? [1, 0, 0] : [0, 1, 0]; let s = [h[1] * k[2] - h[2] * k[1], h[2] * k[0] - h[0] * k[2], h[0] * k[1] - h[1] * k[0]]; const q = hypot(...s) || 1; s = s.map(e => e / q); return [s, [k[1] * s[2] - k[2] * s[1], k[2] * s[0] - k[0] * s[2], k[0] * s[1] - k[1] * s[0]]]; };
      return m.grid(seg, n, (u, w) => { const p = f(w), [s, t] = F_(w), a = u * TAU, q = R(w); return [0, 1, 2].map(k => p[k] + (s[k] * cos(a) + t[k] * sin(a)) * q); }, { flat });
    },
    // a railing from a to b (floor points): posts, a top bar and one flat sheet of lattice
    rail(name, a, b_, h = .9, { r0 = 0, r1 = 1, step = 1.7, w = .1, ends = true } = {}) {
      const L = hypot(b_[0] - a[0], b_[2] - a[2]), n = max(1, Math.round(L / step)), dx = (b_[0] - a[0]) / L, dz = (b_[2] - a[2]) / L, p = t => [0, 1, 2].map(k => mix(a[k], b_[k], t));
      for (let i = 0; i < n; i++) { const A_ = p(i / n), B_ = p((i + 1) / n), c = p((i + .5) / n); m.piece(name, mix(r0, r1, i / n), [c[0], c[1], c[2]]); const up = (q, y, s = 0) => [q[0] - dz * s, q[1] + y, q[2] + dx * s];
        m.quad(up(A_, .06), up(B_, .06), up(B_, h - .1), up(A_, h - .1), { both: true, uv: (u, t) => [u * step, t] }); m.quad(up(A_, h - .12, w), up(B_, h - .12, w), up(B_, h, w), up(A_, h, w), { flat: true }); m.quad(up(B_, h - .12, -w), up(A_, h - .12, -w), up(A_, h, -w), up(B_, h, -w), { flat: true }); m.quad(up(A_, h, w), up(B_, h, w), up(B_, h, -w), up(A_, h, -w), { flat: true });
        m.lathe(A_[0], A_[2], 4, [[.13, A_[1]], [.1, A_[1] + h + .06], [.17, A_[1] + h + .14], [0, A_[1] + h + .38]], { flat: true, turn: PI / 4 }); if (ends && i === n - 1) m.lathe(B_[0], B_[2], 4, [[.13, B_[1]], [.1, B_[1] + h + .06], [.17, B_[1] + h + .14], [0, B_[1] + h + .38]], { flat: true, turn: PI / 4 }); } return m;
    },
    done(name = '') {
      const n3 = I.length / 3, when = new Float32Array(n3), order = Array.from({ length: n3 }, (_, i) => i); for (let i = 0; i < n3; i++) when[i] = B[I[i * 3] * 3]; order.sort((a, b_) => when[a] - when[b_] || a - b_); { const J = I.slice(); order.forEach((from, to) => { for (let k = 0; k < 3; k++) I[to * 3 + k] = J[from * 3 + k]; }); } // in the order in which they are born: what is not there yet is not asked of the card at all
      const g = new THREE.BufferGeometry(), n = P.length / 3, i8 = new Int8Array(n * 4), c8 = new Uint8Array(n * 4), f8 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { i8[i * 4 + k] = N[i * 3 + k] * 127; c8[i * 4 + k] = clamp(C[i * 3 + k]) ** 2.2 * 255; } c8[i * 4 + 3] = 255; f8[i * 4] = clamp(F[i * 2]) * 255; f8[i * 4 + 1] = clamp(F[i * 2 + 1]) * 255; f8[i * 4 + 2] = O[i] * 255; f8[i * 4 + 3] = W[i] * 85; }
      { const far = new Map(), r = i => hypot(P[i * 3] - A[i * 3], P[i * 3 + 1] - A[i * 3 + 1], P[i * 3 + 2] - A[i * 3 + 2]); for (let i = 0; i < S_.length; i++) far.set(S_[i], max(far.get(S_[i]) || .1, r(i))); for (let i = 0; i < S_.length; i++) B[i * 3 + 2] = B[i * 3 + 2] > .5 ? max(.6, far.get(S_[i])) : -far.get(S_[i]); }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(i8, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c8, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('aAnchor', new THREE.BufferAttribute(new Float32Array(A), 3)); g.setAttribute('aBirth', new THREE.BufferAttribute(new Float32Array(B), 3)); g.setAttribute('aFx', new THREE.BufferAttribute(f8, 4, true));
      g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.userData.lite = { full: I.length, forms: [] }; g.userData.when = order.map(i => when[i]); g.userData.order = order; g.userData.parts = parts; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 22, 0), 40); g.name = name; return g;
    },
  };
  return m;
}
