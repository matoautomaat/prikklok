// ECHO ISLES, the winter tale: the poor clothes over Eira. A wool shawl with a hood, a sackcloth dress, three patches and a rope with a cut link of chain.
// It is an own shape over her own bones; she herself is not touched (art/sky/snow/rags.py lets the cloth fall on her and makes the pack).
//   const C = createCover(K, figure)       there at once, the cloth comes a moment later (`await C.ready` -> did it?)
//   C.update(dt) every picture, after figure.update(dt)
//   C.shown(k)   0 away .. 1 there (as a fine net in between)
//   C.hood(k)    1 over her crown .. 0 it has slid back into her neck
//   C.fray(k)    0 whole .. 1 all of it has left: from the hem up, shoulders and chest last, every piece tears off, turns pale, is a small feather and goes up in a slow left turn
// All of it follows from her bones and these three numbers alone, never from the picture before, so a film can go back and forth.
// The cloth is three nets of knots (1,258 together). In every picture they go with her bones, then the threads pull each knot back to where it belongs and her own skin
// pushes it out: that is why an arm or a knee never comes through, and why a raised arm lifts the whole shawl and not one corner of it.
// K: { w, look, tier }. figure: createFigure of tales/figure.js; its P.row() gives where her bones are now.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { bytes, once } from '../../fetch.js';
import { NB, DATA } from '../folk_draw.js';

const URL_ = new URL('../../assets/snow_rags.pack', import.meta.url).href, { min, max, sin, cos, abs, PI, hypot, sqrt } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), soft = x => { x = clamp(x); return x * x * (3 - 2 * x); }, step = (a, b, x) => soft((x - a) / (b - a));
const HEAD = 3, CHEST = 2, HIPS = 0, LIFE = .40, BANDS = { wrap: [5, 4, 4], shawl: [4, 5], hood: [4, 5] }, WIDE = 3, FINE = 2; // a piece is three threads wide

// ------------------------------------------------------------------ the pack: columns of steps, then the picture
export async function openRags(raw) {
  const b = new Uint8Array(raw), d = new DataView(b.buffer, b.byteOffset); if (String.fromCharCode(...b.subarray(0, 4)) !== 'RAG2') throw new Error('rags: another kind of file');
  const n = d.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))), z = b.subarray(8 + n, 8 + n + H.body), web = b.subarray(8 + n + H.body, 8 + n + H.body + H.picture);
  const q = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(z), out = {}; let at = 0;
  for (const [name, rows, wide, size, signed] of H.parts) {
    const o = new (size === 2 ? Uint16Array : signed ? Int8Array : Uint8Array)(rows * wide);
    for (let j = 0; j < wide; j++) { let s = 0; for (let i = 0; i < rows; i++) { s += size === 2 ? q[at] | q[at + 1] << 8 : q[at]; at += size; o[i * wide + j] = s; } } out[name] = o;
  }
  for (const k of ['knots', 'down', 'own', 'rope']) { const s = out[k], p = out[k] = new Float32Array(s.length); for (let i = 0; i < s.length; i++) p[i] = H.lo[i % 3] + s[i] / 65535 * (H.hi[i % 3] - H.lo[i % 3]); }
  return { ...H, at: out, web };
}

