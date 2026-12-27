// WORN: the armour you see on somebody. Plain numbers, no graphics card: every helmet, harness, pair of gloves and pair of boots is
// built here round the body that wears it, so it fits everybody (also your own hero) without a table of sizes. One shape a person.
//   const B = bodyOf({ bones, body, head, eye })     how thick somebody is, at every side; arrays in plain metres, bones as in people.js
//   build(B, { helmet, chest, gloves, boots, cloak })  ->   { position, normal, color, skinIndex, skinWeight, tris, rig }  rig: worn_cloak.js
//     { far: true }: the same with light gloves, boots and trims, for who is far away and for the shadow
//   flat(B, hair)                               ->   { position, skinIndex, skinWeight }: the hair pressed flat under a helmet
// Every set has a thing of its own: bamboo a wide pointed hat, coral antlers, jade a standing ring, crystal a crown of ice,
// stardust a spire with a star, dawn a half sun, moonlight a lying moon; the sovereign's harness has horned shoulders.
import { styleOf } from '../echo/helm.js';
import { cloak } from './worn_cloak.js';
import { cut, shell } from './worn_skin.js';

const { sin, cos, PI, min, max, abs, hypot, atan2, acos, exp, round } = Math, TAU = 2 * PI;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const turn = a => abs(((a + PI) % TAU + TAU) % TAU - PI), table = (L, x) => { let i = 1; while (i < L.length - 1 && L[i][0] < x) i++; const [a, p] = L[i - 1], [b, q] = L[i]; return mix(p, q, smooth(a, b, x)); };
const rgb = n => [n >> 16, n >> 8 & 255, n & 255].map(v => ((v / 255 + 0.055) / 1.055) ** 2.4), tone = (c, m, w = 0) => c.map(v => v * m + w);

// what a set is made of: the plate, its dark side, the edge (richer for what is rarer), the stone
const C = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rgb(v)]));
export const LOOKS = {
  0: C({ main: 0x9fca72, dark: 0x5f8f4b, edge: 0x8a5a34, gem: 0xe6f3b4 }), 1: C({ main: 0xff8468, dark: 0xb84a4c, edge: 0xfff0dc, gem: 0xffd9c4 }),
  2: C({ main: 0x35bfa2, dark: 0x137565, edge: 0xe2b25a, gem: 0xb8fff0 }), 3: C({ main: 0x8cc2f4, dark: 0x4470b8, edge: 0xeaf7ff, gem: 0xd4f0ff }),
  4: C({ main: 0x3c4a8e, dark: 0x232c5e, edge: 0xf5cb62, gem: 0xfff2b0 }), 5: C({ main: 0xd42f48, dark: 0x861a35, edge: 0xffb545, gem: 0xffe08a }),
  6: C({ main: 0xa9bbdd, dark: 0x4b5f9e, edge: 0x8bdeff, gem: 0xe8fbff }), titan: C({ main: 0x453a72, dark: 0x211c40, edge: 0xf8ce70, gem: 0xb276ff }),
};

