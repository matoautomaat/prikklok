// ECHO ISLES, your own hero: sixteen heads of hair, grown here from the head itself, no file to fetch. A thin cap on the skull and locks that lie on it, fall off it and hang down:
// a lock starts somewhere on the head and goes down along it, out of the head and off the shoulders by itself. One mesh, one colour picture, on the bones of the head and the chest.
//   const S = skull(headGeometry)            how far the head reaches in every direction
//   growHair(S, 'long') -> { position, normal, uv, skinIndex, skinWeight, index }   plain arrays; bones: 3 the neck, 4 the head, 2 the chest
import { HAIR } from './record.js';

const C = [0, 1.405, 0.004], { sin, cos, PI, hypot, min, max, abs, atan2, acos } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const dir = (az, el) => [sin(az) * sin(el), cos(el), cos(az) * sin(el)], unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const angles = p => { const d = unit(p); return [atan2(d[0], d[2]), acos(clamp(d[1], -1, 1))]; };

const NA = 36, NE = 18, EL = 2.5; // a small map of the head: 36 ways round, 18 from the crown down
export function skull(g) { // the ears do not count: hair goes behind them
  const p = g.attributes.position, L = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > 1.262 && !(abs(x) > 0.083 && z < 0.045 && y < 1.43)) L.push([x - C[0], y - C[1], z - C[2]]); }
  const D = L.map(q => { const r = hypot(...q); return [q[0] / r, q[1] / r, q[2] / r, r]; }), R = new Float32Array(NA * (NE + 1));
  for (let e = 0; e <= NE; e++) for (let a = 0; a < NA; a++) { const d = dir(a / NA * 2 * PI, e / NE * EL); let s = 0, w = 0; for (const q of D) { const c = q[0] * d[0] + q[1] * d[1] + q[2] * d[2]; if (c < 0.955) continue; const k = (c - 0.955) ** 2 * 400 + 1e-5; s += q[3] * k; w += k; } R[e * NA + a] = w ? s / w : 0.1; }
  return (az, el) => { const x = ((az / (2 * PI)) % 1 + 1) % 1 * NA, y = clamp(el / EL) * (NE - 1e-6), i = x | 0, j = y | 0, u = x - i, v = y - j, q = (a, b) => R[b * NA + a % NA]; return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); };
}

