// The bristles of Maple Plough. Apart from its body, because they rise: flat when it is at ease, and before a run a wave of them goes up from tail to head.
//   const b = createBristles(B, look)    b.rise(0..1) how far the wave is    b.shake()    b.update(dt)    b.reset()    b.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
const HEAD = .5; // how high its head bone is in the units of its model (art/sky/beasts/plough.py)
const BONES = [['hips', .46, -.36], ['spine', .5, -.15], ['chest', .54, .06], ['neck', .57, .25]], TOP = [[-.5, .6], [-.4, .655], [-.28, .69], [-.12, .735], [.02, .805], [.14, .815], [.28, .775], [.4, .695]]; // its back: [z, y]
const N = 15, { min, max, sin, exp, random, PI } = Math;
const high = z => { let i = 0; while (i < TOP.length - 2 && z > TOP[i + 1][0]) i++; const [a, b] = [TOP[i], TOP[i + 1]], u = (z - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; };
let shape = null;
function spike() { // dark at its foot, the red of the leaves half way, a light tip
  if (shape) return shape; const g = new T.ConeGeometry(.5, 1, 5, 3).translate(0, .5, 0), P = g.attributes.position, K = new Float32Array(P.count * 3), a = new T.Color(0x3a2530), b = new T.Color(0xc2502c), d = new T.Color(0xffd27a), c = new T.Color();
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); c.copy(a).lerp(b, min(1, y * 1.7)).lerp(d, max(0, (y - .6) * 2.2)); c.toArray(K, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(K, 3)); return shape = g;
}
export function createBristles(B, look) {
  const list = []; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const u = (i + (s > 0 ? .5 : 0)) / N, z = -.5 + .9 * u; let k = 0; BONES.forEach((b, j) => { if (Math.abs(b[2] - z) < Math.abs(BONES[k][2] - z)) k = j; }); list.push({ u, k, s, x: s * .022, y: high(z) - BONES[k][1] - .012, z: z - BONES[k][2], up: 0, h: (.115 + .08 * sin(PI * min(1, .25 + u * .8))) * (.85 + .3 * random()), w: .042 + .012 * random() }); }
  const o = new T.InstancedMesh(spike(), look.toon({ kind: 'cloth', vertexColors: true, glow: .1 }), list.length), q = new T.Quaternion(), r = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), z3 = new T.Vector3(), m = new T.Matrix4(); o.frustumCulled = false; o.name = 'plough-bristles'; B.root.add(o);
  let want = 0, hop = 0, t = random() * 9;
  return {
    rise(k) { want = k; }, shake() { hop = 1; }, get up() { return list.reduce((a, b) => a + b.up, 0) / list.length; },
    update(dt) {
      t += dt; hop = max(0, hop - dt * 2.5); const b = B.body, M = b?.move, R = b?.form.rig; if (!M) { o.visible = false; return; } o.visible = B.root.visible && B.veil * B.born > .35;
      const unit = R.P[R.by.head * 3 + 1] / HEAD;
      list.forEach((n, i) => {
        const goal = max(0, min(1, (want * 1.25 - n.u) / .22)); n.up += (goal - n.up) * (1 - exp(-16 * dt)); const j = R.by[BONES[n.k][0]]; q.set(M.gq[j * 4], M.gq[j * 4 + 1], M.gq[j * 4 + 2], M.gq[j * 4 + 3]);
        v.set(n.x * unit, n.y * unit, n.z * unit).applyQuaternion(q); v.x += M.gp[j * 3]; v.y += M.gp[j * 3 + 1]; v.z += M.gp[j * 3 + 2];
        q.multiply(r.setFromEuler(e.set(-1.25 + 1.12 * n.up + .05 * sin(t * 2 + n.u * 7) + hop * .3 * sin(t * 40 + i), 0, -n.s * (.1 + .16 * n.up)))); const h = n.h * unit * (.85 + .4 * n.up); o.setMatrixAt(i, m.compose(v, q, z3.set(n.w * unit, h, n.w * unit)));
      });
      o.instanceMatrix.needsUpdate = true;
    },
    reset() { want = hop = 0; }, dispose() { o.removeFromParent(); o.material.dispose?.(); o.dispose(); },
  };
}
