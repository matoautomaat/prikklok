// THE DANCING LADLE from outside: the hall with its two roofs, the porch, the floor where they dance, the lantern bridge, and on top the big copper pot that steams.
// All numbers come from places/hotpot_plan.js, so you stand on what you see. Two drawings (what is painted, what gives light) and the board with the name.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { COL, lathe, maker, roof } from '../bellwater/build.js';
import { AT, BRIDGE, CEIL, DEEP, DOOR, FLOOR, PLAZA, WIDE, at } from '../../places/hotpot_plan.js';
import { puffs } from './steam.js';
const { PI, sin, cos, max } = Math, TAU = PI * 2;
export const INK = { lacquer: 0xb23a30, deep: 0x6d2a2c, cream: 0xf7e7c6, gold: 0xf0b847, tile: 0x8c3440, tile2: 0xa4434c, teal: 0x2e5f62, wood: 0x8d5a3c, dark: 0x4d2f2a, stone: 0xd9cbb0, stone2: 0xc2b193, copper: 0xd88346, copper2: 0xb9652f, glow: 0xffdc96, lamp: 0xff8a55 };
// everything of the house is said in its own a (across), b (inward) and y from the ground: put() of bellwater's maker, turned a quarter
export const house = M => ({
  M, box: (c, a, y, b, wa, h, wb, o) => { const [x, z] = at(a, b); M.box(c, x, y, z, wb, h, wa, o); }, slab: (c, a, y, b, wa, h, wb, o) => { const [x, z] = at(a, b); M.slab(c, x, y, z, wb, h, wa, o); },
  put: (g, c, a, y, b, o = {}) => { const [x, z] = at(a, b); M.put(g, c, x, y, z, { ...o, yaw: (o.yaw || 0) + PI / 2 }); }, beam: (c, p, q, r) => { const f = ([a, y, b]) => { const [x, z] = at(a, b); return [x, y, z]; }; M.beam(c, f(p), f(q), r); },
  ball: (c, a, y, b, s) => { const [x, z] = at(a, b); M.ball(c, x, y, z, Array.isArray(s) ? [s[2], s[1], s[0]] : s); },
});
// the roof of Bellwater in lacquer red
function tiles(w, d, h, o) { const g = roof(w, d, h, o), c = g.attributes.color, q = new T.Color(), from = [COL.tile, COL.tile2].map(v => new T.Color(v)), to = [INK.tile, INK.tile2].map(v => new T.Color(v)); for (let i = 0; i < c.count; i++) { q.fromBufferAttribute(c, i); const k = from.findIndex(f => Math.abs(f.g - q.g) < .004 && Math.abs(f.b - q.b) < .004); if (k >= 0) c.setXYZ(i, to[k].r, to[k].g, to[k].b); } return g; }
export const lantern = (H, G, a, y, b, s = 1, c = INK.lamp) => { G.put(lathe([[0, -.3], [.17, -.28], [.3, -.12], [.3, .12], [.17, .28], [0, .3]], 10), c, a, y, b, { s }); for (const e of [-1, 1]) H.box(INK.gold, a, y + e * .31 * s, b, .26 * s, .07 * s, .26 * s); H.beam(INK.gold, [a, y - .34 * s, b], [a, y - .62 * s, b], .025 * s); };
// the sign of the house: a ladle whose steam curls into a smile. Drawn here, ours
export function drawLadle(c, x, y, s, col = '#f0b847', steam = '#fff3d6') {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = col; c.rotate(-.18);
  c.beginPath(); c.moveTo(-.46, .06); c.bezierCurveTo(-.46, .5, .2, .5, .2, .06); c.closePath(); c.fill(); c.lineWidth = .1; c.beginPath(); c.moveTo(.16, .08); c.bezierCurveTo(.34, -.1, .3, -.5, .52, -.72); c.stroke(); c.beginPath(); c.arc(.58, -.68, .07, 0, TAU); c.fill();
  c.strokeStyle = steam; c.lineWidth = .07; for (const [u, h] of [[-.3, .5], [-.1, .62]]) { c.beginPath(); c.moveTo(u, -.08); c.bezierCurveTo(u - .16, -.08 - h * .35, u + .16, -.08 - h * .6, u, -.08 - h); c.stroke(); }
  c.strokeStyle = '#7c2a2a'; c.lineWidth = .05; c.beginPath(); c.arc(-.13, .17, .13, .25, PI - .25); c.stroke(); for (const u of [-.24, -.02]) { c.beginPath(); c.arc(u, .13, .025, 0, TAU); c.fillStyle = '#7c2a2a'; c.fill(); } c.restore();
}
function board(look) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#7c2428'; c.fillRect(0, 0, 1024, 256); c.strokeStyle = '#f0b847'; c.lineWidth = 9; c.strokeRect(13, 13, 998, 230); c.lineWidth = 3; c.strokeRect(27, 27, 970, 202);
  drawLadle(c, 150, 142, 130); c.fillStyle = '#ffe9b4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 118px "Noto Serif SC","Songti SC","STSong","SimSun",serif'; c.fillText('舞勺火锅', 612, 98); c.font = '700 50px Georgia,serif'; c.fillText('THE DANCING LADLE', 612, 196);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.MeshBasicMaterial({ map: t }), o = new T.Mesh(new T.PlaneGeometry(6.4, 1.6), m), [x, z] = at(0, -1.52); o.position.set(x, 4.72, z); o.rotation.y = -PI / 2; o.name = 'hotpot sign'; return { o, dispose() { t.dispose(); m.dispose(); o.geometry.dispose(); } };
}
export function createShell({ w, C }) {
  const look = w.look, low = w.tier === 'low', root = new T.Group(), hull = new T.Group(), own = []; root.name = 'hotpot'; root.add(hull); const paint = look.toon({ kind: 'wood', vertexColors: true, gloss: .3 }), warm = look.toon({ kind: 'plain', vertexColors: true, glow: .62 });
  const mesh = (M, mat, name, into, cast = true) => { const o = new T.Mesh(M.done(), mat); o.name = name; o.castShadow = cast; o.receiveShadow = cast; o.matrixAutoUpdate = false; own.push(o.geometry); into.add(o); return o; };
  const M = maker(low), H = house(M), GM = maker(low), G = house(GM), F = maker(low), P = house(F), FG = maker(low), PG = house(FG), I = INK;
  // ---- the floor before the door: pale stone, a round of copper and red where they dance, and a runner to the door
  P.slab(I.stone2, 0, PLAZA.y - .03, -3.3, 13.2, .5, 7, { r: .5 }); P.slab(I.stone, 0, PLAZA.y, -3.3, 12.6, .3, 6.4, { r: .35 }); const ring = (r0, r1, c, y) => P.put(new T.RingGeometry(r0, r1, low ? 30 : 44).rotateX(-PI / 2), c, 0, PLAZA.y + y, -3.75);
  ring(0, 2.75, 0xe9dcc0, .012); ring(2.5, 2.72, I.copper, .02); ring(1.5, 1.6, I.copper, .02); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.put(new T.CircleGeometry(.2, 8).rotateX(-PI / 2), i % 2 ? I.lacquer : I.gold, sin(a) * 2.05, PLAZA.y + .024, -3.75 + cos(a) * 2.05); }
  P.box(I.lacquer, 0, PLAZA.y + .012, -.75, 2.2, .03, 1.5); P.slab(I.stone2, 0, FLOOR, -.1, 3.6, .2, 1, { r: .1 });
  // ---- the bridge, with lanterns on its four corners, high and outside the rail: they hide no dancer
  { const B = BRIDGE, n = 12; for (let i = 0; i < n; i++) F.box(i % 2 ? COL.plank : 0xb47f52, B.x - B.hx + (i + .5) * B.hx * 2 / n, B.y - .07, B.z, B.hx * 2 / n - .05, .14, B.w * 2); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const k = (i + .5) / 6, x = B.x + s * (B.hx + B.slope * k), y = B.y * (1 - k) - .02 * k; F.box(i % 2 ? COL.plank : 0xb47f52, x, y - .06, B.z, B.slope / 6 - .04, .13, B.w * 2, { rz: -s * Math.atan(B.y / B.slope) }); }
    for (const s of [-1, 1]) { const z = B.z + s * (B.w + .08), xs = [-1, -.5, 0, .5, 1].map(k => B.x + k * B.hx); xs.forEach((x, i) => { F.beam(I.lacquer, [x, -1.6, z], [x, B.y + .95 + .12 * (i === 2 ? 1 : 0), z], .1); F.ball(I.gold, x, B.y + 1.02 + .12 * (i === 2 ? 1 : 0), z, .14); if (i) for (const h of [.45, .85]) F.beam(I.lacquer, [xs[i - 1], B.y + h, z], [x, B.y + h, z], .05); });
      for (const e of [-1, 1]) { const x = B.x + e * (B.hx + .1); F.beam(I.dark, [x, -.4, z + s * .25], [x, 3.75, z + s * .25], .08); F.beam(I.dark, [x, 3.7, z + s * .2], [x, 3.7, z + s * .95], .05); FG.put(lathe([[0, -.3], [.17, -.28], [.3, -.12], [.3, .12], [.17, .28], [0, .3]], 10), I.lamp, x, 3.31, z + s * .85, { s: .8 }); F.box(I.gold, x, 3.57, z + s * .85, .22, .06, .22); } } }
  // ---- lines of small lanterns over the floor, from two poles to the porch
  for (const s of [-1, 1]) { P.beam(I.lacquer, [s * 6, 0, -6.2], [s * 6, 4.2, -6.2], .11); P.ball(I.gold, s * 6, 4.3, -6.2, .18); P.slab(I.stone2, s * 6, .5, -6.2, .7, .5, .7, { r: .15 }); const line = (A, B, n, dip) => { let last = A; for (let i = 1; i <= n; i++) { const k = i / n, q = A.map((v, j) => v + (B[j] - v) * k); q[1] -= dip * sin(PI * k); P.beam(I.dark, last, q, .02); last = q; if (i < n) PG.ball([I.lamp, I.glow, 0xffc06a][i % 3], q[0], q[1] - .16, q[2], [.13, .16, .13]); } }; line([s * 6, 4.1, -6.2], [s * 5.4, 4, -1.3], 7, .5); line([s * 6, 4.1, -6.2], [s * .5, 4.1, -1.5], 9, .55); }
  // ---- the hall: a foot of stone, lacquered posts, cream walls, windows with light behind a lattice
  H.slab(I.stone2, 0, FLOOR + .02, DEEP / 2, WIDE * 2 + .6, .7, DEEP + .6, { r: .2 }); const wy = FLOOR;
  const wall = (a0, b0, a1, b1, out) => { // one side; out: which way is outside, in a or b
    const alongA = b0 === b1, L = alongA ? a1 - a0 : b1 - b0, n = max(1, Math.round(L / 2.3)), c = (k, off = 0) => (alongA ? [a0 + L * k, b0 + out * off] : [a0 + out * off, b0 + L * k]), bx = (col, k, y, len, h, t, off) => { const [a, b] = c(k, off); alongA ? H.box(col, a, y, b, len, h, t) : H.box(col, a, y, b, t, h, len); };
    bx(I.cream, .5, wy + CEIL / 2, L, CEIL, .2, 0); bx(I.deep, .5, wy + .45, L, .9, .1, .12); bx(I.gold, .5, wy + .92, L, .07, .14, .12); bx(I.lacquer, .5, wy + CEIL - .2, L, .4, .16, .12); bx(I.gold, .5, wy + CEIL - .44, L, .05, .18, .12);
    for (let i = 0; i < n; i++) { const k = (i + .5) / n, W = L / n - .7, gl = (() => { const [a, b] = c(k, .11); return alongA ? G.box(I.glow, a, wy + 2.35, b, W, 2.1, .04) : G.box(I.glow, a, wy + 2.35, b, .04, 2.1, W); })(); void gl; for (const u of [-.5, 0, .5]) bx(I.dark, k + u * W / L, wy + 2.35, .07, 2.2, .08, .13); for (const y of [1.3, 1.95, 2.75, 3.42]) bx(I.dark, k, wy + y, W, .06, .08, .13); }
    for (let i = 0; i <= n; i++) { const [a, b] = c(i / n, .1); H.beam(I.lacquer, [a, 0, b], [a, wy + CEIL, b], .17); }
  };
  wall(-WIDE, .09, -DOOR.a - DOOR.w, .09, -1); wall(DOOR.w, .09, WIDE, .09, -1); wall(-WIDE + .09, 0, -WIDE + .09, DEEP, -1); wall(WIDE - .09, 0, WIDE - .09, DEEP, 1); wall(-WIDE, DEEP - .09, WIDE, DEEP - .09, 1);
  H.box(I.cream, 0, wy + (DOOR.h + CEIL) / 2, .09, DOOR.w * 2, CEIL - DOOR.h, .2); H.box(I.gold, 0, wy + DOOR.h + .05, 0, DOOR.w * 2 + .3, .12, .3); for (const s of [-1, 1]) H.beam(I.gold, [s * (DOOR.w + .1), 0, 0], [s * (DOOR.w + .1), wy + DOOR.h, 0], .12);
  for (let i = 0; i < 5; i++) { const a = -DOOR.w + (i + .5) * DOOR.w * .4; H.box(i % 2 ? I.teal : I.lacquer, a, wy + DOOR.h - .32, .02, DOOR.w * .4 - .05, .62, .03); } // a short curtain: you go in under it
  // the two doors: closed until the rooms behind them are drawn (hotpot.js), then they are gone and it is open for good
  const DM = maker(low), D = house(DM); for (const s of [-1, 1]) { const a = s * DOOR.w / 2, h = DOOR.h - .02; D.box(I.lacquer, a, wy + h / 2, .09, DOOR.w - .03, h, .1); for (const y of [.62, 2.02]) { D.box(I.gold, a, wy + y, .03, DOOR.w - .28, y > 1 ? 1.3 : .84, .03); D.box(I.deep, a, wy + y, .015, DOOR.w - .38, y > 1 ? 1.2 : .74, .03); } D.ball(I.gold, s * .16, wy + 1.28, -.03, .075); }
  const doors = mesh(DM, paint, 'hotpot doors', hull);
  // ---- the roofs
  const rf = (b, y, wb, wa, h, o) => { const [x, z] = at(0, b); M.put(tiles(wb, wa, h, { n: 40, ...o }), 0xffffff, x, y, z, { own: true }); };
  H.slab(I.lacquer, 0, CEIL + FLOOR + .12, DEEP / 2, WIDE * 2 + .8, .3, DEEP + .8, { r: .2 }); rf(DEEP / 2, CEIL + .15, DEEP / 2 + 1.7, WIDE + 1.7, 1.75, { up: .95, top: .62, rows: 4 });
  H.slab(I.cream, 0, CEIL + 2.9, DEEP / 2, WIDE * 1.18, 1.6, DEEP * .56, { r: .15 }); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const a = -5 + i * 2; G.box(I.glow, a, CEIL + 2.3, DEEP / 2 + s * (DEEP * .28 + .02), 1.4, .7, .05); H.box(I.dark, a, CEIL + 2.3, DEEP / 2 + s * (DEEP * .28 + .05), .08, .76, .05); } for (let i = 0; i < 3; i++) { const b = DEEP / 2 - 2.6 + i * 2.6; G.box(I.glow, s * (WIDE * .59 + .02), CEIL + 2.3, b, .05, .7, 1.8); } } H.box(I.lacquer, 0, CEIL + 2.8, DEEP / 2, WIDE * 1.2, .26, DEEP * .58); rf(DEEP / 2, CEIL + 2.75, DEEP * .38, WIDE * .78, 2.1, { up: .9, top: .3, rows: 4 });
  // ---- the porch
  for (const a of [-9.6, -5.4, 5.4, 9.6]) { H.beam(I.lacquer, [a, 0, -1.2], [a, 3.9, -1.2], .18); H.slab(I.stone, a, .36, -1.2, .7, .4, .7, { r: .12 }); H.ball(I.gold, a, 3.85, -1.2, .24); } H.box(I.lacquer, 0, 3.86, -1.2, 19.6, .3, .26); H.box(I.gold, 0, 3.68, -1.2, 19.6, .06, .3);
  for (const a of [-8.4, -6.6, -3.9, -2.4, 2.4, 3.9, 6.6, 8.4]) { H.beam(I.dark, [a, 3.7, -1.2], [a, 3.35, -1.2], .02); lantern(H, G, a, 3, -1.2, Math.abs(a) > 3 && Math.abs(a) < 5 ? 1.25 : .95); }
  H.box(I.gold, 0, 4.72, -1.42, 6.9, 1.94, .1); H.box(I.deep, 0, 4.72, -1.36, 7.1, 2.1, .12); for (const s of [-1, 1]) H.beam(I.dark, [s * 2.6, 3.9, -1.2], [s * 2.6, 4, -1.3], .08);
  // ---- on the very top: the copper pot, its four parts, and the ladle that stands in it
  { const y = CEIL + 4.75, b = DEEP / 2, pot = [[0, 0], [1.2, 0], [1.75, .35], [1.95, .9], [1.95, 1.25], [2.15, 1.32], [2.15, 1.45], [1.9, 1.45], [1.85, 1.15], [0, 1.15]]; H.slab(I.stone, 0, y + .1, b, 3.2, .6, 3.2, { r: .4 }); H.put(lathe(pot, low ? 18 : 26), I.copper, 0, y, b); H.put(new T.TorusGeometry(1.97, .07, 5, 26).rotateX(PI / 2), I.gold, 0, y + .8, b); for (const s of [-1, 1]) H.put(new T.TorusGeometry(.38, .09, 6, 14, PI), I.copper2, s * 2.0, y + 1.0, b, { rz: -s * PI / 2, yaw: 0 });
    for (const [s, e, c] of [[1, 1, 0xd9432a], [-1, 1, 0xf3c04e], [-1, -1, 0xf7ead0], [1, -1, 0x6c8f58]]) { const g = new T.CircleGeometry(1.84, 8, s > 0 ? (e > 0 ? 0 : -PI / 2) : e > 0 ? PI / 2 : PI, PI / 2).rotateX(-PI / 2); G.put(g, c, 0, y + 1.22, b); } for (const r of [0, PI / 2]) H.put(new T.BoxGeometry(3.7, .3, .07), I.copper2, 0, y + 1.2, b, { yaw: r });
    H.beam(I.gold, [.7, y + 1.1, b + .2], [2.1, y + 3.9, b + .5], .12); H.ball(I.gold, 2.14, y + 4, b + .5, .24); }
  // ---- pots with maple and bamboo beside the porch
  for (const [a, b, s] of [[-7.4, -2.2, 1], [7.4, -2.2, 1], [-11, 1, 1.2], [11, 1, 1.2]]) { P.put(lathe([[0, 0], [.34, 0], [.5, .5], [.56, .62], [.46, .62], [0, .55]], 10), I.teal, a, .02, b, { s }); for (let i = 0; i < 5; i++) { const q = i * 2.4, r = .2 * s; P.ball(i % 2 ? 0x6f9f58 : 0x8cb867, a + sin(q) * r * 1.3, (.95 + .22 * (i % 3)) * s, b + cos(q) * r * 1.3, .36 * s); } }
  const still = mesh(M, paint, 'hotpot hall', hull), light = mesh(GM, warm, 'hotpot windows', hull, false), floor = mesh(F, paint, 'hotpot floor', root), lamps = mesh(FG, warm, 'hotpot lanterns', root, false); w.opens?.(still);
  const sign = board(look); hull.add(sign.o); const [sx, sz] = at(0, DEEP / 2), steam = puffs({ n: low ? 10 : 16, spots: [[sx, CEIL + 6, sz, 1.5]], size: 1.9, rise: 5.5, name: 'hotpot steam' }); hull.add(steam.mesh);
  return { doors, root, hull, still, floor, set inside(v) { hull.visible = !v; }, update(t, night) { steam.update(t, night); }, dispose() { root.removeFromParent(); for (const g of own) g.dispose(); sign.dispose(); steam.dispose(); } };
}
