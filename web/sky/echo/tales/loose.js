// WOLKENTUIN: what is loose on somebody (folk.js leads them): the corners of a painted mouth, long hair in two halves, the hem of a coat, a sword that is put away.
// The shapes stay as they are made (art/sky/tales3d.py). Once, when a pack is read, a few corners go to bones nobody used; nothing is made while it runs.
const { min, max, abs, sin, hypot, round } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const LOOSE = { neris: { hair: 0.09 }, shuo: { hem: 0.40, sword: 0.5 } }; // hair: how far the middle of each half is from the middle; hem: where the coat bends over the knee, under the hips; sword: at least so long

export function loosen(extras, parts) {
  const N = extras.bones?.human?.map(b => b[0]); if (!N) return; const I = Object.fromEntries(N.map((n, i) => [n, i]));
  for (const key in extras.folk) {
    const F = extras.folk[key], L = LOOSE[key]; if (!F.lids) continue; const forms = [key, key + '~', key + '-'].map(k => parts[k]).filter(Boolean), R = F.rest;
    for (const q of forms) { const { P, J, W } = q, w = new Float64Array(N.length), n = P.length / 3;
      const read = i => { w.fill(0); for (let j = 0; j < 4; j++) w[J[i * 4 + j]] += W[i * 4 + j]; }, put = i => { // the four heaviest, together 255
        let sum = 0; const at = [0, 0, 0, 0], v = [0, 0, 0, 0]; for (let j = 0; j < 4; j++) { let b = 0; for (let k = 1; k < w.length; k++) if (w[k] > w[b]) b = k; at[j] = b; v[j] = w[b]; sum += w[b]; w[b] = 0; } let left = 255; for (let j = 3; j >= 0; j--) { const x = j ? round(v[j] / sum * 255) : left; left -= x; J[i * 4 + j] = x ? at[j] : 0; W[i * 4 + j] = x; } };
      const m = R[I.smile]; for (let i = 0; i < n; i++) { const dx = abs(P[i * 3] - m[0]), dy = P[i * 3 + 1] - m[1], z = P[i * 3 + 2]; if (dx > 0.045 || abs(dy) > 0.03 || z < m[2] - 0.05) continue; read(i); if (w[I.head] < 250) continue; const u = step(0.003, 0.017, dx) * step(0.045, 0.022, dx) * step(0.03, 0.006, abs(dy)); if (u < 0.02) continue; w[I.smile] = w[I.head] * u; w[I.head] *= 1 - u; put(i); }
      if (L?.hair) for (let i = 0; i < n; i++) { read(i); if (!(w[I.h2] + w[I.h3] + w[I.h4])) continue; const u = step(0.08, -0.08, P[i * 3]); for (let j = 0; j < 3; j++) { w[I.t1 + j] = w[I.h2 + j] * u; w[I.h2 + j] *= 1 - u; } put(i); }
      if (L?.hem) { const y = R[0][1] - L.hem; for (let i = 0; i < n; i++) { read(i); if (!w[I.skf]) continue; const u = step(y + 0.06, y - 0.06, P[i * 3 + 1]); if (!u) continue; w[I.t1] = w[I.skf] * u; w[I.skf] *= 1 - u; put(i); } }
      if (L?.sword) { // the piece that hangs on the hips and is longer than anything else there
        const up = new Map(), id = new Int32Array(n), to = []; for (let i = 0; i < n; i++) { const k = round(P[i * 3] * 2e3) + '|' + round(P[i * 3 + 1] * 2e3) + '|' + round(P[i * 3 + 2] * 2e3); if (!up.has(k)) { up.set(k, to.length); to.push(to.length); } id[i] = up.get(k); }
        const top = a => { while (to[a] !== a) a = to[a] = to[to[a]]; return a; }; for (let i = 0; i < q.I.length; i += 3) { const a = top(id[q.I[i]]); to[top(id[q.I[i + 1]])] = a; to[top(id[q.I[i + 2]])] = a; }
        const box = new Map(); for (let i = 0; i < n; i++) { read(i); const k = top(id[i]), b = box.get(k) || [9, -9, true]; const z = P[i * 3 + 2]; b[0] = min(b[0], z); b[1] = max(b[1], z); if (w[0] < 250) b[2] = false; box.set(k, b); }
        for (let i = 0; i < n; i++) { const b = box.get(top(id[i])); if (b[2] && b[1] - b[0] > L.sword) { w.fill(0); w[I.x2] = 255; put(i); } } }
    }
    if (L?.hair) for (let j = 0; j < 3; j++) { const a = R[I.h2 + j]; R[I.t1 + j] = [a[0] - L.hair, a[1], a[2]]; R[I.h2 + j] = [a[0] + L.hair, a[1], a[2]]; }
    if (L?.hem) R[I.t1] = [R[I.skf][0], R[0][1] - L.hem, R[I.skf][2]];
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
