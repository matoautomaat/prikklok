// What the pictures of all eighteen spells share: one sheet of brush marks, one batch (one thing to draw, however much is
// in the air), one light over your own body, loose bits that fly, and the places on a body. view_spells.js makes it, once.
//
// A mark is a small grey picture: black = nothing, middle grey = the colour of the edge, white = the colour of the heart.
// So a flame has a pale heart and a red edge without a second layer. `cut` eats a mark away from its thin parts: fire breaks up
// instead of fading. Set the colours with style(), then lay marks down: nothing is made anew, nothing is compiled in a fight.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { dye, dyeOf } from './own_colour.js';
import { breather } from '../echo/crowd_pack.js';

const { sin, cos, min, max, PI, sqrt, floor, ceil } = Math, TAU = PI * 2, V = () => new T.Vector3();
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
export const noise = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); }; // 0..1, the same for the same number

// ------------------------------------------------------------ the sheet
const SHEET = 1024, GAP = 6, cells = new Map(); let sheet = null, users = 0;
// cell('leaf', 64, 64, (g, w, h) => ...) while your file loads. g: a 2d canvas, already black, white brush. The TOP of a picture is
// the end of a mark (the tip of a flame), the bottom is where it starts.
export function cell(name, w, h, draw) { if (cells.has(name)) throw new Error('mark twice: ' + name); cells.set(name, { w, h, draw, u0: 0, v0: 0, u1: 1, v1: 1 }); }
// Every mark gets its place, high ones first, each as low as it can lie: under a low one there is room for another. -> how high the sheet is. A mark is never left out: too many, and the sheet grows.
export const cellsOf = () => [...cells.values()];
export function arrange(list) {
  const sky = new Int32Array(SHEET + 1); let top = 0; list.sort((a, b) => b.h - a.h || b.w - a.w);
  for (const c of list) {
    let bx = GAP, by = Infinity; for (let x = GAP; x + c.w + GAP <= SHEET; x++) { let y = 0; for (let i = x - GAP; i < x + c.w; i++) if (sky[i] > y) { y = sky[i]; if (y >= by) break; } if (y < by) { bx = x; by = y; } }
    c.x = bx; c.y = by + GAP; sky.fill(c.y + c.h, bx - GAP, bx + c.w); top = max(top, c.y + c.h + GAP);
  }
  return top > SHEET ? Math.ceil(top / 256) * 256 : SHEET;
}
// Painting it takes a phone half a second or more, and it stood still for that right after every land it arrived in. So it is painted once, mark after mark with a breath in between
// (prepare, before the fights of a land are made: main.js waits for it), and the painted dots stay for the next land. Whoever cannot wait gets it at once, as before.
let painted = null, busy = null; const whole = () => painted?.n === cells.size;
export const prepare = (breath = breather(10)) => typeof document === 'undefined' || whole() ? Promise.resolve() : (busy ||= (async () => { while (!whole()) for (const _ of paint()) await breath(); })().finally(() => { busy = null; }));
function makeSheet() {
  if (typeof document === 'undefined') { const t = new T.DataTexture(new Uint8Array(1), 1, 1, T.RedFormat); t.needsUpdate = true; return t; } // the tests have no paper
  if (!whole()) for (const _ of paint()); const t = new T.DataTexture(painted.data, SHEET, painted.HIGH, T.RedFormat);
  t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function* paint() { // a yield after every mark, and in the long ones
  const list = [...cells.values()], HIGH = arrange(list), data = new Uint8Array(SHEET * HIGH);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256; const g = canvas.getContext('2d', { willReadFrequently: true });
  for (const c of list) {
    const { x, y } = c;
    if (canvas.width < c.w || canvas.height < c.h) { canvas.width = max(canvas.width, c.w); canvas.height = max(canvas.height, c.h); }
    g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
    g.beginPath(); g.rect(0, 0, c.w, c.h); g.clip(); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; const more = c.draw(g, c.w, c.h); if (more?.next) for (const _ of more) yield; /* a mark that takes long says itself where it can breathe: function* */ g.restore();
    const d = g.getImageData(0, 0, c.w, c.h).data;
    for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) data[(y + c.h - 1 - j) * SHEET + x + i] = d[(j * c.w + i) * 4]; // v goes up
    c.u0 = (x + .5) / SHEET; c.u1 = (x + c.w - .5) / SHEET; c.v0 = (y + .5) / HIGH; c.v1 = (y + c.h - .5) / HIGH; yield;
  }
  painted = { data, HIGH, n: list.length };
}