// ------------------------------------------------------------------ the body
export function bodyOf({ bones, body, head, eye }) {
  const no = Object.fromEntries(bones.map((b, i) => [b[0], i])), at = k => bones[no[k]].slice(2, 5), under = root => new Set(bones.map((b, i) => { let k = i; while (k >= 0 && k !== no[root]) k = bones[k][1]; return k === no[root] ? i : -1; })), share = (g, i, S) => { let s = 0; for (let j = 0; j < 4; j++) if (S.has(g.skinIndex[i * 4 + j])) s += g.skinWeight[i * 4 + j]; return s; };
  const pts = (g, S, least) => { const L = []; for (let i = 0; i < g.position.length / 3; i++) if (share(g, i, S) > least) L.push([g.position[i * 3], g.position[i * 3 + 1], g.position[i * 3 + 2], i]); return L; };
  // the head, seen from its middle behind the brow
  const H = [0, eye + 0.045, 0], ears = [], skull = []; for (let i = 0; i < head.length; i += 3) { const p = [head[i], head[i + 1] - H[1], head[i + 2]]; if (p[1] < -0.1) continue; if (abs(p[0]) > 0.075 && p[2] < 0.05) ears.push(abs(p[0])); const r = hypot(...p); if (p[1] > -0.03 || (abs(p[0]) > 0.085 && p[2] < 0.05)) skull.push([p[0] / r, p[1] / r, p[2] / r, r]); }
  const wide = clamp(max(0.118, ...ears) + 0.007, 0.124, 0.144), bone = (az, el) => { const x = sin(az) * sin(el), y = cos(el), z = cos(az) * sin(el); let r = 0; for (const q of skull) { const c = q[0] * x + q[1] * y + q[2] * z; if (c > 0.955) r = max(r, q[3] * smooth(0.955, 0.978, c)); } return r; };
  // the trunk: from its axis outward, at every height
  const T0 = 0.86, DY = 0.015, NY = 26, NA = 28, trunk = pts(body, new Set(['hips', 'spine', 'chest', 'neck'].map(k => no[k])), 0.72), R = new Float32Array(NY * NA), axis = -0.012;
  for (const [x, y, z] of trunk) { const j = round((y - T0) / DY), a = atan2(x, z - axis) / TAU * NA, r = hypot(x, z - axis); if (r > 0.2) continue; for (let q = j - 1; q <= j + 1; q++) if (q >= 0 && q < NY) for (let i = Math.floor(a) - 0; i <= Math.floor(a) + 1; i++) { const k = q * NA + (i + NA) % NA; R[k] = max(R[k], r); } }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) if (!R[j * NA + i]) { let b = 0; for (let q = 1; q < 6 && !b; q++) b = max(R[j * NA + (i + q) % NA], R[j * NA + (i - q + NA) % NA]); R[j * NA + i] = b || 0.1; }
  for (let pass = 0; pass < 3; pass++) { const S = R.slice(); for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { let s = 0, w = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const y = clamp(j + q, 0, NY - 1), k = (q ? 1 : 2) * (p ? 1 : 2); s += S[y * NA + (i + p + NA) % NA] * k; w += k; } R[j * NA + i] = max(S[j * NA + i] * 0.985, s / w); } }
  const trunkAt = (az, y) => { const u = ((az / TAU) % 1 + 1) % 1 * NA, v = clamp((y - T0) / DY, 0, NY - 1.001), i = u | 0, j = v | 0, f = (a, b) => R[b * NA + a % NA]; return mix(mix(f(i, j), f(i + 1, j), u - i), mix(f(i, j + 1), f(i + 1, j + 1), u - i), v - j); };
  // an arm or a leg: thick at every part of its length and side. from, to: its two ends; f: the side that is its front
  function limb(names, a, b, front, wide_ = 0.2) {
    const d = unit(sub(b, a)), len = hypot(...sub(b, a)), f = unit(add(front, d, -dot(front, d))), s = cross(d, f), L = pts(body, new Set(names.map(k => no[k])), 0.6).map(p => { const q = sub(p, a), t = dot(q, d); return [t / len, atan2(dot(q, s), dot(q, f)), hypot(dot(q, s), dot(q, f))]; }).filter(q => q[2] < wide_);
    const thick = (t, an, soft = 0.09) => { let r = 0; for (const q of L) if (abs(q[0] - t) < soft && turn(q[1] - an) < 0.42) r = max(r, q[2]); return r || 0.04; };
    return { a, d, f, s, len, thick, on: (t, an, r) => add(add(add(a, d, t * len), f, cos(an) * r), s, sin(an) * r) };
  }
  // how the trunk bends: a plate follows the cloth right under it
  const only = ['hips', 'spine', 'chest'].map(k => no[k]), bend = p => { const w = [0, 0, 0]; for (const q of trunk) { const l = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (l > 0.006) continue; const k = exp(-l * 900); for (let j = 0; j < 4; j++) { const o = only.indexOf(body.skinIndex[q[3] * 4 + j]); if (o >= 0) w[o] += k * body.skinWeight[q[3] * 4 + j]; } } const s = w[0] + w[1] + w[2]; return s > 1e-6 ? only.map((b, i) => [b, w[i] / s]) : [[no[p[1] < 0.955 ? 'hips' : p[1] < 1.06 ? 'spine' : 'chest'], 1]]; };
  // how far a shoulder stands out, with whatever he wears there himself
  const out = Object.fromEntries(['l', 'r'].map((q, i) => { const S = at('upperarm_' + q), o = unit([i ? -0.86 : 0.86, 0.52, 0]); let e = 0; for (const p of pts(body, new Set([no['upperarm_' + q], no['shoulder_' + q]]), 0.4)) { const d = sub(p, S), l = dot(d, o); if (hypot(...add(d, o, -l)) < 0.06) e = max(e, l); } return [q, clamp((e + 0.02) / 0.062, 0.78, 1.6)]; }));
  // how far the back and the breast stand out at x, y (the cloak lies on them)
  const lie = (x, y) => { const i = clamp((y - 0.30) / 0.02, 0, 46.999), j = i | 0, q = L => mix(L[j], L[j + 1], i - j); return mix(q(lies[0]), q(lies[1]), clamp((abs(x) - 0.045) / 0.085)); }, deep = d => (x, y) => { let r = 0; for (const p of shoulders) if (abs(abs(p[0]) - abs(x)) < 0.03 && abs(p[1] - y) < 0.045) r = max(r, p[2] * d); return min(r, 0.15); }, shoulders = pts(body, new Set(['chest', 'spine', 'shoulder_l', 'shoulder_r', 'neck'].map(k => no[k])), 0.6);
  // and all he has there, a bow and a bag too, by its height: from 0.30 up in steps of 2 cm; in the middle and beside it
  const loose = pts(body, new Set([...no_limbs(bones)]), 0.5), arm = pts(body, new Set([no.upperarm_l, no.upperarm_r]), 0.5).filter(p => p[1] > 1.04 && abs(p[0]) < 0.18), lies = [0.045, 0.13].map(x => Array.from({ length: 48 }, (_, i) => { const y = 0.30 + i * 0.02; let r = 0.03; for (const L of x > 0.1 ? [loose, arm] : [loose]) for (const p of L) if (abs(abs(p[0]) - x) < 0.05 && abs(p[1] - y) < 0.025) r = max(r, -p[2]); return min(r, 0.2); }));
  // a glove or a boot of somebody's own hand or foot (worn_skin.js), made once: whole: the joint it begins at, with all that hangs on it (somebody has two fingers on a joint of their own); from: the limb above it, and from where on that belongs to it
  const skins = {}, skin = (whole, from, t0, o) => skins[whole + (o.far ? '_far' : '')] ||= (() => { const a = at(from), d = sub(at(whole), a), l = dot(d, d), S = under(whole), A = new Set([...S, no[from]]); return o.cuts(shell(body, (i, x, y, z) => share(body, i, S) > 0.5 || (share(body, i, A) > 0.9 && dot(sub([x, y, z], a), d) / l > t0), o)); })();
  return { no, at, out, skin, made: k => !!skins[k], lie, behind: lie, before: deep(1), cloak: 'x_cm1' in no, H, wide, bone, trunkAt, axis, limb, bend, headSet: under('head') };
}

// all but arms, legs, hair, and what the cloak hides or pushes aside by itself (sashes, a hat on the back, a cape)
const no_limbs = bones => bones.map((b, i) => (/^(hips|spine|chest|neck|x_(?![csbhlat]).*)$/.test(b[0]) ? i : -1)).filter(i => i >= 0);

