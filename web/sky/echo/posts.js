// CLOUD GARDEN: the posts of a stall. In a simpler form (thin.js) a post that is thinner than what may move goes flat or goes altogether, and the roof on it
// floats. So a small loose part, long and still about a dot wide, of which less than half of the skin stays, stays as it was: a dozen triangles or three.
// And a small loose thing that goes altogether while it is still some dots large, one of a string of peppers, is there: as it was if it is a box, else as eight triangles between its own outermost corners.
//   posts(pos, idx) -> kept(cell, now), or null: it has no such parts     pos: x, y, z of every corner; idx: the whole list; now: the simpler list, of the same corners
//                      -> (corner) => is it on such a part (1: it stays as it was, 2: the eight triangles .stubs come instead)? or null: there are none
export const SMALL = 64, LONG = 3, WIDE = .35, SKIN = .5, GONE = .15, SEEN = [1.1, .55], BOX = 12; // triangles; cells long; cells wide; of its skin · less than this of its skin: it is gone · from so many cells long and wide you would miss it · triangles: so few stay as they are
const skin = (p, a, b, c) => { a *= 3; b *= 3; c *= 3; const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2], k = y * w - z * v, l = z * u - x * w, m = x * v - y * u; return Math.sqrt(k * k + l * l + m * m) / 2; };

export function posts(pos, idx) {
  const n = pos.length / 3, up = new Int32Array(n), low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9], root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, spots = new Map();
  for (let i = 0; i < pos.length; i++) { const c = i % 3; if (pos[i] < low[c]) low[c] = pos[i]; if (pos[i] > high[c]) high[c] = pos[i]; } const f = 4000 / Math.max(high[0] - low[0], high[1] - low[1], high[2] - low[2], 1e-6);
  for (let i = 0; i < n; i++) { const k = (Math.round((pos[i * 3] - low[0]) * f) * 4001 + Math.round((pos[i * 3 + 1] - low[1]) * f)) * 4001 + Math.round((pos[i * 3 + 2] - low[2]) * f), j = spots.get(k); if (j === undefined) spots.set(k, up[i] = i); else up[i] = j; } // corners on one spot are one place
  for (let i = 0; i < idx.length; i += 3) { const a = root(idx[i]); up[root(idx[i + 1])] = a; up[root(idx[i + 2])] = a; }
  const count = new Int32Array(n); for (let i = 0; i < idx.length; i += 3) count[root(idx[i])]++;
  const parts = new Map(); for (let i = 0; i < idx.length; i += 3) { const r = root(idx[i]); if (count[r] > SMALL) continue; let q = parts.get(r); if (!q) parts.set(r, q = { area: 0, left: 0, box: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], long: 0, wide: 0 }); q.area += skin(pos, idx[i], idx[i + 1], idx[i + 2]); for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++) { const v = pos[idx[i + j] * 3 + c]; if (v < q.box[c]) q.box[c] = v; if (v > q.box[3 + c]) q.box[3 + c] = v; } }
  for (const q of parts.values()) [q.long, q.wide] = [0, 1, 2].map(c => q.box[3 + c] - q.box[c]).sort((a, b) => b - a);
  if (![...parts.values()].some(q => q.wide > 0)) return null; const tip = new Map(); // of a part: its outermost corners, +x -x +y -y +z -z
  const tips = r => { let t = tip.get(r); if (t) return t; t = Array(6).fill(-1); const far = Array(6).fill(-1e9); for (let i = 0; i < idx.length; i++) if (root(idx[i]) === r) for (let c = 0; c < 6; c++) { const a = c >> 1, s = c & 1 ? -1 : 1, p = idx[i] * 3, v = s * (pos[p + a] + .2 * pos[p + (a + 1) % 3]); if (v > far[c]) { far[c] = v; t[c] = idx[i]; } } tip.set(r, t); return t; };
  return (cell, now) => {
    for (const q of parts.values()) q.left = 0; for (let i = 0; i < now.length; i += 3) { const q = parts.get(root(now[i])); if (q) q.left += skin(pos, now[i], now[i + 1], now[i + 2]); }
    const keep = new Map(), stubs = []; for (const [r, q] of parts) if (q.long > LONG * cell && q.wide > WIDE * cell && q.left < SKIN * q.area) keep.set(r, 1); else if (q.left < GONE * q.area && q.long > SEEN[0] * cell && q.wide > SEEN[1] * cell) { if (count[r] <= BOX) { keep.set(r, 1); continue; } keep.set(r, 2);
      const t = tips(r); for (let k = 0; k < 8; k++) { const a = t[k & 1], b = t[2 + (k >> 1 & 1)], c = t[4 + (k >> 2)]; if (a !== b && b !== c && a !== c) stubs.push(...((k ^ k >> 1 ^ k >> 2) & 1 ? [a, c, b] : [a, b, c])); } }
    if (!keep.size) return null; const kept = v => keep.get(root(v)) || 0; kept.stubs = stubs; return kept;
  };
}
// the simpler list, with those parts as they were
export function mend(idx, now, kept) { const l = []; for (let i = 0; i < now.length; i += 3) if (!kept(now[i])) l.push(now[i], now[i + 1], now[i + 2]); for (let i = 0; i < idx.length; i += 3) if (kept(idx[i]) === 1) l.push(idx[i], idx[i + 1], idx[i + 2]); if (kept.stubs) for (const v of kept.stubs) l.push(v); return l; }
