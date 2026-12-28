// Ebbstone Coast, everything that stands there: columns of basalt, the flat wet shore, tide pools, nets and boats at the wharf. A few shapes put together
// into one drawing for each part of the land. All numbers come from the plan in places/skerry.js, so you always stand on what you see.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { layBoughs } from './pines.js';
import { createCells, nearby } from '../cells.js';
import { DEN, POOLS, PRINTS, ROCKS, SEA, STACKS } from '../../places/skerry.js';
import { MOVE } from '../../places/skerry_plan.js';
import { createAir } from './air.js'; // snow, gulls and the light in the dark
import { layMeadow } from './meadow.js'; // the salt grass, the wharf, the slope of the cliffs
import { laySmall } from './small.js'; // tufts, stones, ripples and ice, region by region
import { layCoast } from './coast.js'; // all that came with the great coast
const { PI, sin, cos, min, max, hypot, atan2, sqrt } = Math, TAU = PI * 2, [WX, WZ] = MOVE.wharf;
export const COL = { rock: 0x5f6472, rock2: 0x747a87, dark: 0x3f4450, top: 0x8fae66, pool: 0x7fd0cf, sand: 0xdcc793, wet: 0xa9a184, damp: 0xb59c6c, silt: 0x8d8c78, weed: 0x6f8a3c, rust: 0xa8713a, wood: 0x9a6242, plank: 0xc08a5a, net: 0xd8b98a, red: 0xc4513d, cream: 0xf4e2bf, shell: 0xf3e6da, coral: 0xe88a72 };
const rand = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export function maker(fine = 7) { // fine: how many sides a pole has
  const P = [], N = [], K = [], I = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), v = new T.Vector3(), n3 = new T.Matrix3(), c = new T.Color(), UP = new T.Vector3(0, 1, 0);
  const cube = new T.BoxGeometry(1, 1, 1), ball = fine < 7 ? new T.SphereGeometry(1, 7, 5) : new T.SphereGeometry(1, 8, 6), pole = new T.CylinderGeometry(1, 1, 1, fine), rod = new T.CylinderGeometry(1, 1, 1, 4, 1, true), six = new T.CylinderGeometry(.94, 1, 1, 6, 1).toNonIndexed(); six.computeVertexNormals();
  function put(g, col, x, y, z, { yaw = 0, rx = 0, rz = 0, s = 1, quat = null, shade = null, own = false } = {}) {
    m.compose(new T.Vector3(x, y, z), quat || q.setFromEuler(e.set(rx, yaw, rz)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)); n3.getNormalMatrix(m); const o = P.length / 3, A = g.attributes; c.set(col);
    for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i); const f = shade ? shade(v) : 1; v.applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).applyNormalMatrix(n3); N.push(v.x, v.y, v.z); own ? K.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)) : K.push(c.r * f, c.g * f, c.b * f); }
    if (g.index) for (const i of g.index.array) I.push(i + o); else for (let i = 0; i < A.position.count; i++) I.push(i + o);
  }
  return {
    get count() { return I.length; }, put, box: (col, x, y, z, w, h, d, o = {}) => put(cube, col, x, y, z, { ...o, s: [w, h, d] }), ball: (col, x, y, z, s, o = {}) => put(ball, col, x, y, z, { ...o, s }),
    beam(col, a, b, r) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), l = d.length(); put(r < .05 ? rod : pole, col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { quat: new T.Quaternion().setFromUnitVectors(UP, d.normalize()), s: [r, l, r] }); },
    // one six-sided column with its foot at y: darker below, its head a slab of moss or a small pool
    column(x, y, z, r, h, o = {}) { put(six, o.col ?? COL.rock, x, y + h / 2, z, { yaw: o.yaw || 0, rx: o.rx || 0, rz: o.rz || 0, s: [r, h, r], shade: p => .62 + .38 * (p.y + .5) }); // lying down: y is where its middle is
      if (!(o.rx || o.rz)) put(six, o.head ?? COL.top, x, y + h + .03, z, { yaw: o.yaw || 0, s: [r * .9, .08, r * .9] }); },
    // a flat net over the ground: at(u, v) -> [x, z, colour, lift]
    sheet(nu, nv, at, ground, round = false) { const o = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, z, col, up = .05] = at(i / nu, j / nv), y = ground(x, z), k = .4; P.push(x, y + up, z); v.set(ground(x - k, z) - ground(x + k, z), 2 * k, ground(x, z - k) - ground(x, z + k)).normalize(); N.push(v.x, v.y, v.z); c.set(col); K.push(c.r, c.g, c.b); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, d = a + nu + 1; I.push(a, b, d, b, d + 1, d); } },
    done() { const g = new T.BufferGeometry(); g.setIndex(I); for (const [k, a] of [['position', P], ['normal', N], ['color', K]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3)); g.computeBoundingSphere(); return g; },
  };
}
const blade = new T.ConeGeometry(1, 1, 4);
const mixed = (a, b, k) => new T.Color(a).lerp(new T.Color(b), min(1, max(0, k)));