// ------------------------------------------------------------------ a small forge
function forge(far = false) { // far: a long round bar has half as many bends
  const P = [], K = [], W = [], N = []; // N: the light on a corner, for what brings its own
  const tri = (a, b, c, col, w) => { const l = hypot(...cross(sub(b, a), sub(c, a))); if (l < 1e-8) return; P.push(a, b, c); K.push(col, col, col); for (const p of [a, b, c]) W.push(typeof w === 'function' ? w(p) : w); };
  const quad = (a, b, c, d, col, w) => { tri(a, b, c, col, w); tri(a, c, d, col, w); };
  const grid = (rows, col, w, close = false) => { for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[j].length - (close ? 0 : 1); i++) { const n = rows[j].length, k = (i + 1) % n; if (rows[j][i] && rows[j][k] && rows[j + 1][i] && rows[j + 1][k]) quad(rows[j][i], rows[j + 1][i], rows[j + 1][k], rows[j][k], typeof col === 'function' ? col(i, j) : col, w); } };
  // a round bar along points; r: thick, one number or one for every point
  const bar = (L, r, col, w, { n = 5, close = false } = {}) => { if (far && L.length > 9 && typeof r === 'number') L = L.filter((_, i) => i % 2 === 0 || (!close && i === L.length - 1)); const m = L.length; let u = null; const rows = L.map((p, i) => { const t = unit(sub(L[close ? (i + 1) % m : min(m - 1, i + 1)], L[close ? (i - 1 + m) % m : max(0, i - 1)])); u = u ? unit(add(u, t, -dot(u, t))) : unit(cross(t, abs(t[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0])); const v = cross(t, u), k = typeof r === 'number' ? r : r[i]; return Array.from({ length: n }, (_, j) => add(add(p, u, cos(j / n * TAU) * k), v, sin(j / n * TAU) * k)); }); if (close) rows.push(rows[0].map((_, j) => rows[0].reduce((b, q) => hypot(...sub(q, rows[m - 1][j])) < hypot(...sub(b, rows[m - 1][j])) ? q : b))); grid(rows, col, w, true); };
  const gem = (p, r, h, col, w, up = [0, 1, 0]) => { const u = unit(up), a = unit(cross(u, abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), b = cross(u, a), R = Array.from({ length: 6 }, (_, i) => add(add(p, a, cos(i / 6 * TAU) * r), b, sin(i / 6 * TAU) * r)); for (let i = 0; i < 6; i++) { const c = tone(col, i % 2 ? 1.12 : 0.86); tri(add(p, u, h), R[i], R[(i + 1) % 6], c, w); tri(add(p, u, -h), R[(i + 1) % 6], R[i], c, w); } };
  // a crystal: a six sided needle from p along d
  const spike = (p, d, r, l, col, w, n = 5) => { const u = unit(d), a = unit(cross(u, abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), b = cross(u, a), R = q => Array.from({ length: n }, (_, i) => add(add(add(p, u, q * l), a, cos(i / n * TAU) * r * (q ? 1 : 0.8)), b, sin(i / n * TAU) * r * (q ? 1 : 0.8))), A = R(0), B = R(0.6), top = add(p, u, l); for (let i = 0; i < n; i++) { const c = tone(col, i % 2 ? 1.1 : 0.82), k = (i + 1) % n; quad(A[i], A[k], B[k], B[i], c, w); tri(B[i], B[k], top, tone(c, 1.15), w); } };
  // a flat thing cut out of plate: L points round its middle m, in the plane of x and y (unit vectors), t: thick
  const plate = (m, x, y, L, t, col, w, side = col) => { const z = unit(cross(x, y)), at = (q, s) => add(add(add(m, x, q[0]), y, q[1]), z, s * t), n = L.length; for (let i = 0; i < n; i++) { const a = L[i], b = L[(i + 1) % n]; tri(add(m, z, t * 1.8), at(a, 0.6), at(b, 0.6), tone(col, i % 2 ? 1.08 : 0.9), w); tri(add(m, z, -t * 1.8), at(b, -0.6), at(a, -0.6), tone(col, i % 2 ? 1.08 : 0.9), w); quad(at(a, 0.6), at(a, -0.6), at(b, -0.6), at(b, 0.6), side, w); } };
  // a band standing on its edge along two rows of points (a crescent, a half ring): both faces and the rims
  const band = (A, B, t, z, col, w, side = col) => { const f = s => [A.map(p => add(p, z, s * t)), B.map(p => add(p, z, s * t))], [a, b] = f(1), [c, d] = f(-1); grid([a, b], col, w); grid([d, c], col, w); grid([c, a], side, w); grid([b, d], side, w); };
  return { P, K, W, N, tri, quad, grid, bar, gem, spike, plate, band };
}
const star = (n, r, q) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * PI + PI / 2, l = i % 2 ? q : r; return [cos(a) * l, sin(a) * l]; });

