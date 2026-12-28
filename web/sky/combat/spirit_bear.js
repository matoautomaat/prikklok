// The bear of 40 Bear heart: a figure of warm light that rises behind you, more than twice your height, and strikes with you.
// Our own animal, made of round shapes and tufts of fur when the page needs it: no file to load. One body with eight joints: two things
// to draw (first where it is, then its light, so that you never look through one arm at another). It is thin where you and your
// enemy stand in the picture (two windows), so it hides neither them nor a mark on the ground.
//   const B = createSpirit(scene, { low })     B.step(dt, at { x, y, z, yaw }, { on, act, roar, big: its size, 1 })     B.look(camera, foe | null, k)
// Also for a friend (echo/mates_show.js). Nothing here touches a fight.
import { paint } from './own_paint.js';
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, min, max, PI, exp, abs, sqrt, hypot } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const noise = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// joints: [name, parent, x, y, z] in metres, your feet at 0, it looks along +z, its left is +x
const JOINTS = [['hips', -1, 0, 1.35, -.5], ['chest', 0, 0, .55, .05], ['head', 1, 0, 1.22, .32], ['jaw', 2, 0, .02, .3], ['arm_l', 1, .8, .74, .1], ['fore_l', 4, 0, -.86, 0], ['arm_r', 1, -.8, .74, .1], ['fore_r', 6, 0, -.86, 0]];
// round shapes: joint, middle, half sizes, [dark..light 0..1], how it shines by itself, tufts of fur, which way they lie (x y z)
const FUR = [
  [0, 0, .02, 0, .66, .66, .55, .25, 0, 16, 0, -1, -.1], [1, 0, .25, .06, .84, .7, .62, .45, 0, 26, 0, -1, -.15], [1, 0, .72, -.12, .86, .4, .52, .7, 0, 26, 0, -.55, -.9], [1, 0, .9, .16, .5, .42, .44, .6, 0, 14, 0, -.7, -.6],
  [2, 0, .24, .14, .47, .42, .46, .7, 0, 16, 0, -.3, -1], [2, 0, .1, .58, .23, .19, .34, .95, 0, 0], [2, 0, .2, .9, .1, .075, .07, 0, 0, 0], [2, .33, .06, .12, .2, .27, .24, .55, 0, 9, .5, -.8, -.5], [2, -.33, .06, .12, .2, .27, .24, .55, 0, 9, -.5, -.8, -.5],
  [2, .37, .62, .02, .2, .21, .1, .85, 0, 0], [2, -.37, .62, .02, .2, .21, .1, .85, 0, 0], [2, .37, .61, .09, .11, .12, .05, .05, 0, 0], [2, -.37, .61, .09, .11, .12, .05, .05, 0, 0],
  [2, .19, .33, .53, .075, .055, .05, 1, 1, 0], [2, -.19, .33, .53, .075, .055, .05, 1, 1, 0], [3, 0, -.06, .26, .19, .08, .3, .7, 0, 0], [3, 0, .02, .26, .12, .03, .2, 0, 0, 0],
  ...[4, 6].flatMap(j => [[j, 0, -.04, 0, .37, .36, .38, .7, 0, 13, 0, -.8, -.4], [j, 0, -.5, 0, .27, .5, .29, .45, 0, 13, 0, -1, -.2]]),
  ...[5, 7].flatMap(j => [[j, 0, -.35, .03, .24, .52, .26, .5, 0, 15, 0, -1, -.35], [j, 0, -.86, .12, .3, .22, .35, .85, 0, 5, 0, -.3, -.9]]),
];
const CLAWS = [5, 7].flatMap(j => [-.21, -.07, .07, .21].map(x => [j, x, -.95, .4 - abs(x) * .3]));
let shared = null, users = 0;
function shape() {
  const pos = [], nor = [], fur = [], own = [], idx = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), d = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3();
  const at = JOINTS.map(([, p, x, y, z]) => new T.Vector3(x, y, z)); JOINTS.forEach(([, p], i) => { if (p >= 0) at[i].add(at[p]); });
  const vert = (j, p, m, u, v, tone, shine) => { pos.push(p.x + at[j].x, p.y + at[j].y, p.z + at[j].z); nor.push(m.x, m.y, m.z); fur.push(u, v, tone, shine); own.push(j); return pos.length / 3 - 1; };
  let seed = 1; for (const [j, x, y, z, rx, ry, rz, tone, shine, few, lx, ly, lz] of FUR) {
    const tufts = Math.round((few || 0) * 2.4);
    const w = rx > .3 ? 14 : 8, h = rx > .3 ? 10 : 6, from = pos.length / 3;
    for (let r = 0; r <= h; r++) for (let q = 0; q <= w; q++) { const s = q / w * 2 * PI, t = r / h * PI; n.set(sin(t) * sin(s), cos(t), sin(t) * cos(s)); a.set(x + n.x * rx, y + n.y * ry, z + n.z * rz); n.set(n.x / rx, n.y / ry, n.z / rz).normalize(); vert(j, a, n, q / w * Math.round((rx + rz) * 13), a.y, tone, shine); }
    for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) { const i = from + r * (w + 1) + q, k = i + w + 1; idx.push(i, k, i + 1, i + 1, k, k + 1); }
    for (let i = 0; i < tufts; i++) { // a tuft: three blades' worth of cone that lies with the hair and makes the outline ragged
      const t = Math.acos(1 - 2 * (i + .5) / tufts), s = (i * 2.399 + j) % (2 * PI), turn = s / (2 * PI) * Math.round((rx + rz) * 13); n.set(sin(t) * sin(s), cos(t), sin(t) * cos(s)); a.set(x + n.x * rx * .95, y + n.y * ry * .95, z + n.z * rz * .95);
      d.set(lx, ly, lz).addScaledVector(n, .5).normalize(); const long = (.17 + .15 * noise(seed++)) * (rx > .3 ? 1.1 : .75), wide = .085 * (rx > .3 ? 1.15 : .7); X.crossVectors(d, n); if (X.lengthSq() < .01) X.set(1, 0, 0); X.normalize(); Y.crossVectors(d, X);
      const base = [0, 1, 2, 3].map(q => { const v = q * PI / 2; b.copy(a).addScaledVector(X, cos(v) * wide).addScaledVector(Y, sin(v) * wide); return vert(j, b, n, turn, a.y, tone, 0); }); // lit as the body under it: you only see a tuft where it breaks the outline
      b.copy(a).addScaledVector(d, long); const tip = vert(j, b, n, turn, a.y - long, tone, 0); for (let q = 0; q < 4; q++) idx.push(base[q], base[(q + 1) % 4], tip);
    }
  }
  for (const [j, x, y, z] of CLAWS) { // a claw: bent forward and down, of nearly white light
    let last = null; for (let r = 0; r <= 3; r++) { const u = r / 3, w = .055 * (1 - u) + .004, ring = []; for (let q = 0; q < 5; q++) { const v = q / 5 * 2 * PI; n.set(cos(v), sin(v) * .8, sin(v) * .6).normalize(); a.set(x + cos(v) * w, y + sin(v) * w - u * u * .24, z + u * .34); ring.push(vert(j, a, n, 0, a.y, 1, .8)); } if (last) for (let q = 0; q < 5; q++) { const k = (q + 1) % 5; idx.push(last[q], last[k], ring[q], last[k], ring[k], ring[q]); } last = ring; }
  }
  const g = new T.BufferGeometry(), m = own.length, si = new Uint8Array(m * 4), sw = new Float32Array(m * 4); own.forEach((j, i) => { si[i * 4] = j; sw[i * 4] = 1; });
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('fur', new T.Float32BufferAttribute(fur, 4)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); g.setIndex(idx);
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 2, 0), 5); return { g, at };
}
const VERT = `
#include <common>
#include <skinning_pars_vertex>
attribute vec4 fur; varying vec3 vN, vW; varying vec4 vF, vC; varying float vT;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); vF = fur; vT = skinIndex.x < 1.5 ? 1. : 0.; gl_Position = vC = projectionMatrix * viewMatrix * w; }`;
const FRAG = `
uniform float k, time, foot, size, thin, airy, clear; uniform vec4 me, foe; varying vec3 vN, vW; varying vec4 vF, vC; varying float vT;
float r1(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.54); }
float hair(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(r1(i), r1(i + vec2(1., 0.)), f.x), mix(r1(i + vec2(0., 1.)), r1(i + 1.), f.x), f.y); }
float window(vec4 o, vec2 p){ return o.z <= 0. ? 0. : 1. - smoothstep(.55, 1.15, length((p - o.xy) / o.zw)); }
void main(){
  vec3 N = normalize(vN), E = cameraPosition - vW; float far = length(E); E /= far;
  float edge = 1. - abs(dot(N, E)), f = edge * edge * (.35 + .65 * edge), h = hair(vec2(vF.x * 1.3, vF.y * 1.5 + time * .1)), g = hair(vec2(vF.x * 2.6 + 7., vF.y * 2.6));
  float line = smoothstep(.44, .72, h * .6 + g * .42), up = clamp((vW.y - foot) / (3.7 * size), 0., 1.); // strokes of a brush, long with the hair
  vec3 deep = vec3(.075, .016, .004), warm = vec3(.5, .125, .01), gold = vec3(1., .52, .1), pale = vec3(1., .86, .5);
  vec3 body = mix(deep, warm, clamp(vF.z * .3 + .62 * line + .22 * N.y, 0., 1.));
  float cover = .6 + .1 * line + .2 * f, glow = f * (.75 + .45 * line) + .13 * line * vF.z;
  vec3 light = mix(gold, pale, f) * glow; if (vF.w > .5) { light = pale * (1.1 + .25 * sin(time * 3.)); cover = .9; body = gold; } else light += gold * vF.w;
  cover *= 1. - vT * airy; light *= 1. - .75 * vT * airy; // its trunk is hardly there once it has risen: others may stand behind it
  float a = k * smoothstep(.27, .56, up + (h - .5) * .16) * smoothstep(.9, 2.2, far); // below it is only loose strokes: it rises out of the air
  vec2 p = vC.xy / vC.w; a *= (1. - clear * window(foe, p)) * (1. - .62 * window(me, p)) * thin;
  gl_FragColor = vec4(body * cover + light, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, min(1., cover * a));
}`;
// Its paint on its own: what lays its outline down first, and its light. Also for a film that makes it ready during the fight (finale_40.js)
const inks = uniforms => { const skin = new T.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), own = paint(skin); return { skin, own, first: new T.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: 'void main(){ gl_FragColor = vec4(0.); }', transparent: true, depthWrite: true, colorWrite: false }) }; };
export function bearPaints() { const g = new T.BufferGeometry(), A = { position: 3, normal: 3, fur: 4, skinIndex: 4, skinWeight: 4 }, { first, skin } = inks({}); for (const k in A) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A[k] * 3), A[k])); return [first, skin].map(m => new T.SkinnedMesh(g, m)); }
export function createSpirit(scene, { low = false } = {}) {
  shared ||= shape(); users++;
  const uniforms = { k: { value: 0 }, time: { value: 0 }, foot: { value: 0 }, size: { value: 1 }, thin: { value: 1 }, airy: { value: 0 }, clear: { value: .84 }, me: { value: new T.Vector4() }, foe: { value: new T.Vector4() } };
  const { skin, own, first } = inks(uniforms);
  const root = new T.Group(), J = JOINTS.map(([name, , x, y, z]) => { const b = new T.Bone(); b.name = 'bear_' + name; b.position.set(x, y, z); return b; }), by = {}; JOINTS.forEach(([name, p], i) => { by[name] = J[i]; (p < 0 ? root : J[p]).add(J[i]); });
  const bones = new T.Skeleton(J, shared.at.map(v => new T.Matrix4().makeTranslation(-v.x, -v.y, -v.z))), none = new T.Matrix4();
  const parts = [first, skin].map((m, i) => { const o = new T.SkinnedMesh(shared.g, m); o.name = i ? 'spirit-bear' : 'spirit-bear-first'; o.bindMode = T.DetachedBindMode; o.bind(bones, none); o.frustumCulled = false; o.boundingSphere = new T.Sphere(); o.renderOrder = 8 + i * .1; o.userData.first = true; o.visible = false; scene.add(o); return o; });
  root.name = 'spirit-bear-joints'; scene.add(root);
  const now = { al: [-.5, .5, -.8], ar: [-.5, .5, -.8], lean: 0, twist: 0, nod: 0, look: 0, jaw: 0 }, P = { x: 0, y: 0, z: 0 }, q = new T.Vector3(), w = new T.Vector3(); let size = 0, on = false, t = 0, blow = null, side = 1, sink = 0;
  const to = (o, k, v, s) => { o[k] += (v - o[k]) * s; };
  function step(dt, at, { on: want = false, act = null, roar = 0, big = 1 } = {}) {
    t += dt; if (want) { on = true; sink = 0; } else if (on) { sink += dt; if (sink > .42) on = false; }
    if (want) size += (big * (1 + .1 * roar) - size) * (1 - exp(-dt * 11)); else size = max(0, on ? size * (1 - smooth(sink / .42) * min(1, dt * 22)) : 0);
    const seen = on && size > .03; if (!seen) { size = 0; blow = null; uniforms.k.value = uniforms.airy.value = 0; for (const o of parts) o.visible = false; return false; }
    // where: a step behind you. It grows out of your breast and goes back into it.
    P.x = at.x; P.y = at.y; P.z = at.z; const s = size, B = 1.15 * (1 - min(1, s / big)); root.position.set(at.x, at.y + B, at.z); root.rotation.y = at.yaw || 0; root.scale.setScalar(s);
    const swing = act?.kind === 'swing' ? act : null, c = swing ? max(.06, swing.contact) : 1, u = swing ? swing.t / c : 0; if (swing && blow !== swing) { blow = swing; side = swing.combo % 2 ? 1 : -1; } if (!swing) blow = null;
    const both = swing?.combo >= 3, lift = swing ? smooth(u / .55) * (1 - smooth((u - .6) / .4)) : 0, hit = swing ? smooth((u - .6) / .42) * (1 - smooth((swing.t - c - .16) / .24)) : 0, fast = 1 - exp(-dt * (swing ? 34 : 9)), slow = 1 - exp(-dt * 7), air = sin(t * 2.1);
    for (const [k, m] of [['al', 1], ['ar', -1]]) { // [forward, out, elbow]
      const mine = both || m === side, l = mine ? lift : 0, h = mine ? hit : 0, o = now[k], rest = 1 - max(l, h), r = roar * rest;
      to(o, 0, -.42 * rest + .05 * air * rest - 2.55 * l - 1.12 * h - .75 * r + (mine ? 0 : .3 * hit), fast); to(o, 1, .56 * rest + .04 * air + .62 * l - (both ? .12 : .5) * h + .85 * r, fast); to(o, 2, -.95 * rest - .75 * l - .12 * h - .5 * r, fast);
    }
    const turn = both ? 0 : side; to(now, 'twist', turn * (.42 * lift - .55 * hit), fast); to(now, 'lean', -.16 * lift + (both ? .5 : .34) * hit - .3 * roar, fast); to(now, 'nod', -.6 * roar + .22 * hit - .12 * lift - now.lean * .5, slow * 1.6); to(now, 'jaw', max(.62 * roar, .4 * hit, .05 + .04 * air), fast);
    to(now, 'look', swing ? turn * (.75 * lift + .2 * hit) : .95 * sin(t * .62 + .9) + (roar ? .5 * sin(t * 9) * roar : 0), slow);
    by.hips.position.y = 1.35 + .03 * air; by.hips.rotation.set(now.lean * .5, now.twist * .5, 0); by.chest.rotation.set(now.lean * .6, now.twist * .7, 0); by.chest.scale.set(1 + .018 * air, 1 + .012 * air, 1 + .03 * air); by.head.rotation.set(now.nod, now.look, now.look * -.12); by.jaw.rotation.x = now.jaw;
    by.arm_l.rotation.set(now.al[0], 0, now.al[1]); by.fore_l.rotation.x = now.al[2]; by.arm_r.rotation.set(now.ar[0], 0, -now.ar[1]); by.fore_r.rotation.x = now.ar[2];
    root.updateMatrixWorld(true); uniforms.k.value = want ? min(1, s * 1.1) : min(1, s * 1.6); uniforms.time.value = t; uniforms.airy.value += (.68 * (1 - roar) - uniforms.airy.value) * (1 - exp(-dt * 4)); uniforms.foot.value = at.y + B; uniforms.size.value = s; for (const o of parts) o.visible = true; return true;
  }
  function spot(camera, out, x, y, z, tall, broad, limit) { // an oval in the picture
    q.set(x, y + tall * .5, z).project(camera); w.set(x, y + tall, z).project(camera); if (q.z > 1) return out.set(0, 0, 0, 0); const r = abs(w.y - q.y); out.set(q.x, q.y, min(limit, max(.05, r * broad / tall * 2 / camera.aspect) * 1.25), min(limit, r * 1.3 + .02)); }
  return {
    step, get on() { return on; }, joints: by, parts,
    paw(out, s) { return by[s > 0 ? 'fore_l' : 'fore_r'].localToWorld(out.set(0, -.95, .5)); },
    look(camera, foe = null, k = 1) { uniforms.thin.value = k; if (!on) return; spot(camera, uniforms.me.value, P.x, P.y, P.z, 1.8, .55, .6); uniforms.clear.value = foe?.tall > 3 ? .42 : .84; if (foe) spot(camera, uniforms.foe.value, foe.x, foe.y, foe.z, min(3.2, foe.tall * 1.15), clamp(foe.broad * 1.2, .5, 1.5), foe.tall > 3 ? .3 : .75); else uniforms.foe.value.set(0, 0, 0, 0); },
    clear() { on = false; size = 0; blow = null; for (const o of parts) o.visible = false; },
    colour: ramp => own.set(ramp), // whose bear it is: own_colour.js
    dispose() { for (const o of parts) o.removeFromParent(); root.removeFromParent(); bones.dispose(); skin.dispose(); first.dispose(); if (!--users) { shared.g.dispose(); shared = null; } },
  };
}
