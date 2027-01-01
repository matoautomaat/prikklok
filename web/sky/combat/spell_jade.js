// The jade dragon of 51 Whirl, its body: long, slim, green, with a pale gold belly. A head with a jaw, antlers, brows, whiskers, a mane and a beard; scales, a crest, four small legs with claws, a plume at its tail.
// One thing to draw. Every point of it knows how far back along the body it sits, and the shader bends it there round a line of N points (P: place and how thick, U: where its back is).
// The shape is worked out here, once for everybody: no file. Who asks for it: jade_whirl.js, which moves it, and is only fetched by who carries the spell or sees a friend cast it.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { paint } from './own_paint.js';
const { sin, cos, PI, min, max, abs } = Math, TAU = PI * 2; export const N = 44;
const mix = (a, b, k) => a + (b - a) * k, C = { back: [.004, .115, .045], side: [.014, .30, .105], pale: [.78, .80, .27], mane: [.035, .50, .17], tip: [.62, .98, .38], horn: [.86, .60, .17], gum: [.50, .06, .045], tooth: [1, .97, .82], dark: [.006, .07, .035], eye: [1, .82, .16] };
export const thickAt = u => { const neck = .74 + .26 * min(1, u / .2), tail = (1 - u) / .62; return neck * (tail < 1 ? .13 + .87 * tail ** .8 : 1); }; // 1 = as thick as it gets

