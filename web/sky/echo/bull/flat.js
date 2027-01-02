// WOLKENTUIN, the Horned Kingdom: the ground with fewer triangles where nothing is lost by it. A block of eight, four or two squares a side that is flat, in height and in colour, becomes one square;
// it keeps every corner that a neighbour also uses, so there is never a crack between them. Roads, slopes and the edge of the lava stay as fine as they were. Pure numbers, no THREE.
//   flatter(P, C, cell, nx, nz) -> indices     P, C: three numbers a corner · cell(i, j) -> [a, b, c, d], the corners (i, j) (i, j+1) (i+1, j+1) (i+1, j), or nothing where there is no ground
export const BLOCKS = [8, 4, 2], UP = .012, TINT = [.03, .12, .05]; // squares a side · how far a corner may lie from the flat (metres) · and from its colour: road, ash, black rock
const { abs, min, max } = Math, road = r => max(.13, min(.73, r)); // what the paint (town.js, groundPaint) makes of it: under .13 always earth, over .73 always flagstones, whatever the stone
function corners(cell, i, j, N) { const v = []; for (let a = 0; a <= N; a++) { v.push([]); for (let b = 0; b <= N; b++) { const q = cell(i + min(a, N - 1), j + min(b, N - 1)); if (!q) return null; v[a].push(q[a < N ? (b < N ? 0 : 1) : b < N ? 3 : 2]); } } return v; } // v[a][b]: a squares along x, b along z
function even(P, C, v, N) {
  const A = v[0][0] * 3, B = v[0][N] * 3, D = v[N][0] * 3, E = v[N][N] * 3, w = P[E] - P[A], h = P[E + 2] - P[A + 2];
  for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) {
    const q = v[a][b] * 3, s = (P[q] - P[A]) / w, t = (P[q + 2] - P[A + 2]) / h, on = (L, k) => t >= s ? L[A + k] * (1 - t) + L[B + k] * (t - s) + L[E + k] * s : L[A + k] * (1 - s) + L[D + k] * (s - t) + L[E + k] * t; // the two triangles A-B-E and A-E-D
    if (abs(P[q] - P[v[a][0] * 3]) > 1e-6 || abs(P[q + 2] - P[v[0][b] * 3 + 2]) > 1e-6) return false; // at the rim of the land the squares are bent
    if (abs(P[q + 1] - on(P, 1)) > UP || abs(road(C[q]) - road(on(C, 0))) > TINT[0] || abs(C[q + 1] - on(C, 1)) > TINT[1] || abs(C[q + 2] - on(C, 2)) > TINT[2]) return false;
  }
  return true;
}
export function flatter(P, C, cell, nx, nz) {
  const I = [], all = [], used = new Set(), top = BLOCKS[0];
  const split = (i, j, N) => { if (i >= nx || j >= nz) return; if (N === 1) { const q = cell(i, j); if (q) { all.push({ N, q }); q.forEach(k => used.add(k)); } return; } const v = corners(cell, i, j, N); if (v && even(P, C, v, N)) { all.push({ N, v }); for (const k of [v[0][0], v[0][N], v[N][N], v[N][0]]) used.add(k); return; } const h = N / 2; for (const [a, b] of [[0, 0], [0, h], [h, 0], [h, h]]) split(i + a, j + b, h); };
  for (let i = 0; i < nx; i += top) for (let j = 0; j < nz; j += top) split(i, j, top);
  for (const { N, v, q } of all) {
    const ring = q || [...v[0].slice(0, N), ...v.map(r => r[N]).slice(0, N), ...v[N].slice().reverse().slice(0, N), ...v.map(r => r[0]).reverse().slice(0, N)].filter(k => used.has(k)); // round it, the same way as a small square
    if (ring.length === 4) I.push(ring[0], ring[1], ring[2], ring[0], ring[2], ring[3]); else { const m = v[N / 2][N / 2]; ring.forEach((k, n) => I.push(m, k, ring[(n + 1) % ring.length])); }
  }
  return I;
}