// ------------------------------------------------------------------ how the cloth hangs: only numbers, no picture
export function weave(D) {
  const A = D.at, N = A.knots.length / 3, own = A.own.length / 3, R = new Float32Array(NB * 12), S = new Float32Array(NB * 12); // S: from standing to the bone; R: from standing to now
  for (let b = 0; b < NB; b++) { // the inside out of a 3 x 4
    const s = D.stand, o = b * 12, [a, c, d, e, f, g, h, i, j] = [s[o], s[o + 3], s[o + 6], s[o + 1], s[o + 4], s[o + 7], s[o + 2], s[o + 5], s[o + 8]], t = [s[o + 9], s[o + 10], s[o + 11]], det = a * (f * j - g * i) - c * (e * j - g * h) + d * (e * i - f * h);
    const m = [f * j - g * i, d * i - c * j, c * g - d * f, g * h - e * j, a * j - d * h, d * e - a * g, e * i - f * h, c * h - a * i, a * f - c * e].map(x => x / det); for (let r = 0; r < 3; r++) { for (let k = 0; k < 3; k++) S[o + r * 4 + k] = m[r * 3 + k]; S[o + r * 4 + 3] = -(m[r * 3] * t[0] + m[r * 3 + 1] * t[1] + m[r * 3 + 2] * t[2]); }
  }
  const nets = []; { let at = 0; for (const [name, r, c, ring, x, y, w, h] of D.nets) { nets.push({ name, r, c, ring: !!ring, at, box: [x, y, w, h], out: ring ? 1 : -1 }); at += r * c; } } const [wrap, shawl, hood] = nets, k_ = (n, i, j) => n.at + i * n.c + (n.ring ? (j + n.c) % n.c : clamp(j, 0, n.c - 1));
  const P = new Float32Array((N + own) * 3), V = new Float32Array(N * 3), T = new Float32Array(N * 3), E = new Float32Array(own * 3), rest = A.knots, free = new Float32Array(N).fill(1); // P: where the knots are, V: which way they look, T: where her bones want them
  for (const n of [wrap, shawl]) for (let j = 0; j < n.c; j++) for (let i = 0; i < 4; i++) free[k_(n, i, j)] = n === wrap ? [.15, .4, .8, 1][i] : [0, .5, .85, 1][i];
  // the threads: along, down and across; as long as they are when she stands, they may give a little and fold a lot
  const ea = [], eb = [], el = [], es = [], ek = []; for (const n of [wrap, shawl]) for (let i = 0; i < n.r; i++) for (let j = 0; j < n.c; j++) for (const [di, dj, most, k] of [[0, 1, 1.12, 1], [1, 0, 1.05, 1], [1, 1, 1.12, .5], [1, -1, 1.12, .5]]) { if (i + di >= n.r) continue; const a = k_(n, i, j), b = k_(n, i + di, j + dj); ea.push(a); eb.push(b); el.push(hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2])); es.push(n === wrap && i > 4 ? most + .22 : most); ek.push(k); }
  const EA = Uint16Array.from(ea), EB = Uint16Array.from(eb), EL = Float32Array.from(el), ES = Float32Array.from(es), EK = Float32Array.from(ek);
  // what must stay under the cloth: places of her own, each under one place of one mesh; and for the shawl the nearest knots of the sack
  const extra = []; for (let q = 0; q < wrap.c * 6; q++) { let best = 0, d = 9; for (let i = 0; i < shawl.r - 1; i++) for (let j = 0; j < shawl.c; j++) { let l = 0; for (let a = 0; a < 3; a++) l += (((rest[k_(shawl, i, j) * 3 + a] + rest[k_(shawl, i, j + 1) * 3 + a] + rest[k_(shawl, i + 1, j) * 3 + a] + rest[k_(shawl, i + 1, j + 1) * 3 + a]) / 4) - rest[q * 3 + a]) ** 2; if (l < d) { d = l; best = k_(shawl, i, j); } } if (d < .02) extra.push([q, best, 27]); } // and the top of the sack stays under the shawl
  const all = own + extra.length, TP = new Uint16Array(all), ARM = new Uint8Array(all); for (let i = 0; i < own; i++) { TP[i] = N + i; let a = [0, 0]; for (let k = 0; k < 4; k++) { const b = A.ownBone[i * 4 + k], w = A.ownWeight[i * 4 + k]; if (b === 4 || b === 5) a[0] += w; if (b === 8 || b === 9) a[1] += w; } ARM[i] = a[0] > 90 ? 1 : a[1] > 90 ? 2 : 0; } extra.forEach(([q], i) => { TP[own + i] = q; });
  const TA = new Uint16Array(all * 4), TW = new Float32Array(all * 4), TH = new Float32Array(all); for (let i = 0; i < all; i++) { const c = i < own ? A.under[i * 2] : extra[i - own][1], q = i < own ? A.under[i * 2 + 1] : extra[i - own][2], n = c < shawl.at ? wrap : shawl, r = ((c - n.at) / n.c) | 0, j = (c - n.at) % n.c, u = (q % 8 + .5) / 8, v = ((q >> 3) + .5) / 8; [[0, 0, (1 - u) * (1 - v)], [0, 1, u * (1 - v)], [1, 0, (1 - u) * v], [1, 1, u * v]].forEach(([a, b, w], k) => { TA[i * 4 + k] = k_(n, r + a, j + b); TW[i * 4 + k] = w; }); }
  const UA = [], UB = [], UH = []; for (let i = shawl.at; i < hood.at; i++) { const l = []; for (let q = 0; q < shawl.at; q++) l.push([(rest[q * 3] - rest[i * 3]) ** 2 + (rest[q * 3 + 1] - rest[i * 3 + 1]) ** 2 + (rest[q * 3 + 2] - rest[i * 3 + 2]) ** 2, q]); l.sort((a, b) => a[0] - b[0]); for (const [d, q] of l.slice(0, 4)) if (d < .02) { UA.push(i); UB.push(q); } }

  const BY = new Uint16Array(N * 4), OUT = new Int8Array(N); for (const n of nets) for (let i = 0; i < n.r; i++) for (let j = 0; j < n.c; j++) { const o = k_(n, i, j); BY.set([k_(n, i, j + 1), k_(n, i, j - 1), k_(n, min(i + 1, n.r - 1), j), k_(n, max(i - 1, 0), j)], o * 4); OUT[o] = n.out; }
  function normals(from = 0, to = N) {
    for (let i = from; i < to; i++) {
      const a = BY[i * 4] * 3, b = BY[i * 4 + 1] * 3, c = BY[i * 4 + 2] * 3, d = BY[i * 4 + 3] * 3, o = i * 3, ux = P[a] - P[b], uy = P[a + 1] - P[b + 1], uz = P[a + 2] - P[b + 2], vx = P[c] - P[d], vy = P[c + 1] - P[d + 1], vz = P[c + 2] - P[d + 2];
      let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const l = OUT[i] / (sqrt(x * x + y * y + z * z) || 1); V[o] = x * l; V[o + 1] = y * l; V[o + 2] = z * l;
    }
  }
  const HAIR = new Float32Array(hood.at - shawl.at).map((_, i) => { let s = 0; for (let k = 0; k < 4; k++) if (A.knotBone[(i + shawl.at) * 4 + k] > 23 && A.knotBone[(i + shawl.at) * 4 + k] < 28) s += A.knotWeight[(i + shawl.at) * 4 + k] / 255; return s; }); // where the wool lies on her hair
  const KEEP = new Float32Array(NB * 12), LOOSE = [[24, CHEST], [25, CHEST], [26, 1], [27, HIPS]], high = [0, 0]; // how far an arm is above her shoulder: then the shawl slips down along it and stays on her chest
  const W = new Float32Array(N * 3), h_ = new Float32Array(N), n_ = new Float32Array(N);
  function over(i) { const o = TP[i] * 3; let x = P[o], y = P[o + 1], z = P[o + 2], nx = 0, ny = 0, nz = 0; for (let k = i * 4; k < i * 4 + 4; k++) { const a = TA[k] * 3, w = TW[k]; x -= P[a] * w; y -= P[a + 1] * w; z -= P[a + 2] * w; nx += V[a] * w; ny += V[a + 1] * w; nz += V[a + 2] * w; } // how far a place of her own is outside its mesh
    const l = sqrt(nx * nx + ny * ny + nz * nz) || 1, h = (x * nx + y * ny + z * nz) / l, s2 = x * x + y * y + z * z - h * h; return h < -.10 || h > .16 || s2 > .03 ? -9 : h; }
  function push() { // out of her, the neighbours a little too: never one corner alone
    h_.fill(0); let any = false;
    for (let e = 0; e < UA.length; e++) { const i = UA[e], o = i * 3, q = UB[e] * 3, x = P[q] - P[o], y = P[q + 1] - P[o + 1], z = P[q + 2] - P[o + 2], h = x * V[o] + y * V[o + 1] + z * V[o + 2], s2 = x * x + y * y + z * z - h * h; if (h < -.10 || h > .22 || s2 > .013) continue; const up = h - UH[e] - .30 * max(0, sqrt(max(0, s2)) - .02); if (up > h_[i]) { h_[i] = up; any = true; } }
    for (let i = 0; i < all; i++) { if (ARM[i] && high[ARM[i] - 1] > .15) continue; const h = over(i) - TH[i]; if (h > 0) { any = true; for (let k = i * 4; k < i * 4 + 4; k++) { const u = h * min(1, .35 + TW[k] * 2), a = TA[k]; if (u > h_[a]) h_[a] = u; } } }
    if (!any) return; for (let t = 0; t < 2; t++) { n_.set(h_); for (let o = 0; o < hood.at; o++) { const m = (n_[BY[o * 4]] + n_[BY[o * 4 + 1]] + n_[BY[o * 4 + 2]] + n_[BY[o * 4 + 3]]) / 4; if (m > h_[o]) h_[o] = h_[o] * .45 + m * .55; } }
    for (let i = 0; i < N; i++) if (h_[i] > 0) { const o = i * 3, u = min(h_[i], .05); P[o] += V[o] * u; P[o + 1] += V[o + 1] * u; P[o + 2] += V[o + 2] * u; }
  }
  function pull() { for (let e = 0; e < EA.length; e++) { const i = EA[e], j = EB[e], a = i * 3, b = j * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], l = sqrt(x * x + y * y + z * z) || 1e-6, L = EL[e], w = free[i] + free[j]; if (!w) continue; const g = l > L * ES[e] ? l - L * ES[e] : l < L * .55 ? l - L * .55 : 0; if (!g) continue; const k = g / l * EK[e] * .8 / w, p = k * free[i], q = k * free[j]; P[a] += x * p; P[a + 1] += y * p; P[a + 2] += z * p; P[b] -= x * q; P[b + 1] -= y * q; P[b + 2] -= z * q; } }
  const lay = (src, bones, weights, i, to, o, x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2]) => { let a = 0, b = 0, c = 0; for (let k = 0; k < 4; k++) { const w = weights[i * 4 + k] / 255; if (!w) continue; const m = bones[i * 4 + k] * 12; a += w * (R[m] * x + R[m + 1] * y + R[m + 2] * z + R[m + 3]); b += w * (R[m + 4] * x + R[m + 5] * y + R[m + 6] * z + R[m + 7]); c += w * (R[m + 8] * x + R[m + 9] * y + R[m + 10] * z + R[m + 11]); } to[o] = a; to[o + 1] = b; to[o + 2] = c; };

  // the hood: k 0 on .. 1 in her neck. Its front edge opens past her ears, goes back over the crown, and only behind her head does it sink
  const q3 = [0, 0, 0], neckOf = Array.from({ length: hood.c }, (_, j) => { let best = 0, d = 9; for (let i = 0; i < shawl.c; i++) { const a = k_(shawl, 0, i) * 3, b = (hood.at + j) * 3, l = hypot(rest[a] - rest[b], rest[a + 2] - rest[b + 2]); if (l < d) { d = l; best = i; } } return best; });
  function cowl(k) {
    const wide = step(0, .30, k), sink = step(.42, 1, k);
    for (let i = 0; i < hood.r; i++) for (let j = 0; j < hood.c; j++) {
      const n = hood.at + i * hood.c + j, m = i * hood.c + j, e = abs(j / (hood.c - 1) * 2 - 1), up = step(0, .45, i / (hood.r - 1)); let x = rest[n * 3], y = rest[n * 3 + 1], z = rest[n * 3 + 2]; x *= 1 + .09 * up * (1 - k); // room for the locks beside her ears
      if (k > 0) {
        const g = 2.55 * up * e ** 1.4 * step(.04, .74, k), c = cos(g), s = sin(g), by = y - 1.60, bz = z + .035; let ry = by * c + bz * s, rz = bz * c - by * s; const l = hypot(ry, rz), over = step(.13, .04, abs(x)) * up, need = .262 * over * step(0, .2, k) * step(1, .7, k); if (l > 1e-4 && l < need) { ry *= need / l; rz *= need / l; } // over the points of the crown
        const o = wide * up * e * .062 * step(.02, .10, abs(x)), sx = j * 2 < hood.c - 1 ? 1 : -1; x += sx * o; y = 1.60 + ry; z = -.035 + rz;
        const late = clamp(sink * 1.12 - .12 * (1 - e)); x += (A.down[m * 3] - x) * late; y += (A.down[m * 3 + 1] - y) * late; z += (A.down[m * 3 + 2] - z) * late; const bow = sin(PI * late) * .05 * up; z -= bow; const lie = late * up; x *= 1 - .16 * lie * step(.08, .20, abs(x)); y -= lie * (.040 + .011 * sin(j * 1.7)); // it lies down in folds, near her neck: no stiff collar
      }
      lay(null, A.knotBone, A.knotWeight, n, q3, 0, x, y, z); const c = CHEST * 12, t = sink * up; if (t > 0) { const a = R[c] * x + R[c + 1] * y + R[c + 2] * z + R[c + 3], b = R[c + 4] * x + R[c + 5] * y + R[c + 6] * z + R[c + 7], d = R[c + 8] * x + R[c + 9] * y + R[c + 10] * z + R[c + 11]; q3[0] += (a - q3[0]) * t; q3[1] += (b - q3[1]) * t; q3[2] += (d - q3[2]) * t; }
      const s = k_(shawl, 1, neckOf[j]) * 3, f = .45 * (1 - up); for (let a = 0; a < 3; a++) P[n * 3 + a] = q3[a] + (P[s + a] - T[s + a]) * f;
    }
  }
  function ways() { // which way is out, once for every picture and smooth: a push never tilts the next push
    normals(0, hood.at); for (let t = 0; t < 3; t++) { W.set(V); for (let i = 0; i < hood.at; i++) { const o = i * 3, k = i * 4, a = BY[k] * 3, b = BY[k + 1] * 3, c = BY[k + 2] * 3, d = BY[k + 3] * 3; let x = W[o] + W[a] + W[b] + W[c] + W[d], y = W[o + 1] + W[a + 1] + W[b + 1] + W[c + 1] + W[d + 1], z = W[o + 2] + W[a + 2] + W[b + 2] + W[c + 2] + W[d + 2]; const l = sqrt(x * x + y * y + z * z) || 1; V[o] = x / l; V[o + 1] = y / l; V[o + 2] = z / l; } }
  }
  function below() {
    for (let i = 0; i < wrap.c * 4; i++) { // the top of the sack stays under the wool, however she bends
      const o = i * 3; let b = -1, d = .03; for (let q = shawl.at; q < hood.at; q++) { const x = P[o] - P[q * 3], y = P[o + 1] - P[q * 3 + 1], z = P[o + 2] - P[q * 3 + 2], l = x * x + y * y + z * z; if (l < d) { d = l; b = q; } } if (b < 0) continue;
      const q = b * 3, x = P[o] - P[q], y = P[o + 1] - P[q + 1], z = P[o + 2] - P[q + 2]; if (b >= hood.at - shawl.c) { const u = q - shawl.c * 3; if (x * (P[q] - P[u]) + y * (P[q + 1] - P[u + 1]) + z * (P[q + 2] - P[u + 2]) > 0) continue; }
      const h = x * V[q] + y * V[q + 1] + z * V[q + 2] + .014; if (h > 0) { h_[i] = min(h, .14) * [1, 1, .8, .4][(i / wrap.c) | 0]; P[o] -= V[q] * h_[i]; P[o + 1] -= V[q + 1] * h_[i]; P[o + 2] -= V[q + 2] * h_[i]; } }
  }
  const mid = [0, 0, 0];
  function under(k, hem) { // she bends: whatever of the sack has come out through the wool goes back in, straight toward the middle of her; but the hem of the wool itself comes out
    if (hem) h_.fill(0);
    for (let i = hem ? 3 : 0; i < 6; i++) {
      mid.fill(0); for (let j = 0; j < wrap.c; j++) for (let a = 0; a < 3; a++) mid[a] += P[(i * wrap.c + j) * 3 + a] / wrap.c;
      for (let j = 0; j < wrap.c; j++) {
        const o = (i * wrap.c + j) * 3, dx = P[o] - mid[0], dy = P[o + 1] - mid[1], dz = P[o + 2] - mid[2], len = sqrt(dx * dx + dy * dy + dz * dz) || 1; let t = 0, at = 0;
        for (let q = hem ? shawl.r - 4 : 0; q < shawl.r - 1; q++) for (let w = -6; w < 6; w++) for (let half = 0; half < 2; half++) {
          const a = k_(shawl, q + half, j + w + half + shawl.c) * 3, b = k_(shawl, q, j + w + 1 + shawl.c) * 3, c = k_(shawl, q + 1, j + w + shawl.c) * 3, ex = P[b] - P[a], ey = P[b + 1] - P[a + 1], ez = P[b + 2] - P[a + 2], fx = P[c] - P[a], fy = P[c + 1] - P[a + 1], fz = P[c + 2] - P[a + 2], hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, det = ex * hx + ey * hy + ez * hz; if (abs(det) < 1e-9) continue;
          const sx = mid[0] - P[a], sy = mid[1] - P[a + 1], sz = mid[2] - P[a + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; const gx = sy * ez - sz * ey, gy = sz * ex - sx * ez, gz = sx * ey - sy * ex, v = (dx * gx + dy * gy + dz * gz) / det; if (v < 0 || u + v > 1) continue; const l = (fx * gx + fy * gy + fz * gz) / det; if (l < 1 && l > t) { t = l; at = a; }
        }
        if (t > 0 && hem) { const u = min(.09, (1 - t) * len + .02); for (let m = -2; m < 3; m++) for (let r = 0; r < 3; r++) { const b = k_(shawl, shawl.r - 3 + r, (at / 3 - shawl.at) % shawl.c + m + shawl.c), g = u * (1 - abs(m) * .22) * (.6 + .2 * r); if (g > h_[b]) h_[b] = g; } }
        else if (t > 0) { const s = max(.1, t - (i > 2 && i < 5 ? .03 : .016) / len), g = min((1 - s) * k, (i < 3 ? 9 : i < 4 ? .05 : .02) / len); P[o] -= dx * g; P[o + 1] -= dy * g; P[o + 2] -= dz * g; }
      }
    }
    if (hem) for (let i = shawl.at; i < hood.at; i++) if (h_[i] > 0) for (let a = 0; a < 3; a++) P[i * 3 + a] += V[i * 3 + a] * h_[i] * k;
  }
  // a hand that is under the wool is folded away there, or its fingertips come through. A hand that looks out from under the hem stays as it is
  function fingers(M) {
    for (const h of [6, 10]) { const m = h === 6 ? 1 : -1, at = (b, x, y, z) => [0, 1, 2].map(a => M[b * 16 + a] * x * m + M[b * 16 + 4 + a] * y + M[b * 16 + 8 + a] * z + M[b * 16 + 12 + a]);
      const near = p => { let b = 0, l = 9; for (let i = shawl.at; i < hood.at; i++) { const x = p[0] - P[i * 3], y = p[1] - P[i * 3 + 1], z = p[2] - P[i * 3 + 2], q = x * x + y * y + z * z; if (q < l) { l = q; b = i; } } const o = b * 3; return [(p[0] - P[o]) * V[o] + (p[1] - P[o + 1]) * V[o + 1] + (p[2] - P[o + 2]) * V[o + 2], (b - shawl.at) / shawl.c | 0]; };
      const w = at(h, .414, 1.111, -.035), [hw, rw] = near(w), [ht, rt] = near(at(h + 1, .50, 1.005, .03)), k = step(.045, .032, hw) * step(.030, .018, ht) * (max(rw, rt) < shawl.r - 1 ? 1 : 0); if (k <= 0) continue;
      const s = 1 - .92 * k; for (const b of [h, h + 1]) for (let c = 0; c < 4; c++) for (let a = 0; a < 3; a++) { const o = b * 16 + c * 4 + a; M[o] = c < 3 ? M[o] * s : w[a] + (M[o] - w[a]) * s; } }
  }
  function hang(M, hoodk = 1, floor = -1e9, rounds = 4) {
    for (let b = 0; b < NB; b++) { const m = b * 16, o = b * 12; for (let r = 0; r < 3; r++) { const a = M[m + r], c = M[m + 4 + r], d = M[m + 8 + r], t = M[m + 12 + r]; for (let k = 0; k < 4; k++) R[o + r * 4 + k] = a * S[o + k] + c * S[o + 4 + k] + d * S[o + 8 + k] + (k === 3 ? t : 0); } }
    for (let i = 0; i < own; i++) lay(A.own, A.ownBone, A.ownWeight, i, P, (N + i) * 3);
    [4, 8].forEach((b, s) => { const m = b * 16, x = s ? -.116 : .116, y = -.164, u = M[m + 1] * x + M[m + 5] * y, l = hypot(M[m] * x + M[m + 4] * y, u, M[m + 2] * x + M[m + 6] * y) || 1, q = high[s] = step(.05, .75, u / l); for (const c of [b, b + 1]) for (let k = 0; k < 12; k++) R[c * 12 + k] += (R[CHEST * 12 + k] - R[c * 12 + k]) * q * .82; });
    // bent far forward: her hair hangs down beside her then. The wool does not go with it, it lies on her back
    for (let i = 0; i < shawl.at; i++) lay(rest, A.knotBone, A.knotWeight, i, P, i * 3);
    const c2 = CHEST * 16, tall = M[c2 + 5] / (hypot(M[c2 + 4], M[c2 + 5], M[c2 + 6]) || 1), bow = step(.18, .60, 1 - tall), lean = step(.03, .11, 1 - tall); if (bow > 0) { KEEP.set(R); for (const [b, c] of LOOSE) for (let k = 0; k < 12; k++) R[b * 12 + k] += (KEEP[c * 12 + k] - R[b * 12 + k]) * bow; }
    for (let i = shawl.at; i < hood.at; i++) lay(rest, A.knotBone, A.knotWeight, i, P, i * 3, rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2] + HAIR[i - shawl.at] * .115 * bow); if (bow > 0) R.set(KEEP); T.set(P.subarray(0, N * 3));
    if (rounds) { ways(); for (let t = 0; t < rounds; t++) { pull(); pull(); pull(); if (t === rounds - 2) below(); push(); }
      for (let i = 0; i < hood.at; i++) if (P[i * 3 + 1] < floor + .012) P[i * 3 + 1] = floor + .012; }
    if (rounds) for (let i = wrap.c * 4; i < shawl.at; i++) { const o = i * 3, u = .012 * min(1, (i / wrap.c - 3) / 3); P[o] += V[o] * u; P[o + 1] += V[o + 1] * u; P[o + 2] += V[o + 2] * u; } // a little air over the skirt
    if (rounds && lean > 0) { for (let i = shawl.at + shawl.c * 5; i < hood.at; i++) { const u = .028 * lean * min(1, ((i - shawl.at) / shawl.c - 4) / 3); for (let a = 0; a < 3; a++) P[i * 3 + a] += V[i * 3 + a] * u; } under(lean, true); under(lean, false); } // its hem lies loose on the sack
    cowl(1 - hoodk); h_.fill(0); normals(hood.at, N); for (let i = hood.at + hood.c; i < N; i++) { // and the hood lies over the shawl, softly
      if ((i - hood.at) % hood.c < 2 || (i - hood.at) % hood.c > hood.c - 3) continue; const o = i * 3; let b = -1, d = .014; for (let q = shawl.at; q < shawl.at + shawl.c * 5; q++) { const x = P[o] - P[q * 3], y = P[o + 1] - P[q * 3 + 1], z = P[o + 2] - P[q * 3 + 2], l = x * x + y * y + z * z; if (l < d) { d = l; b = q * 3; } }
      if (b < 0) continue; const h = .018 - ((P[o] - P[b]) * V[o] + (P[o + 1] - P[b + 1]) * V[o + 1] + (P[o + 2] - P[b + 2]) * V[o + 2]); if (h > 0) h_[i] = min(h, .09) * step(.40, .80, hoodk); }
    for (let t = 0; t < 4; t++) { n_.set(h_); for (let o = hood.at; o < N; o++) h_[o] = max(h_[o] * .9, (n_[BY[o * 4]] + n_[BY[o * 4 + 1]] + n_[BY[o * 4 + 2]] + n_[BY[o * 4 + 3]]) / 4); }
    for (let i = hood.at; i < N; i++) if (h_[i] > 0) { const o = i * 3; for (let a = 0; a < 3; a++) P[o + a] += V[o + a] * h_[i]; }
    for (let j = 0, l = N - hood.c; j * 2 < hood.c - 1; j++) for (let a = 0; a < 3; a++) { const o = (l + j) * 3 + a, q = (l + hood.c - 1 - j) * 3 + a, m = (P[o] + P[q]) / 2, d = (rest[o] - rest[q]) / 2; P[o] = m + d; P[q] = m - d; } // both halves of the hood stay sewn together
    if (rounds && hoodk < .8) { normals(0, hood.at); for (let i = shawl.at; i < shawl.at + shawl.c * 6; i++) { // what lies under the lowered hood sinks a little into the folds
      const o = i * 3; let b = -1, d = .006; for (let q = hood.at; q < N; q++) { const x = P[o] - P[q * 3], y = P[o + 1] - P[q * 3 + 1], z = P[o + 2] - P[q * 3 + 2], l = x * x + y * y + z * z; if (l < d) { d = l; b = q * 3; } }
      if (b < 0) continue; const h = (P[o] - P[b]) * V[o] + (P[o + 1] - P[b + 1]) * V[o + 1] + (P[o + 2] - P[b + 2]) * V[o + 2] + .016; if (h > 0) { const u = min(h, .012 + .048 * step(.2, .05, hoodk)) * step(.8, .6, hoodk); P[o] -= V[o] * u; P[o + 1] -= V[o + 1] * u; P[o + 2] -= V[o + 2] * u; } } }
    normals(); if (rounds) fingers(M); return P;
  }
  // how far under each knot her skin is when she stands: that much stays
  { const I = new Float32Array(NB * 16); for (let b = 0; b < NB; b++) { for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) I[b * 16 + c * 4 + r] = D.stand[b * 12 + c * 3 + r]; I[b * 16 + 15] = 1; } hang(I, 1, -1e9, 0); ways(); for (let i = 0; i < all; i++) { const o = over(i); TH[i] = o > .03 ? 9 : clamp(o, -.02, -.004); } for (let e = 0; e < UA.length; e++) { const o = UA[e] * 3, q = UB[e] * 3, h = (P[q] - P[o]) * V[o] + (P[q + 1] - P[o + 1]) * V[o + 1] + (P[q + 2] - P[o + 2]) * V[o + 2], s = hypot(P[q] - P[o], P[q + 1] - P[o + 1], P[q + 2] - P[o + 2]); UH.push(max(-.013, h - .30 * max(0, sqrt(max(0, s * s - h * h)) - .02))); } }
  function bare() { ways(); const l = []; for (let i = 0; i < own; i++) if (TH[i] < 9 && !(ARM[i] && high[ARM[i] - 1] > .15)) l.push(over(i)); return l; } // for the tests: how far each place of her own is outside its mesh
  return { nets, P, V, N, bare, hang, k: k_, rest, R };
}

