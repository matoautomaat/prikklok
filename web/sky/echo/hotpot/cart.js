// The little cart of The Dancing Ladle: a round pot on wheels with a friendly face. It rolls after who serves you and carries the plates she cannot hold. One thing to draw.
//   const C = createCart({ w })     C.update(dt, P, plates)  P: the body it follows, plates: how many are on it     C.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { FLOOR } from '../../places/hotpot_plan.js';
const { sin, cos, PI, hypot, atan2, max, min } = Math, TAU = PI * 2, BEHIND = .98, wrap = a => a - TAU * Math.round(a / TAU);
const paint = (g, c) => { const q = new T.Color(c), n = g.attributes.position.count, nr = g.attributes.normal, l = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = .86 + .14 * nr.getY(i); l[i * 3] = q.r * k; l[i * 3 + 1] = q.g * k; l[i * 3 + 2] = q.b * k; } g.setAttribute('color', new T.BufferAttribute(l, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
function shape(plates) { // it looks along +z
  const l = [], add = (g, c) => l.push(paint(g, c)), pole = (x, z) => add(new T.CylinderGeometry(.014, .014, .42, 6).translate(x, .62, z), 0xe6b04a);
  for (const [x, z] of [[-.17, -.15], [.17, -.15], [-.17, .15], [.17, .15]]) add(new T.CylinderGeometry(.06, .06, .05, 12).rotateZ(PI / 2).translate(x, .06, z), 0x4d2f2a);
  add(new T.CylinderGeometry(.25, .2, .3, 20).translate(0, .25, 0), 0xb23a30); add(new T.TorusGeometry(.25, .018, 6, 22).rotateX(PI / 2).translate(0, .4, 0), 0xe6b04a); add(new T.CylinderGeometry(.25, .25, .02, 20).translate(0, .4, 0), 0xf7e7c6);
  for (const s of [-1, 1]) { add(new T.TorusGeometry(.05, .014, 5, 10).rotateY(PI / 2).translate(s * .27, .32, 0), 0xe6b04a); add(new T.SphereGeometry(.03, 9, 7).scale(1, 1.25, .5).translate(s * .08, .29, .222), 0x33231c); add(new T.SphereGeometry(.009, 5, 4).translate(s * .08 + .008, .305, .238), 0xffffff); add(new T.SphereGeometry(.026, 7, 5).scale(1, .6, .3).translate(s * .135, .235, .2), 0xf08a78); pole(s * .19, -.1); }
  add(new T.TorusGeometry(.03, .008, 5, 10, PI).rotateZ(PI).translate(0, .255, .226), 0x33231c); add(new T.CylinderGeometry(.24, .24, .022, 20).translate(0, .83, 0), 0x8a5a3c); add(new T.TorusGeometry(.24, .013, 5, 22).rotateX(PI / 2).translate(0, .845, 0), 0xe6b04a); // a shelf on two poles
  for (let i = 0; i < plates; i++) { const a = i * TAU / max(3, plates), x = cos(a) * .125, z = sin(a) * .125, y = i % 2 ? .845 : .415, c = [0xd8545a, 0xa9c878, 0xf7d257, 0xf0ebe0, 0xf0825a, 0xa86a58][i % 6]; add(new T.CylinderGeometry(.09, .065, .016, 14).translate(x, y + .01, z), 0xfaf1de); for (let j = 0; j < 3; j++) add(new T.SphereGeometry(.026, 6, 4).translate(x + cos(j * 2.1) * .032, y + .034, z + sin(j * 2.1) * .032), c); }
  const g = T.mergeGeometries(l); for (const q of l) q.dispose(); return g;
}
export function createCart({ w }) {
  const o = new T.Mesh(shape(0), w.look.toon({ kind: 'plain', vertexColors: true, glow: .18, gloss: .4 })); o.name = 'hotpot cart'; o.castShadow = false; let n = 0, yaw = 0, t = 0, set = false; w.scene.add(o);
  return { o, update(dt, P, plates = 0, on = true) {
    o.visible = on && !!P; if (!o.visible) { set = false; return; } plates = max(0, min(6, plates)); if (plates !== n) { n = plates; o.geometry.dispose(); o.geometry = shape(n); }
    if (!set) { set = true; yaw = P.yaw; o.position.set(P.x - sin(yaw) * BEHIND, FLOOR, P.z - cos(yaw) * BEHIND); }
    const dx = P.x - o.position.x, dz = P.z - o.position.z, d = hypot(dx, dz), go = max(0, min(d - BEHIND, dt * 3.2)); if (go > 1e-4) { o.position.x += dx / d * go; o.position.z += dz / d * go; t += go; } yaw = wrap(yaw + wrap(atan2(dx, dz) - yaw) * (1 - Math.exp(-dt * 5))); o.rotation.set(0, yaw, .025 * sin(t * 14)); o.position.y = FLOOR + .006 * Math.abs(sin(t * 20));
  }, dispose() { o.removeFromParent(); o.geometry.dispose(); } };
}
