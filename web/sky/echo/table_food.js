// CHEN'S GARDEN: a dish that is really eaten. The food on a plate is made of loose pieces (art/sky/resto_in_cast.py): a hill or a layer of sauce,
// and on it shrimps, slices, dumplings, strands. Here they are found once; with every bite the next piece is gone and the hill becomes lower.
//   const D = piecesOf(part)      part: { n, P, I, … } of resto_in.js (metres, the eater sits on the +z side)
//   D.at(left) -> the same kind of part with what is left (0..1), made once for every step      D.next(left) -> [x, y, z] what the sticks take now
// No picture, no three.js: it runs in a test.
const { hypot, max, min, ceil, round } = Math;
export const STEPS = 16, soft = k => k * k * (3 - 2 * k);

export function piecesOf(q) {
  const id = new Map(), at = new Int32Array(q.n), up = []; // points that lie on each other are one point; what hangs together by its triangles is one piece
  for (let i = 0; i < q.n; i++) { const k = `${round(q.P[i * 3] * 2e4)},${round(q.P[i * 3 + 1] * 2e4)},${round(q.P[i * 3 + 2] * 2e4)}`; if (!id.has(k)) { id.set(k, up.length); up.push(up.length); } at[i] = id.get(k); }
  const root = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }; for (let i = 0; i < q.I.length; i += 3) { const a = root(at[q.I[i]]), b = root(at[q.I[i + 1]]), c = root(at[q.I[i + 2]]); up[b] = a; up[c] = a; }
  const by = new Map(); for (let i = 0; i < q.n; i++) { const r = root(at[i]); let g = by.get(r); if (!g) by.set(r, g = { v: [], x0: 9, x1: -9, y0: 9, y1: -9, z0: 9, z1: -9 }); g.v.push(i); const x = q.P[i * 3], y = q.P[i * 3 + 1], z = q.P[i * 3 + 2]; g.x0 = min(g.x0, x); g.x1 = max(g.x1, x); g.y0 = min(g.y0, y); g.y1 = max(g.y1, y); g.z0 = min(g.z0, z); g.z1 = max(g.z1, z); }
  const all = [...by.values()], loose = [], bed = []; for (const g of all) { g.x = (g.x0 + g.x1) / 2; g.y = (g.y0 + g.y1) / 2; g.z = (g.z0 + g.z1) / 2; const wide = max(g.x1 - g.x0, g.z1 - g.z0); g.flat = g.y1 - g.y0 < 0.006; ((g.flat || wide > 0.095) && hypot(g.x, g.z) < 0.03 ? bed : loose).push(g); }
  if (!bed.length && loose.length < 3) bed.push(...loose.splice(0)); // a drink: it only sinks
  loose.sort((a, b) => (b.y - a.y) * 1.5 + (b.z - a.z) * 0.5); // from the top, and first what lies before you
  const hill = bed.filter(g => !g.flat), top = max(0.012, ...hill.map(g => g.y1)), piece = new Int32Array(q.n); loose.forEach((g, r) => { for (const i of g.v) piece[i] = r + 1; }); const layer = new Uint8Array(q.n); for (const g of bed) for (const i of g.v) layer[i] = g.flat ? 2 : 1;
  const left_ = l => round(max(0, min(1, l)) * STEPS) / STEPS, gone = l => loose.length - ceil(loose.length * min(1, l * 1.04)), low = l => [0.55 + 0.45 * l, hill.length ? 0.28 + 0.72 * l : 1], made = new Map();
  const D = { loose, bed, top,
    at(l) {
      l = left_(l); if (l >= 1) return q; let o = made.get(l); if (o) return o; const g = gone(l), [kx, ky] = low(l), P = q.P.slice(), I = [];
      for (let i = 0; i < q.n; i++) { const r = piece[i], j = i * 3; if (r) { const c = loose[r - 1]; P[j] += c.x * (kx - 1) * 0.6; P[j + 1] += c.y * (ky - 1) * 0.9; P[j + 2] += c.z * (kx - 1) * 0.6; } else if (layer[i] === 1) { P[j] *= kx; P[j + 1] *= ky; P[j + 2] *= kx; } else { P[j] *= 0.7 + 0.3 * l; P[j + 2] *= 0.7 + 0.3 * l; } }
      for (let i = 0; i < q.I.length; i += 3) { const r = piece[q.I[i]]; if (!r || r > g) I.push(q.I[i], q.I[i + 1], q.I[i + 2]); }
      made.set(l, o = { ...q, P, I: Uint16Array.from(I) }); return o;
    },
    next(l) { l = left_(l); const [kx, ky] = low(l), g = loose[gone(l)]; return g ? [g.x * (1 + (kx - 1) * 0.6), g.y * (1 + (ky - 1) * 0.9), g.z * (1 + (kx - 1) * 0.6)] : [0, top * ky * 0.85, 0.022 * kx]; } };
  return D;
}
// how a mouthful of it looks between the sticks, and what you eat it with
export const BITES = { noodles: 'strand', scampi: 'shrimp', dumplings: 'dumpling', rolls: 'slice', duck: 'slice', babi: 'slice', soup: 'broth', curry: 'bite', rice: 'rice' };
export const biteOf = kind => BITES[kind] || 'bite', spoons = kind => kind === 'soup', slurps = kind => kind === 'noodles' || kind === 'soup';
