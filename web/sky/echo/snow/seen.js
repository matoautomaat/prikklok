// WOLKENTUIN, the palace of ice: draw only what can be seen. A triangle that looks away from you is never on the screen, but a phone still has to work on it.
//   const S = createSeen()   S.add(mesh) (sync, about a millisecond)   S.update(camera in the palace's own metres, on)   S.dispose()
// Round the camera lies a box; a triangle stays when it can look at any point of that box, so nothing is ever missing while you walk through it. One mesh a frame is sorted again when you near its side.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const { abs, max } = Math, BOX = 5, STEP = 2.5;

export function planes(g) { // of each triangle: where it looks and how far its plane lies from the middle
  const I = g.index.array, P = g.attributes.position.array, n = I.length / 3, O = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const a = I[i * 3] * 3, b = I[i * 3 + 1] * 3, c = I[i * 3 + 2] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], X = P[c] - P[a], Y = P[c + 1] - P[a + 1], Z = P[c + 2] - P[a + 2], u = y * Z - z * Y, v = z * X - x * Z, w = x * Y - y * X, l = Math.hypot(u, v, w) || 1; O[i * 4] = u / l; O[i * 4 + 1] = v / l; O[i * 4 + 2] = w / l; O[i * 4 + 3] = (u * P[a] + v * P[a + 1] + w * P[a + 2]) / l; } return O;
}
export function pick(I, O, to, x, y, z, h = BOX) { let k = 0; for (let i = 0, j = 0; j < O.length; i += 3, j += 4) { const a = O[j], b = O[j + 1], c = O[j + 2]; if (a * x + b * y + c * z + h * (abs(a) + abs(b) + abs(c)) > O[j + 3] - .01) { to[k++] = I[i]; to[k++] = I[i + 1]; to[k++] = I[i + 2]; } } return k; }
export function createSeen() {
  const L = []; let turn = 0;
  return {
    add(mesh) { const g = mesh.geometry, s = new THREE.BufferGeometry(); for (const n in g.attributes) s.setAttribute(n, g.attributes[n]); const index = new THREE.BufferAttribute(new g.index.array.constructor(g.index.count), 1).setUsage(THREE.DynamicDrawUsage); s.setIndex(index); s.boundingSphere = g.boundingSphere; s.name = g.name; s.userData = { ...g.userData, lite: { full: g.index.count, forms: [] } }; L.push({ mesh, full: g, s, index, O: planes(g), at: null }); },
    update(p, on) {
      if (!L.length) return; let due = null; for (let i = 0; i < L.length; i++) { const e = L[(turn + i) % L.length], d = e.at ? max(abs(p.x - e.at.x), abs(p.y - e.at.y), abs(p.z - e.at.z)) : 99; if (on && d > STEP && !due) { due = e; turn = (turn + i + 1) % L.length; } else e.mesh.geometry = on && d < BOX ? e.s : e.full; }
      if (due) { const n = pick(due.full.index.array, due.O, due.index.array, p.x, p.y, p.z); due.index.clearUpdateRanges(); due.index.addUpdateRange(0, n); due.index.needsUpdate = true; due.s.setDrawRange(0, n); due.at = { x: p.x, y: p.y, z: p.z }; due.mesh.geometry = due.s; }
    },
    dispose() { for (const e of L) { e.mesh.geometry = e.full; e.s.dispose(); } L.length = 0; },
  };
}
// What stands wholly beside the picture is not drawn: a box fits closer than the ball of the drawing library. AIR: metres to spare, for a lens that turns quickly. No camera: all of it is drawn.
// The boxes are kept without the place of the root: the palace is warmed up far below the sea before it stands where you see it
// Who stands in the hall sees the land only through the round gate: walls and floor are thick ice. e: the lens, b: a box [x0, y0, z0, x1, y1, z1], both in world places; H: the middle of the palace; false: it may be seen
const EAST = 3.1, SILL = 7.2; // half the width of the gate with room to spare, and how far south of the middle the wall ends
export function walled(H, e, b) {
  const x = e.x - H.x, z = e.z - H.z, far = SILL - z; if (far < .8 || abs(x) > 9.6 || z < -16 || e.y > 13.2 || e.y < 4) return false; // not in the hall, or right in the gate
  const x0 = b[0] - H.x, x1 = b[3] - H.x, z1 = b[5] - H.z; if (z1 < SILL) return true; const near = max(b[2] - H.z, SILL) - z, back = z1 - z;
  const lo = Math.min((x0 - x) / near, (x0 - x) / back), hi = max((x1 - x) / near, (x1 - x) / back); return hi < (-EAST - x) / far || lo > (EAST - x) / far;
}
// The rooms, while the lens is before the door: they are seen through the gate alone, so they are drawn when the gate is in the picture. SPARE: how much wider than the picture, for a lens that turns quickly
export function createRooms(root, SPARE = 1.04) {
  const lens = new THREE.Frustum(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), room = new THREE.Box3(new THREE.Vector3(-10, 3.8, -16.5), new THREE.Vector3(10, 16, 5.6)), gate = new THREE.Box3(new THREE.Vector3(-3.3, 3.8, 5.8), new THREE.Vector3(3.3, 9, 7.4)), box = new THREE.Box3();
  return (list, camera) => {
    if (camera) { m.copy(camera.projectionMatrix); m.elements[0] /= SPARE; m.elements[5] /= SPARE; lens.setFromProjectionMatrix(m.multiply(inv.copy(camera.matrixWorld).invert())); }
    const on = !camera || lens.intersectsBox(box.copy(gate).translate(root.position)) && lens.intersectsBox(box.copy(room).translate(root.position)); for (const o of list) if (o) on ? o.layers.enable(0) : o.layers.disable(0);
  };
}
export function createBeside(root, AIR = 4) {
  const lens = new THREE.Frustum(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), boxes = new Map(), box = new THREE.Box3();
  return (list, camera) => {
    if (camera) lens.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, inv.copy(camera.matrixWorld).invert()));
    for (const o of list) { if (!o) continue; let b = boxes.get(o); if (!b) { o.geometry.computeBoundingBox(); boxes.set(o, b = o.geometry.boundingBox.clone().expandByScalar(AIR)); } if (!camera || lens.intersectsBox(box.copy(b).translate(root.position))) o.layers.enable(0); else o.layers.disable(0); }
  };
}
