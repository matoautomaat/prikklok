// WOLKENTUIN: small things that all of life uses, each kind in one stroke: soft shadows under feet, hearts, butterflies.
// (The song with the crystal that stood here is gone: nobody is caught any more. A friend comes along at its own home.)
//   charms(w, nav) -> the same one for everybody in this world: { join(), heart(), hearts(), flit(), update(dt, id), dispose() }
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { TAU, clamp, createNav, ease } from './nav.js';
import { BY_ID, FAMILIES } from './rules/species.js';

// ------------------------------------------------------------------ small things that everybody uses
const made = new WeakMap(), none = { update() {}, join: () => 0, flit: () => -1, hearts() {}, heart() {}, dispose() {} };
export function charms(w, nav) {
  if (!w?.scene?.add || !w.look?.toon) return none; let c = made.get(w); if (!c) made.set(w, c = make(w, nav, () => made.delete(w))); c.users++; return c;
}
const HEART = () => { const s = new THREE.Shape(); s.moveTo(0, -0.95); s.bezierCurveTo(-0.5, -0.5, -1.05, -0.12, -1.0, 0.38); s.bezierCurveTo(-0.95, 0.95, -0.25, 1.05, 0, 0.45); s.bezierCurveTo(0.25, 1.05, 0.95, 0.95, 1.0, 0.38); s.bezierCurveTo(1.05, -0.12, 0.5, -0.5, 0, -0.95); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 3, curveSegments: 9 }).translate(0, 0, -0.15); };
function make(w, nav, gone) {
  const U = w.look.U, scene = w.scene, own = [], keep = o => { own.push(o); return o; }, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const many = (g, m, n, name) => { const o = new THREE.InstancedMesh(g, m, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.name = name; o.count = 0; o.visible = false; scene.add(o); return o; };
  // ---- soft shadows: feet that touch the grass
  const SN = 40, sg = keep(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), dark = new THREE.InstancedBufferAttribute(new Float32Array(SN), 1).setUsage(THREE.DynamicDrawUsage); sg.setAttribute('dark', dark);
  const shade = many(sg, keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { fogNear: U.fogNear, fogFar: U.fogFar },
    vertexShader: 'attribute float dark; varying vec2 q; varying float d, k; void main() { q = position.xz; k = dark; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.0); d = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float fogNear, fogFar; varying vec2 q; varying float d, k; void main() { float r = length(q); if (r > 1.0) discard; gl_FragColor = vec4(0.09, 0.12, 0.2, k * smoothstep(1.0, 0.2, r) * (1.0 - smoothstep(fogNear, fogFar, d)));\n#include <colorspace_fragment>\n}' })), SN, 'feet'); shade.renderOrder = 1;
  function feet() {
    let n = 0; if (nav) for (let i = 0; i < nav.bodies.length && n < SN; i++) { const b = nav.bodies[i], o = b.o; if (!o || !o.B || o.shown < 0.02) continue; const up = b.y - b.base, k = o.shown * clamp(1 - up * 0.28); if (k < 0.02) continue; const s = b.r * (1.25 + up * 0.12); m4.compose(p3.set(b.x, b.base + 0.035, b.z), q4.setFromEuler(e3.set(-(up > 0.1 ? 0 : b.pitch), b.yaw, 0)), s3.set(s * 0.86, 1, s * 1.12)); shade.setMatrixAt(n, m4); dark.array[n++] = 0.42 * k; }
    shade.count = n; shade.visible = n > 0; if (n) { shade.instanceMatrix.needsUpdate = true; dark.needsUpdate = true; }
  }
  // ---- hearts
  const HN = 30, H = Array.from({ length: HN }, () => ({ t: 9, T: 1, x: 0, y: 0, z: 0, a: 0, r: 0, s: 0, up: 0 })), love = many(keep(HEART()), w.look.toon({ kind: 'plain', color: '#f2647c', glow: 0.55, rim: 0.5 }), HN, 'hearts'); let hn = 0, hot = 0;
  function heart(x, y, z, o = {}) { const h = H[hn++ % HN]; h.t = -(o.wait || 0); h.T = o.T || 1.25; h.x = x; h.y = y; h.z = z; h.a = o.a ?? Math.random() * TAU; h.r = o.r ?? 0.25; h.s = o.s || 0.075; h.up = o.up || 0.75; hot = 3; }
  const hearts = (x, y, z, n = 5, r = 0.3, s = 0.075) => { for (let i = 0; i < n; i++) heart(x, y, z, { wait: i * 0.13, a: i / n * TAU * 1.6, r: r * (0.7 + Math.random() * 0.6), s: s * (0.8 + Math.random() * 0.5), up: 0.6 + Math.random() * 0.4 }); };
  function rise(dt) {
    if (hot <= 0) { love.visible = false; return; } hot -= dt; let n = 0; const e = w.camera?.matrixWorld?.elements, yaw = e ? Math.atan2(e[8], e[10]) : 0;
    for (const h of H) { if (h.t > h.T) continue; h.t += dt; if (h.t < 0) { hot = Math.max(hot, 1.5); continue; } const u = h.t / h.T; if (u >= 1) continue; const s = h.s * Math.min(1, u * 6) * (u < 0.18 ? 1.25 - u : 1) * (u > 0.72 ? (1 - u) / 0.28 : 1), a = h.a + u * 1.4, r = h.r * (0.5 + 0.6 * u); m4.compose(p3.set(h.x + Math.sin(a) * r, h.y + h.up * (1 - (1 - u) ** 2), h.z + Math.cos(a) * r), q4.setFromEuler(e3.set(0, yaw + Math.sin(h.t * 5 + h.a) * 0.45, Math.sin(h.t * 4 + h.a) * 0.18)), s3.setScalar(Math.max(0.0001, s))); love.setMatrixAt(n++, m4); }
    love.count = n; love.visible = n > 0; love.instanceMatrix.needsUpdate = true;
  }
  // ---- butterflies to run after: one wing, drawn twice
  const FN = 6, F = Array.from({ length: FN }, () => ({ on: false, k: 0, x: 0, y: 0, z: 0, yaw: 0, t: 0 })), fg = keep(new THREE.BufferGeometry()), rz = new THREE.Matrix4();
  { const pos = [], col = [], up = []; for (const [x, z, c] of [[0, 0.2, 0.3], [1, 0.62, 1], [0.95, -0.02, 0.95], [0, -0.14, 0.3], [0.66, -0.6, 0.8]]) { pos.push(x, 0, z); up.push(0, 1, 0); col.push(c, c, c); } fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); fg.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]); }
  const wings = many(fg, w.look.toon({ kind: 'plain', color: '#ffd977', vertexColors: true, side: THREE.DoubleSide, glow: 0.3 }), FN * 2, 'flit');
  function flit(i, on, x, y, z) { // -1: give me one. It goes where you say, and flutters away when you let it go
    if (i < 0) { i = F.findIndex(f => !f.on && f.k <= 0); if (i >= 0) { F[i].on = true; F[i].x = NaN; } return i; }
    const f = F[i]; f.on = on; if (on && x !== undefined) { const dx = x - f.x, dz = z - f.z; if (dx * dx + dz * dz > 1e-6) f.yaw = Math.atan2(dx, dz); f.x = x; f.y = y; f.z = z; } return i;
  }
  function flap(dt) {
    let n = 0; for (const f of F) { f.k = clamp(f.k + (f.on ? dt : -dt)); if (f.k <= 0 || f.x !== f.x) continue; if (!f.on) f.y += dt * 1.4; f.t += dt; rz.makeRotationZ(Math.sin(f.t * 21) * 0.95 + 0.25); q4.setFromEuler(e3.set(0, f.yaw, 0));
      for (let m = -1; m < 2; m += 2) { const s = 0.1 * f.k; m4.compose(p3.set(f.x, f.y, f.z), q4, s3.set(s * m, s, s)).multiply(rz); wings.setMatrixAt(n++, m4); } }
    wings.count = n; wings.visible = n > 0; if (n) wings.instanceMatrix.needsUpdate = true;
  }
  let ids = 0, lead = 0, miss = 0;
  const c = { users: 0, join: () => ++ids, heart, hearts, flit,
    update(dt, id = 0) { if (id !== lead) { if (++miss < 5) return; lead = id; } miss = 0; feet(); rise(dt); flap(dt); }, // everybody calls it, it works once a picture
    dispose() { if (--c.users > 0) return; for (const o of [shade, love, wings]) { scene.remove(o); o.dispose(); } for (const o of own) o.dispose(); gone(); } };
  return c;
}