// how far down the hair grows, at every side: the forehead, the temple, before and behind the ear, the nape
const LINE = [[0, 0.89], [0.25, 0.90], [0.5, 0.97], [0.72, 1.08], [0.95, 1.22], [1.15, 1.50], [1.32, 1.80], [1.45, 1.78], [1.62, 1.58], [1.9, 1.80], [2.3, 2.12], [2.7, 2.24], [PI, 2.27]];
export const edge = az => { let a = abs(((az + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI), i = 1; while (i < LINE.length - 1 && LINE[i][0] < a) i++; const [x0, y0] = LINE[i - 1], [x1, y1] = LINE[i]; return mix(y0, y1, smooth(x0, x1, a)); };

function maker(S) {
  const P = [], U = [], I = [], W = []; let seed = 20011; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const put = (p, u, v, w) => { P.push(...p); U.push(u, v); W.push(w ?? clamp((1.235 - p[1]) / 0.13, 0, 0.85)); return P.length / 3 - 1; }; // below the chin it goes with the shoulders
  const on = (az, el, up) => add(C, dir(az, el), S(az, el) + up);
  // the cap: thick(az, share) metres above the skin, 0 at the crown to 1 at the hairline
  function cap(thick, { cols = 32, rows = 9, low = 0, line = edge, tuck = 0.004 } = {}) {
    const first = P.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const az = i / cols * 2 * PI, k = j / rows, el = max(0.0001, k * (line(az) + low)); put(on(az, el, j === rows ? -tuck : thick(az, k) + 0.002), i / cols * 6, 0.08 + k * 0.72, 0); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = first + j * (cols + 1) + i, b = a + cols + 1; if (j) I.push(a, b, a + 1); I.push(a + 1, b, b + 1); }
  }
  // a band along a road of points: flat, pointed at the end, a little thicker in the middle. out: which way is up from the head
  function band(road, wide, thick, { tip = 0, u = rnd(), root = 0.35, sides = 5, v0 = 0.1, v1 = 1, w } = {}) {
    const n = road.length, first = P.length / 3; if (n < 2) return; let was = null;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), p = road[i], t = unit(add(road[min(n - 1, i + 1)], road[max(0, i - 1)], -1)); let o = add(p, C, -1); if (p[1] < C[1]) o[1] *= 0.3; if (was) o = add(o, was, 0.12); o = unit(add(o, t, -dot(o, t))); was = o; const s = cross(t, o), grow = typeof wide === 'function' ? wide(k) : wide * (k < 0.3 ? mix(root, 1, k / 0.3) : mix(1, tip, smooth(0.55, 1, k) ** 1.3)), h = (typeof thick === 'function' ? thick(k) : thick) * (typeof wide === 'function' ? 1 : grow / wide);
      for (let j = 0; j < sides; j++) { const a = j / sides * 2 * PI + PI / 2; put(add(add(p, s, cos(a) * grow), o, sin(a) * h), u + cos(a) * 0.16, mix(v0, v1, k), w); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = first + i * sides + j, b = first + i * sides + (j + 1) % sides, c = a + sides, d = b + sides; I.push(a, b, c, b, d, c); }
    for (const [i, turn] of [[0, 1], [n - 1, 0]]) { const o = first + i * sides; for (let j = 1; j < sides - 1; j++) turn ? I.push(o, o + j + 1, o + j) : I.push(o, o + j, o + j + 1); }
  }
  // the road of a lock: down along the head from (az, el), then straight down. lift: how far above the skin; to: the lowest it may come; lean: sideways; in: back to the neck
  function fall(az, el, long, { lift: top = 0.012, step = 0.018, to = 0.9, lean = 0, tuck = 0.15, sway = 0, turns = 3, phase = 0, flare = 0, grow = 0 } = {}) {
    const road = [], n = max(3, Math.round(long / step)); let lift = top * 0.45, p = on(az, el, lift), t = null; // it begins between the others
    for (let i = 0; i <= n; i++) {
      const k = i / n; lift = top * (0.45 + 0.55 * smooth(0, 0.055, k * long)); let q = p; if (sway) { const d = add(p, C, -1), s = unit(cross([0, 1, 0], [d[0], 0, d[2]])); const a = phase + k * turns * 2 * PI, m = sway * smooth(0, 0.3, k); q = add(add(p, s, sin(a) * m), unit([d[0], 0, d[2]]), cos(a) * m * 0.6); } road.push(q); if (p[1] < to) break;
      const d = add(p, C, -1), r = hypot(...d), [a, e] = angles(d), o = d.map(x => x / r), down = unit(add([0, -1, 0], o, o[1])), side = [cos(a), 0, -sin(a)], hug = 1 - smooth(1.45, 2.0, e); let g = unit([down[0] * hug - o[0] * tuck * (1 - hug) + side[0] * lean + o[0] * flare * k, down[1] * hug - (1 - hug), down[2] * hug - o[2] * tuck * (1 - hug) + side[2] * lean + o[2] * flare * k]);
      t = t ? unit(add(g, t, 0.9)) : g; p = add(p, t, long / n); { const d2 = add(p, C, -1), r2 = hypot(...d2), [a2, e2] = angles(d2), m = S(a2, e2) + lift + grow * k, h2 = 1 - smooth(1.35, 1.9, e2); if (r2 > m && h2 > 0) { p = add(C, d2, mix(1, m / r2, h2 * 0.85)); } } /* it lies on the head */ p = clear(p, lift + grow * k);
    } return road;
  }
  function clear(p, up) { // out of the head, the neck, the shoulders
    const d = add(p, C, -1), r = hypot(...d), [a, e] = angles(d); if (p[1] > 1.27) { const m = S(a, e) + up; if (r < m) p = add(C, d, m / r); }
    if (p[1] < 1.30) { const m = 0.060 + up, h = hypot(p[0], p[2] + 0.008); if (p[1] > 1.19 && h < m) p = [p[0] * m / h, p[1], (p[2] + 0.008) * m / h - 0.008]; }
    if (p[1] < 1.225) { const k = smooth(1.225, 1.17, p[1]), X = 0.165, Z = (p[2] < 0.01 ? 0.132 : 0.112) + up * 0.8, q = hypot(p[0] / X, p[2] / Z); if (q < 1 && q > 0.01) { const z = Z * Math.sqrt(max(0, 1 - (p[0] / X) ** 2)) * (p[2] < 0.01 ? -1 : 1); p = [p[0], p[1], mix(p[2], z, k)]; } } return p;
  }
  function ball(c, r, { rows = 7, cols = 12, squash = 1, bump = 0, u = 0 } = {}) { const first = P.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const a = i / cols * 2 * PI, e = j / rows * PI, d = dir(a, e), m = r * (1 + bump * sin(a * 5 + e * 4)); put([c[0] + d[0] * m, c[1] + d[1] * m * squash, c[2] + d[2] * m], u + i / cols * 2, 0.15 + j / rows * 0.7, clamp((1.235 - c[1]) / 0.13, 0, 0.85)); } for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = first + j * (cols + 1) + i, b = a + cols + 1; if (j) I.push(a, b, a + 1); if (j < rows - 1) I.push(a + 1, b, b + 1); } }
  function plait(road, r0, r1) { // a braid: thick and thin in turn, two strands across each other
    const m = []; let far = 0; const cum = road.map((p, i) => (far += i ? hypot(...add(p, road[i - 1], -1)) : 0)), at = s => { let i = 1; while (i < road.length - 1 && cum[i] < s) i++; const k = clamp((s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)); return road[i].map((x, j) => mix(road[i - 1][j], x, k)); };
    for (let s = 0, k = 0; s < far; k++) { const r = mix(r0, r1, s / far), l = r * 1.25; m.push([at(s), at(min(far, s + l * 1.55)), r, k]); s += l * 0.92; }
    for (const [a, b, r, k] of m) { const t = unit(add(b, a, -1)), o = unit(add(a, [C[0], a[1], C[2]], -1)), s = cross(t, o), q = k & 1 ? 1 : -1, x = add(add(a, s, q * r * 0.50), o, r * 0.12), y = add(add(b, s, -q * r * 0.12), o, -r * 0.05); band([x, add(add(x, y).map(v => v / 2), s, q * r * 0.24), y], j => r * [0.50, 0.90, 0.34][Math.round(j * 2)], j => r * [0.46, 0.78, 0.30][Math.round(j * 2)], { v0: 0.25, v1: 0.75, sides: 6 }); }
    const e = road[road.length - 1], f = road[road.length - 2], t = unit(add(e, f, -1)); ball(e, r1 * 0.75, { rows: 4, cols: 7 }); band([e, add(e, t, 0.02), add(e, t, 0.055)], r1 * 0.9, r1 * 0.8, { root: 0.6 });
  }
  return { cap, band, fall, ball, plait, on, rnd, clear, P, U, I, W };
}