// ------------------------------------------------------------------ what the card has to know more
const VERT_IN = 'attribute vec3 feather; attribute vec4 gone; attribute float pale; varying vec3 vRg; varying vec4 vGone; varying float vPale;\n';
const FRAG_IN = 'uniform float rgFade; varying vec3 vRg; varying vec4 vGone; varying float vPale;\nfloat rgN( float x ) { float i = floor( x ), f = fract( x ); f *= f * ( 3.0 - 2.0 * f ); return mix( fract( sin( i * 127.1 ) * 43758.5 ), fract( sin( ( i + 1.0 ) * 127.1 ) * 43758.5 ), f ); }\n';
// a piece: torn in long points where its neighbour has gone; then its border becomes the border of a feather. Both are one soft number, so the edge is smooth
const CUT = `if ( rgFade < 0.995 ) { float n = fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ); if ( n > rgFade ) discard; }
  float rgX = vRg.x, rgY = vRg.y, rgA = 1.0; { float s = vRg.z * 37.0;
    vec4 d = vec4( 0.5 + 0.5 * rgX, 0.5 - 0.5 * rgX, rgY, 1.0 - rgY ), n = vec4( rgN( rgY * 6.0 + s ) * 0.7 + rgN( rgY * 19.0 + s ) * 0.3, rgN( rgY * 6.0 + s + 9.0 ) * 0.7 + rgN( rgY * 19.0 + s + 5.0 ) * 0.3, rgN( rgX * 4.0 + s + 3.0 ) * 0.6 + rgN( rgX * 13.0 + s ) * 0.4, rgN( rgX * 4.0 + s + 7.0 ) * 0.6 + rgN( rgX * 13.0 + s + 2.0 ) * 0.4 );
    vec4 q = d - vGone * n * mix( n, vec4( 1.0 ), 0.35 ) * vec4( 0.62, 0.62, 0.55, 0.55 ) - 0.0001; float t = min( min( vGone.x > 0.01 ? q.x : 1.0, vGone.y > 0.01 ? q.y : 1.0 ), min( vGone.z > 0.01 ? q.z : 1.0, vGone.w > 0.01 ? q.w : 1.0 ) );
    float w = 0.96 * pow( clamp( rgY / 0.40, 0.0, 1.0 ), 0.55 ) * pow( clamp( ( 1.0 - rgY ) / 0.55, 0.0, 1.0 ), 0.62 ) * step( rgY, 0.90 ) + 0.05 - 0.05 * rgN( rgY * 23.0 + s + sign( rgX ) * 4.0 );
    float k = mix( t, ( w - abs( rgX ) ) * 0.5, smoothstep( 0.12, 0.45, vPale ) ); rgA = clamp( 0.5 + k / max( fwidth( k ), 0.0001 ), 0.0, 1.0 ); }`;
