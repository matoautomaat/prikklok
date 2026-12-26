// The beast of 57, Hound of the Deep: its shape (assets/spell/hound.pack, made by art/sky/spells/hound.py), its stone that glows from within, and how it moves:
// two paws first, then head and shoulders, a roar, a deep breath, the beam, one look at you, and down again. One thing to draw. view_more_hound.js (yours) and
// echo/mates_hound.js (a friend's) both use it. It is fetched the first time somebody asks for one, and only then.
//   const H = createHound(scene)    H.ready    H.pose(n, { x, y, z, yaw, big, aim, dip, look, time })   n: ticks since the button    H.mouth(v)   H.hide()   H.dispose()
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { bytes } from '../fetch.js';
const { sin, cos, min, max, exp, PI } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, span = (n, a, b) => smooth((n - a) / (b - a));
export const TIMES = { crack: 72, paw: 84, second: 96, up: 108, breath: 138, beam: 168, over: 222, look: 228, sink: 240, gone: 276 }; // the same as in the rules: hound.test.mjs
const DEEP = -3.5;

// ------------------------------------------------------------ the pack: 'HND1', length of the words, the words, then rows of small steps
export function readHound(b) {
  if (String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'HND1') throw new Error('hound: not a pack');
  const l = new DataView(b.buffer, b.byteOffset).getUint32(4, true), w = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + l))), n = w.points; let at = 8 + l;
  const small = n => { const o = new Uint8Array(n); let v = 0; for (let i = 0; i < n; i++) o[i] = v = (v + b[at + i]) & 255; at += n; return o; }, large = n => { const o = new Uint16Array(n); let v = 0; for (let i = 0; i < n; i++) o[i] = v = (v + b[at + i] + (b[at + n + i] << 8)) & 65535; at += 2 * n; return o; };
  const P = new Float32Array(n * 3), N = new Int8Array(n * 4), J = new Uint8Array(n * 4), M = new Uint8Array(n * 4);
  for (let a = 0; a < 3; a++) { const q = large(n); for (let i = 0; i < n; i++) P[i * 3 + a] = w.low[a] + q[i] * w.step; }
  const u = small(n), v = small(n); for (let i = 0; i < n; i++) { let x = u[i] / 127.5 - 1, y = v[i] / 127.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); } const k = 127 / Math.hypot(x, y, z); N[i * 4] = x * k; N[i * 4 + 1] = y * k; N[i * 4 + 2] = z * k; }
  for (let a = 0; a < 3; a++) { const q = small(n); for (let i = 0; i < n; i++) J[i * 4 + a] = q[i]; }
  for (let a = 0; a < 4; a++) { const q = small(n); for (let i = 0; i < n; i++) M[i * 4 + a] = q[i]; }
  const I = large(w.index), k = w.stone * w.stone, c = small(k), g = small(k), stone = new Uint8Array(k * 4); for (let i = 0; i < k; i++) { stone[i * 4] = c[i]; stone[i * 4 + 1] = g[i]; stone[i * 4 + 3] = 255; }
  return { P, N, J, M, I, stone, side: w.stone, pivot: w.pivot };
}
let wait = null, made = null; // one shape for you and all your friends
async function fetchHound() {
  let b = new Uint8Array(await bytes(new URL('../assets/spell/hound.pack', import.meta.url).href, { more: { priority: 'low' } }));
  if (b[0] === 0x1f && b[1] === 0x8b) b = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : T.gunzipSync(b);
  const d = readHound(b), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(d.P, 3)); g.setAttribute('normal', new T.BufferAttribute(d.N, 4, true)); g.setAttribute('bones', new T.BufferAttribute(d.J, 4)); g.setAttribute('looks', new T.BufferAttribute(d.M, 4, true)); g.setIndex(new T.BufferAttribute(d.I, 1));
  const t = new T.DataTexture(d.stone, d.side, d.side); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return made = { g, t, pivot: d.pivot };
}
export const askHound = () => wait ||= fetchHound().catch(e => { wait = null; throw e; });

