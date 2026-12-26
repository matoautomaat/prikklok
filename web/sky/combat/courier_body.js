// The Iron Courier of spell 59: an old delivery van that stands up as a machine. One set of rigid parts (art/sky/build_courier.py), one joint each, two things
// to draw. Every part has a place in the van and a place in the figure; in between it goes its own way in its own time (WHEN), from the ground up.
//   const B = createCourier(w, { low });  B.warm(): fetch it and have the paint ready    B.show(state)    B.hide()    B.dispose()
//   state: { x, y, z, yaw, form: 0 van .. 1 figure, size, k: how solid, wheel, lean, bob: as a van; walk: which part of a step, go: how fast 0..1, aim, up: where the
//   cannon points (from yaw), kick: recoil 0..1, stomp 0..1, roar 0..1, heat: how red the eyes, land: 0..1 the first heavy step, pitch, roll: the slope as a van }
// B.at(name, out, x, y, z): where a place of a part is now. No rules and no clock here; a friend's machine (echo/mates_courier.js) is the same one.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { loadPack } from '../look.js';
const { sin, cos, min, max, PI, abs, sqrt, atan2, acos, hypot } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), E = new T.Euler(), rot = (x = 0, y = 0, z = 0, o = 'YXZ') => new T.Quaternion().setFromEuler(E.set(x, y, z, o)), H = PI / 2;

// ---- when: [from, to] on the way 0..1, and the bow it makes: sideways (outward), up, forward
export const WHEN = {
  screen: [0, .3, 0, .9, -.1], cab: [.03, .36, 0, 1.15, -.5], roof: [.1, .44, 0, .9, -.7], side: [.12, .48, .75, .1, -.3], sill: [.1, .42, .6, .05, .2], arch: [.2, .52, .9, .15, -.3], bump: [.06, .34, .35, -.1, .55],
  foot: [.08, .36, .15, 0, .3], shin: [.12, .44, .12, 0, .1], thigh: [.16, .48, .1, 0, 0], wheel_b: [.2, .52, .7, .1, -.3], pelvis: [.18, .5, 0, .1, .5],
  core: [.26, .6, 0, 0, 0], hood: [.3, .66, .45, .5, .6], lantern: [.36, .68, 0, .55, .9], wheel_f: [.4, .74, .85, .3, .1], arm: [.44, .76, .5, 0, 0], fist: [.48, .82, .6, 0, .25], breech: [.48, .8, .6, 0, .2],
  barrel: [.52, .9, .9, .35, .5], back: [.5, .84, .7, .25, -.4], door: [.54, .92, .75, .45, .15], head: [.7, .97, 0, -.1, 0], jaw: [.7, .97, 0, -.1, 0] };
const base = n => WHEN[n] ? n : n.startsWith('wheel') ? n.slice(0, 7) : n.slice(0, -2);
export const CLICKS = [...new Set(Object.values(WHEN).map(w => w[1]))].sort((a, b) => a - b); // a part that arrives, clicks (the sound reads the same list)
// a machine moves with a jerk, runs a little too far and falls into its place
const snap = u => { u = clamp(u); if (u >= 1) return 1; const s = u * u * (3 - 2 * u); return u < .82 ? s / smooth(.82) * 1.045 : 1 + .045 * (1 - (u - .82) / .18) * cos((u - .82) / .18 * PI * 1.5); };

// ---- the van: skin at home and straight (the pack says where), the limbs folded away inside
const lie = rot(H), INSIDE = { pelvis: [0, .87, 1.76, rot()], core: [0, 1.5, .2, lie], head: [0, 1.05, -1.0, rot()], jaw: [0, 1.15, -.9, rot()], barrel: [-1.0, .56, -.02, lie] };
for (const [n, x, y, z] of [['thigh', .4, .86, .95], ['shin', .4, .84, .15], ['foot', .45, .72, -.75], ['arm', .58, 1.62, -.35], ['fist', .55, 1.5, -.95], ['breech', .5, 1.5, -.95]]) for (const s of n === 'fist' ? [1] : n === 'breech' ? [-1] : [1, -1]) INSIDE[n + (n === 'breech' ? '' : s > 0 ? '_l' : '_r')] = [x * s, y, z, lie];
// ---- the figure: what the skin hangs on, where and how it is turned
const ON = {}; const both = (n, on, x, y, z, a, b, c, o) => { for (const s of [1, -1]) { const e = s > 0 ? 'l' : 'r', k = n.startsWith('wheel') ? n + e : n + '_' + e; ON[k] = [on === 'core' ? on : on + '_' + e, V(x * s, y, z), rot(a, b * s, c * s, o)]; } };
both('hood', 'core', .66, .12, .4, H - .12, .42, 0); both('door', 'core', 1.24, .62, .02, 0, 0, .7); both('side', 'core', .98, -.42, -.72, H, -.95, 0); both('wheel_f', 'core', 1.2, .16, -.56, 0, .1, 0);
both('sill', 'shin', .3, -.42, 0, H, 0, 0); both('wheel_b', 'shin', .3, -.3, -.42, 0, 0, 0); both('arch', 'shin', .34, -.3, -.42, -1.1, 0, 0); both('bump', 'foot', -.04, .16, .5, 0, 0, 0);
ON.cab = ['core', V(0, .22, -.62), rot(H, PI, 0)]; ON.roof = ['core', V(0, -.16, -.8), rot(H - .06, PI, 0)]; ON.screen = ['core', V(0, .74, -.56), rot(-.12, PI, 0)]; ON.lantern = ['core', V(0, .04, .5), rot()];
ON.back_l = ['fist_l', V(.3, -.34, 0), rot(0, -H, 0)]; ON.back_r = ['breech', V(-.42, -.28, 0), rot(0, H, 0)];
const THIGH = .82, SHIN = .76, ANKLE = .27, HIP = .42;