const PALE = `#include <map_fragment>
  float rgM = smoothstep( 0.5 - 0.5 * min( 1.0, fwidth( diffuseColor.a ) ), 0.5 + 0.5 * min( 1.0, fwidth( diffuseColor.a ) ) + 0.001, diffuseColor.a ); diffuseColor.a = min( rgA, mix( rgM, 1.0, smoothstep( 0.2, 0.5, vPale ) ) );
  #ifdef USE_MAP
  { vec2 u = vMapUv * vec2( 380.0, 330.0 ); float n = clamp( 1.0 - fwidth( u.x ) * 0.9, 0.0, 1.0 ) * clamp( 1.0 - fwidth( u.y ) * 0.9, 0.0, 1.0 ), t = sin( u.x * 6.2832 ) * 0.5 + sin( u.y * 6.2832 ) * 0.5, l = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) );
    diffuseColor.rgb *= pow( max( l, 0.02 ) / 0.20, -0.30 ) * vec3( 0.84, 0.83, 0.95 ) * ( 1.0 + 0.11 * n * t ); } // wool: the painted lights of the folds are softer, and one sees the threads from near
  #endif
  if ( vPale > 0.0 ) { float q = smoothstep( 0.10, 0.02, abs( rgX ) ), h = 0.5 + 0.5 * sin( ( rgY - abs( rgX ) * 0.30 ) * 70.0 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.86, 0.90, 0.96 ) * ( 0.95 + 0.05 * h ) * ( 1.0 - 0.10 * q ) * mix( 0.90, 1.04, rgY ), vPale ); }
  if ( ! gl_FrontFacing ) diffuseColor.rgb *= mix( vec3( 0.56, 0.50, 0.52 ), vec3( 1.0 ), vPale );`;
