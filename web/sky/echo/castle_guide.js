// WOLKENTUIN, the sky castle: how the rope works, shown in the world and not in a film. On the roof arrows run to where you jump off and a ring glows round
// the end of the rope; when the rope is on its way to you the ring is bright. On the rope a bow of dots shows where you go when you let go, and an arrow hangs
// over the stone where you land. They are blue while you wait and turn yellow, and the jump button lights up (main.js, v.good), as long as one press brings you
// there. What to do is one line low on the screen (say(key, sec)): never a balloon, that hangs before the thing it talks about.
//   const R = createRopeGuide(X, { say })     R.update(dt, t)     R.dispose()       X, C.plan.rope: { v, from, to, good: [from, till], sec }
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { P, DT } from '../sim.js';

const { sin, cos, max, min, hypot, atan2, PI } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), calm = (a, b, dt, w) => a + (b - a) * (1 - Math.exp(-w * dt));
export const DOTS = 16, ROWS = 5;
// is this a moment to let go? t = the clock of the world
export const goodAt = (R, t) => { const u = ((t % R.sec) + R.sec) % R.sec; return u >= R.good[0] && u <= R.good[1]; };
// the bow you make when you let go at moment t and push towards the stone: the same steps as sim.js (swing, let go, fall)
export function bowOf(R, t, n = DOTS) {
  const { v, to } = R, L = v.L - 0.4, a = v.ang(t), w = (v.ang(t + 0.02) - v.ang(t - 0.02)) / 0.04, o = { x: v.x, y: v.y - cos(a) * L - 1, z: v.z - sin(a) * L }, l = hypot(to.x - o.x, to.z - o.z) || 1;
  let vy = max(0, sin(a) * L * w) * 0.6 + 7.6, y = o.y, T = 0; const ys = [y]; while ((y > to.y || vy > 0) && T < 3) { vy = max(-P.MAXFALL, vy - P.G * DT); y += vy * DT; T += DT; ys.push(y); }
  return Array.from({ length: n }, (_, i) => { const k = (i + 0.5) / n; return [o.x + (to.x - o.x) * k, ys[Math.round(k * (ys.length - 1))] + 0.8, o.z + (to.z - o.z) * k]; });
}