// ------------------------------------------------------------ the shape. Sizes: 1 = half its thickness. x aside, y its back, z ahead
let shape = null;
export function jadeShape() {
  if (shape) return shape;
  const pos = [], nor = [], col = [], more = [], uv = [], idx = []; // more: how far back (0..1), jaw, how it waves, how full
  const vert = (p, n, c, u, jaw = 0, sway = 0, full = 1, a = -1, b = 0) => { pos.push(...p); nor.push(...n); col.push(...c); more.push(u, jaw, sway, full); uv.push(a, b); return pos.length / 3 - 1; };
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d), unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, sub = (a, b) => a.map((x, i) => x - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // a tube through points; r(i): how thick there
  function tube(l, r, c, u, { sides = 5, jaw = 0, sway = () => 0, full = () => 1 } = {}) {
    const rows = l.map((p, i) => { const e = unit(sub(l[min(l.length - 1, i + 1)], l[max(0, i - 1)])), s = unit(cross(abs(e[1]) > .9 ? [1, 0, 0] : [0, 1, 0], e)), t = cross(e, s), k = i / (l.length - 1); return Array.from({ length: sides }, (_, j) => { const a = j / sides * TAU, n = s.map((x, m) => x * cos(a) + t[m] * sin(a)); return vert(p.map((x, m) => x + n[m] * r(k)), n, typeof c === 'function' ? c(k) : c, u, jaw, sway(k), full(k)); }); });
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < sides; j++) quad(rows[i - 1][j], rows[i - 1][(j + 1) % sides], rows[i][(j + 1) % sides], rows[i][j]);
  }
  // a blade of hair: from p along d, bent by b, `wide` in the middle, thin at its end
  function blade(p, d, b, long, wide, flat, c0, c1, u, { jaw = 0, sway = 1, steps = 4, end = .3 } = {}) {
    const s = unit(flat), n = unit(cross(d, s)); let last = null;
    for (let i = 0; i <= steps; i++) { const k = i / steps, w = wide * (i === steps ? 0 : (.55 + 1.5 * k) * (1 - k) ** .8), q = p.map((x, m) => x + d[m] * long * k + b[m] * long * k * k), c = c0.map((x, m) => mix(x, c1[m], k)), f = mix(1, end, k * k); const now = [vert(q.map((x, m) => x - s[m] * w), n, c, u, jaw, sway * k * k * long * .16, f), vert(q.map((x, m) => x + s[m] * w), n, c, u, jaw, sway * k * k * long * .16, f)]; if (last) quad(last[0], last[1], now[1], now[0]); last = now; }
  }
  // skins round z: rings [z, half wide, middle, up, down]
  function loft(l, sides, c, jaw = 0) {
    const rows = l.map(([z, w, y, t, b], i) => Array.from({ length: sides }, (_, j) => { const a = j / sides * TAU, S = sin(a), K = cos(a), sq = v => Math.sign(v) * abs(v) ** .8, p = [w * sq(S), y + (K > 0 ? t : b) * sq(K), z], o = l[min(l.length - 1, i + 1)], q = l[max(0, i - 1)], thin = (q[1] - o[1]) / max(.1, o[0] - q[0]); return vert(p, unit([S / w, K / (K > 0 ? t : b), thin * .7]), c(K, i / (l.length - 1), z), 0, jaw, 0, 1); }));
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < sides; j++) quad(rows[i - 1][j], rows[i - 1][(j + 1) % sides], rows[i][(j + 1) % sides], rows[i][j]);
  }
  const cone = (p, d, long, r, c, u, jaw = 0) => tube([p, p.map((x, i) => x + d[i] * long)], k => r * (1 - k * .97), c, u, { sides: 4, jaw });

  // the long body, scales on it (uv: metres along, 0 back .. 1 belly)
  const R = 74, Q = 10; let row = null;
  for (let i = 0; i <= R; i++) { const u = i / R, r = thickAt(u), now = Array.from({ length: Q + 1 }, (_, j) => { const a = j / Q * TAU, x = sin(a), y = cos(a); return vert([x * r * .92, y * r, 0], [x, y, 0], C.side, u, 0, 0, 1, u, abs(j / Q * 2 - 1) < 1 ? 1 - abs(1 - j / Q * 2) : 0); }); if (row) for (let j = 0; j < Q; j++) quad(row[j], row[j + 1], now[j + 1], now[j]); row = now; }
  // the crest: a flame on every step of its back
  for (let i = 1; i < 54; i++) { const u = .02 + i / 54 * .95, r = thickAt(u), h = r * (i % 2 ? 1.5 : 1.1) + .14; blade([0, r * .8, .4], [0, .7, -.55], [0, .1, -.6], h * 1.3, .5 * r + .06, [0, .55, .8], C.mane, C.tip, u, { sway: .5, steps: 2, end: .75 }); }
  // legs: small, folded back in the wind, four claws
  for (const [u, k] of [[.17, 1], [.5, .86]]) for (const m of [-1, 1]) {
    const hip = [m * .8, -.35, 0], knee = [m * 1.75 * k, -.95, -.75], foot = [m * 1.95 * k, -1.5, .55]; tube([hip, [m * 1.35 * k, -.55, -.4], knee], t => mix(.5, .3, t) * k, C.side, u, { sides: 6 }); tube([knee, [m * 1.9 * k, -1.25, -.1], foot], t => mix(.3, .2, t) * k, C.side, u, { sides: 6 });
    for (let i = 0; i < 4; i++) { const a = i < 3 ? (i - 1) * .55 : PI; const d = unit([sin(a) + m * .15, -.35, cos(a)]); tube([foot, foot.map((x, j) => x + d[j] * .5 * k), [foot[0] + d[0] * .85 * k, foot[1] - .5 * k, foot[2] + d[2] * .85 * k]], t => mix(.17, .01, t * t) * k, t => t > .4 ? C.tooth : C.side, u, { sides: 4 }); }
    for (let i = 0; i < 3; i++) blade(knee, unit([m * (.5 - i * .2), .1 + i * .3, -1]), [0, .25, -.2], 1.5 - i * .25, .17, [0, 1, .2], C.mane, C.tip, u, { steps: 3 });
  }
  // the plume at its tail
  for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.1; blade([0, 0, 0], unit([.35 * sin(i * 2.4), sin(a), -cos(a) * 1.3]), [0, -sin(a) * .35, -.3], 3.1 - abs(a) * .9, .3, [0, cos(a), sin(a)], C.mane, C.tip, .995, { sway: 1.3 }); }

  // the head: skull and long snout, then the jaw that swings (hinge: y -.2, z .3)
  const skin = (K, i, z) => K > .2 ? C.back.map((x, j) => mix(x, C.side[j], .35 + .3 * i)) : K > -.7 ? C.side : z > .5 ? C.gum : C.pale;
  loft([[-1.1, .72, 0, .74, .74], [-.5, .98, .1, .92, .86], [.2, 1.2, .2, 1.1, .7], [.85, 1.26, .3, 1.02, .5], [1.4, 1.02, .3, .92, .4], [1.9, .74, .2, .62, .32], [2.6, .62, .12, .46, .28], [3.2, .7, .16, .56, .3], [3.6, .56, .14, .46, .28], [3.85, .22, .06, .2, .16]], 12, skin);
  loft([[.1, .82, -.5, .24, .42], [.9, .8, -.52, .16, .4], [1.8, .58, -.5, .12, .32], [2.7, .5, -.46, .12, .3], [3.25, .42, -.42, .12, .24], [3.5, .14, -.38, .08, .1]], 10, K => K > .3 ? C.gum : K > -.4 ? C.side : C.pale, 1);
  tube([[0, -.36, .9], [0, -.24, 2], [0, -.2, 2.9], [0, -.05, 3.5]], k => .26 * (1 - k * .7), C.gum.map(x => x * 1.35), 0, { sides: 4, jaw: 1 });
  for (const m of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const z = 3.45 - i * .42, fang = i === 0 || i === 2; cone([m * (i === 0 ? .4 : .5 + i * .03), -.12, z], [0, -1, .12], fang ? .5 : .26, fang ? .12 : .08, C.tooth, 0); if (i < 4) cone([m * (.34 + i * .035), -.4, z - .3], [0, 1, .1], i ? .24 : .4, .08, C.tooth, 0, 1); }
    // nostril, eye under a heavy brow
    tube([[m * .3, .52, 3.05], [m * .44, .66, 3.3], [m * .4, .4, 3.62]], k => .22 * sin(PI * (.2 + .7 * k)), C.mane, 0, { sides: 5 });
    tube([[m * .78, .86, 1.62], [m * .98, .82, 1.4], [m * 1.06, .78, 1.05]], k => .27 * sin(PI * (.12 + .76 * k)), C.eye, 0, { sides: 6, full: () => 2 }); /* 2: it shines */ tube([[m * 1.07, 1.02, 1.42], [m * 1.24, .82, 1.42], [m * 1.12, .62, 1.4]], k => .055 * sin(PI * (.2 + .6 * k)), C.dark, 0, { sides: 4 }); // and its narrow pupil
    blade([m * .62, 1.0, 2.05], unit([m * .55, .42, -1]), [m * .1, .5, -.1], 1.9, .3, [0, 1, .4], C.mane, C.tip, 0, { sway: .3, end: .8 }); blade([m * .8, .75, 1.95], unit([m * .7, .2, -1]), [m * .3, .3, 0], 1.5, .2, [0, 1, .3], C.back, C.mane, 0, { sway: .2, end: 1 });
    // antlers, with two branches
    const h = [[m * .5, 1.1, .45], [m * .72, 1.75, -.15], [m * .95, 2.15, -1.05], [m * 1.3, 2.55, -2], [m * 1.35, 3.1, -2.75]]; tube(h, k => mix(.25, .05, k), k => C.horn.map((x, i) => mix(x * .72, C.tooth[i], k)), 0, { sides: 6 }); tube([h[1], [m * 1.0, 2.35, .15], [m * 1.1, 2.85, .1]], k => mix(.17, .03, k), C.horn, 0, { sides: 5 }); tube([h[2], [m * 1.45, 2.35, -1.35], [m * 1.95, 2.75, -1.6]], k => mix(.15, .03, k), C.horn, 0, { sides: 5 });
    // ear, cheek hair, mane
    blade([m * 1.05, .75, .1], unit([m, .35, -.7]), [m * .1, .2, -.4], 1.35, .3, [0, 1, 0], C.side, C.tip, 0, { sway: .3, steps: 3, end: 1 });
    for (let i = 0; i < 5; i++) blade([m * 1.05, .2 - i * .26, .35 - i * .05], unit([m * (.85 - i * .08), -.05 - i * .16, -1]), [m * .05, .15, -.2], 2.3 - i * .16, .36, [.1, 1, .2], C.mane, C.tip, 0, { end: .4 });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) blade([m * (.1 + i * .18), 1.08 - i * .14, -.15 - j * .5], unit([m * (.14 + i * .15), (j ? .5 : .85) - i * .13, -1]), [m * .1, j ? -.1 : .12, -.35], (j ? 3.5 : 2.5) - i * .2, .4, [1, m * -.7, .2], j ? C.mane : C.side, j ? C.tip : C.mane, 0, { end: j ? .35 : 1 });
    for (let i = 0; i < 3; i++) blade([m * .22 * i, -.72, 2.9 - i * .75], unit([m * .15, -.75, -.7]), [0, .1, -.5], 1.25 - i * .12, .15, [1, 0, .4], C.pale, C.tip, 0, { jaw: 1 }); // the beard
    // whiskers: long, out and back
    tube(Array.from({ length: 15 }, (_, i) => { const k = i / 14; return [m * (.55 + 2.5 * sin(k * 2)), .2 + .9 * sin(k * 3.4) - .3 * k, 3.3 - 6.2 * k * k - .5 * k]; }), k => mix(.12, .035, k), k => C.pale.map((x, i) => mix(x, C.tip[i], k)), 0, { sides: 3, sway: k => k * k * .9, full: k => 1 - .5 * k });
  }
  const g = new T.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); f('position', pos, 3); f('normal', nor, 3); f('color', col, 3); f('more', more, 4); f('uv', uv, 2); g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1)); return shape = g;
}

