// YOUR MIRROR IMAGE. Every dodge leaves a breath of glass where you stood. A dodge at the last moment leaves all of you: your clothes, your weapon, the very pose you had.
// The blade goes into that image; it cracks, and breaks into pieces of itself. Nothing is made for it but one drawing of pieces: the image is your own body, held still
// (the same meshes and paints on a copy of your bones), so it is always exactly as you look now.
import { GLASS } from './table.js';
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
const V = () => new T.Vector3(), { min, max, sin, cos, floor, hypot } = Math, soft = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
const vert = `#include <common>
#include <skinning_pars_vertex>
attribute vec3 mid; attribute float seed; uniform float t, foot; uniform vec3 push, from; varying vec3 vN, vP; varying vec2 vT; varying float vS, vH;
mat3 spin(vec3 a, float r){ float c = cos(r), s = sin(r), k = 1. - c; return mat3(c + a.x*a.x*k, a.x*a.y*k + a.z*s, a.x*a.z*k - a.y*s, a.x*a.y*k - a.z*s, c + a.y*a.y*k, a.y*a.z*k + a.x*s, a.x*a.z*k + a.y*s, a.y*a.z*k - a.x*s, c + a.z*a.z*k); }
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position + normalize(objectNormal) * .006;
  #include <skinning_vertex>
  vec3 c = mid; { vec4 q = bindMatrix * vec4(mid, 1.), r = vec4(0.); r += boneMatX * q * skinWeight.x; r += boneMatY * q * skinWeight.y; r += boneMatZ * q * skinWeight.z; r += boneMatW * q * skinWeight.w; c = (bindMatrixInverse * r).xyz; }
  float a = seed * 57., b = seed * 131.; vec3 rnd = vec3(sin(a), sin(b) * .8 + .35, cos(a * 1.7)); vec3 out_ = normalize(c - from + vec3(0., .001, 0.)); float near = exp(-length(c - from) * 1.1);
  float start = max(0., t - (1. - near) * .07); vec3 v = push * (.5 + 1.5 * near) + out_ * (1.1 + 1.6 * near) + rnd * .9; float drag = (1. - exp(-start * 2.4)) / 2.4;
  vec3 p = c + v * drag - vec3(0., 3.1 * start * start, 0.); p.y = max(p.y, foot + .03);
  mat3 R = spin(normalize(rnd + vec3(.01)), start * (4. + 9. * fract(seed * 7.3))); vec3 w = p + R * (transformed - c) * (1. - .25 * smoothstep(.5, 1.2, start));
  vT = uv; vN = R * normalize(objectNormal); vP = w; vS = seed; vH = w.y - foot; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const frag = `uniform float k, t, whole; uniform sampler2D map; varying vec3 vN, vP; varying vec2 vT; varying float vS, vH;
