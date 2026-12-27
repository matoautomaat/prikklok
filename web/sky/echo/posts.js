// CLOUD GARDEN: the posts of a stall. In a simpler form (thin.js) a post that is thinner than what may move goes flat or goes altogether, and the roof on it
// floats. So a small loose part, long and still about a dot wide, of which less than half of the skin stays, stays as it was: a dozen triangles or three.
//   posts(pos, idx) -> kept(cell, now), or null: it has no such parts     pos: x, y, z of every corner; idx: the whole list; now: the simpler list, of the same corners
//                      -> (corner) => is it on such a part? or null: there are none
export const SMALL = 64, LONG = 3, WIDE = .35, SKIN = .5; // triangles; cells long; cells wide; of its skin
const skin = (p, a, b, c) => { a *= 3; b *= 3; c *= 3; const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2], k = y * w - z * v, l = z * u - x * w, m = x * v - y * u; return Math.sqrt(k * k + l * l + m * m) / 2; };

export function posts(pos, idx) {
  const n = pos.length / 3, up = new Int32Array(n), low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9], root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, spots = new Map();
  for (let i = 0; i < pos.length; i++) { const c = i % 3; if (pos[i] < low[c]) low[c] = pos[i]; if (pos[i] > high[c]) high[c] = pos[i]; } const f = 4000 / Math.max(high[0] - low[0], high[1] - low[1], high[2] - low[2], 1e-6);
  for (let i = 0; i < n; i++) { const k = (Math.round((pos[i * 3] - low[0]) * f) * 4001 + Math.round((pos[i * 3 + 1] - low[1]) * f)) * 4001 + Math.round((pos[i * 3 + 2] - low[2]) * f), j = spots.get(k); if (j === undefined) spots.set(k, up[i] = i); else up[i] = j; } // corners on one spot are one place
  for (let i = 0; i < idx.length; i += 3) { const a = root(idx[i]); up[root(idx[i + 1])] = a; up[root(idx[i + 2])] = a; }
  const count = new Int32Array(n); for (let i = 0; i < idx.length; i += 3) count[root(idx[i])]++;
  const parts = new Map(); for (let i = 0; i < idx.length; i += 3) { const r = root(idx[i]); if (count[r] > SMALL) continue; let q = parts.get(r); if (!q) parts.set(r, q = { area: 0, left: 0, box: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], long: 0, wide: 0 }); q.area += skin(pos, idx[i], idx[i + 1], idx[i + 2]); for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++) { const v = pos[idx[i + j] * 3 + c]; if (v < q.box[c]) q.box[c] = v; if (v > q.box[3 + c]) q.box[3 + c] = v; } }
  for (const q of parts.values()) [q.long, q.wide] = [0, 1, 2].map(c => q.box[3 + c] - q.box[c]).sort((a, b) => b - a);
  if (![...parts.values()].some(q => q.long > LONG * WIDE * q.wide && q.wide > 0)) return null;
  return (cell, now) => {
    for (const q of parts.values()) q.left = 0; for (let i = 0; i < now.length; i += 3) { const q = parts.get(root(now[i])); if (q) q.left += skin(pos, now[i], now[i + 1], now[i + 2]); }
    const keep = new Set(); for (const [r, q] of parts) if (q.long > LONG * cell && q.wide > WIDE * cell && q.left < SKIN * q.area) keep.add(r); return keep.size ? v => keep.has(root(v)) : null;
  };
}
// the simpler list, with those parts as they were
export function mend(idx, now, kept) { const l = []; for (let i = 0; i < now.length; i += 3) if (!kept(now[i])) l.push(now[i], now[i + 1], now[i + 2]); for (let i = 0; i < idx.length; i += 3) if (kept(idx[i])) l.push(idx[i], idx[i + 1], idx[i + 2]); return l; }
