// Where the two turtles have grown together their rims would stand as two walls across the road. Here each rim goes down under the ground that lies over it.
//   const undo = tuck(scene, lands, necks)     null as long as a turtle is not there yet; lands: [{ sd(x, z), top(x, z) }], necks: [[x, z, r]]
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
export function tuck(scene, lands, necks) {
  const both = ['turtle', 'turtle_young'].map(n => scene.getObjectByName(n)); if (both.some(q => !q)) return null; const own = [], v = new THREE.Vector3(), back = new THREE.Matrix4();
  for (const [k, turtle] of both.entries()) { turtle.updateMatrixWorld(true); const over = lands[1 - k]; for (const name of ['lt_shell', 'lt_growth']) for (const m of turtle.getObjectByName(name)?.children || []) {
    const P = m.geometry?.attributes.position; if (!P || m.isInstancedMesh) continue; const was = P.array.slice(); back.copy(m.matrixWorld).invert(); let any = false;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); if (v.y < -4) continue; let d = over.sd(v.x, v.z), top = d < 0 ? over.top(v.x, v.z) : 1e9; for (const [x, z, r] of necks) d = Math.min(d, Math.hypot(v.x - x, v.z - z) - r); for (const l of lands) if (l.sd(v.x, v.z) < 1) top = Math.min(top, l.top(v.x, v.z)); if (top > 1e8) top = 0; if (d > 3) continue; const k = Math.min(1, (3 - d) / 3), y = v.y + (Math.min(v.y, top - 2.6) - v.y) * k; if (y > v.y - .05) continue; v.y = y; v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); any = true; }
    if (any) { P.needsUpdate = true; own.push(() => { P.array.set(was); P.needsUpdate = true; }); } } }
  return () => own.forEach(f => f());
}