// ------------------------------------------------------------ the paint
const vertexShader = `
uniform vec4 P[${N}]; uniform vec3 U[${N}]; uniform float thick, jaw, time; attribute vec3 color; attribute vec4 more; varying vec3 vC, vN, vP; varying vec2 vU; varying vec2 vF;
void main(){
  float f = clamp(more.x, 0., 1.) * ${(N - 1).toFixed(1)}; int i = int(min(floor(f), ${(N - 2).toFixed(1)})); float t = f - float(i);
  vec4 b = P[i], c = P[i + 1], a = i > 0 ? P[i - 1] : 2. * b - c, d = i < ${N - 2} ? P[i + 2] : 2. * c - b;
  vec4 m = .5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - d) * t * t + (3. * b - a - 3. * c + d) * t * t * t);
  vec3 e = a.xyz - c.xyz + (b.xyz - d.xyz) * t + (c.xyz - a.xyz + b.xyz - d.xyz) * .0001; e = length(e) > 1e-5 ? normalize(e) : vec3(0., 0., 1.);
  vec3 up = mix(U[i], U[i + 1], t), s = normalize(cross(up, e) + vec3(1e-6)); up = cross(e, s);
  vec3 o = position, n = normal; float q = -(jaw * .62 - .1) * more.y, y = o.y + .2, z = o.z - .3; o.y = y * cos(q) + z * sin(q) - .2; o.z = z * cos(q) - y * sin(q) + .3; // the lower jaw swings down
  o.xy += more.z * vec2(sin(time * 9. + position.z * .9), cos(time * 7.5 + position.z * 1.1));
  float r = thick * max(0., b.w + (c.w - b.w) * t) * (more.x == 0. ? 1.42 : 1.); vec3 w = m.xyz + (s * o.x + up * o.y + e * o.z) * r;
  vN = s * n.x + up * n.y + e * n.z; vC = color; vU = uv; vF = vec2(more.w, more.x); vP = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const fragmentShader = `
