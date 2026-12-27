// WOLKENTUIN, the Hundred-Year Night: the empty chair on the floor of the Uninvited, as large as she is. Plain wood, until the model session brings its own.
//   createChair(K) -> { at: { x, z, yaw }, show(0..1: how far it has come up out of the floor), place(x, z, yaw, lift), update(dt), dispose() }
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const H = 2.9, W = 1.25, WOOD = [.36, .25, .24], WORN = [.52, .38, .32], CLOTH = [.62, .56, .72]; // the seat is .345 of her height above the floor
function shape() {
  const P = [], N = [], C = [], I = [], box = (x, y, z, a, b, c, col, lean = 0) => { const g = new THREE.BoxGeometry(a * 2, b * 2, c * 2), p = g.attributes.position, n = g.attributes.normal, at = P.length / 3; for (let i = 0; i < p.count; i++) { const h = p.getY(i) + y; P.push(p.getX(i) + x, h, p.getZ(i) + z - lean * max0(h - H)); N.push(n.getX(i), n.getY(i), n.getZ(i)); const k = .82 + .18 * min1(h / 5); C.push(col[0] * k, col[1] * k, col[2] * k); } for (const i of g.index.array) I.push(at + i); g.dispose(); };
  for (const s of [-1, 1]) { box(s * W, H / 2, W, .15, H / 2, .15, WOOD); box(s * W, H * 1.02, -W, .15, H * 1.02, .15, WOOD, .12); box(s * W, 1, 0, .09, .09, W, WORN); }
  box(0, H, 0, W + .22, .13, W + .2, WORN); box(0, H + .2, .05, W, .1, W - .05, CLOTH); box(0, 1.3, W, W, .09, .09, WORN);
  for (const x of [-.7, 0, .7]) box(x, H + 1.35, -W, .12, 1.25, .06, WORN, .12); box(0, H + 2.75, -W, W + .1, .26, .13, WOOD, .12); box(0, H + 1.1, -W, W, .1, .09, WOOD, .12);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
const max0 = v => Math.max(0, v), min1 = v => Math.min(1, v);
export function createChair(K) {
  const q = K.places.arena, g = shape(), m = K.look.toon({ kind: 'wood', vertexColors: true }), o = new THREE.Mesh(g, m), at = { x: q.x, z: q.z, yaw: 0 }; let k = 0, lift = 0; o.name = 'rose-chair'; o.castShadow = o.receiveShadow = true; o.visible = false; K.w.scene.add(o);
  return {
    at, mesh: o, show(v) { k = v; }, place(x, z, yaw = at.yaw, up = 0) { at.x = x; at.z = z; at.yaw = yaw; lift = up; },
    update() { o.visible = k > .01; if (!o.visible) return; o.position.set(at.x, q.y - 6.2 * (1 - k) + lift, at.z); o.rotation.y = at.yaw; },
    dispose() { o.removeFromParent(); g.dispose(); m.dispose?.(); },
  };
}
