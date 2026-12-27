// Ebbstone Coast, the Hush Pines and their snow. Two shapes: a slim spruce with short boughs, and a broad old one with few heavy boughs. Every bough hangs, and the snow
// lies on its back: that is only colour on the corners, so it costs nothing. Where the trunks stand is PINES (places/skerry.js); the drifts are for the eye, you walk through them.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { PINES } from '../../places/skerry.js';
import { MOVE } from '../../places/skerry_plan.js';
import { toneAt } from '../../places/skerry_ground.js';
const { PI, sin, cos, min, max, hypot, floor } = Math, TAU = PI * 2, SNOW = new T.Color(0xf4f8ff), SHADE = new T.Color(0x8fabe6), RIM = new T.Color(0xc3cfe9) /* as the ground beside it */;
const some = n => { const q = sin(n * 91.7 + 5.1) * 43758.5453; return q - floor(q); };

function shape() { const P = [], N = [], K = [], I = []; return {
  v(x, y, z, nx, ny, nz, c) { const l = hypot(nx, ny, nz) || 1; P.push(x, y, z); N.push(nx / l, ny / l, nz / l); K.push(c.r, c.g, c.b); return P.length / 3 - 1; }, t(...a) { I.push(...a); },
  done() { const g = new T.BufferGeometry(); g.setIndex(I); for (const [k, a] of [['position', P], ['normal', N], ['color', K]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3)); return g; } }; }

function pine(i, s, snow, broad, low) {
  const S = shape(), H = (broad ? 7.4 + 2 * some(i + 40) : 8.6 + 3.2 * some(i + 40)) * s, wide = (broad ? 2.5 + .5 * some(i + 77) : 1.75 + .35 * some(i + 77)) * s, n = low ? 5 : 7, rows = (broad ? 3 : 4) + (low ? 0 : 1), from = broad ? .47 : .42, lx = .5 * (some(i) - .5) * s, lz = .5 * (some(i + 3) - .5) * s;
  const deep = new T.Color(0x1d4338).lerp(new T.Color(0x2c5148), some(i + 9)).lerp(new T.Color(0x2c5160), snow * .5), leaf = new T.Color(0x3a7046).lerp(new T.Color(0x5b8a50), some(i + 19)).lerp(new T.Color(0x3f7a72), snow * .55), c = new T.Color(), bend = y => (y / H) ** 2;
  // the trunk: snow is blown against one side of it
  { const m = 5, bark = new T.Color(0x6d4c3b), grey = new T.Color(0x57463f), r = [], y1 = H * .8; for (const [y, w, k] of [[-.5, .32, 0], [y1, .1, 1]]) for (let j = 0; j < m; j++) { const a = j / m * TAU + i, x = sin(a), z = cos(a); r.push(S.v(x * w * s + lx * bend(max(0, y)), y, z * w * s + lz * bend(max(0, y)), x, .1, z, c.copy(j % 2 ? bark : grey).lerp(SNOW, snow * .75 * max(0, x * .4 - z * .9) * (1 - k * .5)))); } for (let j = 0; j < m; j++) { const a = j, b = (j + 1) % m; S.t(r[a], r[b], r[b + m], r[a], r[b + m], r[a + m]); } }
  for (let k = 0; k < rows; k++) { const u = k / (rows - 1), Y = H * (from + (.86 - from) * u ** .92), r = wide * (1 - .8 * u) * (.94 + .14 * some(i * 7 + k)), h = H * (broad ? .2 : .19) * (1 - .3 * u), x0 = lx * bend(Y), z0 = lz * bend(Y), turn = i + k * 2.4, up = h * (k === rows - 1 ? 1.5 : .85);
    const top = S.v(x0, Y + up, z0, 0, 1, 0, c.copy(deep).lerp(SNOW, snow * (k === rows - 1 ? .9 : .3))), L = [];
    for (let j = 0; j < n; j++) { const a = turn + j / n * TAU + .22 * (some(i * 11 + k * 5 + j) - .5), b = turn + (j - .5) / n * TAU, q = r * (.82 + .3 * some(i * 3 + k * 17 + j)), load = snow > .08 ? min(1, snow * 1.5) * (.35 + .65 * (some(i * 5 + k * 3 + j) > .22 - snow * .2)) : 0, sx = sin(a), sz = cos(a);
      L.push([S.v(x0 + sin(b) * r * .7, Y - h * .16, z0 + cos(b) * r * .7, sin(b), .5, cos(b), c.copy(leaf).lerp(deep, .55)), S.v(x0 + sx * q * .62, Y + h * .3, z0 + sz * q * .62, sx * .55, 1, sz * .55, c.copy(leaf).lerp(SNOW, load)), S.v(x0 + sx * q, Y - h * (.4 + .16 * some(i + k * 9 + j)), z0 + sz * q, sx, .4, sz, c.copy(leaf).lerp(SNOW, load * .16))]); } // the rim stays green, the snow lies behind it
    for (let j = 0; j < n; j++) { const [a, b, t] = L[j], e = L[(j + 1) % n][0]; S.t(top, a, b, top, b, e, a, t, b, b, t, e); }
    if (!k) { const d = c.copy(deep).multiplyScalar(.62).clone(), m = S.v(x0, Y + h * .25, z0, 0, -1, 0, d); L.forEach(([, , t], j) => { const A = L[j][0], B = L[(j + 1) % n][0]; S.t(m, t, A, m, B, t); }); } // from below you look into the dark of it
  }
  if (snow > .15) { const r = (.95 + .5 * some(i + 61)) * s, m = low ? 7 : 10, y = .24 + .2 * snow, o = S.v(0, y, 0, 0, 1, 0, SNOW), l = []; for (let j = 0; j < m; j++) { const a = j / m * TAU, q = r * (.88 + .2 * some(i * 13 + j)), lee = max(0, cos(a - .7)); l.push(S.v(sin(a) * q, -.14, cos(a) * q, sin(a), 1.3, cos(a), c.copy(RIM).lerp(SHADE, .6 * lee))); } for (let j = 0; j < m; j++) S.t(o, l[j], l[(j + 1) % m]); } // snow heaped against the foot
  return S.done();
}

