// Bellwater Reach, everything that stands there: a few rounded shapes, put together into one drawing for each part of the land (seven strokes in all,
// and the parts behind you are left out). All numbers come from the plan in places/bellwater.js, so you always stand on what you see.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createCells } from '../cells.js';
import { BASIN, BELLS, BRIDGE, FURROWS, GROVE, LIFT, HOIST, POOL, RAIL, RIVER, ROOF, ROOFS, ROOTS, SHELF, TOP, TOWER, TRACKS } from '../../places/bellwater.js';
const { PI, sin, cos, abs, max, min, hypot, atan2, sqrt } = Math, TAU = PI * 2;
export const COL = { wood: 0x9a6242, dark: 0x6b4130, plank: 0xc08a5a, red: 0xc4513d, tile: 0x3f7f86, tile2: 0x4f949a, ridge: 0xe8b95a, cream: 0xf4e2bf, stone: 0xcfc3a8, stone2: 0xb3a68c, bronze: 0xd9a13f, glow: 0xffe3a0, rope: 0xd8b98a, earth: 0x8a6444, jade: 0x7fbf9a };
const rand = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// ---- the basic shapes, made once
export const soft = (w, h, d, r = .08, round = 2) => { const s = new T.Shape(), x = w / 2 - r, y = d / 2 - r; s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, TAU); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: round }); return g.rotateX(-PI / 2); };
// a roof with a hollow line and corners that go up; every other row of tiles a little lighter. w, d: half sizes at the edge; h: how high
export function roof(w, d, h, { up = .55, top = .12, rows = 5, n = 32 } = {}) {
  const P = [], K = [], I = [], a = new T.Color(COL.tile), b = new T.Color(COL.tile2), e = new T.Color(COL.ridge), at = (i, k) => { const y = i / n * TAU, u = top + (1 - top) * k / rows, c = cos(y), s = sin(y), q = 1 / max(abs(c), abs(s)), m = 1 + (q - 1) * .86, corner = (q - 1) / .414; return [c * m * w * u, h * (1 - k / rows) ** 1.7 + up * corner * (k / rows) ** 3, s * m * d * u]; };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const o = P.length / 3; P.push(...at(i, k), ...at(i + 1, k), ...at(i + 1, k + 1), ...at(i, k + 1)); const c = i % 2 ? a : b; for (let j = 0; j < 4; j++) { const q = k === rows - 1 && j > 1 ? e : c; K.push(q.r, q.g, q.b); } I.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I.filter((_, i) => i % 12 < 6)); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = t; } g.computeVertexNormals(); } return g;
}
export const lathe = (rows, n = 14) => new T.LatheGeometry((rows[0][1] > rows.at(-1)[1] ? [...rows].reverse() : rows).map(p => new T.Vector2(...p)), n); // from low to high: else it is inside out
export const BELL = [[0, 0], [.2, -.03], [.36, -.16], [.52, -.36], [.58, -.66], [.62, -.72], [.6, -.78], [.68, -1.05], [.88, -1.3], [.8, -1.33], [.6, -1.1], [0, -1]];

