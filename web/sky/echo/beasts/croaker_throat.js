// The throat of Pearl Croaker. Apart from its body, because it swells: small when it is at ease, a pale ball before it spits, and slack afterwards.
//   const b = createThroat(B, look)    b.set(0..1) how full    b.slack(0..1)    b.kick() one bead leaves    b.update(dt)    b.at(out)
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
const HEAD = [0, .55, .22], AT = [0, .425, .37]; // in the units of its model (croaker.py): the head, and where the throat hangs on
const { min, max, sin, exp, random } = Math;
let shape = null;
function ball() { // paler in front, a rose shine where the skin is thin, dark folds at the jaw
  if (shape) return shape; const g = new T.SphereGeometry(1, 18, 12), n = g.attributes.position.count, K = new Float32Array(n * 3), a = new T.Color(0xf6ecd4), b = new T.Color(0xe7b9ae), d = new T.Color(0x5f8f82), c = new T.Color();
  for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i), z = g.attributes.position.getZ(i), f = sin(g.attributes.position.getX(i) * 9) * .06; c.copy(a).lerp(b, max(0, min(1, z * .5 - y * .35 + f))).lerp(d, max(0, min(1, (y + f - .35) * 1.7))); c.toArray(K, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(K, 3)); return shape = g;
}
export function createThroat(B, look) {
  const o = new T.Mesh(ball(), look.toon({ kind: 'cloth', vertexColors: true, glow: .08 })), q = new T.Quaternion(), v = new T.Vector3(); o.castShadow = true; o.name = 'croaker-throat'; B.root.add(o);
  let full = 0, want = 0, soft = 0, loose = 0, hop = 0, t = random() * 9, unit = 1;
  const place = out => { const b = B.body, M = b?.move, R = b?.form.rig; if (!M) return false; const i = R.by.head, u = unit = R.P[i * 3 + 1] / HEAD[1]; q.set(M.gq[i * 4], M.gq[i * 4 + 1], M.gq[i * 4 + 2], M.gq[i * 4 + 3]); out.set(0, (AT[1] - HEAD[1]) * u, (AT[2] - HEAD[2]) * u).applyQuaternion(q); out.x += M.gp[i * 3]; out.y += M.gp[i * 3 + 1]; out.z += M.gp[i * 3 + 2]; return true; };
  return {
    set(k) { want = k; }, slack(k) { loose = k; }, kick() { hop = 1; }, get full() { return full; },
    update(dt) {
      t += dt; full += (want - full) * (1 - exp(-13 * dt)); soft += (loose - soft) * (1 - exp(-8 * dt)); hop = max(0, hop - dt * 4); if (!place(v)) { o.visible = false; return; } o.visible = B.root.visible && B.veil * B.born > .35;
      const ease = .015 * sin(t * 2.1) * (1 - full), r = .15 + .165 * full + ease - .05 * hop * sin(hop * 9), hang = soft * (.09 + .012 * sin(t * 11)), w = r * (1.22 + .1 * full);
      o.position.set(v.x, v.y - (r * .42 + hang) * unit, v.z + r * .08 * unit); o.quaternion.copy(q); o.scale.set(w * unit * (1 + .12 * soft), (r * (.8 + .16 * full) + hang) * unit, r * (1 + .1 * full) * unit * (1 - .16 * soft)); o.rotation.z += soft * .1 * sin(t * 7);
    },
    at(out) { return place(out) ? (out.y -= .18 * unit, out.z += .2 * unit, B.root.localToWorld(out)) : out.copy(B.root.position).setY(B.root.position.y + 1.6); },
    reset() { want = loose = hop = 0; }, dispose() { o.removeFromParent(); o.material.dispose?.(); },
  };
}