void main(){
  vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), s = normalize(vN), v = normalize(cameraPosition - vP); if (dot(n, v) < 0.) n = -n; if (dot(s, v) < 0.) s = -s; n = normalize(mix(n, s, whole)); float rim = pow(1. - clamp(dot(n, v), 0., 1.), 1.8);
  vec3 r = reflect(-v, n); float sky = smoothstep(-.2, .9, r.y), glint = pow(max(0., sin(r.x * 5. + r.y * 3. + vS * 40.)), 14.);
  vec3 c = mix(vec3(.30, .50, .66), vec3(.86, .97, 1.), sky) + vec3(1., .97, .88) * glint * 1.1 + vec3(.6, .95, 1.) * rim * .7;
  c = mix(texture2D(map, vT).rgb * (.5 + .9 * sky) + glint + rim * vec3(.35, .55, .6), c, whole * .75 + .15); // a piece of glass with a piece of you in it
  float a = clamp(mix(.22 + .75 * rim, .20 + .85 * rim, whole) + glint + .72 * (1. - whole), 0., 1.) * k; gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * .9); }`;
// a body cut into pieces: every corner knows the middle of its piece
function cut(geo, count = 90) {
  const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, at = i => (I ? I.getX(i) : i), tri = n / 3, mids = []; let low = 1e9, high = -1e9;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); low = min(low, y); high = max(high, y); }
  const seeds = []; for (let i = 0; i < count; i++) { const j = at(floor(((i * .61803) % 1) * tri) * 3); seeds.push([P.getX(j), P.getY(j), P.getZ(j), 0, 0, 0, 0]); }
  const own = new Uint8Array(tri); for (let i = 0; i < tri; i++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const j = at(i * 3 + k); x += P.getX(j) / 3; y += P.getY(j) / 3; z += P.getZ(j) / 3; } let b = 0, d = 1e9; for (let s = 0; s < count; s++) { const q = seeds[s], e = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (e < d) { d = e; b = s; } } own[i] = b; const q = seeds[b]; q[3] += x; q[4] += y; q[5] += z; q[6]++; }
  const g = new T.BufferGeometry(), mid = new Float32Array(n * 3), seed = new Float32Array(n); for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) { const A = geo.attributes[k]; if (!A) continue; const s = A.itemSize, o = new (k === 'skinIndex' ? Uint16Array : Float32Array)(n * s); for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) o[i * s + c] = A.getComponent(at(i), c); g.setAttribute(k, new T.BufferAttribute(o, s)); }
  for (let i = 0; i < n; i++) { const q = seeds[own[i / 3 | 0]]; mid[i * 3] = q[3] / q[6]; mid[i * 3 + 1] = q[4] / q[6]; mid[i * 3 + 2] = q[5] / q[6]; seed[i] = (own[i / 3 | 0] * .7548) % 1; }
  g.setAttribute('mid', new T.BufferAttribute(mid, 3)); g.setAttribute('seed', new T.BufferAttribute(seed, 1)); return g;
}
// Light comes out of it: the shadow of the boss does not fall on it. Only while it is drawn, because look.js hides a body of a new kind until its paint is ready.
const bright = m => { let was = false; m.onBeforeRender = () => { was = m.receiveShadow; m.receiveShadow = false; }; m.onAfterRender = () => { m.receiveShadow = was; }; };
export function createMirror({ scene, you }) {
  const group = new T.Group(); group.name = 'duel-mirror'; group.visible = false; scene.add(group); const one = new T.Matrix4(), bones = [], parts = new Map(), things = [], stand = V();
  const glass = new T.ShaderMaterial({ uniforms: { map: { value: null }, t: { value: 0 }, k: { value: 0 }, foot: { value: 0 }, whole: { value: 1 }, push: { value: V() }, from: { value: V() } }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, toneMapped: false });
  const ghosts = GLASS.ghosts.map(() => ({ bones: [], sk: null, mesh: null, mat: null, t: 9 })); let run = -1; /* seconds since you left */
  let skeleton = null, of = null, shards = null, cutOf = null, state = '', age = 0, kind = '';
  function skin(src, mat = src.material) { const m = new T.SkinnedMesh(src.geometry, mat); m.bindMode = T.DetachedBindMode; m.bind(skeleton, new T.Matrix4()); m.frustumCulled = false; m.boundingSphere = new T.Sphere(V(), 1e3); m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; bright(m); m.matrixAutoUpdate = false; group.add(m); return m; }
  function make() { // the first time, and when you are somebody else
    if (!you.skeleton || !you.model || !you.away?.geometry) return false;
    if (of !== you.skeleton) { clear(); of = you.skeleton; bones.length = 0; for (let i = 0; i < of.bones.length; i++) { const b = new T.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; bones.push(b); } skeleton = new T.Skeleton(bones, of.boneInverses); }
    if (cutOf !== you.away.geometry) { cutOf = you.away.geometry; const g = cut(cutOf); if (shards) { shards.geometry.dispose(); shards.geometry = g; } else { shards = skin({ geometry: g, castShadow: false, receiveShadow: false }, glass); shards.renderOrder = 6; shards.name = 'duel-shards'; } shards.skeleton = skeleton; }
    glass.uniforms.map.value = you.away.material.map;
    for (const g of ghosts) if (!g.mesh || g.mesh.geometry !== shards.geometry || g.of !== of) { g.mesh?.removeFromParent(); g.sk?.dispose(); g.mat ||= glass.clone(); g.of = of; g.bones = of.bones.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }); g.sk = new T.Skeleton(g.bones, of.boneInverses); const m = g.mesh = new T.SkinnedMesh(shards.geometry, g.mat); m.bindMode = T.DetachedBindMode; m.bind(g.sk, new T.Matrix4()); m.frustumCulled = m.visible = false; m.matrixAutoUpdate = false; m.renderOrder = 5; m.name = 'duel-ghost'; g.mat.uniforms.whole.value = 1; g.mat.uniforms.t.value = 0; g.mat.uniforms.map.value = glass.uniforms.map.value; group.add(m); }
    return true;
  }
  function clear() { for (const m of parts.values()) m.removeFromParent(); parts.clear(); for (const m of things) m.removeFromParent(); things.length = 0; for (const g of ghosts) { g.mesh?.removeFromParent(); g.sk?.dispose(); g.mesh = g.sk = null; } if (shards) { shards.removeFromParent(); shards.geometry.dispose(); shards = null; cutOf = null; } skeleton?.dispose(); }
  const seen = o => { for (let q = o; q && q !== you.root; q = q.parent) if (!q.visible) return false; return true; };
  // hold: as you stand now, in the last picture
  function hold() {
    if (!make()) return false; for (let i = 0; i < bones.length; i++) bones[i].matrixWorld.copy(of.bones[i].matrixWorld); skeleton.update(); let n = 0; for (const m of parts.values()) m.visible = false;
    you.model.traverse(o => {
      if (!o.isMesh || o.userData.line || o.name === 'veil' || o.material?.transparent && o.material.blending !== T.NormalBlending || !seen(o) || o === you.away) return;
      if (o.isSkinnedMesh) { if (o.skeleton !== of) return; let m = parts.get(o); if (!m) parts.set(o, m = skin(o)); m.geometry = o.geometry; m.material = o.material; m.visible = true; m.layers.mask = o.layers.mask; return; }
      let m = things[n++]; if (!m) { m = new T.Mesh(o.geometry, o.material); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.castShadow = true; bright(m); things.push(m); group.add(m); } m.geometry = o.geometry; m.material = o.material; m.matrix.copy(o.matrixWorld); m.matrixWorld.copy(o.matrixWorld); m.visible = true; m.layers.mask = o.layers.mask; m.morphTargetInfluences = o.morphTargetInfluences?.slice(); m.morphTargetDictionary = o.morphTargetDictionary;
    });
    for (let i = n; i < things.length; i++) things[i].visible = false; stand.copy(you.root.position); glass.uniforms.foot.value = stand.y; return true;
  }
  const solid = on => { for (const m of parts.values()) m.visible = m.visible && on; if (!on) for (const m of things) m.visible = false; };
  return {
    at: stand, get on() { return !!state; }, get kind() { return kind; }, warm: make,
    // trace: a breath of glass, gone at once. whole: all of you, standing there
    leave(whole) { if (!hold()) return; kind = whole ? 'whole' : 'trace'; state = 'stand'; age = 0; run = 0; for (const g of ghosts) g.t = 9; group.visible = true; if (!whole) solid(false); glass.uniforms.whole.value = 1; glass.uniforms.t.value = 0; },
    // the blade is in it. at: where; dir: which way it goes
    strike(at, dir) { if (!state) return false; kind = 'whole'; state = 'crack'; age = 0; for (const m of parts.values()) m.visible = false; /* now it is glass */ glass.uniforms.from.value.copy(at); glass.uniforms.push.value.copy(dir).multiplyScalar(2.1); return true; },
    frame(dt, slow = 1) {
      if (run >= 0) { const was = run; run += dt; let on = false; ghosts.forEach((g, i) => { if (!g.mesh) return; const at = GLASS.ghosts[i]; if (was < at && run >= at) { for (let j = 0; j < g.bones.length; j++) g.bones[j].matrixWorld.copy(of.bones[j].matrixWorld); g.sk.update(); g.mat.uniforms.foot.value = you.root.position.y; g.t = 0; } else g.t += dt; const k = g.t < GLASS.fade ? (.62 - .08 * i) * (1 - soft(g.t / GLASS.fade)) : 0; g.mat.uniforms.k.value = k; g.mesh.visible = k > .01; on ||= k > .01; }); if (run > 1) run = -1; }
      if (!state) { group.visible = run >= 0; return; } age += dt * (state === 'break' ? (age < .15 ? 1.7 : slow) : 1); /* it bursts, and then it hangs there */ const u = glass.uniforms;
      if (state === 'stand') { if (kind === 'trace') { u.k.value = .62 * (1 - soft(age / .34)); if (age > .34) state = ''; } else { u.k.value = .5 + .2 * sin(age * 30); if (age > .6) { state = 'break'; age = 0; solid(false); u.push.value.set(0, 0, 0); u.from.value.copy(stand).setY(stand.y + 1); } } }
      else if (state === 'crack') { u.k.value = 1; if (age > GLASS.hold) { state = 'break'; age = 0; solid(false); u.whole.value = 0; } }
      else { u.t.value = age; u.k.value = 1 - soft((age - .55) / .75); if (age > 1.3) state = ''; }
      if (shards) shards.visible = u.k.value > .01; group.visible = !!state || run >= 0;
    },
    stop() { state = ''; run = -1; group.visible = false; }, dispose() { clear(); group.removeFromParent(); glass.dispose(); for (const g of ghosts) g.mat?.dispose(); },
  };
}