export function build({ C, w }) {
  const look = w.look, root = new T.Group(), g = C.ground, low = w.tier === 'low', R = rand(91); root.name = 'skerry';
  const stone = look.toon({ kind: 'stone', vertexColors: true, gloss: .5 }), wood = look.toon({ kind: 'wood', vertexColors: true, gloss: .25 }), flat = look.toon({ kind: 'plain', vertexColors: true });
  // SPEED: one drawing for each paint (echo/cells.js), with only the squares you see; far: small and low, so from there you do not see it
  const all = createCells({ w, root, name: 'sk' }), FAR = { light: 1e9 /* you see it from everywhere */, wrack: 50, rime: 50, shore: 50, pools: 28, small: low ? 34 : 50, meadow: low ? 42 : 60, pots: low ? 32 : 50, stones: low ? 45 : 70, ripples: low ? 26 : 36, winter: low ? 42 : 60, ...(low ? { wharf: 62, planks: 62, reeds: 48, huts: 105, wreck: 85, spires: 105, west: 125, east: 125, pines: 130, drifts: 38, shades: 26 } : {}) }, paints = new Map(), far = name => FAR[name] ?? 175, later = new Map(), part = (name, f, m, shade = true, spots = null) => { const M = maker(), near = spots && nearby(C, far(name)); f(M, near ? spots.filter(near) : spots); const l = paints.get(m) || []; paints.set(m, l); l.push([M.done(), { shade, far: far(name) }]);
    if (!near) return; const rest = spots.filter(q => !near(q)), late = later.get(m) || []; later.set(m, late); if (rest.length) late.push(function* () { const M = maker(); for (let i = 0; i < rest.length; i += 6) { f(M, rest.slice(i, i + 6)); yield; } return { geometry: M.done(), shade, far: far(name) }; }); }; // spots: what stands out of sight from where you arrive comes a moment later
  // a group of columns: the highest in the middle, each a little turned, some broken off
  const group = (M, x, z, r, h, n) => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * .92 * sqrt(i / n), k = 1 - .55 * (d / r) - .22 * R(), s = .62 + .3 * R(), X = x + sin(a) * d, Z = z + cos(a) * d; M.column(X, g(X, Z) - .7, Z, s + .22, max(.5, h * k) + .7, { yaw: R() * 2, col: R() < .4 ? COL.rock2 : COL.rock, head: R() < .28 ? COL.pool : R() < .3 ? COL.rock2 : COL.top }); } };
  const west = STACKS.filter(q => q[0] < 176), east = STACKS.filter(q => q[0] >= 176);
  part('west', M => { for (const q of west) group(M, ...q); for (const [x, z, a] of [[135, -181, .4], [120, -186, 1.5], [156, -192, 2.2]]) { const y = g(x, z); M.column(x, y + .3 - 1.8, z, .55, 3.6, { rz: PI / 2 - .06, yaw: a }); } }, stone);
  part('east', M => { for (const q of east) group(M, ...q); for (const [x, z, a] of [[229, -165.4, .9], [228.5, -177, 2.4], [212, -26, 1.1]]) M.column(x, g(x, z) + .28 - 1.5, z, .5, 3, { rz: PI / 2 - .05, yaw: a }); }, stone);
  // ---- the shore where the sea was: wet sand that gets lighter to the edge, ripples, the three humps of bare rock
  part('shore', M => {
    const out = DEN.r - 1.4, hump = (x, z) => max(0, ...ROCKS.map(q => 1 - hypot(x - q.x, z - q.z) / q.r)), nu = low ? 48 : 72, nv = low ? 16 : 24;
    M.sheet(nu, nv, (u, v) => { const a = -u * TAU, r = out * v ** .8 * (1 + .05 * sin(a * 5 + 1) + .03 * sin(a * 11)), x = DEN.x + sin(a) * r, z = DEN.z + cos(a) * r, h = hump(x, z), ripple = .5 + .5 * sin(z * 2.3 + sin(x * .7) * 1.4); let c = mixed(COL.silt, COL.wet, .35 + .5 * ripple); c = mixed(c, COL.damp, (v - .6) * 3); if (h > .12) c = mixed(COL.rock2, COL.top, h > .62 ? .75 : h * .7); return [x, z, c, v > .985 ? -.12 : .05]; }, g);
  }, flat, false);
  // ---- on the shore: small columns round the humps, stranded weed, starfish, shells, a dry boat
  part('wrack', M => {
    for (const q of ROCKS) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + q.x, d = q.r * (.78 + .16 * R()), x = q.x + sin(a) * d, z = q.z + cos(a) * d; M.column(x, g(x, z) - .4, z, .34 + .2 * R(), .55 + .25 * R(), { yaw: a, col: COL.rock2 }); }
    for (let i = 0; i < 26; i++) { const a = R() * TAU, r = 5 + R() * 14, x = DEN.x + sin(a) * r, z = DEN.z + cos(a) * r; if (ROCKS.some(q => hypot(q.x - x, q.z - z) < q.r)) continue; const y = g(x, z) + .07; if (i % 3 === 0) for (let k = 0; k < 5; k++) M.box(COL.coral, x + sin(k * TAU / 5) * .16, y, z + cos(k * TAU / 5) * .16, .12, .05, .34, { yaw: k * TAU / 5 }); else if (i % 3 === 1) M.ball(COL.shell, x, y, z, [.17, .1, .2]); else for (let k = 0; k < 3; k++) M.box(k % 2 ? COL.weed : COL.rust, x + k * .22, y - .01, z + .2 * sin(k * 2 + x), .16, .04, 1.1, { yaw: a + k * .5 }); }
  }, stone);
  part('pools', M => {
    for (const [x, z, r] of POOLS) { const n = Math.round(r * (low ? 3.8 : 5)); for (let i = 0; i < n; i++) { const a = i / n * TAU, d = r + .5 + .5 * sin(i * 3.1), X = x + sin(a) * d, Z = z + cos(a) * d; if (C.trails[3].pts.some((p, k, l) => { if (!k) return false; const a = l[k - 1], dx = p[0] - a[0], dz = p[2] - a[2], t = min(1, max(0, ((X - a[0]) * dx + (Z - a[2]) * dz) / (dx * dx + dz * dz))); return hypot(X - a[0] - dx * t, Z - a[2] - dz * t) < 2.2; })) continue; M.column(X, g(X, Z) - .5, Z, .42 + .24 * R(), .7 + .35 * R(), { yaw: a, col: i % 3 ? COL.rock : COL.rock2, head: i % 4 ? COL.top : COL.rock2 }); } for (let i = 0; i < 5; i++) { const a = R() * TAU, d = R() * r * .7; M.ball(i % 2 ? COL.coral : COL.shell, x + sin(a) * d, g(x + sin(a) * d, z + cos(a) * d) + .1, z + cos(a) * d, [.28, .16, .28]); } }
    PRINTS.forEach(([x, z], i) => { const b = PRINTS[min(i + 1, PRINTS.length - 1)], a = PRINTS[max(0, i - 1)], yaw = atan2(b[0] - a[0], b[1] - a[1]), s = i % 2 ? 1 : -1, X = x + cos(yaw) * s * 1.1, Z = z - sin(yaw) * s * 1.1, y = g(X, Z) + .06, F = new T.CircleGeometry(1, 12).rotateX(-PI / 2); M.put(F, 0x9c8455, X, y, Z, { yaw, s: [.62, 1, .8] }); for (const t of [-1.5, -.5, .5, 1.5]) M.put(F, 0x8a734a, X + sin(yaw + t * .36) * 1.02, y + .004, Z + cos(yaw + t * .36) * 1.02, { yaw: yaw + t * .3, s: [.15, 1, .34] }); });
  }, stone, false);
  // ---- the wharf: nets on poles, crates, two boats pulled up on the sand
  part('wharf', M => {
    const boat = (x, z, yaw, col) => { const y = g(x, z), n = 7, L = 2.3, W = .85, at = (k, s, h) => { const w = W * (1 - Math.abs(k) ** 2.4) * s, Z = k * L; return [x + sin(yaw) * Z + cos(yaw) * w, y + h + .25 * k * k, z + cos(yaw) * Z - sin(yaw) * w]; }; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n; M.beam(col, at(a, s, .72), at(b, s, .72), .09); M.beam(COL.plank, at(a, s * .86, .46), at(b, s * .86, .46), .16); M.beam(COL.wood, at(a, s * .5, .2), at(b, s * .5, .2), .2); } M.beam(COL.wood, at(-1, 0, .1), at(1, 0, .1), .14); for (const k of [-.4, .35]) M.beam(COL.plank, at(k, -.9, .6), at(k, .9, .6), .1); };
    boat(-11 + WX, 44 + WZ, .9, COL.red); boat(12.4 + WX, 38 + WZ, -.7, 0x3f7f86); boat(207, 26, 1.9, 0xd9a441); boat(136, 36, .3, 0x4f7f6a);
    for (const [x, z, a, b, h] of [[-7 + WX, 45 + WZ, 2.4, 1.6, .9], [8.4 + WX, 44.6 + WZ, 3, 1.8, .8]]) { M.box(COL.plank, x, h / 2, z, a, h, b); M.box(COL.wood, x, h - .06, z, a + .08, .12, b + .08); M.box(COL.wood, x, .12, z, a + .08, .12, b + .08); }
    for (const P of [[[161.4, 26.6], [159.4, 30], [157.6, 33.4]], [[186, 24], [190, 23], [194, 23.4]], [[134, 26], [130, 23], [127, 19]], [[112, 14], [108.6, 11.8], [105, 11]]]) P.forEach(([x, z], i) => { const y = g(x, z); M.beam(COL.wood, [x, y - .2, z], [x, y + 2.5, z], .1); M.ball(COL.red, x, y + 2.55, z, .16); if (!i) return; const [a, b] = P[i - 1]; for (let k = 0; k < 5; k++) { const h = 2.3 - k * .42, sag = .35; const m = [(a + x) / 2, y + h - sag, (b + z) / 2]; M.beam(COL.net, [a, y + h, b], m, .028); M.beam(COL.net, m, [x, y + h, z], .028); } for (let k = 1; k < 7; k++) { const u = k / 7, X = a + (x - a) * u, Z = b + (z - b) * u, s = .35 * (1 - Math.abs(2 * u - 1)); M.beam(COL.net, [X, y + 2.3 - s, Z], [X, y + .62 - s, Z], .024); if (k % 3 === 1) M.ball(COL.cream, X, y + 2.3 - s, Z, .1); } });
    M.box(COL.plank, 9.1 + WX, .87, 44.6 + WZ, .5, .12, 1.2); for (let i = 0; i < 4; i++) M.ball(i % 2 ? COL.coral : COL.shell, 7.4 + WX + i * .5, .9, 44.4 + WZ + .2 * (i % 2), [.2, .12, .3], { yaw: i });
  }, wood);
  // ---- the Rime Flats in the far west, where the Sleet Crane walks: white frost on the grass and thin blades of ice, all in one drawing
  part('rime', M => {
    for (const [hx, hz] of C.homes.filter(h => h.area === 'rime').map(h => [h.x, h.z])) {
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 2.2 + i * .62 : 0, x = hx + sin(a) * r, z = hz + cos(a) * r, s = i ? .9 + .5 * R() : 2.4; M.sheet(low ? 24 : 30, 3, (u, v) => { const b = -u * TAU, q = s * v * (1 + .12 * sin(b * 3 + i) + .08 * sin(b * 7 + i * 2)); return [x + sin(b) * q, z + cos(b) * q, v > .9 ? mixed(0xcfe9d8, 0xb7d78a, .5) : mixed(0xe2f1f6, 0xc4e4ec, v * v), .06 - .03 * v]; }, g); }
      for (let i = 0; i < 15; i++) { const a = i * 2.4 + 1, r = 4.2 + (i % 5) * .8, x = hx + sin(a) * r, z = hz + cos(a) * r, h = .3 + .5 * R(); for (let k = 0; k < 3; k++) M.put(blade, k ? 0xa8d9ee : 0xe9f8ff, x + (k - 1) * .13, g(x, z) + h * (k ? .3 : .45), z + .06 * k, { yaw: a, rz: (k - 1) * .35, s: [.07, h * (k ? .7 : 1), .07] }); }
    }
  }, flat, false);
  layCoast({ C, w, part, paints: { stone, wood, flat }, R, low, blade, mixed });
  const help = laySmall({ C, part, paints: { stone, flat }, low, mixed }); layMeadow({ C, part, paints: { flat, wood }, low, ...help });
  for (const [m, l] of paints) { for (const q of l) all.add(...q); all.done(m); all.later(later.get(m) || [], m, m.name + '2'); } const boughs = layBoughs({ C, w, all, low });
  // ---- the sea far out, that comes back after a win; gulls over it
  const wing = new T.BufferGeometry(); wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, .16, 0, 0, -.16, .8, .04, -.1], 3)); wing.setIndex([0, 1, 2, 0, 2, 1]); wing.computeVertexNormals(); const n = low ? 5 : 8, gulls = new T.InstancedMesh(wing, look.toon({ kind: 'plain', color: 0xf7f7f0, side: T.DoubleSide }), n * 2), o = new T.Object3D(); gulls.frustumCulled = false; gulls.name = 'sk-gulls'; root.add(gulls);
  const foam = new T.Mesh(new T.PlaneGeometry(1, 1, low ? 22 : 40, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xf4fffb, transparent: true, opacity: .5, depthWrite: false })), fp = foam.geometry.attributes.position; foam.name = 'sk-foam'; foam.frustumCulled = false; root.add(foam); // the edge of the sea, that comes and goes
  const line = []; for (let i = 0; i <= (low ? 22 : 40); i++) { const u = i / (low ? 22 : 40) * (SEA.length - 1), k = min(SEA.length - 2, u | 0), f = u - k, [a, b] = [SEA[k], SEA[k + 1]]; line.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  w.scene.add(root); let t = 0; const air = createAir({ C, w, root });
  return {
    root, gulls, air, see: me => { all.update(me); boughs.update(me); },
    update(dt, me) {
      if (me) { all.update(me); boughs.update(me); air.update(dt, me); foam.visible = gulls.visible = Math.hypot(me.x - DEN.x, me.z - DEN.z) < DEN.r + 50; } // low and small: from farther you do not see them
      t += dt; const m = line.length, s = 5.4 + .8 * sin(t * .55); for (let j = 0; j < 2; j++) for (let i = 0; i < m; i++) { const [x, z] = line[i], dx = DEN.x - x, dz = DEN.z - z, l = hypot(dx, dz) || 1, d = s + (j ? .28 : -.28) * (1 + .5 * sin(i * 1.7 + t)) + .4 * sin(i * .9 + t * .8), X = x + dx / l * d, Z = z + dz / l * d; fp.setXYZ(j * m + i, X, max(-.44, g(X, Z)) + .06, Z); } fp.needsUpdate = true; foam.material.opacity = .34 + .2 * sin(t * .55 + 1.2);
      for (let i = 0; i < n; i++) { const a = t * (.16 + .02 * (i % 3)) + i * 2.1, r = 13 + i * 2.4, x = DEN.x + sin(a) * r, z = DEN.z - 10 + cos(a) * r * .7, y = 13 + (i % 4) * 1.8 + sin(t * .5 + i), f = .25 + .45 * max(0, sin(t * .7 + i * 2)) * sin(t * 9 + i); for (const e of [0, 1]) { o.position.set(x, y, z); o.rotation.set(0, a + PI / 2 + (e ? PI : 0), e ? -f : f); o.scale.setScalar(1); o.updateMatrix(); gulls.setMatrixAt(i * 2 + e, o.matrix); } } gulls.instanceMatrix.needsUpdate = true;
    },
    dispose() { all.dispose(); boughs.dispose(); air.dispose(); root.removeFromParent(); root.traverse(q => q.geometry?.dispose()); foam.material.dispose(); },
  };
}