export function createRopeGuide(X, { say = null } = {}) {
  const { C, w, p, save } = X, R = C.plan.rope, v = R.v, B = R.from, to = R.to, told = k => save.told('cs.' + k), tell = k => save.tell('cs.' + k), group = new THREE.Group(), own = [], M = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3(), col = new THREE.Color(), GOLD = new THREE.Color('#ffc21a'), DEEP = new THREE.Color('#f08a00'), BLUE = new THREE.Color('#2b7fc0');
  const paint = o => { const m = new THREE.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false, side: THREE.DoubleSide, ...o }); own.push(m); return m; }, shape = g => { own.push(g); return g; };
  group.name = 'rope_guide'; let ring = null, spot = null, dots = null, rows = null, mark = null, time = 0, on = 0, said = 0, gold = 0; v.good = false;
  const dx = v.x - B.x, dz = v.z - B.z, dl = hypot(dx, dz), yaw = atan2(dx, dz); // from the middle of the roof to the rope
  try {
    ring = new THREE.Mesh(shape(new THREE.TorusGeometry(0.95, 0.1, 6, 40)), paint({ color: '#ffb800', opacity: 0.9 }));
    spot = new THREE.Mesh(shape(new THREE.RingGeometry(0.8, 1, 40).rotateX(-PI / 2)), paint({ color: '#ffd24d', opacity: 0.85 }));
    dots = new THREE.InstancedMesh(shape(new THREE.OctahedronGeometry(1, 1)), paint({ color: '#ffffff', opacity: 0.95, depthTest: false }), DOTS); // over the rope and over you: from behind they are all in one line
    const a = new THREE.Shape(); a.moveTo(0, 0.62); a.lineTo(0.72, -0.1); a.lineTo(0.72, -0.52); a.lineTo(0, 0.2); a.lineTo(-0.72, -0.52); a.lineTo(-0.72, -0.1); a.closePath(); // an arrow that lies on the roof and points along +z
    rows = new THREE.InstancedMesh(shape(new THREE.ShapeGeometry(a).rotateX(PI / 2)), paint({ color: '#ffffff', opacity: 0.95 }), ROWS);
    const b = new THREE.Shape(); b.moveTo(0, -1); b.lineTo(0.95, 0.05); b.lineTo(0.38, 0.05); b.lineTo(0.38, 1); b.lineTo(-0.38, 1); b.lineTo(-0.38, 0.05); b.lineTo(-0.95, 0.05); b.closePath(); // an arrow that points down, over the stone
    mark = new THREE.Mesh(shape(new THREE.ShapeGeometry(b)), paint({ color: '#ffffff', opacity: 0.95, depthTest: false })); mark.name = 'rope_mark'; mark.renderOrder = 5; group.add(mark);
    for (const o of [dots, rows]) { o.frustumCulled = false; o.renderOrder = 4; } ring.renderOrder = spot.renderOrder = 4; spot.position.set(to.x, to.y + 0.12, to.z); spot.name = 'rope_spot'; ring.name = 'rope_ring'; dots.name = 'rope_bow'; rows.name = 'rope_arrows'; group.add(ring, spot, dots, rows); group.visible = false; w.scene.add(group);
  } catch (e) { console.warn('sky: the rope without its picture', e?.message); }
  return {
    group, get good() { return v.good; }, get gold() { return gold; },
    update(dt, t) {
      time += dt; const hang = p.vine === v, roof = p.ground === B, d = hypot(p.x - v.x, p.z - v.z), near = p.y > 48 && p.y < to.y + 5 && d < 42; v.good = hang && goodAt(R, t); on = calm(on, near ? 1 : 0, dt, 5); group.visible = on > 0.02;
      if (roof && !told('rope') && (said -= dt) < 0) { said = 9; say?.('cs.rope1', 4.5); }
      if (hang && !this.was) { said = 0; if (!told('rope')) say?.('cs.rope2', 6); } if (this.was && !hang) this.off = 3; if ((this.off = (this.off || 0) - dt) > 0 && p.ground === to && !told('rope')) tell('rope'); this.was = hang;
      if (!group.visible || !ring) return; const a = v.ang(t), L = v.L - 0.6, comes = clamp((-sin(a) / sin(0.5) + 0.35) / 0.7), beat = 0.5 + 0.5 * sin(time * 5); gold = calm(gold, v.good ? 1 : 0, dt, 14);
      // the ring round the end of the rope: it looks at you, and grows when the rope comes near
      ring.visible = !hang; ring.position.set(v.x, v.y - cos(a) * L, v.z - sin(a) * L); const c = w.camera?.position; if (c) ring.lookAt(c); const far = c ? V.copy(ring.position).distanceTo(c) : 12, r = (0.95 + 0.14 * beat + 0.2 * comes) * max(1, far / 16); ring.scale.setScalar(r); ring.material.opacity = on * (0.55 + 0.4 * comes);
      // the arrows: a light that runs to the edge
      rows.visible = !hang; for (let i = 0; i < ROWS; i++) { const k = 0.7 + i * (B.r - 1.2) / (ROWS - 1), f = clamp(1 - Math.abs(((time * 1.3) % 1.4) - (i + 0.5) / ROWS) * 3.2), z = 1 + 0.35 * f; M.compose(V.set(B.x + dx / dl * k, B.y + 0.09, B.z + dz / dl * k), Q0.setFromEuler(E.set(0, yaw, 0)), S.set(z, 1, z)); rows.setMatrixAt(i, M); rows.setColorAt(i, col.copy(DEEP).lerp(GOLD, f)); } rows.instanceMatrix.needsUpdate = true; rows.instanceColor.needsUpdate = true; rows.material.opacity = on * 0.95;
      // the bow to the stone on the other side, and the ring on that stone
      const line = bowOf(R, hang && v.good ? t : (R.good[0] + R.good[1]) / 2), k0 = hang ? 1 : 0.7; line.forEach(([x, y, z], i) => { const run = clamp(1 - Math.abs(((time * 1.1) % 1.3) - (i + 0.5) / DOTS) * 6), s = (0.13 + 0.08 * gold + 0.07 * run) * k0 * clamp((c ? V.set(x, y, z).distanceTo(c) : 12) / 14, 0.8, 2.4); dots.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, y, z)); dots.setColorAt(i, col.copy(BLUE).lerp(GOLD, gold)); }); dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true; dots.material.opacity = on * (hang ? 0.8 + 0.2 * gold : 0.6);
      const q = (to.r - 0.5) * (0.86 + 0.08 * beat); spot.scale.set(q, 1, q); spot.material.opacity = on * (hang ? 0.6 + 0.35 * gold : 0.5); spot.material.color.copy(BLUE).lerp(GOLD, gold);
      mark.visible = hang; mark.position.set(to.x, to.y + 2.6 + 0.25 * beat, to.z); if (c) mark.lookAt(c.x, mark.position.y, c.z); mark.scale.setScalar((0.85 + 0.35 * gold) * clamp((c ? V.copy(mark.position).distanceTo(c) : 12) / 14, 0.8, 2)); mark.material.opacity = on * (0.75 + 0.25 * gold); mark.material.color.copy(BLUE).lerp(GOLD, gold);
    },
    dispose() { v.good = undefined; group.removeFromParent(); dots?.dispose?.(); rows?.dispose?.(); for (const o of own) o.dispose?.(); },
  };
}
