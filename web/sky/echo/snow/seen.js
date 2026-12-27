// WOLKENTUIN, the palace of ice: draw only what can be seen. A triangle that looks away from you is never on the screen, but a phone still has to work on it.
//   const S = createSeen()   S.add(mesh) (sync, about a millisecond)   S.update(camera in the palace's own metres, on)   S.dispose()
// Round the camera lies a box; a triangle stays when it can look at any point of that box, so nothing is ever missing while you walk through it. One mesh a frame is sorted again when you near its side.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { WELL } from './castle_plan.js';
const { abs, max } = Math, BOX = 5, STEP = 2.5, HIGH = 4; // HIGH: the box is lower where the roof counts: on the terrace the lens hangs five metres above its edge

export function planes(g, I = g.index.array) { // of each triangle: where it looks and how far its plane lies from the middle
  const P = g.attributes.position.array, n = I.length / 3, O = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const a = I[i * 3] * 3, b = I[i * 3 + 1] * 3, c = I[i * 3 + 2] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], X = P[c] - P[a], Y = P[c + 1] - P[a + 1], Z = P[c + 2] - P[a + 2], u = y * Z - z * Y, v = z * X - x * Z, w = x * Y - y * X, l = Math.hypot(u, v, w) || 1; O[i * 4] = u / l; O[i * 4 + 1] = v / l; O[i * 4 + 2] = w / l; O[i * 4 + 3] = (u * P[a] + v * P[a + 1] + w * P[a + 2]) / l; } return O;
}
// Who is above the great roof does not see what lies under it. LID: that roof from above, its lowest line and its highest edge (ROOFS.great in castle_plan.js)
export const LID = { x0: -11.9, x1: 11.9, z0: -13, z1: 8.8, y: 13.35, lift: 15.4, top: 17.5 };
export function under(x, y, z, h, t_ = HIGH) { // for a box round the lens: (a, b, c) => is that point behind the roof for every lens in the box? null: not above the roof
  if (y - t_ < LID.lift + .1 || x + h < LID.x0 - 4 || x - h > LID.x1 + 4 || z + h < LID.z0 - 4 || z - h > LID.z1 + 4) return null;
  const E = []; for (const i of [-h, h]) for (const j of [-t_, t_]) for (const k of [-h, h]) E.push([x + i, y + j, z + k]);
  return (a, b, c) => { if (b > LID.y - .1) return false; for (const [u, v, w] of E) { const t = (v - LID.y) / (v - b), X = u + (a - u) * t, Z = w + (c - w) * t; if (X < LID.x0 || X > LID.x1 || Z < LID.z0 || Z > LID.z1 || abs(X - WELL.x) < WELL.r + .3 && Z < WELL.z + WELL.r + .3 /* the hole of the round stair */) return false;
    if (u < LID.x0 || u > LID.x1 || w < LID.z0 || w > LID.z1) { let q = 0; if (u < LID.x0) q = max(q, (LID.x0 - u) / (a - u)); if (u > LID.x1) q = max(q, (LID.x1 - u) / (a - u)); if (w < LID.z0) q = max(q, (LID.z0 - w) / (c - w)); if (w > LID.z1) q = max(q, (LID.z1 - w) / (c - w)); if (v + (b - v) * q < LID.lift) return false; } /* from beside it: not in under its edge */ } return true; };
}
export function pick(I, O, to, x, y, z, h = BOX, from = null, ends = null, hid = null) { // from: where the slices of I begin, ends: where they begin in `to`; hid: for each corner whether it lies under the roof
  let k = 0, s = 0; for (let i = 0, j = 0; j < O.length; i += 3, j += 4) { if (from) while (s < from.length && from[s] <= i) ends[s++] = k; const a = O[j], b = O[j + 1], c = O[j + 2]; if (a * x + b * y + c * z + h * (abs(a) + abs(b) + abs(c)) > O[j + 3] - .01 && !(hid && hid[I[i]] && hid[I[i + 1]] && hid[I[i + 2]])) { to[k++] = I[i]; to[k++] = I[i + 1]; to[k++] = I[i + 2]; } } if (from) while (s < from.length) ends[s++] = k; return k; }
