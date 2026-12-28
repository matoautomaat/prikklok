// WORN: a glove round the fingers and a boot round the foot. They are made of the hand and the foot of the person himself, a few millimetres
// further out and hanging on the same joints with the same weights: so it fits everybody (also your own hero, also a shoe with a heel) and no finger
// or toe comes through, however a hand closes or a foot bends. Flat places get fewer triangles, never where something bends. Plain numbers.
//   shell(g, take, { out, eps, floor })  ->  [{ p: [a, b, c], w: [weights of a, b, c], n: [the light on a, b, c] }]
//     g: { position, skinIndex, skinWeight, index? }   take(i, x, y, z): does this corner belong to it    out: how far out    eps: how much flatter it may get
//     floor: a sole does not go into the ground
const { hypot, abs, round, max, min } = Math;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

export function shell(g, take, { out = 0.004, eps = 0.0012, long = 0.03, joint = 0.26, floor = null } = {}) {
  const P = g.position, I = g.index, n = I ? I.length : P.length / 3, V = [], of = new Map(), F = [], known = new Int32Array(P.length / 3).fill(-2);
  const corner = i => (known[i] > -2 ? known[i] : (known[i] = make(i))), make = i => { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; if (!take(i, ...p)) return -1; const k = p.map(x => round(x * 8000)).join(); let v = of.get(k); if (v === undefined) { const w = new Map(); for (let j = 0; j < 4; j++) { const q = g.skinWeight[i * 4 + j], b = g.skinIndex[i * 4 + j]; if (q > 0) w.set(b, (w.get(b) || 0) + q); } of.set(k, v = V.length); V.push({ p, w, f: new Set(), e: 0 }); } return v; };
  for (let t = 0; t + 2 < n; t += 3) { const f = [0, 1, 2].map(j => corner(I ? I[t + j] : t + j)); if (f.some(v => v < 0) || f[0] === f[1] || f[1] === f[2] || f[0] === f[2]) continue; f.forEach(v => V[v].f.add(F.length)); F.push(f); }
  const face = (f, u = -1, v = -1) => { const [a, b, c] = f.map(q => V[q === u ? v : q].p); return cross(sub(b, a), sub(c, a)); }, apart = (a, b) => { let s = 0; for (const [k, q] of a) s += abs(q - (b.get(k) || 0)); for (const [k, q] of b) if (!a.has(k)) s += q; return s; };
  // out first, on the shape as it is
  for (const v of V) { let s = [0, 0, 0]; for (const f of v.f) { const q = face(F[f]); s = [s[0] + q[0], s[1] + q[1], s[2] + q[2]]; } v.n = unit(s); }
  // then fewer: a corner goes into its neighbour where that changes next to nothing, and where both hang on the same joints
  const round_ = u => { const near = new Map(); for (const f of V[u].f) for (const q of F[f]) if (q !== u) near.set(q, (near.get(q) || 0) + 1); return near; };
  for (let pass = 0; pass < 7; pass++) { let gone = 0; const still = new Set();
    for (let u = 0; u < V.length; u++) { if (!V[u].f.size || V[u].rest || still.has(u)) continue; const near = round_(u); V[u].rest = true; if ([...near.values()].some(c => c !== 2)) continue; // an open edge stays
      let best = -1, least = eps; for (const v of near.keys()) { if (still.has(v)) { V[u].rest = false; continue; } if (hypot(...sub(V[u].p, V[v].p)) > long || apart(V[u].w, V[v].w) > joint) continue; const his = round_(v); let both = 0; for (const q of near.keys()) if (his.has(q)) both++; if (both !== 2) continue;
        let worst = 0; for (const f of V[u].f) { if (F[f].includes(v)) continue; const a = face(F[f], u, v), l = hypot(...a), b = unit(face(F[f])); if (l < 1e-9 || dot(a, b) / l < 0.55) { worst = 9; break; } worst = max(worst, abs(dot(sub(V[u].p, V[v].p), a) / l)); }
        worst += V[u].e; if (worst < least) { least = worst; best = v; } }
      if (best < 0) continue; for (const f of V[u].f) { if (F[f].includes(best)) { for (const q of F[f]) if (q !== u) V[q].f.delete(f); F[f] = null; } else { F[f] = F[f].map(q => (q === u ? best : q)); V[best].f.add(f); } } V[u].f.clear(); V[best].e = max(V[best].e, least); // what was given up adds up
      for (const q of near.keys()) { still.add(q); V[q].rest = false; for (const f of V[q].f) for (const x of F[f]) V[x].rest = false; } gone++; }
    if (!gone) break; }
  for (const v of V) { v.o = v.p.map((x, i) => x + v.n[i] * out); if (floor !== null) v.o[1] = max(v.o[1], min(v.p[1], floor)); v.W = [...v.w].sort((a, b) => b[1] - a[1]); const s = v.W.reduce((a, b) => a + b[1], 0); v.W = v.W.map(([b, q]) => [b, q / s]); }
  return F.filter(Boolean).map(f => ({ p: f.map(q => V[q].o), w: f.map(q => V[q].W), n: f.map(q => V[q].n) }));
}
// cut along a plane, so that two colours meet in a clean line: at(p) is under 0 on one side of it; where(n): only what looks that way
export function cut(L, at, where = null) {
  const out = []; for (const t of L) { const h = t.p.map(at), up = h.map(v => v >= 0), k = up.filter(Boolean).length; if (!k || k === 3 || Math.min(...h.map(abs)) < 2e-4 || (where && !where(unit(cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0])))))) { out.push(t); continue; }
    const a = up.findIndex(v => (k === 1 ? v : !v)), b = (a + 1) % 3, c = (a + 2) % 3, one = j => ({ p: t.p[j], w: t.w[j], n: t.n[j] }), mid = j => { const q = h[a] / (h[a] - h[j]), w = new Map(t.w[a].map(([x, y]) => [x, y * (1 - q)])); for (const [x, y] of t.w[j]) w.set(x, (w.get(x) || 0) + y * q); const l = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), s = l.reduce((x, y) => x + y[1], 0); return { p: t.p[a].map((x, i) => x + (t.p[j][i] - x) * q), w: l.map(([x, y]) => [x, y / s]), n: unit(t.n[a].map((x, i) => x + (t.n[j][i] - x) * q)) }; };
    const A = one(a), B = one(b), C = one(c), x = mid(b), y = mid(c); for (const f of [[A, x, y], [x, B, C], [x, C, y]]) out.push({ p: f.map(v => v.p), w: f.map(v => v.w), n: f.map(v => v.n) }); }
  return out;
}
