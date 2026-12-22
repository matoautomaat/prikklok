// WOK WARS: the mountain under the course. One ridge from the rice terraces to
// the summit, a stream that falls down below the route, trees on the banks and
// a sea of clouds on both sides. Everything here is scenery: nobody ever
// touches it. The pictures and shaders are in nature.js.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { STREAM, BANK, WIDE, rng } from './course.js';

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// what grows there: [model, how many, nearest and farthest from the route, smallest and largest]
const GROW = [
  [['blossom', 10, 20, 46, 0.9, 1.35], ['rock', 5, 17, 40, 0.5, 1.1]],
  [['bamboostand', 40, 18, 50, 0.8, 1.35], ['rock', 7, 16.5, 34, 0.5, 1]],
  [['pine', 20, 20, 52, 0.8, 1.35], ['rock', 9, 16.5, 36, 0.6, 1.3], ['stonelantern', 5, 16, 18, 1, 1.2], ['teapot', 1, 24, 28, 1, 1.2], ['steamerstack', 1, 24, 28, 1, 1.2]],
  [['maple', 36, 18.5, 48, 0.8, 1.45], ['rock', 9, 16.5, 34, 0.5, 1.3], ['chili', 1, 22, 30, 0.9, 1.3]],
  [['pinesnow', 30, 19, 52, 0.8, 1.45], ['rocksnow', 10, 16.5, 38, 0.6, 1.4]],
  [['pine', 9, 24, 42, 0.8, 1.2], ['stonelantern', 6, 16, 17, 1.1, 1.3], ['blossom', 10, 19, 32, 0.9, 1.25], ['rocksnow', 4, 17, 34, 0.5, 1]],
];
// small green in between: [model, how many, nearest and farthest, smallest and largest]
const SMALL = [
  [['riceplant', 640, 16.5, 38, 0.8, 1.3], ['tuft', 70, 14.4, 24, 0.7, 1.25], ['reed', 12, 14.3, 16, 0.6, 1], ['bush', 9, 15, 36, 0.7, 1.2]],
  [['fern', 60, 14.3, 27, 0.7, 1.5], ['bush', 14, 15, 34, 0.7, 1.3], ['tuft', 22, 14.4, 24, 0.7, 1.2]],
  [['fern', 20, 14.4, 26, 0.7, 1.3], ['tuft', 34, 14.4, 28, 0.7, 1.2], ['bush', 9, 15, 30, 0.7, 1.2]],
  [['fern', 30, 14.4, 28, 0.7, 1.3], ['reed', 16, 14.4, 24, 0.6, 1.1]],
  [['reed', 9, 14.4, 20, 0.5, 0.8]],
  [['reed', 60, 14.4, 30, 0.6, 1.1], ['tuft', 16, 14.4, 22, 0.7, 1.1]],
];
// along the edge of the stream: [model, how many for every 10 m on each side, smallest and largest]
const EDGE = [[['tuft', 6, 0.6, 1.15], ['fern', 1.6, 0.7, 1]], [['fern', 5, 0.7, 1.3], ['tuft', 1.5, 0.6, 1], ['bush', 0.7, 0.6, 1]], [['tuft', 2.2, 0.5, 0.9], ['fern', 1.8, 0.6, 1]], [['fern', 3.2, 0.6, 1.1], ['reed', 1, 0.5, 0.9]], [['reed', 0.8, 0.4, 0.7]], [['reed', 3.5, 0.5, 1], ['tuft', 2, 0.6, 1]]];
const RAD = { bamboostand: 2.6, pine: 3, pinesnow: 2.9, maple: 3.3, blossom: 3, rock: 1.8, rocksnow: 1.8, teapot: 6, steamerstack: 5, chili: 5, stonelantern: 1 };
const RICE = 1.5, SPRING = 0.85; // height of a step of the rice terraces, and of the pools of the hot springs

