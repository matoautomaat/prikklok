// WOLKENTUIN, the big lands: what a land three times as long and wide stands on. A place describes itself once and gets its ground, ridges, regions, roads,
// harbour and turtle from here. No picture in this file: the service uses it as well. The plan, the maps and all fields: docs/world/PLAN.md, section 5.
//
//   const B = bigLand(C, K, { key, edition, size, extra, hills, ridges, regions, passes, roads, mark, mains, moved })
//     mid     [x, z] the middle of the turtle (0, 0)      wharf  [x, z] where you start (the rim south of the middle); quay, gate, signs and ship go along. All numbers are places in the world
//     extra   [[x, z, r]]                   ground beside the lawn of the turtle          hills  [[x, z, r, h]]   soft hills; h below 0: a hollow
//     ridges  [{ pts, w, h, look }]         rock with steep sides that you go round (w: how wide, h: how high)
//     regions [{ key, x, z, r, mood, name: [en, zh], light, sound }]      passes [{ key, from, to, x, z, r, name }]: where you go from one to the other
//     roads   [{ from, to, w, pts }]        mark  { key, x, z, h, name }  the one thing you see from everywhere      mains [{ key, x, z }]
//     moved   [{ key, from: [x, z], r, to: [x, z] }]   an old piece that lies somewhere else now: everything on it goes along, and so do old saves
//   High ground of your own: K.land(...) as always; pieces wider than 40 m (once C.big is set) are light further on by themselves; .vast = false keeps one whole.
//   B.at(x, z) the ground   B.go(key, x, z) -> [x, z]  where an old spot of that piece lies   B.regionAt(x, z)   B.blend(x, z) -> [{ region, k }], together 1
//   settle(C, was)          where somebody who was saved at `was` stands now: { x, y, z, yaw }, never in the air, in rock or in water
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the service
import { floorAt, P } from '../sim.js';
import { turtle, lawn } from './turtle.js';
import { harbour } from './harbour.js';

const { hypot, max, min, abs, ceil, PI, sin, cos } = Math;
export const SOFT = 14;       // metres over which one region turns into the next
export const RIM = 54;        // how far the lawn of a turtle of size 1 goes at the wharf
const smooth = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };

export function bigLand(C, K, o) {
  const { key, size = 3, edition = 2, extra = [], hills = [], ridges = [], regions = [], passes = [], roads = [], mains = [], moved = [], mark = null, yaw = 0, h = 7, mid: [mx, mz] = [0, 0] } = o, dz = RIM * (size - 1), [wx, wz] = o.wharf || [mx, mz + 40 + dz];
  const land = K.land({ x: mx, y: 0, z: mz, blobs: [...lawn(size), ...extra.map(([x, z, r]) => [x - mx, z - mz, r])], h, ragged: .5, hills: hills.map(([x, z, ...q]) => [x - mx, z - mz, ...q]) }); land.vast = true; /* nature.js: near and far form for each piece of 24 m */ land.area = regions[0]?.key; land.top = quick(land);
  const at = (x, z) => land.top(x, z);
  // a ridge: a row of round blocks that melt together, its top a little up and down, its foot in the ground
  C.ridges = ridges.map(q => { const l = beads(q.pts, q.w * .42), [x, z] = l[l.length >> 1], low = min(...l.map(p => at(...p))), s = K.land({ x, y: low + q.h, z, h: q.h + 1.5, blobs: l.map(([a, b], i) => [a - x, b - z, q.w * (.5 + .07 * sin(i * 2.3))]), ragged: .6, look: q.look || 'grass', hills: l.filter((_, i) => i % 5 === 2).map(([a, b], i) => [a - x, b - z, q.w * .7, i % 2 ? .9 : .4]) }); s.ridge = true; s.name = 'ridge'; return s; });
  for (const r of roads) { K.path(r.w || 3.4, ...r.pts); C.trails.push({ from: r.from, to: r.to, w: r.w || 3.4, pts: r.pts.map(([x, z]) => [x, at(x, z), z]) }); }

  // ---- regions: the nearest edge counts, and near a border there is a little of both
  C.areas = regions.map(r => ({ y: 0, mood: 'meadow', ...r, name: 'area_' + r.key })); C.texts = { ...C.texts };
  for (const r of [...regions, ...passes]) if (Array.isArray(r.name)) C.texts['area.' + r.key] = r.name; if (mark?.name) C.texts['mark.' + mark.key] = mark.name;
  const away = (a, x, z) => hypot(a.x - x, a.z - z) - a.r;
  const areaAt = (x, z) => { let b = C.areas[0], d = 1e9; for (const a of C.areas) { const e = away(a, x, z); if (e < d) { d = e; b = a; } } return b; }; C.areaAt = areaAt;
  const blend = (x, z) => { let d = 1e9; for (const a of C.areas) d = min(d, away(a, x, z)); const l = []; let sum = 0; for (const a of C.areas) { const k = smooth(1 - (away(a, x, z) - d) / SOFT); if (k > 0) { l.push({ region: a, k }); sum += k; } } for (const q of l) q.k /= sum; return l; };

  // ---- where the ship lies: as it was, at the new rim
  C.start = { x: 0, z: 40 }; C.jetty = { x: 0, y: 0, z: 50 }; // everything is worked out where it always lay (a signpost looks at where you start), and then moved as a whole
  { const H = harbour(C, key); for (const q of [H, H.gate, H.ship, ...H.signs]) { q.x += wx; q.z += wz - 40; } }
  C.start = { x: wx, y: at(wx, wz), z: wz, yaw: PI }; C.jetty = { x: wx, y: 0, z: wz + 10, yaw: 0 };
  turtle(C, { x: mx, y: 0, z: mz, size, yaw, rim: 1.3 / size }); // a low rim: the land looks out over it

  const go = (k, x, z) => { const m = moved.find(q => q.key === k); return [x + m.to[0] - m.from[0], z + m.to[1] - m.from[1]]; };
  C.edition = edition; C.moved = moved; C.big = { key, size, regions: C.areas, passes, mains, mark, blend };
  return { land, at, go, regionAt: areaAt, blend };
}
// points at even steps along a line
export function beads(pts, step) {
  const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = max(1, ceil(hypot(bx - ax, bz - az) / step)); for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); } return out;
}
// A big land has a hundred hills and its height is asked all the time: only those that reach this square are looked at. The same sum in the same order as kit.js,
// so the same last digit. Hills may still be added afterwards: then the squares are laid out again.
function quick(s) {
  const SIDE = 16; let grid = null, n = -1;
  const lay = () => { grid = new Map(); n = s.hills.length; for (let i = 0; i < n; i++) { const [a, b, r] = s.hills[i], x = s.x + a, z = s.z + b; for (let u = Math.floor((x - r) / SIDE); u <= Math.floor((x + r) / SIDE); u++) for (let v = Math.floor((z - r) / SIDE); v <= Math.floor((z + r) / SIDE); v++) { const k = u * 4096 + v; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(s.hills[i]); } } };
  return (px, pz) => { if (s.hills.length !== n) lay(); let v = s.y; const l = grid.get(Math.floor(px / SIDE) * 4096 + Math.floor(pz / SIDE)); if (!l) return v;
    for (let i = 0; i < l.length; i++) { const h = l[i], a = px - s.x - h[0], b = pz - s.z - h[1], q = a * a + b * b, rr = h[2] * h[2]; if (q >= rr) continue; const u = 1 - q / rr; if (u > 0) v += h[3] * u * u * (3 - 2 * u); } return v; };
}

