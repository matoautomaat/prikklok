// WOLKENTUIN: the way to a hidden princess: stones to jump on (route in ../rules/tales.js). One mesh for the stones, one ring that says which is next,
// and water that comes and goes where the tale has a tide. Falling costs nothing but the climb.
//   const P = createPath({ step, look: 'rock' | 'lily' | 'ice' | (m, place, ground, height, i) => draw one yourself, U, ground, solid, B })     P.update(T, dt, { on, i, left, high })
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker, hex, blend } from './shapes.js';
const { sin, cos, PI, max } = Math;
export const TIDE = 6.4, LOW = 3.6, HIGH = 1.02; // s for one breath of the sea, s of it that the low stones are dry, how high the water comes, metres
export const tideAt = T => { const u = T % TIDE; return u < LOW ? max(0, 1 - u / .6) : Math.min(1, (u - LOW) / .7); }; // 0: out, 1: in
export const PATHS = {
  rock(m, q, g, h, i) { // basalt, as the coast has it: a flat top to stand on, two short ones and a wet foot
    const col = (x, z, r, t, n) => { const c = new THREE.CylinderGeometry(r, r * 1.07, t + .3, n).toNonIndexed(); c.computeVertexNormals(); m.add(c, (X, Y, Z, k) => (Y > t / 2 + .13 ? blend(hex('#77748a'), hex('#7f9c62'), .5 + .5 * sin(X * 6 + i) * cos(Z * 5)) : blend(blend(hex('#35323f'), hex('#5a566a'), .5 + .5 * k.x), hex('#24504f'), Math.max(0, .55 - (Y + t / 2) * .9))), { at: [q[0] + x, g + t / 2 - .15, q[1] + z], turn: [0, i * 1.7 + r, 0] }); };
    col(0, 0, .68, h, 6); const a = i * 2.3; col(sin(a) * .95, cos(a) * .95, .36, h * .42, 5); col(sin(a + 1.1) * 1.02, cos(a + 1.1) * 1.02, .27, h * .24, 6);
  },
  lily(m, q, g, h, i) { const leaf = (x, y, z, r) => blend(hex('#3f8a54'), hex('#9fce6a'), .35 + .4 * Math.hypot(r.x, r.z) + .25 * Math.abs(sin(Math.atan2(r.x, r.z) * 6))); m.add(new THREE.CylinderGeometry(.07, .1, h, 7), hex('#4f7f4a'), { at: [q[0], g + h / 2 - .06, q[1]] }); m.add(new THREE.CylinderGeometry(.74, .6, .12, 18, 1, false, .2, PI * 2 - .4), leaf, { at: [q[0], g + h - .06, q[1]], turn: [0, i * 1.9, 0] }); if (i % 2) for (let k = 0; k < 6; k++) m.add(new THREE.SphereGeometry(1, 7, 5), (x, y, z, r) => blend(hex('#e87a9c'), hex('#fff0f4'), r.y * .5 + .5), { at: [q[0] + .62 + .1 * sin(k * 1.05), g + h + .06, q[1] + .1 * cos(k * 1.05)], size: [.06, .12, .06], turn: [.5 * cos(k * 1.05), 0, -.5 * sin(k * 1.05)] }); },
  ice(m, q, g, h, i) { m.add(new THREE.CylinderGeometry(.92, .62, h + .1, 6), (x, y, z, r) => blend(blend(hex('#4f93cc'), hex('#b9a8e0'), .3 + .3 * sin(i * 2)), hex('#dff2fb'), .5 + r.y / (h + .1) + .12 * sin(r.x * 9 + i)), { at: [q[0], g + h / 2 - .05, q[1]], turn: [0, i * .8, 0] }); },
};
export function createPath({ step, look, U, ground, solid, B, thick }) { // thick: a step that is only a plate, with nothing under it
  const m = maker(), R = { rock: .62, lily: .76, ice: .86 }[look] ?? .72, draw = typeof look === 'function' ? look : PATHS[look], pts = step.points, y = pts.map((q, i) => ground(...q) + step.tops[i]);
  pts.forEach((q, i) => { draw(m, q, ground(...q), step.tops[i], i); solid({ x: q[0], z: q[1], r: R, y: y[i], h: thick ?? (look === 'lily' ? .3 : step.tops[i] + .3), look: look === 'lily' ? 'grass' : 'stone' }); }); B.still(B.mesh(m, { name: 'the way' }));
  const ring = B.mesh(maker().add(new THREE.TorusGeometry(.52, .05, 6, 22), '#ffe08a', { turn: [PI / 2, 0, 0] }), { shadow: false, name: 'next' }); ring.visible = false;
  let sea = null, up = 0; if (step.tide) { const n = pts.length, c = [pts.reduce((a, q) => a + q[0], 0) / n, pts.reduce((a, q) => a + q[1], 0) / n]; sea = B.mesh(maker().add(new THREE.LatheGeometry([[6.7, 0], [6.62, .16], [6.35, .5], [5.8, .8], [4.9, .95], [3.4, 1], [1.7, 1], [0, 1]].map(q => new THREE.Vector2(...q)), 40), (x, k, z) => { const e = Math.hypot(x, z) / 6.7, w = sin(x * 2.1 + sin(z * 1.3)) * cos(z * 1.9 + x * .4); return blend(blend(hex('#1f7f96'), hex('#4fb3b8'), .5 + .5 * w), hex('#eef8f2'), Math.max((e - .84) * 7, w > .82 ? .5 : 0)); }), { shadow: false, name: 'tide' }); sea.position.set(c[0], ground(...c) - .12, c[1]); sea.userData.c = c; }
  return {
    y, ring, sea, inSea: (x, z) => !!sea && Math.hypot(x - sea.userData.c[0], z - sea.userData.c[1]) < 6.6,
    update(T, dt, { on, i, left = 1 }) {
      const q = on && pts[i]; ring.visible = !!q; if (q) { const k = .55 + .45 * left; ring.scale.set(k, 1, k); ring.position.set(q[0], y[i] + .07 + .04 * sin(T * 3), q[1]); }
      if (sea) { const to = on ? tideAt(T) : 0; up += (to - up) * Math.min(1, dt * 6); const k = .82 + .18 * up; sea.scale.set(k, .02 + up * (HIGH + .1), k); sea.rotation.y = .06 * sin(T * .5); sea.visible = up > .03; }
    },
  };
}
