// The rim of a turtle three times as big would stand three times as high round the land, as a wall before the sea and the sky. This presses it back to the
// height it has on every other turtle. const undo = press(scene, C.turtle)   -> null as long as the turtle is not there yet; undo(): all points as they were
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const OPEN = [{ x0: 268, x1: 330, z0: -148, z1: -46 }, { x0: -225, x1: 44, z0: -345, z1: -128, soft: 24 }, { x0: 208, x1: 360, z0: -58, z1: 120, soft: 16 }], ease = v => (v = Math.max(0, Math.min(1, v)), v * v * (3 - 2 * v)); // soft: over how many metres it goes down; // the shore below the Gull Cliffs, the sea behind the palace of ice, the sea round the Ebb Rocks
export function press(scene, { y = 0, size = 1, rim = 1 }, land = null) { if (rim < 1) size = 1; /* turtles.js has pressed it already: here only what lies under the ground of the land goes down */ // land: where ground lies over the rim (Coral Beach grows out over it), the rim goes under it
  const turtle = scene.getObjectByName('turtle'); if (!turtle) return null; const own = [], v = new THREE.Vector3(), back = new THREE.Matrix4(); turtle.updateMatrixWorld(true);
  for (const name of ['lt_shell', 'lt_growth']) for (const m of turtle.getObjectByName(name)?.children || []) {
    const P = m.geometry?.attributes.position; if (!P || m.isInstancedMesh) continue; const was = P.array.slice(); back.copy(m.matrixWorld).invert(); let any = false;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const over = land && v.y > y - 6 && v.x > land.x0 && v.x < land.x1 && v.z > land.z0 && v.z < land.z1 && land.sd(v.x, v.z) < .5; const low = Math.max(...OPEN.map(o => ease(Math.min(v.x - o.x0, o.x1 - v.x, v.z - o.z0, o.z1 - v.z) / (o.soft || .01)))); /* here you look out over the edge */ if (v.y <= y - 3 * low && !over) continue; const up = over ? Math.min(v.y, land.top(v.x, v.z) - 2.4) : v.y > y ? y + (v.y - y) / size : v.y; v.y = Math.min(up, up + (y - 3 - up) * low); v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); any = true; }
    if (any) { P.needsUpdate = true; m.geometry.computeVertexNormals?.(); own.push(() => { P.array.set(was); P.needsUpdate = true; }); }
  }
  return () => own.forEach(f => f());
}