export function createSeen({ lid = [0, 0] } = {}) { // lid: how far the roof of the palace lies from the middle of what is added here (x, z); null: there is none
  const L = [], lens = new THREE.Frustum(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), box = new THREE.Box3(); let turn = 0;
  return {
    add(mesh) { const g = mesh.geometry, s = new THREE.BufferGeometry(); for (const n in g.attributes) s.setAttribute(n, g.attributes[n]); const index = new THREE.BufferAttribute(new g.index.array.constructor(g.index.count), 1).setUsage(THREE.DynamicDrawUsage); s.setIndex(index); s.boundingSphere = g.boundingSphere; s.name = g.name; s.userData = { ...g.userData, lite: { full: g.index.count, forms: [] } }; const q = slices(g.index.array, g.attributes.position.array, 0); L.push({ mesh, full: g, s, index, I: q.to, from: q.from, box: q.box, ends: new Uint32Array(q.from.length), O: planes(g, q.to), P: g.attributes.position.array, hid: new Uint8Array(g.attributes.position.count), at: null }); },
    update(p, on) {
      if (!L.length) return; let due = null; for (let i = 0; i < L.length; i++) { const e = L[(turn + i) % L.length], d = e.at ? max(abs(p.x - e.at.x), abs(p.y - e.at.y), abs(p.z - e.at.z)) : 99; if (on && d > STEP && !due) { due = e; turn = (turn + i + 1) % L.length; } else e.mesh.geometry = on && d < BOX && !(e.high && abs(p.y - e.at.y) > HIGH) ? e.s : e.full; }
      if (due) { const at = lid && under(p.x - lid[0], p.y, p.z - lid[1], BOX), Q = due.P; if (at) for (let i = 0, j = 0; i < due.hid.length; i++, j += 3) due.hid[i] = at(Q[j] - lid[0], Q[j + 1], Q[j + 2] - lid[1]) ? 1 : 0;
        const n = pick(due.I, due.O, due.index.array, p.x, p.y, p.z, BOX, due.from, due.ends, at ? due.hid : null); due.index.clearUpdateRanges(); due.index.addUpdateRange(0, n); due.index.needsUpdate = true; due.s.setDrawRange(0, n); due.high = !!at; due.at = { x: p.x, y: p.y, z: p.z }; due.mesh.geometry = due.s; }
    },
    beside(camera, root, SPARE = 1.06) { // the ends in the west and in the east that lie beside the picture; no camera: all of it
      if (camera) { m.copy(camera.projectionMatrix); m.elements[0] /= SPARE; m.elements[5] /= SPARE; lens.setFromProjectionMatrix(m.multiply(inv.copy(camera.matrixWorld).invert())); }
      for (const e of L) { if (!e.at) continue; let a = -1, b = -1; for (let k = 0; k < e.box.length; k++) { if (e.ends[k + 1] === e.ends[k]) continue; const q = e.box[k]; if (camera) { box.min.set(q[0], q[1], q[2]); box.max.set(q[3], q[4], q[5]); if (!lens.intersectsBox(box.translate(root.position))) continue; } if (a < 0) a = k; b = k; } e.s.setDrawRange(a < 0 ? 0 : e.ends[a], a < 0 ? 0 : e.ends[b + 1] - e.ends[a]); }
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
// The rooms, while the lens is before the door or over the roof: they are seen through the gate alone, so they are drawn when the gate is in the picture. SPARE: how much wider than the picture, for a lens that turns quickly
export function createRooms(root, SPARE = 1.04) {
  const lens = new THREE.Frustum(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), room = new THREE.Box3(new THREE.Vector3(-10, 3.8, -16.5), new THREE.Vector3(10, 16, 5.6)), gate = new THREE.Box3(new THREE.Vector3(-3.3, 3.8, 5.8), new THREE.Vector3(3.3, 9, 7.4)), hole = new THREE.Box3(new THREE.Vector3(WELL.x - WELL.r - .3, 13, WELL.z - WELL.r - .3), new THREE.Vector3(WELL.x + WELL.r + .3, 17.6, WELL.z + WELL.r + .3)), box = new THREE.Box3();
  return (list, camera, above = false) => { // above: the lens is over the roof, and the hall is seen through the hole of the round stair alone
    if (camera) { m.copy(camera.projectionMatrix); m.elements[0] /= SPARE; m.elements[5] /= SPARE; lens.setFromProjectionMatrix(m.multiply(inv.copy(camera.matrixWorld).invert())); }
    const on = !camera || lens.intersectsBox(box.copy(above ? hole : gate).translate(root.position)) && lens.intersectsBox(box.copy(room).translate(root.position)); for (const o of list) if (o) on ? o.layers.enable(0) : o.layers.disable(0);
  };
}
// A big room in slices: cut from west to east in STRIPS, and each strip lies in order from north to south; of each strip the stretch that you can see is drawn. Nothing is sent to the phone while you turn.
//   const L = createSlices(root)   L.add(mesh) (once, sync)   L.update(camera, eye in the palace's own metres, on)   L.dispose()
const SLICES = 14, STRIPS = 3, DOOR = 5.4; // DOOR: where the tunnel of the gate ends in the hall
export function slices(I, P, axis, n = SLICES) { // the order, and of each slice where it begins and its box
  const m = I.length / 3, mid = new Float32Array(m); let a = 1e9, b = -1e9; for (let i = 0; i < m; i++) { const v = mid[i] = (P[I[i * 3] * 3 + axis] + P[I[i * 3 + 1] * 3 + axis] + P[I[i * 3 + 2] * 3 + axis]) / 3; if (v < a) a = v; if (v > b) b = v; }
  const of = i => Math.min(n - 1, (mid[i] - a) / (b - a || 1) * n | 0), from = new Uint32Array(n + 1), box = Array.from({ length: n }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let i = 0; i < m; i++) from[of(i) + 1] += 3; for (let k = 0; k < n; k++) from[k + 1] += from[k];
  const at = from.slice(), to = new I.constructor(I.length); for (let i = 0; i < m; i++) { const k = of(i), q = box[k]; for (let c = 0; c < 3; c++) { const v = to[at[k]++] = I[i * 3 + c]; for (let d = 0; d < 3; d++) { const w = P[v * 3 + d]; if (w < q[d]) q[d] = w; if (w > q[d + 3]) q[d + 3] = w; } } } return { to, from, box };
}
export function gated(e, b, west = -EAST, east = EAST) { // e: the lens before the gate, b: the box of a slice, west..east: the part of the gate in the picture; false when nothing of it can be seen through that part
  const d = e.z - DOOR; if (d < .9 || b[5] > DOOR) return true; const s = (e.z - b[5]) / d, t = (e.z - b[2]) / d, l = west - e.x, r = east - e.x; return b[0] < e.x + max(r * s, r * t) && b[3] > e.x + Math.min(l * s, l * t);
}
export function createSlices(root, SPARE = 1.06) {
  const L = [], lens = new THREE.Frustum(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), box = new THREE.Box3(), v = new THREE.Vector3(), seen = [0, 0];
  const part = (g, to) => { const s = new THREE.BufferGeometry(); for (const n in g.attributes) s.setAttribute(n, g.attributes[n]); s.setIndex(new THREE.BufferAttribute(to, 1)); s.boundingSphere = g.boundingSphere; s.name = g.name; s.userData = { ...g.userData, lite: { full: to.length, forms: [] } }; return s; };
  function opening(e) { // which part of the gate is in the picture: columns of points, one column to spare on both sides
    let a = 99, b = -1; for (let i = 0; i <= 40; i++) for (const y of [4.2, 6, 8.4]) { v.set(-EAST + i * EAST / 20, y, DOOR).add(root.position).applyMatrix4(m); if (e.z - DOOR < .9 || abs(v.x) < 1.02 && v.z < 1) { a = Math.min(a, i); b = max(b, i); } } if (b < 0) return false; seen[0] = -EAST + max(0, a - 1) * EAST / 20; seen[1] = -EAST + Math.min(40, b + 1) * EAST / 20; return true;
  }
  return {
    add(mesh, { tall = false, under = null } = {}) { // tall: it also stands above the hall; the gate counts only for a lens close under the front wall. under: drawn upside down below a floor at this height (the mirror)
      const g = mesh.geometry, P = g.attributes.position.array, q = slices(g.index.array, P, 0, STRIPS), strips = []; for (let k = 0; k < STRIPS; k++) { const w = slices(q.to.slice(q.from[k], q.from[k + 1]), P, 2), s = part(g, w.to); if (under !== null) for (const c of w.box) [c[1], c[4]] = [2 * under - c[4], 2 * under - c[1]]; let o = mesh; if (k) { o = new THREE.Mesh(s, mesh.material); o.name = mesh.name; o.frustumCulled = false; o.userData.always = true; o.castShadow = false; o.receiveShadow = mesh.receiveShadow; o.renderOrder = mesh.renderOrder; o.onBeforeRender = mesh.onBeforeRender; o.position.copy(mesh.position); o.visible = false; mesh.parent.add(o); } strips.push({ o, s, ...w }); } L.push({ mesh, full: g, strips, tall });
    },
    update(camera, e, on, stair = false) { // stair: only what stands up above the hall (tall), for a lens outside
      if (!on && !stair) { for (const o of L) { o.mesh.geometry = o.full; for (const w of o.strips) if (w.o !== o.mesh) w.o.visible = false; } return; } if (!L.length) return;
      m.copy(camera.projectionMatrix); m.elements[0] /= SPARE; m.elements[5] /= SPARE; lens.setFromProjectionMatrix(m.multiply(inv.copy(camera.matrixWorld).invert())); const before = on && e.z - DOOR >= .9, open = !before || opening(e);
      if (!on) for (const o of L) if (!o.tall) { o.mesh.geometry = o.full; for (const w of o.strips) if (w.o !== o.mesh) w.o.visible = false; }
      for (const o of L) if (on || o.tall) for (const w of o.strips) { const gate = before && (!o.tall || e.z < 11 && e.y < 8.5); let a = -1, b = -1; for (let k = 0; k < w.box.length; k++) { const q = w.box[k]; if (w.from[k + 1] === w.from[k] || gate && (open ? !gated(e, q, seen[0], seen[1]) : q[5] <= DOOR)) continue; box.min.set(q[0], q[1], q[2]); box.max.set(q[3], q[4], q[5]); if (!lens.intersectsBox(box.translate(root.position))) continue; if (a < 0) a = k; b = k; } w.s.setDrawRange(a < 0 ? 0 : w.from[a], a < 0 ? 0 : w.from[b + 1] - w.from[a]); w.o.geometry = w.s; if (w.o !== o.mesh) { w.o.visible = o.mesh.visible && a >= 0; w.o.layers.mask = o.mesh.layers.mask; w.o.material = o.mesh.material; } }
    },
    dispose() { for (const o of L) { o.mesh.geometry = o.full; for (const w of o.strips) { if (w.o !== o.mesh) w.o.removeFromParent(); w.s.dispose(); } } L.length = 0; },
  };
}
export function createBeside(root, AIR = 4) {
  const lens = new THREE.Frustum(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), boxes = new Map(), box = new THREE.Box3();
  return (list, camera) => {
    if (camera) lens.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, inv.copy(camera.matrixWorld).invert()));
    for (const o of list) { if (!o) continue; let b = boxes.get(o); if (!b) { o.geometry.computeBoundingBox(); boxes.set(o, b = o.geometry.boundingBox.clone().expandByScalar(AIR)); } if (!camera || lens.intersectsBox(box.copy(b).translate(root.position))) o.layers.enable(0); else o.layers.disable(0); }
  };
}
