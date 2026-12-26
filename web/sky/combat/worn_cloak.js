// WORN: the cloak. Its cloth is part of the one shape of view_worn.js (no call more): 25 small joints of its own, in five strings that
// hang from the shoulders, carry it. They swing with your steps, your turns and the wind of your own blow (you.whip), and nothing of them comes through you:
// seen from behind, the cloth always lies outside the back, the legs, the arms and a scabbard. A shield or a big weapon on the back holds it flat underneath.
//   cloak(F, B, k, over)  its triangles in the forge of worn_shapes.js; gives the rig: { from, rest, len, over, lie }
//   hang(you, rig)        { bones, inverses, step(dt), again() }
// The rules of who shows what stand in echo/helm.js. The shapes are all our own: leaf, wave, clouds, ice, night sky, flames, moon.
import { Bone, Matrix4, Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, PI, min, max, abs, hypot, exp, sqrt, floor } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k;
export const STRINGS = 5, KNOTS = 5, JOINTS = STRINGS * KNOTS, ACROSS = 14, DOWN = 7, SPAN = 1.3; // SPAN: how far round the shoulders the cloth hangs, radians from the middle of the back

// len: from the shoulders down, metres. wide: how much wider below than above. hem(u): how much longer there, a share of the whole (u: -1 right .. 1 left).
// ink(i, j, L): the colour of a piece. pleat: how deep the folds are
const dark = (c, m) => c.map(v => v * m);
export const CLOAKS = {
  0: { len: 0.60, wide: 1.32, pleat: 0.010, hem: (u, i) => (i % 2 ? 0.10 : -0.05), ink: (i, j, L) => (j === 6 ? L.dark : j % 2 ? L.main : dark(L.main, 0.80)) }, // three rows of bamboo leaves
  1: { len: 0.66, wide: 1.40, pleat: 0.013, hem: (u, i) => -0.05 * abs(((i + 2) % 4) - 2), ink: (i, j, L) => (j === 6 ? L.edge : j === 4 ? dark(L.edge, 0.86) : j > 4 ? L.dark : L.main) }, // coral with two lines of foam
  2: { len: 0.80, wide: 1.22, pleat: 0.008, hem: () => 0, ink: (i, j, L) => (i === 0 || i === ACROSS - 1 || j === 6 ? L.edge : i === 6 || i === 7 ? dark(L.gem, 0.72) : L.main) }, // jade, straight, with a gold border and a light band down the middle
  3: { len: 0.74, wide: 1.30, pleat: 0.018, hem: (u, i) => [0.14, 0.02, -0.06][i % 4 === 0 ? 0 : i % 2 ? 1 : 2], ink: (i, j, L) => (j === 6 ? L.edge : i % 4 === 0 || i % 4 === 3 ? dark(L.edge, 0.86) : j > 3 ? L.main : dark(L.main, 0.80)) }, // long shards of ice
  4: { len: 0.84, wide: 1.30, pleat: 0.012, hem: u => 0.06 - 0.10 * u * u, ink: (i, j, L) => (j === 6 ? L.edge : j > 3 ? L.main : dark(L.main, 0.68)),
    sign: put => { for (const [u, v, r] of [[0.05, 0.30, 0.050], [-0.55, 0.20, 0.022], [0.62, 0.42, 0.026], [-0.35, 0.52, 0.030], [0.30, 0.62, 0.024], [-0.72, 0.70, 0.022], [0.75, 0.74, 0.030], [-0.05, 0.78, 0.022]]) for (let i = 0; i < 4; i++) { const a = i * PI / 2, q = a + PI / 4; put([u, v, 0, 0], [u, v, sin(a - PI / 4) * r * 0.42, cos(a - PI / 4) * r * 0.42], [u, v, sin(a) * r, cos(a) * r * 1.3]); put([u, v, 0, 0], [u, v, sin(a) * r, cos(a) * r * 1.3], [u, v, sin(q) * r * 0.42, cos(q) * r * 0.42]); } } }, // the night sky, stars in it
  5: { len: 0.82, wide: 1.36, pleat: 0.014, hem: (u, i) => [0.16, 0, 0.08, -0.04][i % 4], ink: (i, j, L) => (j === 6 ? L.edge : j === 5 && i % 2 ? dark(L.edge, 0.85) : j > 3 ? L.main : dark(L.dark, 1.15)) }, // tongues of fire
  6: { len: 0.88, wide: 1.26, pleat: 0.010, hem: u => 0.16 * abs(u) - 0.12, ink: (i, j, L) => (j === 6 ? L.edge : j > 3 ? L.dark : dark(L.dark, 1.35)),
    sign: put => { const n = 10, P = Array.from({ length: n + 1 }, (_, i) => { const a = 0.75 + i / n * (2 * PI - 1.5), w = sin(i / n * PI) * 0.055; return [[0, 0.36, sin(a) * 0.105, cos(a) * 0.105], [0, 0.36, sin(a) * (0.105 - w), cos(a) * (0.105 - w)]]; }); for (let i = 0; i < n; i++) { put(P[i][0], P[i + 1][0], P[i][1]); put(P[i][1], P[i + 1][0], P[i + 1][1]); } } }, // two long points, a crescent moon on the back
};

