// THE FLOOR THAT BREAKS. Where its heaviest blow comes down the stone tears open, and light stands in the cracks: bright at first, then a slow glow that stays until the act is over.
// One thin mesh for all of them, one draw. Only to look at: it never hurts and you walk over it as before.
//   K.open(x, z, yaw, act)   K.close()   K.update(dt)
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, min, max } = Math, MOST = 4, COLOR = [0x2ce6cf, 0x1fa8ff, 0xff7a12];
// one broken place, round the middle, the longest tear straight on (+z): strips that turn a little at every step, thinner and thinner, with side arms
function shape(rand) {
  const P = [], A = [], strip = (x, z, a, l, w, from, depth) => {
    const n = max(3, Math.round(l / .30)), pts = [[x, z, a]], a0 = a, side = rand() < .5 ? 1 : -1; for (let i = 1; i <= n; i++) { a = a0 + (i % 2 ? side : -side) * (.25 + rand() * .5); const k = l / n * (.55 + rand() * .9); x += sin(a) * k; z += cos(a) * k; pts.push([x, z, a]); }
    for (let i = 0; i < n; i++) { const [x0, z0, a0] = pts[i], [x1, z1, a1] = pts[i + 1], w0 = w * (1 - i / n) ** .6, w1 = w * (1 - (i + 1) / n) ** .6, u0 = from + l * i / n, u1 = from + l * (i + 1) / n, L = (x, z, a, w, s) => [x + cos(a) * w * s, z - sin(a) * w * s];
      const q = [[...L(x0, z0, a0, w0, -1), -1, u0], [...L(x0, z0, a0, w0, 1), 1, u0], [...L(x1, z1, a1, w1, 1), 1, u1], [...L(x1, z1, a1, w1, -1), -1, u1]]; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(q[k][0], 0, q[k][1]); A.push(q[k][2], q[k][3]); }
      if (depth && i > 0 && i < n - 1 && rand() < .5) strip(x1, z1, a1 + (rand() < .5 ? -1 : 1) * (.6 + rand() * .7), l * (.22 + rand() * .22), w1 * .7, u1, depth - 1); } };
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832 + (rand() - .5) * .35, l = i === 0 ? 3.9 : 1.5 + rand() * 1.5; strip(sin(a) * .12, cos(a) * .12, a, l, i === 0 ? .24 : .15 + rand() * .06, .1, 1); } return { P, A };
}
export function createCracks(G, level, disc) {
  let s = 4711; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647, P = [], A = [], W = []; for (let k = 0; k < MOST; k++) { const q = shape(rand); P.push(...q.P); A.push(...q.A); for (let i = 0; i < q.P.length / 3; i++) W.push(k); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('a', new T.Float32BufferAttribute(A, 2)); g.setAttribute('w', new T.Float32BufferAttribute(W, 1));
  const at = Array.from({ length: MOST }, () => new T.Vector4(0, 0, 0, 99)), col = Array.from({ length: MOST }, () => new T.Color(COLOR[0])), U = { ...G.uniforms, at: { value: at }, col: { value: col }, over: { value: 0 }, disc: { value: new T.Vector4(...disc) }, t: { value: 0 } };
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: U,
    vertexShader: `attribute vec2 a; attribute float w; uniform vec4 at[${MOST}]; uniform vec3 col[${MOST}]; varying vec2 vA; varying vec3 vC, vW; varying float vT; void main(){ int i = int(w + .5); vec4 q = at[i]; float s = sin(q.z), c = cos(q.z); vW = vec3(q.x + position.x * c + position.z * s, ${(level + .012).toFixed(4)}, q.y - position.x * s + position.z * c); vA = a; vT = q.w; vC = col[i]; gl_Position = q.w > 90. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: `${G.pars}\nuniform float over, t; uniform vec4 disc; varying vec2 vA; varying vec3 vC, vW; varying float vT; void main(){ float open = 1. - smoothstep(vT * 16., vT * 16. + .5, vA.y), e = abs(vA.x), core = smoothstep(.40, .26, e), halo = smoothstep(1., .5, e), hot = exp(-vT * 1.7), pulse = .82 + .18 * sin(t * 1.9 - vA.y * 1.6);
      float a = open * (halo * (.34 + .3 * hot) + (1. - .5 * halo) * smoothstep(.62, .5, e)) * (1. - over) * smoothstep(disc.z, disc.z - .6, distance(vW.xz, disc.xy)); if (a < .01) discard; vec3 c = mix(mix(vec3(.02, .04, .07), vC, smoothstep(.44, .62, e)), mix(vC * 1.25, vec3(1.3), max(hot * .9, smoothstep(.2, .0, e) * .6)) * pulse, core); gl_FragColor = vec4(skFog(c, vW), a * .96); ${G.end} }` });
  const mesh = new T.Mesh(g, m); mesh.name = 'court cracks'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 2; mesh.visible = false; let next = 0, going = false;
  return { mesh, open(x, z, yaw, act = 1) { if (going) { going = false; U.over.value = 0; for (const q of at) q.w = 99; } const i = next++ % MOST; at[i].set(x, z, yaw, 0); col[i].set(COLOR[min(2, max(0, act - 1))]); mesh.visible = true; }, close() { if (mesh.visible) going = true; },
    update(dt) { if (!mesh.visible) return; U.t.value += dt; for (const q of at) if (q.w < 80) q.w = min(80, q.w + dt); if (going && (U.over.value += dt / .8) >= 1) { going = false; U.over.value = 0; mesh.visible = false; for (const q of at) q.w = 99; } },
    dispose() { g.dispose(); m.dispose(); } };
}
