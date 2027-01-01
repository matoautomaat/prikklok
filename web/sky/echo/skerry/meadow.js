// Ebbstone Coast, what grows and lies along the way where the land is open: sea lavender in bands, thistles and reeds in the salt grass; crab pots, floats and
// driftwood by the wharf; cushions of thrift and stones with yellow lichen on the slope of the Gull Cliffs. Only for the eye: low, never on a way, gone from far off.
// Most of it stands within ten metres of a way: there you see it, and the wide meadow stays wide. Paint, squares and distance: build.js.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { HUTS } from '../../places/skerry.js';
import { toneAt } from '../../places/skerry_ground.js';
const { PI, sin, cos, abs, hypot, floor } = Math, TAU = PI * 2;
const some = n => { const q = sin(n * 127.1 + 5.7) * 43758.5453; return q - floor(q); };
const up = q => { const N = q.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); return q; }; // lit from above on every side: small things in grass have no dark side
const STEM = up(new T.ConeGeometry(1, 1, 3, 1, true)), HEAD = up(new T.OctahedronGeometry(1, 0)), STAR = up(new T.ConeGeometry(1, 1, 5, 1, true)), PAD = up(new T.SphereGeometry(1, 7, 2, 0, TAU, 0, PI / 2)), LUMP = new T.IcosahedronGeometry(1, 0);
const THISTLE = [0x9fbcf0, 0xb7aef0, 0x9acbe6], SILVER = [0xb9d0b4, 0xa3c09c], LAVENDER = [0xcdb0ee, 0xdcc0f4, 0xb99ae2], THRIFT = [0xffb4cf, 0xf79abd, 0xffe0e8], CREAM = [0xfff3df, 0xffe27a], REED = [0x9aa65c, 0xb7b06a, 0x86964e], DRIFT = [0xb8a892, 0xa89880, 0xc6b8a2], RED = 0xc4513d;
const STEP = 5.4, NEAR = 10; // metres: the net; so close to a way it is full

