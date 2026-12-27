// WOLKENTUIN: a long skirt when somebody sits (../people.js). Standing, its six upper bones hinge at the waist and the six lower ones hang; sitting that made a hard
// box before the legs. Here the upper half lies on the thighs and the lower half falls at the knees along the shins. Only bones that are there already move.
//   const L = createLap(by, { r })      L.set(k)   after the cloth of this picture is done; k: 0 standing .. 1 sitting
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
const { Vector3, Quaternion, Matrix4 } = THREE;

export function createLap(by, { r = 0.085, under = 0.05, tight = 0.35 } = {}) { // r: cloth above the bone of the leg, under: below it (you sit on it), tight: how far each panel draws together
  const at = k => by[k].position, legs = ['r', 'l'].map(s => ({ thigh: by['thigh_' + s], shin: by['shin_' + s], hip: at('thigh_' + s), knee: at('shin_' + s), q: new Quaternion() })), list = [];
  for (let i = 0; i < 6; i++) { const k = by['x_k' + i], m = by['x_m' + i]; if (!k || !m) return null; const t = i * Math.PI / 3; list.push({ k, m, out: new Vector3(Math.sin(t), 0, Math.cos(t)), l: Math.min(1, Math.max(0, 0.5 + Math.sin(t) * 1.2)), rest: m.position.clone(), len: m.position.length() }); }
  const a = new Vector3(), b = new Vector3(), d = new Vector3(), s = new Vector3(), q = new Quaternion(), q2 = new Quaternion(), K = new Matrix4(), K0 = new Matrix4(), M = new Matrix4(), M0 = new Matrix4(); let on = false;
  const mix = (A, B, k) => { const x = A.elements, y = B.elements; for (let i = 0; i < 16; i++) x[i] += (y[i] - x[i]) * k; return A; };
  return {
    set(k) {
      if (k <= 0.001) { if (on) for (const o of list) o.k.matrixAutoUpdate = o.m.matrixAutoUpdate = true; on = false; return; } on = true;
      for (const g of legs) g.q.copy(g.thigh.quaternion).multiply(g.shin.quaternion);
      for (const o of list) {
        const deep = o.out.z < 0 ? r + (under - r) * -o.out.z : r; b.set(0, 0, 0);
        for (let i = 0; i < 2; i++) { const g = legs[i], w = i ? o.l : 1 - o.l; if (!w) continue; a.copy(o.out).multiplyScalar(deep).add(g.knee).applyQuaternion(g.thigh.quaternion).add(g.hip); b.addScaledVector(a, w); } // over the knee, in the hips
        d.copy(b).sub(o.k.position); const far = d.length() || 1; q.setFromUnitVectors(s.copy(o.rest).divideScalar(o.len), d.divideScalar(far)); K.compose(o.k.position, q, s.set(tight, far / o.len, tight));
        q2.copy(legs[0].q).slerp(legs[1].q, o.l); M.compose(b, q2, s.set(tight, 1, tight));
        K0.compose(o.k.position, o.k.quaternion, o.k.scale); M0.compose(o.m.position, o.m.quaternion, o.m.scale).premultiply(K0); mix(K0, K, k); mix(M0, M, k);
        o.k.matrixAutoUpdate = o.m.matrixAutoUpdate = false; o.k.matrix.copy(K0); o.m.matrix.copy(K0.invert()).multiply(M0); o.k.matrixWorldNeedsUpdate = o.m.matrixWorldNeedsUpdate = true;
      }
    },
  };
}
