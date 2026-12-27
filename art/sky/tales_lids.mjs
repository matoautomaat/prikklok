// The shape of a fuller lid for a painted face with long eye corners: node art/sky/tales_lids.mjs  ->  web/sky/echo/tales/lids.js (numbers only, so that a phone has nothing to work out)
// It lies on her own skin, close, also seen from the side; the corners are round, it ends where the face ends, and nothing of the eye comes through. Its picture: tales_lids.py (the same three sizes).
import fs from 'node:fs'; import zlib from 'node:zlib';
const SIZE = { shuo: [1.10, 1.20, 1.18], una: [1.10, 1.20, 1.18] }, HUG = 0.0009, at = f => new URL(`../../web/sky/${f}`, import.meta.url), { abs, min, max } = Math; // half its width, upper and lower edge, in half sizes of the first lid
function sheet({ P, I, C }, l, [wide, up, down]) { // -> its box and six rows of seven points
  const e = [9, -9, 9, -9, 9], own = new Set(l), face = i => !own.has(i) && abs(C[i * 4 + 3] - 153) < 6, T = []; for (const i of l) { e[0] = min(e[0], P[i * 3]); e[1] = max(e[1], P[i * 3]); e[2] = min(e[2], P[i * 3 + 1]); e[3] = max(e[3], P[i * 3 + 1]); e[4] = min(e[4], P[i * 3 + 2]); }
  const cx = (e[0] + e[1]) / 2, cy = (e[2] + e[3]) / 2, w = (e[1] - e[0]) / 2, h = (e[3] - e[2]) / 2, V = [], v = (c, r) => V[r * 7 + c];
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]); if (d > 1e-12 && !own.has(I[i]) && abs(P[a] - cx) < w * 2.5 && abs(P[a + 1] - cy) < h * 3 && P[a + 2] > e[4] - 0.04 && [I[i], I[i + 1], I[i + 2]].some(face)) T.push([a, b, c, d]); } // skin, and the pieces of the eye that join it, but no hair
  const skin = (x, y) => { let z = -9; for (const [a, b, c, d] of T) { const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, t = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d; const n = u * P[a + 2] + t * P[b + 2] + (1 - u - t) * P[c + 2]; if (u >= -0.01 && t >= -0.01 && u + t <= 1.01) z = max(z, n); } return z; };
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const end = c % 6 ? (c === 1 || c === 5 ? 0.96 : 1) : 0.8; let x = cx + w * wide * (c / 3 - 1), y = cy + h * (up - (up + down) * r / 5) * end, z = skin(x, y); for (let k = 0; k < 12 && z < e[4] - 0.024; k++) { x += (cx - x) * 0.03; z = skin(x, y); } V.push([x, y, (z > -9 ? z : e[4]) + HUG]); }
  const n = 14, under = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) for (const M of [v(c, r + 1), v(c + 1, r)]) { const A = v(c, r), B = v(c + 1, r + 1); for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) { const p = a / n, q = b / n, t = 1 - p - q, z = skin(A[0] * p + B[0] * q + M[0] * t, A[1] * p + B[1] * q + M[1] * t); if (z > -9) under.push([A, B, M, p, q, t, z]); } }
  for (let k = 0; k < 60; k++) for (const [A, B, M, p, q, t, z] of under) { const d = z + HUG * 0.6 - (A[2] * p + B[2] * q + M[2] * t); if (d > 0 && d < 0.012) { const s = p * p + q * q + t * t; A[2] += d * p / s; B[2] += d * q / s; M[2] += d * t / s; } }
  return [[cx - w * wide, cx + w * wide, cy - h * down, cy + h * up], ...V].map(p => p.map(x => Math.round(x * 1e4)));
}
if (!fs.existsSync(at('echo/tales/lids.js'))) fs.writeFileSync(at('echo/tales/lids.js'), 'export const FULL = {}; export const fuller = () => null;\n'); // the reader of the packs asks for it
const { read } = await import('../../web/sky/echo/folk_draw.js'); let out = '';
for (const w in SIZE) { let b = fs.readFileSync(at(`assets/tales_${w}.pack`)); if (b[0] === 0x1f) b = zlib.gunzipSync(b); const { parts, extras } = read(new Uint8Array(b)), q = parts[w], lid = extras.bones.human.findIndex(b => b[0] === 'eyes'), mid = extras.folk[w].rest[lid][0], eyes = [[], []];
  for (let i = 0; i < q.v; i++) if (q.J[i * 4] === lid) eyes[q.P[i * 3] > mid ? 0 : 1].push(i); out += `  ${w}: [${eyes.map(l => `[${sheet(q, l, SIZE[w]).flat()}]`).join(',\n    ')}],\n`; }
fs.writeFileSync(at('echo/tales/lids.js'), `// Made by art/sky/tales_lids.mjs, do not write here: fuller lids for the faces with long eye corners, her left eye and her right eye. In tenths of a millimetre: the box of the picture, then six rows of seven points.
export const FULL = {
${out}};
const row = n => (n < 14 ? (n < 2 ? n : 1 - n % 2) : n < 35 ? Math.floor(n / 7) : (n < 37 ? n - 35 : n % 2) + 4), col = n => (n < 14 ? n >> 1 : n < 35 ? n % 7 : (n - 35) >> 1); // as tales3d.py made them: the lid in five rows, the lashes in two
export function fuller({ P }, l, S) { if (l.length !== 49) return null; l.forEach((i, n) => { for (let j = 0; j < 3; j++) P[i * 3 + j] = S[4 + (row(n) * 7 + col(n)) * 3 + j] / 1e4; }); return S.slice(0, 4).map(x => x / 1e4); } // -> the box
`);