// ------------------------------------------------------------ black stone, with fire in its cracks
const vertexShader = `
attribute vec4 bones; attribute vec4 looks; uniform mat4 B[6]; varying vec3 vR; varying vec3 vS; varying vec3 vN; varying vec3 vP; varying vec4 vL;
void main(){
  mat4 m = B[int(bones.x + .5)] * (1. - bones.z / 255.) + B[int(bones.y + .5)] * (bones.z / 255.);
  vec4 p = m * vec4(position, 1.); vR = position; vS = normal; vL = looks; vP = p.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`;
const fragmentShader = `
uniform sampler2D stone; uniform float time, heat, throat, ground, big; varying vec3 vR; varying vec3 vS; varying vec3 vN; varying vec3 vP; varying vec4 vL;
vec3 fire(float x){ return vec3(1.25, .13, .012) * smoothstep(0., .45, x) + vec3(.5, .55, .03) * smoothstep(.35, .8, x) + vec3(.3, .55, .5) * smoothstep(.75, 1.15, x); }
void main(){
  float up = vP.y - ground; if (up < -.35) discard;
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP), w = abs(vS); w *= w * w; w /= w.x + w.y + w.z + .001;
  float mask = smoothstep(.49, .52, vL.x), kind = floor(vL.w * 3. + .5);
  vec2 s = texture2D(stone, vR.zy * .62).rg * w.x + texture2D(stone, vR.xz * .62 + .3).rg * w.y + texture2D(stone, vR.xy * .62 + .6).rg * w.z;
  float shade = vL.z, face = dot(n, v), rim = pow(1. - clamp(face, 0., 1.), 3.);
  vec3 c = mix(vec3(.007, .006, .008), vec3(.036, .031, .034), s.g * s.g * 1.5); c = mix(c, vec3(.0035, .003, .0055) + .012 * s.g * s.g, mask);   // charcoal; the mask is blacker and smooth
  if (kind == 1.) c = mix(vec3(.02, .016, .018), vec3(.16, .12, .1), shade * s.g);
  float sky = .5 + .5 * n.y, below = clamp(.5 - .6 * n.y, 0., 1.) * exp(-max(up, 0.) / (1.5 * big));
  vec3 lit = c * (sky * .9 + .5 + 1.5 * max(0., dot(n, normalize(vec3(.35, .8, -.25))))) * (.3 + .7 * shade);
  vec3 h = normalize(v + normalize(vec3(.3, .8, -.2))); lit += (mask * .5 + .15) * pow(max(dot(n, h), 0.), 26.) * vec3(.32, .3, .4) * shade;                  // a gleam on the mask
  lit += rim * .5 * (.35 + .65 * sky) * mix(vec3(.24, .1, .075), vec3(.2, .15, .26), clamp(up / (2.6 * big), 0., 1.)) * (.35 + .65 * shade);                         // the edge stays free from the night behind it
  lit += below * (.25 + heat) * vec3(.85, .17, .02) * (.25 + .75 * shade) * (.4 + .6 * s.g);                                                               // lava light from the hole
  float run = .5 + .5 * sin(vR.y * 3.4 - time * 4.2 + s.g * 5. + vR.x * 1.7), low = 1. - clamp(up / (3.1 * big), 0., 1.);
  float open = (1. - smoothstep(.02, .055 + .13 * low + .05 * heat, s.r)) * (1. - mask * .85) * step(kind, .5), warm = (.36 + .3 * low + .22 * run + .4 * heat) * (.45 + .55 * shade);
  lit = mix(lit, fire(warm + .12), open) + fire(.32) * .2 * (1. - smoothstep(0., .3, s.r)) * warm * (1. - mask) * step(kind, .5);
  float seam = (1. - smoothstep(0., .03 , abs(vL.x - .5))) * step(kind, .5) * step(.03, abs(vL.x - .5) + .03); if (vR.y > 1.9 && vR.z > .1 && vL.x < .49 && vL.x > .4) lit += fire(.45 + .3 * run + heat * .3) * smoothstep(.4, .49, vL.x) * .8; // where the mask begins
  if (kind == 0.) lit += fire(vL.y * (.35 + throat)) * smoothstep(.1, .8, vL.y * (.4 + throat));
  if (kind == 1.) lit += fire(vL.y * (.7 + .5 * heat)) * vL.y;
  if (kind == 2.) lit = mix(fire(.62 + .35 * heat), vec3(1.5, 1.25, .75), smoothstep(.35, .9, vL.x)) * 1.25;
  if (kind == 3.) lit = mix(vec3(.09, .05, .04), fire(.55 + .5 * throat), smoothstep(.35, 1., vL.y)) + vec3(.5, .1, .01) * throat * .6;
  lit = mix(fire(.75 + .2 * run), lit, smoothstep(-.05, .16 + .12 * s.g, up / big));                                                                       // wet with lava where it leaves the floor
  gl_FragColor = vec4(lit, 1.);
  #include <colorspace_fragment>
}`;

