// CHEN'S GARDEN: where guests and servers can walk. The ground is cut in small squares; what stands on it (the same solids you bump
// into) closes them, chairs and corners make them dear. way(from, to) looks for the cheapest walk and pulls it straight.
//   const W = createWay({ solids, seats, plan, box: [x0, z0, x1, z1], start: [x, z] })      metres of the site, no three.js
//   W.way(x, z, tx, tz) -> [x, z, x, z ...] or null      W.free(x, z)      W.near(x, z) -> [x, z] the nearest free place      W.height(x, z)
//   W.beside(seat), W.stand(seat) -> [x, z]      where you stand before you sit down, and where a server stands to serve
import { wallsOf, tablesOf } from './resto_solids.js';

export const GATE = [13.4, 1.5]; // guests come from here, at the street
export const BOX = [-34, -11, 15, 23.4]; // the part of the site where people walk
// what stands in the kitchen as long as the kitchen does not say it itself: stoves, counters, the island
const HOB = [[-25, -4.6, -24.05, 0.4], [-25, -5.1, -15.2, -4.45], [-21.8, 1.25, -16.6, 1.9], [-20.9, -2.05, -18.3, -0.95], [-15.9, -2.3, -15.2, -0.5]].map(([a, b, c, d]) => ({ kind: 'box', x: (a + c) / 2, z: (b + d) / 2, hx: (c - a) / 2, hz: (d - b) / 2, y: 1.07, h: 1 }));
// what stands on the ground: the solids of the parts themselves, or those of the plan as long as a part is not there; and the walls to the street and the garden
export function groundOf(plan, yard, inn, garden, kitchen) {
  const { abs } = Math, l = [...wallsOf(plan), ...(inn?.solids || tablesOf(plan)), ...(kitchen?.solids || kitchen?.SOLIDS || (plan.KITCHEN ? HOB : [])), ...(garden?.solids || [])], wall = (a, b, c, d) => l.push({ kind: 'box', x: (a + c) / 2, z: (b + d) / 2, hx: abs(c - a) / 2 + 0.1, hz: abs(d - b) / 2 + 0.1, y: 3, h: 3 });
  const S = plan.DOORS.street, D = plan.DOORS.garden, F = plan.HOUSE.front, V = plan.HOUSE.veranda;
  wall(F[2], F[1], F[2], S[1]); wall(F[2], S[3], F[2], F[3]); wall(V[2], F[3], F[2], F[3]); wall(V[0], V[3], D[0], V[3]); wall(D[2], V[3], V[2], V[3]); wall(V[2], F[3], V[2], V[3]); wall(F[0], F[1], F[2], F[1]); wall(V[0], V[1], V[0], V[3]);
  if (!garden?.solids && yard) { const p = yard.POND.box, c = yard.PAVILION.counter; wall(p[0], p[1], p[2], p[1]); wall(p[0], p[3], p[2], p[3]); wall(p[0], p[1], p[0], p[3]); wall(p[2], p[1], p[2], p[3]); wall(c[0], c[1], c[2], c[3]); for (const [, x, z, turn, kind] of yard.OUT_TABLES) { const k = plan.KINDS[kind]; l.push({ kind: 'box', x, z, hx: k.hx, hz: k.hz, yaw: turn, y: plan.TABLE_H, h: plan.TABLE_H }); } }
  return l;
}
export function createWay({ solids, seats = [], plan, box, start, cell = 0.2, body = 0.24 }) {
  const [x0, z0, x1, z1] = box, w = Math.ceil((x1 - x0) / cell), h = Math.ceil((z1 - z0) / cell), cost = new Float32Array(w * h).fill(1), shut = new Uint8Array(w * h), { max, min, abs, hypot, floor, cos, sin } = Math;
  const each = (x, z, r, f) => { for (let j = max(0, floor((z - r - z0) / cell)); j <= min(h - 1, floor((z + r - z0) / cell)); j++) for (let i = max(0, floor((x - r - x0) / cell)); i <= min(w - 1, floor((x + r - x0) / cell)); i++) f(j * w + i, x0 + (i + 0.5) * cell - x, z0 + (j + 0.5) * cell - z); };
  for (const s of solids) {
    if (s.kind === 'ramp' || s.y < 0.42 || s.y - (s.h ?? 1) > 1.7) continue; // you walk over it, or under it
    const c = cos(s.yaw || 0), n = sin(s.yaw || 0), hx = s.kind === 'cyl' ? 0 : s.hx, hz = s.kind === 'cyl' ? 0 : s.hz, r = s.kind === 'cyl' ? s.r : 0;
    each(s.x, s.z, hypot(hx, hz) + r + body + 0.35, (i, dx, dz) => { const a = max(0, abs(dx * c - dz * n) - hx), b = max(0, abs(dx * n + dz * c) - hz), d = hypot(a, b) - r; if (d < body) shut[i] = 1; else if (d < body + 0.3) cost[i] += (body + 0.3 - d) * 4; });
  }
  for (const s of seats) each(s.x, s.z, 0.5, (i, dx, dz) => { const d = hypot(dx, dz); if (d < 0.26) shut[i] = 1; else if (d < 0.5) cost[i] += 2.5; });
  const at = (x, z) => { const i = floor((x - x0) / cell), j = floor((z - z0) / cell); return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i; }, X = i => x0 + (i % w + 0.5) * cell, Z = i => z0 + (floor(i / w) + 0.5) * cell;
  const free = (x, z) => { const i = at(x, z); return i >= 0 && !shut[i]; };
  function near(x, z, most = 1.6, ok = null) { if (free(x, z) && !ok) return [x, z]; let best = null, d = most; each(x, z, most, (i, dx, dz) => { const q = hypot(dx, dz) + (cost[i] - 1) * 0.03; if (!shut[i] && q < d && (!ok || ok(X(i), Z(i)))) { d = q; best = i; } }); return best === null ? null : [X(best), Z(best)]; }
  // what nobody can reach from the street (a hole between a table and the wall) is closed
  if (start) { const a = at(...(near(...start) || start)), seen = new Uint8Array(w * h), l = [a]; seen[a] = 1; while (l.length) { const i = l.pop(), x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !shut[j] && !seen[j]) { seen[j] = 1; l.push(j); } } for (let i = 0; i < w * h; i++) if (!seen[i]) shut[i] = 1; }
  // the search: a heap of squares, the cheapest first
  const G = new Float32Array(w * h), from = new Int32Array(w * h), mark = new Uint32Array(w * h), done = new Uint32Array(w * h); let turn = 0; const heap = [], F = [], put = (i, f) => { let n = heap.length; heap.push(i); F.push(f); while (n) { const p = (n - 1) >> 1; if (F[p] <= F[n]) break; [F[p], F[n]] = [F[n], F[p]]; [heap[p], heap[n]] = [heap[n], heap[p]]; n = p; } };
  const pop = () => { const o = heap[0], i = heap.pop(), f = F.pop(); if (heap.length) { heap[0] = i; F[0] = f; for (let n = 0; ;) { let c = n * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && F[c + 1] < F[c]) c++; if (F[c] >= F[n]) break; [F[c], F[n]] = [F[n], F[c]]; [heap[c], heap[n]] = [heap[n], heap[c]]; n = c; } } return o; };
  const NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  function straight(a, b) { const xa = X(a), za = Z(a), dx = X(b) - xa, dz = Z(b) - za, n = Math.ceil(hypot(dx, dz) / cell * 2); let c = 0; for (let k = 1; k < n; k++) { const i = at(xa + dx * k / n, za + dz * k / n); if (i < 0 || shut[i]) return false; c = max(c, cost[i]); } return c < 1.9; }
  function way(x, z, tx, tz) {
    const s = near(x, z), e = near(tx, tz); if (!s || !e) return null; const a = at(...s), b = at(...e), bx = b % w, bz = floor(b / w); turn++; heap.length = F.length = 0; G[a] = 0; mark[a] = turn; from[a] = -1; put(a, 0);
    while (heap.length) {
      const i = pop(); if (i === b) break; if (done[i] === turn) continue; done[i] = turn; const cx = i % w, cz = floor(i / w);
      for (const [dx, dz, l] of NEXT) { const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue; const j = nz * w + nx; if (shut[j] || done[j] === turn || l > 1 && (shut[cz * w + nx] || shut[nz * w + cx])) continue; const g = G[i] + l * cost[j]; if (mark[j] !== turn || g < G[j]) { mark[j] = turn; G[j] = g; from[j] = i; const ax = abs(nx - bx), az = abs(nz - bz); put(j, g + max(ax, az) + 0.414 * min(ax, az)); } }
    }
    if (mark[b] !== turn) return null; const line = []; for (let i = b; i >= 0; i = from[i]) line.push(i); line.reverse();
    const out = [x, z]; let k = 0; while (k < line.length - 1) { let j = min(line.length - 1, k + 40); while (j > k + 1 && !straight(line[k], line[j])) j--; k = j; out.push(X(line[k]), Z(line[k])); } if (out.length < 3) out.push(...e); if (free(tx, tz)) { out[out.length - 2] = tx; out[out.length - 1] = tz; } return out;
  }
  // at a chair, always in its own room (the best free place can lie behind the wall). beside: to sit down; stand: to reach the plate. l: to the side, to the front, how much you dislike it
  function spot(s, l) {
    const f = [sin(s.yaw), cos(s.yaw)], r = [f[1], -f[0]], same = (x, z) => plan.inRoom(x, z) === plan.inRoom(s.x, s.z); let best = null, c = 9;
    for (const [a, b, bad] of l) { const x = s.x + r[0] * a + f[0] * b, z = s.z + r[1] * a + f[1] * b, q = bad + (seats.some(o => o.id !== s.id && hypot(o.x - x, o.z - z) < 0.42) ? 0.8 : 0); if (q < c && free(x, z) && same(x, z)) { c = q; best = [x, z]; } }
    return best || near(s.x - f[0] * 0.3, s.z - f[1] * 0.3, 2.7, same) || [s.x - f[0] * 0.66, s.z - f[1] * 0.66];
  }
  const beside = s => (s.side ??= spot(s, [[0.52, -0.1, 0], [-0.52, -0.1, 0.01], [0.45, -0.45, 0.1], [-0.45, -0.45, 0.11], [0, -0.66, 0.2]]));
  const stand = s => (s.stand ??= spot(s, [[0.62, 0.15, 0.69], [-0.62, 0.15, 0.69], [0.6, -0.15, 0.85], [-0.6, -0.15, 0.85], [0.55, -0.45, 1.05], [-0.55, -0.45, 1.05], [0, -0.75, 1.2], [0.95, 0.1, 1.01], [-0.95, 0.1, 1.01]]));
  // how high the floor is: inside, on the slopes before the doors, outside
  const up = plan.FLOOR, DO = plan.DOORS, slope = (d, over, wide) => (d < 0 || d > over || !wide ? 0 : up * (1 - d / over));
  const height = (px, pz) => { if (plan.inRoom(px, pz, 0.12)) return up; const b = plan.BAR.back; if (px > b[0] - 0.1 && px < plan.WALL_W + 0.1 && pz > b[1] - 0.1 && pz < 1.6) return up; const s = DO.street, g = DO.garden, k = DO.back; return slope(px - s[0], 2.4, pz > s[1] - 0.2 && pz < s[3] + 0.2) || slope(pz - g[1], 0.6, px > g[0] && px < g[2]) || (k ? slope(pz - k[1], 0.6, px > k[0] && px < k[2]) : 0); };
  return { way, free, near, beside, stand, height, w, h, shut, cost, cell, x0, z0 };
}