// ------------------------------------------------------------------ helmets. az: round the head, 0 the face; el: down from the crown
const AY = 0.142, FRONT = 0.132, BACK = 0.136;
const RIM = { // how far down it reaches: the brow, the temple, the cheek, the ear, the neck
  open: [[0, 1.42], [0.55, 1.46], [0.95, 1.62], [1.3, 1.98], [1.7, 2.06], [2.3, 1.98], [PI, 2.02]], cheek: [[0, 1.42], [0.52, 1.46], [0.8, 1.72], [1.0, 2.28], [1.45, 2.24], [1.9, 2.1], [PI, 2.1]], peak: [[0, 1.52], [0.3, 1.4], [0.6, 1.5], [0.86, 1.86], [1.08, 2.32], [1.5, 2.2], [2.1, 2.14], [PI, 2.2]],
  low: [[0, 1.44], [0.6, 1.47], [1.0, 1.6], [1.5, 1.76], [PI, 1.8]],
}, OPENING = ['low', 'open', 'cheek', 'open', 'peak', 'cheek', 'peak'];
const rimOf = (k, az) => table(RIM[OPENING[k]], turn(az));
function shellAt(B, az, el, up = 0) { const x = sin(az) * sin(el), y = cos(el), z = cos(az) * sin(el), r = 1 / hypot(x / B.wide, y / AY, z / (z > 0 ? FRONT : BACK)); return add(B.H, [x, y, z], max(r, el < 1.62 || abs(turn(az) - 1.65) < 0.5 ? B.bone(az, el) + 0.01 : 0) + up); }
function helmet(F, B, k) {
  const L = LOOKS[k], w = [[B.no.head, 1]], at = (az, el, up) => shellAt(B, az, el, up), n = 24, rim = az => rimOf(k, az), top = add(B.H, [0, AY, 0]);
  const cap = (col, rows = 6) => F.grid(Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: n }, (_, i) => { const az = i / n * TAU; return at(az, max(1e-3, j / rows) * rim(az)); })), col, w, true);
  const edge = (r = 0.0075, col = L.edge) => F.bar(Array.from({ length: n }, (_, i) => at(i / n * TAU, rim(i / n * TAU), 0.002)), r, col, w, { n: 3, close: true });
  const crest = (az, a, b, m = 7) => Array.from({ length: m }, (_, i) => at(az, mix(a, b, i / (m - 1)), 0.004));
  if (k === 0) { // a wide pointed hat of slats, two hoops, a sprig of leaves
    const cone = (u, az) => { const r = 0.012 + 0.205 * u ** 1.12, y = 0.205 - 0.215 * u ** 0.86; return add(B.H, [sin(az) * r, y, cos(az) * r * 1.02]); }, rows = [0, 0.3, 0.62, 0.86, 1];
    cap(L.dark, 4); F.grid(rows.map(u => Array.from({ length: 24 }, (_, i) => cone(u, i / 24 * TAU))), (i, j) => tone(i % 2 ? L.main : L.dark, i % 2 ? 1 : 1.35), w, true);
    for (const [u, r] of [[1, 0.009], [0.56, 0.005]]) F.bar(Array.from({ length: 24 }, (_, i) => add(cone(u, i / 24 * TAU), [0, 0.003, 0])), r, L.edge, w, { n: 3, close: true }); F.gem(add(B.H, [0, 0.212, 0]), 0.018, 0.028, L.edge, w);
    for (const [s, l] of [[-1, 0.12], [0.25, 0.15], [1.2, 0.11]]) { const m = add(B.H, [0.075, 0.125, 0.075]), d = unit([0.55 + s * 0.45, 0.8, -s * 0.5]), o = unit(cross(d, [0.6, 0, 0.8])), tip = add(m, d, l), mid = add(m, d, l * 0.45); F.quad(m, add(mid, o, 0.024), tip, add(mid, o, -0.024), tone(L.main, 1.25), w); }
  } else if (k === 1) { // a round cap with a shell on the brow and two branches of coral
    cap((i, j) => tone(L.main, (i >> 1) % 2 ? 1 : 0.86)); edge(0.009);
    for (const s of [1, -1]) { const a = at(s * 1.25, 0.85), q = (x, y, z) => add(a, [x * s, y, z]), M = [a, q(0.045, 0.045, -0.005), q(0.06, 0.105, -0.015), q(0.1, 0.165, -0.03)]; F.bar(M, [0.021, 0.018, 0.014, 0.005], L.main, w); F.bar([M[1], q(0.1, 0.06, 0.012), q(0.125, 0.1, 0.02)], [0.014, 0.012, 0.004], L.main, w); F.bar([M[2], q(0.035, 0.155, 0.01), q(0.04, 0.2, 0.012)], [0.012, 0.01, 0.004], L.main, w); F.gem(q(0.1, 0.165, -0.03), 0.01, 0.012, L.edge, w); F.gem(q(0.125, 0.1, 0.02), 0.01, 0.012, L.edge, w); F.gem(q(0.04, 0.2, 0.012), 0.01, 0.012, L.edge, w); }
    const m = at(0, 1.36, 0.012); for (let i = 0; i < 7; i++) { const a = -1.15 + i * 2.3 / 7, b = a + 2.3 / 7, p = t => add(m, [sin(t) * 0.062, cos(t) * 0.066, -0.012 - 0.02 * abs(sin(t))]); F.tri(m, p(b), p(a), tone(L.edge, i % 2 ? 1 : 0.84), w); }
  } else if (k === 2) { // smooth jade with a ring standing on it, gold over the crown
    cap(L.main, 6); edge(); const ring = (r, o = 0.142) => Array.from({ length: 15 }, (_, i) => { const a = -0.42 + i / 14 * (PI + 0.84); return add(B.H, [cos(a) * r, AY + 0.052 + sin(a) * r, -0.012]); }); F.band(ring(0.082), ring(0.047), 0.011, [0, 0, 1], tone(L.main, 1.15), w, L.edge);
    F.bar(crest(0, 0.25, 1.4), 0.0085, L.edge, w, { n: 3 }); F.gem(add(B.H, [0, AY + 0.052, -0.012]), 0.02, 0.028, L.gem, w); F.gem(at(0, 1.3, 0.01), 0.015, 0.022, L.gem, w);
    for (const s of [1, -1]) F.plate(at(s * PI / 2, 1.62, 0.006), [0, 0, -s], [0, 1, 0], star(8, 0.034, 0.031), 0.006, L.edge, w);
  } else if (k === 3) { // cut like a stone, with a crown of ice
    const m = 10; F.grid([0.001, 0.75, 1.2, 1].map((e, j) => Array.from({ length: m }, (_, i) => { const az = (i + (j % 2) / 2) / m * TAU; return at(az, j === 3 ? rim(az) : e, 0.016); })), (i, j) => tone((i + j) % 2 ? L.main : L.dark, (i + j) % 2 ? 1.05 : 1.5), w, true); edge(0.008);
    for (const [az, h, r] of [[0, 0.15, 0.021], [0.55, 0.115, 0.017], [-0.55, 0.115, 0.017], [1.1, 0.14, 0.02], [-1.1, 0.14, 0.02], [1.75, 0.105, 0.016], [-1.75, 0.105, 0.016], [2.5, 0.12, 0.018], [-2.5, 0.12, 0.018]]) { const p = at(az, 0.98, -0.012); F.spike(p, [sin(az) * 0.42, 1, cos(az) * 0.42], r, h, tone(L.main, 1.2), w); } F.gem(at(0, 1.3, 0.012), 0.018, 0.03, L.gem, w);
  } else if (k === 4) { // a tall night blue spire with a star on its point
    cap(L.main, 7); edge(0.0085); const o = [[0.088, 0.105], [0.064, 0.15], [0.036, 0.2], [0.016, 0.255], [0.005, 0.3]]; F.grid(o.map(([r, y]) => Array.from({ length: 12 }, (_, i) => add(B.H, [sin(i / 12 * TAU) * r, y, cos(i / 12 * TAU) * r - (y - 0.1) * 0.12]))), (i, j) => tone(L.main, i % 2 ? 1.25 : 0.95), w, true); F.bar(Array.from({ length: 14 }, (_, i) => add(B.H, [sin(i / 14 * TAU) * 0.092, 0.107, cos(i / 14 * TAU) * 0.092])), 0.0085, L.edge, w, { n: 3, close: true });
    F.plate(add(B.H, [0, 0.328, -0.028]), [1, 0, 0], [0, 1, 0], star(5, 0.05, 0.021), 0.009, L.edge, w); F.plate(at(0, 1.22, 0.01), [1, 0, 0], unit([0, 1, -0.25]), star(4, 0.036, 0.012), 0.006, L.edge, w);
    for (const [az, el] of [[0.75, 0.95], [-0.62, 1.12], [1.7, 1.25], [-1.6, 1.0], [2.5, 1.2], [-2.6, 1.4], [3.1, 0.95], [-2.2, 0.8], [2.1, 1.7]]) F.gem(at(az, el, 0.001), 0.007, 0.007, L.gem, w);
  } else if (k === 5) { // half a sun behind the crown
    cap((i, j) => tone(j % 2 ? L.main : L.dark, j % 2 ? 1 : 1.25), 6); edge(0.009); const c = add(B.H, [0, 0.052, -0.035]), ray = 11; for (let i = 0; i < ray; i++) { const a = PI * (0.02 + 0.96 * i / (ray - 1)), l = i % 2 ? 0.205 : 0.262, p = (t, r) => add(c, [cos(t) * r, sin(t) * r, 0]), z = [0, 0, 0.008]; const A = p(a - 0.105, 0.12), D = p(a + 0.105, 0.12), T = p(a, l), M = p(a, 0.15); F.tri(add(M, z), add(A, z, 0.2), T, L.edge, w); F.tri(add(M, z), T, add(D, z, 0.2), tone(L.edge, 0.8), w); F.tri(add(M, z, -1), T, add(A, z, -0.2), tone(L.edge, 0.86), w); F.tri(add(M, z, -1), add(D, z, -0.2), T, tone(L.edge, 0.7), w); }
    const arc = r => Array.from({ length: 15 }, (_, i) => add(c, [cos(i / 14 * PI) * r, sin(i / 14 * PI) * r, 0])); F.band(arc(0.158), arc(0.118), 0.011, [0, 0, 1], L.main, w, L.edge); F.gem(at(0, 1.22, 0.012), 0.026, 0.026, L.gem, w); F.bar(crest(0, 0.3, 1.1, 5), 0.008, L.edge, w, { n: 3 });
  } else { // silver plates, a moon lying on the brow
    cap((i, j) => tone(j > 3 ? L.dark : L.main, j > 3 ? 1.2 : 1), 6); edge(0.0075); const m = add(at(0, 1.02, 0.02), [0, 0.092, 0]), o = [], q = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1, a = -PI / 2 + u * 2.05; o.push(add(m, [cos(a) * 0.128, sin(a) * 0.115, -abs(u) * 0.03])); q.push(add(m, [cos(-PI / 2 + u * 1.98) * 0.112 * 0.93, sin(-PI / 2 + u * 1.98) * 0.098 + 0.026 * (1 - u * u), -abs(u) * 0.03])); } F.band(o, q, 0.008, [0, 0, 1], tone(L.gem, 1.1), w, L.edge);
    F.gem(at(0, 1.3, 0.012), 0.016, 0.026, L.edge, w); for (const az of [0.5, -0.5, 0]) F.bar(crest(az, 0.35, az ? 1.32 : 0.8, 6), 0.006, L.edge, w, { n: 3 });
    for (const s of [1, -1]) F.gem(at(s * PI / 2, 1.6, 0.004), 0.021, 0.012, L.edge, w, [s, 0, 0]);
  }
}

