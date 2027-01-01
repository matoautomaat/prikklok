// WOLKENTUIN: a few of one thing (five stones, a row of lanterns) know where they are.
//
// Who puts copies in an InstancedMesh and moves them says frustumCulled = false, for three.js reckons the round about them only once. So they
// are drawn wherever you look, also behind your back: a drawing each, and all their triangles. Here such a thing gets a round that reckons
// itself again as soon as its numbers change; then three.js leaves it out beside the picture, and in the shadow by the picture of the sun.
//
//   const A = createAround({ scene, on }); A.step(dt)    in every picture: looks for new ones now and then. on(): is it wanted
//   around(o)                                            one thing. false: this one stays as it is
//   reachOf(o) -> metres, or -1                          how far its paint moves a point on the graphics card
//
// A paint may move the points itself (a leaf that folds open, a fish that swims): then the round is too small, and the thing is gone at the edge
// of the picture. So only paints that are known to keep their points take part: the plain ones, those of look.js, and what world.js and the homes
// put on top of them (a hole round you, thin before the lens: that takes dots away and moves nothing). Any other paint stays as it is, unless its
// maker says how far it goes: material.userData.reach, in metres.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

export const FEW = 64, EVERY = 2.5, ROOM = .4; // more copies than this look after themselves · seconds between two looks · metres to spare

const KNOWN = /^sk[A-Za-z]*(\|home|\|hole[01]?|\|thin[\d.]+e?a?)+$/, PLAIN = THREE.Material.prototype.onBeforeCompile, { onBeforeRender: BEFORE, onBeforeShadow: SHADE } = THREE.Object3D.prototype;
const still = o => o.onBeforeRender === BEFORE && o.onBeforeShadow === SHADE; // else it changes itself while it is drawn: an outline and a shadow learn only then how many there are
export function reachOf(o) {
  const m = o.material; if (!m || Array.isArray(m) || m.isShaderMaterial || m.displacementMap || o.customDepthMaterial || o.customDistanceMaterial || !still(o)) return -1;
  if (m.userData.reach >= 0) return m.userData.reach; const f = m.onBeforeCompile; if (f === PLAIN) return 0;
  if (!m.sk || f !== Object.getPrototypeOf(m).onBeforeCompile && !KNOWN.test(m.customProgramCacheKey())) return -1;
  return m.sk.sway ? 1.2 * m.sk.u.skSway.value : 0; // the wind of look.js: at most .55 of a metre for sway 1, in a storm twice that
}

// how many times longer a line can become by one place: exact for a plain turn and size, a little too long when it is slanted as well
export function stretch(a, k = 0) {
  const x = a[k], y = a[k + 1], z = a[k + 2], u = a[k + 4], v = a[k + 5], w = a[k + 6], p = a[k + 8], q = a[k + 9], r = a[k + 10], xu = Math.abs(x * u + y * v + z * w), xp = Math.abs(x * p + y * q + z * r), up = Math.abs(u * p + v * q + w * r);
  return Math.sqrt(Math.max(x * x + y * y + z * z + xu + xp, u * u + v * v + w * w + xu + up, p * p + q * q + r * r + xp + up));
}

export function around(o) {
  const g = o.geometry; if (!o.isInstancedMesh || o.isSkinnedMesh || o.frustumCulled || o.instanceMatrix.count > FEW || o.morphTexture || reachOf(o) < 0 || !g.attributes.position?.array.length || g.isInstancedBufferGeometry) return false;
  for (const k in g.attributes) if (g.attributes[k].isInstancedBufferAttribute) return false; // it may stand where its own numbers say, not where its place says
  const B = new THREE.Sphere(); const shape = g.attributes.position, made = shape.version; let version = -1, count = -1, paint = null, room = 0;
  Object.defineProperty(o, 'boundingSphere', { configurable: true, enumerable: true, set() {}, get() {
    const I = o.instanceMatrix; if (o.material !== paint) { paint = o.material; version = -1; room = reachOf(o); }
    if (room < 0 || shape.version !== made || o.geometry !== g || !still(o)) { B.center.set(0, 0, 0); B.radius = 1e9; version = -1; return B; } // it got another paint or another shape: drawn wherever you look, as before
    if (I.version === version && o.count === count) return B; version = I.version; count = o.count;
    if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, a = I.array, c = s.center; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0, k = 0; i < count; i++, k += 16) { // each copy has its own round: a box about them all, and the round about that
      const r = s.radius * stretch(a, k); if (!r) continue;
      const x = a[k] * c.x + a[k + 4] * c.y + a[k + 8] * c.z + a[k + 12], y = a[k + 1] * c.x + a[k + 5] * c.y + a[k + 9] * c.z + a[k + 13], z = a[k + 2] * c.x + a[k + 6] * c.y + a[k + 10] * c.z + a[k + 14];
      x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r);
    }
    if (x0 > x1) { B.center.set(0, 0, 0); B.radius = -1e9; } else { B.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); B.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + ROOM + room; } return B;
  } });
  o.frustumCulled = true; return true;
}

export const PIECE = 40; // so many things are looked at in one picture: the whole land at once was a small hitch on a slow phone
export function createAround({ scene, on = () => true }) {
  let t = .6; const asked = new WeakSet(), todo = [];
  return { step(dt) {
    t -= dt; if (!on()) return; if (!todo.length) { if (t > 0) return; t = EVERY; todo.push(scene); }
    for (let n = PIECE; n > 0 && todo.length; n--) { const o = todo.pop(); if (o.isInstancedMesh && !o.frustumCulled && !asked.has(o)) { asked.add(o); around(o); } for (const c of o.children) todo.push(c); }
  } };
}
