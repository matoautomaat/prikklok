// CHEN'S GARDEN: the chairs on the terrace can be drawn back. They are baked into the one mesh of the garden; the corners of a chair are looked up the first time
// somebody sits down on it, and from then on they are moved in place: nothing extra is drawn.
//   const C = createChairs(position, index, seats)      C.pull(id, m) -> true when that chair is one of these: m metres back from its table
const { sin, cos, min, max } = Math;
export function createChairs(p, index, seats) {
  const found = new Map(), P = p.array, I = index.array;
  function corners(s) { // everything that hangs together and lies whole inside the room of one chair
    const c = cos(s.yaw), n = sin(s.yaw), inside = v => { const x = P[v * 3] - s.x, z = P[v * 3 + 2] - s.z, a = x * c - z * n, f = x * n + z * c, y = P[v * 3 + 1] - s.y; return a > -0.34 && a < 0.34 && f > -0.42 && f < 0.32 && y > -0.02 && y < 1; };
    const up = new Map(), root = v => { while (up.get(v) !== v) v = up.get(v); return v; }, key = v => `${P[v * 3].toFixed(3)},${P[v * 3 + 1].toFixed(3)},${P[v * 3 + 2].toFixed(3)}`, same = new Map(), bad = new Set(), add = v => { if (!up.has(v)) { up.set(v, v); const k = key(v); if (same.has(k)) up.set(v, root(same.get(k))); else same.set(k, v); } return v; };
    for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]], ok = t.map(inside); if (!ok[0] && !ok[1] && !ok[2]) continue; const r = t.map(v => root(add(v))); up.set(r[1], r[0]); up.set(root(r[2]), root(r[0])); if (!ok[0] || !ok[1] || !ok[2]) bad.add(t[0]); }
    const no = new Set([...bad].map(root)), l = [...up.keys()].filter(v => !no.has(root(v))); return { v: l, x: l.map(v => P[v * 3]), z: l.map(v => P[v * 3 + 2]), dx: -n, dz: -c, m: 0, lo: l.reduce((a, b) => min(a, b), 1e9), hi: l.reduce((a, b) => max(a, b), 0) };
  }
  return { corners: id => found.get(id), pull(id, m) {
    const s = seats.find(q => q.id === id && q.table); if (!s) return false; let q = found.get(id); if (!q) { if (!m) return true; found.set(id, q = corners(s)); } if (q.m === m || !q.v.length) return true;
    q.m = m; q.v.forEach((v, i) => { P[v * 3] = q.x[i] + q.dx * m; P[v * 3 + 2] = q.z[i] + q.dz * m; }); p.addUpdateRange?.(q.lo * 3, (q.hi - q.lo + 1) * 3); p.needsUpdate = true; return true; } };
}