// ------------------------------------------------------------------ harness: plates round the trunk, a collar, a belt, two shoulders
const CUT = { 0: [0.875, 1.135], 1: [0.93, 1.15], 2: [0.9, 1.15], 3: [0.9, 1.145], 4: [0.9, 1.155], 5: [0.875, 1.155], 6: [0.885, 1.155], titan: [0.865, 1.165] };
function chest(F, B, k) {
  const L = LOOKS[k], [low, high] = CUT[k], n = 24, w = B.bend, gap = k === 'titan' ? 0.016 : 0.011, on = (az, y, up = 0) => { const r = B.trunkAt(az, y) + gap + up - (B.cloak ? 0.045 * smooth(1.8, 2.2, turn(az)) : 0); return [sin(az) * r, y, cos(az) * r + B.axis]; };
  const topAt = az => mix(high, 1.055, smooth(0.62, 1.12, turn(az)) * (1 - smooth(2.02, 2.5, turn(az)))) - 0.028 * (1 - smooth(0, 0.42, turn(az))), foot = az => low - 0.03 * (1 - smooth(0, 0.7, turn(az))) * (k === 3 || k === 'titan' || k === 4 ? 1 : 0.35), rows = k === 5 ? 7 : 5;
  const col = { 0: (i, j) => tone(i % 2 ? L.main : L.dark, i % 2 ? (j % 3 === 2 ? 0.82 : 1) : 1.3), 1: (i, j) => tone(L.main, i % 2 ? 1 : 0.8), 3: (i, j) => tone((i + j) % 2 ? L.main : L.dark, (i + j) % 2 ? 1 : 1.55), 4: (i, j) => tone(L.main, j < 2 ? 1.2 : 1), 5: (i, j) => tone(j % 2 ? L.main : L.dark, j % 2 ? 1 : 1.25), 6: (i, j) => tone(j > 3 ? L.dark : L.main, j > 3 ? 1.25 : 1), titan: (i, j) => tone(j % 3 === 2 ? L.dark : L.main, 1.1) }[k] || L.main;
  F.grid(Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: n }, (_, i) => { const az = i / n * TAU, u = j / rows; return on(az, mix(topAt(az), foot(az), u), k === 5 ? (j % 2 ? 0.006 : 0) : k === 1 ? (i % 2 ? 0.006 : 0) : 0); })), col, w, true);
  const loop = (f, r, c, up = 0.003) => F.bar(Array.from({ length: n }, (_, i) => on(i / n * TAU, f(i / n * TAU), up)), r, c, w, { n: 3, close: true });
  loop(topAt, 0.0075, L.edge); loop(foot, 0.008, L.edge); if (k !== 1) loop(() => max(low + 0.045, 0.935), k === 0 ? 0.0095 : 0.007, k === 0 ? L.edge : tone(L.edge, 0.85), 0.004);
  const mid = on(0, 1.075, 0.008), X = [1, 0, 0], Y = [0, 1, 0], cw = [[B.no.chest, 1]];
  if (k === 0) { for (const s of [1, -1]) F.bar([0, 1, 2, 3, 4].map(i => on(s * mix(0.5, -0.5, i / 4), mix(1.11, 0.96, i / 4), 0.006)), 0.0065, L.edge, w, { n: 3 }); }
  if (k === 1) for (let i = 0; i < 9; i++) { const a = -1.25 + i * 2.5 / 9, b = a + 2.5 / 9, m = on(0, 0.985, 0.014), p = t => on(sin(t) * 0.66, 0.985 + cos(t) * 0.125, 0.01); F.tri(m, p(b), p(a), tone(L.edge, i % 2 ? 1 : 0.8), cw); }
  if (k === 2) { F.plate(mid, X, Y, star(10, 0.046, 0.045), 0.007, L.edge, cw); F.gem(add(mid, [0, 0, 0.01]), 0.03, 0.03, L.gem, cw); for (const s of [1, -1]) F.bar([0, 1, 2, 3].map(i => on(s * (0.25 + i * 0.22), 1.075 + 0.016 * i, 0.006)), 0.006, L.edge, w, { n: 3 }); }
  if (k === 3) { F.gem(mid, 0.03, 0.05, L.gem, cw); for (const s of [1, -1]) F.gem(on(s * 0.42, 1.09, 0.006), 0.018, 0.032, tone(L.gem, 0.9), cw, [s * 0.4, 1, 0]); }
  if (k === 4) { F.plate(mid, X, Y, star(5, 0.058, 0.024), 0.008, L.edge, cw); for (const [a, y] of [[0.6, 1.0], [-0.55, 0.98], [0.3, 0.955], [2.6, 1.05], [-2.7, 1.0], [PI, 1.09], [1.6, 0.98], [-1.6, 1.0]]) F.gem(on(a, y, 0.002), 0.008, 0.008, L.gem, w); }
  if (k === 5) { for (let i = 0; i < 9; i++) { const a = PI * i / 8, p = (t, r) => add(add(mid, [0, -0.012, 0]), [cos(t) * r, sin(t) * r, -abs(cos(t)) * r * 0.32]); F.tri(p(a, 0.082), p(a - 0.16, 0.034), p(a + 0.16, 0.034), tone(L.edge, i % 2 ? 1 : 0.82), cw); F.tri(p(a, 0.082), p(a + 0.16, 0.034), p(a - 0.16, 0.034), L.edge, cw); } F.gem(add(mid, [0, -0.008, 0.004]), 0.032, 0.032, L.gem, cw); }
  if (k === 6) { const o = [], q = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1, a = -PI / 2 + u * 2.1; o.push(add(mid, [cos(a) * 0.056, sin(a) * 0.056, -abs(cos(a)) * 0.014])); q.push(add(mid, [cos(a) * 0.044, sin(a) * 0.042 + 0.012 * (1 - u * u), -abs(cos(a)) * 0.012])); } F.band(o, q, 0.007, [0, 0, 1], tone(L.gem, 1.1), cw, L.edge); F.gem(add(mid, [0, 0.012, 0.004]), 0.013, 0.02, L.edge, cw); }
  if (k === 'titan') { F.gem(mid, 0.036, 0.05, L.gem, cw); for (const s of [1, -1]) { F.bar([on(s * 0.24, 1.12, 0.006), on(s * 0.4, 1.06, 0.01), on(s * 0.3, 0.99, 0.01), on(0, 0.945, 0.01)], 0.007, L.edge, w, { n: 3 }); F.gem(on(s * 0.62, 1.09, 0.004), 0.016, 0.026, L.gem, cw); } }
  for (const s of [1, -1]) shoulder(F, B, k, s, L);
}
function shoulder(F, B, k, s, L) {
  const side = s > 0 ? 'l' : 'r', S = B.at('upperarm_' + side), D = unit(sub(B.at('forearm_' + side), S)), big = k === 'titan' ? 1.22 : k === 0 ? 0.92 : 1, high = B.out[side], wide = max(1, high * 0.92), w = [[B.no['upperarm_' + side], 0.62], [B.no['shoulder_' + side], 0.38]], o = unit([s * 0.86, 0.52, 0]), f = [0, 0, 1], d = unit(cross(f, o)), m = add(S, D, 0.012);
  const dome = (e, t, up = 0, sh = 0) => add(add(add(m, o, (cos(e) * 0.056 * big + 0.006) * high + cos(e) * up + sh * -0.034), f, cos(t) * sin(e) * (0.08 * big * wide + up + sh * 0.014)), d, sin(t) * sin(e) * (0.074 * big * wide + up + sh * 0.014)), n = 10, cup = (r, e0, e1, col, sh = 0) => F.grid(Array.from({ length: r + 1 }, (_, j) => Array.from({ length: n }, (_, i) => dome(max(1e-3, mix(e0, e1, j / r)), i / n * TAU, 0, sh))), col, w, true), lip = (e, sh = 0, r = 0.007) => F.bar(Array.from({ length: n }, (_, i) => dome(e, i / n * TAU, 0.001, sh)), r, L.edge, w, { n: 3, close: true });
  if (k === 0) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3, q = (e, t) => dome(e, t, 0.002 + (e > 1.3 ? 0.02 : 0)); F.tri(q(0.02, a), q(0.85, a - 0.62), q(1.55, a), L.main, w); F.tri(q(0.02, a), q(1.55, a), q(0.85, a + 0.62), tone(L.dark, 1.35), w); } cup(2, 0, 1.15, tone(L.dark, 1.15)); return; }
  if (k === 1) { F.grid([0, 1, 2, 3].map(j => Array.from({ length: n }, (_, i) => dome(max(1e-3, j / 3 * 1.5), i / n * TAU, i % 2 ? 0.007 : 0))), i => tone(i % 2 ? L.edge : L.main, i % 2 ? 0.92 : 1), w, true); lip(1.5); for (const t of [0.6, -0.3]) F.bar([dome(0.3, t), dome(0.32, t, 0.05), dome(0.55, t, 0.085)], [0.012, 0.009, 0.003], L.main, w, { n: 3 }); return; }
  cup(3, 0, 1.5, k === 3 ? (i, j) => tone((i + j) % 2 ? L.main : L.dark, (i + j) % 2 ? 1 : 1.55) : k === 5 ? (i, j) => tone(j % 2 ? L.main : L.dark, j % 2 ? 1 : 1.25) : L.main); lip(1.5, 0, 0.0075);
  if (k !== 3) { cup(1, 1.25, 1.62, tone(L.dark, 1.3), 0.95); lip(1.62, 0.95, 0.006); }
  if (k === 2) F.gem(dome(0.05, 0, 0.004), 0.022, 0.013, L.gem, w, o);
  if (k === 3) for (const [e, t, l] of [[0.1, 0, 0.1], [0.62, PI / 2 + PI, 0.075], [0.6, 0.4, 0.06], [0.6, PI - 0.4, 0.06]]) F.spike(dome(e, t, -0.012), add(o, sub(dome(e, t), m), 5), 0.017, l, tone(L.main, 1.2), w);
  if (k === 4) F.plate(dome(0.02, 0, 0.004), f, d, star(5, 0.042, 0.018), 0.007, L.edge, w);
  if (k === 5) for (let i = 0; i < 5; i++) { const t = -PI / 2 + PI + (i - 2) * 0.5, a = dome(0.75, t - 0.2, 0.004), b = dome(0.75, t + 0.2, 0.004), c = add(dome(0.75, t, 0.004), unit(add(sub(dome(0.75, t), m), o, 0.03)), i === 2 ? 0.075 : 0.055); F.tri(a, b, c, L.edge, w); F.tri(b, a, add(c, o, -0.001), tone(L.edge, 0.8), w); }
  if (k === 6) { const A = [], Q = []; for (let i = 0; i <= 8; i++) { const u = i / 8 * 2 - 1, a = u * 1.75; A.push(add(add(m, o, 0.052 * high + cos(a) * 0.052), f, sin(a) * 0.088)); Q.push(add(add(m, o, 0.052 * high + cos(a) * 0.03 - 0.012 * abs(u)), f, sin(a) * 0.079)); } F.band(A, Q, 0.007, d, tone(L.gem, 1.1), w, L.edge); }
  if (k === 'titan') { F.bar([dome(0.35, -PI / 2), dome(0.4, -PI / 2, 0.05), add(dome(0.3, -PI / 2, 0.1), [0, 0.03, 0])], [0.026, 0.019, 0.003], L.edge, w); F.gem(dome(0.75, 0.0, 0.002), 0.018, 0.026, L.gem, w); F.gem(dome(0.75, PI, 0.002), 0.018, 0.026, L.gem, w); }
}