const LIT = `  col = mix( col, alb * ( skShade * 0.95 + skSunCol * 0.42 + 0.10 ), 0.80 * vPale ); // a feather has a little light of its own
  col += alb * mix( vec3( 0.080, 0.058, 0.058 ), vec3( 0.10, 0.115, 0.15 ), vPale ) * skNight; // at night wool stays brown, sackcloth ash and the patches red and blue
  vec3 outgoingLight = skFog( col, skW );`;
function dress(m, key, uniforms, line) { // m: a clone of a material of look.js, with the cloth in it
  const base = Object.getPrototypeOf(m), set = (s, l) => { for (const [a, b] of l) { if (!s.includes(a)) console.warn('rags: not found: ' + a); s = s.replace(a, b); } return s; };
  m.onBeforeCompile = function (p) {
    base.onBeforeCompile.call(this, p); Object.assign(p.uniforms, uniforms); p.vertexShader = VERT_IN + set(p.vertexShader, [['#include <begin_vertex>', '#include <begin_vertex>\n vRg = feather; vGone = gone; vPale = pale;']]);
    if (!line) p.vertexShader = p.vertexShader.replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += skSun * 0.12; // her own body gives no ragged shade on what lies on it\n#endif\n#include <shadowmap_vertex>');
    p.fragmentShader = FRAG_IN + set(p.fragmentShader, [['#include <map_fragment>', CUT + '\n' + PALE + (line ? '\n if ( vPale > 0.02 ) discard;' : '')], ...(line ? [] : [['sh = getShadowMask()', 'sh = mix( getShadowMask(), 1.0, smoothstep( 0.0, 0.3, vPale ) )'], ['col += alb * glim *', 'col += alb * mix( glim, dot( glim, vec3( 0.3, 0.5, 0.2 ) ) * vec3( 1.02, 0.96, 0.98 ), 0.75 ) *'], ['  vec3 outgoingLight = skFog( col, skW );', LIT]])]);
  };
  m.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + key; }; return m;
}

