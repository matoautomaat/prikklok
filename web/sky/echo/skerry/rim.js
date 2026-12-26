// The rim of a turtle three times as big would stand three times as high round the land, as a wall before the sea and the sky. This presses it back to the
// height it has on every other turtle. const undo = press(scene, C.turtle)   -> null as long as the turtle is not there yet; undo(): all points as they were
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const OPEN = [{ x0: 268, x1: 330, z0: -148, z1: -46 }]; // the shore below the Gull Cliffs
export function press(scene, { y = 0, size = 1, rim = 1 }, land = null) { if (rim < 1) size = 1; /* turtles.js has pressed it already: here only what lies under the ground of the land goes down */ // land: where ground lies over the rim (Coral Beach grows out over it), the rim goes under it
  const turtle = scene.getObjectByName('turtle'); if (!turtle) return null; const own = [], v = new THREE.Vector3(), back = new THREE.Matrix4(); turtle.updateMatrixWorld(true);
  for (const name of ['lt_shell', 'lt_growth']) for (const m of turtle.getObjectByName(name)?.children || []) {
    const P = m.geometry?.attributes.position; if (!P || m.isInstancedMesh) continue; const was = P.array.slice(); back.copy(m.matrixWorld).invert(); let any = false;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const over = land && v.y > y - 6 && v.x > land.x0 && v.x < land.x1 && v.z > land.z0 && v.z < land.z1 && land.sd(v.x, v.z) < .5; const low = OPEN.some(o => v.x > o.x0 && v.x < o.x1 && v.z > o.z0 && v.z < o.z1); /* here you look out over the edge */ if (v.y <= (low ? y - 3 : y) && !over) continue; v.y = low ? y - 3 : over ? Math.min(v.y, land.top(v.x, v.z) - 2.4) : y + (v.y - y) / size; v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); any = true; }
    if (any) { P.needsUpdate = true; m.geometry.computeVertexNormals?.(); own.push(() => { P.array.set(was); P.needsUpdate = true; }); }
  }
  return () => own.forEach(f => f());
}