// ---- marks everybody can use
export const blob = (g, x, y, r, a = 1, inner = 0) => { const q = g.createRadialGradient(x, y, inner * r, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(.5, `rgba(255,255,255,${a * .38})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
cell('glow', 64, 64, (g, w) => blob(g, w / 2, w / 2, w / 2, .8)); // soft light: on the ground, round a hand
cell('dot', 32, 32, (g, w) => { blob(g, w / 2, w / 2, w / 2, 1); blob(g, w / 2, w / 2, w / 3, 1, .3); }); // a spark with a hot heart
cell('streak', 32, 128, (g, w, h) => { for (let y = 0; y < h; y++) { const u = 1 - y / h, a = min(1, u * 9) * (1 - u) ** .7, r = w * .48 * (.35 + .65 * (1 - u)); const q = g.createLinearGradient(w / 2 - r, 0, w / 2 + r, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, y, w, 1); } }); // starts bright at the bottom, thin end at the top
cell('line', 32, 32, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.36, 'rgba(255,255,255,.45)'); q.addColorStop(.5, '#fff'); q.addColorStop(.64, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }); // an even line, bright in the middle
cell('puff', 128, 128, (g, w) => { for (let i = 0; i < 26; i++) { const a = i * 2.399, r = sqrt(i / 26) * w * .3; blob(g, w / 2 + sin(a) * r, w / 2 + cos(a) * r, w * (.12 + noise(i) * .08), .34); } }); // dust, smoke
cell('flame', 96, 192, (g, w, h) => flame(g, w, h, 3)); cell('flame2', 96, 192, (g, w, h) => flame(g, w, h, 8)); cell('flame3', 96, 192, (g, w, h) => flame(g, w, h, 21));
function flame(g, w, h, seed) { // one tongue with a side lick: red edge, pale heart low down
  const tongue = (x, base, top, wide, bend, a) => { const n = 40; for (let i = 0; i <= n; i++) { const u = i / n, y = base + (top - base) * u, r = wide * (1 - u) ** .72 * (.62 + .5 * sin(min(1, u * 2.2 + .25) * PI * .62)), q = x + bend * u * u + sin(u * 5 + seed) * wide * .22 * u; blob(g, q, y, max(1.5, r), a * (1 - u * .55)); } };
  tongue(w * .5, h * .84, h * .05, w * .36, (noise(seed) - .5) * w * .5, .15);
  tongue(w * (.3 + noise(seed + 1) * .1), h * .86, h * (.36 + noise(seed + 2) * .16), w * .22, -w * .1, .12);
  tongue(w * (.62 + noise(seed + 3) * .1), h * .86, h * (.42 + noise(seed + 4) * .18), w * .2, w * .12, .12);
  tongue(w * .5, h * .86, h * .42, w * .2, (noise(seed) - .5) * w * .3, .22);
}
cell('wave', 256, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const t = x / w * TAU, top = h * (.34 + .13 * sin(t * 2 + 1) + .09 * sin(t * 5) + .06 * sin(t * 9 + 2)); const q = g.createLinearGradient(0, top - h * .1, 0, h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.16, 'rgba(255,255,255,1)'); q.addColorStop(.34, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x, 0, 1, h); } }); // the front edge of something that runs out over the ground; left and right fit together

// ------------------------------------------------------------ the batch
const CAP = 2600; // marks at once
const vertexShader = `
attribute vec4 edge; attribute vec4 core; attribute float cut;
varying vec2 vUv; varying vec4 vEdge; varying vec4 vCore; varying float vCut;
void main(){ vUv = uv; vEdge = edge; vCore = core; vCut = cut; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const fragmentShader = `
uniform sampler2D map; varying vec2 vUv; varying vec4 vEdge; varying vec4 vCore; varying float vCut;
void main(){
  float v = texture2D(map, vUv).r, a = smoothstep(vCut, vCut + .42, v) * vEdge.a;
  if (a < .004) discard;
  vec3 c = mix(vEdge.rgb, vCore.rgb, smoothstep(.5, .95, v - vCut * .3)); c = c * (c * (c * .3053 + .6822) + .0125); // from the eye's scale to the lamp's
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - vCore.a));
}`;

// Light over your own body: a rim on the side the light comes from, and shade over the rest when you stand before it.
const bodyVertex = `
#include <common>
#include <skinning_pars_vertex>
varying vec3 vN; varying vec3 vP;
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  transformed += normalize(objectNormal) * .012;
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const bodyFragment = `
uniform vec3 color; uniform vec3 at; uniform float power, shade, fade; varying vec3 vN; varying vec3 vP;
void main(){
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP), l = at - vP; float d = length(l);
  float rim = pow(1. - clamp(dot(n, v), 0., 1.), 2.2), lit = clamp(dot(n, l / max(d, .01)) * .6 + .4, 0., 1.);
  float k = power * lit * (rim * 1.5 + .22) / (1. + d * d * .28);
  gl_FragColor = vec4(color, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * min(1.2, k), shade * (1. - rim * .8));
}`;
const blending = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, toneMapped: false };

export function createKit({ scene, camera, you, beast = () => null, floor = (x, z, y) => y, ink, cam, input }) {
  sheet ||= makeSheet(); users++;
  const n = CAP * 4, geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), edge = new Uint8Array(n * 4), core = new Uint8Array(n * 4), cut = new Float32Array(n), index = new Uint16Array(CAP * 6);
  for (let i = 0; i < CAP; i++) index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  const attr = (name, a, size, norm = false) => { const q = new T.BufferAttribute(a, size, norm).setUsage(T.DynamicDrawUsage); geo.setAttribute(name, q); return q; };
  const all = [attr('position', pos, 3), attr('uv', uv, 2), attr('edge', edge, 4, true), attr('core', core, 4, true), attr('cut', cut, 1)]; geo.setIndex(new T.BufferAttribute(index, 1)); geo.setDrawRange(0, 0);
  const mat = new T.ShaderMaterial({ uniforms: { map: { value: sheet } }, vertexShader, fragmentShader, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...blending });
  const mesh = new T.Mesh(geo, mat); mesh.name = 'spell-marks'; mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.userData.first = true; mesh.visible = false; scene.add(mesh);
  const rimMat = new T.ShaderMaterial({ uniforms: { color: { value: new T.Color() }, at: { value: V() }, power: { value: 0 }, shade: { value: 0 }, fade: { value: 1 } }, vertexShader: bodyVertex, fragmentShader: bodyFragment, ...blending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  let rim = null, count = 0, bits = [], next = 0;
  const E = [255, 255, 255, 255], C = [255, 255, 255, 128]; let bite = 0;
  const a = V(), b = V(), c = V(), d = V(), side = V(), X = V(), Y = V(), Z = V(), last = V(), q1 = V(), q2 = V();
  const heights = new Map(), tints = new Map();

  // OWN COLOUR: whose spell is this? Say as(id) before you draw something of it: from there every colour is turned to that of the one who casts it (own_colour.js).
  let ramp = null; const as = id => { ramp = id ? dyeOf((kit.F?.stats || kit.stats)?.who, id) : null; kit.now = id; return kit; }, turned = v => dye(ramp, v);
  function style(e, c = e, alpha = 1, add = .5, cutoff = 0) { if (ramp) { e = dye(ramp, e); c = dye(ramp, c); } // edge colour, heart colour (0xrrggbb as you see it), how full, light (1) or paint (0), how far eaten away
    E[0] = e >> 16; E[1] = e >> 8 & 255; E[2] = e & 255; E[3] = clamp(alpha) * 255; C[0] = c >> 16; C[1] = c >> 8 & 255; C[2] = c & 255; C[3] = clamp(add) * 255; bite = cutoff; return kit;
  }
  function vert(p, u, v, alpha) { const i = count++; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; uv[i * 2] = u; uv[i * 2 + 1] = v; edge[i * 4] = E[0]; edge[i * 4 + 1] = E[1]; edge[i * 4 + 2] = E[2]; edge[i * 4 + 3] = E[3] * alpha; core.set(C, i * 4); cut[i] = bite; }
  // Four corners: start left, start right, end right, end left. v0..v1: which part of the mark; f0, f1: how full at the start and the end.
  function quad(name, p0, p1, p2, p3, v0 = 0, v1 = 1, f0 = 1, f1 = 1, u0 = 0, u1 = 1) {
    if (count + 4 > n) return; const m = cells.get(name); if (!m || E[3] <= 1) return;
    const U = m.u1 - m.u0, W = m.v1 - m.v0, l = m.u0 + U * u0, r = m.u0 + U * u1, s = m.v0 + W * v0, t = m.v0 + W * v1; vert(p0, l, s, f0); vert(p1, r, s, f0); vert(p2, r, t, f1); vert(p3, l, t, f1);
  }
  // Turned to the lens, middle on p.
  function board(name, p, w, h = w, spin = 0) {
    const s = sin(spin), k = cos(spin); a.copy(X).multiplyScalar(k * w / 2).addScaledVector(Y, s * w / 2); b.copy(X).multiplyScalar(-s * h / 2).addScaledVector(Y, k * h / 2);
    quad(name, q1.copy(p).sub(a).sub(b), q2.copy(p).add(a).sub(b), c.copy(p).add(a).add(b), d.copy(p).sub(a).add(b));
  }
  // From A to B, always its broad side to the lens. u0..u1: which part of the mark.
  function beam(name, A, B, w0, w1 = w0, u0 = 0, u1 = 1, f0 = 1, f1 = 1) {
    side.copy(B).sub(A).cross(last.copy(camera.position).sub(A)); if (side.lengthSq() < 1e-9) side.copy(X); side.normalize();
    quad(name, q1.copy(A).addScaledVector(side, -w0 / 2), q2.copy(A).addScaledVector(side, w0 / 2), c.copy(B).addScaledVector(side, w1 / 2), d.copy(B).addScaledVector(side, -w1 / 2), u0, u1, f0, f1);
  }
  // A band through points. wide(u) and full(u): u from 0 to 1 along it.
  const left = Array.from({ length: 65 }, V), right = Array.from({ length: 65 }, V);
  function ribbon(name, points, m, wide, full = () => 1) {
    if (m < 2) return; m = min(65, m);
    for (let i = 0; i < m; i++) { const p = points[i]; side.copy(points[min(m - 1, i + 1)]).sub(points[max(0, i - 1)]).cross(last.copy(camera.position).sub(p)); if (side.lengthSq() < 1e-9) side.copy(X); side.normalize(); const w = wide(i / (m - 1)) / 2; left[i].copy(p).addScaledVector(side, -w); right[i].copy(p).addScaledVector(side, w); }
    for (let i = 1; i < m; i++) quad(name, left[i - 1], right[i - 1], right[i], left[i], (i - 1) / (m - 1), i / (m - 1), full((i - 1) / (m - 1)), full(i / (m - 1)));
  }
  // The height of the ground, remembered for as long as the fight lasts.
  function ground(x, z, y) { const k = Math.round(x * 4) * 8192 + Math.round(z * 4); let g = heights.get(k); if (g === undefined) { g = floor(x, z, y + .6); if (!Number.isFinite(g) || Math.abs(g - y) > 1.6) g = null; heights.set(k, g); } return g ?? y; }
  const solid = (x, z, y) => { ground(x, z, y); return heights.get(Math.round(x * 4) * 8192 + Math.round(z * 4)) !== null; }; // is there ground at about that height? Not over a ravine
  // Flat on the ground, middle on x z. Large ones follow the ground.
  function flat(name, x, y, z, r, spin = 0, lift = .05) {
    const m = r > 1.1 ? min(r > 5 ? 9 : 6, ceil(r * 1.4)) : 1, s = sin(spin), k = cos(spin), at = (i, j, out) => { const u = (i / m * 2 - 1) * r, v = (j / m * 2 - 1) * r, px = x + u * k + v * s, pz = z - u * s + v * k; return out.set(px, (m > 1 ? ground(px, pz, y) : y) + lift, pz); };
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { at(i, j, q1); at(i + 1, j, q2); at(i + 1, j + 1, c); at(i, j + 1, d); if (m < 2 || solid(q1.x, q1.z, y) || solid(q2.x, q2.z, y) || solid(c.x, c.z, y) || solid(d.x, d.z, y)) quad(name, q1, q2, c, d, j / m, (j + 1) / m, 1, 1, i / m, (i + 1) / m); } // nothing hangs in the air over a ravine
  }
  // A band on the ground round x z: from radius r0 to r1 (a mark lies with its top at r1), with heights h0 and h1 above the ground; the mark repeats `times`.
  function hoop(name, x, y, z, r0, r1, { h0 = .05, h1 = .05, times = 4, from = 0, arc = TAU, full = null, fine = 1 } = {}) {
    const steps = max(3, ceil(arc * min(9, 3.4 + r1 * .7) * fine)), per = ceil(steps / times), m = per * times;
    for (let i = 0; i < m; i++) {
      const t0 = from + arc * i / m, t1 = from + arc * (i + 1) / m, u0 = (i % per) / per, u1 = u0 + 1 / per, f = full ? full(i / m) : 1, g = full ? full((i + 1) / m) : 1;
      const p = (t, r, h, out) => { const px = x + sin(t) * r, pz = z + cos(t) * r; return out.set(px, ground(px, pz, y) + h, pz); };
      quad(name, p(t0, r0, h0, q1), p(t1, r0, h0, q2), p(t1, r1, h1, c), p(t0, r1, h1, d), 0, 1, (f + g) / 2, (f + g) / 2, u0, u1);
    }
  }
  // A mark that stands on the ground, foot on p, always its face to you. sway: how far its tip leans (metres).
  function stand(name, p, w, h, sx = 0, sz = 0) { side.set(X.x, 0, X.z).normalize().multiplyScalar(w / 2); quad(name, q1.copy(p).sub(side), q2.copy(p).add(side), c.set(p.x + side.x + sx, p.y + h, p.z + side.z + sz), d.set(p.x - side.x + sx, p.y + h, p.z - side.z + sz)); }

  // Loose bits. o: { cell, at, v, life, size, to (size at the end), edge, core, add, alpha, g (falls), drag, long (stretches along its way: seconds), spin, cut (how far eaten away at the end), wait, bounce }
  function fly(o) {
    const f = bits[next = (next + 1) % 260] ||= { at: V(), v: V() }; f.at.copy(o.at); f.v.copy(o.v || last.set(0, 0, 0)); f.cell = o.cell || 'dot'; f.life = f.left = o.life || .4; f.size = o.size || .1; f.to = o.to ?? 0; f.edge = turned(o.edge ?? 0xffffff); f.core = turned(o.core ?? 0xffffff);
    f.add = o.add ?? .6; f.alpha = o.alpha ?? 1; f.g = o.g ?? 0; f.drag = o.drag ?? 0; f.long = o.long || 0; f.turn = o.turn ?? Math.random() * TAU; f.spin = o.spin || 0; f.cut = o.cut || 0; f.wait = o.wait || 0; f.base = o.floor ?? -1e9; f.swirl = o.swirl || 0;
  }
  function flying(dt) {
    for (const f of bits) {
      if (!f || f.left <= 0) continue; if (f.wait > 0) { f.wait -= dt; continue; }
      const u = 1 - f.left / f.life, size = mix(f.size, f.to, u), k = min(1, (1 - u) * 3); style(f.edge, f.core, f.alpha * k, f.add, f.cut * u);
      if (f.long) { last.copy(f.at).addScaledVector(f.v, -f.long); const l = q1.copy(f.at).sub(last).length(); if (l > .01) beam(f.cell === 'dot' ? 'streak' : f.cell, q1.copy(f.at), q2.copy(last), size, size * .5); else board(f.cell, f.at, size); } else board(f.cell, f.at, size, size, f.turn);
      f.left -= dt; f.at.addScaledVector(f.v, dt); f.v.y -= f.g * dt; if (f.drag) f.v.multiplyScalar(Math.exp(-f.drag * dt)); if (f.swirl) { const s = sin(f.swirl * dt), q = cos(f.swirl * dt), x = f.v.x; f.v.x = x * q + f.v.z * s; f.v.z = f.v.z * q - x * s; } f.turn += f.spin * dt; if (f.at.y < f.base) { f.at.y = f.base; f.v.multiplyScalar(.4); f.v.y *= -.7; }
    }
  }

  // ---- places on a body
  const hand = (out, which = 'l') => you.bones ? you.bones['hand_' + which].getWorldPosition(out) : out.set(kit.p.x, kit.p.y + 1, kit.p.z);
  // The middle of the palm, a little before the wrist.
  const palm = (out, which = 'l') => { hand(out, which); const f = you.bones?.['fingers_' + which]; return f ? out.lerp(f.getWorldPosition(q1), 1.1) : out; };
  const bone = (out, name) => you.bones?.[name] ? you.bones[name].getWorldPosition(out) : out.set(kit.p.x, kit.p.y + 1, kit.p.z);
  const tall = e => { const B = beast(e); return B?.h ? B.h * B.size / B.tall : e.boss ? 2.2 : .8; }, broad = e => { const B = beast(e); return B?.r ? B.r * B.size / B.tall : .45; };
  function chest(out, e) { // the breast of an animal, or of you
    if (!e || e === kit.p) return bone(out, 'chest'); const m = beast(e)?.body, i = m?.form?.rig?.by.chest ?? m?.form?.rig?.by.hips;
    return m && i != null && e.id ? m.mesh.localToWorld(out.fromArray(m.move.gp, i * 3)) : out.set(e.x, (e.y || 0) + (e.lift || 0) + tall(e) * .55, e.z);
  }
  const byId = id => kit.F?.enemies.find(e => e.id === id) || kit.F?.companions?.find(e => e.id === id) || null;

  // ---- light. On yourself: from a point (world), so the side that looks at it lights up; shade: how dark the rest gets (0..1).
  let glowK = 0, shadeK = 0;
  function light(color, power, at, shade = 0) { if (power + shade <= .01 || power <= glowK && shade <= shadeK) return; glowK = max(glowK, power); shadeK = max(shadeK, shade); rimMat.uniforms.color.value.set(turned(color)); if (at) rimMat.uniforms.at.value.copy(at); }
  // On an animal: call it every picture you want it; strongest wins. 0..1, keep it under .5 when it stays longer than a tenth.
  function tint(e, color, k) { color = turned(color); const o = tints.get(e); if (!o) tints.set(e, { color, k }); else if (k > o.k) { o.color = color; o.k = k; } }
  const col = new T.Color();
  function shine() { // after the bodies had their own flash
    for (const [e, o] of tints) {
      const B = beast(e), u = B?.body?.mat?.eb?.ebFlash?.value; if (!o.k) { B?.ink?.(); tints.delete(e); continue; }
      const k = o.k * (e.boss ? .3 : 1); // a giant fills the picture: at full strength it became one flat pale shape
      if (u && !B.dark && k > u.w) { col.set(o.color); u.set(col.r, col.g, col.b, min(.9, k)); const g = B.body.mat.eb.ebEdge; if (g) g.value = 0; } o.k = 0;
    }
  }
  function body() { // the rim figure follows whoever you are
    if (rim && rim.skeleton !== you.skeleton) { rim.removeFromParent(); rim = null; }
    if (!rim && you.away?.geometry && you.skeleton) { rim = new T.SkinnedMesh(you.away.geometry, rimMat); rim.name = 'spell-body'; rim.bindMode = T.DetachedBindMode; rim.bind(you.skeleton, new T.Matrix4()); rim.frustumCulled = false; rim.boundingSphere = new T.Sphere(); /* SPELLS-3: else worked out from every point, in the fight */ rim.renderOrder = 6; rim.userData.first = true; rim.visible = false; scene.add(rim); }
    if (!rim) return; if (rim.geometry !== you.away.geometry) rim.geometry = you.away.geometry;
    rim.visible = glowK + shadeK > .01 && kit.hidden <= 0; rimMat.uniforms.power.value = glowK; rimMat.uniforms.shade.value = shadeK;
  }

  const kit = { T, V, scene, camera, you, beast, floor, ink, cam, input, F: null, p: { x: 0, y: 0, z: 0 }, H: null, dt: 0, age: 0, low: false, reduced: false, hidden: 0, weapon: null,
    as, now: 0, dye: turned, get ramp() { return ramp; }, style, quad, board, beam, ribbon, flat, hoop, stand, fly, ground, solid, hand, palm, bone, chest, tall, broad, byId, light, tint,
    // two ends of what you hold: grip and point. false when there is nothing in your hand.
    blade(grip, tip) { const m = kit.weapon; if (!m?.parent) return false; m.updateWorldMatrix(true, false); const l = m.userData.length || 1; grip.set(0, .13, 0).applyMatrix4(m.matrixWorld); tip.set(0, l, 0).applyMatrix4(m.matrixWorld); return true; },
    get marks() { return count / 4; }, get right() { return X; }, get up() { return Y; }, get back() { return Z; },
    start() { as(0); count = 0; glowK = shadeK = 0; X.setFromMatrixColumn(camera.matrixWorld, 0); Y.setFromMatrixColumn(camera.matrixWorld, 1); Z.setFromMatrixColumn(camera.matrixWorld, 2); body(); },
    finish(dt) {
      as(0); flying(dt); body(); shine(); mesh.visible = count > 0; geo.setDrawRange(0, count / 4 * 6);
      if (count) for (const q of all) { q.clearUpdateRanges(); q.addUpdateRange(0, count * q.itemSize); q.needsUpdate = true; }
    },
    clear() { for (const f of bits) if (f) f.left = 0; heights.clear(); for (const e of tints.keys()) beast(e)?.ink?.(); tints.clear(); count = 0; mesh.visible = false; if (rim) rim.visible = false; },
    warm() { if (!rim) body(); }, // SCREEN: made while you still walk, so its paint is ready at the first blow (look.js does unseen things in the background)
    waiting: look => !!look?.isWaiting?.(mesh) || !!rim && !!look?.isWaiting?.(rim),
    dispose() { kit.clear(); mesh.removeFromParent(); rim?.removeFromParent(); geo.dispose(); mat.dispose(); rimMat.dispose(); if (--users === 0) { sheet.dispose(); sheet = null; } } };
  return kit;
}
