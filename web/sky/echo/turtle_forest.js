// WOLKENTUIN, the lands: the forest on the back of a great lion turtle, for when you see it from close by. One crown (lt_crown in shellnear.pack, art/sky/scute.py),
// drawn many times in one go, each with its own size, turn and green.
//   dome(many, bare, seed)   the crowns of the high round mountain, [{ x, y, z, s, c }] in metres of the turtle; bare: [[x, z, r]] where no tree stands
//   wood(THREE, geometry, material, list) -> an InstancedMesh
export const DOME = { h: 54, hx: 82, hz: 62 }; // as in art/sky/turtle.py (DOME, HX + 7, HZ + 7)
export const BARE = { bellwater: [[-12, -6, 12], [36, 20, 10], [20, 47, 3], [8, 28, 3], [24, 57, 3]] };
const GREEN = [[0.80, 1.0, 0.62], [0.66, 0.92, 0.58], [0.95, 1.08, 0.60], [0.86, 1.0, 0.56], [0.58, 0.84, 0.56], [0.74, 0.98, 0.52]], AUTUMN = [[1.9, 0.72, 0.36], [2.0, 1.12, 0.38]];
export const rise = (x, z) => DOME.h * Math.max(0, 1 - ((x / DOME.hx) ** 2 + (z / DOME.hz) ** 2) ** 1.25) ** 0.62;
export const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function dome(many = 150, bare = [], big = 1, seed = 41) { // big: fewer, larger ones on the weakest phones
  const r = dice(seed), l = []; for (let n = 0; n < 6000 && l.length < many; n++) {
    const a = r() * Math.PI * 2, q = Math.sqrt(0.01 + 0.99 * r()), x = q * DOME.hx * Math.cos(a), z = q * DOME.hz * Math.sin(a), s = (7.2 + 4.6 * r()) * big, warm = r() < 0.13, g = warm ? AUTUMN[Math.floor(r() * 2)] : GREEN[Math.floor(r() * 6)], k = 0.85 + 0.3 * r();
    if (bare.some(b => Math.hypot(x - b[0], z - b[1]) < b[2] + s * 0.7) || l.some(o => Math.hypot(x - o.x, z - o.z, 0.8 * (rise(x, z) - o.y)) < (s + o.s) * 0.56)) continue; l.push({ x, y: rise(x, z) + s * 0.12, z, s, c: g.map(v => v * k * 1.65), a: r() * 6.28, h: 0.85 + 0.4 * r() }); }
  return l;
}
// Groves on the rim round the flat land: low, uneven, with wide gaps, so that from the land you still see the other turtles and from
// outside the towers. gaps: [[angle, half width]] where nothing stands: the face, the harbour. many: how many trees at most (weakest phones 70, others 130)
export function fringe(gaps = [], many = 130, seed = 23) {
  const r = dice(seed), l = [], far = (a, b) => Math.abs(((a - b + Math.PI * 5) % (Math.PI * 2)) - Math.PI), groves = [], N = 9, big = many < 100 ? 1.25 : 1; for (let i = 0; i < N; i++) { const a = (i + 0.25 + 0.5 * r()) / N * Math.PI * 2; if (!gaps.some(([b, w]) => far(a, b) < w + 0.12)) groves.push([a, 0.13 + 0.10 * r(), 0.75 + 0.5 * r()]); } // angle, half width, how high
  for (let n = 0; n < many; n++) { const [b, w, h] = groves[n % groves.length], q = 2 * r() - 1, a = b + q * w, k = 1 - q * q, row = Math.floor(n / groves.length) % 3, d = [9, 13.5, 5.5][row], s = [5.4, 7.2, 3.8][row] * (0.75 + 0.4 * r()) * (row < 2 ? h * (0.6 + 0.4 * k) : 1) * big, nx = Math.cos(a) / 75, nz = Math.sin(a) / 55, u = Math.hypot(nx, nz), g = r() < 0.12 ? AUTUMN[1] : GREEN[Math.floor(r() * 6)], v = 2.3 * (0.85 + 0.3 * r());
    l.push({ x: 75 * Math.cos(a) + nx / u * d, y: [0.22 * s, 0.26 * s, -1.6][row] /* never higher: from the land you may not see under them */, z: 55 * Math.sin(a) + nz / u * d, s, c: g.map(c => c * v), a: r() * 6.28, h: 0.9 + 0.4 * r() }); }
  return l;
}
export function wood(THREE, geometry, material, list, aside = false) {
  const m = new THREE.InstancedMesh(geometry, material, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), K = new THREE.Vector3(), C = new THREE.Color();
  list.forEach((o, i) => { m.setMatrixAt(i, M.compose(P.set(o.x, o.y, o.z), Q.setFromAxisAngle(U, o.a || 0), K.set(o.s * 8, o.s * 8 * (o.h || 1), o.s * 8))); m.setColorAt(i, C.setRGB(...o.c)); }); m.name = 'crowns'; m.frustumCulled = false;
  if (aside) { const c = new THREE.Vector3(), k = list.map(() => 1), O = list.map((o, i) => { const q = new THREE.Matrix4(); m.getMatrixAt(i, q); return q; }); // a tree that comes near the lens makes itself small, so that you are never behind leaves at the edge of the land
    m.onBeforeRender = (r, s, cam) => { m.worldToLocal(c.setFromMatrixPosition(cam.matrixWorld)); let d = false; list.forEach((o, i) => { const u = Math.max(0.01, Math.min(1, (Math.hypot(c.x - o.x, c.y - o.y, c.z - o.z) - o.s - 1.5) / 3)); if (Math.abs(u - k[i]) < 0.02 && u < 1 || u === k[i]) return; k[i] = u; M.copy(O[i]).scale(K.setScalar(u)); m.setMatrixAt(i, M); d = true; }); if (d) m.instanceMatrix.needsUpdate = true; }; }
  return m;
}
