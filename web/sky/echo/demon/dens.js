// THE DEMON CASTLE: the iron in the mouths beside the yards. It goes up when a pack comes out (combat/view_entry.js says where: w.hall.gate) and falls again after them.
//   const N = createDens({ w, K, list })   list: the pieces 'kp_den' of way.js   N.update(dt)   one stroke for all of them
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { draw, maker } from '../keep/pieces.js';
export function createDens({ w, K, list }) {
  let mesh = null; const up = list.map(() => 0), was = list.map(() => 1), size = new THREE.Vector3(), { max } = Math, m = new THREE.Matrix4();
  const set = i => { const o = list[i], s = Math.sin(o.yaw || 0), c = Math.cos(o.yaw || 0); const k = o.s?.show ?? 1; m.makeRotationY(o.yaw || 0).scale(size.setScalar(max(.0001, k))).setPosition(o.x + s * .62, o.y + 2.5 * up[i], o.z + c * .62); mesh.setMatrixAt(i, m); };
  return { get mesh() { return mesh; }, up,
    update(dt) {
      if (!list.length || !K.ready) return; if (!mesh) { const M = maker(K.painted); draw(M, { look: 'kp_denleaf' }, null); mesh = new THREE.InstancedMesh(M.done(), K.stone, list.length); mesh.name = 'keep-den'; mesh.frustumCulled = false; mesh.receiveShadow = true; for (let i = 0; i < list.length; i++) set(i); K.root.add(mesh); }
      const g = w.hall?.gate; let moved = false; list.forEach((o, i) => { const on = g?.open > 0 && Math.hypot(o.x - g.x, o.z - g.z) < 9, want = on ? Math.min(1, up[i] + dt * 3) : Math.max(0, up[i] - dt * 1.6); const k = o.s?.show ?? 1; if (want !== up[i] || k !== was[i]) { up[i] = want; was[i] = k; set(i); moved = true; } }); if (moved) mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { mesh?.geometry.dispose(); mesh?.dispose(); },
  };
}
