// CLOUD GARDEN: where a hand may lie on an animal. The way of the hand is found on the real shape of every creature, by one rule, so a
// new one needs nothing of its own: slices are cut through the body from just behind the eyes to the hips; along them runs the way that
// is smooth, clear of ears, horns, flames and eyes, and turned to you. Every point of it hangs on the bones of the skin under it, so
// it moves with the animal. No graphics here: only numbers (tests/sky/touch.test.mjs measures it).
//
// pathOf(form, side, high) -> way. side: 1 = you sit at its left (+x), -1 = at its right. high: how high its back is, in metres
//   way.n rows from head to hips, way.step metres between them (in the size of the form), way.rest(i, col) the point in the resting shape
//   columns: how far the point lies over the top, away from you: COL[c] metres
// feeler(way) -> { read(B), at(row, col, out), normal } with B a creature of beasts.js as it is drawn now; the answers are places in the world
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

export const COL = [-0.04, 0, 0.04, 0.08, 0.12], COLS = COL.length;
const SOFT = /^(hips|spine|chest|neck|head|jaw|b\d|x_cap|x_mane|w[lr]1)/, MORE = /^(hips|spine|chest|neck|head|jaw|b\d|w[lr]\d|ear|x_(?!flame|bell|whisk|glim|tree|paw|water|tail))/, BINS = 72, LOW = -100, HIGH = 120, D = Math.PI / 180, ROWS = 40;
const { sqrt, abs, min, max, atan2, cos, sin, hypot } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ways = new WeakMap();

