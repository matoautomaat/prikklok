// The small shapes the lands are put together from: boxes, poles, balls and columns, all in one drawing. In a file of its own, for the Giants' Mountain uses them too and must not
// bring the whole Ebbstone Coast along (it did: 17 files before you could walk).
//   maker(fine) -> M    M.box(...), M.beam(...), M.column(...), M.sheet(...), M.put(shape, colour, x, y, z, how);  M.done() -> the shape     COL: the colours of the coast
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
const { PI, sin, cos, min, max, hypot, atan2, sqrt } = Math, TAU = PI * 2;
export const COL = { rock: 0x5f6472, rock2: 0x747a87, dark: 0x3f4450, top: 0x8fae66, pool: 0x7fd0cf, sand: 0xdcc793, wet: 0xa9a184, damp: 0xb59c6c, silt: 0x8d8c78, weed: 0x6f8a3c, rust: 0xa8713a, wood: 0x9a6242, plank: 0xc08a5a, net: 0xd8b98a, red: 0xc4513d, cream: 0xf4e2bf, shell: 0xf3e6da, coral: 0xe88a72 };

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
