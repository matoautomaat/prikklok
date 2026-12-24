// WOLKENTUIN: who lives on the isles, where everybody is at what time, and which way they walk there. Rules only, no picture: the tests ask it everything.
// 12 people, spread over all the parts, so that you meet somebody now and then and it is never busy. Nobody has a name.
//   PEOPLE[id]      { age: 'kid' | 'grown' | 'old', walk, run (m/s), with: [things], gait }
//   PLACES          what stands ready where (furniture and spots), all x, z, yaw in the world
//   dayOf(id, phase, wet) -> [what, place]      phase: morning noon dusk night
//   createRoads(C).route(from, to) -> [[x, y, z] ...]      over the roads, on the right side of them
const kid = { age: 'kid', walk: 1.15, run: 3.3, gait: { bounce: 1.55, arms: 1.25, lift: 1.25, kick: 1.15, fly: 0.20 } }, grown = { age: 'grown', walk: 1.22, run: 2.9, gait: {} }, old = { age: 'old', walk: 0.78, run: 1.2, gait: { old: 1, step: 0.90, arms: 0.55, lift: 0.62, wide: 0.022 } };
const P = (base, things, more = {}) => ({ ...base, ...more, with: things, gait: { ...base.gait, ...more.gait } });
export const PEOPLE = {
  v01: P(kid, ['stick', 'umbrella'], { run: 3.4 }), v02: P(kid, ['stick', 'umbrella'], { run: 3.5 }), v03: P(kid, ['stick', 'umbrella'], { run: 3.0, gait: { bounce: 1.8, step: 0.94 } }), v04: P(kid, ['kite', 'string', 'spool', 'umbrella']), v05: P(kid, ['net', 'butterfly', 'umbrella'], { run: 2.9 }),
  v06: P(grown, ['mug'], { run: 3.05, walk: 1.35, gait: { bounce: 1.1, kick: 1.1 } }), v07: P(grown, ['mug', 'umbrella', 'lantern', 'box'], { gait: { arms: 0.9 } }), v08: P(grown, ['mug', 'umbrella', 'box'], { gait: { wide: 0.012 } }),
  v09: P(old, ['umbrella', 'lantern', 'box']), v10: P(old, ['umbrella', 'mug'], { walk: 0.82 }), v11: P(grown, ['rod', 'string', 'float', 'lantern'], { walk: 1.05 }), v12: P(grown, ['brush', 'palette', 'lantern', 'umbrella']), v13: P(grown, ['book', 'umbrella', 'lantern']), v14: P(grown, ['hat', 'umbrella'], { walk: 1.1 }),
  v15: P(old, ['piece', 'umbrella', 'lantern'], { walk: 0.85 }), v16: P(grown, ['piece', 'umbrella']), v17: P(old, ['umbrella', 'lantern', 'box'], { walk: 0.9, gait: { old: 0.6 } }), v18: P(grown, ['umbrella', 'lantern', 'box']), v19: P(grown, ['lantern', 'umbrella', 'box'], { walk: 1.05 }), v20: P(grown, ['grass', 'umbrella', 'mug'], { gait: { wide: 0.012 } }),
  v21: P(grown, ['basket', 'umbrella', 'lantern', 'box'], { walk: 1.15 }), v22: P(grown, ['staff', 'umbrella', 'lantern', 'box'], { walk: 1.3 }), v23: P(grown, ['umbrella', 'lantern', 'box'], { walk: 0.98 }), v24: P(kid, ['umbrella'], { walk: 0.98, run: 2.7, gait: { bounce: 1.8, step: 0.92 } }),
};
export const IDS = ['v04', 'v06', 'v07', 'v08', 'v09', 'v10', 'v11', 'v13', 'v17', 'v18', 'v19', 'v21']; // who is out there now: half of them, the owner found it too busy. The others are ready, only their names have to be put back here
const { PI, sin, cos, hypot, atan2, max, min, round } = Math;
const to = (x, z, a, b) => atan2(a - x, b - z); // the turn that looks from x, z at a, b
// kind: a piece of furniture (village_things.js) or nothing. seats: how far aside of the middle, from left to right; the free one is yours
export const PLACES = {
  bench: { kind: 'bench', x: 8.6, z: 12.4, yaw: -PI / 2 - 0.25, high: 0.44, seats: [-0.72, -0.10], mine: 0.66 },
  wall: { kind: 'wall', x: 8.6, z: -23.6, yaw: -PI / 2 + 0.2, high: 0.62, seats: [-0.80, -0.12], mine: 0.72 },
  tag: { x: -7, z: -24.8, r: 5.2 }, kite: { x: -3.4, z: 32.6, r: 3.2 }, stars: { x: 0.4, z: 34.8, yaw: 0.5, r: 1 },
  tree: { x: -60.35, z: 19.75, yaw: to(-59, 21.6, -60.35, 19.75) }, nap: { x: -68.5, z: 17.5, yaw: 2.2 }, moth: { x: -74, z: 0.5, r: 4 },
  water: { kind: 'stool', x: -4.6, z: -62.75, yaw: to(-4.6, -62.75, -7.2, -68), high: 0.44, seats: [0], float: [-6.4, -66.4] }, bucket: { kind: 'bucket', x: -3.95, z: -63.1, yaw: 0.4 },
  easel: { kind: 'easel', x: -1.2, z: -60.4, yaw: 0.1 }, sun: { x: 63.6, z: -22.6, yaw: PI / 2 + 0.3 }, seat2: { kind: 'bench', x: 62.2, z: -26.2, yaw: 0.95, high: 0.44, seats: [-0.72, -0.10], mine: 0.66 },
  chess: { kind: 'chess', x: 50.6, z: 32.4, yaw: 0.5 }, bench3: { kind: 'bench', x: 60.2, z: 24.4, yaw: -2.5, high: 0.44, seats: [-0.72, -0.10], mine: 0.66 },
  fire: { x: 5, z: -6, r: 2.35 }, logN: { x: 5, z: -8.6, yaw: 0, high: 0.45, seats: [-0.62, 0.02], mine: 0.74 }, logS: { x: 5, z: -3.4, yaw: PI, high: 0.45, seats: [-0.62, 0.02], mine: 0.74 },
};
// where walkers stop to look at the view: x, z, and where they look
export const VIEWS = [[-3.5, -24, -20, -70], [12.5, 26.4, 30, 60], [34, -4, 60, -40], [-36, 9.6, -70, 20], [-60, -18, -40, -60], [-22, -57.5, -10, -80], [10, -53.4, 20, -20], [33, -47.6, 65, -60], [52, -33, 40, 0], [66, -8.4, 90, 10], [69.4, 8.4, 50, 40], [47, 25.8, 20, 10], [-1.6, 16, 0, 60], [-64, 8, -80, 30], [5.6, 40, 2, 90], [56, 24.6, 80, 50]];
// the round of the runner: camp, wood, waterfall, camp
export const ROUND = [[0.6, 16], [-13, 4], [-36, 13], [-66, 9], [-62, -10], [-50, -36], [-43, -54], [-14, -59.6], [0, -54], [0.4, -26], [0.8, 0]];
const DAY = { // morning, noon, dusk, night
  v01: ['tag tag', 'tag tag', 'tag tag', 'fire W0'], v02: ['tag tag', 'tag tag', 'tag tag', 'fire W1'], v03: ['tag tag', 'tag tag', 'tag tag', 'fire W2'], v04: ['kite kite', 'kite kite', 'kite kite', 'stars 0'], v05: ['moth moth', 'moth moth', 'moth moth', 'stars 1'],
  v06: ['round', 'round', 'round', 'warm E1'], v07: ['roam', 'eat wall 0', 'eat wall 0', 'sit logN 0'], v08: ['with v07', 'with v07', 'with v07', 'sit logN 1'], v09: ['roam', 'eat bench 0', 'sit bench 0', 'sit logS 0'], v10: ['with v09', 'with v09', 'sit bench 1', 'sit logS 1'],
  v11: ['fish water', 'fish water', 'fish water', 'fish water'], v12: ['paint easel', 'paint easel', 'paint easel', 'eat view 5'], v13: ['read tree', 'read tree', 'read tree', 'read tree'], v14: ['nap nap', 'nap nap', 'nap nap', 'nap nap'],
  v15: ['chess 0', 'chess 0', 'chess 0', 'chess 0'], v16: ['chess 1', 'chess 1', 'chess 1', 'chess 1'], v17: ['slow 0', 'sit seat2 0', 'eat seat2 0', 'eat seat2 0'], v18: ['slow 1', 'sit seat2 1', 'with v17', 'with v17'],
  v19: ['roam', 'eat bench3 0', 'eat bench3 0', 'eat bench3 0'], v20: ['feed', 'feed', 'feed', 'feed'], v21: ['eat view 11', 'eat view 11', 'eat view 11', 'eat view 11'], v22: ['roam', 'eat view 4', 'eat view 4', 'eat view 4'], v23: ['eat view 7', 'eat view 7', 'eat view 7', 'fire E0'], v24: ['with v23', 'with v23', 'with v23', 'fire E2'],
};
const HARDY = new Set(['v06', 'v11', 'v09', 'v10', 'v07', 'v08', 'v19', 'v21', 'v22', 'v23', 'v24', 'v20', 'v17', 'v18', 'v12']); // who has an umbrella up, or does not mind: they stay where they are; the others look for a tree
export function dayOf(id, phase, wet = false) { const l = DAY[id], a = l[['morning', 'noon', 'dusk', 'night'].indexOf(phase)] ?? l[1]; if (wet && !HARDY.has(id)) return ['dry']; if (wet && /^(slow|paint|round)/.test(a) && id !== 'v06') return ['dry']; return a.split(' '); }
// ------------------------------------------------------------------ to the restaurant
// 'eat <where from> <seat>': from where you live over the roads to the door, a look at the sign on the way, in, a while later out again, content, and home with what was left.
// Metres of the site (resto_plan.js). way: from the hall through the front room and the arch to the bar room; spots: behind the wall with the hero, where the street does not see you. look: where they stop to look at the sign; step: before the door; lane: who goes in keeps to the right, who comes out too
export const EAT = { look: [15.2, -13.5], sign: [-0.3, 4.2, 1.6], step: [3.3, 1.5], lane: 0.42, door: [0, 0.5, 2.5], hall: [-3.35, 0.75], way: [[-3.4, -1.3], [-4.2, -3.3], [-6.6, -3.2]], spots: [[-7, -1], [-7, 0.05], [-7, 1.1], [-7.05, 2.1]], glass: [[-9.69, -0.62, 1.05, 3.1], [3.1, 10.75, 1.05, 3.1], [0.5, 2.5, 0, 2.85]] };
// does the wall of the front hide this point (site metres) from the lens? Only when the lens is outside on the street
export function behindWall(e, p) { if (!(e[0] > 0.2 && p[0] < -0.3)) return false; if (p[0] < -5.6) return true; const k = e[0] / (e[0] - p[0]), y = e[1] + (p[1] - e[1]) * k, z = e[2] + (p[2] - e[2]) * k; return !EAT.glass.some(([a, b, c, d]) => z > a - 0.45 && z < b + 0.45 && y > c - 0.9 && y < d + 0.9); }
// the places round the fire on the grass: W left, E right
export const FIRESIDE = { W0: 1.62, W1: 2.02, W2: 1.18, E0: -1.45, E2: -1.85, E1: -1.0 };

