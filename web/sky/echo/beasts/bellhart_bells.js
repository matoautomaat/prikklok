// The two bells in the antlers of Bellhart. Apart from its body: they swing by themselves, ring when it shakes its head, and one can fall and grow back.
//   const b = createBells(B, look)    b.update(dt)    b.loose('l') it falls    b.whole('l') it is there again    b.ring('l') it swings hard    b.at(out, 'l')
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
const HEAD = [0, .985, .43], TIP = { l: [.36, 1.33, .47], r: [-.36, 1.33, .47] }, SIZE = .105; // in the units of its model (bellhart.py), under a fork of each antler
const { min, max, sin, cos, exp, random, PI } = Math;
let shape = null;
function bell() { // one shape for both: a crown, a rounded body with a band, and a lip that flares; the clapper hangs a little under it
  if (shape) return shape; const rows = [[0, 0], [.16, -.01], [.2, -.1], [.34, -.17], [.52, -.32], [.6, -.62], [.64, -.7], [.62, -.76], [.68, -1.02], [.86, -1.24], [.9, -1.32], [.8, -1.34], [.6, -1.1], [0, -1.0]], g = new T.LatheGeometry(rows.map(p => new T.Vector2(...p)), 14), c = new T.SphereGeometry(.2, 8, 6).translate(0, -1.38, 0), r = new T.CylinderGeometry(.05, .05, .7, 5).translate(0, .33, 0);
  const all = [[g, 0xd9a13f], [c, 0x6b4426], [r, 0x8d3b2c]], P = [], N = [], K = [], I = []; for (const [q, col] of all) { const o = P.length / 3, k = new T.Color(col), dark = new T.Color(0x9a6424); for (let i = 0; i < q.attributes.position.count; i++) { const y = q.attributes.position.getY(i), d = q === g && (y < -1.2 || y < -.6 && y > -.78) ? dark : k; P.push(...['getX', 'getY', 'getZ'].map(f => q.attributes.position[f](i))); N.push(...['getX', 'getY', 'getZ'].map(f => q.attributes.normal[f](i))); K.push(d.r, d.g, d.b); } for (const i of q.index.array) I.push(i + o); q.dispose(); }
  shape = new T.BufferGeometry(); shape.setIndex(I); for (const [n, a] of [['position', P], ['normal', N], ['color', K]]) shape.setAttribute(n, new T.Float32BufferAttribute(a, 3)); return shape;
}
export function createBells(B, look) {
  const mat = look.toon({ kind: 'metal', vertexColors: true, gloss: 1, glow: .12 }), one = side => { const o = new T.Mesh(bell(), mat); o.castShadow = true; o.name = 'bellhart-bell'; o.rotation.order = 'YXZ'; B.root.add(o); return { side, o, a: 0, b: 0, va: 0, vb: 0, x: null, y: 0, z: 0, k: 1, gone: false, fall: null }; };
  const L = { l: one('l'), r: one('r') }, q = new T.Quaternion(), v = new T.Vector3(), w = new T.Vector3();
  const place = (s, out) => { // under the fork of its antler, wherever the head is
    const b = B.body, M = b?.move, R = b?.form.rig; if (!M) return false; const i = R.by.head, u = R.P[i * 3 + 1] / HEAD[1], t = TIP[s.side]; q.set(M.gq[i * 4], M.gq[i * 4 + 1], M.gq[i * 4 + 2], M.gq[i * 4 + 3]); out.set((t[0] - HEAD[0]) * u, (t[1] - HEAD[1]) * u, (t[2] - HEAD[2]) * u).applyQuaternion(q); out.x += M.gp[i * 3]; out.y += M.gp[i * 3 + 1]; out.z += M.gp[i * 3 + 2]; s.u = u; return true;
  };
  return {
    update(dt) {
      for (const k in L) { const s = L[k], o = s.o; if (!place(s, v)) { o.visible = false; continue; } o.visible = B.veil > .35 && (!s.gone || !!s.fall) && B.root.visible;
        s.k += ((s.gone ? 0 : 1) - s.k) * (1 - exp(-3 * dt)); if (s.gone && !s.fall) { s.x = null; continue; }
        if (s.fall) { const f = s.fall; f.t += dt; f.vy -= 14 * dt; f.y = max(f.y + f.vy * dt, f.g); if (f.y === f.g && f.vy < -1) { f.vy *= -.32; f.hit?.(); } f.r += f.vr * dt; if (f.y === f.g) f.vr *= exp(-5 * dt); w.set(f.x, f.y, f.z); B.root.worldToLocal(w); o.position.copy(w); o.rotation.set(1.35 * min(1, f.t * 2), f.r, 0); o.scale.setScalar(SIZE * s.u * (f.t > 3.2 ? max(.001, 1 - (f.t - 3.2) * 1.6) : 1)); if (f.t > 3.8) s.fall = null; continue; }
        // it hangs from where the antler is now, and stays behind when that goes: two small pendulums
        w.copy(v); B.root.localToWorld(w); if (s.x !== null && dt > 0) { const c = cos(B.root.rotation.y), n = sin(B.root.rotation.y), dx = (w.x - s.x) / dt, dz = (w.z - s.z) / dt, side = dx * c - dz * n, ahead = dx * n + dz * c; s.va += (-26 * s.a - 1.5 * s.va + (ahead - (s.fa || 0)) * 1.1 / max(dt, .008) * .04) * dt; s.vb += (-26 * s.b - 1.5 * s.vb - (side - (s.fb || 0)) * 1.1 / max(dt, .008) * .04) * dt; s.fa = ahead; s.fb = side; s.a = max(-1.1, min(1.1, s.a + s.va * dt)); s.b = max(-1.1, min(1.1, s.b + s.vb * dt)); } s.x = w.x; s.z = w.z;
        o.position.copy(v); o.rotation.set(s.a, 0, s.b); o.scale.setScalar(SIZE * s.u * max(.02, s.k)); }
    },
    loose(side, ground = 0, hit = null) { const s = L[side]; if (s.gone) return; s.gone = true; if (!place(s, v)) return; B.root.localToWorld(v); s.fall = { x: v.x, y: v.y, z: v.z, g: ground + .35, vy: 1, t: 0, r: random() * 6, vr: 5, hit }; },
    whole(side) { const s = L[side]; if (!s.gone) return; s.gone = false; s.fall = null; s.k = 0; }, ring(side, k = 1) { const s = L[side]; s.va += 9 * k; s.vb += 4 * k; },
    has: side => !L[side].gone, at(out, side) { return place(L[side], out) ? (out.y -= SIZE * L[side].u * .8, B.root.localToWorld(out)) : out.copy(B.root.position).setY(B.root.position.y + 6); },
    reset() { for (const k in L) { L[k].gone = false; L[k].fall = null; L[k].k = 1; } }, dispose() { for (const k in L) L[k].o.removeFromParent(); },
  };
}