export function createCover(K, figure, { get = bytes } = {}) {
  const w = K.w, look = K.look || w.look, P = figure.P, U = { rgFade: { value: 1 } };
  let on = 1, hood = 1, fray = 0, mesh = null, pen = null, map = null, mat = null, geo = null, C = null, bits = [], rope = null, dead = false, was = -1;

  // the shape: pieces of three threads wide that share no point, so each can go on its own; and the rope, that is one piece
  let pos, nor, gone, pale, knot; const mid = []; // points between the knots of shawl and hood lie on a smooth bend through them (16 knots, 4 along a border)
  const bend = f => [-.5 * f + f * f - .5 * f ** 3, 1 - 2.5 * f * f + 1.5 * f ** 3, .5 * f + 2 * f * f - 1.5 * f ** 3, -.5 * f * f + .5 * f ** 3];
  function between(n, i, j, at) { const a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b; if (!u && !v) return; const l = [], p = u ? bend(u) : [0, 1, 0, 0], q = v ? bend(v) : [0, 1, 0, 0]; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (p[r] && q[c]) l.push(C.k(n, clamp(a + r - 1, 0, n.r - 1), b + c - 1) * 3, p[r] * q[c]); mid.push([at * 3, Float64Array.from(l)]); }
  function build(D) {
    C = weave(D); const A = D.at, uv = [], fe = [], I = []; knot = [];
    C.nets.forEach((n, ni) => { const [x, y, wide, high] = n.box, half = .5 / D.size, sides = n.ring ? n.c : n.c - 1; let i0 = 0;
      const f = n.name === 'wrap' || K.tier === 'low' || look.tier === 'low' ? 1 : FINE; BANDS[n.name].forEach((rows_, band) => { const rows = rows_ * f, W = WIDE * f; for (let j0 = 0; j0 < sides; j0 += WIDE) { const base = knot.length, id = bits.length, b = { net: ni, band, j: j0 / WIDE, across: sides / WIDE, base, n: (rows + 1) * (W + 1), rows, wide: W, odd: (id * .6180339 + .13) % 1, a: 0, tear: 0, x: 0, y: 0, z: 0 };
        for (let i = 0; i <= rows; i++) for (let j = 0; j <= W; j++) { knot.push(C.k(n, i0 + Math.round(i / f), j0 + Math.round(j / f))); between(n, i0 + i / f, j0 + j / f, knot.length - 1); uv.push(x + half + (j0 + j / f) / sides * (wide - 2 * half), y + half + (i0 + i / f) / (n.r - 1) * (high - 2 * half)); fe.push(j / W * 2 - 1, i / rows, b.odd); }
        for (let i = 0; i < rows; i++) for (let j = 0; j < W; j++) { const a = base + i * (W + 1) + j, c = a + W + 1, q = (i + j) % 2 ? [a, c, c + 1, a, c + 1, a + 1] : [a, c, a + 1, a + 1, c, c + 1]; if (n.out < 0) for (let t = 0; t < 6; t += 3) [q[t], q[t + 1]] = [q[t + 1], q[t]]; I.push(...q); }
        bits.push(b); } i0 += rows_; }); });
    // who goes when: from the hem up; the last ten together
    const mean = b => { let s = 0; for (let i = 0; i < b.n; i++) s += C.rest[knot[b.base + i] * 3 + 1]; return s / b.n; }; 
    const rank = b => C.nets[b.net].name === 'wrap' ? [.46, .27, .0][b.band] : C.nets[b.net].name === 'shawl' ? [.86, .50][b.band] : [.93, .97][b.band]; for (const b of bits) b.birth = rank(b) + .26 * b.odd + .02 * (1 - mean(b));
    bits.map((b, i) => [b.birth, i]).sort((a, b) => a[0] - b[0]).forEach(([, i], r, l) => { bits[i].birth = .05 + (1 - LIFE - .05) * clamp(r / (l.length - 11)); bits[i].last = r > l.length - 12 ? 1 : 0; });
    for (const b of bits) { const m = (j, d) => bits.find(o => o.net === b.net && o.band === b.band + d && o.j === j), ring = C.nets[b.net].ring, side = d => { const j = b.j + d; return ring ? m((j + b.across) % b.across, 0) : m(j, 0); }; b.by = [side(-1), side(1), m(b.j, -1), m(b.j, 1)]; }
    // the rope lies on the sack: every point of it is tied to the nine nearest knots, so it bends softly
    const n0 = C.nets[0], base = knot.length, l = A.rope.length / 3; rope = { base, n: l, tie: [], birth: .0 }; const fr = i => { const n = i % n0.c, r = (i / n0.c) | 0, a = C.k(n0, r, n + 1) * 3, b = C.k(n0, r, n - 1) * 3, o = i * 3, x = C.P[a] - C.P[b], y = C.P[a + 1] - C.P[b + 1], z = C.P[a + 2] - C.P[b + 2], nx = C.V[o], ny = C.V[o + 1], nz = C.V[o + 2], d = x * nx + y * ny + z * nz, X = [x - d * nx, y - d * ny, z - d * nz], L = hypot(...X) || 1; return [X[0] / L, X[1] / L, X[2] / L, nx, ny, nz]; }; rope.frame = fr;
    for (let i = 0; i < l; i++) { const p = [0, 1, 2].map(k => A.rope[i * 3 + k]), q = [0, 1, 2].map(k => A.ropeN[i * 3 + k] / 127), near = []; for (let k = 0; k < n0.r * n0.c; k++) near.push([hypot(C.rest[k * 3] - p[0], C.rest[k * 3 + 1] - p[1], C.rest[k * 3 + 2] - p[2]), k]); near.sort((a, b) => a[0] - b[0]); const f = near.slice(0, 9).map(([d, k]) => [k, Math.exp(-((d / .085) ** 2)) + 1e-4]), s = f.reduce((a, x) => a + x[1], 0), here = (v, X, k) => { const Y = [X[4] * X[2] - X[5] * X[1], X[5] * X[0] - X[3] * X[2], X[3] * X[1] - X[4] * X[0]], g = k === null ? v : v.map((c, a) => c - C.P[k * 3 + a]); return [g[0] * X[0] + g[1] * X[1] + g[2] * X[2], g[0] * X[3] + g[1] * X[4] + g[2] * X[5], g[0] * Y[0] + g[1] * Y[1] + g[2] * Y[2]]; };
      rope.tie.push(f.map(([k, g]) => { const X = fr(k); return [k, g / s, here(p, X, k), here(q, X, null)]; })); knot.push(0); uv.push(A.ropeUv[i * 2] / 65535, A.ropeUv[i * 2 + 1] / 65535); fe.push(0, .5, .3); }
    for (const i of A.ropeIndex) I.push(i + base);
    const n = knot.length; geo = new THREE.BufferGeometry(); const put = (name, k, a, live) => { const t = new THREE.BufferAttribute(a, k); if (live) t.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, t); return a; };
    pos = put('position', 3, new Float32Array(n * 3), true); nor = put('normal', 3, new Float32Array(n * 3), true); geo.setAttribute('skN', geo.attributes.normal); gone = put('gone', 4, new Float32Array(n * 4), true); pale = put('pale', 1, new Float32Array(n), true); put('uv', 2, Float32Array.from(uv)); put('feather', 3, Float32Array.from(fe)); geo.setIndex(new THREE.BufferAttribute(Uint16Array.from(I), 1)); geo.userData.lite = { full: I.length, forms: [] }; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  }
  async function load() {
    const D = await openRags(await get(URL_)); if (dead) return false; build(D);
    if (typeof createImageBitmap === 'function' && D.web.length) { const b = await createImageBitmap(new Blob([D.web], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (dead) { b.close?.(); return false; } map = new THREE.Texture(b); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true; once(map); }
    mat = dress(look.toon({ kind: 'cloth', map, side: THREE.DoubleSide, alphaTest: .5 }).clone(), 'rags2', U); mat.alphaToCoverage = true;
    mat.sk?.u.skTint.value.set(1.42, 1.08, .86); mat.sk?.u.skP.value.set(0, 0, .10, 0); // old wool: no shine at all, only its own folds
    const make = m => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.raycast = () => {}; o.userData.always = true; o.visible = false; return o; };
    mesh = make(mat); mesh.name = 'poor clothes'; mesh.receiveShadow = true;
    if (look.outline && look.tier !== 'low' && look.inked !== false) { const l = look.outline(mesh, .5); l.removeFromParent(); pen = make(dress(l.material.clone(), 'rags2', U, true)); pen.name = 'poor clothes line'; w.scene.add(pen); }
    w.scene.add(mesh); return true;
  }
  const ready = load().catch(e => { console.warn('rags', e); return false; });

  // What would stick out of the wool lies under it as long as it is there: a few locks at the sides, and a boot in a big step (that one goes through her own
  // dress too). It is her own row of numbers for this picture only; her hair and her legs stay what they are.
  const LEG = [12, 15], TUCK = [[24, .54], [25, .34], [26, .34], [27, .40]], AHEAD = -.08, BEHIND = -.13, hip = [.058, 1.082, -.017], foot = [.096, .108, -.024]; let mine = NaN;
  function tuck(row, k) {
    if (row[24 * 16] === mine) return; for (const [b, s] of TUCK) { const o = b * 16, q = 1 - (1 - s) * k; row[o] *= q; row[o + 1] *= q; row[o + 2] *= q; } mine = row[24 * 16];
    const fx = row[8], fz = row[10], l = hypot(fx, fz) || 1, at = (o, r, x, a) => row[o + a] * x + row[o + 4 + a] * r[1] + row[o + 8 + a] * r[2] + row[o + 12 + a], hx = at(0, hip, 0, 0), hy = at(0, hip, 0, 1), hz = at(0, hip, 0, 2);
    LEG.forEach((b, side) => { const f = (b + 2) * 16, x = (side ? -1 : 1) * foot[0], y = at(f, foot, x, 1), d = ((at(f, foot, x, 0) - hx) * fx + (at(f, foot, x, 2) - hz) * fz) / l; if (hy - y >= .5) { const over = (d - clamp(d, BEHIND, AHEAD)) * k; for (const [o, q] of [[f, 1], [f - 16, .8], [f - 32, .3]]) { row[o + 12] -= fx / l * over * q; row[o + 14] -= fz / l * over * q; }
      const thin = 1 - .5 * k * step(.03, .20, abs(over)); for (const o of [f, f - 16]) for (const c of [0, 1, 2, 8, 9, 10]) row[o + c] *= thin; }
      const q = k * step(.74, .54, hy - y) * step(.42, .32, d) * .97; if (q > 0) for (const o of [f, f - 16, f - 32]) for (let c = 0; c < 4; c++) for (let a = 0; a < 3; a++) row[o + c * 4 + a] -= (row[o + c * 4 + a] - (c < 3 ? 0 : [hx, hy, hz][a])) * q; }); // who sits keeps her feet; who kneels has her legs folded away under her
  }

  const X = [0, 0, 0], Y = [0, 0, 0], Z = [0, 0, 0];
  function fly(b, M, hx, hz, face, ground) { // a piece on its way: torn off, a feather, and up. a 0 .. 1
    const a = b.a, n = b.n, k = b.base * 3; let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += pos[k + i * 3]; cy += pos[k + i * 3 + 1]; cz += pos[k + i * 3 + 2]; } cx /= n; cy /= n; cz /= n;
    const dx = cx - hx, dz = cz - hz, r0 = max(.08, hypot(dx, dz)); let g = Math.atan2(dx, dz) - face; g -= Math.round(g / 2 / PI) * 2 * PI; const front = step(1.15, .55, abs(g)), up = a * a * (1.5 - .5 * a), s = step(.06, .42, a), low = clamp(1.3 - (cy - ground), 0, 1.3);
    // to her left first, then up: her face stays free
    const y = cy - (.05 + .15 * front) * sin(PI * clamp(a * (4 - 2.4 * front))) + up * (1 - front * step(.6, .2, a)) * (1 - .52 * b.last) * (1.05 + low + .75 * b.odd) + .07 * sin(a * 8 + b.odd * 9) * a, wait = g < .6 && front < .5 ? step(1.75, 2.2, y - ground) : 1; // who comes from her right passes only above her crown
    let go = g + front * (1.45 - g) * step(.0, .34, a) + up * wait * (1.35 + .7 * b.odd); const tall = y - ground, side = g < 0 && front < .5 ? -1.1 : 1.1; if (abs(go) < 1.1) go += (side - go) * step(1.28, 1.46, tall) * step(2.15, 1.95, tall) * step(.04, .25, a); // never before her face
    const turn = face + go, r = r0 + (.30 + .16 * b.odd) * step(0, .35, a) + up * (.45 + .45 * b.odd), x = hx + sin(turn) * r, z = hz + cos(turn) * r;
    const tip = .30 + sin(a * 7 + b.odd * 20) * .60, spin = turn + PI / 2 + a * 2.4 * (b.odd - .3), c = cos(tip), roll = b.odd * 6 + a * 3; Y[0] = sin(spin) * c; Y[1] = sin(tip); Y[2] = cos(spin) * c; X[0] = cos(spin); X[1] = 0; X[2] = -sin(spin); const nx = Y[1] * X[2], ny = Y[2] * X[0] - Y[0] * X[2], nz = -Y[1] * X[0], cq = cos(roll * .5), sq = sin(roll * .5); X[0] = X[0] * cq + nx * sq; X[1] = ny * sq; X[2] = X[2] * cq + nz * sq; Z[0] = X[1] * Y[2] - X[2] * Y[1]; Z[1] = X[2] * Y[0] - X[0] * Y[2]; Z[2] = X[0] * Y[1] - X[1] * Y[0];
    const small = 1 - step(.88, 1, a), long = (.175 + .075 * ((b.odd * 7.3) % 1)) * small, wide = long * .19, first = 1 - .25 * s;
    for (let i = 0; i < n; i++) { const o = k + i * 3, u = (i % (b.wide + 1)) / b.wide * 2 - 1, v = ((i / (b.wide + 1)) | 0) / b.rows - .5, h = (.9 * v * v - .10) * long * .85 + u * u * wide * .5, fx = X[0] * u * wide - Y[0] * v * long + Z[0] * h, fy = X[1] * u * wide - Y[1] * v * long + Z[1] * h, fz = X[2] * u * wide - Y[2] * v * long + Z[2] * h;
      pos[o] = x + (pos[o] - cx) * first * (1 - s) + fx * s; pos[o + 1] = y + (pos[o + 1] - cy) * first * (1 - s) + fy * s; pos[o + 2] = z + (pos[o + 2] - cz) * first * (1 - s) + fz * s; nor[o] += (Z[0] - nor[o]) * s; nor[o + 1] += (Z[1] - nor[o + 1]) * s; nor[o + 2] += (Z[2] - nor[o + 2]) * s; }
  }
  function draw(M, ground) {
    const p = C.P, v = C.V, n = rope.base; for (let i = 0; i < n; i++) { const o = i * 3, q = knot[i] * 3; pos[o] = p[q]; pos[o + 1] = p[q + 1]; pos[o + 2] = p[q + 2]; nor[o] = v[q]; nor[o + 1] = v[q + 1]; nor[o + 2] = v[q + 2]; }
    for (const [o, l] of mid) { let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; for (let i = 0; i < l.length; i += 2) { const q = l[i], g = l[i + 1]; x += p[q] * g; y += p[q + 1] * g; z += p[q + 2] * g; a += v[q] * g; b += v[q + 1] * g; c += v[q + 2] * g; } const h = 1 / (hypot(a, b, c) || 1); pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; nor[o] = a * h; nor[o + 1] = b * h; nor[o + 2] = c * h; }
    const hx = M[HIPS * 16 + 12] + M[HIPS * 16 + 4] * 1.13, hz = M[HIPS * 16 + 14] + M[HIPS * 16 + 6] * 1.13, face = Math.atan2(M[8], M[10]), fr = new Map(), at = k => { let f = fr.get(k); if (!f) fr.set(k, f = rope.frame(k)); return f; };
    const ra = clamp((fray - rope.birth) / .30), lift = ra * ra * .55, open = 1 + .55 * step(0, 1, ra);
    if (ra < 1) for (let i = 0; i < rope.n; i++) { let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; for (const [k, g, l, m] of rope.tie[i]) { const f = at(k), yx = f[4] * f[2] - f[5] * f[1], yy = f[5] * f[0] - f[3] * f[2], yz = f[3] * f[1] - f[4] * f[0]; x += g * (p[k * 3] + f[0] * l[0] + f[3] * l[1] + yx * l[2]); y += g * (p[k * 3 + 1] + f[1] * l[0] + f[4] * l[1] + yy * l[2]); z += g * (p[k * 3 + 2] + f[2] * l[0] + f[5] * l[1] + yz * l[2]); a += g * (f[0] * m[0] + f[3] * m[1] + yx * m[2]); b += g * (f[1] * m[0] + f[4] * m[1] + yy * m[2]); c += g * (f[2] * m[0] + f[5] * m[1] + yz * m[2]); }
      const o = (rope.base + i) * 3; pos[o] = hx + (x - hx) * open; pos[o + 1] = y - lift; pos[o + 2] = hz + (z - hz) * open; nor[o] = a; nor[o + 1] = b; nor[o + 2] = c; }
    else for (let i = 0; i < rope.n * 3; i++) pos[rope.base * 3 + i] = i % 3 === 0 ? hx : i % 3 === 1 ? ground : hz;
    for (const b of bits) if (b.a > 0) fly(b, M, hx, hz, face, ground); geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  }
  function tears() { // which pieces are on their way, and which borders are torn by it
    if (was === fray) return; was = fray; for (const b of bits) { b.a = clamp((fray - b.birth) / LIFE); b.tear = step(-.07, .04, fray - b.birth) * (1 + 1.1 * step(0, .16, b.a)); }
    for (const b of bits) { const s = step(.05, .40, b.a); for (let i = 0; i < b.n; i++) { const o = b.base + i; pale[o] = s; for (let k = 0; k < 4; k++) gone[o * 4 + k] = fray > 0 ? max(b.tear, b.by[k]?.tear || 0) : 0; } } const r = clamp((fray - rope.birth) / .30); for (let i = 0; i < rope.n; i++) for (let k = 0; k < 4; k++) gone[(rope.base + i) * 4 + k] = r > 0 ? 9 * r * r : 0; geo.attributes.gone.needsUpdate = geo.attributes.pale.needsUpdate = true;
  }
  return {
    ready, get calls() { return (mesh?.visible ? 1 : 0) + (pen?.visible ? 1 : 0); }, get tris() { return this.calls * (geo ? geo.index.count / 3 : 0); }, get mesh() { return mesh; }, get strips() { return bits.length; },
    shown(k) { on = clamp(+k || 0); return this; }, hood(k) { hood = clamp(+k || 0); return this; }, fray(k) { fray = clamp(+k || 0); return this; },
    update() {
      if (!mesh || dead) return; const row = P.row?.(), f = row ? on * row[DATA + 3] : 0, see = f > .015 && fray < 1 && (P.on ?? true) && P.seen !== false; mesh.visible = see; if (pen) pen.visible = see && f > .99 && fray < .6 && (P.d ?? 0) < 7; if (!see) return;
      const ground = Number.isFinite(P.y) ? P.y : figure.root?.position?.y ?? 0; /* where she is drawn: in the film her root stands somewhere else */ tuck(row, f * (1 - soft(fray * 1.6))); C.hang(row, hood, ground); tears(); draw(row, ground); U.rgFade.value = f;
    },
    dispose() { if (dead) return; dead = true; for (const o of [mesh, pen]) o?.removeFromParent(); geo?.dispose(); mat?.dispose(); pen?.material.dispose(); map?.dispose(); mesh = pen = null; },
  };
}
