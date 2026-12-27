// WOLKENTUIN: what is loose on somebody (folk.js leads them): long hair in two halves, and what is put away while somebody carries you (a sword, a helmet).
// The shapes stay as they are made (art/sky/tales3d.py). Once, when a pack is read, a few corners go to bones nobody used; nothing is made while it runs.
const { min, max, abs, sin, hypot, round, sqrt } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const LOOSE = {
  sable: { reach: 0.115, arms: { r: [[-0.15, 1.28, -0.06], [-0.225, 1.11, -0.10], [-0.33, 0.955, -0.11], [-0.40, 0.86, -0.10]] } },
  neris: { hair: 0.09 },
  una: { away: [['chest', 9]], tip: [0.21, 1.35, -0.12, 1.6] }, // the arrows; the quiver stays
  shuo: { reach: 0.15, arms: { r: [[-0.16, 1.36, -0.12], [-0.245, 1.08, -0.20], [-0.35, 0.955, -0.16], [-0.40, 0.85, -0.155]], l: [[0.16, 1.36, -0.05], [0.35, 1.15, 0.02], [0.32, 1.06, 0.16], [0.25, 1.02, 0.22]] },
    away: [['hips', 0.5], ['hal', 0.2]], tip: [0.31, 1.10, 0.09, 1.31] } };
// arms: where an arm really is (shoulder, elbow, wrist, fingers): these were made beside their bones, so a hand hung on the skirt. reach: a painted patch that lies this close to the arm is sleeve or hand; a cloak or an apron goes on further
// hair: how far the middle of each half is from the middle. away: the loose pieces on that bone that are at least so long; tip: small pieces beyond this x, y and z and below this y belong to the last of them (the end of a plume)
export const AWAY = ['x2', 'x1']; // the bones they go to, in that order

function sleeve(q, k, A, reach, I, put, w, read) { // everything of one arm to the bones of that arm
  const { P, v } = q, up = new Int32Array(v).map((_, i) => i), top = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, on = new Float32Array(v), off = new Float32Array(v), in_ = new Map(), B = ['ua', 'fa', 'ha', 'fi'].map(n => I[n + k]), m = k === 'l' ? 1 : -1;
  for (let i = 0; i < q.I.length; i += 3) { const a = top(q.I[i]); up[top(q.I[i + 1])] = a; up[top(q.I[i + 2])] = a; }
  const line = [0, 1, 2].map(j => { const a = A[j], d = [0, 1, 2].map(c => A[j + 1][c] - a[c]); return [...a, ...d, d[0] * d[0] + d[1] * d[1] + d[2] * d[2]]; });
  for (let i = 0; i < v; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let best = 81; for (let j = 0; j < 3; j++) { const l = line[j], t = clamp(((x - l[0]) * l[3] + (y - l[1]) * l[4] + (z - l[2]) * l[5]) / l[6], 0, 1), a = l[0] + l[3] * t - x, b = l[1] + l[4] * t - y, c = l[2] + l[5] * t - z, e = a * a + b * b + c * c; if (e < best) { best = e; on[i] = j + t; } } best = sqrt(best); off[i] = best; const g = top(i), o = in_.get(g) || [0, 0]; o[0] += best < reach; o[1]++; in_.set(g, o); }
  for (let i = 0; i < v; i++) { read(i); if (w[I.x1] || w[I.x2]) continue; const o = in_.get(top(i)), x = P[i * 3] * m; if (o[0] < o[1] * 0.8) { const strap = x > 0 && x < A[0][0] * m - 0.015 && P[i * 3 + 2] > -0.09 && w[B[0]], belly = x < A[0][0] * m + 0.05 && w[B[1]] + w[B[2]] + w[B[3]]; if (strap) { w[I.chest] += strap; w[B[0]] = 0; } if (belly) { w[I.hips] += belly; w[B[1]] = w[B[2]] = w[B[3]] = 0; } if (strap || belly) put(i); continue; } // the strap of an apron stays on the chest, a belt on the hips
    const t = on[i], keep = 1 - step(0, 0.4, t) * step(reach + 0.08, reach, off[i]), e = step(0.72, 1.28, t), h = step(1.86, 2.06, t), f = step(2.4, 3, t); let s = 0; for (let j = 0; j < w.length; j++) { if (j !== I.chest && j !== I.spine) w[j] = 0; s += w[j]; } for (let j = 0; j < w.length; j++) w[j] = s ? w[j] / s * keep : 0; if (!s) w[I.chest] = keep; [1 - e, e * (1 - h), h * (1 - f), h * f].forEach((x, j) => { w[B[j]] += x * (1 - keep); }); for (let j = 0; j < w.length; j++) w[j] *= 255; put(i); }
}

