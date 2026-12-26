// Coral Beach, the second look: a pier into the sea with a roof at its end, pennants, two stalls with straw roofs, a low fence with bushes, the rack beside the tower,
// and the big evening sun. Wood and cloth go into the two drawings of build.js; only the sun is one more, and only in the evening.
//   pierWood(M, q)  pierCloth(M, q)   q: { g, COL, spot }        const E = createEve(w)   E.update(dt, sky) -> how much evening it is, 0..1   E.dir where the sun stands
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { FENCES, PIER, RESCUE, STALLS } from '../../places/skerry_beach.js';
const { PI, sin, cos, min, max } = Math, TAU = PI * 2, soft = (a, b, v) => { v = max(0, min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

const tri = (a, b, c) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); q.setIndex([0, 1, 2]); q.computeVertexNormals(); q.setIndex([0, 1, 2, 0, 2, 1]); return q; };
export function pierWood(M, { g, COL, spot }) {
  const P = PIER, y = P.y, long = P.z1 - P.z0, n = Math.round(long / .55), step = long / n;
  for (let i = 0; i < n; i++) M.box(i % 3 ? COL.plank : COL.pale, P.x, y - .06, P.z0 + (i + .5) * step, P.hx * 2, .12, step - .05);
  { const l = P.z0 - P.ramp, a = g(P.x, P.ramp), k = 5; for (let i = 0; i < k; i++) { const u = (i + .5) / k; M.box(i % 2 ? COL.plank : COL.pale, P.x, a + (y - a) * u - .05, P.ramp + l * u, P.hx * 2, .1, l / k - .04, { rx: -Math.atan2(y - a, l) }); } }
  const e = P.end; for (let i = 0; i < 9; i++) M.box(i % 3 ? COL.pale : COL.plank, P.x - e + (i + .5) * e * 2 / 9, y - .05, P.z1 + e, e * 2 / 9 - .04, .12, e * 2);
  for (let z = P.z0 + .6; z < P.z1; z += 3) for (const s of [-1, 1]) M.beam(COL.trunk, [P.x + s * (P.hx - .05), -2.2, z], [P.x + s * (P.hx - .05), y + .28, z], .11);
  for (const s of [-1, 1]) for (const d of [.2, e * 2 - .2]) { M.beam(COL.trunk, [P.x + s * (e - .2), -2.4, P.z1 + d], [P.x + s * (e - .2), y + 2.5, P.z1 + d], .10); }
  for (const [x, z, yaw] of STALLS) { const S = spot(M, x, g(x, z), z, yaw); for (const a of [-1.3, 1.3]) for (const d of [-.7, .7]) S.beam(COL.trunk, [a, -.2, d], [a, 2.3, d], .06); for (let i = 0; i < 6; i++) S.box(i % 2 ? COL.plank : COL.pale, -1.1 + i * .44, .5, .7, .42, 1.0, .07); S.box(COL.wood, 0, 1.04, .62, 2.8, .08, .55); }
  for (const [x0, z0, x1, z1] of FENCES) { const l = Math.hypot(x1 - x0, z1 - z0), k = Math.round(l / 1.1); for (let i = 0; i <= k; i++) { const x = x0 + (x1 - x0) * i / k, z = z0 + (z1 - z0) * i / k; M.beam(COL.pale, [x, g(x, z) - .1, z], [x, g(x, z) + .62, z], .05); } for (const h of [.28, .5]) M.beam(COL.pale, [x0, g(x0, z0) + h, z0], [x1, g(x1, z1) + h, z1], .035); }
  { const [x, z, yaw] = RESCUE, S = spot(M, x, g(x, z), z, yaw); for (const a of [-.7, .7]) S.beam(COL.white, [a, -.2, 0], [a, 1.5, 0], .05); S.beam(COL.white, [-.8, 1.3, 0], [.8, 1.3, 0], .05); }
}
export function pierCloth(M, { g, COL, spot }) {
  const P = PIER, e = P.end, top = P.y + 2.5, cz = P.z1 + e, roof = (x, y, z, r, h, c1, c2, n = 8, yaw = 0) => { for (let i = 0; i < n; i++) { const f = k => [x + sin(yaw + (i + k) / n * TAU) * r, y, z + cos(yaw + (i + k) / n * TAU) * r]; M.put(tri([x, y + h, z], f(0), f(1)), i % 2 ? c1 : c2, 0, 0, 0); } };
  roof(P.x, top, cz, e * 1.5, 1.2, COL.teal, COL.white, 8, PI / 8); M.ball(COL.yellow, P.x, top + 1.25, cz, .13);
  STALLS.forEach(([x, z, yaw]) => { const y = g(x, z); roof(x, y + 2.15, z, 2.15, 1.15, 0xe2bd6c, 0xd2a955, 10, yaw); roof(x, y + 2.75, z, 1.25, .75, 0xeccb80, 0xdcb563, 10, yaw + .3); });
}
export function pierSmall(M, { g, COL, spot }) {
  const P = PIER, e = P.end, top = P.y + 2.5;
  // pennants, red and blue, along the pier and up to its roof
  for (const s of [-1, 1]) { const x = P.x + s * (P.hx - .05), a = [x, P.y + 1.7, P.z0 + .6], b = [P.x + s * (e - .2), top - .1, P.z1 + .2], n = 15; M.beam(COL.white, [x, P.y, P.z0 + .6], a, .04); let last = a; for (let i = 1; i <= n; i++) { const u = i / n, q = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 1.4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; M.beam(COL.white, last, q, .010); const m = [0, 1, 2].map(j => (last[j] + q[j]) / 2); M.put(tri([last[0], last[1] + (q[1] - last[1]) * .2, last[2] + (q[2] - last[2]) * .2], [q[0], q[1], q[2] - (q[2] - last[2]) * .2], [m[0] + s * .05, m[1] - .36, m[2]]), i % 2 ? COL.red : COL.blue, 0, 0, 0); last = q; } }
  // fruit and coconuts under the straw roofs
  STALLS.forEach(([x, z, yaw], k) => { const y = g(x, z); const S = spot(M, x, y, z, yaw); for (let i = 0; i < 7; i++) S.ball(k ? [COL.orange, COL.yellow, COL.red][i % 3] : [0x6fae4a, COL.coconut][i % 2], -1.05 + i * .35, 1.2, .62 + .08 * sin(i * 2), .13); S.box(k ? COL.teal : COL.pink, 0, .78, .75, 2.5, .22, .03); });
  // bushes at the fence
  for (const [x0, z0, x1, z1] of FENCES) for (let i = 0; i < 5; i++) { const u = (i + .5) / 5, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u - .55, r = .42 + .12 * sin(i * 2.3 + x0); M.ball(i % 2 ? COL.leaf : COL.leaf2, x, g(x, z) + r * .5, z, [r * 1.25, r * .85, r]); if (i % 2) M.ball(COL.pink, x + .15, g(x, z) + r * 1.15, z + .2, .08); }
  { const [x, z, yaw] = RESCUE, S = spot(M, x, g(x, z), z, yaw); for (let i = 0; i < 3; i++) { S.ball(i % 2 ? COL.yellow : COL.red, -.48 + i * .48, .85, .1, [.13, .45, .08]); S.box(i % 2 ? COL.red : COL.yellow, -.48 + i * .48, .85, .1, .28, .09, .17); } for (const a of [-1.3, 1.3]) { S.beam(COL.white, [a, -.2, 0], [a, 2.1, 0], .03); S.box(COL.yellow, a + .28, 1.94, 0, .54, .17, .02); S.box(COL.red, a + .28, 1.77, 0, .54, .17, .02); } }
}