// all at once, or a little in every picture: ripen() says when it is there
export function pathOf(form, side, tall = 1) { let w; while (!(w = ripen(form, side, tall, 99))); return w; }
export function ripen(form, side, tall = 1, rows = 3) {
  let l = ways.get(form); if (!l) ways.set(form, l = {}); if (l[side]) return l[side]; const g = l['g' + side] ||= find(form, side, tall);
  for (let i = 0; i < rows; i++) { const a = g.next(); if (a.done) { l['g' + side] = null; return (l[side] = a.value); } } return null;
}
function* find(form, side, tall) { // first only what is really body; whoever is nearly all shell, silk or feather is stroked on that
  let a = yield* make(form, side, tall, SOFT); if (a && a.len * tall > 0.34 && a.worst < 3) return a; const b = yield* make(form, side, tall, MORE); return !a || b && (b.len > a.len + 0.05 || b.worst < a.worst - 1) ? b : a;
}
function* make(form, side, tall, SOFT) {
  if (process.env.EASE && !form.said) { form.said = 1; console.log('form', tall, form.size, form.rig.names.includes('x_ruff'), typeof form.rig.by); }
  if (!form.eased && form.rig.by.x_ruff !== undefined && process.env.EASE && form.size < 0.9) { form.eased = 1; const K = +process.env.EASE, G = form.geometry.attributes, P = G.position.array, J = G.skinIndex.array, W = G.skinWeight.array; let n = 0; for (let v = 0; v < P.length / 3; v++) { let w = 0; for (let e = 0; e < 4; e++) if (form.rig.names[J[v*4+e]] === 'x_ruff') w += W[v*4+e]; const x = P[v*3], y = P[v*3+1] - .7, z = P[v*3+2], r = hypot(x, y); if (w > .5 && y < 0 && z < .16 && r > .22) { const q = 1 - K * clamp((r - .22) / .1, 0, 1); P[v*3] *= q; P[v*3+1] = .7 + y * q; n++; } } console.log('eased', n, form.size); }
  const g = form.geometry, P = g.attributes.position.array, J = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, I = g.index.array, [from, count] = form.ranges[0], R = form.rig, k = 1 / tall;
  const bone = n => (R.by[n] === undefined ? null : [0, R.P[R.by[n] * 3 + 1], R.P[R.by[n] * 3 + 2]]), eyes = form.face?.eyes || [], head = bone('head') || bone('chest') || bone('hips');
  const E = eyes.length ? [0, (eyes[0].at[1] + eyes[eyes.length - 1].at[1]) / 2, (eyes[0].at[2] + eyes[eyes.length - 1].at[2]) / 2] : [0, head[1] + 0.05, head[2] + 0.1];
  // the line through the middle of the body: from between the eyes, through the skull, down the neck to the hips
  const skull = [0, (E[1] + head[1]) / 2 + 0.01 * k, head[2] * 0.75 + E[2] * 0.25], line = [E, skull]; for (const n of ['neck', 'chest', 'spine', 'hips']) { const b = bone(n), a = line.at(-1); if (b && hypot(b[1] - a[1], b[2] - a[2]) > 0.05 * k) line.push(b); }
  if (line.length < 3) line.push([0, skull[1], skull[2] - 0.2 * k]);
  const len = [0]; for (let i = 1; i < line.length; i++) len.push(len[i - 1] + hypot(line[i][1] - line[i - 1][1], line[i][2] - line[i - 1][2])); const all = len.at(-1), on = (s, o) => { s = clamp(s, 0, all); let i = 1; while (i < line.length - 1 && s > len[i]) i++; const u = (s - len[i - 1]) / (len[i] - len[i - 1] || 1); o[0] = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * u; o[1] = line[i - 1][2] + (line[i][2] - line[i - 1][2]) * u; return o; };
  // which bones may be touched, and what is only in the way
  const n = P.length / 6, soft = new Uint8Array(n), names = R.names; for (let v = 0; v < n; v++) { let b = 0, w = -1; for (let e = 0; e < 4; e++) if (W[v * 4 + e] > w) { w = W[v * 4 + e]; b = J[v * 4 + e]; } soft[v] = SOFT.test(names[b]) ? 1 : 0; }
  const d = new Float32Array(n), vi = [0, 0, 0], ends = new Float64Array(10), SI = Float64Array.from({ length: BINS }, (_, b) => sin((LOW + b * (HIGH - LOW) / BINS) * D)), CO = Float64Array.from({ length: BINS }, (_, b) => cos((LOW + b * (HIGH - LOW) / BINS) * D));
  const rows = [], a0 = [0, 0], a1 = [0, 0], c = [0, 0], s0 = 0.05 * k, s1 = all + 0.02 * k, dA = (HIGH - LOW) / BINS, reach = 0.75 * form.size + 0.15 * k;
  for (let q = 0; q < ROWS; q++) {
    const s = s0 + (s1 - s0) * q / (ROWS - 1), w = 0.06 * k; on(s, c); on(s - w, a0); on(s + w, a1); let ay = a1[0] - a0[0], az = a1[1] - a0[1]; const l = hypot(ay, az) || 1; ay /= l; az /= l; if (s > all) { c[0] += ay * (s - all); c[1] += az * (s - all); }
    const uy = -az, uz = ay, row = { c: [c[0], c[1]], u: [uy, uz], a: [ay, az], r: new Float32Array(BINS), o: new Float32Array(BINS), t: new Int32Array(BINS).fill(-1), w: new Float32Array(BINS * 3), th: 0 }; rows.push(row);
    for (let v = 0; v < n; v++) d[v] = (P[v * 3 + 1] - c[0]) * ay + (P[v * 3 + 2] - c[1]) * az;
    for (let t = from; t < from + count; t += 3) {
      const i0 = I[t], i1 = I[t + 1], i2 = I[t + 2], s0 = d[i0] > 0, s1 = d[i1] > 0, s2 = d[i2] > 0; if (s0 === s1 && s1 === s2) continue;
      vi[0] = i0; vi[1] = i1; vi[2] = i2; let k2 = 0; for (let e = 0; e < 3; e++) { const f = (e + 1) % 3, i = vi[e], j = vi[f]; if (d[i] > 0 === d[j] > 0) continue; const m = d[i] / (d[i] - d[j]), o = k2++ * 5; ends[o] = (P[i * 3] * (1 - m) + P[j * 3] * m) * side; ends[o + 1] = (P[i * 3 + 1] * (1 - m) + P[j * 3 + 1] * m - c[0]) * uy + (P[i * 3 + 2] * (1 - m) + P[j * 3 + 2] * m - c[1]) * uz; ends[o + 2] = ends[o + 3] = ends[o + 4] = 0; ends[o + 2 + e] = 1 - m; ends[o + 2 + f] = m; }
      if (k2 < 2) continue; let ta = atan2(ends[0], ends[1]) / D, tb = atan2(ends[5], ends[6]) / D, F = 0, G = 5; if (abs(ta - tb) > 180) continue; if (ta > tb) { const x = ta; ta = tb; tb = x; F = 5; G = 0; } const touch = soft[i0] + soft[i1] + soft[i2] > 1;
      for (let b = max(0, Math.ceil((ta - LOW) / dA)); b < BINS && LOW + b * dA <= tb; b++) { const sx = SI[b], sy = CO[b], ex = ends[G] - ends[F], ey = ends[G + 1] - ends[F + 1], q2 = ex * sy - ey * sx; if (abs(q2) < 1e-9) continue; const m = clamp((ends[F + 1] * sx - ends[F] * sy) / q2, 0, 1), r = (ends[F] + ex * m) * sx + (ends[F + 1] + ey * m) * sy; if (r < 0 || r > reach) continue; if (!touch) { if (r > row.o[b]) row.o[b] = r; } else if (r > row.r[b]) { row.r[b] = r; row.t[b] = t; for (let e = 0; e < 3; e++) row.w[b * 3 + e] = ends[F + 2 + e] * (1 - m) + ends[G + 2 + e] * m; } }
    }
    yield;
  }
  // the best way through all rows: smooth, free, turned to you
  const top = (bone('chest') || skull)[1] * tall, want = 28 + 40 * clamp((top - 0.55) / 0.5, 0, 1), ang = b => LOW + b * dA, cost = [], back = [], first = Math.ceil((-15 - LOW) / dA), last = Math.floor((95 - LOW) / dA), px = (row, b) => { const h = ang(b) * D, r = row.r[b]; return [sin(h) * r * side, row.c[0] + cos(h) * r * row.u[0], row.c[1] + cos(h) * r * row.u[1]]; };
  const bad = rows.map(row => { const o = new Float32Array(BINS).fill(99); for (let b = first; b <= last; b++) { if (row.t[b] < 0) continue; const r = row.r[b], wide = Math.round(0.045 * k / max(r, 0.05 * k) / D / dA); let x = abs(ang(b) - want) * 0.012; for (let e = -wide; e <= wide * 1.6; e++) { const h = b - e; if (h < 0 || h >= BINS) continue; if (row.o[h] > row.r[h] + 0.012 * k) x += e === 0 ? 3 : 1.1; if (row.t[h] >= 0 && abs(e) <= wide) x += max(0, (row.r[h] - r) * tall / 0.03 - 1) * 0.3; } const p = px(row, b); for (const y of eyes) { const l = hypot(p[0] - y.at[0], p[1] - y.at[1], p[2] - y.at[2]) - max(y.w, y.h); x += max(0, 0.05 * k - l) * tall * 60; } o[b] = x; } return o; });
  rows.forEach((row, q) => { cost[q] = new Float32Array(BINS).fill(1e6); back[q] = new Int16Array(BINS); for (let b = first; b <= last; b++) { if (!q) { cost[q][b] = bad[q][b]; continue; } let best = 1e9, at = b; for (let e = max(first, b - 5); e <= min(last, b + 5); e++) { const x = cost[q - 1][e] + (((b - e) * dA * D * row.r[b] * tall / 0.02) ** 2) * 0.25 + ((row.r[b] - rows[q - 1].r[e]) * tall / 0.02) ** 2 * 0.35; if (x < best) { best = x; at = e; } } cost[q][b] = best + bad[q][b]; back[q][b] = at; } });
  let b = first; for (let i = first; i <= last; i++) if (cost[ROWS - 1][i] < cost[ROWS - 1][b]) b = i; const pick = []; for (let q = ROWS - 1; q >= 0; q--) { pick[q] = b; b = back[q][b]; }
  // the longest piece without anything in the way; the head is worth more
  let a = 0, z = 0, s = -1, most = 0; for (let q = 0, sum = 0; q <= ROWS; q++) { const ok = q < ROWS && bad[q][pick[q]] < 3.2 && (!q || s < 0 || abs(rows[q].r[pick[q]] - rows[q - 1].r[pick[q - 1]]) * tall < 0.05); if (ok) { if (s < 0) { s = q; sum = 0; } sum += q < ROWS * 0.45 ? 1.8 : 1; if (sum > most) { most = sum; a = s; z = q; } } else s = -1; } if (z - a < 4) { a = 0; z = ROWS - 1; }
  // every row: points at fixed distances along the skin, over the top
  const T = [], Wt = [], keep = [];
  for (let q = a; q <= z; q++) { const row = rows[q], b0 = pick[q]; if (row.t[b0] < 0) continue; keep.push(q); for (const off of COL) { let b = b0, l = 0; const go = off > 0 ? -1 : 1, far = abs(off) * k; while (l < far) { const e = b + go; if (e < 0 || e >= BINS || row.t[e] < 0) break; const r0 = row.r[b], r1 = row.r[e], x = sqrt(r0 * r0 + r1 * r1 - 2 * r0 * r1 * cos(dA * D)); if (x > 0.05 * k) break; l += x; b = e; } const t = row.t[b]; for (let e = 0; e < 3; e++) { T.push(I[t + e]); Wt.push(row.w[b * 3 + e]); } } }
  // in a hollow (a neck) the planes cross and the way would run back: such loops are cut out
  const spot = i => { const o = [0, 0, 0], j = (i * COLS + 1) * 3; for (let e = 0; e < 3; e++) for (let c = 0; c < 3; c++) o[c] += P[T[j + e] * 3 + c] * Wt[j + e]; return o; }, seen = keep.map((_, i) => spot(i)), run = [0], gap = (i, j) => hypot(seen[i][0] - seen[j][0], seen[i][1] - seen[j][1], seen[i][2] - seen[j][2]);
  for (let i = 1; i < seen.length; i++) run.push(run[i - 1] + gap(i, i - 1));
  const left = [0]; for (let i = 0; i < seen.length - 1;) { let j = i + 1; for (let e = seen.length - 1; e > i + 1; e--) if (gap(i, e) < 0.035 * k && run[e] - run[i] > gap(i, e) * 1.9 + 0.012 * k) { j = e; break; } left.push(j); i = j; }
  if (left.length < seen.length && left.length >= 4) { const T1 = [], W1 = []; for (const i of left) for (let e = i * COLS * 3; e < (i + 1) * COLS * 3; e++) { T1.push(T[e]); W1.push(Wt[e]); } T.length = Wt.length = 0; T.push(...T1); Wt.push(...W1); const k1 = left.map(i => keep[i]); keep.length = 0; keep.push(...k1); }
  const m = keep.length; if (m < 4) return null; const way = { form, side, tall, n: m, tri: Int32Array.from(T), w: Float32Array.from(Wt), step: (s1 - s0) / (ROWS - 1), bad: keep.map(q => bad[q][pick[q]]), angle: keep.map(q => ang(pick[q])), sign: 1, len: 0, worst: 0 }; way.worst = max(...way.bad);
  way.rest = (i, col, o = [0, 0, 0]) => { const j = (i * COLS + col) * 3; o[0] = o[1] = o[2] = 0; for (let e = 0; e < 3; e++) { const v = way.tri[j + e] * 3, w = way.w[j + e]; o[0] += P[v] * w; o[1] += P[v + 1] * w; o[2] += P[v + 2] * w; } return o; };
  // rows are evened out: the same distance on the skin between them
  const mid = Array.from({ length: m }, (_, i) => way.rest(i, 1)), far = [0]; for (let i = 1; i < m; i++) far.push(far[i - 1] + hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1], mid[i][2] - mid[i - 1][2])); way.far = far; way.len = far[m - 1] * tall;
  // outward is where the skin itself looks
  const Q = g.attributes.normal; let out = 0; for (let i = 0; i < m; i++) { const x = way.rest(max(0, i - 1), 1), y = way.rest(min(m - 1, i + 1), 1), u = way.rest(i, 0), v = way.rest(i, 2), t0 = [y[0] - x[0], y[1] - x[1], y[2] - x[2]], t1 = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], q = way.tri[(i * COLS + 1) * 3]; out += (t0[1] * t1[2] - t0[2] * t1[1]) * Q.getX(q) + (t0[2] * t1[0] - t0[0] * t1[2]) * Q.getY(q) + (t0[0] * t1[1] - t0[1] * t1[0]) * Q.getZ(q) > 0 ? 1 : -1; } way.sign = out >= 0 ? 1 : -1; 
  way.out = i => { const x = way.rest(max(0, i - 1), 1), y = way.rest(min(way.n - 1, i + 1), 1), u = way.rest(i, 0), v = way.rest(i, 2), t = [y[0] - x[0], y[1] - x[1], y[2] - x[2]], f = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], n = [t[1] * f[2] - t[2] * f[1], t[2] * f[0] - t[0] * f[2], t[0] * f[1] - t[1] * f[0]], l = (hypot(...n) || 1) * way.sign; return n.map(q => q / l); }; way.rough = rough(way);
  return way;
}