export function layMeadow({ C, part, paints, low, road, free }) {
  const g = C.ground, { flat, wood } = paints, spots = []; let n = 0;
  for (let z = -166; z < 64; z += STEP) for (let x = -14; x < 276; x += STEP) { n++; const X = x + some(n) * STEP, Z = z + some(n + 4e3) * STEP, k = { sk_wharf: 'wharf', sk_salt: 'salt', sk_cliffs: 'cliff' }[toneAt(X, Z)]; if (!k || hypot(X - 170, Z - 37) < 17 /* the bare sand of the quay */) continue; const d = road(X, Z); if (d < 1.1 || some(n + 8e3) > (d < NEAR ? (k === 'cliff' ? 1.1 : .9) : .26) * (low ? .8 : 1) || !free(X, Z, 1)) continue; spots.push({ x: X, z: Z, n, k, d }); }
  const band = (x, z) => sin(x * .19 + 1.4 * sin(z * .09)) * .7 + sin(z * .23 + 1.2 * sin(x * .11)) * .5; // round 0: a ribbon of flowers that winds through the grass
  // so many flowers on short stems round one spot, all of one kind
  const patch = (M, x, z, n, m, r, h, cols, s) => { for (let i = 0; i < m; i++) { const a = i * 2.4 + n, q = r * Math.sqrt((i + .4) / m), X = x + sin(a) * q, Z = z + cos(a) * q, H = h * (.75 + .5 * some(n * 5 + i)); if (road(X, Z) < .3) continue; M.put(STAR, cols[(n + (i >> 1)) % cols.length], X, g(X, Z) + H, Z, { yaw: a, rx: .3 * sin(a), rz: .3 * cos(a), s: [s, s * .5, s], shade: p => p.y > 0 ? .8 : 1.08 }); } }; // an open flower: its heart a little darker
  const thistle = (M, x, z, n, m) => { for (let i = 0; i < m; i++) { const a = i / m * TAU + n, q = .1 + .2 * some(n + i), H = .4 + .4 * some(n * 3 + i), X = x + sin(a) * q, Z = z + cos(a) * q, y = g(X, Z), tx = X + sin(a) * H * .2, tz = Z + cos(a) * H * .2;
    M.put(STEM, SILVER[i % 2], (X + tx) / 2, y + H / 2, (Z + tz) / 2, { rx: cos(a) * .2, rz: -sin(a) * .2, s: [.05, H, .05], shade: p => .8 + .3 * p.y }); M.put(STAR, SILVER[0], tx, y + H, tz, { yaw: n, s: [.22, .1, .22] }); M.put(HEAD, THISTLE[(n + i) % 3], tx, y + H + .1, tz, { s: [.11, .15, .11], shade: p => .9 + .2 * p.y }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + n; M.put(STEM, SILVER[i % 2], x + sin(a) * .2, g(x, z) + .13, z + cos(a) * .2, { rx: cos(a) * .95, rz: -sin(a) * .95, s: [.11, .5, .11] }); } };
  const reeds = (M, x, z, n, m) => { for (let i = 0; i < m; i++) { const a = i * 2.4 + n, q = .55 * Math.sqrt(i / m), h = 1 + .75 * some(n * 7 + i), X = x + sin(a) * q, Z = z + cos(a) * q, y = g(X, Z); M.put(STEM, REED[i % 3], X, y + h / 2, Z, { rz: .16 * (some(i + n) - .5), rx: .16, s: [.045, h, .045] }); if (i % 3 === 0) M.put(HEAD, 0x7d5a3c, X, y + h, Z + .08 * h, { s: [.055, .19, .055] }); } };
  const tuft = (M, x, z, n, m, h, r, cols, lean = .34) => { for (let i = 0; i < m; i++) { const a = i / m * TAU + n, q = r * (.35 + .65 * some(n + i * 3)), X = x + sin(a) * q, Z = z + cos(a) * q, H = h * (.65 + .55 * some(n * 3 + i)); M.put(STEM, cols[(n + i) % cols.length], X + sin(a) * H * .16, g(X, Z) + H * .44, Z + cos(a) * H * .16, { rx: cos(a) * lean, rz: -sin(a) * lean, s: [.05, H, .05], shade: p => .84 + .34 * p.y }); } };
  const drift = (M, x, z, n) => { const a = n * 1.3, l = .9 + .7 * some(n), X = sin(a) * l, Z = cos(a) * l, c = DRIFT[n % 3]; M.beam(c, [x - X, g(x - X, z - Z) + .1, z - Z], [x + X, g(x + X, z + Z) + .16, z + Z], .13); M.beam(DRIFT[(n + 1) % 3], [x + X * .2, g(x, z) + .16, z + Z * .2], [x + X * .5 + Z * .45, g(x, z) + .58, z + Z * .5 - X * .45], .055); };
  part('meadow', (M, some_ = spots) => { for (const { x, z, n, k } of some_) {
    const u = some(n + 19), b = abs(band(x, z)), y = g(x, z);
    if (k === 'salt') { if (y < -.12) reeds(M, x, z, n, low ? 7 : 12); else if (b < .56) { patch(M, x, z, n, low ? 16 : 28, 1.9, .28, LAVENDER, .17); if (u < .3) thistle(M, x + 1.2, z - .7, n, 3); } else if (u < .4) thistle(M, x, z, n, low ? 4 : 6); else if (u < .56) drift(M, x, z, n); else tuft(M, x, z, n, low ? 8 : 12, .9, .5, REED); }
    else if (k === 'wharf') { if (b < .46) patch(M, x, z, n, low ? 14 : 24, 1.7, .2, CREAM, .15); else if (u < .26) drift(M, x, z, n); else if (u < .46) thistle(M, x, z, n, low ? 3 : 5); else tuft(M, x, z, n, low ? 8 : 12, .8, .5, REED); }
    else if (b < .78) { for (let i = 0; i < (u < .5 ? 4 : 3); i++) { const a = n + i * 2.3, X = x + sin(a) * .7 * i, Z = z + cos(a) * .7 * i, s = .42 + .28 * some(n + i); if (road(X, Z) < .4) continue; M.put(PAD, 0x8db85c, X, g(X, Z) - .04, Z, { yaw: a, s: [s * 1.3, s * .6, s * 1.15], shade: p => .74 + .3 * p.y }); patch(M, X, Z, n + i, low ? 11 : 18, s * 1.15, .26 + s * .3, THRIFT, .105); } }
    else if (u < .34) { const s = .3 + .5 * some(n + 2); M.put(LUMP, 0x9b978f, x, y + s * .18, z, { yaw: n, rx: some(n), s: [s * 1.35, s * .75, s], shade: p => .78 + .26 * p.y }); M.put(PAD, 0xdcbc4c, x, y + s * .62, z, { yaw: n, s: [s * .7, s * .22, s * .6] }); tuft(M, x + s * 1.3, z + .2, n, 4, .5, .24, [0x86a84c, 0xa3bb62]); }
    else tuft(M, x, z, n, low ? 8 : 12, .8, .55, [0x86a84c, 0x9ab45a, 0xb4c270], .6); // bent by the wind
  } }, flat, false, spots);
  // ---- crab pots against the walls of the huts, with a float on a line; beside a wall nobody walks
  part('pots', M => { HUTS.forEach(([x, z, yaw], i) => { const c = cos(yaw), s = sin(yaw), at = (a, h, b) => { const X = x + a * c + b * s, Z = z - a * s + b * c; return [X, g(X, Z) + h, Z]; }, q = i % 2 ? 1 : -1;
    for (const [b, h] of i % 3 ? [[-.9, .3], [.15, .3], [-.4, .84]] : [[-.6, .3], [.45, .3]]) { M.box(0x7a5b3f, ...at(q * 2.62, h, b), .62, .5, .9, { yaw: yaw + .1 * b }); for (const k of [-.3, 0, .3]) M.box(0xd2b07c, ...at(q * 2.62, h, b + k), .66, .54, .06, { yaw: yaw + .1 * b }); }
    M.ball(RED, ...at(q * 2.7, .2, 1.2), .2); M.ball(0xf4e8d0, ...at(q * 2.45, .16, 1.55), .16); }); }, wood);
  return spots;
}
