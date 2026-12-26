// Bellwater as a country: the regions, drawn from the plan in places/bellwater_country.js (C.country). Everything that stands still goes into the one drawing of the land (cells.js),
// what glows into a second. What lives: the woolly ones in the pastures, one drawing of their own.
//   const Y = country({ C, w, look, low, part, glow, COL, root, lathe })   part(name, f, far) and glow(name, f, far): f gets the maker of build.js      Y.update(dt, me)   Y.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { FIELDS, TEMPLE, UP } from '../../places/bellwater_land.js';
const { PI, sin, cos, abs, max, min, hypot, atan2, floor } = Math, TAU = PI * 2;
const CLAY = 0xc4694a, CLAY2 = 0xa9543c, PINK = [0xf6b8cb, 0xffd3de, 0xee9cb8], MOSS = [0x4f7f45, 0x5e914c, 0x6d9f55], BARK = 0x6a5240, HEATH = [0xa678b8, 0x8e63a6, 0xc295c9], CROP = [0xe0bf55, 0xcfae48, 0xa9bf58], WOOL = 0xf3ead8;

// a house roof with two sides and a ridge: half wide, half deep, high
function gable(w, d, h) { const P = [[-w, 0, d], [w, 0, d], [w, h, 0], [-w, h, 0], [w, 0, -d], [-w, 0, -d]], F = [[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3], [0, 5, 4], [0, 4, 1]], a = []; for (const f of F) for (const i of f) a.push(...P[i]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; }
// a row of barley or rice: thin leaves that lean both ways
function crop(l, n, h) { const a = [], N = []; for (let i = 0; i < n; i++) { const x = -l / 2 + (i + .5) * l / n, z = (i % 5 - 2) * .13, u = i % 2 ? .085 : -.085, t = (i % 3 - 1) * .16, H = h * (.72 + (i * 7 % 5) * .09); a.push(x - u, 0, z, x + u, 0, z, x + t, H, z + (i % 2 ? .1 : -.1)); for (let k = 0; k < 3; k++) N.push(0, .92, .4); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g; }

export function country({ C, w, look, low, part: lay, glow, COL, root, lathe }) {
  const BIG = ['house', 'stilt', 'temple'], part = (name, f, far) => lay(name, f, low && !BIG.includes(name) ? far * .62 : far); // on a phone only what stands out against the sky is drawn from far
  const O = C.country, g = C.ground, blob = low ? new T.IcosahedronGeometry(1, 1) : new T.IcosahedronGeometry(1, 2), tuft = low ? new T.IcosahedronGeometry(1, 0) : blob;
  const put = (M, c, x, y, z, s, yaw = 0) => M.put(blob, c, x, y, z, { s, yaw });
  // ---- the village: cream walls on a stone foot, dark beams, roofs of clay, a porch
  const house = (M, { x, y, z, q, w: W = 1.9, d: D = 1.9, f }, G = null, H = 2.7) => {
    const yaw = q ? PI / 2 : 0, p = (a, b) => [x + a * cos(yaw) + b * sin(yaw), z - a * sin(yaw) + b * cos(yaw)], bx = (c, a, h, b, sx, sy, sz) => { const [u, v] = p(a, b); M.box(c, u, y + h, v, sx, sy, sz, { yaw }); };
    if (G) { for (const a of [-W * .55, W * .55]) { const [u, v] = p(a, f * (D + .03)); G.box(0xffdf9a, u, y + 1.75, v, .8, .85, .06, { yaw }); const [i, j] = p(a, -f * (D + .03)); G.box(0xffdf9a, i, y + 1.75, j, .8, .7, .06, { yaw }); } return; }
    bx(COL.stone2, 0, .2, 0, W * 2 + .3, .6, D * 2 + .3); bx(COL.cream, 0, 1.6, 0, W * 2, H - .3, D * 2); for (const a of [-1, 1]) for (const b of [-1, 1]) bx(COL.dark, a * W, 1.6, b * D, .24, H - .1, .24); for (const b of [-1, 1]) { bx(COL.wood, 0, H, b * D, W * 2 + .2, .2, .26); bx(COL.wood, 0, 1.15, b * D, W * 2, .1, .12); }
    bx(COL.dark, 0, 1.2, f * D, 1.05, 2, .14); bx(COL.wood, 0, 1.2, f * (D + .05), .85, 1.85, .1); const [rx, rz] = p(0, 0); M.put(gable(W + .7, D + .85, 1.9), CLAY, rx, y + H, rz, { yaw }); M.put(gable(W + .75, .34, .22), CLAY2, rx, y + H + 1.78, rz, { yaw }); const [cx, cz] = p(W * .5, -.5 * f); M.box(COL.stone, cx, y + H + 1.7, cz, .6, 1.3, .6, { yaw });
    { const [u, v] = p(0, f * (D + .75)); M.box(CLAY2, u, y + 2.55, v, 2, .1, 1.5, { yaw, rx: .18 * f }); for (const a of [-.9, .9]) { const [i, j] = p(a, f * (D + 1.35)); M.beam(COL.dark, [i, y, j], [i, y + 2.45, j], .08); } }
  };
  for (const h of O.houses) { part('house', M => house(M, h), 170); glow('house', G => house(null, h, G), 90); }
  part('village', M => {
    if (O.well) { const [x, y, z] = O.well; M.put(lathe([[1.05, 0], [1.1, .85], [.8, .9], [.78, .3]], 10), COL.stone, x, y, z); for (const s of [-1, 1]) M.beam(COL.dark, [x + s * .95, y, z], [x + s * .95, y + 2.3, z], .09); M.put(gable(1.3, .9, .7), CLAY, x, y + 2.2, z); M.beam(COL.wood, [x - .95, y + 1.7, z], [x + .95, y + 1.7, z], .07); }
    for (const h of O.houses) { const s = h.w + .5, [x, z] = h.q ? [h.x, h.z + s] : [h.x + s, h.z]; M.put(lathe([[.24, 0], [.36, .3], [.26, .55], [.2, .56]], 7), CLAY2, x, h.y, z); put(M, MOSS[1], x, h.y + .75, z, .34); }
  }, 90);
  // ---- the fields: rows on two steps
  FIELDS.forEach((y, k) => { const rows = []; for (let z = k ? -157 : -138; z < (k ? -120 : -95); z += 1.9) for (let x = -216; x < -118; x += 5) { const a = [[-2.6, 0], [2.6, 0], [0, 0]].every(([u]) => abs(g(x + u, z) - y) < .05 && (O.houses.every(h => hypot(h.x - x - u, h.z - z) > 5)) && C.trails[0].pts.every((p, i, l) => { if (!i) return true; const o = l[i - 1], dx = p[0] - o[0], dz = p[2] - o[2], t = max(0, min(1, ((x + u - o[0]) * dx + (z - o[2]) * dz) / (dx * dx + dz * dz || 1))); return hypot(o[0] + dx * t - x - u, o[2] + dz * t - z) > 2.8; })) && C.homes.every(h => hypot(h.x - x, h.z - z) > h.r + 3); if (a) rows.push([x, z]); }
    const c = crop(4.9, low ? 34 : 56, k ? 1.1 : .85); part('field' + k, M => rows.forEach(([x, z], i) => M.put(c, k ? CROP[floor(z) & 1] : CROP[2], x, y, z)), low ? 62 : 95); });
  // ---- the lakes: planks on poles, and houses that stand in the water
  part('planks', M => {
    for (const s of O.decks) { const n = Math.ceil(s.lhz * 2 / .8), yaw = atan2(s.ux, s.uz), at = (k, a) => [s.x + s.ux * (k * 2 - 1) * s.lhz + s.uz * a, s.z + s.uz * (k * 2 - 1) * s.lhz - s.ux * a]; for (let i = 0; i < n; i++) { const [x, z] = at((i + .5) / n, 0); M.box(i % 3 ? COL.plank : 0xb47f52, x, .09, z, s.lhx * 2 + (i * 7 % 3) * .12, .13, .72, { yaw }); } for (let i = 0; i <= n; i += 4) for (const e of [-1, 1]) { const [x, z] = at(i / n, e * (s.lhx + .1)); M.beam(COL.dark, [x, -1.3, z], [x, .75, z], .11); } }
    for (const [x, y, z] of O.sills) for (let i = 0; i < 4; i++) M.box(i % 2 ? COL.plank : 0xb47f52, x, y - .06, z - .78 + i * .53, 4.6, .12, .48);
    for (const [x, z] of O.joints) M.put(lathe([[0, 0], [1.75, 0], [1.75, .14], [0, .15]], 9), COL.plank, x, .02, z);
  }, 120);
  for (const h of O.stilts) { part('stilt', M => { M.slab(COL.plank, h.x, h.y, h.z, 6.2, .26, 6.2, { r: .2 }); for (const a of [-2.7, 0, 2.7]) for (const b of [-2.7, 2.7]) M.beam(COL.dark, [h.x + a, -1.4, h.z + b], [h.x + a, h.y - .1, h.z + b], .16); house(M, { ...h, w: 2, d: 2 }); M.slab(COL.wood, h.x - 2, .02, h.z + 5.4, 3.4, .5, 1.2, { r: .5, yaw: .4 }); M.box(COL.dark, h.x - 2, .06, h.z + 5.4, .9, .1, 1, { yaw: .4 }); }, 170); glow('stilt', G => house(null, { ...h, w: 2, d: 2 }, G), 100); } // and its little boat
  // ---- the temple under water
  part('temple', M => {
    const { x, z, r } = TEMPLE; for (let i = 0; i < 6; i++) { const e = r + 3.2 - i * 1.7, n = 9; for (let k = 0; k < n; k++) { const a = PI + (k - (n - 1) / 2) * 1.7 / e, u = x + sin(a) * e, v = z + cos(a) * e; M.slab(i % 2 ? COL.stone : COL.stone2, u, g(u, v) + .16, v, 1.72, .5, 1.6, { yaw: a, r: .1 }); } } // stairs that go on under the water
    for (const [a, y, b, h] of O.columns) { M.put(lathe([[.56, 0], [.5, .4], [.44, h + .3]], 9), 0xe9e0cc, a, y - .3, b); M.slab(COL.stone2, a, y + .3, b, 1.5, .5, 1.5, { r: .15 }); if (h > 4) M.slab(COL.stone2, a, y + h + .3, b, 1.4, .4, 1.4, { r: .15 }); else M.slab(COL.stone2, a + 1.6, y + .5, b + .7, .9, .9, 1.7, { r: .3, yaw: h }); M.put(tuft, MOSS[1], a + .3, y + h * .55, b + .3, { s: [.32, .5, .32] }); }
    M.slab(COL.cream, x, UP + .1, z, 3.8, 3.4, 3.8, { r: .2 }); for (const a of [-1.8, 1.8]) for (const b of [-1.8, 1.8]) M.beam(COL.red, [x + a, UP - 3.3, z + b], [x + a, UP + .4, z + b], .2); M.roof(x, UP + .15, z, 3.4, 3.4, 2, { up: .7, top: .1 }); M.ball(COL.ridge, x, UP + 2.3, z, .3);
  }, low ? 130 : 190);
  // ---- blossom, round gates with a wind bell
  part('petals', M => O.blossoms.forEach(([x, z], j) => { for (let i = 0; i < 9; i++) { const a = i * 2.4 + j, r = .8 + (i * 5 % 9) * .3, u = x + sin(a) * r, v = z + cos(a) * r; M.put(new T.CircleGeometry(.13, 4).rotateX(-PI / 2), PINK[i % 3], u, g(u, v) + .05, v, { yaw: a }); } }), 34);
  part('gates', M => { for (const [x, y, z, a] of O.gates) { M.put(new T.TorusGeometry(3, .38, low ? 5 : 8, 20).translate(0, 2.3, 0), COL.cream, x, y, z, { yaw: a }); const at = e => [x + cos(a) * e, z - sin(a) * e]; for (const e of [-1, 1]) { const [u, v] = at(e * 4.3); M.box(COL.cream, u, y + 1.1, v, 2.4, 2.4, .5, { yaw: a }); M.box(CLAY, u, y + 2.4, v, 2.6, .22, .9, { yaw: a }); } M.bell(x, y + 5, z, .38); } }, 130);
  part('fold', M => { for (const [x, y, z, a] of O.fold) for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 1.15; const c = i % 3 ? COL.stone : COL.stone2, X = x + cos(a) * u, Z = z - sin(a) * u, top = y + 1.34 + (i * 5 % 3) * .07; low ? M.box(c, X, top - .75, Z, 1.16, 1.5, .8, { yaw: a }) : M.slab(c, X, top, Z, 1.16, 1.5, .8, { r: .2, yaw: a }); } }, 110); // round the stag
  part('walls', M => { for (const [x, z, l, q] of O.walls) for (let i = 0; i < l * 2; i++) { const u = q ? x : x - l + i + .5, v = q ? z - l + i + .5 : z; M.slab(i % 3 ? COL.stone : COL.stone2, u, g(u, v) + .68 + (i * 5 % 3) * .06, v, q ? .7 : .98, .95, q ? .98 : .7, { r: .2 }); } for (const [x, z, s, a] of O.hay) M.put(new T.CylinderGeometry(.95, .95, 1.4, low ? 9 : 14).rotateZ(PI / 2), 0xe3c264, x, g(x, z) + .85, z, { yaw: a }); }, 95);
  // ---- the old wood
  // only the foot of it: the crown is a tree of nature.js (tree_elder), many times as large
  O.elders.forEach(([x, z, s, a]) => part('elder', M => { const y = g(x, z), r = 1.35 + .4 * s; M.put(lathe([[r * 1.7, 0], [r * 1.14, 1.3], [r * .92, 3.4], [r * .74, 7.5]], low ? 9 : 13), BARK, x, y - .3, z); for (let k = 0; k < 6; k++) { const b = a + k * 1.047 + (k % 2) * .2, e = r * (2.3 + k % 3 * .4), at = (d, h) => [x + sin(b) * d, y + h, z + cos(b) * d]; M.beam(k % 2 ? BARK : 0x7a5f48, at(r * .7, 2.3), at(e * .7, .55), .4, true); M.beam(k % 2 ? BARK : 0x7a5f48, at(e * .7, .55), at(e * 1.15, -.35), .3, true); M.put(tuft, MOSS[k % 3], ...at(r * 1.02, 1.1 + k * .5), { s: [.5, .3, .5], yaw: b }); } }, low ? 95 : 150));
  part('ferns', M => { const leaf = new T.BufferGeometry(), P = []; for (const [x, y, z, w] of [[0, .42, .4, .1], [0, .52, .75, .08]]) P.push(-w, y - .3, z - .35, w, y - .3, z - .35, 0, y, z, w, y - .3, z - .35, -w, y - .3, z - .35, 0, y, z); leaf.setAttribute('position', new T.Float32BufferAttribute(P, 3)); leaf.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : .2)), 3)); O.ferns.forEach(([x, z, s, a]) => { for (let k = 0; k < 9; k++) M.put(leaf, MOSS[k % 3], x, g(x, z) - .1, z, { yaw: a + k * .698, s: .8 + s * .6 }); }); }, 52);
  part('stalks', M => O.shrooms.forEach(([x, z, s, a]) => { for (let k = 0; k < 3; k++) { const u = x + sin(a + k * 2) * .35 * k, v = z + cos(a + k * 2) * .35 * k, h = .35 + s * .4 - k * .1; M.beam(0xe8dcc4, [u, g(u, v) - .1, v], [u, g(u, v) + h, v], .06); } }), 44); glow('caps', G => O.shrooms.forEach(([x, z, s, a]) => { for (let k = 0; k < 3; k++) { const u = x + sin(a + k * 2) * .35 * k, v = z + cos(a + k * 2) * .35 * k, h = .35 + s * .4 - k * .1; G.put(lathe([[.24, 0], [.2, .1], [0, .2]], 7), 0x8fe0d2, u, g(u, v) + h, v); } }), 60);
  // ---- the moor: standing stones, heather
  part('stones', M => O.stones.forEach(([x, y, z, h, a], i) => { put(M, i % 2 ? 0xa3a59f : 0x8f938f, x, y + h * .42, z, [.82, h * .6, .5], a); put(M, MOSS[1], x, y + h * .93, z, [.42, .16, .3], a); if (!(i % 3)) M.put(new T.TorusGeometry(.26, .05, 4, 9), COL.bronze, x + sin(a + PI) * .5, y + h * .6, z + cos(a + PI) * .5, { yaw: a }); }), 170);
  part('shells', M => O.shells.forEach(([x, z, s, a], i) => { if (i % 3) M.put(lathe([[0, .3], [.3, .24], [.5, 0]], 7), i % 2 ? 0xf6d2c4 : 0xf3e6d2, x, g(x, z) - .02, z, { yaw: a, rz: .2, s: .7 + s * .5 }); else M.slab(0xd9cfbb, x, g(x, z) + .5 + s * .5, z, 1.6, 1, 1.1, { yaw: a, r: .4 }); }), 60);

  // ---- the woolly ones: they walk a little, stop, and graze. Whoever comes close is looked at, and they step aside
  const M = lay.maker(); for (const [x, y, z, s] of [[0, .86, 0, [.5, .42, .7]], [0, 1.02, -.3, [.42, .36, .4]], [0, 1, .34, [.4, .34, .38]]]) put(M, WOOL, x, y, z, s); for (const a of [-.24, .24]) for (const b of [-.36, .36]) M.beam(0x5b4a42, [a, 0, b], [a, .6, b], .07); M.ball(0x5b4a42, 0, 1, .86, [.19, .22, .29]); for (const a of [-1, 1]) M.ball(0x5b4a42, a * .24, 1.1, .76, [.13, .06, .07]); put(M, WOOL, 0, 1.2, .72, [.2, .13, .18]); M.ball(COL.bronze, 0, .72, .8, .09);
  const flock = O.herds.flatMap(([x, z, n]) => Array.from({ length: n }, (_, i) => ({ cx: x, cz: z, x: x + sin(i * 2.1) * (2 + i), z: z + cos(i * 2.1) * (2 + i), a: i * 1.7, t: i * 1.3, go: 0, s: .9 + (i * 3 % 4) * .08, tx: x, tz: z }))), sheep = new T.InstancedMesh(M.done(), look.toon({ kind: 'cloth', vertexColors: true }), flock.length), o = new T.Object3D(); o.rotation.order = 'YXZ'; sheep.name = 'bw-herd'; sheep.castShadow = sheep.receiveShadow = true; sheep.frustumCulled = sheep.visible = false; root.add(sheep); let time = 0;
  return {
    update(dt, me) {
      time += dt; let n = 0; for (const q of flock) { const d = hypot(q.x - me.x, q.z - me.z); if (d > (low ? 70 : 110)) continue; q.t -= dt;
        if (d < 2.4) { q.tx = q.x + (q.x - me.x) / (d || 1) * 3; q.tz = q.z + (q.z - me.z) / (d || 1) * 3; q.go = 1; q.t = 2.6; } else if (q.t < 0) { q.go = q.go ? 0 : 1; q.t = q.go ? 3 : 4 + (q.s * 97 % 1) * 5; if (q.go) { const a = time * 1.7 + q.s * 40, r = 2 + (time * .37 + q.s * 9) % 1 * 6; q.tx = q.cx + sin(a) * r; q.tz = q.cz + cos(a) * r; } }
        if (q.go) { const dx = q.tx - q.x, dz = q.tz - q.z, l = hypot(dx, dz); if (l < .3) q.go = 0; else { const b = atan2(dx, dz) - q.a, e = atan2(sin(b), cos(b)); q.a += max(-2.4 * dt, min(2.4 * dt, e)); const v = (d < 5 ? 2 : .8) * dt * max(0, cos(e)), x = q.x + sin(q.a) * v, z = q.z + cos(q.a) * v; if (abs(g(x, z) - g(q.x, q.z)) < .3 && g(x, z) > -.4) { q.x = x; q.z = z; } else q.go = 0; } }
        o.position.set(q.x, g(q.x, q.z) + (q.go ? abs(sin(time * 9 + q.s * 30)) * .05 : 0), q.z); o.rotation.set(q.go ? 0 : .13 + .04 * sin(time * 3 + q.s * 20), q.a, 0); o.scale.setScalar(q.s); o.updateMatrix(); sheep.setMatrixAt(n++, o.matrix); }
      sheep.count = n; sheep.visible = n > 0; if (n) sheep.instanceMatrix.needsUpdate = true;
    },
    dispose() { blob.dispose(); tuft.dispose(); },
  };
}