// the skin as it is in this picture
const M = new THREE.Matrix4();
// points on the skin round one place of the way, never more than about 2 cm apart, also in the middle of big smooth triangles. The hand lies on these.
function about(way, row) {
  const i = max(0, min(way.n - 1, Math.round(row / 2) * 2)), l = (way.about ||= []); if (l[i]) return l[i];
  const g = way.form.geometry, P = g.attributes.position.array, I = g.index.array, [from, count] = way.form.ranges[0], c = way.rest(i, 1), k = 1 / way.tall, r = 0.125 * k, nq = way.out(i), num = new Map(), corner = new Set(), m = [], w = [], id = v => { let q = num.get(v); if (q === undefined) num.set(v, q = num.size); return q; };
  for (let t = from; t < from + count && w.length < 3600; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, e = I[t + 2] * 3; let off = 0; for (let q = 0; q < 3; q++) { const lo = min(P[a + q], P[b + q], P[e + q]), hi = max(P[a + q], P[b + q], P[e + q]); off = max(off, lo - c[q], c[q] - hi); } if (off > r) continue; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[e] - P[a], vy = P[e + 1] - P[a + 1], vz = P[e + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if ((nx * nq[0] + ny * nq[1] + nz * nq[2]) < -0.35 * hypot(nx, ny, nz)) continue; // the far side of the body
    const L = max(hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), hypot(P[b] - P[e], P[b + 1] - P[e + 1], P[b + 2] - P[e + 2]), hypot(P[a] - P[e], P[a + 1] - P[e + 1], P[a + 2] - P[e + 2])), n = min(6, Math.ceil(L / (0.02 * k))); const A = id(I[t]), B = id(I[t + 1]), E = id(I[t + 2]);
    for (let x = 0; x <= n; x++) for (let y = 0; y <= n - x; y++) { const fresh = (x === n || y === n || x + y === 0); if (fresh) { const q = x === n ? A : y === n ? B : E; if (corner.has(q)) continue; corner.add(q); } const u = x / n, v = y / n; let d = 0; for (let q = 0; q < 3; q++) d += (P[a + q] * u + P[b + q] * v + P[e + q] * (1 - u - v) - c[q]) ** 2; if (d > r * r) continue; m.push(A, B, E); w.push(u, v); } }
  const v = [...num.keys()]; return (l[i] = { v, m: Uint16Array.from(m), w: Float32Array.from(w), n: w.length / 2, at: new Float32Array(v.length * 3), tick: -1 });
}
// how far something sticks out under the hand, for every place of the way as the creature stands
function rough(way) {
  const P = way.form.geometry.attributes.position.array, out = new Float32Array(way.n); globalThis.SAY = [];
  for (let i = 0; i < way.n; i += 2) { const l = about(way, i), c = way.rest(i, 1), x = way.rest(max(0, i - 1), 1), y = way.rest(min(way.n - 1, i + 1), 1), u = way.rest(i, 0), v = way.rest(i, 2), t = [y[0] - x[0], y[1] - x[1], y[2] - x[2]], f = [v[0] - u[0], v[1] - u[1], v[2] - u[2]]; let n = [t[1] * f[2] - t[2] * f[1], t[2] * f[0] - t[0] * f[2], t[0] * f[1] - t[1] * f[0]]; const nl = (hypot(...n) || 1) * way.sign, fl = hypot(...f) || 1, tl = hypot(...t) || 1; let top = 0;
    for (let j = 0; j < l.n; j++) { const a = l.v[l.m[j * 3]] * 3, b = l.v[l.m[j * 3 + 1]] * 3, e = l.v[l.m[j * 3 + 2]] * 3, U = l.w[j * 2], V = l.w[j * 2 + 1], q = [0, 1, 2].map(z => P[a + z] * U + P[b + z] * V + P[e + z] * (1 - U - V) - c[z]), h = (q[0] * n[0] + q[1] * n[1] + q[2] * n[2]) / nl * way.tall, X = (q[0] * f[0] + q[1] * f[1] + q[2] * f[2]) / fl * way.tall, Y = (q[0] * t[0] + q[1] * t[1] + q[2] * t[2]) / tl * way.tall; if (X > -0.08 && X < 0.06 && abs(Y) < 0.045 && h < 0.13) top = max(top, h - abs(X) * 0.25); }
    // and what hangs over it: an ear, a wing, a cap
    for (let j = 0; j < P.length / 2; j += 3) { const q0 = P[j] - c[0], q1 = P[j + 1] - c[1], q2 = P[j + 2] - c[2], h = (q0 * n[0] + q1 * n[1] + q2 * n[2]) / nl * way.tall; if (h < 0.05 || h > 0.3) continue; const X = (q0 * f[0] + q1 * f[1] + q2 * f[2]) / fl * way.tall, Y = (q0 * t[0] + q1 * t[1] + q2 * t[2]) / tl * way.tall; if (X > -0.08 && X < 0.1 && abs(Y) < 0.055) { top = max(top, h); if (globalThis.SAY && i < 40) { let bb = 0; const W = way.form.geometry.attributes.skinWeight.array, J = way.form.geometry.attributes.skinIndex.array, v = j / 3; for (let e = 1; e < 4; e++) if (W[v*4+e] > W[v*4+bb]) bb = e; (globalThis.SAY[i] ||= {}); const k = way.form.rig.names[J[v*4+bb]], z = globalThis.SAY[i][k] ||= [0, 0, []]; z[0]++; if (h > z[1]) { z[1] = h; z[2] = [P[j], P[j+1], P[j+2]].map(q => +q.toFixed(2)); } } } }
    if (globalThis.SAY && i < 40) console.log('RO', way.side, i, 'at', c.map(q => q.toFixed(2)).join(' '), 'n', n.map(q => (q / nl).toFixed(2)).join(' '), 'top', top.toFixed(3), JSON.stringify(globalThis.SAY[i]));
    out[i] = top; if (i + 1 < way.n) out[i + 1] = top; }
  return out;
}