// ------------------------------------------------------------------ the shape
export function cloak(F, B, k, L, over = 0) { // over: what is worn under it, metres
  const D = CLOAKS[k], pad = 0.018 + over, chest = B.no.chest, on = [[chest, 1]];
  // a ring round the shoulders at angle a (0: the middle of the back, + to the left): q 0 at the neck, 1 on the shoulder
  const ring = (a, q) => { const s = sin(a), c = cos(a), back = c > 0, x = s * mix(0.070, 0.168, q), side = abs(s) ** 3, y = mix(1.226, back ? 1.150 : 1.135, q) + side * mix(-0.004, 0.062, q); return [x, y + pad * side, back ? -(max(0.062, B.behind(x, y)) + pad) * min(1, c * 1.7) : (max(0.052, B.before(x, y)) + pad) * min(1, -c * 1.4)]; };
  const top = [0, 0.5, 1].map(q => Array.from({ length: 19 }, (_, i) => ring((i - 9) / 9 * 2.86, q * (abs(i - 9) > 7 ? 0.72 : 1)))); F.grid(top, (i, j) => (j ? L.edge : L.dark), on);
  const c = ring(PI, 0.6); F.gem([0, c[1] - 0.004, max(top[1][0][2], c[2]) + 0.012], 0.024, 0.016, L.gem, on, [0, 0, 1]);
  // the strings, as they hang when nothing moves
  const from = Object.keys(B.no).length, rest = [], root = s => ring((s / (STRINGS - 1) * 2 - 1) * SPAN, 0.94), len = D.len; for (let s = 0; s < STRINGS; s++) { const r = root(s); for (let n = 0; n < KNOTS; n++) { const v = n / (KNOTS - 1); rest.push([r[0] * mix(1, D.wide, v), r[1] - v * len, r[2] - 0.05 * v]); } }
  const at = (u, v) => { const s = clamp((u + 1) / 2 * (STRINGS - 1), 0, STRINGS - 1 - 1e-6), n = min(v * (KNOTS - 1), KNOTS - 1), i = floor(s), j = min(floor(n), KNOTS - 2), a = s - i, b = n - j, W = [[i, j, (1 - a) * (1 - b)], [i + 1, j, a * (1 - b)], [i, j + 1, (1 - a) * b], [i + 1, j + 1, a * b]], p = [0, 0, 0]; for (const [x, y, w] of W) for (let q = 0; q < 3; q++) p[q] += rest[x * KNOTS + y][q] * w; if (v > 1) p[1] -= (v - 1) * len; return { p, w: W.filter(w => w[2] > 1e-6).map(([x, y, w]) => [from + x * KNOTS + y, w]) }; };
  const tied = new Map(), rows = Array.from({ length: DOWN + 1 }, (_, j) => Array.from({ length: ACROSS + 1 }, (_, i) => { const u = i / ACROSS * 2 - 1, v = j / DOWN, q = at(u, v * (1 + D.hem(u, i) * v)); q.p[2] += (i % 2 ? -1 : 0.4) * D.pleat * (0.35 + v); tied.set(q.p, q.w); return q.p; }));
  F.grid(rows, (i, j) => D.ink(i, j, L), p => tied.get(p));
  // a sign on it, in one light colour. a corner: [u, v, metres aside, metres up]; it lies just over the folds
  const spot = ([u, v, x, y]) => { const w = mix(rest[KNOTS * 4][0], rest[KNOTS * 4 + KNOTS - 1][0], v), q = at(u + x / w, v - y / len); q.p[2] -= D.pleat * (0.35 + v) + 0.006; tied.set(q.p, q.w); return q.p; };
  D.sign?.((a, b, c) => F.tri(spot(a), spot(b), spot(c), L.gem, p => tied.get(p)));
  return { from, rest, len, over, lie: B.lie };
}

