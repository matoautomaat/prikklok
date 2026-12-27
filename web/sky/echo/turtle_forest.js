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
// PROPOSAL, not in the game yet: trees on the rim round the flat land, high at the inside and going down outwards like the side of a hill, so from beside it the
// land lies in a green mountain. gaps: [[angle, half width]] where you look out: the face, the harbour, and windows between
export function fringe(gaps = [], many = 230, seed = 23) {
  const r = dice(seed), l = [], rows = [[4.5, 28, 8.6], [8.5, 17, 7.6], [12.5, 7, 6.6], [15.5, -3, 5.0]]; for (let n = 0; n < many; n++) {
    const a = n / many * Math.PI * 2 * 7 + 0.2 * r(), t = ((a + Math.PI) % (Math.PI * 2)) - Math.PI, [d, h, s] = rows[n % 4]; let k = 1; for (const [b, w] of gaps) k = Math.min(k, (Math.abs(((t - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI) - w) / 0.22); if (k <= 0) continue; k = Math.min(1, k);
    const nx = Math.cos(a) / 75, nz = Math.sin(a) / 55, w = Math.hypot(nx, nz), g = r() < 0.12 ? AUTUMN[1] : GREEN[Math.floor(r() * 6)], q = 0.85 + 0.3 * r(), y = h > 0 ? h * (0.35 + 0.65 * k) * (0.8 + 0.4 * r()) : h; for (let j = 0; j < (n % 4 < 2 ? 2 : 1); j++) l.push({ x: 75 * Math.cos(a) + nx / w * (d + j * 1.5), y: y - j * s * 1.1, z: 55 * Math.sin(a) + nz / w * (d + j * 1.5), s: s * q * (1 + j * 0.1), c: g.map(v => v * 1.65 * q * (1 - 0.25 * j)), a: r() * 6.28, h: 0.9 + 0.4 * r() }); }
  return l;
}
export function wood(THREE, geometry, material, list) {
  const m = new THREE.InstancedMesh(geometry, material, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), K = new THREE.Vector3(), C = new THREE.Color();
  list.forEach((o, i) => { m.setMatrixAt(i, M.compose(P.set(o.x, o.y, o.z), Q.setFromAxisAngle(U, o.a || 0), K.set(o.s * 8, o.s * 8 * (o.h || 1), o.s * 8))); m.setColorAt(i, C.setRGB(...o.c)); }); m.name = 'crowns'; m.frustumCulled = false; return m;
}
