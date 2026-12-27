// CLOUD HOP: the sky it is played in, the clouds you stand on and the coins. Blue far below, so that white clouds and gold are seen at once on a small screen.
import { THREE } from '../games/stage.js';
import { whole } from '../lighter.js';
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
// one shape many times: clear(), add(x, y, z, yaw, size), done()
export function flock(St, h, n, o = {}) {
  const one = St.clay(h, { ...o, to: null }), m = new THREE.InstancedMesh(one.geometry, one.material, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(); let k = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !!o.cast; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); St.root.add(m);
  return { clear() { k = 0; }, add(x, y, z, yaw = 0, s = 1) { if (k < n) m.setMatrixAt(k++, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), S.setScalar(s))); }, done() { m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; }, stop() { m.dispose(); } };
}
export function puff(St, grey) { // flat on top at y 0, a face on the front
  const h = St.heap(), top = grey ? '#a9b4cf' : '#ffffff', low = grey ? '#8c98ba' : '#d8ebff'; h.tube(0, -0.3, 0, 1.02, 0.98, 0.29, 18, top).tube(0, -0.62, 0, 0.6, 1.02, 0.33, 18, low);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, r = i % 2 ? 0.34 : 0.4; h.ball(Math.cos(a) * 0.98, -0.31, Math.sin(a) * 0.98, r, i % 2 ? low : top, 9, 0.8); }
  for (const x of [-0.24, 0.24]) h.ball(x, -0.28, 1.36, 0.062, '#3a3550', 6, grey ? 0.5 : 1.25).ball(x * 1.9, -0.36, 1.31, 0.085, '#ff9fb0', 6, 0.7); return h;
}
export function coins(St, k) { // k coins side by side, foot y 0: old round coins with a square hole
  const h = St.heap(), at = [[[0, 0]], [[-0.36, 0], [0.36, 0]], [[-0.36, 0.26], [0.36, 0.26], [0, -0.34]], [[-0.36, 0.34], [0.36, 0.34], [-0.36, -0.36], [0.36, -0.36]], [[-0.46, 0.44], [0.46, 0.44], [0, 0], [-0.46, -0.44], [0.46, -0.44]]][k - 1];
  for (const [x, z] of at) { h.tube(x, 0, z, 0.33, 0.33, 0.13, 14, '#f2a416').tube(x, 0.13, z, 0.33, 0.29, 0.03, 14, '#ffc53a').tube(x, 0.16, z, 0.24, 0.24, 0.012, 14, '#ffe27a'); h.box(x, 0.172, z, 0.15, 0.006, 0.15, '#a8620c'); } return h;
}
export function createHeaven(St, bow_ = true) {
  const n = 32, R = [0, 6, 11, 16, 22, 29, 38, 52, 75, 130], g = new THREE.BufferGeometry(), P = [], C = [], I = []; R.forEach((r, j) => { const c = mix('#4fa3e6', '#e4f3f9', Math.min(1, j / 8)); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; P.push(Math.cos(a) * r, -11, Math.sin(a) * r); C.push(c.r, c.g, c.b); if (j) { const q = j * n + i, o = j * n + (i + 1) % n; I.push(q - n, o - n, q, o - n, o, q); } } });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide })); St.root.add(sky);
  const h = St.heap(), bank = (x, y, z, s, a, b) => { const l = [[0, 0, 0, 1.5], [1.5, -0.2, 0.2, 1.1], [-1.5, -0.25, 0.1, 1.15], [0.7, 0.55, -0.5, 1.05], [-0.7, 0.4, -0.4, 1], [2.5, -0.5, 0, 0.7], [-2.5, -0.5, 0.1, 0.72], [0.2, -0.3, 0.9, 1]]; l.forEach(([u, v, w, r], i) => h.ball(x + u * s, y + v * s, z + w * s, r * s, i % 3 === 1 ? b : a, 10, 0.72)); };
  for (const [x, y, z, s, a, b] of [[-10.5, -3.4, -4.5, 1.5, '#ffffff', '#ffd9e6'], [10.8, -3.6, -5, 1.6, '#ffffff', '#ffe3c9'], [-9.5, -5, 6, 1.4, '#fff3f7', '#ffcfe0'], [9.8, -5, 6.5, 1.5, '#ffffff', '#dcd6ff'], [0, -6.5, -9.5, 1.7, '#ffffff', '#ffe0ea'], [-18, -5, -14, 2.4, '#ffffff', '#ffdfe9'], [18.5, -5, -14, 2.4, '#ffffff', '#ffe9d3'], [3, -8, 4, 1.1, '#eef7ff', '#d3eaff'], [-4, -8.4, 1, 0.9, '#eef7ff', '#d3eaff'], [-22, -7, 2, 2, '#ffffff', '#ffdfe9'], [22, -7, 1, 2, '#ffffff', '#dcd6ff']]) bank(x, y, z, s, a, b); St.clay(h, { cast: false });
  const stop = () => { g.dispose(); sky.material.dispose(); }; if (!bow_) return { stop }; const bow = St.heap(), N = 26; ['#ff6b6b', '#ff9f43', '#ffd93d', '#6bd58a', '#4fb7f0', '#9b7bea'].forEach((c, j) => { const r0 = 12.4 - j * 0.62, r1 = r0 - 0.62, at = (r, i) => [Math.cos(i / N * Math.PI) * r, -5 + Math.sin(i / N * Math.PI) * r * 0.92, -15]; for (let i = 0; i < N; i++) bow.quad(at(r0, i), at(r0, i + 1), at(r1, i + 1), at(r1, i), c, 1); }); St.clay(bow, { cast: false }); return { stop };
}
// loose lumps of a model that are not wanted here: gone(x, y, z) is asked for the middle of every lump (corners that touch are one lump)
export function without(meshes, gone) {
  for (const m of meshes) {
    const g = m.geometry, P = g.attributes.position, n = g.index ? whole(g).length : P.count, at = i => (g.index ? g.index.getX(i) : i), by = new Map(), up = [], root = k => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; }, id = Array.from({ length: P.count }, (_, i) => { const k = `${P.getX(i).toFixed(2)},${P.getY(i).toFixed(2)},${P.getZ(i).toFixed(2)}`; if (!by.has(k)) { by.set(k, up.length); up.push(up.length); } return by.get(k); });
    for (let i = 0; i < n; i += 3) { const a = root(id[at(i)]); up[root(id[at(i + 1)])] = a; up[root(id[at(i + 2)])] = root(a); }
    const sum = new Map(); for (let i = 0; i < P.count; i++) { const k = root(id[i]), s = sum.get(k) || [0, 0, 0, 0]; s[0] += P.getX(i); s[1] += P.getY(i); s[2] += P.getZ(i); s[3]++; sum.set(k, s); }
    const l = []; for (let i = 0; i < n; i += 3) { const s = sum.get(root(id[at(i)])); if (!gone(s[0] / s[3], s[1] / s[3], s[2] / s[3])) l.push(at(i), at(i + 1), at(i + 2)); }
    const own = new THREE.BufferGeometry(); for (const k in g.attributes) own.setAttribute(k, g.attributes[k]); own.setIndex(l); own.boundingSphere = g.boundingSphere; m.geometry = own;
  }
}
