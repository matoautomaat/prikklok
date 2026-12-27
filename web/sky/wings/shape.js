// PRINCESS WINGS: the feathers, as numbers. Two wings of layered feathers on an arm with three joints, folded on the back or spread; everything between is
// one number, so they open like a bird's: the arm unfolds, the feathers fan out and grow. In the axes of the chest: +X its left, +Y up, +Z the way it faces.
//   const D = DRAWN.ice, F = feathers(D)   F: the rows of one wing     place(D, F, pose, fit, out)  -> 16 numbers a feather, left wing first, then the right one
//   pose { open 0..1.1, beat [left, right] radians (+ is down and to the front), tuck 0..1 (smaller still: a fight, a seat, a roll), sway }   fit { at: [x, y, z], size, fold }
const { sin, cos, min, max, PI } = Math, RAD = PI / 180, mix = (a, b, k) => a + (b - a) * k, clamp = k => max(0, min(1, k)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };

// arm: length and direction of its three bones, open and folded, degrees: 0 out to the side, 90 up, -90 down.
// rows: [how many, from, to (0 shoulder .. 3 end of the hand), direction there and there, length there and there, half the width, layer (how far back it lies), kind 0 long .. 1 small]
export const DRAWN = {
  ice: {
    arm: [[.30, 34, -62], [.44, 17, 83], [.27, -6, -84]], fold: .47,
    rows: [
      [9, 2.02, 2.98, -70, 2, .74, .80, .064, 0, 0], // the long ones of the hand
      [8, 1.04, 2.0, -99, -73, .52, .70, .066, .004, .1], // along the forearm
      [4, .15, .95, -118, -102, .30, .48, .060, .008, .2], // at the shoulder
      [13, .25, 2.96, -108, -8, .27, .40, .050, .016, .5], // a second layer over them
      [13, .15, 2.92, -104, -10, .15, .23, .040, .025, .75], // and a third
      [12, .05, 2.95, -88, 4, .085, .12, .030, .033, 1], // scales on the arm itself
    ],
  },
};
export function feathers(D) {
  const L = []; D.rows.forEach(([n, a, b, d0, d1, l0, l1, w, z, kind], r) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0, seed = (sin((r * 17 + i) * 12.9898) * 43758.5453) % 1;
    L.push({ at: mix(a, b, k), dir: mix(d0, d1, r ? k : k ** .92), len: mix(l0, l1, sin(k * PI * .72)) * (1 + .05 * seed), wide: w * (r ? 1 : 1 - .22 * k), z: z + i * .0016, kind, k, seed: Math.abs(seed), late: a / 3 * .3 + k * .42 }); } }); return L;
}
const J = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], A = [0, 0, 0], B = [0, 0, 0];
export const spread = (D, open) => { const s = D.fold; return s + (1 - s) * soft(open); };
export function place(D, F, pose, fit, out, tips) {
  const { open, beat, tuck = 0, sway = 0 } = pose, over = open > 1 ? (open - 1) * .5 : 0, o = soft(open), small = 1 - .34 * tuck * (1 - o), size = (fit.size ?? 1) * small, away = 1 - o; let j = 0;
  for (let side = 0; side < 2; side++) {
    const s = side ? -1 : 1, flap = beat[side], long = spread(D, open) * size;
    J[0][0] = fit.at[0] * (1 - .25 * away); J[0][1] = fit.at[1]; J[0][2] = fit.at[2];
    for (let i = 0; i < 3; i++) { const [l, a, b] = D.arm[i], th = mix(b, a, soft(clamp(open * 1.25 - i * .12))) * RAD, f = B[i] = flap * [.72, 1, 1.22][i] * o + over * .2; A[i] = th;
      J[i + 1][0] = J[i][0] + cos(th) * cos(f) * l * long; J[i + 1][1] = J[i][1] + sin(th) * l * long; J[i + 1][2] = J[i][2] + cos(th) * sin(f) * l * long - away * .012; }
    let far = -1;
    for (const q of F) {
      const n = min(2, q.at | 0), u = q.at - n, g = soft(clamp(open * 1.5 - q.late)), f = B[n] * (1 + .12 * (q.at - 1.5)) - .05 * flap * q.k;
      const th = mix(-90 - 7 * (q.k - .5) + (q.at - 1.5) * 3 + fit.fold * 0, q.dir + over * 24 * (q.at / 3), g) * RAD + sway * (.4 + q.k) * o, len = q.len * size * mix(D.fold * mix(1, .8, q.kind), 1, g), wide = q.wide * size * mix(.72, 1, g);
      const X = J[n][0] + (J[n + 1][0] - J[n][0]) * u, Y = J[n][1] + (J[n + 1][1] - J[n][1]) * u, Z = J[n][2] + (J[n + 1][2] - J[n][2]) * u - q.z * mix(.8, 1, g) * (.6 + .4 * size) - away * q.k * .006;
      // along the feather, away from the back (the side you see), and across; folded they lean against the back
      const lean = away * (fit.fold || 0), dx = cos(th) * cos(f), dy = sin(th), dz = cos(th) * sin(f) - lean, dl = 1 / Math.hypot(dx, dy, dz), yx = dx * dl, yy = dy * dl, yz = dz * dl;
      let zx = sin(f) + .16 * sin(th), zy = -.16 * cos(th), zz = -cos(f); const d = zx * yx + zy * yy + zz * yz; zx -= d * yx; zy -= d * yy; zz -= d * yz; const zl = 1 / Math.hypot(zx, zy, zz); zx *= zl; zy *= zl; zz *= zl;
      let xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx; // the right wing is the mirror of it: across turns round once more, so nothing is inside out
      out[j] = xx * wide * s * s; out[j + 1] = xy * wide * s; out[j + 2] = xz * wide * s; out[j + 3] = 0; out[j + 4] = yx * len * s; out[j + 5] = yy * len; out[j + 6] = yz * len; out[j + 7] = 0; out[j + 8] = zx * s * wide; out[j + 9] = zy * wide; out[j + 10] = zz * wide; out[j + 11] = 0; out[j + 12] = X * s; out[j + 13] = Y; out[j + 14] = Z; out[j + 15] = 1;
      if (tips && q.kind === 0) { const e = X + yx * len; if (e > far) { far = e; const t = tips[side]; t[0] = e * s; t[1] = Y + yy * len; t[2] = Z + yz * len; } }
      j += 16;
    }
  }
  return out;
}
// one feather, one metre long and one wide to each side: an outline that ends in a point, a quill that stands up, both sides a little hollow. -> { position, normal, uv, index }
export function blade(rows = 7) {
  const P = [], U = [], I = [], half = u => (u < .1 ? .16 + u * 5.2 : 1) * (u < .1 ? 1 : min(1, .68 + (u - .1) * 1.5)) * Math.sqrt(max(0, 1 - max(0, (u - .46) / .54) ** 1.7)); 
  for (let i = 0; i <= rows; i++) { const u = i === rows ? 1 : (i / rows) ** 1.05, w = i === rows ? 0 : half(u), bend = -.75 * u * u; for (const v of [-1, 0, 1]) { P.push(v * w, u, bend + (v ? 0 : .30 * (1 - u) + .06)); U.push(v, u); } }
  for (let i = 0; i < rows; i++) for (let c = 0; c < 2; c++) { const a = i * 3 + c, b = a + 1, e = a + 3, d = e + 1; if (i < rows - 1) I.push(a, b, d, a, d, e); else I.push(a, b, 3 * rows + 1); }
  return { P, U, I };
}
