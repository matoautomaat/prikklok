// Ebbstone Coast, the Hush Pines and their snow: a slim spruce with short boughs, and a broad old one with heavy boughs (echo/pinery.js). Where the trunks stand is PINES
// (places/skerry.js); the drifts are for the eye, you walk through them.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { nearby } from '../cells.js';
import { createPinery, trunkOf } from '../pinery.js';
import { PINES } from '../../places/skerry.js';
import { MOVE } from '../../places/skerry_plan.js';
import { toneAt } from '../../places/skerry_ground.js';
const { PI, sin, cos, min, max, hypot, floor } = Math, TAU = PI * 2, SNOW = new T.Color(0xf4f8ff), SHADE = new T.Color(0x8fabe6), RIM = new T.Color(0xc3cfe9) /* as the ground beside it */;
const some = n => { const q = sin(n * 91.7 + 5.1) * 43758.5453; return q - floor(q); };

// the boughs: echo/pinery.js, the same as on the Giants' Mountain
export function layBoughs({ C, w, all, low }) { const P = createPinery({ w, all, low, soon: nearby(C, low ? 130 : 175) }); PINES.forEach(([x, z, s, snow], i) => P.tree(x, C.ground(x, z), z, { i, s, snow })); P.done(); return P; }

export function layPines({ C, part, flat, low }) {
  const g = C.ground, WIND = .7;
  part('pines', M => PINES.forEach(([x, z, s, snow], i) => M.put(trunkOf(i, s, snow, low), 0xffffff, x, g(x, z), z, { own: true })), flat);
  // the blue shade of a pine on the snow, painted, so that the weakest phones (they draw no shadows) have it too: dark at the trunk, gone at its edge
  if (low) part('shades', M => { const deep = new T.Color(0x86a0dc), edge = new T.Color(0xaebfe8); for (const [i, [x, z, s, snow]] of PINES.entries()) { if (snow < .3 || toneAt(x, z) !== 'snow') continue; const a = 2.2, l = (2.6 + some(i)) * s, w = 1.15 * s; M.sheet(3, 2, (u, v) => { const p = u * l * 1.5 - .3, q = (v * 2 - 1) * w * (.35 + 1.1 * sin(PI * min(1, u * .8 + .12))); return [x + sin(a) * p + cos(a) * q, z + cos(a) * p - sin(a) * q, v === .5 && u < 1 ? deep : edge, .04]; }, g); } }, flat, false);
  // drifts: long low backs across the wind, white where it comes from, blue behind the crest
  const palace = [MOVE.snow?.[0] ?? 0, MOVE.snow?.[1] ?? 0], road = (x, z) => { let d = 99; for (const t of C.trails) for (let i = 1; i < t.pts.length; i++) { const a = t.pts[i - 1], b = t.pts[i], dx = b[0] - a[0], dz = b[2] - a[2], k = max(0, min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(x - a[0] - dx * k, z - a[2] - dz * k)); } return d; };
  part('drifts', M => { const most = low ? 44 : 90, col = new T.Color(); let n = 0;
    for (let i = 0; i < 900 && n < most; i++) { const x = -142 + 128 * some(i + 300), z = -112 - 112 * some(i + 1300), l = 2.4 + 3 * some(i + 2300), w = 1.1 + .9 * some(i + 3300), a = WIND + .5 * (some(i + 4300) - .5), ux = cos(a), uz = -sin(a), up = .36 + .3 * some(i + 5300);
      if (![[0, 0], [l, 0], [-l, 0], [0, w], [0, -w]].every(([p, q]) => { const X = x + ux * p + sin(a) * q, Z = z + uz * p + cos(a) * q, t = toneAt(X, Z); return (t === 'snow' || t === 'thin') && Math.abs(g(X, Z) - g(x, z)) < .9 && g(X, Z) > -.3; }) || road(x, z) < l * .6 + 2.4 || hypot(x - palace[0] + 54, z - palace[1] + 43) < 47 || C.homes.some(h => hypot(h.x - x, h.z - z) < h.r + 2) || C.finds.some(h => hypot(h.x - x, h.z - z) < l + 1.2)) continue; n++;
      M.sheet(low ? 5 : 8, low ? 2 : 4, (u, v) => { const t = u * 2 - 1, e = Math.sqrt(max(0, 1 - t * t)), q = (v * 2 - 1) * w * (.12 + .88 * e) + .5 * t * t * w, p = t * l, k = v < .5 ? v * 2 : 2 - v * 2; return [x + ux * p + sin(a) * q, z + uz * p + cos(a) * q, col.copy(SNOW).lerp(SHADE, v > .7 ? .9 : 0).lerp(RIM, k < .1 || e < .1 ? .9 : 0).clone(), up * e * k - (k < .1 ? .06 : 0)]; }, g); } }, flat, false);
}
