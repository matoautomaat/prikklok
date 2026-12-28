// CLOUD GARDEN: which way a simpler form looks. (thin.js) At the edge of a flat-sided stone several corners lie on one spot, one for each side. When a corner between them goes, a triangle may end up
// on the wrong one: a wall in the shade wears the light of the top. So afterwards every triangle takes, on the same spot, the corner that looks the way it does itself.
// It costs no triangle and moves nothing; only corners of the same colour and the same place in the picture are taken.
//   const F = facing(pos, at, extra)     at: of every corner its spot; extra (thin.js): the first with `way` says which way it looks     F(list): changes the list itself
export const WRONG = .45, BETTER = .25, LIKE = .08; // looks less than this the way of its triangle: wrong · so much better must the other be · how far its colour and such may differ (a sum of squares)
export function facing(pos, at, extra) {
  const N = extra.find(q => q.way)?.a, rest = extra.filter(q => !q.way); if (!N) return () => 0; let from = null, all = null; // the corners of every spot, one after the other
  const sort = () => { let n = 0; for (let i = 0; i < at.length; i++) n = Math.max(n, at[i] + 1); from = new Uint32Array(n + 1); for (let i = 0; i < at.length; i++) from[at[i] + 1]++; for (let i = 0; i < n; i++) from[i + 1] += from[i]; const to = from.slice(0, n); all = new Uint32Array(at.length); for (let i = 0; i < at.length; i++) all[to[at[i]]++] = i; };
  const like = (a, b) => { let s = 0; for (const q of rest) for (let k = 0; k < q.size; k++) { const d = q.a[a * q.size + k] - q.a[b * q.size + k]; s += d * d; } return s <= LIKE; };
  return I => {
    if (!from) sort(); let turned = 0; for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-12) continue; x /= l; y /= l; z /= l; const way = v => N[v * 3] * x + N[v * 3 + 1] * y + N[v * 3 + 2] * z;
      for (let j = i; j < i + 3; j++) { const v = I[j], w = way(v); if (w >= WRONG) continue; let best = w + BETTER, to = -1; const p = at[v]; for (let k = from[p]; k < from[p + 1]; k++) { const q = all[k], s = way(q); if (s > best && like(v, q)) { best = s; to = q; } } if (to >= 0) { I[j] = to; turned++; } }
    } return turned; };
}