export function layPines({ C, part, flat, low }) {
  const g = C.ground, WIND = .7;
  part('pines', M => PINES.forEach(([x, z, s, snow], i) => M.put(pine(i, s, snow, some(i + 200) < .42, low), 0xffffff, x, g(x, z), z, { own: true })), flat);
  // the blue shade of a pine on the snow, painted, so that the weakest phones (they draw no shadows) have it too: dark at the trunk, gone at its edge
  if (low) part('shades', M => { const deep = new T.Color(0x86a0dc), edge = new T.Color(0xaebfe8); for (const [i, [x, z, s, snow]] of PINES.entries()) { if (snow < .3 || toneAt(x, z) !== 'snow') continue; const a = 2.2, l = (2.6 + some(i)) * s, w = 1.15 * s; M.sheet(3, 2, (u, v) => { const p = u * l * 1.5 - .3, q = (v * 2 - 1) * w * (.35 + 1.1 * sin(PI * min(1, u * .8 + .12))); return [x + sin(a) * p + cos(a) * q, z + cos(a) * p - sin(a) * q, v === .5 && u < 1 ? deep : edge, .04]; }, g); } }, flat, false);
  // drifts: long low backs across the wind, white where it comes from, blue behind the crest
  const palace = [MOVE.snow?.[0] ?? 0, MOVE.snow?.[1] ?? 0], road = (x, z) => { let d = 99; for (const t of C.trails) for (let i = 1; i < t.pts.length; i++) { const a = t.pts[i - 1], b = t.pts[i], dx = b[0] - a[0], dz = b[2] - a[2], k = max(0, min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(x - a[0] - dx * k, z - a[2] - dz * k)); } return d; };
  part('drifts', M => { const most = low ? 44 : 90, col = new T.Color(); let n = 0;
    for (let i = 0; i < 900 && n < most; i++) { const x = -142 + 128 * some(i + 300), z = -112 - 112 * some(i + 1300), l = 2.4 + 3 * some(i + 2300), w = 1.1 + .9 * some(i + 3300), a = WIND + .5 * (some(i + 4300) - .5), ux = cos(a), uz = -sin(a), up = .36 + .3 * some(i + 5300);
      if (![[0, 0], [l, 0], [-l, 0], [0, w], [0, -w]].every(([p, q]) => { const X = x + ux * p + sin(a) * q, Z = z + uz * p + cos(a) * q, t = toneAt(X, Z); return (t === 'snow' || t === 'thin') && Math.abs(g(X, Z) - g(x, z)) < .9 && g(X, Z) > -.3; }) || road(x, z) < l * .6 + 2.4 || hypot(x - palace[0] + 54, z - palace[1] + 43) < 47 || C.homes.some(h => hypot(h.x - x, h.z - z) < h.r + 2) || C.finds.some(h => hypot(h.x - x, h.z - z) < l + 1.2)) continue; n++;
      M.sheet(low ? 5 : 8, low ? 2 : 4, (u, v) => { const t = u * 2 - 1, e = Math.sqrt(max(0, 1 - t * t)), q = (v * 2 - 1) * w * (.12 + .88 * e) + .5 * t * t * w, p = t * l, k = v < .5 ? v * 2 : 2 - v * 2; return [x + ux * p + sin(a) * q, z + uz * p + cos(a) * q, col.copy(SNOW).lerp(SHADE, v > .7 ? .9 : 0).lerp(RIM, k < .1 || e < .1 ? .9 : 0).clone(), up * e * k - (k < .1 ? .06 : 0)]; }, g); } }, flat, false);
}
