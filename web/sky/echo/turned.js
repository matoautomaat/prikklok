// CLOUD GARDEN: the back of a building. (web only; it knows nothing of the rules)
// The card throws away every triangle that looks away from you, but only after all its corners were worked out: half of a ghost house or a big wheel, in every picture. So the list of such a thing
// is put in order once, by the way its triangles look (at most 26 ways), and a group that looks away from the lens as a whole is not asked for. It moves nothing and takes away nothing you could see.
//   sides(pos, idx, from, count, base) -> groups, or null     puts idx[from .. from + count) in order; base: what the corners in idx are counted from. A group: { off, count, x, y, z: its middle, r: how far it reaches, a, b, c: the way it looks, s, k: sine and cosine of how far a triangle in it may differ, m: how far one may lie before the middle }
//   lensIn(m, o, e, out)     the lens e as the thing itself sees it (m: numbers of matrices, o: where its one begins), false if it is mirrored or flat
//   away(g, e)               does the whole group look away from there
export const TURN = { off: false }; // to compare
export const LEAST = 400, MOST = 4, FEW = 10, MANY = 48, WIDE = 2.5, STROKES = 40; // triangles from which it is worth it · of a thing there are so many at most · a smaller group goes with the rest, that never looks away · a group of more triangles than this, and wider (metres), is cut in two · in so many strokes one thing may go at most
export function sides(pos, idx, from, count, base = 0) {
  const n = count / 3, V = new Float32Array(count * 3), N = new Float32Array(count), old = idx.slice(from, from + count), ways = Array.from({ length: 27 }, () => []), way = v => (v > .38 ? 2 : v < -.38 ? 0 : 1); // V: all corners, one after the other
  for (let i = 0; i < count; i++) { const v = old[i] - base; V[i * 3] = pos.getX(v); V[i * 3 + 1] = pos.getY(v); V[i * 3 + 2] = pos.getZ(v); }
  for (let t = 0; t < n; t++) {
    const j = t * 9, x = V[j], y = V[j + 1], z = V[j + 2], ux = V[j + 3] - x, uy = V[j + 4] - y, uz = V[j + 5] - z, vx = V[j + 6] - x, vy = V[j + 7] - y, vz = V[j + 8] - z;
    let a = uy * vz - uz * vy, b = uz * vx - ux * vz, c = ux * vy - uy * vx; const l = Math.sqrt(a * a + b * b + c * c); if (l > 1e-9) { a /= l; b /= l; c /= l; } else a = b = c = 0; /* so thin that its way is not sure: with the rest */ N[t * 3] = a; N[t * 3 + 1] = b; N[t * 3 + 2] = c; ways[way(a) * 9 + way(b) * 3 + way(c)].push(t);
  }
  const rest = ways[13], out = []; let to = 0; ways.forEach((l, k) => { if (k !== 13 && l.length < FEW) { for (const t of l) rest.push(t); l.length = 0; } });
  const group = (l, sure) => { if (!l.length) return; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (const t of l) for (let j = t * 9, e = j + 9; j < e; j += 3) { const x = V[j], y = V[j + 1], z = V[j + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, c = w >= h && w >= d ? 0 : h >= d ? 1 : 2; if (l.length > MANY && Math.max(w, h, d) > WIDE) { // a smaller spot: the lens sees all of it from about the same side
      const half = (c ? c === 1 ? y0 + y1 : z0 + z1 : x0 + x1) * 1.5, A = [], B = []; for (const t of l) (V[t * 9 + c] + V[t * 9 + 3 + c] + V[t * 9 + 6 + c] < half ? A : B).push(t); if (A.length && B.length) { group(A, sure); group(B, sure); return; } }
    const g = { off: to, count: l.length * 3, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.sqrt(w * w + h * h + d * d) / 2, a: 0, b: 0, c: 0, s: 0, k: -1, m: 0 };
    if (sure) { let a = 0, b = 0, q = 0; for (const t of l) { a += N[t * 3]; b += N[t * 3 + 1]; q += N[t * 3 + 2]; } const e = Math.sqrt(a * a + b * b + q * q) || 1; g.a = a /= e; g.b = b /= e; g.c = q /= e; let k = 1, m = -1e9; for (const t of l) { const u = N[t * 3], v = N[t * 3 + 1], o = N[t * 3 + 2], j = t * 9; k = Math.min(k, a * u + b * v + q * o); for (let i = j; i < j + 9; i += 3) m = Math.max(m, u * (g.x - V[i]) + v * (g.y - V[i + 1]) + o * (g.z - V[i + 2])); }
      g.k = Math.max(-1, k - .002); g.s = Math.sqrt(1 - g.k * g.k); g.m = m + .004 * g.r + .001; }
    for (const t of l) { idx[from + to] = old[t * 3]; idx[from + to + 1] = old[t * 3 + 1]; idx[from + to + 2] = old[t * 3 + 2]; to += 3; } out.push(g); };
  ways.forEach((l, k) => group(l, k !== 13)); // neighbours in the list look about the same way: what is left goes in few strokes
  return out.length > 1 ? out : null;
}
export function away(g, e) { // the triangle that looks most towards the lens still looks away from it
  if (g.k <= 0) return false; const x = e[0] - g.x, y = e[1] - g.y, z = e[2] - g.z, L = Math.sqrt(x * x + y * y + z * z), c = (x * g.a + y * g.b + z * g.c) / (L || 1); if (c >= g.k) return false; return L * (c * g.k + Math.sqrt(Math.max(0, 1 - c * c)) * g.s) + g.m < 0;
}
export function lensIn(m, o, e, out) {
  const a = m[o], b = m[o + 4], c = m[o + 8], d = m[o + 1], f = m[o + 5], g = m[o + 9], h = m[o + 2], i = m[o + 6], j = m[o + 10], x = e.x - m[o + 12], y = e.y - m[o + 13], z = e.z - m[o + 14], A = f * j - g * i, B = g * h - d * j, C = d * i - f * h, det = a * A + b * B + c * C; if (!(det > 1e-9)) return false;
  out[0] = (A * x + (c * i - b * j) * y + (b * g - c * f) * z) / det; out[1] = (B * x + (a * j - c * h) * y + (c * d - a * g) * z) / det; out[2] = (C * x + (b * h - a * i) * y + (a * f - b * d) * z) / det; return true;
}
