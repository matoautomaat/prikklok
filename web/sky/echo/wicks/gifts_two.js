// THE HUNDRED WICKS: how the second half of the gifts looks (rules: combat/rt_gifts_two.js). gifts.js mixes LOOKS_TWO into its own list and calls
// lastingTwo() in every picture. Light and marks go into the two batches of the hall; the masks and the ice figures are two small shapes, one stroke each,
// made when the first one comes and put away by bodiesTwo().clear(). Yours is never red.
//   READS: F.gifts.doubles [{ id, x, y, z, yaw, end }] · F.gifts.imps [{ id, x, y, z, yaw, end, bit }] · enemy.sear
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { fuse } from '../cards/door.js';
import { SPRITE, FLAT } from './light.js';
const { sin, cos, min, max } = Math;
export const LOOKS_TWO = {
  slowburn: { of: 'fire', ring: 1, style: 0, bits: 4, kind: 'spark', rise: true }, over: { of: 'thunder', bits: 3, kind: 'spark', rise: true }, fork: { of: 'thunder', bits: 4, kind: 'spark', star: .9 },
  shatter: { of: 'frost', ring: 1.3, style: 1, bits: 9, kind: 'ice', star: .9 }, mirror: { of: 'frost', ring: 1, style: 1, bits: 10, kind: 'ice', star: 1.2 },
  pull: { of: 'rot', ring: 1, style: 2, in: true, bits: 6, kind: 'spark' }, cloud: { of: 'rot', bits: 6, kind: 'spark', rise: true }, vine: { of: 'rot', bits: 3, kind: 'spark', rise: true },
  rattle: { of: 'bone', ring: 1, style: 2, bits: 6, kind: 'slit', star: .8 },
  winterbell: { of: 'frost', ring: 1, style: 1, bits: 14, kind: 'ice', star: 1.6 }, plague: { of: 'rot', ring: 1, style: 0, bits: 10, kind: 'spark', star: 1.2 }, needle: { of: 'bone', ring: .9, style: 2, bits: 6, kind: 'slit', star: 1 }, still: { of: 'frost', ring: 1, style: 1, in: true, again: .26, bits: 14, kind: 'ice', star: 1.4 },
};
const ball = (r, x, y, z, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h).scale(x, y, z), cone = (r, h, n = 5) => new THREE.ConeGeometry(r, h, n);
function maskShape() { // a long brow, hollow eyes, a jaw with teeth, two horns; it looks along +z
  const l = [[ball(.3, .92, 1, .55), '#f1e4c4', [0, .08, 0]], [ball(.2, .95, .8, .6), '#d9c79e', [0, -.2, .03]]];
  for (const k of [-1, 1]) { l.push([ball(.095, 1, 1.25, .6, 8, 6), '#0b0709', [k * .125, .05, .135]]); const h = cone(.075, .42); h.rotateZ(-k * .75); l.push([h, '#a8915f', [k * .27, .36, -.02]]); }
  const nose = cone(.045, .12, 3); l.push([nose, '#0b0709', [0, -.08, .16]]); for (let i = -2; i <= 2; i++) { const t = cone(.032, .13, 4); t.rotateX(Math.PI); l.push([t, '#fff6dc', [i * .062, -.3, .1 - Math.abs(i) * .012]]); }
  return fuse(l);
}
function iceShape() { // somebody of ice: a long coat, shoulders, head with hair, a blade; crystals at the feet
  const l = [[cone(.42, 1.05, 7), '#5fb4ec', [0, .52, 0]], [ball(.25, 1, .95, .7, 7, 5), '#8fd0f6', [0, .98, 0]], [ball(.185, .95, 1.1, 1, 7, 6), '#d8f3ff', [0, 1.4, .01]], [ball(.2, 1, .9, 1, 6, 5), '#4a9ad8', [0, 1.46, -.05]]];
  for (const k of [-1, 1]) { const a = new THREE.CylinderGeometry(.055, .045, .56, 5); a.rotateZ(k * .55); a.rotateX(-.35); l.push([a, '#a9ddfa', [k * .33, .84, .08]]); }
  const b = cone(.05, 1, 4); b.rotateX(1.2); l.push([b, '#eefaff', [.46, .72, .55]]); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, g = cone(.09, .3 + .16 * (i % 3), 4); g.rotateZ(-Math.sin(a) * .3); g.rotateX(Math.cos(a) * .3); l.push([g, i % 2 ? '#c4ebff' : '#6fc0f0', [Math.sin(a) * .42, .16, Math.cos(a) * .42]]); }
  return fuse(l);
}
export function bodiesTwo(scene) {
  if (!scene) return { put() {}, clear() {} }; const made = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = new THREE.Vector3(), size = new THREE.Vector3();
  function put(kind, list) { // list: [x, y, z, yaw, size, tilt]
    let o = made.get(kind); if (!o) { if (!list.length) return; o = new THREE.InstancedMesh(kind === 'mask' ? maskShape() : iceShape(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: kind === 'mask' ? '#4a3a28' : '#1c5c92', emissiveIntensity: .8 }), 6); o.name = 'gift-' + kind; o.frustumCulled = false; scene.add(o); made.set(kind, o); }
    const n = min(6, list.length); for (let i = 0; i < n; i++) { const [x, y, z, yaw, s, tilt] = list[i]; o.setMatrixAt(i, m.compose(at.set(x, y, z), q.setFromEuler(e.set(tilt, yaw, 0, 'YXZ')), size.setScalar(max(.01, s)))); } o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true;
  }
  return { put, clear() { for (const o of made.values()) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); o.dispose(); } made.clear(); } };
}
export function lastingTwo(F, { sprites, flats, ground, beast, age, few, family, bodies }) {
  const G = F.gifts || {}, ice = family.frost, own = F.run?.gifts || {}, ink = own.plague ? family.rot : family.bone, figures = [], masks = [];
  for (const d of G.doubles || []) { const y = ground(d), left = max(0, d.end - F.t), k = min(1, left * 5), shake = left < .4 ? .05 * sin(age * 60) : 0; flats.put(FLAT.light, d.x, y, d.z, 1.5, ice[0], .5 * k); sprites.put(SPRITE.soft, d.x, y + .9, d.z, 1.1, ice[0], .28 * k); figures.push([d.x + shake, y, d.z, d.yaw || 0, k, 0]); }
  for (const o of G.imps || []) { const up = ground(o), bite = max(0, 1 - (F.t - (o.bit ?? -9)) * 5), y = up + 1.15 + .1 * sin(age * 4 + o.x) - .2 * bite, k = min(1, (o.end - F.t) * 3), x = o.x + sin(o.yaw) * .3 * bite, z = o.z + cos(o.yaw) * .3 * bite; sprites.put(SPRITE.soft, x, y, z, .7, ink[0], .3 * k); flats.put(FLAT.light, o.x, up, o.z, .7, ink[0], .3 * k); masks.push([x, y, z, o.yaw, k * 1.15, .5 * bite]); }
  bodies.put('ice', figures); bodies.put('mask', masks);
  let n = few ? 6 : 12; for (const e of F.enemies) if (e.sear && e.hp > 0 && n-- > 0) { const h = beast(e)?.h || 1, y = ground(e); for (let i = 0; i < 2; i++) { const a = age * 2 + i * 3.1 + (e.index || 0); sprites.put(SPRITE.flame, e.x + sin(a) * .3, y + h * (.55 + .2 * i), e.z + cos(a) * .3, .3, '#ffb43a', .85); } }
}