const ruffle = (n, a) => (az, k) => a * (0.55 + 0.45 * abs(sin(az * n / 2 + k * 2.2)));
const LOCKS = {
  shaved(m) { m.cap(() => 0.0040, { rows: 11, cols: 44, tuck: 0.001 }); },
  buzz(m) { m.cap((az, k) => 0.0080 * (1 - k * 0.45), { rows: 11, cols: 44, tuck: 0.001 }); },
  crop(m) { m.cap((az, k) => 0.012 + 0.004 * sin(az * 9 + k * 5)); ring(m, 26, 0.30, 0.10, { lift: 0.020, w: 0.021 }); ring(m, 24, 0.62, 0.085, { lift: 0.016, w: 0.020, from: 0.9 }); fringe(m, 9, 0.62, 0.075, 0.018, 0.16); nape(m, 11, 0.07); },
  part(m) { m.cap(() => 0.013); for (let i = 0; i < 13; i++) { const k = i / 12, az = -0.75 + k * 1.95; m.band(sweep(m, 0.42, 0.20 + k * 0.28, az + 0.55 + k * 0.3, 0.86 + k * 0.42, 0.026 - k * 0.006), 0.026, 0.011, { root: 0.6 }); } for (let i = 0; i < 6; i++) m.band(m.fall(-0.62 - i * 0.2, 0.42, 0.105, { lift: 0.014, lean: -0.15 }), 0.020, 0.008); ring(m, 20, 0.55, 0.10, { lift: 0.016, w: 0.021, from: 1.25 }); nape(m, 11, 0.06); },
  back(m) { m.cap(() => 0.012); for (let r = 0; r < 3; r++) for (let i = 0; i < 13; i++) { const x = (i / 12 - 0.5) * (1.9 + r * 0.5), a0 = x * (r ? 1.25 : 0.62), e0 = r ? 0.55 - r * 0.02 : 0.76 + abs(x) * 0.12; m.band(over(m, a0, e0 + r * 0.28 * abs(x), x, 0.022 + 0.010 * cos(x * 1.4) - r * 0.004), 0.027, 0.010, { root: 0.45 }); } nape(m, 13, 0.095); },
  bob(m) { m.cap(() => 0.016); drape(m, 30, 0.35, 0.235, { lift: 0.026, w: 0.026, to: 1.262, tuck: 0.02, from: 0.72 }); drape(m, 26, 0.75, 0.185, { lift: 0.017, w: 0.026, to: 1.27, tuck: 0.05, from: 0.92 }); fringe(m, 11, 0.42, 0.105, 0.020, 0); },
  long(m) { m.cap(() => 0.014); drape(m, 21, 0.32, 0.50, { lift: 0.022, w: 0.033, to: 0.98, tuck: 0.10, from: 0.86 }); drape(m, 17, 0.80, 0.42, { lift: 0.014, w: 0.036, to: 1.0, tuck: 0.12, from: 1.18 }); parted(m, 0.022); },
  wave(m) { m.cap(() => 0.018); drape(m, 20, 0.32, 0.46, { lift: 0.030, w: 0.033, to: 1.04, tuck: 0.02, sway: 0.014, turns: 2.6, from: 0.86, flare: 0.10 }); drape(m, 16, 0.80, 0.38, { lift: 0.020, w: 0.034, to: 1.05, tuck: 0.05, sway: 0.012, turns: 2.4, from: 1.18, flare: 0.05 }); parted(m, 0.030, 0.010); },
  curl(m) { m.cap(ruffle(11, 0.024)); knobs(m, 74, 0.020, 0.021, 0.30); },
  coil(m) { m.cap((az, k) => 0.066 * (1 - 0.62 * k ** 3) * (1 - 0.35 * smooth(0.9, 0.2, abs(az > PI ? az - 2 * PI : az)) * smooth(0.5, 1, k)) + 0.004 * sin(az * 13) * sin(k * 17), { cols: 40, rows: 12, tuck: 0.002 }); knobs(m, 120, 0.054, 0.019, 0.18, 1); },
  locs(m) { m.cap(() => 0.010); for (const [n, el, long, from] of [[15, 0.22, 0.36, 0.80], [17, 0.62, 0.33, 1.05], [13, 1.15, 0.26, 1.50]]) for (let i = 0; i < n; i++) { const az = mix(from, 2 * PI - from, i / (n - 1)), l = long * (0.9 + 0.2 * m.rnd()); m.band(m.fall(az, el, l, { lift: 0.020, to: 1.03, tuck: 0.06, step: 0.036, sway: 0.004, turns: 2, phase: i }), k => 0.0145 * (k > 0.93 ? 0.7 : 1) * (0.94 + 0.12 * abs(sin(k * 30))), () => 0.0135, { sides: 5 }); } for (let i = 0; i < 5; i++) m.band(m.fall(-0.62 + i * 0.12, 0.25, 0.30, { lift: 0.024, lean: -0.75, to: 1.2, step: 0.034 }), () => 0.0135, () => 0.0120); },
  rows(m) { m.cap(() => 0.003); for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * 2, road = []; for (let k = 0; k <= 11; k++) { const s = k / 11, a = x * 0.62, z = mix(0.105, -0.098, s), X = x * 0.078 * (1 - 0.35 * s * s), d = [X, 0, z], az = atan2(X, z), e0 = 0.74 + abs(x) * 0.22, el = k < 6 ? mix(e0, 0.22 + abs(x) * 0.62, s * 11 / 5.5) : mix(0.22 + abs(x) * 0.62, 2.0, (s - 0.5) * 2); road.push(m.on(k < 6 ? mix(a * 1.15, abs(x) < 0.05 ? 0 : Math.sign(x) * PI / 2, s * 11 / 5.5 * 0.9) : mix(abs(x) < 0.05 ? PI : Math.sign(x) * PI / 2, x < 0 ? -PI + abs(x) * 0.75 : PI - x * 0.75, clamp((s - 0.45) * 2.6)), max(0.12, el), 0.007)); } m.plait(smoothRoad(road), 0.0135, 0.0125); const e = road[road.length - 1], long = []; for (let k = 0; k <= 6; k++) long.push(m.clear(add(e, [x * 0.005 * k, -0.024 * k, -0.004 * k]), 0.020)); m.plait(long, 0.0115, 0.0085); } },
  twin(m) { m.cap(() => 0.013); parted(m, 0.018, 0, 0.17); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const k = i / 8, a = s * mix(0.95, 2.95, k); m.band(to(m, a, 0.30 + 0.25 * k, s * 1.78, 1.88, 0.016), 0.025, 0.009, { tip: 0.5 }); } const b = m.on(s * 1.72, 1.95, 0.018), road = [b]; for (let k = 1; k <= 9; k++) road.push(m.clear([b[0] + s * 0.010 * sin(k / 9 * 3), b[1] - 0.030 * k, mix(b[2], 0.10, smooth(0, 0.75, k / 9))], 0.020)); m.ball(b, 0.021, { rows: 5, cols: 8 }); m.plait(road, 0.0235, 0.0165); } },
  braid(m) { m.cap(() => 0.013); for (let i = 0; i < 19; i++) { const a = mix(0.42, 2 * PI - 0.42, i / 18); m.band(to(m, a, 0.40 + 0.3 * abs(cos(a / 2)), PI, 1.92, 0.017), 0.027, 0.010, { tip: 0.5 }); } parted(m, 0.018, 0, 0.12); const b = m.on(PI, 1.95, 0.016), road = [b]; for (let k = 1; k <= 12; k++) road.push(m.clear([0.012 * sin(k / 3), b[1] - 0.031 * k, b[2] - 0.004], 0.024)); m.plait(road, 0.030, 0.018); },
  tail(m) { m.cap(() => 0.011); const top = [PI, 0.62]; for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; m.band(to(m, a, edge(a) - 0.05, ...top, 0.014).reverse(), 0.026, 0.008, { tip: 0.75, root: 0.6 }); } const b = m.on(...top, 0.014); m.ball(m.on(...top, 0.020), 0.025, { rows: 5, cols: 9 }); for (let i = 0; i < 15; i++) { const a = i / 15 * 2 * PI, r = i % 3 ? 1 : 0.35, road = []; for (let k = 0; k <= 11; k++) { const s = k / 11; road.push([b[0] + cos(a) * r * 0.034 * sin(min(1, s * 1.7) * PI * 0.62) * (1 - 0.35 * s), b[1] + 0.050 * sin(min(1, s * 3.2) * PI * 0.55) - 0.40 * s ** 1.5 + sin(a) * r * 0.016, b[2] - 0.075 * smooth(0, 0.35, s) + sin(a) * r * 0.020 * (1 - s) - 0.012 * sin(s * 5)]); } m.band(road, 0.021, 0.013, { root: 0.5 }); } for (const s of [-1, 1]) m.band(m.fall(s * 1.02, 0.92, 0.12, { lift: 0.007, to: 1.29 }), 0.010, 0.005); },
  bun(m) { m.cap(() => 0.011); const top = [PI, 0.30]; for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; m.band(to(m, a, edge(a) - 0.05, ...top, 0.014).reverse(), 0.026, 0.008, { tip: 0.75, root: 0.6 }); } const b = m.on(...top, 0.040); m.ball(b, 0.046, { rows: 8, cols: 14, squash: 0.80 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, road = []; for (let k = 0; k <= 6; k++) { const s = k / 6, e = mix(2.3, 0.5, s), d = dir(a + s * 1.5, e); road.push([b[0] + d[0] * 0.047, b[1] + d[1] * 0.040, b[2] + d[2] * 0.047]); } m.band(road, 0.017, 0.007, { root: 0.4 }); } for (const s of [-1, 1]) m.band(m.fall(s * 1.0, 0.92, 0.13, { lift: 0.007, to: 1.28, sway: 0.003 }), 0.010, 0.005); },
};
// ---- ways to set many locks at once
function ring(m, n, el, long, { lift, w, from = 0.5 }) { for (let i = 0; i < n; i++) { const az = mix(from, 2 * PI - from, i / (n - 1)); m.band(m.fall(az, el + 0.08 * (m.rnd() - 0.5), long * (0.85 + 0.3 * m.rnd()), { lift: lift * (0.85 + 0.3 * m.rnd()), lean: (m.rnd() - 0.5) * 0.5 }), w, w * 0.45); } }
function drape(m, n, el, long, { w, from, ...o }) { for (let i = 0; i < n; i++) { const az = mix(from, 2 * PI - from, i / (n - 1)); m.band(m.fall(az, el, long * (0.93 + 0.12 * m.rnd()), { step: 0.036, sides: 4, phase: i * 0.9, ...o, lift: o.lift * (0.85 + 0.25 * m.rnd()) }), w * (0.9 + 0.25 * m.rnd()), w * 0.36, { tip: 0.12 }); } }
function fringe(m, n, half, long, lift, lean) { for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; m.band(m.fall(x * half * 1.15, 0.38, long * (0.92 + 0.16 * m.rnd()) - abs(x) * 0.006, { lift: lift * (0.9 + 0.2 * m.rnd()), lean: lean + x * 0.12, step: 0.013 }), 0.0185, 0.0065, { root: 0.5 }); } }
function nape(m, n, long) { for (let i = 0; i < n; i++) m.band(m.fall(mix(1.75, 2 * PI - 1.75, i / (n - 1)), 1.35, long * (0.85 + 0.3 * m.rnd()), { lift: 0.010, lean: (m.rnd() - 0.5) * 0.4 }), 0.019, 0.008); }
function parted(m, lift, sway = 0, short = 0) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const k = i / 4; m.band(short ? to(m, s * 0.10, 0.22 + k * 0.42, s * (1.15 + k * 0.2), 1.30, lift) : m.fall(s * (0.16 + k * 0.42), 0.22 + 0.13 * k, 0.40 - 0.03 * k, { lift: lift * (1.05 - k * 0.15), lean: s * (0.95 - k * 0.35), to: 1.02, sway, turns: 2.4, phase: i, step: 0.024, tuck: 0.02 }), 0.023, 0.009, { tip: 0.1 }); } }
function to(m, a0, e0, a1, e1, up) { const p = dir(a0, e0), q = dir(a1, e1), road = []; for (let k = 0; k <= 8; k++) { const s = k / 8, [a, e] = angles(add(p.map(x => x * (1 - s)), q, s)); road.push(m.on(a, e, up * (0.75 + 0.5 * sin(s * PI)))); } return road; }
function sweep(m, a0, e0, a1, e1, up) { return to(m, a0, e0, a1, e1, up); }
function over(m, a0, e0, x, up) { const road = []; for (let k = 0; k <= 8; k++) { const s = k / 8, z = cos(s * 2.55), p = [sin(a0) * sin(e0) * (1 - 0.25 * s), 0, 0], h = mix(cos(e0), -0.25, smooth(0.45, 1, s)) + 0.42 * sin(min(1, s * 1.55) * PI), d = [p[0] + x * 0.12 * s, h, sin(e0) * cos(a0) * (1 - s) - 1.0 * smooth(0.2, 1, s)], [a, e] = angles(d); road.push(m.on(a, e, up * (0.45 + 0.6 * sin(min(1, 0.25 + s) * PI)))); } return road; }
function smoothRoad(r) { for (let n = 0; n < 2; n++) r = r.map((p, i) => (i && i < r.length - 1 ? p.map((x, j) => (r[i - 1][j] + 2 * x + r[i + 1][j]) / 4) : p)); return r; }
function knobs(m, n, up, r, line, soft = 0) { const g = PI * (3 - Math.sqrt(5)); for (let i = 0; i < n * 1.9; i++) { const y = 1 - i / (n * 1.9 - 1) * 1.72, a = i * g, az = ((a + PI) % (2 * PI)) - PI, el = acos(clamp(y, -1, 1)); if (el > edge(az) - line * (soft ? 0.7 : 0.25)) continue; const k = el / edge(az); m.ball(m.on(az, el, up * (soft ? 1 - 0.5 * k ** 5 : 0.9 + 0.3 * m.rnd()) - r * 0.35), r * (0.85 + 0.35 * m.rnd()), { rows: 4, cols: 6, bump: 0.12, u: m.rnd() }); } }

export function growHair(S, name) {
  const m = maker(S); (LOCKS[name] || LOCKS.crop)(m); const n = m.P.length / 3, N = new Float32Array(n * 3), P = m.P, I = m.I;
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], q = cross(u, v); for (const j of [a, b, c]) { N[j] += q[0]; N[j + 1] += q[1]; N[j + 2] += q[2]; } }
  const J = new Uint8Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const l = hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let j = 0; j < 3; j++) N[i * 3 + j] /= l; J[i * 4] = 4; J[i * 4 + 1] = 2; W[i * 4] = 1 - m.W[i]; W[i * 4 + 1] = m.W[i]; }
  return { position: new Float32Array(P), normal: N, uv: new Float32Array(m.U), skinIndex: J, skinWeight: W, index: n > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}
export const NAMES = HAIR.map(h => h[0]);