let pack = null, made = null;
export const fetchCourier = () => pack ||= loadPack('./assets/courier.pack').then(g => {
  const out = { names: g.scene.userData.names, home: g.scene.userData.home }; g.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry, p = q.getAttribute('position'), f = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { f[i * 3] = p.getX(i) / 8192; f[i * 3 + 1] = p.getY(i) / 8192; f[i * 3 + 2] = p.getZ(i) / 8192; } q.setAttribute('position', new T.BufferAttribute(f, 3)); q.deleteAttribute('uv'); q.setAttribute('skinIndex', q.getAttribute('skinIndex') || q.getAttribute('joints_0')); q.boundingSphere = new T.Sphere(V(0, 2, 0), 6); out[o.name] = q; }); made = out; return out;
}).catch(e => { pack = null; throw e; });

const GLOW_V = `#include <common>
#include <skinning_pars_vertex>
varying vec3 vK, vN, vW;
void main(){
  vK = color.rgb;
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vW = w.xyz; vN = mat3(modelMatrix) * objectNormal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GLOW_F = `uniform float k, heat, lamp, fire; varying vec3 vK, vN, vW;
void main(){
  float d = clamp(dot(normalize(vN), normalize(cameraPosition - vW)), 0., 1.);
  vec3 paper = mix(vec3(.62, .03, .01), vec3(1., .5, .12), clamp(pow(d, 2.2) * (.6 + .6 * fire), 0., 1.));
  vec3 eye = mix(mix(vec3(1., .5, .06), vec3(1., .86, .4), d * d), mix(vec3(1., .03, .02), vec3(1., .45, .3), d * d * d), heat);
  vec3 head = mix(vec3(.75, .72, .6), vec3(1., .97, .82), lamp * (.4 + .6 * d));
  gl_FragColor = vec4(paper * vK.r + eye * vK.g + head * vK.b, 1.);
  #include <colorspace_fragment>
  gl_FragColor.a = k; }`;

export function createCourier(w, { low = false } = {}) {
  const look = w.look, root = new T.Group(); root.name = 'courier'; root.visible = false; w.scene.add(root); let body = null, glow = null, line = null, bones = null, J = [], N = {}, paint = null, shine = null, dead = false, asked = null;
  const van = [], fig = [], inv = [], P = V(), Q = new T.Quaternion(), A = V(), B = V(), M = new T.Matrix4(), one = V(1, 1, 1), at = [], turn = [];
  function build(g) {
    if (dead || body) return; g.names.forEach((n, i) => { N[n] = i; const b = new T.Bone(); b.name = 'courier_' + n; b.matrixAutoUpdate = false; J.push(b); root.add(b); at.push(V()); turn.push(new T.Quaternion()); fig.push([V(), new T.Quaternion()]); const q = INSIDE[n]; van.push(q ? [V(q[0], q[1], q[2]), q[3]] : [V(...g.home[n]), new T.Quaternion()]); });
    bones = new T.Skeleton(J, J.map(() => new T.Matrix4()));
    const own = look?.toon?.({ kind: 'metal', vertexColors: true }) || new T.MeshLambertMaterial({ vertexColors: true }); paint = own.clone(); if (own.sk) { paint.onBeforeCompile = own.onBeforeCompile; paint.customProgramCacheKey = own.customProgramCacheKey; } paint.transparent = true; paint.name = 'courier';
    shine = new T.ShaderMaterial({ uniforms: { k: { value: 1 }, heat: { value: 0 }, lamp: { value: 0 }, fire: { value: 0 } }, vertexShader: GLOW_V, fragmentShader: GLOW_F, vertexColors: true, transparent: true });
    [body, glow] = [[g.body, paint], [g.glow, shine]].map(([q, m]) => { const o = new T.SkinnedMesh(q, m); o.bind(bones, new T.Matrix4()); o.frustumCulled = false; o.boundingSphere = new T.Sphere(V(0, 2, 0), 6); o.castShadow = m === paint; o.userData.first = true; root.add(o); return o; });
    root.traverse(o => { o.userData.first = true; }); body.name = 'courier-body'; glow.name = 'courier-glow'; if (!low && look?.outline) line = look.outline(body, 1.1);
  }
  const API = {
    root, get ready() { return !!body; },
    warm() { asked ||= fetchCourier().then(build).catch(() => { asked = null; }); return asked; },
    show, hide() { root.visible = false; }, at(n, out, x = 0, y = 0, z = 0) { const i = N[n]; if (i === undefined) return out.copy(root.position); return out.set(x, y, z).applyQuaternion(turn[i]).add(at[i]).multiplyScalar(root.scale.x).applyQuaternion(root.quaternion).add(root.position); },
    dispose() { dead = true; root.removeFromParent(); bones?.dispose(); paint?.dispose(); shine?.dispose(); },
  };
  const put = (n, x, y, z, q) => { const f = fig[N[n]]; f[0].set(x, y, z); f[1].copy(q); };
  const hang = (n, on, p, q) => { const f = fig[N[n]], o = fig[N[on]]; f[0].copy(p).applyQuaternion(o[1]).add(o[0]); f[1].copy(o[1]).multiply(q); };
  // two bones from the hip to the ankle, the knee to the front
  function leg(e, s, hx, hy, hz, ax, ay, az, tip, out) {
    A.set(ax - hx, ay - hy, az - hz); const l = min(THIGH + SHIN - .005, max(.35, A.length())), pitch = atan2(A.z, -A.y), side = atan2(A.x, hypot(A.y, A.z)), bend = acos(clamp((THIGH * THIGH + l * l - SHIN * SHIN) / (2 * THIGH * l), -1, 1)), knee = PI - acos(clamp((THIGH * THIGH + SHIN * SHIN - l * l) / (2 * THIGH * SHIN), -1, 1));
    const q = Q.setFromEuler(E.set(-pitch - bend, 0, side, 'ZXY')); put('thigh_' + e, hx, hy, hz, q); P.set(0, -THIGH, 0).applyQuaternion(q); const kx = hx + P.x, ky = hy + P.y, kz = hz + P.z; Q.setFromEuler(E.set(-pitch - bend + knee, 0, side, 'ZXY')); put('shin_' + e, kx, ky, kz, Q); put('foot_' + e, ax, ay - ANKLE, az, Q.setFromEuler(E.set(tip, out * s, 0, 'YXZ')));
  }
  const qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion();
  function figure(s, up) { // up 0..1: how far the legs have pushed it up
    const { walk = 0, go = 0, aim = 0, kick = 0, stomp = 0, roar = 0, land = 0, time = 0 } = s, w = walk * 2 * PI, lift = smooth(stomp < .5 ? stomp * 2 : (1 - stomp) * 6), air = sin(time * 2.2) * (1 - go);
    const sit = .16 + .75 * (1 - up) + .28 * land + .1 * kick + .06 * abs(cos(w)) * go + .1 * roar, hip = THIGH + SHIN + ANKLE - sit + .012 * air, sway = sin(w) * .1 * go + (stomp ? .16 * lift : 0);
    const lean = .06 + .1 * go + .2 * land - .2 * kick - .14 * roar + .1 * (1 - up) - .1 * lift, twist = aim * .55 + .12 * sin(w) * go;
    put('pelvis', sway, hip + .1, -.03 - .07 * kick, qa.setFromEuler(E.set(lean * .3, aim * .25, .05 * sin(w) * go, 'YXZ')));
    qb.setFromEuler(E.set(lean * .7, twist, -.03 * sin(w) * go, 'YXZ')); qc.setFromEuler(E.set(lean, twist, -.05 * sin(w) * go, 'YXZ')); P.set(0, .96, 0).applyQuaternion(qb); put('core', sway + P.x, hip + .24 + P.y, -.03 - .1 * kick + P.z, qc);
    for (const [e, d] of [['l', 1], ['r', -1]]) { const u = w + (d > 0 ? 0 : PI), rise = max(0, cos(u)) * .3 * go + (d > 0 ? lift * .75 : 0), z = -sin(u) * .5 * go * -1 + (d > 0 ? lift * .3 : -.12) - .02; leg(e, d, sway + HIP * d, hip, -.03 - .07 * kick, .56 * d, ANKLE + rise, z, -.35 * max(0, cos(u + .7)) * go * .6, .2); }
    const c = fig[N.core], hold = 1 - roar;
    const hand = (n, x, qx, qy, qz) => { P.set(x, .3, 0).applyQuaternion(c[1]).add(c[0]); put(n, P.x, P.y, P.z, Q.setFromEuler(E.set(qx, qy, qz, 'YXZ'))); };
    // left: a heavy arm that swings along; it opens wide when it roars
    const sl = sin(w) * .4 * go; hand('arm_l', 1.02, -.12 + sl - .35 * roar + .3 * kick, twist, .24 + .75 * roar + .1 * land + .2 * lift); hang('fist_l', 'arm_l', P.set(0, -.76, 0), Q.setFromEuler(E.set(-.62 - .45 * roar - .3 * go, 0, -.1 - .3 * roar, 'YXZ')));
    // right: the cannon, which looks where it will shoot
    const high = clamp(s.up || 0, -.6, 1.1), raise = clamp(s.raise ?? 1); hand('arm_r', -1.02, mix(-.05, -.55, raise) + .5 * kick - .2 * roar, aim * .9, -.24 - .5 * roar); const ar = fig[N.arm_r]; P.set(0, -.76, 0).applyQuaternion(ar[1]).add(ar[0]); put('breech', P.x, P.y, P.z, Q.setFromEuler(E.set(-mix(.35, H + high, raise) * hold - roar * .9, aim, -.35 * roar, 'YXZ')));
    hang('barrel', 'breech', P.set(0, -1.0 + .34 * kick, 0), Q.identity());
    // head: over the breast, and it looks before it turns
    hang('head', 'core', P.set(0, .74, .06), Q.setFromEuler(E.set(-lean * .8 - .3 * roar + (s.nod || 0), (aim - twist) * .8 + (s.look || 0) + .05 * sin(time * 41) * roar, .03 * sin(time * 53) * roar, 'YXZ'))); hang('jaw', 'head', P.set(0, .166, .22), Q.setFromEuler(E.set(.62 * roar + .03, 0, 0)));
    for (const n in ON) hang(n, ON[n][0], ON[n][1], ON[n][2]);
    if (kick) { const l = fig[N.lantern]; l[0].y += .03 * sin(kick * 9); }
  }
  function show(s) {
    if (!body) { API.warm(); return false; }
    const u = clamp(s.form), z = s.size || 1; root.visible = (s.k ?? 1) > .02; root.position.set(s.x, s.y, s.z); root.rotation.set((s.pitch || 0) * (1 - u), s.yaw, (s.roll || 0) * (1 - u), 'YXZ'); root.scale.setScalar(z);
    if (u > 0) figure(s, smooth((u - .3) / .55));
    const spin = s.wheel || 0, dip = s.bob || 0, tip = s.lean || 0;
    for (const n in N) {
      const i = N[n], v = van[i], f = fig[i], o = at[i], q = turn[i]; if (u >= 1) { o.copy(f[0]); q.copy(f[1]); } else {
        const W = WHEN[base(n)], rolls = n.startsWith('wheel'); o.copy(v[0]); q.copy(v[1]);
        if (rolls) { if (n[6] === 'f') q.setFromEuler(E.set(0, s.steer || 0, 0)); Q.setFromAxisAngle(A.set(1, 0, 0), spin); q.multiply(Q); } else { o.y += dip; Q.setFromEuler(E.set(tip, 0, s.tilt || 0)); o.y -= .5; o.applyQuaternion(Q); o.y += .5; q.premultiply(Q); }
        const g = u <= 0 ? 0 : (u - W[0]) / (W[1] - W[0]), k = g <= 0 ? 0 : snap(g); if (k > 0) { const b = sin(clamp(g) * PI), d = v[0].x > .05 ? 1 : v[0].x < -.05 ? -1 : 0; o.lerp(f[0], k); o.x += W[2] * b * d; o.y += W[3] * b; o.z += W[4] * b; q.slerp(f[1], clamp(k, 0, 1)); }
      }
      J[i].matrix.compose(o, q, one); J[i].matrixWorldNeedsUpdate = true;
    }
    const k = s.k ?? 1; paint.opacity = k; paint.depthWrite = true; if (line) line.visible = look.tier !== 'low' && k > .95; shine.uniforms.k.value = k; shine.uniforms.heat.value = clamp(s.heat || 0); shine.uniforms.lamp.value = s.lamp ?? 1; shine.uniforms.fire.value = (s.fire || 0) + .12 * sin((s.time || 0) * 7);
    return root.visible;
  }
  return API;
}