export function feeler(way) {
  const g = way.form.geometry, P = g.attributes.position.array, J = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, stamp = new Int32Array(way.n * COLS), memo = new Float32Array(way.n * COLS * 3); let tick = 1, bones = null, m = null;
  const F = { way,
    read(B) { bones = B.body.frame.boneMatrices; B.root.updateWorldMatrix(true, false); m = M.multiplyMatrices(B.root.matrixWorld, B.body.mesh.matrix).elements; F.k = B.size; tick++; F.m = m; return F; }, k: 1, m: null,
    spot(i, c) { // one point of the grid
      const q = i * COLS + c; if (stamp[q] === tick) return q * 3; stamp[q] = tick; let X = 0, Y = 0, Z = 0;
      for (let e = 0; e < 3; e++) { const v = way.tri[q * 3 + e], w = way.w[q * 3 + e]; if (!w) continue; const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; for (let b = 0; b < 4; b++) { const u = W[v * 4 + b] / 255 * w; if (!u) continue; const j = J[v * 4 + b] * 16; X += (bones[j] * x + bones[j + 4] * y + bones[j + 8] * z + bones[j + 12]) * u; Y += (bones[j + 1] * x + bones[j + 5] * y + bones[j + 9] * z + bones[j + 13]) * u; Z += (bones[j + 2] * x + bones[j + 6] * y + bones[j + 10] * z + bones[j + 14]) * u; } }
      memo[q * 3] = m[0] * X + m[4] * Y + m[8] * Z + m[12]; memo[q * 3 + 1] = m[1] * X + m[5] * Y + m[9] * Z + m[13]; memo[q * 3 + 2] = m[2] * X + m[6] * Y + m[10] * Z + m[14]; return q * 3;
    },
    vertex(v, out) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let b = 0; b < 4; b++) { const u = W[v * 4 + b] / 255; if (!u) continue; const j = J[v * 4 + b] * 16; X += (bones[j] * x + bones[j + 4] * y + bones[j + 8] * z + bones[j + 12]) * u; Y += (bones[j + 1] * x + bones[j + 5] * y + bones[j + 9] * z + bones[j + 13]) * u; Z += (bones[j + 2] * x + bones[j + 6] * y + bones[j + 10] * z + bones[j + 14]) * u; } out.x = m[0] * X + m[4] * Y + m[8] * Z + m[12]; out.y = m[1] * X + m[5] * Y + m[9] * Z + m[13]; out.z = m[2] * X + m[6] * Y + m[10] * Z + m[14]; return out; }, points: P.length / 6, // vertex numbers round one place of the way, for the hand that lies there
    round: row => about(way, row), blend(l, i, out, tmp) { if (l.tick !== tick) { l.tick = tick; for (let v = 0; v < l.v.length; v++) { F.vertex(l.v[v], tmp); l.at[v * 3] = tmp.x; l.at[v * 3 + 1] = tmp.y; l.at[v * 3 + 2] = tmp.z; } } const A = l.at, a = l.m[i * 3] * 3, b = l.m[i * 3 + 1] * 3, c = l.m[i * 3 + 2] * 3, u = l.w[i * 2], w = l.w[i * 2 + 1], q = 1 - u - w; out.x = A[a] * u + A[b] * w + A[c] * q; out.y = A[a + 1] * u + A[b + 1] * w + A[c + 1] * q; out.z = A[a + 2] * u + A[b + 2] * w + A[c + 2] * q; return out; },
    at(row, col, out) { // between the points: row and col may be broken numbers
      row = clamp(row, 0, way.n - 1); col = clamp(col, 0, COLS - 1); const i = min(way.n - 2, Math.floor(row)), c = min(COLS - 2, Math.floor(col)), u = row - i, v = col - c, a = F.spot(i, c), b = F.spot(i + 1, c), d = F.spot(i, c + 1), e = F.spot(i + 1, c + 1), ka = (1 - u) * (1 - v), kb = u * (1 - v), kd = (1 - u) * v, ke = u * v;
      out.x = memo[a] * ka + memo[b] * kb + memo[d] * kd + memo[e] * ke; out.y = memo[a + 1] * ka + memo[b + 1] * kb + memo[d + 1] * kd + memo[e + 1] * ke; out.z = memo[a + 2] * ka + memo[b + 2] * kb + memo[d + 2] * kd + memo[e + 2] * ke; return out;
    } };
  return F;
}

