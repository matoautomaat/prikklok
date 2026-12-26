// The loose rings of the centipede empress: arched black plates with a pair of legs, as many as somebody asks for, in one drawing call. Her body is one
// piece of skin and cannot lie round you or run under the floor; these can. Only the picture: what hurts is decided in combat/rt_empress.js.
//   const L = createLinks(B, look, scene)    L.begin(); L.put(x, y, z, yaw, size, step, lean); ... L.end(dt)    put: yaw = which way it runs, step = its legs, 0..1
//   L.end draws what was put since begin; nothing put: nothing drawn.    L.reset()    L.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
export const MOST = 46;
const { sin, cos, PI, min, max } = Math;
const shapes = [null, null];
// pale: 1 = an empty shell, shed long ago (echo/peak_terrace.js)
export function ring(pale = 0) { // length 1 along z, a little over 1 wide, open below
  if (shapes[pale]) return shapes[pale]; const P = [], C = [], I = [], [dark, rim, light, violet] = (pale ? [0x8f8878, 0xb9b09a, 0xd9d2c0, 0x6d6276] : [0x2a2836, 0x3f8f74, 0xcfc6b4, 0x9a4fe0]).map(c => new T.Color(c));
  const add = (x, y, z, c) => { P.push(x, y, z); C.push(c.r, c.g, c.b); return P.length / 3 - 1; }, quad = (a, b, c, d) => I.push(a, b, c, a, c, d);
  const N = 7, rows = [[-.56, .8, dark], [-.3, .96, dark], [.34, 1.04, dark], [.5, 1.1, rim], [.54, .9, violet]], at = [];
  for (const [z, r, c] of rows) { const l = []; for (let i = 0; i <= N; i++) { const a = (i / N - .5) * 3.3, keel = i === 3 || i === 4 ? 1.06 : 1; l.push(add(sin(a) * .56 * r, .06 + (cos(a) * .52 + .02) * r * keel, z, i === 0 || i === N ? rim : c)); } at.push(l); }
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < N; i++) quad(at[k][i], at[k][i + 1], at[k + 1][i + 1], at[k + 1][i]);
  if (!pale) for (const s of [-1, 1]) for (const z of [-.18, .24]) { // two legs on each side: out, up over the knee, a pale point on the floor
    const J = [[.44, .2, 0, .085, dark], [.86, .42, .04, .07, rim], [1.16, .2, .1, .045, dark], [1.3, -.06, .14, .006, light]], l = J.map(([x, y, f, r, c]) => [[-r, 0], [0, r], [r, 0], [0, -r]].map(([u, v]) => add(s * x, y + v, z + f + u, c)));
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) s > 0 ? quad(l[k][i], l[k][(i + 1) % 4], l[k + 1][(i + 1) % 4], l[k + 1][i]) : quad(l[k][i], l[k + 1][i], l[k + 1][(i + 1) % 4], l[k][(i + 1) % 4]);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return shapes[pale] = g;
}
export function createLinks(B, look, scene) {
  const o = new T.InstancedMesh(ring(), look.toon({ kind: 'metal', vertexColors: true, glow: .16, side: T.DoubleSide }), MOST), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), v = new T.Vector3(), z = new T.Vector3(); let n = 0;
  o.frustumCulled = false; o.name = 'empress-rings'; o.count = 1; o.setMatrixAt(0, m.makeScale(1e-4, 1e-4, 1e-4).setPosition(B.root.position)); (scene || B.root).add(o); // one, too small to see: so its program is ready before the first blow
  return {
    get count() { return n; }, mesh: o,
    begin() { n = 0; },
    put(x, y, z_, yaw, size = 1, step = 0, lean = 0) { if (n >= MOST) return; const a = step * PI * 2; o.setMatrixAt(n++, m.compose(v.set(x, y + max(0, sin(a)) * .06 * size, z_), q.setFromEuler(e.set(cos(a) * .05, yaw + sin(a) * .07, sin(a) * .06 + lean)), z.set(size * (1 + .04 * sin(a)), size, size))); },
    end() { o.visible = n > 0; if (n) { o.count = min(MOST, n); o.instanceMatrix.needsUpdate = true; } },
    update() {}, reset() { n = 0; o.visible = false; }, dispose() { o.removeFromParent(); o.dispose(); },
  };
}

// One of her small ones: a chain of these rings that runs after its own head. It answers to what a fight asks of a body (echo/beasts.js), without a model of its own.
const N = 6, GAP = .3;
export function createSmall(look, scene) {
  const root = new T.Object3D(), o = new T.InstancedMesh(ring(), look.toon({ kind: 'metal', vertexColors: true, glow: .3, side: T.DoubleSide }), N), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), v = new T.Vector3(), z = new T.Vector3();
  o.frustumCulled = false; root.name = 'beast-small'; root.add(o); scene.add(root);
  const at = Array.from({ length: N }, () => ({ x: 0, z: 0, yaw: 0 })); let fresh = true, run = 0, hop = 0;
  const B = {
    small: true, root, body: null, id: 'skitter', h: .6, r: .5, tall: 1, size: 1, veil: 1, born: 1, now: null, what: '', time: 0, busy: false,
    place(x, y, z_, yaw = root.rotation.y) {
      const c = cos(yaw), s = sin(yaw); root.position.set(x, y, z_); root.rotation.set(0, yaw, 0);
      const h = at[0]; if (fresh || Math.hypot(x - h.x, z_ - h.z) > 2) { at.forEach((l, i) => { l.x = x - s * GAP * i; l.z = z_ - c * GAP * i; l.yaw = yaw; }); fresh = false; }
      run += Math.hypot(x - h.x, z_ - h.z) * 1.4 + .012; hop = max(0, hop - .05); h.x = x; h.z = z_; h.yaw = yaw;
      for (let i = 1; i < N; i++) { const a = at[i - 1], b = at[i], dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1; b.yaw = Math.atan2(dx, dz); b.x = a.x - dx / l * GAP; b.z = a.z - dz / l * GAP; }
      const k = B.veil; at.forEach((l, i) => { const X = l.x - x, Z = l.z - z_, size = (.46 - .035 * Math.abs(i - 1.5)) * (.25 + .75 * k), w = sin(run * 6 - i * 1.1); o.setMatrixAt(i, m.compose(v.set(X * c - Z * s, -.35 * (1 - k) + .03 * max(0, w) + hop * .3 * sin(i + 1), X * s + Z * c), q.setFromEuler(e.set(i ? 0 : -.25 - hop, l.yaw - yaw + .08 * w, .1 * w)), z.set(size, size, size * 1.1))); });
      o.instanceMatrix.needsUpdate = true; return B;
    },
    fade(k) { B.veil = min(1, max(0, k)); o.visible = B.veil > .02; return B; },
    do(name) { if (name === 'hit') hop = 1; return B; }, scale() { return B; },
    put() { root.removeFromParent(); o.dispose(); },
  };
  for (const k of ['walk', 'lookAt', 'mood', 'glow', 'stop', 'start', 'shade']) B[k] = () => B;
  return B;
}
