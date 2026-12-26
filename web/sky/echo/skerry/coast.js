// The great Ebbstone Coast, what stands in it: the lighthouse, the fishing huts, planks over the lagoon, the Hush Pines, the ship in the dunes, the face of the
// cliffs. Shapes go into the shared drawings of build.js (one for each paint), numbers come from places/skerry*.js: you always stand on what you see.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { HOUSE, HUTS, PINES, WALK } from '../../places/skerry.js';
import { CLIFF, LAGOON, WRECK, cliffAt, edgeOf } from '../../places/skerry_ground.js';
const { PI, sin, cos, min, max, hypot, atan2, floor } = Math, TAU = PI * 2;
const some = n => { const q = sin(n * 127.1 + 3.3) * 43758.5453; return q - floor(q); };
const WOOD = 0x9a6242, PLANK = 0xc08a5a, GREYWOOD = 0xa59684, RED = 0xc4513d, CREAM = 0xf4e8d0, ROOF = 0x5f7a86, STRAW = 0xc9a765, DARK = 0x4a3b38;

export function layCoast({ C, w, part, paints, low, mixed }) {
  const g = C.ground, { stone, wood, flat } = paints;
  // ---- the lighthouse: broad foot, white and red bands, a gallery, the lamp room. Seen from everywhere
  part('light', M => {
    const n = low ? 10 : 14, y0 = g(HOUSE.x, HOUSE.z) - .3, tube = (c, r0, r1, a, b) => M.put(new T.CylinderGeometry(r1, r0, b - a, n, 1, true), c, HOUSE.x, y0 + (a + b) / 2, HOUSE.z, { shade: p => .86 + .14 * (p.y / (b - a) + .5) }), at = h => 3 - h * .058;
    M.put(new T.CylinderGeometry(3.5, 4, 1.3, n), 0x8d8f94, HOUSE.x, y0 + .4, HOUSE.z); for (let i = 0; i < 5; i++) tube(i % 2 ? RED : CREAM, at(i * 4), at(i * 4 + 4), i * 4 + .9, i * 4 + 4.9);
    M.put(new T.CylinderGeometry(3, 2.2, .7, n), 0x6d5a52, HOUSE.x, y0 + 21.2, HOUSE.z); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = (q, h) => [HOUSE.x + sin(q) * 2.8, y0 + h, HOUSE.z + cos(q) * 2.8]; M.beam(DARK, p(a, 21.5), p(a, 22.6), .05); M.beam(DARK, p(a, 22.6), p(b, 22.6), .05); }
    M.put(new T.CylinderGeometry(1.45, 1.45, 2.4, 8), 0xffe6a0, HOUSE.x, y0 + 22.7, HOUSE.z); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M.beam(DARK, [HOUSE.x + sin(a) * 1.5, y0 + 21.5, HOUSE.z + cos(a) * 1.5], [HOUSE.x + sin(a) * 1.5, y0 + 23.9, HOUSE.z + cos(a) * 1.5], .06); }
    M.put(new T.ConeGeometry(2.1, 1.9, n), RED, HOUSE.x, y0 + 24.8, HOUSE.z); M.ball(0xe6bd5a, HOUSE.x, y0 + 26, HOUSE.z, .34);
    M.box(DARK, HOUSE.x, y0 + 1.9, HOUSE.z + 3.02, 1.2, 2.2, .3); for (const h of [6.5, 10.5, 14.5]) M.box(0xffd98a, HOUSE.x, y0 + h, HOUSE.z + at(h) + .02, .6, 1, .16);
  }, wood);
  // ---- the huts of the fishermen: on short legs, each another colour, a stovepipe, floats at the wall
  part('huts', M => { HUTS.forEach(([x, z, yaw], i) => {
    const y = g(x, z), c = cos(yaw), s = sin(yaw), at = (a, h, b) => [x + a * c + b * s, y + h, z - a * s + b * c], box = (col, a, h, b, W, H, D, o = {}) => { const q = at(a, h, b); M.box(col, ...q, W, H, D, { yaw, ...o }); }, wall = [0x7f9fa8, 0xb8644c, 0xd8c08a, 0x6f8a78, 0xa9785a, 0x8d9ab0][i % 6];
    for (const a of [-1.8, 1.8]) for (const b of [-1.4, 1.4]) M.beam(WOOD, at(a, -.4, b), at(a, .6, b), .14); box(PLANK, 0, .55, .5, 4.6, .16, 4.4); box(wall, 0, 1.75, 0, 3.9, 2.3, 3); for (let k = 0; k < 6; k++) box(mixed(wall, 0x3f3a3c, .22), 0, .85 + k * .4, 0, 3.96, .05, 3.06);
    for (const q of [-1, 1]) { const p = at(0, 3.32, q * .92); M.box(mixed(ROOF, wall, .15), ...p, 4.7, .14, 2.3, { yaw, rx: q * .62 }); } for (const a of [-1.94, 1.94]) box(wall, a, 3.1, 0, .1, 1, 1.5);
    box(DARK, -.8, 1.55, 1.52, .95, 1.8, .1); box(0xffd98a, 1, 1.9, 1.52, .8, .7, .1); box(CREAM, 1, 1.9, 1.54, .94, .08, .1); M.beam(DARK, at(1.2, 3.4, -.7), at(1.2, 4.6, -.7), .1); for (let k = 0; k < 4; k++) M.ball(k % 2 ? RED : CREAM, ...at(-1.7 + k * .28, 2.3 - k * .22, 1.6), .15);
  }); }, wood);
  // ---- the planks over the lagoon, and the reeds
  part('planks', M => { const { x0, z0, x1, z1, w: W, y } = WALK, l = hypot(x1 - x0, z1 - z0), yaw = atan2(x1 - x0, z1 - z0), n = Math.round(l / .62), nx = cos(yaw), nz = -sin(yaw); for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; M.box(i % 3 ? GREYWOOD : PLANK, x, y - .05, z, W * 2 + .3 * some(i), .1, .5, { yaw: yaw + .05 * (some(i + 90) - .5) }); if (i % 7 === 0) for (const s of [-1, 1]) M.beam(WOOD, [x + nx * W * s, -1.4, z + nz * W * s], [x + nx * W * s, y + (i % 14 ? .3 : .9), z + nz * W * s], .1); } }, wood);
  part('reeds', M => { const pts = [], c = new T.ConeGeometry(1, 1, 3, 1, true); for (let i = 0; i < (low ? 90 : 170); i++) { const q = LAGOON[i % LAGOON.length], a = some(i) * TAU, r = q[2] + 1.4 - 2 * some(i + 50), x = q[0] + sin(a) * r, z = q[1] + cos(a) * r; if (LAGOON.some(o => o !== q && hypot(x - o[0], z - o[1]) < o[2] - .6)) continue; pts.push([x, z]); const y = g(x, z); for (let k = 0; k < 5; k++) { const h = 1.2 + .9 * some(i * 5 + k); M.put(c, k % 2 ? 0x9aa65c : 0xb7b06a, x + (some(i + k * 9) - .5) * .9, y + h / 2, z + (some(i + k * 13) - .5) * .9, { rz: .18 * (some(i * 3 + k) - .5), s: [.05, h, .05] }); if (k < 2) M.ball(0x7d5a3c, x + (some(i + k * 9) - .5) * .9, y + h + .06, z + (some(i + k * 13) - .5) * .9, [.06, .2, .06]); } } }, flat, false);
  // ---- the Hush Pines: straight trunks, three or four skirts of needles; further north more snow lies on them
  part('pines', M => { // a skirt is a ring of boughs that hang: its hem goes up and down
    const nb = low ? 7 : 9, skirt = (() => { const pos = [], idx = []; pos.push(0, .5, 0); for (let i = 0; i < nb * 2; i++) { const a = i / nb / 2 * TAU, r = i % 2 ? .74 : 1; pos.push(sin(a) * r, i % 2 ? -.3 : -.5, cos(a) * r); } for (let i = 0; i < nb * 2; i++) idx.push(0, i + 1, (i + 1) % (nb * 2) + 1); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals(); return G; })();
    PINES.forEach(([x, z, s, snow], i) => { const y = g(x, z), H = (7.8 + 3 * some(i + 40)) * s, lean = .05 * (some(i) - .5), n = low ? 4 : 5, green = mixed(mixed(0x3c6b4c, 0x55804e, some(i + 9)), 0x6b8c8c, snow * .7), wide = 1.75 + .4 * some(i + 77);
      M.put(new T.CylinderGeometry(.13 * s, .3 * s, H * .7 + 1.6, 5, 1, true), mixed(0x7a5540, 0x6f6664, snow), x, y + H * .35 + .55, z, { rz: lean });
      for (let k = 0; k < n; k++) { const u = k / (n - 1), r = (wide - (wide - .5) * u) * s, h = H * (.3 - .04 * u), Y = y + 1.6 + H * (.40 + .5 * u); /* the lowest boughs above the lens that walks behind you */ M.put(skirt, mixed(green, 0xa8c48a, u * .25), x, Y, z, { yaw: i + k * .4, rz: lean, s: [r, h, r], shade: p => .58 + .55 * (p.y + .5) }); if (snow > .1) M.put(skirt, 0xf3f8ff, x, Y + h * .1 + .06, z, { yaw: i + k * .4 + .22, rz: lean, s: [r * (.5 + .4 * snow), h * (.72 + .16 * snow), r * (.5 + .4 * snow)], shade: p => .86 + .16 * (p.y + .5) }); } });
  }, flat);
  // ---- the face of the cliffs: blocks that stand before each other, green at the edge, pale where the birds sit
  part('cliff', M => { const n = low ? 46 : 74, rows = low ? 5 : 8, z0 = CLIFF.z0 + 4, z1 = CLIFF.z1 - 4; // u from south to north so that the face looks out over the sea
    const P = (i, j) => { const u = i / n, z = z1 + (z0 - z1) * u, H = cliffAt(z), k = j / rows, y = CLIFF.low - .4 + (H + .55 - CLIFF.low) * k, b = floor(i / 2.4) + j * 13; return [edgeOf(z) + 3.1 - 1.3 * k + (j < rows ? 1.5 * (some(b) - .45) : -.9), y, z]; }, pos = [], nor = new T.BufferGeometry();
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); pos.push(...a, ...b, ...c, ...a, ...c, ...d); } nor.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); nor.computeVertexNormals(); M.put(nor, 0xa39a94, 0, 0, 0, { shade: v => (.62 + .46 * some(floor(v.y / 1.3) * 7 + floor(v.z / 2.4))) * (v.y < -.3 ? .7 : .86 + .02 * v.y) });
    for (let i = 0; i < (low ? 26 : 44); i++) { const z = z0 + (z1 - z0) * some(i + 7), x = edgeOf(z) + 2.2 + 3.4 * some(i + 70), s = .4 + 1.1 * some(i + 30) ** 2; M.ball(i % 3 ? 0x847f7a : 0x6d7480, x, g(x, z) + s * .2, z, [s * 1.2, s, s], { yaw: i }); }
  }, stone);
  // ---- the giant's own rock: columns of basalt that stand against the dark ridges, higher towards the shore where it sleeps
  part('spires', M => { let n = 0; for (const r of C.ridges.filter(q => /anvil|heel|crest/.test(q.name))) { const l = r.blobs, step = low ? 2 : 1; for (let i = 1; i < l.length - 1; i += step) for (const side of [-1, 1]) { n++; const [ax, az] = l[i - 1], [bx, bz] = l[i + 1], d = hypot(bx - ax, bz - az) || 1, w = l[i][2] * (.86 + .22 * some(n)), x = r.x + l[i][0] + (bz - az) / d * w * side, z = r.z + l[i][1] - (bx - ax) / d * w * side, y = g(x, z), s = .8 + .55 * some(n + 40), h = max(1.6, r.y - y) * (.55 + .75 * some(n + 80)); if (C.trails.some(t => t.pts.some(q => hypot(q[0] - x, q[2] - z) < 3.4))) continue;
    M.column(x, y - .6, z, s, h + .6, { yaw: n, col: n % 3 ? 0x4e5568 : 0x646c80, head: n % 4 ? 0x7c8496 : 0x8fae66 }); if (n % 2) M.column(x + s * 1.3 * cos(n), g(x + s * 1.3 * cos(n), z + s * 1.3 * sin(n)) - .6, z + s * 1.3 * sin(n), s * .7, h * .5 + .6, { yaw: n * 2, col: 0x565e72, head: 0x7c8496 }); } } }, stone);
  // ---- the ship that lies on its side in the dunes: ribs on one side, planks on the other
  part('wreck', M => { const yaw = .7, c = cos(yaw), s = sin(yaw), y = -1.15, tilt = .42, L = 11, at = (u, v, h) => { const a = v * cos(tilt) - h * sin(tilt), b = v * sin(tilt) + h * cos(tilt); return [WRECK.x + a * c + u * s, y + b, WRECK.z - a * s + u * c]; }, W = u => 3 * (1 - Math.abs(u / L) ** 2.6);
    M.beam(DARK, at(-L, 0, .1), at(L, 0, .1), .34); for (let i = -9; i <= 9; i++) { const u = i * 1.12, a = W(u); if (a < .4) continue; for (const q of [-1, 1]) { const h = q < 0 ? 3.5 : 1.6 + 1.7 * some(i + 20); let was = at(u, 0, .2); for (let k = 1; k <= 4; k++) { const v = k / 4, p = at(u, q * a * sin(v * 1.5), .2 + h * v * v); M.beam(WOOD, was, p, .15); was = p; } } }
    for (let k = 1; k < 9; k++) for (let i = -8; i < 8; i++) { if (some(i * 9 + k) < .1 + .05 * k) continue; const v = k / 9, p = u => at(u, -W(u) * sin(v * 1.5) - .08, .2 + 3.5 * v * v); M.beam(k % 2 ? GREYWOOD : PLANK, p(i * 1.25), p((i + 1) * 1.25), .2); }
    M.beam(WOOD, at(1.5, 0, .3), at(2.6, -.6, 12), .26); M.beam(WOOD, at(2.1, -3, 8.6), at(2.3, 3, 8.2), .13); }, wood);
}
