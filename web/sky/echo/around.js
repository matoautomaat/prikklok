// WOLKENTUIN: a few of one thing (five stones, a row of lanterns) know where they are.
//
// Who puts copies in an InstancedMesh and moves them says frustumCulled = false, for three.js reckons the round about them only once. So they
// are drawn wherever you look, also behind your back: a drawing each, and all their triangles. Here such a thing gets a round that reckons
// itself again as soon as its numbers change; then three.js leaves it out beside the picture, and in the shadow by the picture of the sun.
//
//   const A = createAround({ scene, on }); A.step(dt)    in every picture: looks for new ones now and then. on(): is it wanted
//   around(o)                                            one thing. false: this one stays as it is
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

export const FEW = 64, EVERY = 2.5, ROOM = .4; // more copies than this look after themselves · seconds between two looks · metres that wind and breath may add

export function around(o) {
  const g = o.geometry, m = o.material; if (!o.isInstancedMesh || o.isSkinnedMesh || o.frustumCulled || o.instanceMatrix.count > FEW || o.morphTexture || Array.isArray(m) || m.isShaderMaterial || !g.attributes.position?.array.length || g.isInstancedBufferGeometry) return false;
  for (const k in g.attributes) if (g.attributes[k].isInstancedBufferAttribute) return false; // it may stand where its own numbers say, not where its place says
  const B = new THREE.Sphere(); let version = -1, count = -1, of = null;
  Object.defineProperty(o, 'boundingSphere', { configurable: true, enumerable: true, set() {}, get() {
    const I = o.instanceMatrix; if (I.version === version && o.count === count && o.geometry === of) return B; version = I.version; count = o.count; of = o.geometry;
    if (!of.boundingSphere) of.computeBoundingSphere(); const s = of.boundingSphere, a = I.array, c = s.center; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0, k = 0; i < count; i++, k += 16) { // each copy has its own round: a box about them all, and the round about that
      const r = s.radius * Math.sqrt(Math.max(a[k] ** 2 + a[k + 1] ** 2 + a[k + 2] ** 2, a[k + 4] ** 2 + a[k + 5] ** 2 + a[k + 6] ** 2, a[k + 8] ** 2 + a[k + 9] ** 2 + a[k + 10] ** 2)); if (!r) continue;
      const x = a[k] * c.x + a[k + 4] * c.y + a[k + 8] * c.z + a[k + 12], y = a[k + 1] * c.x + a[k + 5] * c.y + a[k + 9] * c.z + a[k + 13], z = a[k + 2] * c.x + a[k + 6] * c.y + a[k + 10] * c.z + a[k + 14];
      x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r);
    }
    if (x0 > x1) { B.center.set(0, 0, 0); B.radius = -1e9; } else { B.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); B.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + ROOM; } return B;
  } });
  o.frustumCulled = true; return true;
}

export function createAround({ scene, on = () => true }) {
  let t = .6; const asked = new WeakSet();
  return { step(dt) { if ((t -= dt) > 0 || !on()) return; t = EVERY; scene.traverse(o => { if (o.isInstancedMesh && !o.frustumCulled && !asked.has(o)) { asked.add(o); around(o); } }); } };
}
