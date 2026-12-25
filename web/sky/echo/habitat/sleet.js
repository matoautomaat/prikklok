// WOLKENTUIN: the ring of reeds of the Sleet Crane's chicks, in the grass east of the tide pools on Ebbstone Coast. Two bundles blew away; with those back
// the ring is closed, and frost grows on every stalk. Then you stand still together. What does what: ../habitat.js; where: ../rules/homes_b.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker, bench, hex, blend, lights, ease } from './shapes_b.js';
const { sin, cos, PI, atan2, hypot } = Math, TAU = PI * 2;

export function build(X) {
  const { row, U, ground } = X, B = bench(X), S = row.steps.find(s => s.kind === 'place'), C = row.wait, R = 3.1;
  const reed = hex('#8a9a5b'), dry = hex('#d9c88c'), tip = hex('#8b5a3c'), ice = hex('#e6f8ff'), blue = hex('#8fc6e4'), band = hex('#e8703a');
  const stalk = (m, x, y, z, i, h) => { const a = i * 2.4, l = 0.1 + 0.05 * sin(i * 3.1); m.add(new THREE.CylinderGeometry(0.014, 0.03, h, 5), (a, b, c, r) => blend(reed, dry, 0.45 + r.y / h), { at: [x, y + h / 2, z], turn: [l * cos(a), 0, l * sin(a)] }); if (i % 3 === 0) m.add(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 6), tip.getStyle(), { at: [x - sin(l * sin(a)) * h * 0.5, y + h, z + sin(l * cos(a)) * h * 0.5] }); };
  // the ring: open where you come from (west) and, until you help, at the two holes
  const hole = (x, z) => S.holes.some(h => hypot(h.at[0] - x, h.at[1] - z) < 0.75), m = maker(); let n = 0;
  for (let i = 0; i < 54; i++) { const a = i / 54 * TAU, r = R + 0.2 * sin(i * 2.7), x = C[0] + sin(a) * r, z = C[1] + cos(a) * r; if (a > PI * 1.24 && a < PI * 1.86 || hole(x, z)) continue; stalk(m, x, ground(x, z) - 0.05, z, i, 0.95 + 0.35 * sin(i * 1.9) ** 2); n++; }
  for (let i = 0; i < 30; i++) { const a = i * 2.399, r = 0.25 + 0.75 * ((i * 0.37) % 1), x = C[0] + sin(a) * r, z = C[1] + cos(a) * r; m.add(new THREE.CylinderGeometry(0.014, 0.02, 0.7, 4), blend(dry, reed, (i % 5) / 6).getStyle(), { at: [x, ground(x, z) + 0.04, z], turn: [0, a + 0.8, PI / 2] }); } // straw to stand on
  B.still(B.mesh(m, { name: 'reeds' }));
  const bundle = () => { const q = maker(); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.05 + 0.035 * (i % 3); stalk(q, sin(a) * r * 1.5, 0, cos(a) * r, i, 1.0 + 0.12 * (i % 4)); } q.add(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 10), band.getStyle(), { at: [0, 0.42, 0] }); return q; };
  const things = S.things.map((t, i) => B.mesh(bundle(), { at: t.at, yaw: i * 2, name: 'bundle ' + i }));
  // frost: small blades of ice round the ring, that come up when it is closed
  const f = maker(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.1, r = R - 0.5 + 0.25 * sin(i * 5), h = 0.2 + 0.16 * ((i * 0.37) % 1), x = sin(a) * r, z = cos(a) * r; if (a > PI * 1.24 && a < PI * 1.86) continue; f.add(new THREE.ConeGeometry(0.06, h, 4), (p, q, c, r) => blend(blue, ice, 0.4 + r.y * 3), { at: [x, ground(C[0] + x, C[1] + z) - ground(...C) + h / 2 - 0.02, z], turn: [0.25 * cos(a), a, -0.25 * sin(a)] }); }
  const frost = B.mesh(f, { at: C, name: 'frost', later: true }), L = lights(B, U, 9); let done = 0;
  const feather = () => maker().add(new THREE.ConeGeometry(0.035, 0.26, 4), (a, b, c, r) => blend(blue, ice, 0.5 + r.y * 3)), pin = new THREE.Group(); pin.add(B.mesh(feather(), { shadow: false, name: 'ice pin' })); pin.visible = false; B.G.add(pin);
  return {
    group: B.G, pin, things: { place: things }, time: { ring: 2.5 }, bodies: [],
    keep: { ring(k) { done = k; } },
    update(T, dt, { d }) { if (d > 50) return; const k = ease(done); B.wake(frost, k > 0.01); frost.scale.set(1, Math.max(0.01, k), 1); for (let i = 0; i < 9; i++) { const u = (T * 0.07 + i / 9) % 1, a = i * 2.4 + T * 0.08, r = 1 + 1.7 * u; L.set(i, { x: C[0] + sin(a) * r, y: ground(...C) + 0.4 + 1.3 * u, z: C[1] + cos(a) * r, s: 0.12, c: '#dff6ff', kind: 0, a: k * sin(u * PI) * 0.8 }); } },
    dispose: B.dispose,
  };
}
