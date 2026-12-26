// ECHO ISLES, your own hero: the build of the body and the bones of the face. Four builds with the same height, the same bones, hands and feet: only what is between gets wider or slimmer,
// measured from the bone it hangs on. So a weapon lies in the hand as before and nobody is easier to hit. No screen here: the tests measure it.
const { max, min, abs, hypot } = Math, smooth = (a, b, x) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// how much wider: the chest [sideways, deep], the waist, the hips, the upper arm, the fore-arm, the thigh, the shin
export const BUILDS = [
  { chest: [0.91, 0.90], waist: [0.86, 0.88], hips: [0.91, 0.92], arm: 0.84, fore: 0.88, thigh: 0.88, shin: 0.90 }, // lean
  { chest: [1.18, 1.14], waist: [1.18, 1.14], hips: [1.08, 1.08], arm: 1.30, fore: 1.22, thigh: 1.14, shin: 1.10 }, // broad
  { chest: [1.12, 1.08], waist: [0.96, 0.98], hips: [1.00, 1.02], arm: 1.20, fore: 1.12, thigh: 1.12, shin: 1.08 }, // athletic
  { chest: [1.14, 1.20], waist: [1.30, 1.34], hips: [1.24, 1.24], arm: 1.28, fore: 1.16, thigh: 1.24, shin: 1.14 }, // full
];
const LIMB = { upperarm: ['forearm', 'arm'], forearm: ['hand', 'fore'], thigh: ['shin', 'thigh'], shin: ['foot', 'shin'] }, STILL = /^(hand|fingers|thumb|foot|toe|neck|head)/;

// bones: [name, parent, x, y, z][]; g: { position, skinIndex, skinWeight } with getX.. ; -> new places
export function buildBody(g, bones, build) {
  const B = BUILDS[build] || BUILDS[0], p = g.position, sj = g.skinIndex, sw = g.skinWeight, out = new Float32Array(p.count * 3), at = Object.fromEntries(bones.map(b => [b[0], b.slice(2)])), whose = bones.map((b, i) => { let k = i; while (/^x_/.test(bones[k][0]) && bones[k][1] >= 0) k = bones[k][1]; return bones[k][0]; }); // what hangs on a bone goes with it
  const place = (n, x, y, z) => {
    if (STILL.test(n)) return [x, y, z]; const m = /^(\w+?)_([lr])$/.exec(n), L = m && LIMB[m[1]];
    if (L) { const a = at[n], b = at[`${L[0]}_${m[2]}`], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l, end = L[1] === 'fore' ? smooth(1, 0.75, t) : L[1] === 'shin' ? smooth(1, 0.7, t) : 1, k = 1 + (B[L[1]] - 1) * end, c = min(1.15, max(-0.2, t)); return [0, 1, 2].map(i => { const o = a[i] + d[i] * c; return o + ([x, y, z][i] - o) * k; }); }
    const neck = smooth(1.20, 1.15, y) + smooth(0.06, 0.12, abs(x)) * (1 - smooth(1.20, 1.15, y)), up = smooth(0.94, 1.08, y), low = smooth(0.94, 0.86, y), S = [0, 1].map(i => 1 + ((B.waist[i] + (B.chest[i] - B.waist[i]) * up + (B.hips[i] - B.waist[i]) * low) - 1) * neck), foot = smooth(0.12, 0.5, y); return [x * (1 + (S[0] - 1) * foot), y, z * (1 + (S[1] - 1) * foot)]; // a long hem ends where it ended
  };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let X = 0, Y = 0, Z = 0, s = 0; for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (!w) continue; const q = place(whose[sj.getComponent(i, j)] || 'hips', x, y, z); X += q[0] * w; Y += q[1] * w; Z += q[2] * w; s += w; } if (!s) { X = x; Y = y; Z = z; s = 1; } out[i * 3] = X / s; out[i * 3 + 1] = Y / s; out[i * 3 + 2] = Z / s; }
  return out;
}

// the nose [out, wide], the jaw [wide, chin out]: small and bounded, and the neck does not know of it
export const NOSE = [[0, 1], [-0.34, 0.86], [0.22, 1.18]], JAW = [[1, 0], [0.90, 0.001], [1.10, 0.003]];
export function buildFace(p, nose, jaw) {
  const out = new Float32Array(p.count * 3), [no, nw] = NOSE[nose] || NOSE[0], [jw, jo] = JAW[jaw] || JAW[0];
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const up = smooth(1.405, 1.455, y), rx = x / 0.093, ry = (y - 1.40) / 0.149, rz = z > 0 ? z / 0.122 : z / 0.104, r = hypot(rx, ry, rz); if (up && r < 1 && r > 0.3) { const k = 1 + (1 / r - 1) * up; x *= k; y = 1.40 + (y - 1.40) * k; z *= k; } // a round skull: the first one always had a full head of hair over it
    const n = smooth(0.030, 0.012, abs(x)) * smooth(1.318, 1.336, y) * smooth(1.40, 1.36, y) * smooth(0.112, 0.120, z); z += (z - 0.114) * no * n; x *= 1 + (nw - 1) * n; const j = smooth(1.375, 1.29, y) * smooth(-0.01, 0.05, z) * smooth(1.235, 1.262, y); x *= 1 + (jw - 1) * j; z += jo * j; out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z; }
  return out;
}
