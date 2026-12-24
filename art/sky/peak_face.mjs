// WOLKENTUIN, the mountain of the giants: how far the DRAWN rock really stands from the middle, for the rules (places/peak.js, the rock you bump into and
// slide down along). Rays from the middle of the mountain through the baked picture; per point the least of its neighbours, so a path never gets narrower.
//   node art/sky/peak_face.mjs          after every new art/sky/peak.py: writes web/sky/places/peak_face.js
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { R, M } from '../../web/sky/places/peak.js';

const WEB = new URL('../../web/sky/', import.meta.url), ME = process.argv[1] === fileURLToPath(import.meta.url), A = 180, STEP = 2, Y = 63, TAU = Math.PI * 2, S = 2;
const r = gunzipSync(readFileSync(new URL('assets/peak.pack', WEB))), n = r.readUInt32LE(12), J = JSON.parse(r.subarray(20, 20 + n)), B = r.subarray(28 + n), KIND = { 5122: ['getInt16', 2], 5123: ['getUint16', 2], 5125: ['getUint32', 4] };
const list = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], w = { SCALAR: 1, VEC3: 3 }[a.type], [get, size] = KIND[a.componentType], st = v.byteStride || w * size, d = new DataView(B.buffer, B.byteOffset + v.byteOffset + (a.byteOffset || 0)), o = new Float64Array(a.count * w); for (let k = 0; k < a.count; k++) for (let j = 0; j < w; j++) o[k * w + j] = d[get](k * st + j * size, true); return o; };
export const tris = match => { const T = []; for (const m of J.meshes) { const q = J.scenes[0].extras.place[m.name]; if (!q || !match.test(m.name)) continue; const V = list(m.primitives[0].attributes.POSITION), F = list(m.primitives[0].indices), at = i => [0, 1, 2].map(j => V[i * 3 + j] / 8192 * q[3] + q[j]); for (let i = 0; i < F.length; i += 3) { const a = at(F[i]), b = at(F[i + 1]), c = at(F[i + 2]); T.push([a, b.map((v, j) => v - a[j]), c.map((v, j) => v - a[j])]); } } return T; };
const T = tris(/^rock/), rows = new Map(); T.forEach((t, k) => { const y = [t[0][1], t[0][1] + t[1][1], t[0][1] + t[2][1]]; for (let j = Math.floor(Math.min(...y) / S); j <= Math.floor(Math.max(...y) / S); j++) (rows.get(j) || rows.set(j, []).get(j)).push(k); });
export const seenAt = (y, a) => { const dx = Math.sin(a), dz = Math.cos(a); let best = 99; for (const k of rows.get(Math.floor(y / S)) || []) { const [o, e, f] = T[k], px = -dz * f[1], py = dz * f[0] - dx * f[2], pz = dx * f[1], d = e[0] * px + e[1] * py + e[2] * pz; if (Math.abs(d) < 1e-12) continue; const sx = M[0] - o[0], sy = y - o[1], sz = M[1] - o[2], u = (sx * px + sy * py + sz * pz) / d; if (u < 0 || u > 1) continue; const qx = sy * e[2] - sz * e[1], qy = sz * e[0] - sx * e[2], qz = sx * e[1] - sy * e[0], v = (dx * qx + dz * qz) / d; if (v < 0 || u + v > 1) continue; const h = (f[0] * qx + f[1] * qy + f[2] * qz) / d; if (h > 0 && h < best) best = h; } return best; };
if (ME) {
  const fine = 3, up = 4, FA = A * fine, FY = Y * up, G = new Float32Array(FA * FY); for (let j = 0; j < FY; j++) for (let i = 0; i < FA; i++) { const y = 0.05 + j * STEP / up, a = i / FA * TAU, d = seenAt(y, a); G[j * FA + i] = d > 90 ? 9 : d - R(a, y); }
  let s = ''; for (let j = 0; j < Y; j++) for (let i = 0; i < A; i++) { let m = 9; for (let v = 0; v <= up; v++) for (let u = -fine; u <= fine; u++) m = Math.min(m, G[Math.min(FY - 1, j * up + v) * FA + (i * fine + u + FA) % FA]); s += String.fromCharCode(48 + Math.round((Math.max(-3, Math.min(3.3, m > 8 ? 0 : m)) + 3) * 10)); }
  writeFileSync(new URL('places/peak_face.js', WEB), `// made by art/sky/peak_face.mjs from the picture of the mountain: how much further out (or in) the drawn rock stands than R(a, y) of places/peak.js.\n// Rows of height (every ${STEP} m from 0), in each row ${A} directions, one sign each: 0.1 m, "0" = -3 m. Do not edit.\nexport const A = ${A}, Y = ${Y}, STEP = ${STEP};\nexport const FACE = ${JSON.stringify(s)};\n`);
  console.log('peak_face.js', s.length, 'signs');
}
