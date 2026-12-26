// SMALL GAMES: a stage. A small picture of its own, high above the land, in the same painted light, sky, hour and weather as the world, with the same water,
// trees and models. While a game is on, the land itself is not drawn.
//   const St = createStage(X)   St.root (0, 0, 0 is your feet)   St.clay(heap)   St.put('lily', [[x, y, z, yaw, s]])   St.water()   St.you   St.draw(dt, camera)
import { THREE, heap } from './low.js';

const HIGH = 70;
// a heap of loose corners gets soft edges: corners that lie together share their light, unless the bend is sharp
export function soften(P, sharp = 0.45) {
  const n = P.length / 9, F = new Float32Array(n * 3), N = new Float32Array(P.length), by = new Map(), key = i => `${Math.round(P[i] * 200)},${Math.round(P[i + 1] * 200)},${Math.round(P[i + 2] * 200)}`;
  for (let f = 0; f < n; f++) { const i = f * 9, ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by_ = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], x = ay * bz - az * by_, y = az * bx - ax * bz, z = ax * by_ - ay * bx, l = Math.hypot(x, y, z) || 1; F[f * 3] = x / l; F[f * 3 + 1] = y / l; F[f * 3 + 2] = z / l; for (let c = 0; c < 3; c++) { const k = key(i + c * 3); let q = by.get(k); if (!q) by.set(k, q = []); q.push(f); } }
  for (let f = 0; f < n; f++) for (let c = 0; c < 3; c++) { const i = f * 9 + c * 3; let x = 0, y = 0, z = 0; for (const g of by.get(key(i))) if (F[f * 3] * F[g * 3] + F[f * 3 + 1] * F[g * 3 + 1] + F[f * 3 + 2] * F[g * 3 + 2] > sharp) { x += F[g * 3]; y += F[g * 3 + 1]; z += F[g * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; }
  return N;
}
export function createStage(X, { figure = true } = {}) {
  const { w, me } = X, { look, scene } = w, root = new THREE.Group(), own = [], man = figure ? X.you : null, keep = new Set([root, look.sky, look.sun, look.sun.target, look.hemi]); if (man) keep.add(man.root);
  root.name = 'game'; root.userData.first = 3; /* the picture you wait for goes before anything of the land */ root.position.set(me.x, me.y + HIGH, me.z); root.visible = false; scene.add(root); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), W = new THREE.Vector3(), was = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const you = { x: 0, y: 0, z: 0, yaw: Math.PI, tilt: 0, s: 1, on: !!man, anim: 'idle' }, focus = { x: 0, y: 0, z: 0 }; // you: where your own figure stands. focus: what the light goes with
  const mine = x => { own.push(x); return x; };
  const S = {
    root, you, focus, heap: () => heap(1),
    clay(h, { glow = 0, line = 0, sharp, gloss, kind = 'plain', cast = true, to = root } = {}) { const g = mine(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(h.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(soften(h.P, sharp), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(h.C, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, look.toon({ kind, vertexColors: true, glow, ...(gloss != null ? { gloss } : {}) })); m.castShadow = cast; m.receiveShadow = true; if (line) look.outline?.(m, line); to?.add(m); return m; },
    has: name => w.pieces.has(name) || !!w.nature.kin?.(name).length,
    // models of ours, many at once: [x, y, z, yaw, size (one number, or three)]
    put(name, l, { lo = false, cast = !lo, to = root } = {}) {
      const p = w.pieces.has(name) ? w.pieces.parts(lo && w.pieces.has(name + '_lo') ? name + '_lo' : name) : w.nature.kin?.(name, lo) || []; if (!l.length) return [];
      return p.map(q => { const m = mine(new THREE.InstancedMesh(q.geometry, q.material, l.length)); l.forEach((o, i) => { const s = o[4] ?? 1; m.setMatrixAt(i, M.compose(V.set(o[0], o[1], o[2]), Q.setFromEuler(E.set(0, o[3] || 0, 0)), Array.isArray(s) ? W.set(...s) : W.setScalar(s))); }); if (!w.pieces.has(name)) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(l.length * 3).fill(1), 3); } m.castShadow = cast && q.name !== 'glow' && q.name !== 'shine'; m.receiveShadow = true; m.computeBoundingSphere(); to.add(m); return m; });
    },
    // a crowd that changes every picture: clear(), add(x, y, z, yaw, size, roll, pitch) for each, done()
    crowd(name, n, lo = false, { cast = false, to = root } = {}) { const l = S.put(name, Array.from({ length: n }, () => [0, -99, 0]), { lo, cast, to }); let k = 0; for (const m of l) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } return { l, clear() { k = 0; }, add(x, y, z, yaw = 0, s = 1, roll = 0, pitch = 0) { if (k >= n) return; M.compose(V.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll)), Array.isArray(s) ? W.set(...s) : W.setScalar(s)); for (const m of l) m.setMatrixAt(k, M); k++; }, done() { for (const m of l) { m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; } } }; },
    keep(o, v = true) { v ? keep.add(o) : keep.delete(o); }, // something of the land itself that is seen here as well: a figure
    move(meshes, i, x, y, z, yaw = 0, s = 1) { M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), W.setScalar(s)); for (const m of meshes) { m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; } },
    water(y = 0, x0 = -400, x1 = 400, z0 = -400, z1 = 400) { const g = mine(new THREE.BufferGeometry()), n = 8, p = [], a = [], u = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { p.push(x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * j / n); u.push(0, 1, 0); a.push(0.62, 9, 0); if (i < n && j < n) { const k = j * (n + 1) + i; ix.push(k, k + n + 1, k + n + 2, k, k + n + 2, k + 1); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(u, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, w.nature.water || look.toon({ kind: 'plain', color: '#2a93a0' })); m.renderOrder = 2; m.receiveShadow = true; root.add(m); return m; },
    get ready() { return !look.isWaiting?.(root); },
    pose(at, x) { if (you.on) x.anim = you.anim; }, // called by the land, just before you are drawn
    draw(dt, cam) {
      const c = w.camera, off = [], { fov, near, far } = c, seen = man?.root.visible; was.p.copy(c.position); was.q.copy(c.quaternion); for (const k of scene.children) if (k.visible && !keep.has(k)) { k.visible = false; off.push(k); }
      root.visible = true; if (man) { const r = man.root; r.visible = you.on; r.position.set(root.position.x + you.x, root.position.y + you.y, root.position.z + you.z); r.rotation.set(0, you.yaw, you.tilt, 'YXZ'); r.scale.setScalar(you.s); r.updateMatrixWorld(true); }
      cam.updateMatrixWorld(); c.position.copy(cam.position).add(root.position); c.quaternion.copy(cam.quaternion); c.fov = cam.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(true); look.follow(root.position.x + focus.x, root.position.y + focus.y, root.position.z + focus.z);
      const fog = look.U?.fogN?.value, near_ = fog?.x; if (fog) fog.x = Math.max(near_, Math.min(fog.y - 60, cam.position.length() * 1.35)); // upright the camera stands far away: no mist between you and the game
      try { look.render(dt); } finally { if (fog) fog.x = near_; root.visible = false; for (const k of off) k.visible = true; if (man) { man.root.visible = seen; man.root.scale.setScalar(1); man.root.rotation.order = 'XYZ'; } c.position.copy(was.p); c.quaternion.copy(was.q); Object.assign(c, { fov, near, far }); c.updateProjectionMatrix(); c.updateMatrixWorld(true); }
    },
    stop() { root.removeFromParent(); for (const x of own) x.dispose(); own.length = 0; },
  };
  return S;
}
// what a game would like to have here; it never waits long for it: without them the picture is a little emptier
export const bring = (X, names) => Promise.race([Promise.resolve(X.w.pieces.need?.(names.filter(n => !X.w.pieces.has(n)))).catch(() => {}), new Promise(ok => setTimeout(ok, 5000))]);
export { THREE };