export function buildMountain({ C, Q, A, G, N, many, matrix, legs = [] }) {
  const R = rng(C.seed * 131 + 9), rand = (a, b) => a + (b - a) * R(), own = m => { m.userData.own = true; G.add(m); return m; };
  const F = C.finish, top = F.z - 78, foot = 46, lite = !!Q.lite, plain = !Q.shadow; N.land(C);
  const edges = [1, 2, 3, 4, 5].map(k => C.zones.find(z => z.k === k)?.z1 ?? -1e5), zoneOf = z => edges.reduce((v, e) => v + 1 - smooth(e - 8, e + 8, z), 0), near = (z, k) => clamp(1 - Math.abs(zoneOf(z) - k));

  // soft noise, -1..1
  const P = Array.from({ length: 4096 }, () => R() * 2 - 1), at = (i, j) => P[((i & 63) * 64 + (j & 63))];
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return mix(mix(at(i, j), at(i + 1, j), s), mix(at(i, j + 1), at(i + 1, j + 1), s), t); };
  const ledge = (y, h, k) => { const q = y / h, f = Math.floor(q); return mix(y, (f + smooth(0.30, 0.62, q - f)) * h, k); };

  // ------------------------------------------------------------ the shape of the land
  // the smooth height next to the stream, before terraces are cut into it
  function base(x, z) {
    const a = Math.abs(x), over = Math.max(0, a - (WIDE + 2.5)), s = x < 0 ? 40 : 0, zv = zoneOf(z), wet = clamp(1 - zv) + clamp(1 - Math.abs(zv - 2)), w3 = clamp(1 - Math.abs(zv - 3)), w4 = clamp(1 - Math.abs(zv - 4)), wild = 1 - wet * 0.75;
    let y = C.level(z) + BANK + clamp((a - WIDE) / 5) * (0.5 + noise(x * 0.12 + s, z * 0.12) * 0.7) - over * over * 0.0105 - over * 0.12;
    y += noise(x * 0.045 + s, z * 0.045) * Math.min(6, over * 0.24) + noise(x * 0.13 + s, z * 0.13 + 7) * Math.min(2.4, over * 0.16) * wild;
    y -= (1 - Math.abs(noise(z * 0.034 + 5 + s, x * 0.009))) ** 4 * Math.min(10, over * 0.34) * wild; // gullies
    if (w3 > 0) y += smooth(18, 31, a) * (8 + 6 * noise(x * 0.03 + s, z * 0.055 + 3)) * w3; // the walls of the gorge
    if (w4 > 0) y += smooth(18, 34, a) * (4 + 6 * noise(x * 0.04 + s, z * 0.06 + 9)) * w4;
    if (w3 + w4 > 0) y = ledge(y + noise(x * 0.09, z * 0.09) * 1.2, 4.6, (w3 + w4) * 0.72 * smooth(16, 20, a));
    if (z < top) y -= (top - z) ** 1.55 * 0.35; // past the temple it drops away
    if (z > 14) y -= (z - 14) ** 1.3 * 0.12;
    return y;
  }
  // how much it is cut into steps there, and how high the steps are
  const stepAt = z => (zoneOf(z) < 1 ? RICE : SPRING), cut = (x, z) => { const a = Math.abs(x), v = zoneOf(z), k = v < 1 ? smooth(0.55, 0.25, v) * (1 - smooth(30, 38, z)) : smooth(0.55, 0.25, Math.abs(v - 2)) * (1 - smooth(27, 34, a)); return k * smooth(15.2, 16.6, a) * (1 - smooth(44, 56, a)); };
  function ground(x, z) { const h = base(x, z), k = cut(x, z); if (k <= 0) return h; const s = stepAt(z); return mix(h, Math.floor(h / s) * s, k); }
  const pool = (x, z) => cut(x, z) * smooth(-0.55, -0.35, noise(x * 0.05 + 31, z * 0.045)); // some steps are dry
  const bank = (s, z) => 12.75 + noise(z * 0.17 + s * 9, 3.3) * 0.85 + noise(z * 0.6 + s * 5, 8.1) * 0.3; // where the water meets the rock
  const cloudY = z => C.level(z) * 0.5 - 25;

  // the water: it falls where the route goes up steeply
  const H = 1.9, fallAt = z => smooth(0.16, 0.34, (C.level(z - 2.5) - C.level(z + 2.5)) / 5), yOf = z => { const l = C.level(z), k = fallAt(z) * 0.92, q = l / H + noise(z * 0.05, 1.7) * 0.9, f = Math.floor(q), u = q - f; return l + STREAM + k * H * (smooth(0.40, 0.60, u) - u + (u - 0.5) * 0.06); };

  // ------------------------------------------------------------ what stands on it (first, because it throws shade on the ground)
  const by = {}, placed = [];
  for (const r of C.zones) for (const [name, count, a, b, s0, s1] of GROW[r.k]) {
    if (!A.has(name)) continue;
    const n = Math.max(1, Math.round(count * (count > 2 ? Q.decor : 1) * (r.z1 - r.z0) / 65)), z1 = Math.min(r.z1, 30), z0 = Math.max(r.z0, top + 6);
    for (let i = 0, tries = 0; i < n && tries < n * 14; tries++) {
      const s = R() < 0.5 ? -1 : 1, x = s * (a + (b - a) * R() ** 1.5), z = rand(z0, z1), sc = rand(s0, s1), rad = RAD[name] * sc;
      if (Math.abs(x) - rad < WIDE + 0.6 || placed.some(p => Math.hypot(p.x - x, p.z - z) < p.r + rad) || (RAD[name] > 2 && pool(x, z) > 0.5)) continue;
      placed.push({ x, z, r: rad * 0.8, tall: RAD[name] > 2 }); (by[name] ||= []).push([x, ground(x, z) - 0.25, z, rand(0, TAU), sc]); i++;
    }
  }
  const shadeOf = (() => { const cell = new Map(), key = (i, j) => i * 4096 + j; for (const p of placed) { const i = Math.floor(p.x / 8), j = Math.floor(p.z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = key(i + a, j + b); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(p); } }
    return (x, z) => { let s = 1; for (const p of cell.get(key(Math.floor(x / 8), Math.floor(z / 8))) || []) { const d = Math.hypot(p.x - x, p.z - z) / (p.r * (p.tall ? 1.9 : 1.5)); if (d < 1) s *= 1 - (1 - d) * (p.tall ? 0.55 : 0.5); } return Math.max(0.35, s); }; })();

  // ------------------------------------------------------------ the ridge
  { const parts = []; let V = null; // cut into lengths, so what is behind you is not drawn
    const open = () => { V = { p: [], n: [], g: [], h: [], i: [] }; parts.push(V); };
    const e = 0.6, slope = (x, z) => { const gx = (base(x + e, z) - base(x - e, z)) / (2 * e), gz = (base(x, z + e) - base(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l]; };
    const put = (x, y, z, n, share, steep, f = 0, water = 0, wet = 0, dark = 1) => { V.p.push(x, y, z); V.n.push(...n); V.g.push(share, steep, shadeOf(x, z) * dark, smooth(cloudY(z) + 11, cloudY(z) - 1, y) * 0.96); V.h.push(f, water, wet); return V.p.length / 3 - 1; };
    const steepOf = (n, z) => smooth(0.84, 0.60, n[1] + noise(z * 0.3, n[0] * 9) * 0.05), more = (x, z) => noise(x * 0.07 + 11, z * 0.07) * 0.35;
    const tri = (a, b, c, s) => (s > 0 ? V.i.push(a, b, c) : V.i.push(a, c, b));
    // a grid along the ridge; next to the stream it goes down below the water
    const X = [0, 1, 2, 3, WIDE + 0.9, 16.4, 18.4, 20.8, 23.6, 27, 31, 37, 46], FAR = [45, 58, 74, 100, 140, 210], DZ = plain ? 4 : lite ? 3.3 : 2.7, rows = Math.ceil((foot - top + 90) / DZ), LEN = Math.round(100 / DZ);
    const spot = (i, z, s) => { if (i > 3) { const j = i > 4 && i < X.length - 1 ? noise(i * 7.1, z * 0.21 + s * 3) * 0.7 : 0; return [(X[i] + j) * s, null]; } const b = bank(s, z), w = C.level(z) + STREAM; const up = noise(z * 0.31 + s * 4, 5.5); if (z < F.z - 24) return [[2, 6, 11, WIDE - 0.1][i] * s, null]; return [[(b - 0.9) * s, w - 1.2], [(b + 0.1 + noise(z * 0.5, 2 + s) * 0.35) * s, w + 0.25], [(b + 0.6 + noise(z * 0.43, 7 + s) * 0.45) * s, w + 1.7 + up * 0.5], [Math.max(b + 0.9 + up * 0.3, WIDE - 0.15) * s, C.level(z) + BANK - 0.10 + up * 0.32]][i]; };
    const line = (z, s, xs, sk) => xs.map((_, i) => {
      const [x, y0] = sk ? [xs[i] * s, null] : spot(i, z, s), b = base(x, z);
      if (y0 != null) { const out = i < 3 ? [-s * 0.9, 0.42, noise(z * 0.4, i) * 0.5] : [-s * 0.45, 0.88, 0], l = Math.hypot(...out); return { x, z, h: y0, k: 0, v: put(x, y0, z, out.map(q => q / l), 0, i < 3 ? 1 : 0.45, 0, 0, [1, 1, 0.45, 0.1][i], [0.55, 0.8, 0.95, 1][i]) }; }
      const n = slope(x, z), k = sk ? 0 : cut(x, z), y = b - (sk && !i ? 0.5 : 0); return { x, z, h: y, k, v: put(x, y, z, n, more(x, z), steepOf(n, z)) };
    });
    // a triangle cut into flat steps with upright sides
    const steps = (t, s) => {
      const S = stepAt((t[0].z + t[1].z + t[2].z) / 3), lo = Math.min(t[0].h, t[1].h, t[2].h), hi = Math.max(t[0].h, t[1].h, t[2].h), k0 = Math.floor(lo / S), k1 = Math.floor(hi / S - 1e-6);
      const lerp = (a, b, h) => { const u = clamp((h - a.h) / (b.h - a.h || 1)); return { x: mix(a.x, b.x, u), z: mix(a.z, b.z, u), h, k: mix(a.k, b.k, u) }; };
      const half = (poly, h, up) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], ia = up ? a.h >= h : a.h <= h, ib = up ? b.h >= h : b.h <= h; if (ia) out.push(a); if (ia !== ib) out.push(lerp(a, b, h)); } return out; };
      for (let k = k0; k <= k1; k++) {
        let poly = t; if (k > k0) poly = half(poly, k * S, true); if (k < k1) poly = half(poly, (k + 1) * S, false); if (poly.length < 3) continue;
        const ids = poly.map(q => { const n = slope(q.x, q.z), f = clamp(q.h / S - k), l = [n[0] * (1 - q.k), mix(n[1], 1, q.k), n[2] * (1 - q.k)], m = Math.hypot(...l); return put(q.x, mix(q.h, k * S, q.k), q.z, l.map(w => w / m), more(q.x, q.z) + (S === SPRING ? 0.34 * q.k : 0), steepOf(n, q.z) * (1 - q.k), f, pool(q.x, q.z), 0, 1 - q.k * 0.45 * smooth(0.82, 1, f)); });
        for (let i = 1; i < ids.length - 1; i++) tri(ids[0], ids[i], ids[i + 1], s);
        if (k < k1) { // the side up to the next step
          const h = (k + 1) * S, seg = []; for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if ((a.h < h) !== (b.h < h)) seg.push(lerp(a, b, h)); }
          if (seg.length === 2) { const q = seg.map(p => { const n = slope(p.x, p.z), l = Math.hypot(n[0], n[2]) || 1, d = [n[0] / l, n[2] / l], w = [d[0] * 0.9, 0.42, d[1] * 0.9], a = 0.26 * p.k; return [put(p.x + d[0] * a, mix(h, k * S, p.k) - 0.02, p.z + d[1] * a, w, 0, 1, 0, 0, 0.55 * p.k, 0.72), put(p.x, h, p.z, [d[0] * 0.6, 0.8, d[1] * 0.6], 0, 0.8, 0, 0, 0, 1), d]; });
            const [a, b] = q, ux = seg[1].x - seg[0].x, uz = seg[1].z - seg[0].z, flip = (uz * a[2][0] - ux * a[2][1]) > 0; if (flip) V.i.push(a[0], a[1], b[0], b[0], a[1], b[1]); else V.i.push(a[0], b[0], a[1], b[0], b[1], a[1]); }
        } }
    };
    const cell = (a, b, c, d, s) => { const go = (p, q, r) => (Math.max(p.k, q.k, r.k) > 0.001 ? steps([p, q, r], s) : tri(p.v, q.v, r.v, s)); if ((a.x + c.z | 0) & 1) { go(a, b, c); go(b, d, c); } else { go(a, b, d); go(a, d, c); } };
    const strip = (xs, dz, n, len, far) => { for (let j0 = 0; j0 < n; j0 += len) { open(); for (const s of [1, -1]) { let last = null; for (let j = j0; j <= Math.min(n, j0 + len); j++) { const l = line(foot - j * dz, s, xs, far); if (last) for (let i = 0; i < xs.length - 1; i++) cell(last[i], last[i + 1], l[i], l[i + 1], s); last = l; } } } };
    strip(X, DZ, rows, LEN, false); strip(FAR, DZ * 4, Math.ceil(rows / 4), 20, true);
    // the top itself, behind the last terrace, and the meadow at the foot
    const flat = (z1, z0, dz) => { open(); let last = null; for (let z = z1; z > z0 - dz; z -= dz) { const l = [-WIDE - 1, -9, -4, 0, 4, 9, WIDE + 1].map(x => { const s = x < 0 ? -1 : 1, y = base(s * Math.max(WIDE + 0.9, Math.abs(x)), z) + (Math.abs(x) < WIDE ? 0.05 : -0.1); return put(x, y, z, [0, 1, 0], more(x, z), 0); }); if (last) for (let i = 0; i < 6; i++) V.i.push(last[i], last[i + 1], l[i], last[i + 1], l[i + 1], l[i]); last = l; } };
    flat(F.z - 18, top - 60, 6); flat(foot, 13, 5);
    const mat = N.ground(lite, plain);
    for (const v of parts) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.n, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(v.g, 4)); g.setAttribute('aH', new THREE.Float32BufferAttribute(v.h, 3)); g.setIndex(v.i); const m = own(new THREE.Mesh(g, mat)); m.receiveShadow = true; m.name = 'ridge'; m.renderOrder = 1; /* the dear ones last: only what nothing hides gets coloured */ } }

  // ------------------------------------------------------------ the stream, from the summit down: pools with small falls between them
  { const z1 = 13, z0 = F.z - 20;
    const fine = []; for (let z = z1; z >= z0; z -= 0.2) fine.push([z, yOf(z)]);
    const keep = [0]; for (let i = 0; i < fine.length - 1;) { let j = i + 1; for (let k = i + 2; k < fine.length && fine[i][0] - fine[k][0] < 5; k++) { let ok = true; for (let m = i + 1; m < k && ok; m++) { const u = (m - i) / (k - i); if (Math.abs(fine[m][1] - mix(fine[i][1], fine[k][1], u)) > 0.05) ok = false; } if (!ok) break; j = k; } keep.push(j); i = j; }
    const p = [], nn = [], w = [], idx = [], W = plain ? 9 : 13, E = plain ? [0, 1.4, 3.6, 7, 99] : [0, 0.9, 2.2, 4, 6.2, 8.6, 99]; let run = 0; const rows = keep.map(i => fine[i]), runs = [];
    rows.forEach(([z, y], j) => {
      const a = rows[Math.max(0, j - 1)], b = rows[Math.min(rows.length - 1, j + 1)], sl = (b[1] - a[1]) / Math.max(0.05, a[0] - b[0]), l = Math.hypot(1, sl), fast = clamp((sl - 0.35) / 0.9), next = rows[Math.min(rows.length - 1, j + 2)], after = clamp((((next[1] - y) / Math.max(0.1, z - next[0])) - 0.35) / 0.9); // foam on the fall and just below it
      if (j) { const q = rows[j - 1], d = Math.hypot(q[0] - z, q[1] - y); run -= d / (1 + 3.4 * clamp((((y - q[1]) / Math.max(0.05, q[0] - z)) - 0.2) / 1.2)); }
      runs.push(run); const foam = Math.max(fast * 0.74, after * 0.60) + fallAt(z) * 0.08;
      for (let i = 0; i < W; i++) { const s = i < W / 2 ? -1 : 1, m = Math.min(i, W - 1 - i), e = E[m], b0 = bank(s, z) + 0.45, x = e > 50 ? noise(z * 0.1, 6) * 1.5 : s * (b0 - e), go = noise(x * 0.38 + 2, z * 0.045) * 1.8 + noise(x * 1.2, z * 0.09) * 1.3; p.push(x, y, z + go); nn.push(0, 1 / l, sl / l); w.push(run + noise(x * 0.3, z * 0.1) * 0.5, clamp(foam * (0.75 + 0.45 * noise(x * 0.9, z * 0.11)) + (0.95 + 0.3 * noise(z * 0.5, s * 7)) * Math.exp(-e * 1.05), 0, 1.3), clamp(e / 5.5)); }
      if (j) for (let i = 0; i < W - 1; i++) { const c = (j - 1) * W + i, d = j * W + i; idx.push(c, c + 1, d, c + 1, d + 1, d); }
    });
    // foam where a post stands in the water, longer on the side the water runs to. legs: [x, z, radius] of the ones under the route
    const FLOAT = ['board', 'dumpling', 'tofuraft', 'tray', 'plate', 'sugar', 'icecube'], posts = legs.concat(C.solids.filter(s => s.look === 'post' || (!s.move && FLOAT.includes(s.look))).map(s => [s.x, s.z, s.look === 'post' ? s.r * 0.92 : 0.36]));
    for (const [px, pz, r] of posts) {
      if (Math.abs(px) > 12 || pz > z1 - 3 || pz < z0 + 3 || fallAt(pz) > 0.25) continue;
      const o = p.length / 3, n = plain ? 7 : 10;
      for (let i = 0; i <= n; i++) for (const k of [0, 1]) { const a = i / n * TAU, c = Math.cos(a), d = r * 0.85 + k * (0.55 + 0.9 * Math.max(0, c) + 0.2 * noise(i * 1.7, pz)), x = px + Math.sin(a) * d, z = pz + c * d; let j = 1; while (j < rows.length - 1 && rows[j][0] > z) j++; const u = clamp((rows[j - 1][0] - z) / (rows[j - 1][0] - rows[j][0])); p.push(x, mix(rows[j - 1][1], rows[j][1], u) + 0.05 - k * 0.03, z); nn.push(0, 1, 0); w.push(mix(runs[j - 1], runs[j], u) + noise(x * 0.3, z * 0.1) * 0.5, k ? 0 : 1.35, clamp((bank(x < 0 ? -1 : 1, z) + 0.45 - Math.abs(x)) / 5.5)); }
      for (let i = 0; i < n; i++) { const a = o + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 3)); g.setIndex(idx); const m = own(new THREE.Mesh(g, N.water(lite, plain))); m.receiveShadow = true; m.name = 'stream'; m.renderOrder = 2; }

  // ------------------------------------------------------------ the sea of clouds, below on both sides and behind the summit
  { const p = [], c = [], idx = [], nx = 9, z1 = 170, z0 = F.z - 460, nz = Math.round((z1 - z0) / 30);
    for (const s of [-1, 1]) { const o = p.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, z = mix(z1, z0, j / nz), x = s * (z < top - 12 ? u ** 1.6 * 560 : 30 + u ** 1.7 * 530), h = noise(x * 0.013 + 3, z * 0.013); p.push(x, cloudY(Math.max(z, top)) + h * 5 - 3 - u * 8, z); c.push(h * 0.5 + 0.5); if (i < nx && j < nz) { const a = o + j * (nx + 1) + i, b = a + 1, d = a + nx + 1, f = d + 1; if (s > 0) idx.push(a, b, d, b, f, d); else idx.push(a, d, b, b, d, f); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 1)); g.setIndex(idx); const m = own(new THREE.Mesh(g, N.clouds)); m.name = 'clouds'; m.renderOrder = 3;
    // clouds that float in it, and steam above the hot springs
    const P4 = [], Q4 = [], n = Math.round((plain ? 22 : lite ? 36 : 46) * (z1 - F.z) / 700), hot = C.zones.find(z => z.k === 2);
    for (let i = 0; i < n; i++) { const s = i & 1 ? 1 : -1, u = (i + R()) / n, z = mix(20, F.z - 190, u), far = R(), w = rand(46, 78) + far * 90, x = s * (z < top ? rand(8, 90) : 62 + far * 230); P4.push([x, cloudY(Math.max(z, top)) - 3, z, w]); Q4.push([i % 4, R() < 0.5 ? 1 : 0, rand(0.75, 0.95), 0]); }
    if (hot) for (let i = 0; i < (plain ? 8 : 16); i++) { const s = i & 1 ? 1 : -1, z = rand(hot.z0 + 4, hot.z1 - 4), x = s * rand(17, 34); P4.push([x, ground(x, z) + 0.3, z, rand(9, 16)]); Q4.push([i % 4 + rand(0, 0.4), i & 2 ? 1 : 0, 0.34, 1]); }
    P4.map((q, i) => [q, Q4[i]]).sort((a, b) => a[0][2] - b[0][2]).forEach(([q, w], i) => { P4[i] = q; Q4[i] = w; }); // the farthest first
    const k = new THREE.InstancedBufferGeometry(), sq = new THREE.PlaneGeometry(1, 1); k.setAttribute('position', sq.attributes.position); k.setIndex(sq.index); k.instanceCount = P4.length; k.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P4.flat()), 4)); k.setAttribute('aQ', new THREE.InstancedBufferAttribute(new Float32Array(Q4.flat()), 4));
    const q = own(new THREE.Mesh(k, N.puffs)); q.frustumCulled = false; q.renderOrder = 1; q.name = 'puffs'; }

  // ------------------------------------------------------------ everything that stands there
  if (A.has('stonelantern')) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) (by.stonelantern ||= []).push([F.x + s * 9.6, F.y, F.z - 1 - i * 4, s * Math.PI / 2, 1.2]); // a row on the last terrace
  for (const r of C.zones) for (const [name, count, a, b, s0, s1] of SMALL[r.k]) {
    if (!A.has(name)) continue;
    const wet = name === 'riceplant', n = Math.round(count * Q.decor * (r.z1 - r.z0) / 65), z1 = Math.min(r.z1, 26), z0 = Math.max(r.z0, F.z - 40);
    for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
      const x = (R() < 0.5 ? -1 : 1) * (a + (b - a) * R() ** 1.4), z = rand(z0, z1), h = base(x, z), f = h / RICE - Math.floor(h / RICE), w = pool(x, z);
      if (wet ? w < 0.7 || f < 0.18 || f > 0.92 : w > 0.5 && f > 0.14) continue; // rice in the water, the rest beside it
      (by[name] ||= []).push([x, ground(x, z) - 0.04, z, wet ? rand(-0.3, 0.3) : rand(0, TAU), rand(s0, s1)]); i++;
    }
  }
  // stones and green along the water, and stones in the falls
  for (const s of [-1, 1]) for (let z = Math.min(20, foot); z > F.z - 24; z -= 10) {
    const k = clamp(Math.floor(zoneOf(z) + 0.5), 0, 5) | 0;
    for (const [name, n, s0, s1] of EDGE[k]) if (A.has(name)) for (let c = n * Q.decor; c > 0; c--) if (c >= 1 || R() < c) { const zz = z - R() * 10, x = s * rand(WIDE - 0.05, WIDE + 1); (by[name] ||= []).push([x, C.level(zz) + BANK - 0.22, zz, rand(0, TAU), rand(s0, s1)]); }
    if (A.has('bankstone')) { const L = by.bankstone ||= [], put = (x, y, zz, a, b) => { const c = a + (b - a) * R() ** 1.8; L.push([x, y, zz, rand(0, TAU), c * rand(0.7, 1.5), c * rand(0.75, 1.3), c * rand(0.7, 1.5)]); };
      for (let i = 0, zz = z - R() * 10; i < 4 * Q.decor; i++) { if (R() < 0.4) zz = z - R() * 10; else zz -= rand(0.7, 1.6); put(s * (bank(s, zz) - rand(-0.3, 0.9)), yOf(zz) - rand(0, 0.3), zz, 0.45, 1.6); } // at the foot of the bank
      if (R() < 0.8 * Q.decor) { const zz = z - R() * 10; put(s * rand(WIDE + 0.9, WIDE + 2.2), C.level(zz) + BANK - 0.1, zz, 0.4, 0.9); }
      if (fallAt(z - 5) > 0.5) for (let i = 0; i < 4 * Q.decor; i++) { const zz = z - R() * 10; put(s * rand(1.5, 12), Math.min(yOf(zz + 1.5), yOf(zz)) - 0.15, zz, 0.6, 1.3); } }
  }
  if (A.has('karst')) for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, u = (i + rand(0, 0.8)) / 9, z = -60 + (F.z - 60) * u, sc = rand(0.9, 1.6); (by.karst ||= []).push([s * rand(120, 230), cloudY(z) - 10 * sc, z, rand(0, TAU), sc, sc * rand(0.9, 1.25), sc]); }
  // the temple on the summit: big enough to see from the first step, so you always know where you are going
  if (A.has('pagoda')) by.pagoda = [[F.x, F.y - 0.6, F.z - 50, 0, 2.3]];
  const small = new Set(SMALL.flat().map(q => q[0]));
  for (const [name, l] of Object.entries(by)) {
    const big = name === 'pagoda' || name === 'karst', m = many(name, l.length, { cast: !big && name !== 'bankstone' && !small.has(name), receive: false }); l.forEach((q, i) => m.set(i, matrix(...q)));
    for (const o of [...m.meshes, ...(m.lo || [])]) { const k = o.material; if (k.name === 'leaf') o.material = N.leaf(lite, k.map); else if (k.name === 'stone') { o.material = N.stone(lite, plain, big); o.receiveShadow = !big; } else if (k.name === 'build') { k.color.setScalar(1.25); o.receiveShadow = !big; } }
  }
  return { ground };
}
