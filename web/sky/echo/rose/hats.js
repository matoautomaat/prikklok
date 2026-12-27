// WOLKENTUIN, The Hundred-Year Night: the party hats of the guests, and a thread from every one of them, up into the dark. Two draw calls for all.
// Nobody in the house says a word about them. The Last Guest (film 3) tells why. The same paper and colours as there (last_cast.js: hatShape).
//   const H = createHats({ w, look, n })   H.wear(i, ghost, { pull 0..1 })   H.lie(i, { x, y, z, yaw })   H.off(i)   H.update(dt, eye)   H.dispose()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { bench } from '../habitat/shapes_a.js';
const { sin, cos, PI, max, hypot } = Math, SEG = 7, HIGH = 2.7;
export const FIT = { lady: [1, -.27], butler: [.92, -.23], lantern: [1.35, -.04], imp: [1.05, -.11] }; // how wide, and how far down on the head
export function hatShape(n = 20, m = 6) { // a cone of paper .26 high, its stripes wind up around it; the tip hangs over a little, after a hundred years
  const P = [], C = [], I = [], red = new THREE.Color('#c22a40'), pale = new THREE.Color('#f0dcae'), gold = new THREE.Color('#d8a63c'); let v = 0;
  const quad = (a, b, c, d, k) => { for (const q of [a, b, c, d]) { P.push(...q); C.push(k.r, k.g, k.b); } I.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); v += 4; }, at = (i, j) => { const y = j / m, a = (i / n - y * .5) * PI * 2, r = .088 * (1 - y) + .003; return [cos(a) * r + .035 * y * y, .26 * y, sin(a) * r - .02 * y * y]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) quad(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), (i / n * 10 | 0) % 2 ? red : pale);
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2, p = (q, r, y) => [cos(q) * r, y, sin(q) * r]; quad(p(a, .098, -.006), p(b, .098, -.006), p(a, .094, .014), p(b, .094, .014), gold); }
  for (const s of [0, 1, 2]) { const a = s * PI / 3, x = cos(a) * .024, z = sin(a) * .024, y = .262; quad([.035 - x, y - .02, -.02 - z], [.035 + x, y - .02, -.02 + z], [.035 - x, y + .028, -.02 - z], [.035 + x, y + .028, -.02 + z], gold); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function createHats({ w, look = w.look, n = 8 }) {
  const K = bench({ row: { id: 'rose hats' }, look, ground: () => 0 }), o = K.many(hatShape(), n, { shadow: false, name: 'party hats' }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Euler(0, 0, 0, 'YXZ'), A = new THREE.Vector3(), S = new THREE.Vector3(); w.scene.add(K.G);
  const V = n * (SEG + 1) * 2, pos = new Float32Array(V * 3), col = new Float32Array(V * 4), ix = [], g = K.keep(new THREE.BufferGeometry()); for (let s = 0; s < n; s++) for (let i = 0; i < SEG; i++) { const a = (s * (SEG + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(ix); const mat = K.keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })), l = new THREE.Mesh(g, mat); l.frustumCulled = false; l.name = 'threads of the hats'; K.G.add(l);
  const L = Array.from({ length: n }, () => ({ a: null, lie: null, pull: 0 })); let T = 0;
  return {
    o, l, list: L, wear(i, a, { pull = 0 } = {}) { const q = L[i]; q.a = a; q.lie = null; q.pull = pull; }, lie(i, at) { const q = L[i]; q.lie = at; q.a = null; }, off(i) { L[i].a = L[i].lie = null; },
    update(dt, eye) {
      T += dt; let c = 0, v = 0, some = false, any = false; for (let i = 0; i < n; i++) {
        const q = L[i], a = q.a, seen = a ? a.on && (a.shown ?? 1) > .3 : !!q.lie; let x = 0, y = 0, z = 0; S.setScalar(0); if (seen) any = true;
        if (q.lie) { x = q.lie.x; y = q.lie.y + .085; z = q.lie.z; R.set(1.42, q.lie.yaw || 0, .2 * sin(i * 3)); S.setScalar(1.05); }
        else if (seen) { const h = a.at('head'), [f, d] = FIT[a.kind] || FIT.lady; x = h.x; y = h.y + d; z = h.z; R.set(-.06 + .05 * sin(i * 2.1), a.yaw + .3 * sin(i * 4), .10 * sin(i * 5 + 1) * (1 - q.pull)); S.setScalar(f); }
        o.setMatrixAt(i, M.compose(A.set(x, y, z), Q.setFromEuler(R), S)); const on = seen && !!a, f = S.x; if (on) { some = true; A.set(.035, .275, -.02).multiplyScalar(f).applyQuaternion(Q); x += A.x; y += A.y; z += A.z; }
        const ex = eye.x - x, ez = eye.z - z, e = (hypot(ex, ez) || 1) / (.0042 + .003 * q.pull), sx = ez / e, sz = -ex / e; // it stands upright: only its width turns to the lens
        for (let k = 0; k <= SEG; k++) { const u = k / SEG, away = (1 - q.pull) * .05 * sin(T * .8 + i * 2 + u * 3) * u, px = x + away, py = y + u * HIGH, pz = z + away * .6, b = on ? (1 - u) ** 1.4 * (.34 + .16 * max(0, sin(T * 1.1 - u * 5 + i)) ** 4 + .5 * q.pull) : 0;
          pos[v] = px - sx; pos[v + 1] = py; pos[v + 2] = pz - sz; pos[v + 3] = px + sx; pos[v + 4] = py; pos[v + 5] = pz + sz; v += 6; for (let j = 0; j < 2; j++) { col[c] = 1; col[c + 1] = .80; col[c + 2] = .46; col[c + 3] = b; c += 4; } }
      } o.visible = any; l.visible = some; o.instanceMatrix.needsUpdate = true; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    },
    dispose() { w.scene.remove(K.G); o.dispose?.(); K.dispose(); },
  };
}