export function maker(low = false, apart = false) { // low: the weakest phones; corners, poles and knobs with fewer sides. apart: what is small goes into a drawing of its own, done(true)
  let P = [], N = [], K = [], I = []; const main = [P, N, K, I], bits = apart ? [[], [], [], []] : main, m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), v = new T.Vector3(), n3 = new T.Matrix3(), c = new T.Color(), UP = new T.Vector3(0, 1, 0);
  function put(g, col, x, y, z, { yaw = 0, rx = 0, rz = 0, s = 1, quat = null, own = false } = {}) {
    m.compose(v.set(x, y, z).clone(), quat || q.setFromEuler(e.set(rx, yaw, rz)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)); n3.getNormalMatrix(m); const A = g.attributes; if (apart) { g.boundingSphere || g.computeBoundingSphere(); [P, N, K, I] = g.boundingSphere.radius * m.getMaxScaleOnAxis() < .5 ? bits : main; } const o = P.length / 3; c.set(col);
    for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).applyNormalMatrix(n3); N.push(v.x, v.y, v.z); own && A.color ? K.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)) : K.push(c.r, c.g, c.b); }
    if (g.index) for (const i of g.index.array) I.push(i + o); else for (let i = 0; i < A.position.count; i++) I.push(i + o);
  }
  const pole = new T.CylinderGeometry(1, 1, 1, 8), cube = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(1, 9, 6), rod = new T.CylinderGeometry(1, 1, 1, 5, 1, true), bead = new T.SphereGeometry(1, 6, 4), slim = new T.CylinderGeometry(1, 1, 1, 6); // rod, bead: for what is thinner than an arm, a third of the triangles and nobody sees it
  const post = low ? new T.CylinderGeometry(1, 1, 1, 6) : pole, root = low ? new T.CylinderGeometry(1, 1, 1, 6, 1, true) : pole, knob = low ? new T.SphereGeometry(1, 4, 2) : bead, orb = low ? new T.SphereGeometry(1, 7, 4) : ball;
  return {
    put, get bits() { return apart ? bits[3].length : 0; }, get size() { return (main[3].length + this.bits) / 3; },
    box: (col, x, y, z, w, h, d, o = {}) => put(cube, col, x, y, z, { ...o, s: [w, h, d] }), // x y z: its middle
    slab: (col, x, y, z, w, h, d, o = {}) => put(soft(w, h, d, o.r ?? min(.3, w * .2, d * .2), low ? 1 : 2), col, x, y - h, z, o), // y: its top
    ball: (col, x, y, z, s) => put(max(...[].concat(s)) < .27 ? knob : orb, col, x, y, z, { s }),
    beam(col, a, b, r, buried = false) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), l = d.length(); put(r < (low ? .19 : .1) ? rod : r < .2 ? slim : buried ? root : post, col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { quat: new T.Quaternion().setFromUnitVectors(UP, d.normalize()), s: [r, l, r] }); },
    roof: (x, y, z, w, d, h, o = {}) => put(roof(w, d, h, low ? { ...o, rows: 3 } : o), 0xffffff, x, y, z, { yaw: o.yaw || 0, rx: o.rx || 0, rz: o.rz || 0, own: true }),
    bell(x, y, z, s) { put(lathe(BELL, low ? 8 : 14), COL.bronze, x, y, z, { s }); put(ball, COL.dark, x, y - 1.38 * s, z, { s: .2 * s }); },
    lamp(x, y, z, s = 1) { put(lathe([[0, .34], [.16, .32], [.3, .16], [.32, 0], [.3, -.16], [.16, -.32], [0, -.34]], low ? 6 : 10), COL.glow, x, y, z, { s }); this.box(COL.red, x, y + .36 * s, z, .3 * s, .07 * s, .3 * s); this.box(COL.red, x, y - .36 * s, z, .3 * s, .07 * s, .3 * s); },
    // bits: what is smaller than a metre, apart: from far away it is not drawn (only for the weakest phones)
    done(small = false) { const [P, N, K, I] = small ? bits : main, g = new T.BufferGeometry(); g.setIndex(I); for (const [k, a] of [['position', P], ['normal', N], ['color', K]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3)); g.computeBoundingSphere(); return g; },
  };
}
// a ramp of the plan as a wooden stair: treads, two sides, a rail on posts with a curve in it
function stair(M, s) {
  const n = Math.ceil(s.lhz * 2 / .62), at = (k, side, y = 0) => [s.x + s.ux * (k * 2 - 1) * s.lhz - s.uz * side, 0, s.z + s.uz * (k * 2 - 1) * s.lhz + s.ux * side].map((v, i) => (i === 1 ? s.y0 + (s.y1 - s.y0) * k + y : v)), yaw = atan2(s.ux, s.uz);
  for (let i = 0; i < n; i++) { const p = at((i + .5) / n, 0); M.box(i % 2 ? COL.plank : 0xb47f52, p[0], p[1] - .05, p[2], s.lhx * 2, .12, .56, { yaw }); }
  for (const e of [-1, 1]) { M.beam(COL.wood, at(0, e * s.lhx, -.14), at(1, e * s.lhx, -.14), .16); const m = max(2, Math.round(s.lhz * 2 / 3)); for (let i = 0; i <= m; i++) { const a = at(i / m, e * s.lhx), h = .95; M.beam(COL.red, a, [a[0], a[1] + h, a[2]], .085); M.ball(COL.ridge, a[0], a[1] + h + .06, a[2], .13); if (s.y1 - s.y0 > 3 && i % 2 === 0) M.beam(COL.dark, [a[0], a[1] - .1, a[2]], [a[0], max(s.y0 - 1.2, a[1] - 11), a[2]], .14); if (i < m) for (const y of [.5, .9]) { const b = at((i + 1) / m, e * s.lhx), c = at((i + .5) / m, e * s.lhx, y - .06); M.beam(COL.red, [a[0], a[1] + y, a[2]], c, .05); M.beam(COL.red, c, [b[0], b[1] + y, b[2]], .05); } } }
}
const flat = (pts, w) => { const g = new T.BufferGeometry(), P = [], I = []; pts.forEach(([x, y, z], i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], d = hypot(b[0] - a[0], b[2] - a[2]) || 1, k = w * sin(PI * (i + .3) / (pts.length - .4)), nx = -(b[2] - a[2]) / d * k, nz = (b[0] - a[0]) / d * k; P.push(x - nx, y, z - nz, x + nx, y, z + nz); if (i) { const o = i * 2; I.push(o - 2, o - 1, o, o - 1, o + 1, o); } }); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i + 1], x[i + 2]] = [x[i + 2], x[i + 1]]; g.computeVertexNormals(); } return g; };