// ------------------------------------------------------------------ the cloth
const G = 9.8, FELT = 0.66; // how much of your own speed the cloth does not feel: enough to stream, not to stand on end
// [bone, bone, thick]: what it lies on. The rest comes from people.js (you.solid), measured on that body
const LIMBS = [['chest', 'spine', 0.098], ['spine', 'hips', 0.098], ['thigh_l', 'shin_l', 0.088], ['thigh_r', 'shin_r', 0.088], ['shin_l', 'foot_l', 0.07], ['shin_r', 'foot_r', 0.07], ['foot_l', 'toe_l', 0.052], ['foot_r', 'toe_r', 0.052], ['upperarm_l', 'forearm_l', 0.058], ['upperarm_r', 'forearm_r', 0.058], ['forearm_l', 'hand_l', 0.05], ['forearm_r', 'hand_r', 0.05]];
export function hang(you, rig) {
  const N = JOINTS, at = you.bones, bones = Array.from({ length: N }, () => { const b = new Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }), cur = new Float32Array(N * 3), was = new Float32Array(N * 3), drawn = new Float32Array(N * 3), seg = rig.len / (KNOTS - 1);
  const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), O = new Vector3(), p = new Vector3(), q = new Vector3(), M = new Matrix4(), I = new Matrix4(), last = new Vector3(), move = new Vector3(), solid = [], slope = new Float32Array(STRINGS), chestAt = you.skeleton.bones.indexOf(at.chest), wide = []; let fresh = true, held = 0, t = 0, now = 1; // now: how large it is at this moment
  for (let s = 0; s < STRINGS - 1; s++) for (let n = 0; n < KNOTS; n++) wide.push(hypot(...[0, 1, 2].map(i => rig.rest[(s + 1) * KNOTS + n][i] - rig.rest[s * KNOTS + n][i])));
  for (const [a, b, r] of LIMBS) if (at[a] && at[b]) solid.push({ a: at[a], b: at[b], r: r + 0.016 + (/chest|spine/.test(a) ? rig.over : 0), A: [0, 0, 0], B: [0, 0, 0] });
  for (const o of you.solid || []) if (/^[bchtuv]$/.test(o.k)) solid.push({ a: o.p, x: o.x, b: o.q, y: o.y, r: o.r + 0.016, A: [0, 0, 0], B: [0, 0, 0] });
  for (const k of ['x_k2', 'x_k3', 'x_k4', 'x_m2', 'x_m3', 'x_m4']) if (at[k]) solid.push({ a: at[k], x: new Vector3(), b: at[k], y: new Vector3(0, -0.17, 0), r: 0.036, A: [0, 0, 0], B: [0, 0, 0] }); // the back of a skirt, that a leg lifts
  // the back itself, as it is drawn: bars from side to side, every one on the bones that carry that height
  const rows = []; for (let y = at.x_m0 ? 0.34 : 0.67; y < 1.23; y += 0.065) { const k = y < 0.955 ? clamp((y - 0.90) / 0.07) : clamp((y - 1.02) / 0.07), pair = y < 0.96 ? ['hips', 'spine'] : ['spine', 'chest'], P = [-0.135, -0.045, 0.045, 0.135].map(x => [x, y, 0.045 - rig.lie(x, y) - rig.over]), o = { k, pair: pair.map(b => [at[b], you.skeleton.boneInverses[you.skeleton.bones.indexOf(at[b])]]), P, Q: P.map(() => [0, 0, 0]) }; rows.push(o); for (let i = 0; i < 3; i++) solid.push({ r: 0.068, A: o.Q[i], B: o.Q[i + 1] }); }
  const T = [new Matrix4(), new Matrix4()];
  // a joint at i turns with the piece of string round it; across: to the string beside it
  function frame(i, get, out, sx, sy) {
    const s = i / KNOTS | 0, n = i % KNOTS; get(s * KNOTS + max(0, n - 1), p); get(s * KNOTS + min(KNOTS - 1, n + 1), q); Y.copy(p).sub(q).normalize(); get(min(STRINGS - 1, s + 1) * KNOTS + n, p); get(max(0, s - 1) * KNOTS + n, q); X.copy(p).sub(q); X.addScaledVector(Y, -X.dot(Y)); if (X.lengthSq() < 1e-9) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); get(i, p); return out.makeBasis(X.multiplyScalar(sx), Y.multiplyScalar(sy), Z.multiplyScalar(sx)).setPosition(p);
  }
  const inverses = Array.from({ length: N }, (_, i) => frame(i, (j, v) => v.fromArray(rig.rest[j]), new Matrix4(), 1, 1).invert());
  const side = new Vector3(), up = new Vector3(), front = new Vector3();
  function body(size) { now = size; // the axes of the back, and everything it lies on in them
    O.setFromMatrixPosition(at.chest.matrixWorld); up.copy(O).sub(p.setFromMatrixPosition(at.hips.matrixWorld)).normalize(); side.setFromMatrixColumn(at.chest.matrixWorld, 0).add(p.setFromMatrixColumn(at.hips.matrixWorld, 0)); side.addScaledVector(up, -side.dot(up)).normalize(); front.crossVectors(side, up);
    const put = (v, o) => { v.sub(O); o[0] = v.dot(side); o[1] = v.dot(up); o[2] = v.dot(front); };
    for (const o of rows) { o.pair.forEach(([b, inv], i) => T[i].multiplyMatrices(b.matrixWorld, inv)); o.P.forEach((v, i) => { p.fromArray(v).applyMatrix4(T[0]); q.fromArray(v).applyMatrix4(T[1]); put(p.lerp(q, o.k), o.Q[i]); }); }
    for (const o of solid) { o.R = o.r * size; if (!o.a) continue; if (o.x) p.copy(o.x).applyMatrix4(o.a.matrixWorld); else p.setFromMatrixPosition(o.a.matrixWorld); put(p, o.A); if (o.y) p.copy(o.y).applyMatrix4(o.b.matrixWorld); else p.setFromMatrixPosition(o.b.matrixWorld); put(p, o.B); }
  }
  // how far back the body reaches at x, y; +: behind the chest. A soft edge, so that the cloth slides over a heel and does not jump
  function reach(x, y) {
    let d = -9; for (const { A, B, R } of solid) { const dx = B[0] - A[0], dy = B[1] - A[1], l = dx * dx + dy * dy, k = l > 1e-8 ? clamp(((x - A[0]) * dx + (y - A[1]) * dy) / l) : 0; for (const u of [k, A[2] < B[2] ? 0 : 1]) { const e = hypot(x - A[0] - dx * u, y - A[1] - dy * u), z = -(A[2] + (B[2] - A[2]) * u); if (e < R) d = max(d, z + sqrt(R * R - e * e)); else if (e < R + 0.07) { const w = (e - R) / 0.07; d = max(d, z - w * w * 0.16); } } } return d;
  }
  // the cloth is flat between its joints and a back is round: where it would cut through in between, the joints under it go further out
  // (only in what is drawn: the swing itself knows nothing of it). What hangs under a joint goes with it
  const out_ = (i, z) => { for (let n = i % KNOTS, j = i * 3; n < KNOTS; n++, j += 3) { drawn[j] -= front.x * z; drawn[j + 1] -= front.y * z; drawn[j + 2] -= front.z * z; } };
  function clear(load) {
    drawn.set(cur); for (let n = 1; n < KNOTS; n++) for (const b of n > 1 ? [0.5, 1] : [0.15, 0.4, 0.7, 1]) for (let s = 0; s < STRINGS - 1; s++) for (const a of [0, 0.5, 1]) {
      if (s && !a || n === 1 && b < 1 && (!s && !a || s === STRINGS - 2 && a === 1)) continue; const A = s * KNOTS + n - 1, W = [[A, (1 - a) * (1 - b)], [A + KNOTS, a * (1 - b)], [A + 1, (1 - a) * b], [A + KNOTS + 1, a * b]]; p.set(0, 0, 0); for (const [i, w] of W) p.addScaledVector(q.fromArray(drawn, i * 3), w); p.sub(O);
      const x = p.dot(side), y = p.dot(up); let d = reach(x, y) + (load && y > load.low * now && abs(x) < load.wide ? 0.004 : 0.012) * now + p.dot(front); if (d <= 0) continue;
      if (n === 1) { const go = min(d, 0.045 * now); d -= go; if (a < 1) out_(A, s ? go : go * 0.3); if (a > 0) out_(A + KNOTS, s < STRINGS - 2 ? go : go * 0.3); } // the outer corners stay on the shoulders
      const go = min(d / b, 0.08 * now); if (go > 0) { if (a < 1) out_(A + 1, go); if (a > 0) out_(A + KNOTS + 1, go); }
    }
  }
  function step(dt) {
    const C = at.chest.matrixWorld, size = you.skeleton.bones.length ? hypot(C.elements[0], C.elements[1], C.elements[2]) : 1, load = you.load, floor_ = you.root.position.y + (you.sat || 0.02); /* sat: cross-legged on an animal, so high is what you sit on (ride_sit.js) */ t += dt; M.copy(C).multiply(I.copy(you.skeleton.boneInverses[chestAt]));
    const L = (o, k) => { p.setFromMatrixPosition(at[o].matrixWorld); q.setFromMatrixPosition(at[k].matrixWorld); return q.sub(p).normalize(); }; body(size);
    const seat = min(L('thigh_l', 'shin_l').dot(front), L('thigh_r', 'shin_r').dot(front)) > 0.66 || you.sat > 0; held = fresh ? +seat : clamp(held + (seat ? 5 : -3) * dt); const short = 1 - 0.42 * held * held * (3 - 2 * held); // who sits or rides gathers it, so that it lies on no seat and in no animal
    const jump = fresh || last.distanceToSquared(you.root.position) > 9; move.copy(you.root.position).sub(last); last.copy(you.root.position);
    if (jump) { for (let i = 0; i < N; i++) { const s = (i / KNOTS | 0) * KNOTS, n = i % KNOTS; p.fromArray(rig.rest[s]).applyMatrix4(M); p.addScaledVector(up, -n * seg * size * short).addScaledVector(front, -0.012 * n); p.addScaledVector(side, (rig.rest[i][0] - rig.rest[s][0]) * size); p.toArray(cur, i * 3); p.toArray(was, i * 3); } fresh = false; }
    const parts = jump ? 6 : dt > 0.022 ? 2 : 1, h = jump ? 1 / 60 : dt / parts, W = you.whip?.k > 0.02 && !jump ? you.whip : null, fx = jump ? 0 : move.x * FELT / parts, fy = jump ? 0 : move.y * FELT / parts, fz = jump ? 0 : move.z * FELT / parts;
    for (let c = 0; c < parts && h > 0; c++) {
      const keep = exp(-h * 4.6), k = 1 - exp(-h * 60);
      for (let i = 0; i < N; i++) {
        const j = i * 3, n = i % KNOTS, s = i / KNOTS | 0; if (!n) { p.fromArray(rig.rest[i]).applyMatrix4(M).toArray(cur, j); continue; }
        const w = n / (KNOTS - 1), gust = (0.7 * sin(t * 1.7 + s * 0.5) + 0.5 * sin(t * 4.3 + s * 1.3 + n)) * w, f = [-front.x * gust * 1.1 + side.x * gust * 0.4, -G, -front.z * gust * 1.1 + side.z * gust * 0.4]; if (W) { f[0] += W.x * W.k * w * 40; f[1] += W.y * W.k * w * 40; f[2] += W.z * W.k * w * 40; }
        const far = rig.rest[i][0] - rig.rest[s * KNOTS][0], m = 1 - exp(-h * 11); // it keeps its width: a string hangs under its own place, not under the middle
        for (let x = 0; x < 3; x++) { const v = clamp((cur[j + x] - was[j + x]) * keep, -0.3, 0.3); was[j + x] = cur[j + x] + [fx, fy, fz][x]; cur[j + x] += v + [fx, fy, fz][x] + f[x] * h * h; } p.fromArray(cur, s * KNOTS * 3).sub(q.fromArray(cur, j)); const a = (p.dot(side) + far * size) * m; for (let x = 0; x < 3; x++) { const v = side.getComponent(x) * a; cur[j + x] += v; was[j + x] += v * 0.9; }
      }
      for (let pass = 0; pass < 3; pass++) {
        for (let s = 0; s < STRINGS - 1; s++) for (let n = 1; n < KNOTS; n++) { const a = (s * KNOTS + n) * 3, b = a + KNOTS * 3, w = wide[s * KNOTS + n] * size, dx = cur[b] - cur[a], dy = cur[b + 1] - cur[a + 1], dz = cur[b + 2] - cur[a + 2], l = hypot(dx, dy, dz) || 1e-6, to = clamp(l, w * 0.72, w * 1.12), e = (l - to) / l * 0.5; cur[a] += dx * e; cur[a + 1] += dy * e; cur[a + 2] += dz * e; cur[b] -= dx * e; cur[b + 1] -= dy * e; cur[b + 2] -= dz * e; }
        for (let s = 0; s < STRINGS; s++) for (let n = 1; n < KNOTS; n++) {
          const j = (s * KNOTS + n) * 3, i = j - 3, l0 = seg * size * short; q.set(cur[j] - cur[i], cur[j + 1] - cur[i + 1], cur[j + 2] - cur[i + 2]);
          // how it may bend: never up over the shoulders, not in a heap sideways, and never sharper than cloth folds
          const down = max(-q.dot(up), 0.22 * l0), out = (rig.rest[s * KNOTS + n][0] - rig.rest[s * KNOTS + n - 1][0]) / seg, turn = clamp(q.dot(side) / down, out - 0.45, out + 0.45), low_ = n > 1 ? slope[s] : 0.15, bend = clamp(-q.dot(front) / down, low_ - 0.75, low_ + 0.75); slope[s] = bend;
          q.copy(up).multiplyScalar(-1).addScaledVector(side, turn).addScaledVector(front, -bend).normalize().multiplyScalar(l0); p.set(cur[i], cur[i + 1], cur[i + 2]).add(q);
          q.copy(p).sub(O); const x = q.dot(side), y = q.dot(up), z = -q.dot(front), low = max(reach(x, y), -0.03 * now); let to = max(z, low); // behind everything of you, never in it
          if (load && y > load.low * size && abs(x) < load.wide) to = min(to, max(low, load.back * size)); if (to !== z) p.addScaledVector(front, (z - to) * (pass < 2 ? k : 1)); if (p.y < floor_) p.y = floor_;
          const ox = p.x - cur[j], oy = p.y - cur[j + 1], oz = p.z - cur[j + 2]; p.toArray(cur, j); was[j] += ox * 0.8; was[j + 1] += oy * 0.8; was[j + 2] += oz * 0.8; // what the body pushes away does not fly
        }
      }
    }
    clear(load);
    for (let i = 0; i < N; i++) frame(i, (j, v) => v.fromArray(drawn, j * 3), bones[i].matrixWorld, size, size * short);
  }
  return { bones, inverses, step, get cur() { return drawn; }, reach, again() { fresh = true; } };
}
