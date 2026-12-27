// A land made straight from the plan (docs/world/layout.mjs), with nothing on it but ground, ridges, water, roads and a great many trees and stones: to try the
// technique of the big lands before a real one is ready. It is no land of the game. The same file runs in the page when a browser test puts it in the place of a land.
export function sketch({ createKit, bigLand, Math: M = Math }, L, key, { level = 2, trees = 420 } = {}) {
  const K = createKit({ seed: 991, level }), { C } = K, slug = s => s.toLowerCase().replace(/\W+/g, '_');
  Object.assign(C, { seed: 1, open: true, texts: {}, homes: [], finds: [], stones: [], perches: [], spots: [], wonders: [], trails: [], guards: [], cats: [], treasures: [] });
  let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, hills = L.water.map(([x, z, q]) => [x, z, q * 1.3, -1.5]);
  for (let i = 0; i < 60; i++) { const x = (R() - .5) * 400, z = (R() - .5) * 280; if (L.water.every(([a, b, q]) => M.hypot(a - x, b - z) > q + 26)) hills.push([x, z, 14 + R() * 16, .8 + R() * 2.6]); }
  const B = bigLand(C, K, { key, size: L.size, extra: L.extra, hills, ridges: L.ridges.map(pts => ({ pts, w: 12, h: 8 })),
    regions: L.regions.map(([n, x, z, q]) => ({ key: slug(n), x, z, r: q, name: [n, n] })), passes: L.passes.map(([n, x, z]) => ({ key: slug(n), x, z, r: 9, name: [n, n] })), roads: L.roads.map(([from, to, pts]) => ({ from, to, pts })),
    mark: { key: 'mark', x: L.mark[1], z: L.mark[2], h: 46, name: [L.mark[0], L.mark[0]] }, mains: Object.entries(L.mains).map(([k, [x, z]]) => ({ key: k, x, z })), moved: L.moved.map(([k, from, to]) => ({ key: k, from, r: 20, to })) });
  for (const [x, z, q] of L.water) K.water(x, -.6, z, [[0, 0, q]]);
  const near = (x, z) => { let d = 1e9; for (const [, , pts] of L.roads) for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, u = M.max(0, M.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = M.min(d, M.hypot(ax + dx * u - x, az + dz * u - z)); } return d; };
  for (let i = 0, n = 0; i < 9000 && n < trees; i++) { const x = (R() - .5) * 440, z = (R() - .5) * 320; if (B.land.sd(x, z) > -3 || near(x, z) < 4 || L.water.some(([a, b, q]) => M.hypot(a - x, b - z) < q + 2) || C.ridges.some(s => s.sd(x, z) < 1)) continue;
    const k = n++ % 5, s = .8 + R() * .7, name = ['tree_round', 'tree_gold', 'tree_maple', 'rock_a', 'bush'][k]; K.decor(name, x, B.at(x, z) - .05, z, R() * 6, s); if (k < 4) K.cyl(x, B.at(x, z) + 3, z, k < 3 ? .36 * s : 1.1 * s, { look: 'none', h: 3.4 }); }
  K.cyl(L.mark[1], 40, L.mark[2], 7, { look: 'none', h: 42, name: 'mark' });
  for (const m of [[0, 148], ...Object.values(L.mains)]) K.checkpoint({ x: m[0], y: B.at(...m), z: m[1], hx: 3, hz: 3 });
  K.seal({ finish: { x: 0, y: 1e9, z: -900 }, sea: () => -45, wide: 400, zones: [{ key, z1: 400, z0: -400 }] }); C.sketch = B; return C;
}