// ------------------------------------------------------------------ gloves and boots: a cuff round the limb, a plate over hand or foot, one thing of the set
// top: how the open end of a cuff runs round the limb (leaves, shell, spikes, a point in front)
const TOP = { 0: i => (i % 2 ? 0.11 : 0), 1: i => (i % 2 ? 0.05 : 0), 2: () => 0, 3: i => (i % 2 ? 0.09 : -0.02), 4: i => (i === 0 ? 0.12 : 0), 5: i => (i % 2 ? 0.07 : 0.02), 6: i => (i === 0 ? 0.13 : i === 1 || i === 7 ? 0.05 : 0) };
function cuff(F, M, k, w, t0, t1, flare, most, up = 0) {
  const L = LOOKS[k], n = 8, at = (t, i, up) => { const a = i / n * TAU; return M.on(t, a, min(most, M.thick(clamp(t, 0.05, 0.97), a)) + up); }, row = (t, up, zig = 0) => Array.from({ length: n }, (_, i) => at(t - (zig ? TOP[k](i) : 0), i, up));
  const A = row(t0, flare, 1), B = row(t0 + 0.07, flare * 0.8), C = row(mix(t0, t1, 0.55), 0.008 + up), D = row(t1 - 0.05, 0.007 + up / 2), E = row(t1, 0.011 + up / 2);
  F.grid([A, B], L.edge, w, true); F.grid([B, C, D], (i, j) => (k === 3 ? tone((i + j) % 2 ? L.main : L.dark, (i + j) % 2 ? 1 : 1.55) : k === 5 ? tone(j ? L.dark : L.main, j ? 1.25 : 1) : k === 0 || k === 1 ? tone(L.main, i % 2 ? 1 : 0.8) : k === 6 ? tone(j ? L.dark : L.main, j ? 1.25 : 1) : L.main), w, true); F.grid([D, E], L.edge, w, true);
  const y = unit(sub(B[0], C[0])), f = M.f, q = f[0] * y[0] + f[1] * y[1] + f[2] * y[2], z = unit(add(f, y, -q)); return big => sign(F, k, add(add(C[0], sub(B[0], C[0]), 0.42), z, 0.003), z, y, w, big); // on the cuff itself, however the limb gets thinner
}
// the thing of the set, on the front of a cuff: m its middle, z out of it, y toward its open end
function sign(F, k, m, z, y, w, big = 1) {
  const L = LOOKS[k], x = unit(cross(y, z));
  if (k === 0) { F.quad(m, add(add(m, y, 0.03 * big), x, 0.014 * big), add(add(m, y, 0.062 * big), z, 0.008), add(add(m, y, 0.03 * big), x, -0.014 * big), tone(L.main, 1.25), w); return; }
  if (k === 3) { F.spike(add(m, z, -0.006), add(z, y, 0.7), 0.013 * big, 0.05 * big, tone(L.main, 1.2), w, 3); return; }
  if (k === 1) { for (let i = 0; i < 4; i++) { const p = q => add(add(add(m, y, cos(q) * 0.03 * big), x, sin(q) * 0.028 * big), z, 0.003), a = -1.2 + i * 0.6; F.tri(add(m, z, 0.006), p(a + 0.6), p(a), tone(L.edge, i % 2 ? 1 : 0.82), w); } return; }
  if (k === 5) { for (let i = -1; i <= 1; i++) { const d = unit(add(y, x, i * 0.75)), o = unit(cross(d, z)); F.tri(add(add(m, o, 0.009 * big), z, 0.004), add(add(m, o, -0.009 * big), z, 0.004), add(add(m, d, (i ? 0.042 : 0.056) * big), z, 0.012), tone(L.edge, i ? 0.85 : 1), w); } return; }
  if (k === 4) { for (let i = 0; i < 4; i++) { const a = i * PI / 2, p = (q, l) => add(add(add(m, y, cos(q) * l), x, sin(q) * l), z, 0.003); F.quad(add(m, z, 0.011), p(a + 0.7, 0.01 * big), p(a, 0.03 * big), p(a - 0.7, 0.01 * big), tone(L.edge, i % 2 ? 0.86 : 1), w); } return; }
  F.gem(add(m, z, 0.002), 0.015 * big, 0.02 * big, k === 2 ? L.gem : L.edge, w, y);
}
const put = (F, L, col) => { for (const { p, w, n } of L) { const m = [0, 1, 2].map(i => (p[0][i] + p[1][i] + p[2][i]) / 3), c = col(m, unit(cross(sub(p[1], p[0]), sub(p[2], p[0])))); n.forEach((q, i) => { F.N[F.P.length + i] = q; }); F.P.push(...p); F.K.push(c, c, c); F.W.push(...w); } };
const SOLE = 0.015, CAP = 0.02;
// far: the light one, for who stands far away and for the shadow: a fifth of the triangles, a little further out so that it still covers everything
const LIGHT = { far: true, out: 0.009, eps: 0.008, joint: 1, long: 0.08, cuts: l => l };
const handOf = (B, q, far) => B.skin('hand_' + q, 'forearm_' + q, 0.88, far ? LIGHT : { out: 0.005, eps: 0.002, joint: 0.35, cuts: l => { const b = B.at('hand_' + q), d = sub(B.at('fingers_' + q), b), len = hypot(...d), u = unit(d), f = [q === 'l' ? 0.766 : -0.766, 0.643, 0], up = n => dot(n, f) - dot(f, u) * dot(n, u) > -0.1; return [0.74, 0.98].reduce((x, t) => cut(x, p => dot(sub(p, b), u) - t * len, up), l); } });
const footOf = (B, q, far) => B.skin('foot_' + q, 'shin_' + q, 0.84, far ? { ...LIGHT, floor: 0.002 } : { out: 0.005, eps: 0.0024, joint: 0.35, floor: 0.002, cuts: l => cut(cut(l, p => p[1] - SOLE), p => p[2] - B.at('toe_' + q)[2] - CAP) });
// making them takes a moment the first time for a body: one a picture, so nobody feels it. true: there was still one to make
export function warm(B, on, far = false) {
  for (const [id, f, k] of [[on.gloves, handOf, 'hand_'], [on.boots, footOf, 'foot_']]) if (styleOf(id) !== null && styleOf(id) !== 'titan') for (const q of ['l', 'r']) if (!B.made(k + q + (far ? '_far' : ''))) { f(B, q, far); return true; }
  return false;
}
function glove(F, B, k, s, far) {
  const q = s > 0 ? 'l' : 'r', a = B.at('forearm_' + q), b = B.at('hand_' + q), c = B.at('fingers_' + q), out = [s * 0.766, 0.643, 0], L = LOOKS[k], w = [[B.no['forearm_' + q], 1]], M = B.limb(['forearm_' + q], a, b, out), H = B.limb(['hand_' + q], b, c, out);
  const f = H.f; // the back of the hand is plate, the knuckles have a band, the fingers and the palm are leather
  put(F, handOf(B, q, far), (m, n) => { const t = dot(sub(m, b), H.d) / H.len; return t > 0.98 || dot(n, f) < -0.1 ? tone(L.dark, 1.2) : t > 0.74 ? L.edge : L.main; });
  cuff(F, M, k, w, 0.45, 0.99, 0.016, 0.075, 0.003)(1);
}
function boot(F, B, k, s, far) {
  const q = s > 0 ? 'l' : 'r', a = B.at('shin_' + q), b = B.at('foot_' + q), toe = B.at('toe_' + q), L = LOOKS[k], w = [[B.no['shin_' + q], 1]], M = B.limb(['shin_' + q], a, b, [0, 0, 1]);
  put(F, footOf(B, q, far), m => (m[1] < SOLE ? tone(L.dark, 0.6) : m[2] > toe[2] + CAP ? L.edge : m[1] > b[1] - 0.01 ? tone(L.dark, 1.3) : L.main)); // a cap on the toes, a dark sole (and heel), plate between
  cuff(F, M, k, w, 0.3, 0.97, 0.016, 0.095, 0.007)(1.25);
}

