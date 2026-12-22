// WOK WARS: everything that wants to knock you off, as you see it. What it
// does is decided in sim.js; here it only gets a shape in the right place.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { dressGeo } from './route.js';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0), ZA = new THREE.Vector3(0, 0, 1);

// D: the flat pictures on the floor (world.js). fx: smoke, sparks and snow.
export function buildDangers({ C, Q, A, G, D, fx, disc, many, manyGeo, matrix, kit }) {
  const { put, pole, below } = kit, steel = A.mat('steel', { vertexColors: true });
  const bars = [], swings = [], balls = [], ball = {}, V = new THREE.Vector3(), SC = new THREE.Vector3(), QT = new THREE.Quaternion(), QX = new THREE.Quaternion(), M4 = new THREE.Matrix4();
  let ropes = null;
  const crush = C.solids.filter(s => s.crush); // the steamers hang from a beam across the route
  if (crush.length) {
    const up = 10.5, m = manyGeo(new THREE.CylinderGeometry(0.07, 0.07, 1, 5).translate(0, 0.5, 0), A.plain('#C9A45C'), crush.length, {}), w = manyGeo(disc, D.warn, crush.length, { order: 1 });
    crush.forEach((s, i) => w.setMatrixAt(i, matrix(s.x, s.floor + 0.03, s.z, 0, s.r * 2.3)));
    ropes = { m, l: crush, up };
    for (const z of new Set(crush.map(s => s.z))) { const s = crush.find(q => q.z === z), y = s.floor + up; put('rail', A.mat('lacquer', { vertexColors: true }), dressGeo(new THREE.CylinderGeometry(0.24, 0.24, 20, 8).rotateZ(Math.PI / 2), 4, { shade: 0 }).translate(crush[1].x, y, z)); for (const k of [-1, 1]) pole('railpost', A.mat('lacquer', { vertexColors: true }), 4, crush[1].x + k * 9.6, below(0, z), y + 0.3, z, 0.26); }
  }

  // --- dangers
  for (const h of C.hazards) {
    if (h.kind === 'bar') { const o = A.make(h.look); o.scale.set(h.len / 9.1, 1, 1); const arms = [o]; for (let k = 1; k < h.arms; k++) { const q = o.clone(); arms.push(q); } arms.forEach(q => { q.position.set(h.x, h.y, h.z); G.add(q); }); bars.push({ h, arms }); }
    else if (h.kind === 'swing') { const o = A.make(h.look); o.position.set(h.x, h.y, h.z); G.add(o); swings.push({ h, o, yaw: Math.atan2(-h.sa, h.ca) }); }
  }
  for (const look of new Set(C.hazards.filter(h => h.kind === 'ball').map(h => h.look))) { const l = C.hazards.filter(h => h.kind === 'ball' && h.look === look); if (l.length) balls.push({ m: many(look, l.length, {}), l }); }
  for (const { h } of swings) { // each ladle hangs from its own gate
    const w = 10.5; put('rail', steel, dressGeo(new THREE.CylinderGeometry(0.22, 0.22, w * 2 + 0.8, 8).rotateZ(Math.PI / 2), 4, { shade: 0 }).translate(h.x, h.y, h.z));
    for (const k of [-1, 1]) pole('railpost', A.mat('lacquer', { vertexColors: true }), 4, h.x + k * w, below(0, h.z), h.y + 0.3, h.z, 0.26);
  }

  // t: the time of the race; lerp: between the last two steps; realT: never stops
  function update({ t, lerp, realT, dt, focus }) {
    if (ropes) { ropes.l.forEach((s, i) => ropes.m.setMatrixAt(i, matrix(s.cx, lerp(s.py, s.cy), s.cz, 0, 1, Math.max(0.1, s.floor + ropes.up - lerp(s.py, s.cy)), 1))); ropes.m.instanceMatrix.needsUpdate = true; }
    for (const b of bars) { const w = b.h.ang(t); b.arms.forEach((o, k) => { o.rotation.y = -(w + k * TAU / b.h.arms); }); }
    for (const s of swings) s.o.quaternion.setFromAxisAngle(UP, s.yaw).multiply(QX.setFromAxisAngle(ZA, s.h.ang(t)));
    for (const b of balls) { b.l.forEach((h, i) => { h.pos(t, ball); if (!ball.on) { b.m.set(i, matrix(0, -60, 0, 0, 0.001)); return; } QT.setFromAxisAngle(UP, Math.atan2(-h.sa, h.ca)).multiply(QX.setFromAxisAngle(XA, ball.roll)); M4.compose(V.set(ball.x, ball.y, ball.z), QT, SC.setScalar(h.r)); b.m.set(i, M4); }); b.m.done(); }
  }
  return { update };
}
