// WOLKENTUIN: showing the level bands (rules/wilds.js), small: under the name of the place you walk into, on the big map, and where you choose a land.
//   const B = createBands(C, land); B.at(x, y, z) -> { key, lo, hi, name } of the animals round you, or null    B.marks(y) -> the areas for the map
//   lvText(band) -> 'Lv 5-7'    tintOf(band, level) -> 'easy' | 'right' | 'hard'    chip(band, level) -> html    COLORS
//   createOff(C, nav) -> like nav.find, but not on a road: an animal strolls beside the path, not on it. The same numbers on every phone
import { BANDS, areaOf } from './rules/wilds.js';
import { YARDS, COURTS } from './rules/keep_places.js';

export const COLORS = { easy: '#4d7f73', right: '#a8741a', hard: '#b5402f' };
export const lvText = b => (b.up ? `Lv ${b[0]}+` : b[0] === b[1] ? `Lv ${b[0]}` : `Lv ${b[0]}-${b[1]}`); // up: it goes on from there
// hard: the weakest one there is three levels above you or more; easy: even the strongest is three or more below you
export const tintOf = ([lo, hi], level) => (lo - level >= 3 ? 'hard' : level - hi >= 3 ? 'easy' : 'right');
export const chip = (b, level) => `<i class="sky-lv is-${tintOf(b, level)}">${lvText(b)}</i>`;
const NEAR = 45, KEEP = 4; // so far from its homes an area still counts; so much nearer another one must be before you are there

// the demon castle is one area that rises all the way: at its road you read where it begins (from the last bit of the lawn before the gate on)
const levels = [...YARDS, ...COURTS].map(q => q.level), DEMON = { land: 'castle', key: 'demon', lo: Math.min(...levels), hi: Math.max(...levels), name: null }; DEMON.band = Object.assign([DEMON.lo, DEMON.hi], { up: true });
const road = (D, x, z) => { const f = D.foot, g = D.gate; return x < g.x + 1 || x < f.x + 5 && Math.abs(z - g.z) < 9; };

export function createBands(C, land) {
  const homes = BANDS[land] ? (C.homes || []).map(h => ({ h, a: areaOf(h.id) })).filter(q => q.a && q.a.land === land) : [], list = new Map(); let now = null;
  for (const { h, a } of homes) { const m = list.get(a) || list.set(a, { a, x: 0, y: 0, z: 0, n: 0 }).get(a); m.x += h.x; m.y += h.y; m.z += h.z; m.n++; }
  // the middle of an area can be air or a wall: the mark goes to the home nearest to it
  const marks = [...list.values()].map(({ a, x, y, z, n }) => { x /= n; y /= n; z /= n; const own = homes.filter(q => q.a === a).map(q => q.h).sort((p, q) => Math.hypot(p.x - x, p.y - y, p.z - z) - Math.hypot(q.x - x, q.y - y, q.z - z))[0]; return { a, key: a.key, band: a.band, x: own.x, y: own.y, z: own.z }; });
  return {
    at(x, y, z) {
      if (land === 'isles') { const k = C.areaAt?.(x, z)?.key; return now = marks.find(m => m.key === k)?.a || null; } // there an area is a piece of land of its own
      if (C.demon && road(C.demon, x, z)) return now = DEMON;
      let best = null, d = NEAR, mine = NEAR; for (const { h, a } of homes) { const e = Math.hypot(h.x - x, h.z - z) + Math.abs(h.y - y) * 2; if (a === now && e < mine) mine = e; if (e < d) { d = e; best = a; } }
      return now = now && mine < NEAR && d > mine - KEEP ? now : best;
    },
    marks: y => marks.slice().sort((p, q) => Math.abs(p.y - y) - Math.abs(q.y - y)), // your own floor first: what would lie over it stays away (map.js)
  };
}

export function createOff(C, nav) {
  const S = []; const add = (p, w) => { for (let i = 1; i < p.length; i++) { const [ax, az, ay] = p[i - 1], [bx, bz, by] = p[i], dx = bx - ax, dz = bz - az; S.push([ax, az, dx, dz, dx * dx + dz * dz || 1, w, ay == null ? null : (ay + by) / 2]); } };
  for (const t of C.trails || []) if (!t.held) add(t.pts.map(([x, y, z]) => [x, z, y]), (t.w || 2.4) / 2 + .5); for (const q of C.paths || []) add(q.pts, (q.w || 2.4) / 2 + .5);
  const on = (x, y, z) => { for (const [ax, az, dx, dz, l, w, h] of S) { if (h != null && Math.abs(h - y) > 5) continue; let t = ((x - ax) * dx + (z - az) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - ax - t * dx, ez = z - az - t * dz; if (ex * ex + ez * ez < w * w) return true; } return false; };
  const find = (...a) => { let P = null; for (let i = 0; i < 5; i++) { P = nav.find(...a); if (!P || !on(P.x, P.y, P.z)) return P; } return P; };
  return Object.assign(find, { on });
}