// ------------------------------------------------------------------ all of it in one shape
export function build(B, on, { max: most = 2500, far = false } = {}) {
  const F = forge(far), h = styleOf(on.helmet), c = styleOf(on.chest), g = styleOf(on.gloves), b = styleOf(on.boots), k = styleOf(on.cloak);
  if (h !== null && h !== 'titan') helmet(F, B, h); if (c !== null) chest(F, B, c); for (const s of [1, -1]) { if (g !== null && g !== 'titan') glove(F, B, g, s, far); if (b !== null && b !== 'titan') boot(F, B, b, s, far); } const rig = k !== null && k !== 'titan' ? cloak(F, B, k, LOOKS[k], c !== null ? 0.028 : 0) : null;
  const n = F.P.length, position = new Float32Array(n * 3), normal = new Float32Array(n * 3), color = new Float32Array(n * 3), skinIndex = new Uint8Array(n * 4), skinWeight = new Float32Array(n * 4), at = new Map(), face = [];
  for (let i = 0; i < n; i += 3) { if (F.N[i]) { face.push([0, 0, 1]); continue; } const v = cross(sub(F.P[i + 1], F.P[i]), sub(F.P[i + 2], F.P[i])); face.push(v); for (let j = 0; j < 3; j++) { const p = F.P[i + j], k = p.map(x => round(x * 5000)).join(); (at.get(k) || at.set(k, []).get(k)).push(i / 3); } }
  const dir = face.map(unit);
  F.P.forEach((p, i) => { position.set(p, i * 3); color.set(F.K[i], i * 3); const me = dir[i / 3 | 0]; let s = [0, 0, 0]; if (!F.N[i]) for (const f of at.get(p.map(x => round(x * 5000)).join())) if (dot(dir[f], me) > 0.72) s = add(s, face[f]); normal.set(F.N[i] || unit(s), i * 3); F.W[i].forEach(([b, q], j) => { skinIndex[i * 4 + j] = b; skinWeight[i * 4 + j] = q; }); }); // round where it is round, sharp at an edge
  return { position, normal, color, skinIndex, skinWeight, tris: n / 3, rig, over: n / 3 > most };
}