// ------------------------------------------------------------------ roads
export function createRoads(C, side = 0.75) {
  const N = [], E = []; // the bends and the roads between them
  const node = (x, y, z) => { for (let i = 0; i < N.length; i++) if (hypot(N[i][0] - x, N[i][2] - z) < 2.2 && Math.abs(N[i][1] - y) < 3) return i; N.push([x, y, z]); E.push([]); return N.length - 1; };
  const link = (a, b) => { if (a === b || E[a].some(e => e[0] === b)) return; const l = hypot(N[a][0] - N[b][0], N[a][2] - N[b][2]); E[a].push([b, l]); E[b].push([a, l]); };
  for (const t of C.trails || []) { let last = -1; for (let i = 0; i < t.pts.length; i++) { const [x, y, z] = t.pts[i]; if (i) { const [a, b, c] = t.pts[i - 1], n = max(1, round(hypot(x - a, z - c) / 6)); for (let j = 1; j < n; j++) { const k = node(a + (x - a) * j / n, b + (y - b) * j / n, c + (z - c) * j / n); if (last >= 0) link(last, k); last = k; } } const k = node(x, y, z); if (last >= 0) link(last, k); last = k; } }
  for (let i = 0; i < N.length; i++) if (E[i].length < 2) for (let j = 0; j < N.length; j++) if (j !== i && hypot(N[i][0] - N[j][0], N[i][2] - N[j][2]) < 9 && Math.abs(N[i][1] - N[j][1]) < 3) link(i, j);
  const close = (x, z, y) => { let b = -1, m = 1e9; for (let i = 0; i < N.length; i++) { const d = hypot(N[i][0] - x, N[i][2] - z) + (y == null ? 0 : Math.abs(N[i][1] - y) * 2); if (d < m) { m = d; b = i; } } return b; };
  // the shortest way over the roads: bends, each a little to the right of the middle, so who meets passes
  function route(x, z, gx, gz, y = null, gy = null) {
    if (hypot(gx - x, gz - z) < 11 || !N.length) return [[gx, gy, gz]]; const a = close(x, z, y), b = close(gx, gz, gy); if (a === b) return [[gx, gy, gz]];
    const D = new Float64Array(N.length).fill(1e9), from = new Int32Array(N.length).fill(-1), open = [a]; D[a] = 0; while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (D[open[i]] < D[open[k]]) k = i; const n = open.splice(k, 1)[0]; if (n === b) break; for (const [m, l] of E[n]) if (D[n] + l < D[m] - 1e-6) { if (D[m] > 1e8) open.push(m); D[m] = D[n] + l; from[m] = n; } }
    if (D[b] > 1e8) return [[gx, gy, gz]]; const l = []; for (let n = b; n >= 0; n = from[n]) l.unshift(N[n]);
    if (l.length > 1 && hypot(l[1][0] - x, l[1][2] - z) < hypot(l[1][0] - l[0][0], l[1][2] - l[0][2]) + 1) l.shift(); if (l.length > 1) { const p = l[l.length - 2], q = l[l.length - 1]; if (hypot(gx - p[0], gz - p[2]) < hypot(q[0] - p[0], q[2] - p[2]) + 1) l.pop(); } // not first back, and not past it
    const out = l.map((p, i) => { const q = l[max(0, i - 1)], r = l[min(l.length - 1, i + 1)], dx = r[0] - q[0], dz = r[2] - q[2], m = hypot(dx, dz) || 1; return [p[0] - dz / m * side, p[1], p[2] + dx / m * side]; }); out.push([gx, gy, gz]); return out;
  }
  return { nodes: N, links: E, close, route };
}