export function loosen(extras, parts) {
  const N = extras.bones?.human?.map(b => b[0]); if (!N) return; const I = Object.fromEntries(N.map((n, i) => [n, i]));
  for (const key in extras.folk) {
    const F = extras.folk[key], L = LOOSE[key]; if (!L) continue; const forms = [key, key + '~', key + '-'].map(k => parts[k]).filter(Boolean), R = F.rest;
    for (const q of forms) { const { P, J, W } = q, w = new Float64Array(N.length), n = P.length / 3;
      const read = i => { w.fill(0); for (let j = 0; j < 4; j++) w[J[i * 4 + j]] += W[i * 4 + j]; }, put = i => { // the four heaviest, together 255
        let sum = 0; const at = [0, 0, 0, 0], v = [0, 0, 0, 0]; for (let j = 0; j < 4; j++) { let b = 0; for (let k = 1; k < w.length; k++) if (w[k] > w[b]) b = k; at[j] = b; v[j] = w[b]; sum += w[b]; w[b] = 0; } let left = 255; for (let j = 3; j >= 0; j--) { const x = j ? round(v[j] / sum * 255) : left; left -= x; J[i * 4 + j] = x ? at[j] : 0; W[i * 4 + j] = x; } };
      if (L.hair) for (let i = 0; i < n; i++) { read(i); if (!(w[I.h2] + w[I.h3] + w[I.h4])) continue; const u = step(0.08, -0.08, P[i * 3]); for (let j = 0; j < 3; j++) { w[I.t1 + j] = w[I.h2 + j] * u; w[I.h2 + j] *= 1 - u; } put(i); }
      if (L.away) { // whole pieces that hang on one bone: they go to a bone nobody used, and that one can be small
        const up = new Map(), id = new Int32Array(n), to = []; for (let i = 0; i < n; i++) { const k = ((round(P[i * 3] * 2e3) + 8192) * 16384 + round(P[i * 3 + 1] * 2e3) + 8192) * 16384 + round(P[i * 3 + 2] * 2e3) + 8192; if (!up.has(k)) { up.set(k, to.length); to.push(to.length); } id[i] = up.get(k); }
        const top = a => { while (to[a] !== a) a = to[a] = to[to[a]]; return a; }; for (let i = 0; i < q.I.length; i += 3) { const a = top(id[q.I[i]]); to[top(id[q.I[i + 1]])] = a; to[top(id[q.I[i + 2]])] = a; }
        const box = new Map(); for (let i = 0; i < n; i++) { read(i); const k = top(id[i]), b = box.get(k) || { lo: [9, 9, 9], hi: [-9, -9, -9], bone: -1 }; for (let c = 0; c < 3; c++) { b.lo[c] = min(b.lo[c], P[i * 3 + c]); b.hi[c] = max(b.hi[c], P[i * 3 + c]); } let o = -1; for (let j = 0; j < 4; j++) if (w[J[i * 4 + j]] >= 250) o = J[i * 4 + j]; b.bone = b.bone === -1 || b.bone === o ? o < 0 ? -2 : o : -2; box.set(k, b); }
        const gone = b => L.away.findIndex(([n, far]) => b.bone === I[n] && max(...b.hi.map((v, c) => v - b.lo[c])) > far);
        for (let i = 0; i < n; i++) { const b = box.get(top(id[i])); const g = L.tip && [0, 1, 2].every(c => b.lo[c] > L.tip[c]) && b.hi[1] < L.tip[3] ? L.away.length - 1 : gone(b); if (g >= 0) { w.fill(0); w[I[AWAY[g]]] = 255; put(i); } } }
      for (const k in L.arms) sleeve(q, k, L.arms[k], L.reach, I, put, w, read);
    }
    for (const k in L.arms) { const A = L.arms[k], by = [0, 1, 2].map(c => A[2][c] - R[I['ha' + k]][c]); for (const n of ['pr' + k, 'sl' + k]) if (R[I[n]]) R[I[n]] = R[I[n]].map((v, c) => v + by[c]); ['ua', 'fa', 'ha', 'fi'].forEach((n, j) => { R[I[n + k]] = A[j].slice(); }); }
    if (L.hair) for (let j = 0; j < 3; j++) { const a = R[I.h2 + j]; R[I.t1 + j] = [a[0] - L.hair, a[1], a[2]]; R[I.h2 + j] = [a[0] + L.hair, a[1], a[2]]; }
  }
}

// ---------------------------------------------------------------- long hair: how far joint j of half s (0 her left, 1 her right) wants to go back and aside, on top of the wind of folk.js.
// Lying in somebody's arms it goes back over the arm first, then hangs, narrower towards the tips; walking it opens like a wave that runs down
const OVER = [0.62, 0.40, 0.02, -0.16], TRAIL = [0.55, 1.25, 1.2, 0.75], WIDE = [1, 0.9, 0.78, 0.68], OUT = [0, 0];
export function lock(P, j, s, drag, dside, turn, up) { // up: 0 on her own feet, 1 in somebody's arms
  const sp = hypot(P.vx, P.vz), v = min(1, sp / 3), beat = P.life * (3.2 + min(6, sp) * 1.15) - j * 0.95 - s * 0.7, own = P.life * 1.5 - j * 0.8 - s * 1.3, m = s ? -1 : 1, deep = 0.4 + j * 0.3;
  OUT[0] = OVER[j] * up + clamp(drag * TRAIL[j], -0.25, 0.8) + sin(beat) * 0.085 * v * deep + sin(own) * 0.026 * deep;
  OUT[1] = -dside * TRAIL[j] * (0.9 + up * 0.3) + turn * 0.6 * deep + sin(beat * 0.5 + 0.6) * 0.075 * v * deep + sin(own * 0.7 + 1) * 0.03 * deep + (j ? m * (0.03 * (1 - up) - 0.07 * up + 0.05 * v * (1 - up)) : 0);
  return OUT;
}
export const width = (j, up) => 1 + (WIDE[j] - 1) * up;