// Hair under a helmet lies against the head; what hangs out below it slowly gets its own shape back, and nothing under it swings.
export function flat(B, hair, id, face = null) { // face(i): this one is no hair (the light shape of somebody far away is all in one)
  const k = styleOf(id), P = new Float32Array(hair.position), J = new Uint8Array(hair.skinIndex), W = new Float32Array(hair.skinWeight), head = B.no.head;
  for (let i = 0; i < P.length / 3; i++) {
    let mine = 0; for (let j = 0; j < 4; j++) if (B.headSet.has(J[i * 4 + j])) mine += W[i * 4 + j]; if (mine < 0.5) continue;
    const p = [P[i * 3] - B.H[0], P[i * 3 + 1] - B.H[1], P[i * 3 + 2] - B.H[2]], r = hypot(...p) || 1e-6, az = atan2(p[0], p[2]), rim = rimOf(k, az); let el = acos(clamp(p[1] / r, -1, 1)); const before = 1 - smooth(0.8, 1.0, turn(az)); const long = smooth(0.2, 0.26, r) * smooth(2.0, 2.3, el); if (el > rim && before > 0 && (r < 0.2 || el < 2.2) && !(face && face(i))) { el = mix(el, rim - 0.02 + (el - rim) * 0.3, before); p[0] = sin(az) * sin(el) * r; p[1] = cos(el) * r; p[2] = cos(az) * sin(el) * r; for (let j = 0; j < 3; j++) P[i * 3 + j] = B.H[j] + p[j]; } const q = sub(shellAt(B, az, min(el, rim)), B.H), room = hypot(...q) - (k === 3 ? 0.016 : 0.012) + max(0, el - rim) * 0.105 + max(0, el - rim) ** 2 * 0.3;
    const s = mix(1, min(1, room / r), smooth(0.5, 0.9, mine) * (el > rim ? 1 - long : 1)); if (s < 1) for (let j = 0; j < 3; j++) P[i * 3 + j] = B.H[j] + p[j] * s;
    const hold = 1 - smooth(rim - 0.05, rim + 0.2, el); if (hold > 0) { let to = 0; for (let j = 0; j < 4; j++) { if (J[i * 4 + j] === head) { to = j; break; } if (W[i * 4 + j] < W[i * 4 + to]) to = j; } if (J[i * 4 + to] !== head) { J[i * 4 + to] = head; W[i * 4 + to] = 0; } let sum = 0; for (let j = 0; j < 4; j++) if (j !== to) sum += W[i * 4 + j] *= 1 - hold; W[i * 4 + to] = 1 - sum; }
  }
  return { position: P, skinIndex: J, skinWeight: W };
}