export function build({ C, w }) {
  const look = w.look, root = new T.Group(), g = C.ground, low = w.tier === 'low', parts = {}; root.name = 'bellwater'; const R = rand(77);
  const mat = look.toon({ kind: 'wood', vertexColors: true, gloss: .25 }), warm = look.toon({ kind: 'plain', vertexColors: true, glow: .55 });
  // SPEED: every piece goes into one drawing (echo/cells.js); far: small and low, so from there you do not see it. Only the rail is a drawing of its own
  const all = createCells({ w, root, name: 'bw' }), part = (name, f, far) => { const M = maker(low, low); f(M); all.add(M.done(), { far }); if (M.bits) all.add(M.done(true), { far: 24 }); };
  // ---- the wharf: a mast with a yard, crates and rope, a small gate you walk out under
  part('wharf', M => {
    M.beam(COL.wood, [-6.6, 0, 48.5], [-6.6, 9.3, 48.5], .2); M.ball(COL.ridge, -6.6, 9.4, 48.5, .26); M.beam(COL.rope, [-6.6, 9, 48.5], [-10.4, .2, 46], .035); M.beam(COL.rope, [-6.6, 9, 48.5], [-3.6, .2, 45.4], .035); M.slab(COL.stone, -6.6, .3, 48.5, 1.6, .5, 1.6);
    for (const [x, z, a, h, c] of [[-7.5, 44.5, 2.2, 1.2, COL.plank], [-9.6, 42.6, 1.6, .9, 0xb47f52]]) { M.slab(c, x, h, z, a, h + .1, a, { r: .1 }); for (const y of [.18, h - .12]) M.slab(COL.dark, x, y + .06, z, a + .06, .12, a + .06, { r: .12 }); }
    M.slab(COL.plank, 8.6, .8, 45, 3.2, .16, 1.6); for (const s of [-1.3, 1.3]) M.box(COL.dark, 8.6 + s, .35, 45, .16, .8, 1.2); for (let i = 0; i < 3; i++) { const t = new T.TorusGeometry(.42 - i * .06, .09, 5, 14).rotateX(PI / 2); M.put(t, COL.rope, -4.4, .1 + i * .15, 46.4); }
    M.put(lathe([[0, .9], [.34, .9], [.44, .5], [.36, 0], [0, 0]], 10), COL.wood, 7.4, .8, 45); M.put(lathe([[0, .5], [.22, .5], [.3, .24], [.22, 0], [0, 0]], 10), COL.jade, 9.4, .8, 45.1);
    for (const s of [-1, 1]) { M.beam(COL.red, [s * 3.1 - 1.4, g(-1.4, 33), 33], [s * 3.1 - 1.4, 4.4, 33], .2); M.slab(COL.stone, s * 3.1 - 1.4, .35, 33, .9, .6, .9); } M.box(COL.red, -1.4, 3.7, 33, 7, .24, .26); M.roof(-1.4, 4.3, 33, 4.5, 1.2, 1.1, { up: .7, top: .5 }); M.box(COL.cream, -1.4, 3.15, 33, 1.9, .7, .12);
  });
  // ---- the marsh: stepping stones through the pool, lily leaves, an old pearl shell; and the lift with its ring of stones
  part('marsh', M => {
    for (const [x, z] of [[-45.6, 9], [-44, 6.6], [-42, 4.4], [-40.2, 2], [-38.6, -.6]]) M.slab(COL.stone, x, -.12, z, 1.5, .5, 1.3, { r: .5, yaw: x });
    for (let i = 0; i < 22; i++) { const a = R() * TAU, r = 1.4 + R() * 5.6, x = POOL.x + sin(a) * r, z = POOL.z + cos(a) * r; if (g(x, z) > POOL.y - .1) continue; M.put(new T.CircleGeometry(.3 + R() * .4, 9, .3, TAU - .6).rotateX(-PI / 2), i % 3 ? 0x5f9f6a : 0x7fb873, x, POOL.y + .03, z, { yaw: a }); if (i % 4 === 0) { M.ball(0xf6c9d0, x, POOL.y + .16, z, [.2, .16, .2]); M.ball(0xfff0c0, x, POOL.y + .28, z, .08); } }
    M.put(lathe([[0, .1], [.8, .22], [1.1, .5], [.7, .38], [0, .2]], 12), 0xe9dcd6, POOL.x + 5, g(POOL.x + 5, POOL.z - 6) - .05, POOL.z - 6, { rz: .2 }); M.ball(0xfff6ee, POOL.x + 5, g(POOL.x + 5, POOL.z - 6) + .42, POOL.z - 6, .3);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.slab(i % 3 ? COL.stone : COL.stone2, LIFT.x + sin(a) * 2, .34, LIFT.z + cos(a) * 2, .9, .5, .6, { yaw: a, r: .2 }); }
  }, 50);
  // ---- the bridge, the first hoofprints (two halves, their round sides outward), broken branches, and the furrows in the grove
  part('road', M => {
    const B = BRIDGE; for (const s of C.solids.filter(q => q.kind === 'ramp' && abs(q.z - B.z) < .1 && abs(q.x - B.x) < 9)) stair(M, s); for (let i = 0; i < 17; i++) M.box(i % 2 ? COL.plank : 0xb47f52, B.x - 4.96 + i * .62, B.y - .07, B.z, .58, .14, B.w * 2);
    for (const s of [-1, 1]) { const z = B.z + s * (B.w + .1); for (const x of [-5, -2.5, 0, 2.5, 5]) { M.beam(COL.red, [B.x + x, -1.5, z], [B.x + x, B.y + 1, z], .12); M.ball(COL.ridge, B.x + x, B.y + 1.06, z, .16); } for (const y of [.5, .9]) M.beam(COL.red, [B.x - 5, B.y + y, z], [B.x + 5, B.y + y, z], .06); M.lamp(B.x + s * 5, B.y + 1.5, z, .7); }
    const hoof = new T.CircleGeometry(.3, 10, 0, PI).rotateX(-PI / 2); TRACKS.forEach(([x, z], i) => { const b = TRACKS[min(i + 1, TRACKS.length - 1)], a = TRACKS[max(0, i - 1)], yaw = atan2(b[0] - a[0], b[1] - a[1]); for (const s of [-1, 1]) M.put(hoof, 0x6d4d36, x + cos(yaw) * s * .04, g(x, z) + .055, z - sin(yaw) * s * .04, { yaw: yaw - s * PI / 2, s: [1.25, 1, .8] }); });
    for (const [x, z, a] of [[15, 8.4, .4], [20.5, 7.4, .5], [25.6, 12.6, .3]]) { const y = g(x, z), to = atan2(GROVE.x - x, GROVE.z - z), p = r => [x + sin(to) * r, y + .5 - abs(r) * .1, z + cos(to) * r]; M.beam(COL.dark, [x, y, z], [x, y + .9, z], .12); M.beam(COL.wood, [x, y + .85, z], p(1.7), .08); M.beam(COL.wood, p(1), [p(1)[0] + .4, y + .7, p(1)[2] - .5], .05); M.ball(0xd9622f, ...p(1.8), [.4, .24, .4]); }
    for (const [x0, z0, x1, z1] of FURROWS) for (const o of [0, .9]) M.put(flat(Array.from({ length: 13 }, (_, i) => { const k = i / 12, x = x0 + (x1 - x0) * k + sin(k * 5 + o) * .4 + o * .5, z = z0 + (z1 - z0) * k - o * .7; return [x, g(x, z) + .05, z]; }), .34), COL.earth, 0, 0, 0);
    for (let i = 0; i < 46; i++) { const a = R() * TAU, r = sqrt(R()) * 13, x = GROVE.x + sin(a) * r, z = GROVE.z + cos(a) * r; M.put(new T.CircleGeometry(.13 + R() * .1, 5).rotateX(-PI / 2), [0xe2742c, 0xf2a93b, 0xc24a26][i % 3], x, g(x, z) + .06, z, { yaw: a }); }
  });
  // ---- the old roots round it: three thick arms that come out of the ground and go back in. Only the middle is solid (places/bellwater.js)
  part('roots', M => { for (const [x, z, r] of ROOTS) for (let k = 0; k < 4; k++) { const a = x + k * PI / 2 + .3 * sin(k * 3 + z), n = 5, at = i => { const u = i / n * 2 - 1, d = u * r * 1.5; return [x + sin(a) * d + cos(a) * .22 * (k - 1.5), g(x, z) - .12 + (.62 + .14 * (k % 2)) * (1 - u * u), z + cos(a) * d - sin(a) * .22 * (k - 1.5)]; }; for (let i = 0; i < n; i++) M.beam(k % 2 ? COL.wood : COL.dark, at(i), at(i + 1), .2 - .02 * k, true); } }, 48);
  // ---- the stairs to the shelf and down to the bells
  part('stairs', M => { stair(M, C.slopes.shelf); stair(M, C.slopes.bells); });
  // ---- the split tower: two halves that lean apart, a bell in each, the floor under them, the way along the back and the rail
  part('tower', M => {
    const t = TOWER, y0 = t.y; for (const s of [-1, 1]) { const x = t.x + s * (t.gap + 1.6); M.slab(COL.stone, x, y0 + 1.2, t.z, 4, 1.8, 6, { r: .4 }); M.slab(COL.cream, x, y0 + t.h - 1, t.z, 3.1, t.h - 2.2, 5.1, { r: .25 }); for (const h of [5, 10, 15]) { M.slab(COL.red, x, y0 + h, t.z, 3.4, .4, 5.4, { r: .25 }); M.box(COL.glow, x, y0 + h - 1.6, t.z + 2.6, 1.2, 1.5, .1); M.box(COL.dark, x, y0 + h - 1.6, t.z + 2.66, .1, 1.5, .06); M.box(COL.dark, x, y0 + h - 1.6, t.z + 2.66, 1.2, .1, .06); }
      M.roof(x + s * .5, y0 + 11.4, t.z, 2.9, 4, .9, { up: .5, top: .55 }); for (const z of [-2.2, 2.2]) for (const e of [-1, 1]) M.beam(COL.red, [x + e * 1.3, TOP, t.z + z], [x + e * 1.3, TOP + 5, t.z + z], .17); M.roof(x + s * .4, TOP + 4.8, t.z, 3, 4.2, 2.8, { up: .9, top: .1 }); M.ball(COL.ridge, x + s * .4, TOP + 7.8, t.z, .34); M.bell(x, TOP + 4.5, t.z, 1.25);
      for (let i = 0; i < 5; i++) M.slab(i % 2 ? COL.stone2 : COL.cream, t.x + s * (1.3 + R() * .4), y0 + 3 + i * 3.6, t.z + 1.4 - R() * 2.6, .9, .8, 1.2, { r: .2, yaw: R() }); } // the torn edge
    M.slab(COL.plank, t.x, TOP, t.z, 12.8, .4, 6.8, { r: .3 }); M.slab(COL.plank, -34.6, TOP - .2, -46, 15.6, .26, 2.2, { r: .1 }); M.slab(COL.plank, RAIL.x, TOP - .2, -47.4, 3, .3, 3, { r: .3 }); for (const x of [-30, -36, -41.2]) M.beam(COL.wood, [x, TOP - .4, -46.4], [x, -6, -47], .2);
    for (const x of [-28, -32, -36, -40]) for (const z of [-44.95, -47.05]) M.beam(COL.red, [x, TOP - .2, z], [x, TOP + .7, z], .06); for (const z of [-44.95, -47.05]) M.beam(COL.red, [-28, TOP + .6, z], [-40, TOP + .6, z], .045);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M.slab(COL.stone, HOIST.x + sin(a) * 1.8, BELLS + .3, HOIST.z + cos(a) * 1.8, .8, .5, .5, { yaw: a, r: .16 }); }
  });
  // ---- the rail, a drawing of its own: it runs over the pool of the frog, so near the lens it goes thin like a tree (world.js opens) and no post stands within 14 m of the frog, but a low one at its end
  const alone = (name, f) => { const M = maker(); f(M); const o = new T.Mesh(M.done(), mat); o.name = 'bw-' + name; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; root.add(o); parts[name] = o; return o; }, rail = alone('rail', M => {
    const y = z => RAIL.y0 + (RAIL.y1 - RAIL.y0) * (RAIL.z0 - z) / (RAIL.z0 - RAIL.z1), P = Array.from({ length: 12 }, (_, i) => RAIL.z1 + 5 * i), frog = C.guards.find(q => q.id === 'croaker');
    P.forEach((z, i) => { if (i) M.beam(COL.bronze, [RAIL.x, y(P[i - 1]) - .06, P[i - 1]], [RAIL.x, y(z) - .06, z], .1); if (!(i % 2) || hypot(RAIL.x + 1.4 - frog.x, z - frog.z) < 14) return;
      const f = g(RAIL.x + 1.4, z); M.beam(COL.red, [RAIL.x, y(z) - .1, z], [RAIL.x + 1.4, y(z) - 1.3, z], .09); M.beam(COL.red, [RAIL.x + 1.4, y(z) - 1.2, z], [RAIL.x + 1.4, max(-3, Number.isFinite(f) ? f : -3) - .2, z], .13); M.lamp(RAIL.x + 1.4, y(z) - .8, z, .7); });
    M.beam(COL.red, [RAIL.x, y(RAIL.z0) - .1, RAIL.z0], [RAIL.x, g(RAIL.x, RAIL.z0) - .3, RAIL.z0], .12);
  }); w.opens?.(rail);
  // ---- the roofs on their poles, the way home
  part('roofs', M => { for (const [x, y, z] of ROOFS) { const f = max(-1.2, g(x, z)); M.beam(COL.wood, [x, f - .3, z], [x, y - .5, z], .3); for (const s of [-1, 1]) { M.beam(COL.red, [x, y - 2.6, z], [x + s * 1.9, y - .5, z], .12); M.beam(COL.red, [x, y - 2.6, z], [x, y - .5, z + s * 1.9], .12); } M.slab(COL.red, x, y - .12, z, ROOF * 1.7, .3, ROOF * 1.7, { r: .4 }); M.roof(x, y - .75, z, ROOF * 1.16, ROOF * 1.16, .72, { up: .42, top: .62, rows: 4 }); M.slab(COL.plank, x, y + .02, z, ROOF * 1.45, .14, ROOF * 1.45, { r: .5 }); M.lamp(x + 1.5, y - 1.35, z, .9); } });
  // ---- the ground of the stag: its basin, a chime, stones of the fallen half, and on the shelf a small lookout
  part('bells', M => {
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; M.slab(i % 4 ? COL.stone : COL.stone2, BASIN.x + sin(a) * (BASIN.r + .3), BELLS + .32, BASIN.z + cos(a) * (BASIN.r + .3), 1, .5, .7, { yaw: a, r: .2 }); }
    const [cx, cz] = LIFT.chime; M.beam(COL.red, [cx, BELLS - .2, cz], [cx, BELLS + 2.5, cz], .13); M.box(COL.red, cx, BELLS + 2.3, cz, 1.7, .14, .14); M.roof(cx, BELLS + 2.5, cz, 1.2, .55, .5, { up: .25, top: .3, rows: 3 }); for (let i = 0; i < 4; i++) M.beam(COL.bronze, [cx - .6 + i * .4, BELLS + 2.2, cz], [cx - .6 + i * .4, BELLS + 1.7 - i * .16, cz], .06);
    for (const [x, z, s, a] of [[-33, -17, 1.3, .3], [-35.4, -21, .9, 1], [-31.5, -39, 1.4, 2], [-8.6, -38.6, 1, .6], [-14, -13.6, 1.1, 1.4]]) M.slab(COL.stone2, x, BELLS + .55 * s, z, 1.6 * s, .9 * s, 1.1 * s, { yaw: a, r: .3 });
    M.slab(COL.stone, 45.5, SHELF + .25, -36, 3.4, .5, 3.4, { r: .6 }); for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) M.beam(COL.red, [45.5 + x, SHELF + .2, -36 + z], [45.5 + x, SHELF + 3, -36 + z], .13); M.roof(45.5, SHELF + 2.9, -36, 2.3, 2.3, 1.7, { up: .6 }); M.lamp(45.5, SHELF + 2.4, -36);
  });
  const things = all.done(mat, 'things'); parts.things = things.lit.o;
  // ---- reeds: one drawing; they bow away from whoever walks through
  const blade = maker(); for (let i = 0; i < 6; i++) { const a = i * 2.4, r = .1 + i * .05, h = 1.1 + (i % 3) * .32; blade.put(new T.ConeGeometry(.045, h, 3, 1, true).translate(0, h / 2, 0), i % 2 ? 0x7fa05a : 0x97b567, sin(a) * r, 0, cos(a) * r, { rx: .12 * cos(a), rz: -.12 * sin(a) }); if (i % 3 === 0) blade.put(new T.CylinderGeometry(.06, .06, .3, 4, 1, true), 0x8a5a36, sin(a) * r * 1.5, h * .96, cos(a) * r * 1.5); }
  const spots = []; for (let i = 0; i < 900 && spots.length < (low ? 90 : 170); i++) { const near = i % 3, [cx, cz] = near ? [POOL.x, POOL.z] : RIVER[2 + i % 7], a = R() * TAU, r = near ? POOL.r - .6 + R() * 5 : 4 + R() * 1.6, x = cx + sin(a) * r, z = cz + cos(a) * r, y = g(x, z); if (y < -.75 || y > .1 || abs(z - BRIDGE.z) < 3.4 && abs(x - BRIDGE.x) < 13 || C.trails[0].pts.some(p => hypot(p[0] - x, p[2] - z) < 1.7) || C.near(x, z).some(s => s.name === 'tree' && hypot(s.x - x, s.z - z) < 1)) continue; spots.push({ x, y: y - .1, z, s: .8 + R() * .7, a, k: 0, i: -1 }); }
  const reeds = new T.InstancedMesh(blade.done(), look.toon({ kind: 'cloth', vertexColors: true, sway: .05 }), spots.length), o = new T.Object3D(); o.rotation.order = 'YXZ'; const set = (i, q, dir = 0) => { o.position.set(q.x, q.y, q.z); o.rotation.set(q.k * .9, dir, 0); o.scale.setScalar(q.s); o.updateMatrix(); if (q.i >= 0) reeds.setMatrixAt(q.i, o.matrix); }; reeds.name = 'bw-reeds'; reeds.count = 0; reeds.visible = reeds.frustumCulled = false; const eye = new T.Frustum(), pv = new T.Matrix4(), ball = new T.Sphere(new T.Vector3(), 3.4); /* only the ones in the picture stand in the list */ reeds.receiveShadow = true; root.add(reeds);
  // ---- the sail that goes up at the wharf, mist round the shelf, birds of the grove
  const cloth = new T.PlaneGeometry(4.4, 5, 8, 6), cp = cloth.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i) / 2.2, y = cp.getY(i) / 2.5; cp.setZ(i, .7 * (1 - x * x) * (1 - y * y * .6)); } cloth.computeVertexNormals(); const sail = new T.Group(), sheet = new T.Mesh(cloth, look.toon({ kind: 'cloth', color: 0xf3dcae, side: T.DoubleSide, glow: .1 })), yard = maker(); yard.beam(COL.dark, [-2.5, 0, 0], [2.5, 0, 0], .1); for (const x of [-2.5, 2.5]) yard.ball(COL.ridge, x, 0, 0, .15); sheet.castShadow = true; const top = new T.Mesh(yard.done(), mat); sail.add(sheet, top); sail.position.set(-6.6, 0, 48.85); sail.rotation.y = .35; root.add(sail);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x2 = cv.getContext('2d'), gr = x2.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.5, 'rgba(255,255,255,.24)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64); const tex = new T.CanvasTexture(cv), fog = new T.SpriteMaterial({ map: tex, color: 0xe9f1ee, transparent: true, depthWrite: false, opacity: .5 }), mist = [[30, -44, 13], [47, -42, 12], [38, -24.5, 11], [22, -39, 9]].slice(0, low ? 3 : 4).map(([x, z, s]) => { const m = new T.Sprite(fog); m.position.set(x, SHELF + 1, z); m.scale.set(s, s * .34, 1); root.add(m); return { m, x, s }; });
  const wing = new T.BufferGeometry(); wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, .16, 0, 0, -.16, .55, .02, -.06], 3)); wing.setIndex([0, 1, 2, 0, 2, 1]); wing.computeVertexNormals(); const birds = new T.InstancedMesh(wing, look.toon({ kind: 'plain', color: 0x5c4638, side: T.DoubleSide }), 14); birds.visible = false; birds.frustumCulled = false; root.add(birds); let up = -1;
  w.scene.add(root); let T0 = 0, look0 = 0, ship = null, hoist = 0; const bent = new Set();
  return {
    root, parts, reeds, sail, fly() { up = 0; birds.visible = true; },
    set hoist(k) { hoist = k; },
    update(dt, me) {
      T0 += dt; let touched = false; all.update(me);
      if (T0 > look0) { look0 = T0 + .3; ship ||= w.scene.getObjectByName('ship'); if (ship) { const d = hypot(max(-15 - me.x, 0, me.x - 7), max(55 - me.z, 0, me.z - 62)); ship.traverse(o => { if (o.name === 'line') o.visible = d < 6; else if (o.isMesh) { o.userData.shade ??= o.castShadow; o.castShadow = o.userData.shade && d < 18; } }); } } // the ink and the shadow of the ship: only where you can see them
      { const c = w.camera; eye.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); let n = 0; for (const q of spots) { ball.center.set(q.x, q.y + .8, q.z); const on = hypot(q.x - me.x, q.z - me.z) < (low ? 27 : 42) && eye.intersectsSphere(ball), i = on ? n++ : -1; if (i !== q.i) { q.i = i; touched = true; if (on) set(0, q, q.k ? q.dir ?? q.a : q.a); } } reeds.count = n; reeds.visible = n > 0; }
      if (hypot(me.x - POOL.x, me.z - POOL.z) < 18 || bent.size) spots.forEach((q, i) => { const dx = q.x - me.x, dz = q.z - me.z, d = hypot(dx, dz), want = d < 1.7 && abs(me.y - q.y) < 1.6 ? 1 - d / 1.9 : 0; if (!want && q.k < .01) { if (bent.delete(i)) { q.k = 0; set(i, q, q.a); touched = true; } return; } bent.add(i); q.k += (want - q.k) * (1 - Math.exp(-(want ? 14 : 4) * dt)); if (want) q.dir = atan2(dx, dz); set(i, q, q.dir ?? q.a); touched = true; }); if (touched) reeds.instanceMatrix.needsUpdate = true;
      sail.visible = hypot(me.x - sail.position.x, me.z - sail.position.z) < (low ? 48 : 75); const h = 3.2 + 4.6 * hoist; top.position.y = h + .1; sheet.scale.set(1, max(.12, hoist), 1); sheet.position.y = h - 2.5 * max(.12, hoist); sheet.rotation.x = .04 * sin(T0 * 1.3);
      for (const q of mist) q.m.position.x = q.x + sin(T0 * .12 + q.s) * 3;
      if (up >= 0) { up += dt; for (let i = 0; i < 7; i++) { const a = i * .9 + 2, r = 1 + up * (3 + i % 3), x = GROVE.x + sin(i * 2.4) * 5 + sin(a) * r * .6, z = GROVE.z + cos(i * 2.4) * 4 - r, y = g(GROVE.x, GROVE.z) + 3.4 + up * (2.2 + (i % 4) * .4), f = sin(up * 17 + i) * .8; for (const s of [0, 1]) { o.position.set(x, y, z); o.rotation.set(0, a + (s ? PI : 0), s ? -f : f); o.scale.setScalar(1); o.updateMatrix(); birds.setMatrixAt(i * 2 + s, o.matrix); } } birds.instanceMatrix.needsUpdate = true; if (up > 7) { up = -1; birds.visible = false; } }
    },
    dispose() { all.dispose(); root.removeFromParent(); root.traverse(q => { if (q.geometry && q.type !== 'Sprite') q.geometry.dispose(); }); tex.dispose(); fog.dispose(); },
  };
}
