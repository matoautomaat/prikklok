// One big drawing cut into a few by place, each with its own round, so that what lies behind the lens is not drawn. Points, shade and colours are those of the whole: no seam shows.
//   pieces(geometry, (x, y, z) => key) -> [geometry, ...]      the first corner of a triangle says where it belongs; the old geometry is let go
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
export function pieces(g, keyOf) {
  const p = g.attributes.position, I = g.index?.array, n = I ? I.length : p.count, by = new Map();
  for (let i = 0; i < n; i += 3) { const a = I ? I[i] : i, k = keyOf(p.getX(a), p.getY(a), p.getZ(a)); let l = by.get(k); if (!l) by.set(k, l = []); l.push(a, I ? I[i + 1] : i + 1, I ? I[i + 2] : i + 2); }
  const out = [...by.values()].map(l => {
    const o = new T.BufferGeometry(), id = new Map(), from = []; o.setIndex(l.map(v => { let m = id.get(v); if (m === undefined) { id.set(v, m = from.length); from.push(v); } return m; }));
    for (const k in g.attributes) { const A = g.attributes[k], s = A.itemSize, a = new A.array.constructor(from.length * s); from.forEach((v, m) => { for (let j = 0; j < s; j++) a[m * s + j] = A.array[v * s + j]; }); o.setAttribute(k, new T.BufferAttribute(a, s, A.normalized)); }
    o.computeBoundingSphere(); return o;
  }); g.dispose(); return out;
}