uniform float k, gone, snap, time, clear_; uniform vec3 heart; varying vec3 vC, vN, vP; varying vec2 vU; varying vec2 vF;
float h(vec3 p){ return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.72))) * 43758.5); }
void main(){
  // a spirit, not an animal: no daylight on it. Dark clear jade inside, light along every edge, its scales drawn in light, and light that runs from head to tail
  vec3 v = cameraPosition - vP; float far = length(v); v /= far; vec3 n = normalize(vN); float face = abs(dot(n, v)), rim = pow(1. - face, 1.7), lit = 0., belly = 0.;
  if (vU.x >= 0.) { // the long body: rows of scales over the back, plates under the belly
    belly = smoothstep(.66, .74, vU.y); vec2 q = vec2(vU.x * 118., vU.y * 7.); q.x += .5 * mod(floor(q.y), 2.); q = fract(q) - vec2(.62, .5);
    lit = mix(smoothstep(.15, .0, abs(length(q * vec2(1., .9)) - .36)) * .8, smoothstep(.2, .0, abs(fract(vU.x * 88.) - .5)) * .55, belly);
  } else lit = .55 * smoothstep(.12, .75, dot(vC, vec3(.3, .5, .2))); // horns, teeth, the tips of its mane
  float shine = step(1.5, vF.x), run = pow(.5 + .5 * sin(vF.y * 26. + time * 17.), 6.);
  vec3 deep = vec3(.0, .17, .055), jade = vec3(.01, .66, .17), foam = vec3(.50, 1., .42); foam = mix(foam, vec3(.86, 1., .34), belly * .7);
  vec3 col = mix(deep, jade, clamp(.12 + rim * 1.3 + run * .5 + snap * .3, 0., 1.)); col = mix(col, foam, clamp(rim * rim * .75 + lit * .5 + run * .2 + snap * .15, 0., 1.)); col = mix(col, vec3(1., 1., .72), shine);
  float ghost = max(shine, clamp(mix(.70, .56, step(0., vU.x)) + .36 * rim + .30 * lit + .16 * run, 0., 1.)) * mix(1., smoothstep(1.02, .70, vF.y), .75);
  // what passes before you is glass: near the line from the lens to your breast
  vec3 l = heart - cameraPosition; float d = length(l); l /= d; float on = dot(vP - cameraPosition, l), off = length(vP - cameraPosition - l * on); float a = mix(1., mix(clear_, 1., smoothstep(.45, 1.25, off)), smoothstep(d - .15, d - .7, on)) * min(1., vF.x) * k * ghost;
  a *= smoothstep(.5, 1.6, far); // and never a wall before the lens
  float g = gone * 1.25; if (g > 0.) a *= smoothstep(g - .25, g, .75 * h(vP * 9.) + .25 * h(vP * 23.) + .25 * (1. - vF.y) * (1. - gone));
  if (a < .03) discard;
  gl_FragColor = vec4(min(col, 1.), 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (.88 - .25 * gone)); // a little less than it covers: so it glows, and what is behind shines through
}`;
export function createJade(scene) {
  const P = Array.from({ length: N }, () => new T.Vector4()), U = Array.from({ length: N }, () => new T.Vector3(0, 1, 0)), u = { P: { value: P }, U: { value: U }, heart: { value: new T.Vector3() }, clear_: { value: .3 } }; for (const n of ['thick', 'jaw', 'time', 'k', 'gone', 'snap']) u[n] = { value: 0 };
  const mat = new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, side: T.DoubleSide, depthWrite: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), own = paint(mat), mesh = new T.Mesh(jadeShape(), mat);
  mesh.name = 'spell-jade'; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; mesh.matrixAutoUpdate = false; mesh.userData.first = true; scene.add(mesh);
  return { mesh, P, U, u, own, dispose() { mesh.removeFromParent(); mat.dispose(); } }; // the shape stays: the next land needs it again
}