// The light that goes down: one dark sheet over the finished world, under the hound and all that glows. Always right before the lens, however it moves.
export function createNight(scene) {
  const u = { k: { value: 0 } }, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform float k; varying vec2 vU; void main(){ float o = dot(vU, vU); gl_FragColor = vec4(vec3(.012, .001, .003) + vec3(.02, .002, .0) * max(0., -vU.y), k * min(.86, .5 + .2 * o)); }' }));
  mesh.name = 'spell-night'; mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; mesh.userData.first = true; scene.add(mesh);
  return { set(k) { u.k.value = k; mesh.visible = k > .01; }, dispose() { mesh.removeFromParent(); g.dispose(); mesh.material.dispose(); } };
}

export function createHound(scene) {
  const B = Array.from({ length: 6 }, () => new T.Matrix4()), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), wide = new T.Vector3(1, 1, 1), at = new T.Vector3(), root = new T.Matrix4(); let mesh = null, gone = false;
  const u = { stone: { value: null }, B: { value: B }, time: { value: 0 }, heat: { value: 0 }, throat: { value: 0 }, ground: { value: 0 }, big: { value: 1 } };
  const go = () => { if (gone || mesh) return; mesh = new T.Mesh(made.g, new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true /* only so that it comes after the night */ })); u.stone.value = made.t; mesh.name = 'spell-hound'; mesh.renderOrder = 5; mesh.frustumCulled = false; mesh.visible = false; mesh.userData.first = true; /* its paint is made in the background */ scene.add(mesh); };
  if (made) go(); else askHound().then(go).catch(() => {}); // without it you see the sign, the fire and the beam
  // a bone: turned by x (nods down), y (to its left), z (tilts) round its own joint, on top of the bone that carries it
  const joint = (i, on, x, y, z, dy = 0, dz = 0, size = 1) => { const p = made.pivot[i]; q.setFromEuler(e.set(x, y, z)); B[i].compose(at.set(p[0], p[1] + dy, p[2] + dz), q, wide.setScalar(size)); B[i].multiply(m.makeTranslation(-p[0], -p[1], -p[2])); B[i].premultiply(on); };
  function paw(i, n, hit, o) { // up out of the floor, high, and down on it; at the end it is dragged back over the edge
    const u = n - hit, rise = span(u, -13, -4), fall = clamp((u + 4) / 4), side = i === 4 ? 1 : -1, off = span(n, TIMES.sink + 4, TIMES.gone - 8), claw = n > TIMES.up - 6 && n < TIMES.up + 8 ? sin((n - TIMES.up + 6) / 14 * PI) : 0, brace = span(n, TIMES.beam - 8, TIMES.beam + 4) * (1 - span(n, TIMES.over, TIMES.over + 10));
    const y = u < 0 ? mix(-1.9, 1.35, rise) * (1 - fall * fall) : .05 * exp(-u * .3) * sin(u * 1.4), x = u < 0 ? -.75 * rise * (1 - fall) : .06 * claw;
    joint(i, root, x + .5 * off, side * (.12 + .1 * brace), 0, y - 2.1 * smooth((off - .35) / .65) + .12 * off, -.55 * (1 - span(u, -12, 0)) - 1.25 * smooth(off * 1.3) + .12 * brace);
  }
  return {
    get ready() { return !!mesh; }, get mesh() { return mesh; },
    pose(n, o) {
      if (!mesh) return false; const big = o.big || 1, t = o.time || 0, out = clamp((n - 98) / 11), up = 1 - (1 - out) ** 2.4, under = span(n, TIMES.sink, TIMES.gone - 3);
      mesh.visible = n > 72 && n < TIMES.gone + 2; if (!mesh.visible) return false;
      const roar = span(n, 106, 113) * (1 - span(n, 130, 142)), air = span(n, TIMES.breath, TIMES.beam - 6) * (1 - span(n, TIMES.beam - 3, TIMES.beam + 2)), fire = span(n, TIMES.beam - 3, TIMES.beam + 2) * (1 - span(n, TIMES.over - 2, TIMES.over + 7)), look = span(n, TIMES.look - 4, TIMES.look + 7) * (1 - span(n, TIMES.sink + 4, TIMES.sink + 18)), live = 1 - under;
      const shake = (roar * .035 + fire * .02) * sin(n * 2.3), sway = .045 * sin(t * 2.1) * live, turn = (o.aim || 0) * (span(n, 116, 134) * (1 - look)) + (o.look || 0) * look;
      q.setFromEuler(e.set(0, o.yaw, 0)); root.compose(at.set(o.x, o.y, o.z), q, wide.setScalar(big));
      const over = n > 108 ? .22 * exp(-(n - 108) * .16) * cos((n - 108) * .32) : 0;
      B[0].copy(root); joint(0, root, .1 * roar - .13 * air + .12 * fire + .25 * under, turn * .16, sway * .5, mix(DEEP, 0, up) + over + mix(0, DEEP, under * under) + .1 * air - .06 * fire, -.12 * air + .16 * fire);
      joint(1, B[0], mix(.75, .12, up) - .3 * roar * (1 - span(n, 116, 122)) + .12 * roar - .42 * air + .2 * fire + .1 * look - .35 * under + shake, turn * .4, sway + .1 * look, 0, .22 * fire);
      joint(2, B[1], mix(.5, .02, up) - .3 * roar + .1 * air + (o.dip || 0) * fire + .16 * look - .25 * under - shake * 1.5, turn * .46, -sway - .24 * look + .05 * sin(n * 1.1) * roar, 0, 0, 1.24); // its head is large: that is what you look at
      joint(3, B[2], .12 + .52 * roar + .24 * air + .5 * fire + .1 * look + .5 * under * (1 - under) * 2 + .03 * sin(n * 3.1) * (roar + fire), 0, 0);
      paw(4, n, TIMES.paw, o); paw(5, n, TIMES.second, o);
      u.time.value = t; u.ground.value = o.y; u.big.value = big; u.heat.value = .25 * roar + .55 * air + .8 * fire + .25 * under; u.throat.value = .35 + .3 * roar + .75 * air * smooth((n - 140) / 24) + 1.1 * fire; return true;
    },
    mouth: v => v.set(0, 1.9, 1.15).applyMatrix4(B[2]), eye: v => v.set(0, 2.36, 1).applyMatrix4(B[2]),
    hide() { if (mesh) mesh.visible = false; },
    dispose() { gone = true; if (mesh) { mesh.removeFromParent(); mesh.material.dispose(); mesh = null; } }, // the shape stays: it is one for everybody
  };
}
