// Her figure with finer triangles, for a lens close by: every edge gets a point in the middle that lies on the curve through its two ends (their normals say how it bends). Twice over: sixteen times the triangles, round hair, chin and fingers.
const TOP = 4;
// hair and head bend fully; hands, collar and cloth have small folds of their own and bend only a little
const much = (x, y, z) => y > 1.45 || y > .85 && x > .0 && x < .15 && z > .05 && y < 1.33 ? 1 : y > 1.33 && Math.abs(x) < .16 ? .3 : .4;
export function round(g, times = 2) {
  let A = Object.fromEntries(Object.entries(g.attributes).filter(([, a]) => !a.isInstancedBufferAttribute).map(([k, a]) => [k, { n: a.itemSize, as: a.constructor, is: a.array.constructor, norm: a.normalized, v: Array.from(a.array) }])), I = Array.from(g.index.array), n = A.position.v.length / 3;
  // one bend for all corners that lie on the same place, so that no gap opens where the paint has a seam
  const same = new Map(), id = [], B = []; for (let i = 0; i < n; i++) { const p = A.position.v, k = [0, 1, 2].map(c => Math.round(p[i * 3 + c] * 20000)).join(); if (!same.has(k)) { same.set(k, B.length); B.push([0, 0, 0]); } id.push(same.get(k)); }
  const P = A.position.v, sub = (a, b) => [P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]]; for (let i = 0; i < I.length; i += 3) { const u = sub(I[i + 1], I[i]), v = sub(I[i + 2], I[i]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) B[id[I[i + j]]][k] += c[k]; }
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }; for (let i = 0; i < B.length; i++) B[i] = unit(B[i]);
  for (let r = 0; r < times; r++) { const mid = new Map(), bend = new Map(), J = [], half = (a, b) => { if (a > b) [a, b] = [b, a]; const k = a * 1e6 + b; if (mid.has(k)) return mid.get(k); const m = n++; mid.set(k, m);
      const [ia, ib] = [id[a], id[b]], kb = Math.min(ia, ib) * 1e6 + Math.max(ia, ib), d = sub(b, a), na = B[ia], nb = B[ib], da = d[0] * na[0] + d[1] * na[1] + d[2] * na[2], db = d[0] * nb[0] + d[1] * nb[1] + d[2] * nb[2], turn = na[0] * nb[0] + na[1] * nb[1] + na[2] * nb[2], s = Math.min(1, Math.max(0, (turn + .2) / .6)) / 8 * much((P[a * 3] + P[b * 3]) / 2, (P[a * 3 + 1] + P[b * 3 + 1]) / 2, (P[a * 3 + 2] + P[b * 3 + 2]) / 2), l = Math.hypot(...d);
      let o = [0, 1, 2].map(c => (db * nb[c] - da * na[c]) * s); const w = Math.hypot(...o); if (w > .16 * l) o = o.map(x => x * .16 * l / w); for (let c = 0; c < 3; c++) P.push((P[a * 3 + c] + P[b * 3 + c]) / 2 + o[c]);
      if (!bend.has(kb)) { bend.set(kb, B.length); B.push(unit([0, 1, 2].map(c => na[c] + nb[c]))); } id.push(bend.get(kb));
      for (const k in A) { const q = A[k], v = q.v; if (k === 'position' || k === 'skinIndex' || k === 'skinWeight') continue; if (k === 'aPart') { v.push(v[a * 3], (v[a * 3 + 1] + v[b * 3 + 1]) / 2, v[a * 3 + 2]); continue; } for (let c = 0; c < q.n; c++) v.push((v[a * q.n + c] + v[b * q.n + c]) / 2); }
      const W = new Map(), si = A.skinIndex.v, sw = A.skinWeight.v; for (const x of [a, b]) for (let c = 0; c < TOP; c++) if (sw[x * 4 + c]) W.set(si[x * 4 + c], (W.get(si[x * 4 + c]) || 0) + sw[x * 4 + c]); const l4 = [...W].sort((x, y) => y[1] - x[1]).slice(0, TOP), all = l4.reduce((s, x) => s + x[1], 0) || 1; for (let c = 0; c < TOP; c++) { si.push(l4[c]?.[0] || 0); sw.push(l4[c] ? l4[c][1] / all * 255 : 0); }
      return m; };
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], x = half(a, b), y = half(b, c), z = half(c, a); J.push(a, x, z, x, b, y, z, y, c, x, y, z); } I = J; }
  { const q = A.skinWeight; for (let i = 0; i < q.v.length; i += 4) { const s = q.v[i] + q.v[i + 1] + q.v[i + 2] + q.v[i + 3] || 1; for (let c = 0; c < 4; c++) q.v[i + c] /= s; } q.is = Float32Array; q.norm = false; q.plain = true; } // whole numbers would move a point by millimetres, and small holes would open
  for (const k in A) { const q = A[k], whole = !(q.is === Float32Array), out = new q.is(q.v.length); for (let i = 0; i < out.length; i++) out[i] = whole ? Math.round(q.v[i]) : q.v[i]; g.setAttribute(k, new g.attributes[k].constructor(out, q.n, q.norm)); }
  const inst = g.index.constructor, old = g.index; g.setIndex(new inst(new Uint32Array(I), 1)); return { from: old.count / 3, to: I.length / 3 };
}
