// WOLKENTUIN, The Hundred-Year Night: the golden thread that holds the Uninvited. Strand after strand lets go, curls up and floats away. One draw call.
//   const T = createThread({ w, from: {x,y,z}, n })   T.update(dt, eye)   T.loose(sec) -> all of them within so many seconds   T.left 0..1   T.dispose()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, PI, min, max, hypot } = Math, SEG = 14;
export function createThread({ w, from, n = 16, ground = () => from.y, onSnap = () => {} }) {
  const V = n * (SEG + 1) * 2, pos = new Float32Array(V * 3), col = new Float32Array(V * 4), ix = [], g = new THREE.BufferGeometry(); for (let s = 0; s < n; s++) for (let i = 0; i < SEG; i++) { const a = (s * (SEG + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(ix);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.name = 'golden thread'; w.scene.add(o);
  const L = Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2 + .3 * sin(i * 5), r = 2.6 + 1.6 * sin(i * 2.3) ** 2, x = from.x + sin(a) * r, z = from.z + cos(a) * r; return { a, x, z, y: (ground(x, z) ?? from.y) + (i % 3 ? .05 : 2.4 + sin(i)), h: .5 + (i % 4) * .28, p: i * 1.7, off: Infinity, t: 0, rang: false }; }); let T = 0;
  return {
    o, get left() { return L.filter(q => q.t <= 0).length / n; }, loose(sec = 4) { L.forEach((q, i) => { q.off = T + (i * 7 % n) / n * sec; }); },
    update(dt, eye) {
      T += dt; let v = 0, c = 0, any = false; for (const q of L) {
        if (T > q.off) { q.t += dt; if (!q.rang) { q.rang = true; onSnap(q); } } const u = min(1, q.t / 2.2), a = 1 - u; if (a > 0) any = true; const cu = min(1, q.t / .9), bx = from.x + sin(q.a) * .18, bz = from.z + cos(q.a) * .18, by = from.y + q.h; let px = 0, py = 0, pz = 0;
        for (let i = 0; i <= SEG; i++) {
          const s = i / SEG, free = s * cu, w1 = sin(T * 1.3 + q.p + s * 5) * .05 * s * (1 - s) * 4, curl = free * 5 + q.t * 2; let x = bx + (q.x - bx) * s * (1 - .55 * cu), z = bz + (q.z - bz) * s * (1 - .55 * cu), y = by + (q.y - by) * s - (1 - cu) * .22 * s * (1 - s) * 4 + w1 + u * 1.3 * s; x += sin(curl + q.p) * .3 * free * free; y += cos(curl) * .3 * free * free; z += cos(curl + q.p) * .3 * free * free;
          const dx = i ? x - px : q.x - bx, dy = i ? y - py : 0, dz = i ? z - pz : q.z - bz, ex = eye.x - x, ey = eye.y - y, ez = eye.z - z; let sx = dy * ez - dz * ey, sy = dz * ex - dx * ez, sz = dx * ey - dy * ex; const l = (hypot(sx, sy, sz) || 1) / .011; sx /= l; sy /= l; sz /= l; pos[v] = x - sx; pos[v + 1] = y - sy; pos[v + 2] = z - sz; pos[v + 3] = x + sx; pos[v + 4] = y + sy; pos[v + 5] = z + sz; v += 6; px = x; py = y; pz = z;
          const b = a * (.62 + .38 * max(0, sin(T * 2.4 - s * 7 + q.p)) ** 6 + .5 * (q.t > 0 ? max(0, 1 - q.t * 3) : 0)); for (let j = 0; j < 2; j++) { col[c] = 1; col[c + 1] = .78; col[c + 2] = .36; col[c + 3] = b; c += 4; }
        }
      } o.visible = any; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; return any;
    },
    dispose() { w.scene.remove(o); g.dispose(); mat.dispose(); },
  };
}