// Where you sit or stand for that way: beside it, so near that the arm gets there and so far that nobody is inside the other.
// Everything counted from the creature (its nose is +z), `up`: how much higher it is than your feet. -> { x, z, yaw, arm, low, lean, turn, from, to, score }
const HIP = [0.445, 0.865], TORSO = 0.295;
export function seatOf(F, B, up, { sit = null } = {}) { return seat_(F, B, up, sit, 0.405, 0.35) || seat_(F, B, up, null, 0.47, 0.5) || seat_(F, B, up, null, 0.58, 0.9); }
function seat_(F, B, up, sit, LONG, tight) {
  const way = F.way, side = way.side, r = B.root, c = cos(r.rotation.y), s = sin(r.rotation.y), o = { x: 0, y: 0, z: 0 }, home = q => { const x = q.x - r.position.x, z = q.z - r.position.z; return [x * c - z * s, q.y - r.position.y + up, x * s + z * c]; }, pts = [], nor = [], mid = [0, 0, 0], step = max(1, Math.floor(way.n / 12)); F.read(B);
  for (let i = 0; i < way.n; i += step) { const p = home(F.at(i, 1, o)), a = home(F.at(i, 0, o)), b = home(F.at(i, 2, o)), e = home(F.at(max(0, i - 1), 1, o)), f = home(F.at(min(way.n - 1, i + 1), 1, o)), t = [f[0] - e[0], f[1] - e[1], f[2] - e[2]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], l = (hypot(...n) || 1) * way.sign; pts.push(p); nor.push([n[0] / l, n[1] / l, n[2] / l]); if (pts.length <= 8) for (let k = 0; k < 3; k++) mid[k] += p[k]; }
  const cnt = min(8, pts.length); for (let k = 0; k < 3; k++) mid[k] /= cnt; const skin = []; for (let v = 0; v < F.points; v += 3) skin.push(home(F.vertex(v, o)));
  let best = null; const e = new Float32Array(18);
  for (const psi of [-65, -45, -25, -8, 10, 28]) { const hx = cos(psi * D) * side, hz = -sin(psi * D), lx = -hz, lz = hx; // from the animal to you; your left
    for (const over of [-0.1, 0.02, 0.14]) { const mx = mid[0] + lx * over, mz = mid[2] + lz * over; e.fill(-9); for (const q of skin) { const x = q[0] - mx, z = q[2] - mz, a = x * lx + z * lz; if (abs(a) > 0.2) continue; const y = Math.floor(q[1] * 10); if (y >= 0 && y < 18) e[y] = max(e[y], x * hx + z * hz); }
      for (const low of sit === null ? [1, 0] : [sit]) for (const lean of [0, 0.15, 0.3, 0.45, 0.6]) { const H = HIP[1 - low], sl = sin(lean), cl = cos(lean), arm = -side, sy = H + TORSO * cl + 0.02, sf = TORSO * sl - 0.03 * low - sl * 0.1 + 0.035;
        for (let d = 0.16; d < 0.95; d += 0.04) {
          let hit = 0; for (let y = 0; y < 18; y++) { if (e[y] < -8) continue; const h = y * 0.1 + 0.05, front = h < H ? (low ? 0.13 : 0.12) : h < H + 0.62 ? 0.12 + (h - H) * sl / cl * (h < H + TORSO ? 1 : 0.9) - sl * 0.1 + (h > H + TORSO * cl ? 0.06 : 0) : -9; hit += max(0, e[y] + 0.015 + front - d); } if (hit > tight) continue;
          let sum = 0, run = 0, from = 0, a0 = -1, a1 = -1; for (let i = 0; i < pts.length; i++) { const p = pts[i], n = nor[i], wx = p[0] + n[0] * 0.03 - mx, wy = p[1] + n[1] * 0.03, wz = p[2] + n[2] * 0.03 - mz, df = d - (wx * hx + wz * hz) - sf, dl = wx * lx + wz * lz - arm * 0.12, dy = wy - sy, far = hypot(df, dl, dy), look = ((hx * df + lx * -dl) * n[0] - dy * n[1] + (hz * df + lz * -dl) * n[2]) / (far || 1); const ok = far < LONG && far > 0.15 && df > 0.02 && way.rough[min(way.n - 1, i * step)] < (tight > 0.8 ? 0.12 : 0.045); if (ok) { if (!run) from = i; run++; const w = run * (from < 3 ? 1.35 : 1) + clamp(look, -0.5, 0.6) * 0.8 - abs(far - 0.37) * 2.2; if (w > sum) { sum = w; a0 = from; a1 = i; } } else run = 0; }
          const score = sum - hit * 22 - lean * lean * 14 - max(0, 0.42 - d) * 6 - abs(over - 0.02) * 3 - abs(psi) * 0.012 - abs(sy - 0.2 - mid[1]) * 4 + (low && mid[1] < 0.72 ? 0.5 : 0) + (!low && mid[1] > 0.95 ? 0.7 : 0) - max(0, 0.17 - (way.far[min(way.n - 1, a1 * step)] - way.far[max(0, a0) * step]) * B.size) * 30; /* a stroke, not a pat */ if (a1 > a0 && (!best || score > best.score)) best = { x: mx + hx * d, z: mz + hz * d, yaw: atan2(-hx, -hz), arm, low, lean, from: a0 * step, to: min(way.n - 1, a1 * step), score, hit, side, psi, d };
        } } } }
  return best;
}