// ---- the evening sun: huge, orange, low over the sea, and slowly it goes down into it
const FROM = .545, TILL = .745; // of the day (rules/clock.js: the evening is .54 to .75)
export function createEve(w) {
  const dir = new THREE.Vector2(-.34, .94).normalize(), U = { uK: { value: 0 } }, geo = new THREE.PlaneGeometry(2, 2), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec2 q; varying vec3 v; void main() { q = position.xy; vec4 p = modelMatrix * vec4(position, 1.0); v = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'uniform float uK; varying vec2 q; varying vec3 v; void main() { vec3 e = normalize(v - cameraPosition); float r = length(q) * 3.0, disc = 1.0 - smoothstep(0.97, 1.0, r), air = pow(max(0.0, 1.0 - r / 3.0), 1.7); float up = smoothstep(-0.040, -0.026, e.y); vec3 c = mix(vec3(1.0, 0.36, 0.16), vec3(1.0, 0.80, 0.36), clamp(q.y * 1.5 + 0.55, 0.0, 1.0)); c = mix(vec3(1.0, 0.56, 0.30), c, disc); gl_FragColor = vec4(c, (max(disc, air * 0.75)) * up * uK); if (gl_FragColor.a < 0.004) discard; }' });
  const sun = new THREE.Mesh(geo, m); sun.name = 'beach-sun'; sun.renderOrder = -1; sun.frustumCulled = false; sun.visible = false; w.scene.add(sun); let k = 0;
  return {
    dir, sun, get k() { return k; },
    update(dt, sky, me) {
      const h = sky?.hour ?? 0, wet = /rain|storm|mist/.test(sky?.weather || ''), want = wet ? 0 : soft(FROM, FROM + .035, h) * (1 - soft(TILL - .03, TILL, h)), near = 1 - soft(70, 100, Math.hypot(me.x + 60, me.z - 58)); k += (want * near - k) * min(1, dt * 1.5); sun.visible = k > .01; if (!sun.visible) return k = max(0, k); U.uK.value = k;
      const c = w.camera.position, far = 260, el = .13 - .19 * soft(FROM, TILL, h); sun.position.set(c.x + dir.x * far, c.y + el * far, c.z + dir.y * far); sun.scale.setScalar(far * .105 * 3); sun.lookAt(c.x, sun.position.y, c.z); return k;
    },
    dispose() { sun.removeFromParent(); geo.dispose(); m.dispose(); },
  };
}