// ------------------------------------------------------------------ old saves
const inside = (C, x, z, y, room = .5) => { for (const s of C.near(x, z)) { if (s.gone) continue; /* also ground: who was saved where a hill with cliffs stands now is in it */ const top = s.kind === 'land' ? s.top(x, z) : s.kind === 'ramp' ? min(s.y0, s.y1) : s.cy; if (top <= y + P.STEP || top - s.h >= y + P.H) continue;
  if (s.kind === 'land') { if (s.sd(x, z, y) < room) return true; continue; } const dx = x - s.cx, dz = z - s.cz, c = cos(s.cyaw || 0), q = sin(s.cyaw || 0); if (s.kind === 'cyl' ? hypot(dx, dz) < s.r + room : abs(dx * c - dz * q) < s.hx + room && abs(dx * q + dz * c) < s.hz + room) return true; } return false; };
const drowned = (C, x, z, y) => { if (C.bay?.(x, z)) return true; for (const w of C.water || []) if (y < w.y + .1) for (const [a, b, r] of w.blobs) if (hypot(w.x + a - x, w.z + b - z) < r) return true; return false; };
// a floor at about y where you can stand: not in something, not in water, level enough, and not in the den of a giant
export function safe(C, x, z, y, most = 3) {
  const f = floorAt(C, x, z, y + most); if (!(f > y - most) || f <= (C.sea?.(z) ?? -1e9)) return null; if (inside(C, x, z, f) || drowned(C, x, z, f)) return null;
  for (const s of C.ridges || []) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.sd(x, z) < .6) return null; // nobody wakes up on top of a ridge
  for (const [a, b] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) if (!(abs(floorAt(C, x + a, z + b, f + .6) - f) < .8)) return null;
  for (const g of C.guards || []) if (g.giant && abs(g.y - f) < 6 && hypot(g.x - x, g.z - z) < (g.r || 8)) return null; return f;
}
export function settle(C, was) {
  const yaw = was.yaw || 0; let { x, y, z } = was, old = (was.edition || 1) < (C.edition || 1) && !C.stays?.(was.x, was.y, was.z); /* stays: a land of which only one piece moved */
  if (!old && abs(floorAt(C, x, z, y + .6) - y) < 1.2 && !inside(C, x, z, y + .1, -.1)) return { x, y, z, yaw }; // nothing changed here
  if (old) { let m = null, d = 1e9; for (const q of C.moved || []) { const e = hypot(q.from[0] - x, q.from[1] - z) - q.r; if (e < d) { d = e; m = q; } } if (m) { x += m.to[0] - m.from[0]; z += m.to[1] - m.from[1]; } }
  const w = !old && C.wake?.(x, z); if (w) { [x, z] = w; y = 0; } // over water that was a palace or a bridge: at the head of its way
  for (const [most, wide] of old ? [[14, 60], [80, 60]] : [[3, 12], [80, 60]]) for (let r = 0; r <= wide; r += r < 6 ? 1 : 2) for (let i = 0, n = r ? ceil(r * 2.2) + 5 : 1; i < n; i++) { const a = i / n * 2 * PI, u = x + sin(a) * r, v = z + cos(a) * r, f = safe(C, u, v, min(y, 60), most); if (f != null) return { x: u, y: f, z: v, yaw }; } // first at your own height, then whatever lies below you
  const s = C.start; return { x: s.x, y: s.y, z: s.z, yaw: s.yaw };
}
