// The bird of 9 Phoenix Dive: for as long as you fly you ARE this bird. A real body, no loose flames: breast, neck and head with a crest, two wings of two parts
// that beat and fold, and long tail feathers. Our own animal, made of round shapes and feathers when the page needs it: no file to load, one thing to draw.
// It is solid; only the edges of its feathers burn away, and at the end the whole bird does. About 3 metres from tip to tip.
//   const B = createPhoenix(scene)     B.step(dt, at { x, y, z, yaw }, { age, left, gone, fore })     B.clear()     B.dispose()
//   age: seconds since you left the ground; left: seconds until the strike; gone: 0, or 0..1 after it. B.tip(out, side), B.tail(out): where sparks come from.
// Also for a friend (echo/mates_show.js). Nothing here touches a fight.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, min, max, PI, exp, abs, sqrt } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const noise = n => { const x = sin(n * 91.3 + 4.1) * 43758.5453; return x - Math.floor(x); };
export const RISE = .37, DIVE = .22, SPAN = 3; // seconds up, seconds down (rt_magic.js), metres
// joints: [name, parent, x, y, z] in metres from the middle of the body; it looks along +z, its left is +x
const JOINTS = [['body', -1, 0, 0, 0], ['head', 0, 0, .16, .46], ['in_l', 0, .15, .1, .14], ['out_l', 2, .6, .02, .04], ['in_r', 0, -.15, .1, .14], ['out_r', 4, -.6, .02, .04], ['tail', 0, 0, .03, -.46]];
let shared = null, users = 0;
function shape() {
  const pos = [], nor = [], own = [], look = [], sway = [], idx = [], at = JOINTS.map(([, , x, y, z]) => new T.Vector3(x, y, z)), V = (x, y, z) => new T.Vector3(x, y, z), n = V(), a = V(), side = V(); JOINTS.forEach(([, p], i) => { if (p >= 0) at[i].add(at[p]); });
  // look: across -1..1, along 0..1, how golden, how much its edge burns. sway: how far it streams, its own number
  const vert = (j, p, m, u, v, gold, burn, s = 0, seed = 0) => { pos.push(p.x + at[j].x, p.y + at[j].y, p.z + at[j].z); nor.push(m.x, m.y, m.z); look.push(u, v, gold, burn); sway.push(s, seed); own.push(j); return own.length - 1; };
  const round = (j, x, y, z, rx, ry, rz, gold, burn = 0, point = 0) => { // point: how much it narrows forward
    const w = 10, h = 8, from = own.length; for (let r = 0; r <= h; r++) for (let q = 0; q <= w; q++) { const s = q / w * 2 * PI, t = r / h * PI, k = 1 - point * (.5 + .5 * cos(t)); n.set(sin(t) * cos(s), sin(t) * sin(s), cos(t)); a.set(x + n.x * rx * k, y + n.y * ry * k, z + n.z * rz); n.set(n.x / rx, n.y / ry, n.z / rz).normalize(); vert(j, a, n, 0, .5 - .5 * n.y, gold, burn); }
    for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) { const i = from + r * (w + 1) + q, k = i + w + 1; idx.push(i, k, i + 1, i + 1, k, k + 1); }
  };
  let seed = 1; const feather = (j, x, y, z, dx, dy, dz, long, wide, gold, burn, stream = 0, bend = .06, up = V(0, 1, 0)) => { // a leaf with a quill: narrow at the root, widest at two thirds
    const d = V(dx, dy, dz).normalize(); side.crossVectors(up, d).normalize(); const f = V(0, 0, 0).crossVectors(d, side).normalize(), rows = 6, from = own.length, id = seed++;
    for (let r = 0; r <= rows; r++) for (let q = -1; q <= 1; q++) { const v = r / rows, w = wide * (.28 + .72 * sin(min(1, v * 1.35) * PI / 2)) * (v > .72 ? sqrt(max(0, 1 - ((v - .72) / .3) ** 2)) : 1); a.set(x, y, z).addScaledVector(d, long * v).addScaledVector(side, q * w).addScaledVector(f, -bend * long * v * v - abs(q) * w * .22); n.copy(f).addScaledVector(side, q * .45).normalize(); vert(j, a, n, q, v, gold, burn, stream * v * v, id); }
    for (let r = 0; r < rows; r++) for (let q = 0; q < 2; q++) { const i = from + r * 3 + q; idx.push(i, i + 1, i + 3, i + 1, i + 4, i + 3); }
  };
  round(0, 0, 0, .02, .2, .21, .5, .3, .0, .25); round(0, 0, -.05, .24, .165, .17, .25, .75); // back, and a golden breast
  round(0, 0, .11, .42, .11, .12, .17, .5); round(1, 0, .05, .02, .085, .09, .16, .5); round(1, 0, .12, .16, .1, .1, .125, .4); // neck, head
  round(1, 0, .1, .31, .042, .04, .115, 1.4, 0, .9); round(1, 0, .078, .28, .03, .025, .08, 1.1, 0, .8); for (const s of [1, -1]) round(1, s * .083, .145, .195, .02, .026, .028, 2); // beak, eyes
  for (let i = 0; i < 5; i++) feather(1, (i - 2) * .025, .2, .12 - i % 2 * .03, (i - 2) * .2, .75 - abs(i - 2) * .08, -.85, .34 - abs(i - 2) * .035, .035, .8 + .1 * (i % 2), .7, .05, -.1, V(0, .8, .6)); // crest
  for (let i = 0; i < 6; i++) feather(0, (i - 2.5) * .06, .13 - abs(i - 2.5) * .03, .1 - i % 2 * .12, (i - 2.5) * .12, .1, -1, .4, .085, .15 + .1 * (i % 2), .25); // on its back
  for (let i = 0; i < 9; i++) { const h = i / 9 * 2 * PI + .35, s = sin(h), c = cos(h); feather(0, s * .1, .1 + c * .09, .44, s * .45, c * .4, -1, .27, .06, .35 + .2 * (i % 2), .25, 0, .1, V(s, c, .2)); } // a collar
  for (const [m, i0, o0] of [[1, 2, 3], [-1, 4, 5]]) { // wings: an arm, the long feathers, and a row of short ones that covers their roots
    round(i0, m * .3, .01, .03, .34, .045, .075, .2); round(o0, m * .17, 0, .02, .22, .032, .05, .35);
    for (let i = 0; i < 7; i++) { const u = i / 6; feather(i0, m * (.02 + .58 * u), -.012 * i, -.01, m * (.06 + .16 * u), 0, -1, .5 + .1 * u, .078, .3 + .15 * u, .75, .015); }
    for (let i = 0; i < 6; i++) { const u = i / 5; feather(i0, m * (.05 + .55 * u), .035, .03, m * .12, .02, -1, .24, .07, .05 + .1 * (i % 2), .15); }
    for (let i = 0; i < 9; i++) { const u = i / 8, w = .32 + 1.18 * u; feather(o0, m * (.03 + .3 * u), .012 * i, .02 - .01 * i, m * sin(w), .03 * u, -cos(w), .56 + .33 * sin(u * 2.3), .066, .5 + .3 * u, 1, .03); }
    for (let i = 0; i < 5; i++) { const u = i / 4, w = .3 + 1 * u; feather(o0, m * (.03 + .27 * u), .04, .03, m * sin(w), .02, -cos(w), .26, .055, .2 + .1 * (i % 2), .2); }
  }
  for (let i = 0; i < 7; i++) { const s = i - 3, l = [.75, 1.05, 1.35, 1.6, 1.35, 1.05, .75][i]; feather(6, s * .035, -.012 * abs(s), 0, s * .105, .02, -1, l, .075 + .02 * (i % 2), .3 + .22 * (i % 2), 1, .16, .05); } // the train
  const g = new T.BufferGeometry(), m = own.length, si = new Uint8Array(m * 4), sw = new Float32Array(m * 4); own.forEach((j, i) => { si[i * 4] = j; sw[i * 4] = 1; });
  for (const [k, l, s] of [['position', pos, 3], ['normal', nor, 3], ['plume', look, 4], ['sway', sway, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(l, s)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); g.setIndex(idx); g.boundingSphere = new T.Sphere(new T.Vector3(), 3); return { g, at };
}
const VERT = `
#include <common>
#include <skinning_pars_vertex>
attribute vec4 plume; attribute vec2 sway; uniform float time, fore; varying vec3 vN, vW; varying vec4 vL; varying float vS;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  transformed.x += sin(time * 13. - plume.y * 4.5 + sway.y) * sway.x; transformed.y += cos(time * 11. - plume.y * 4. + sway.y * 2.) * sway.x * .8;
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); vL = plume; vS = sway.y; vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v;
  vec4 n = projectionMatrix * vec4(v.xyz * max(.3, 1. - fore / length(v.xyz)), 1.); gl_Position.z = n.z / n.w * gl_Position.w; }`; // fore: so many metres nearer than it is, only for what hides what: it flies into the breast of a giant
const FRAG = `
uniform float time, gone; varying vec3 vN, vW; varying vec4 vL; varying float vS;
float r1(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.54); }
float soft(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(r1(i), r1(i + vec2(1., 0.)), f.x), mix(r1(i + vec2(0., 1.)), r1(i + 1.), f.x), f.y); }
void main(){
  vec3 N = normalize(vN), E = normalize(cameraPosition - vW); if (dot(N, E) < 0.) N = -N;
  float n = soft(vec2(vL.x * 2.2 + vS * 3.7, vL.y * 5. - time * 5.)) * .65 + soft(vec2(vL.x * 5. + vS, vL.y * 11. - time * 9.)) * .35; // runs from the root to the tip
  float out_ = max(smoothstep(.45, 1.05, abs(vL.x)), smoothstep(.62, 1.02, vL.y)) * vL.w, eaten = out_ * .8 + gone * 1.25 - .02;
  float left = n - eaten; if (left < 0.) discard;
  float light = .5 + .5 * dot(N, normalize(vec3(.35, .85, .25))); light = mix(.62, 1.08, smoothstep(.3, .62, light)); // two clear steps, as everybody else here is painted
  float gold = clamp(vL.z + (vL.y - .45) * .75 * step(.01, vL.w), 0., 1.);
  vec3 deep = vec3(.42, .012, .012), red = vec3(.88, .075, .012), orange = vec3(1., .33, .02), yellow = vec3(1., .78, .2), hot = vec3(1., .97, .78);
  vec3 c = gold < .35 ? mix(deep, red, gold / .35) : gold < .68 ? mix(red, orange, (gold - .35) / .33) : mix(orange, yellow, (gold - .68) / .32); c *= light;
  if (vL.w > .01) c = mix(c, deep, .55 * (1. - smoothstep(.03, .12, abs(vL.x))) * (1. - vL.y)); // the quill
  c = mix(c, hot, (1. - smoothstep(0., .13, left)) * smoothstep(.02, .3, eaten)); // a glowing rim where it burns
  float rim = pow(1. - abs(dot(N, E)), 3.); c += orange * rim * .5; if (vL.z > 1.7) c = hot; 
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;
export function createPhoenix(scene) {
  shared ||= shape(); users++;
  const uniforms = { time: { value: 0 }, gone: { value: 0 }, fore: { value: 0 } }, paint = new T.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide, toneMapped: false });
  const root = new T.Group(), J = JOINTS.map(([name, , x, y, z]) => { const b = new T.Bone(); b.name = 'phoenix_' + name; b.position.set(x, y, z); b.rotation.order = 'YXZ'; return b; }), by = {}; JOINTS.forEach(([name, p], i) => { by[name] = J[i]; (p < 0 ? root : J[p]).add(J[i]); });
  const bones = new T.Skeleton(J, shared.at.map(v => new T.Matrix4().makeTranslation(-v.x, -v.y, -v.z))), mesh = new T.SkinnedMesh(shared.g, paint);
  mesh.name = 'spirit-phoenix'; mesh.bindMode = T.DetachedBindMode; mesh.bind(bones, new T.Matrix4()); mesh.frustumCulled = false; mesh.boundingSphere = new T.Sphere(); mesh.userData.first = true; mesh.visible = false; scene.add(mesh); root.name = 'spirit-phoenix-joints'; root.rotation.order = 'YXZ'; scene.add(root);
  let time = 0;
  function step(dt, at, { age = 0, left = 1, gone = 0, fore = 0 } = {}) {
    time += dt; const down = smooth((DIVE + .07 - left) / .1), up = 1 - down, big = mix(.3, 1, smooth(age / .13)), beat = age < .1 ? 1.05 : mix(1.05, -.62, smooth((age - .1) / .13)) + .8 * smooth((age - .25) / .12); // wings up, one great beat, and level again
    const open = gone > 0 ? smooth(gone / .4) : 0, fold = down * (1 - open), flap = mix(beat * up + .12 * down, .75, open);
    root.position.set(at.x, at.y + .95 + .5 * open, at.z); root.rotation.set(mix(mix(-.72, 1.22, down), -.95, open), at.yaw || 0, 0); root.scale.setScalar(.82 * big * (1 + .15 * open));
    for (const [s, m] of [['l', 1], ['r', -1]]) { by['in_' + s].rotation.set(0, m * mix(.02 + .22 * max(0, -flap), 1.12, fold), m * flap * .8); by['out_' + s].rotation.set(0, m * mix(.05, .42, fold), m * (flap * .55 + .12 * up)); }
    by.head.rotation.set(mix(.35, -.12, down) - .3 * open, 0, 0); by.tail.rotation.set(mix(.42, .05, down) + .2 * open, 0, 0); root.updateMatrixWorld(true);
    uniforms.time.value = time; uniforms.gone.value = gone; uniforms.fore.value = fore; mesh.visible = gone < 1;
  }
  return { step, mesh, joints: by, get on() { return mesh.visible; },
    tip: (out, s) => by[s > 0 ? 'out_l' : 'out_r'].localToWorld(out.set(s * .85, 0, -.3)), tail: out => by.tail.localToWorld(out.set(0, 0, -1)),
    clear() { mesh.visible = false; }, dispose() { mesh.removeFromParent(); root.removeFromParent(); bones.dispose(); paint.dispose(); if (!--users) { shared.g.dispose(); shared = null; } } };
}
