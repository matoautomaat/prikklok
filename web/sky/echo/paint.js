// ECHO ISLES: the painter of the big moments (arena.js and rise.js). Everything is drawn by the graphics card from a
// few numbers, without pictures, so it is sharp at any size: small shapes (light, drops, petals, steam, flames, ink)
// and brush strokes along a curve (silk, ink, flame, wind). Two draw calls, and none when nothing is going on.
//   paint.dot(recipe, x, y, z, vx, vy, vz, scale, delay, color)     one shape; DOTS has the recipes
//   paint.spray(recipe, x, y, z, n, speed, up, o)                   n of them, outwards. o: { spread, scale, delay, color, vx, vz }
//   paint.stroke(recipe, p0, p1, p2, p3, o)                         a stroke along a curve through four points [x, y, z]. o: { width, life, delay, color, color2, alpha, wave, twist }
//   paint.update(dt)                                                once a frame
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

const TAU = Math.PI * 2, R = (a = 1) => (Math.random() * 2 - 1) * a, rnd = (a, b) => a + Math.random() * (b - a);
const MUCH = { high: 1, medium: 0.8, low: 0.5 };
const ONCE = {}, BARE = {}; // see api.as
const C1 = new THREE.Color(), C2 = new THREE.Color(), NONE = {};

// ---- small shapes. s0 -> s1 size in m; g: falls that hard; drag: how fast the air stops it; lit: 0 covers, 1 adds light
const GLOW = 0, STAR = 1, DROP = 2, PETAL = 3, LEAF = 4, PUFF = 5, FLAME = 6, BLOT = 7, RING = 8, SEAL = 9, SHARD = 10, STREAK = 11, MOTE = 12;
// the bigger ones of the fight (duel_fx.js), each a small painting of its own
const BURST = 13, COMET = 14, BLOSSOM = 15, MOON = 16, SWIRL = 17, SCALES = 18, CRACK = 19, CLOUD = 20, CROWN = 21, FEATHER = 22, BUBBLE = 23, NOTE = 24;
const FLY = 0, GATHER = 1, ORBIT = 2, THROW = 3; // how it moves: flies, comes together in x y z, goes round and up (v = radius, turns, rise), is thrown over v with a bow of g metres
const D = (kind, color, o) => ({ kind, color: new THREE.Color(color), life: 0.7, vary: 0.25, s0: 0.2, s1: 0.2, g: 0, drag: 1.6, mode: FLY, flat: 0, spin: 0.6, alpha: 1, lit: 0, glow: 1, ...o });
export const DOTS = {
  glow: D(GLOW, '#ffd9a0', { life: 0.7, vary: 0, s0: 0.6, s1: 1.8, spin: 0, lit: 0.7, alpha: 0.55 }),
  pool: D(GLOW, '#ffd9a0', { life: 1.4, vary: 0, s0: 0.8, s1: 1.8, spin: 0, lit: 0.8, alpha: 0.5, flat: 1 }),
  star: D(STAR, '#fff6df', { life: 0.34, vary: 0, s0: 1.1, s1: 1.3, spin: 0.4, lit: 0.4, glow: 1.2 }),
  twinkle: D(STAR, '#ffe6a8', { life: 0.8, s0: 0.17, s1: 0.13, g: -0.3, drag: 2.2, spin: 0.5, lit: 0.4, glow: 1.25 }),
  spark: D(STREAK, '#ffcf7a', { life: 0.42, s0: 0.12, s1: 0.03, g: 9, drag: 1.1, spin: -1, lit: 0.4, glow: 1.3 }),
  mote: D(MOTE, '#ffe9b8', { life: 1.4, vary: 0.4, s0: 0.05, s1: 0.035, g: -0.5, drag: 1.6, lit: 0.5, glow: 1.25 }),
  gather: D(MOTE, '#ffe9b8', { life: 0.8, s0: 0.03, s1: 0.075, mode: GATHER, lit: 0.6, glow: 1.3 }),
  rise: D(MOTE, '#ffe9b8', { life: 1.6, vary: 0.4, s0: 0.055, s1: 0.03, mode: ORBIT, lit: 0.5, glow: 1.3 }),
  drop: D(DROP, '#bfe6fb', { life: 0.8, s0: 0.12, s1: 0.07, g: 9, drag: 0.6, spin: -2 }),
  petal: D(PETAL, '#ffc3d3', { life: 2.1, vary: 0.35, s0: 0.13, s1: 0.13, g: 2.2, drag: 2.4, spin: 2.2 }),
  leaf: D(LEAF, '#8fcf5a', { life: 1.5, vary: 0.35, s0: 0.26, s1: 0.24, g: 3.2, drag: 2.2, spin: 2.6 }),
  puff: D(PUFF, '#fff6ea', { life: 0.75, s0: 0.16, s1: 0.5, g: -0.4, drag: 3.2, spin: 0.7, alpha: 0.92 }),
  steam: D(PUFF, '#fffaf0', { life: 1.7, s0: 0.22, s1: 0.8, g: -0.5, drag: 1.8, spin: 0.35, alpha: 0.8 }),
  flame: D(FLAME, '#ff9a3c', { life: 0.9, s0: 0.34, s1: 0.16, g: 0, drag: 2, spin: -3, lit: 0.45, glow: 1.25 }),
  blot: D(BLOT, '#1b1c28', { life: 1.1, s0: 0.12, s1: 0.2, g: 5, drag: 1.4, spin: 0.3, alpha: 0.95 }),
  ring: D(RING, '#ffffff', { life: 0.5, vary: 0, s0: 0.4, s1: 2.2, spin: 0, alpha: 0.85, lit: 0.2 }),
  wave: D(RING, '#ffffff', { life: 0.55, vary: 0, s0: 0.5, s1: 2.6, spin: 0, alpha: 0.9, lit: 0.2, flat: 1 }),
  seal: D(SEAL, '#c23a2c', { life: 1.3, vary: 0, s0: 0.42, s1: 0.4, spin: 0, alpha: 0.96 }),
  shard: D(SHARD, '#e9f1f8', { life: 0.8, s0: 0.17, s1: 0.13, g: 8, drag: 0.9, spin: 4 }),
  orb: D(GLOW, '#fff0c0', { life: 0.34, vary: 0, s0: 0.34, s1: 0.42, g: 0.5, mode: THROW, spin: 0, lit: 0.6, alpha: 1, glow: 1.2 }),
  dizzy: D(STAR, '#ffe08a', { life: 1.5, vary: 0, s0: 0.16, s1: 0.13, mode: ORBIT, spin: 0.4, lit: 0.3, glow: 1.2 }),
  burst: D(BURST, '#ffe9b0', { life: 0.42, vary: 0, s0: 0.7, s1: 1.9, spin: 0, lit: 0.35, glow: 1.15 }), // a blow: rays of a dry brush that shoot out and let go in the middle
  comet: D(COMET, '#ff9a3c', { life: 0.5, vary: 0, s0: 0.5, s1: 0.6, spin: -2, lit: 0.2, glow: 1.05 }), // a ball with a licking tail, along its way
  blossom: D(BLOSSOM, '#ffb7cb', { life: 1.2, vary: 0.2, s0: 0.34, s1: 0.42, g: 0.6, drag: 2, spin: 0.7 }),
  moon: D(MOON, '#c9ccff', { life: 0.9, vary: 0, s0: 0.6, s1: 0.7, spin: 0, lit: 0.35, glow: 1.15 }),
  swirl: D(SWIRL, '#ffffff', { life: 0.8, vary: 0, s0: 0.5, s1: 1.7, spin: 1.4, alpha: 0.9 }), floor: D(SWIRL, '#ffffff', { life: 0.9, vary: 0, s0: 0.8, s1: 2.4, spin: 0, flat: 1, alpha: 0.85 }),
  scales: D(SCALES, '#a9d6fb', { life: 0.9, vary: 0, s0: 1.2, s1: 1.35, spin: 0, lit: 0.15 }), // the wave pattern of an old plate, that stops a blow
  crack: D(CRACK, '#ffe0a8', { life: 1.1, vary: 0, s0: 1.4, s1: 1.8, spin: 0, flat: 1 }),
  cloud: D(CLOUD, '#ffffff', { life: 1, s0: 0.5, s1: 0.75, g: -0.2, drag: 2.4, spin: 0 }),
  crown: D(CROWN, '#9fdcf6', { life: 0.62, vary: 0.1, s0: 0.9, s1: 1.3, spin: -4 }), // water that jumps up out of the ground
  feather: D(FEATHER, '#fff6d8', { life: 1, s0: 0.3, s1: 0.28, g: 1.4, drag: 2, spin: -2 }),
  bubble: D(BUBBLE, '#cfeffd', { life: 1.1, s0: 0.12, s1: 0.2, g: -0.7, drag: 2, spin: 0 }),
  note: D(NOTE, '#fff0c0', { life: 1.1, s0: 0.24, s1: 0.28, g: -0.5, drag: 1.6, spin: 0, glow: 1.1 }),
};

// ---- strokes. draw: seconds until it is drawn; stay: seconds until its tail starts to go; wave: how far it swings, in m; twist: how it turns like cloth
const SILK = 0, INK = 1, FIRE = 2, BEAM = 3, WIND = 4, SLASH = 5, CURL = 6, BOLT = 7, VINE = 8, JET = 9;
const T = (kind, color, color2, o) => ({ kind, color: new THREE.Color(color), color2: new THREE.Color(color2), life: 0.8, width: 0.1, draw: 0.25, stay: 0.35, wave: 0, twist: 0, alpha: 1, lit: 0, glow: 1, ...o });
export const STROKES = {
  silk: T(SILK, '#a9d6fb', '#f4fbff', { life: 1.7, width: 0.11, draw: 0.75, stay: 0.85, wave: 0.12, twist: 1.1, alpha: 0.94 }),
  ink: T(INK, '#171925', '#5d6272', { life: 1.35, width: 0.5, draw: 0.3, stay: 0.62, alpha: 0.97 }),
  fire: T(FIRE, '#ff7a24', '#ffe28a', { life: 0.85, width: 0.3, draw: 0.2, stay: 0.24, lit: 0.45, glow: 1.25 }),
  beam: T(BEAM, '#ffe9b0', '#ffffff', { life: 0.8, width: 0.12, draw: 0.3, stay: 0.4, lit: 0.8, alpha: 0.8 }),
  wind: T(WIND, '#ffffff', '#ffffff', { life: 0.5, width: 0.03, draw: 0.18, stay: 0.18, alpha: 0.8 }),
  slash: T(SLASH, '#d9ffb8', '#ffffff', { life: 0.34, width: 0.16, draw: 0.1, stay: 0.12, lit: 0.25, glow: 1.1 }),
  bolt: T(BOLT, '#ffe26a', '#ffffff', { life: 0.34, width: 0.17, draw: 0.05, stay: 0.24, wave: 0.34, lit: 0.5, glow: 1.25 }), // wave: how far it jumps aside
  vine: T(VINE, '#5f9a3a', '#b9e07a', { life: 1.3, width: 0.26, draw: 0.4, stay: 0.85 }),
  jet: T(JET, '#58b4e6', '#eefaff', { life: 0.9, width: 0.24, draw: 0.2, stay: 0.4, alpha: 0.95 }),
  curl: T(CURL, '#fff8ec', '#f3dcc0', { life: 1.5, width: 0.16, draw: 0.7, stay: 0.75, wave: 0.07, alpha: 0.85 }),
};

const BLEND = { transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const OUT = 'gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - add));';
const NOISE = `float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
      float cut(float d) { return clamp(d / max(fwidth(d), 1e-5) + 0.5, 0.0, 1.0); }`;

const known = new WeakMap(); // one painter for a scene, whoever asks for it
export function paintOf(scene, look) { let p = known.get(scene); if (!p || p.gone) { p = createPaint(scene, look); known.set(scene, p); } p.users++; return p; }

export function createPaint(scene, look = null) {
  const U = { time: { value: 0 } }, quad = new THREE.PlaneGeometry(1, 1); let time = 0, much = 1, tier = '';
  const pool = (n, names, geo) => { const l = names.map(k => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, b); return b; }); for (let i = 0; i < n; i++) l[0].array[i * 4 + 3] = -99; geo.instanceCount = n; return { l, n, head: 0, end: 0, from: 0, fresh: 0 }; };
  const put = (b, i, x, y, z, w) => { const a = b.array, o = i * 4; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = w; };
  const next = P => { const i = P.head; P.head = (i + 1) % P.n; if (P.fresh < P.n) P.fresh++; return i; };
  function send(P) { // only what is new goes to the graphics card
    if (!P.fresh) return; const k = P.fresh, all = P.from + k > P.n;
    for (const b of P.l) { if (all || b.updateRanges.length > 6) { b.clearUpdateRanges(); b.addUpdateRange(0, P.n * 4); } else b.addUpdateRange(P.from * 4, k * 4); b.needsUpdate = true; }
    P.from = P.head; P.fresh = 0;
  }

  // ------------------------------------------------------------ small shapes
  const g1 = new THREE.InstancedBufferGeometry(); g1.index = quad.index; g1.setAttribute('position', quad.attributes.position);
  const S = pool(520, ['aP', 'aV', 'aC', 'aS', 'aM'], g1);
  const dots = new THREE.Mesh(g1, new THREE.ShaderMaterial({ ...BLEND, uniforms: U,
    vertexShader: `
      uniform float time; attribute vec4 aP, aV, aC, aS, aM; varying vec2 q; flat varying vec4 vC; flat varying vec4 vI; varying float vD;
      void main() {
        float age = time - aP.w, k = age / aV.w, kind = floor(aS.w), r = fract(aS.w), flat0 = step(9.5, aM.x), mode = aM.x - flat0 * 10.0, drag = aM.y;
        if (k < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float o = 1.0 - k, ease = 1.0 - o * o * o, slow = exp(-drag * age); vec3 p = aP.xyz, v = aV.xyz;
        if (mode == 1.0) { float w = o * o * 2.6; float e = 1.0 - k * k * (3.0 - 2.0 * k); p += vec3(v.x * cos(w) + v.z * sin(w), v.y, v.z * cos(w) - v.x * sin(w)) * e; }
        else if (mode == 2.0) { float w = r * 6.2832 + v.y * age; p += vec3(cos(w) * v.x, v.z * age, sin(w) * v.x); }
        else if (mode == 3.0) { float e = k * (0.55 + 0.45 * k); p += v * e; p.y += aS.z * 4.0 * k * o; }
        else p += v * (1.0 - slow) / drag - vec3(0.0, aS.z * (age - (1.0 - slow) / drag) / drag, 0.0);
        if (kind == 3.0 || kind == 4.0) p.xz += vec2(sin(age * 3.1 + r * 50.0), cos(age * 2.7 + r * 90.0)) * 0.12 * min(1.0, age * 1.4);
        float size = mix(aS.x, aS.y, ease), tone = 1.0; vec2 c = position.xy;
        if (kind == 1.0) size *= smoothstep(0.0, 0.16, k) * smoothstep(1.0, 0.45, k);
        else if (kind == 9.0) size *= 1.0 + 0.9 * (1.0 - smoothstep(0.0, 0.14, k)); // the stamp comes down
        else if (kind == 13.0 || (kind > 16.5 && kind < 19.5) || kind == 21.0) size *= 1.0; // these open by themselves
        else if (kind != 8.0 && kind != 0.0 && kind != 5.0) size *= smoothstep(0.0, 0.1, k) * smoothstep(1.0, 0.75, k);
        q = position.xy * 2.0; vC = aC; vI = vec4(kind, k, aM.w, r);
        if (flat0 > 0.5) { vec4 m = viewMatrix * vec4(p + vec3(c.x, 0.0, -c.y) * size, 1.0); vD = -m.z; m.z += 0.05; gl_Position = projectionMatrix * m; return; }
        vec4 m = viewMatrix * vec4(p, 1.0); float a = 0.0;
        if (aM.z < -0.5) { // along its way; a flame only stands up
          vec3 n = (viewMatrix * vec4(v * slow - vec3(0.0, aS.z * (1.0 - slow) / drag, 0.0), 0.0)).xyz; if (mode == 3.0) n = (viewMatrix * vec4(v * (0.55 + 0.9 * k) + vec3(0.0, aS.z * 4.0 * (1.0 - 2.0 * k), 0.0), 0.0)).xyz; if (aM.z < -3.5) n = vec3(0.0, 1.0, 0.0); else if (aM.z < -2.5) n = vec3(sin(age * 9.0 + r * 30.0) * 0.12, 1.0, 0.0);
          float l = length(n.xy); vec2 d = l > 0.01 ? n.xy / l : vec2(0.0, 1.0); c.y *= aM.z > -1.5 ? 1.0 + min(l, 12.0) * 0.45 : aM.z < -3.5 ? 1.0 : aM.z < -2.5 ? 1.5 : 1.0; if (aM.z < -3.5) c.y += 0.46; else if (aM.z < -2.5) c.y += 0.4; c = d * c.y + vec2(d.y, -d.x) * c.x;
        } else {
          a = (kind == 1.0 || kind == 9.0 ? (r - 0.5) * 0.5 : kind == 16.0 || kind == 20.0 || kind > 22.5 ? (r - 0.5) * 0.3 : r * 6.283) + age * aM.z * (r > 0.5 ? 1.0 : -1.0);
          if (kind == 3.0 || kind == 4.0 || kind == 10.0) { float t = cos(age * (3.0 + aM.z) * (0.7 + r * 0.6) + r * 40.0); c.x *= mix(0.25, 1.0, abs(t)); }
          c = mat2(cos(a), sin(a), -sin(a), cos(a)) * c;
        }
        m.xy += c * size; vD = -m.z; gl_Position = projectionMatrix * m;
        vec4 d2 = projectionMatrix * vec4(m.xy, min(m.z + size * 0.45, -0.3), 1.0); gl_Position.z = d2.z / d2.w * gl_Position.w; // in front of the ground it stands on
      }`,
    fragmentShader: `
      varying vec2 q; flat varying vec4 vC, vI; varying float vD; ${NOISE}
      void main() {
        float kind = vI.x, k = vI.y, add = vI.z, r = vI.w, l = length(q), a = 0.0; vec3 c = vC.rgb, hot = vec3(max(c.r, max(c.g, c.b)));
        if (kind > 12.5) {
          float t = atan(q.y, q.x), T = t / 6.2832;
          if (kind < 13.5) { float s = T * 14.0 + r * 14.0, i = mod(floor(s), 14.0), u = abs(fract(s) - 0.5), m = 0.5 + 0.48 * h1(vec2(i, floor(r * 31.0))); a = cut(min((0.42 * (1.0 - l / m) + 0.03 - u) * max(l, 0.1), l - k * k * m * 0.95)) * step(l, m); a = max(a, cut(0.28 * (1.0 - k * 1.7) - l)); c = mix(c, hot * 1.05, smoothstep(0.4, 0.06, l)); a *= 1.0 - smoothstep(0.7, 1.0, k); }
          else if (kind < 14.5) { float y = clamp((q.y + 1.0) / 1.42, 0.0, 1.0), n = ns(vec2(q.x * 3.0 + r * 20.0, q.y * 2.4 + k * 15.0)), f = max(0.5 - length(q - vec2(0.0, 0.42)), q.y < 0.42 ? 0.48 * pow(y, 1.25) - abs(q.x) - (1.0 - y) * n * 0.42 : -1.0); a = cut(f); c = mix(c * vec3(0.86, 0.62, 0.62), c, smoothstep(0.03, 0.1, f)); c = mix(c, mix(c, hot, 0.5), smoothstep(0.17, 0.25, f)); c = mix(c, vec3(1.15, 1.1, 0.95), smoothstep(0.33, 0.39, f)); }
          else if (kind < 15.5) { float z = abs(cos(t * 2.5)), m = 0.46 + 0.46 * pow(z, 0.55) - 0.1 * smoothstep(0.95, 1.0, z), f = m * mix(0.35, 1.0, smoothstep(0.0, 0.4, k)) - l; a = cut(f) * (1.0 - smoothstep(0.75, 1.0, k)); c = mix(c * vec3(0.98, 0.7, 0.78), mix(c, vec3(1.0), 0.5), smoothstep(0.12, 0.72, l)) * mix(0.84, 1.0, smoothstep(0.08, 0.3, z)); c = mix(c, vec3(1.0, 0.8, 0.32), cut(0.17 - l)); }
          else if (kind < 16.5) { float f = min(0.84 - l, length(q - vec2(0.34, 0.16)) - 0.62); a = max(cut(f), 0.3 * max(0.0, 1.0 - l) * (1.0 - k)); c = mix(c, hot * 1.08, smoothstep(0.02, 0.2, f)); }
          else if (kind < 17.5) { float s = t * 3.0 + log(l + 0.03) * 5.5 - k * 9.0 + r * 6.2832, h = ns(vec2(l * 11.0, cos(t) * 2.0 + r * 9.0)), f = min((sin(s) * 0.5 + 0.08 - k * 0.45 + (h - 0.5) * 0.5) * 0.4, (0.97 - l) * 0.6); a = cut(f) * smoothstep(0.04, 0.24, l) * smoothstep(1.0, 0.72, l) * smoothstep(0.0, 0.12, k) * (1.0 - k * k); c = mix(c * 0.86, hot, smoothstep(0.04, 0.2, f)); }
          else if (kind < 18.5) { vec2 g = q * 2.6; float ro = floor(g.y * 4.0) - 1.0, o = mod(ro, 2.0) * 0.5; float d = length(vec2(fract(g.x + o) - 0.5, g.y - ro * 0.25)); if (d > 0.5) { ro += 1.0; o = mod(ro, 2.0) * 0.5; d = length(vec2(fract(g.x + o) - 0.5, g.y - ro * 0.25)); }
            float n = max(max(cut(0.035 - abs(d - 0.45)), cut(0.026 - abs(d - 0.3))), cut(0.07 - d)), m = cut(0.04 - abs(l - 0.9)); a = cut(0.94 - l) * (0.2 + 0.62 * n + 0.16 * smoothstep(0.4, 0.95, l)); a = max(a, m) * smoothstep(l - 0.2, l + 0.1, k * 5.0) * (1.0 - smoothstep(0.62, 1.0, k)); c = mix(c, hot * 1.05, max(n * 0.65, m)); }
          else if (kind < 19.5) { float s = T * 7.0 + r * 7.0 + 0.5 * (ns(vec2(l * 5.0 + r * 50.0, floor(r * 60.0))) - 0.5), i = mod(floor(s), 7.0), u = abs(fract(s) - 0.5) * l * 0.9, m = (0.56 + 0.4 * h1(vec2(i, floor(r * 41.0)))) * smoothstep(0.0, 0.14, k), w = 0.05 * (1.0 - l / max(m, 0.01)) + 0.004; a = cut(w - u) * step(l, m); c = mix(hot, c * 0.16, cut(w * 0.6 - u)); a *= 1.0 - smoothstep(0.55, 1.0, k); }
          else if (kind < 20.5) { vec2 p = q - vec2(0.05, 0.06); float d = length(p), f = max(max(0.34 - length(q - vec2(-0.5, -0.16)), 0.5 - d), max(0.3 - length(q - vec2(0.56, -0.2)), 0.16 - length(vec2(max(abs(q.x) - 0.62, 0.0), q.y + 0.33)))), sp = abs(fract(d * 3.1 - atan(p.y, p.x) / 6.2832) - 0.5); a = cut(f) * (1.0 - k * k); c *= mix(0.84, 1.0, smoothstep(-0.32, -0.12, q.y)); c = mix(c, c * 0.72, cut(0.085 - sp) * step(d, 0.4) * step(0.05, d)); }
          else if (kind < 21.5) { float y = q.y * 0.5 + 0.5, x = q.x / (0.56 + 0.44 * y), s = x * 4.5 + r * 30.0, j = 0.3 + 0.7 * pow(abs(sin(s * 1.5708)), 1.4) * (0.45 + 0.55 * h1(vec2(floor(s * 0.5), floor(r * 47.0)))), h = (1.0 - 0.5 * x * x) * j * smoothstep(0.0, 0.3, k) * (1.0 - smoothstep(0.5, 1.0, k)), f = min(h - y, (1.0 - abs(x)) * 0.4); a = cut(f) * 0.94; c = mix(c * 0.86, c, step(0.5, ns(vec2(x * 7.0, y * 2.0 - k * 5.0)))); c = mix(c, vec3(1.0), 0.8 * smoothstep(0.13, 0.03, f)); }
          else if (kind < 22.5) { float y = q.y * 0.5 + 0.5, x = q.x + 0.09 * sin(y * 3.0), w = 0.34 * pow(max(0.0, sin(3.1416 * pow(y, 0.8))), 0.7) * (0.86 + 0.14 * sin(y * 34.0 + abs(x) * 9.0)); a = max(cut(w - abs(x)), cut(0.025 - abs(x)) * step(abs(q.y), 0.96)); c = mix(c * (x > 0.0 ? 0.84 : 1.0), hot, cut(0.03 - abs(x))); }
          else if (kind < 23.5) { float n = smoothstep(0.55, 0.9, l); a = cut(0.92 - l) * (0.12 + 0.75 * n * n); float g = cut(0.15 - length(q - vec2(-0.34, 0.4))); a = max(a, g); c = mix(c, hot * 1.05, max(g, n * 0.5)); }
          else { vec2 p = q - vec2(-0.24, -0.52); float f = 0.27 - length(vec2(p.x * 0.86 - p.y * 0.3, p.y * 1.3)); f = max(f, min(0.055 - abs(q.x + 0.02), min(q.y + 0.5, 0.78 - q.y))); f = max(f, min(0.09 - abs(q.y - 0.62 + (q.x + 0.02) * 0.9), min(q.x + 0.02, 0.44 - q.x))); a = cut(f); c = mix(c, hot, step(0.08, f)); }
        }
        else if (kind < 0.5) { float e = max(0.0, 1.0 - l); a = e * e * (0.75 + 0.9 * e * e) * smoothstep(0.0, 0.12, k) * (1.0 - k * k); c = mix(c, hot, e * e * 0.7); }
        else if (kind < 1.5) { vec2 b = sqrt(abs(q) + 1e-4); float f = 1.0 - b.x - b.y; a = cut(f) + 0.35 * max(0.0, 1.0 - l * 1.4); a = min(a, 1.0); c = mix(c, hot * 1.05, smoothstep(0.0, 0.5, f)); }
        else if (kind < 2.5) { float y = q.y * 0.5 + 0.5, w = 0.62 * sqrt(max(0.0, 1.0 - y)) * smoothstep(0.0, 0.32, y); a = cut(w - abs(q.x)); c = mix(c, vec3(1.0), 0.65 * smoothstep(0.12, 0.0, length(q - vec2(-0.16, -0.25)) - 0.12)); }
        else if (kind < 3.5) { float y = q.y * 0.5 + 0.5, w = 0.72 * pow(max(0.0, sin(3.1416 * pow(y, 0.72))), 0.7); a = cut(w - abs(q.x)) * cut(0.94 - y + abs(q.x) * 0.5); c = mix(c * vec3(1.0, 0.86, 0.9), mix(c, vec3(1.0), 0.45), smoothstep(-0.2, 0.35, q.x + 0.4 * y)); }
        else if (kind < 4.5) { float y = q.y * 0.5 + 0.5, w = 0.3 * pow(max(0.0, sin(3.1416 * pow(y, 0.65))), 0.9); a = cut(w - abs(q.x)); c *= q.x > 0.0 ? 1.12 : 0.82; }
        else if (kind < 5.5) { // a round cloud in two flat tones that falls apart into curls
          float t = atan(q.y, q.x), e = 0.8 + 0.09 * sin(t * 5.0 + r * 40.0) + 0.07 * sin(t * 3.0 - r * 70.0) - l, n = ns(q * 2.6 + r * 30.0), g = k * k; float f = min(e, n + 0.75 - g * 1.5); a = cut(f) * (1.0 - g * g);
          c = mix(c * vec3(0.8, 0.84, 0.93), c, smoothstep(-0.28, -0.2, dot(q, vec2(-0.35, 0.94)) + 0.2 * n)); }
        else if (kind < 6.5) { float y = q.y * 0.5 + 0.5, s = sin(k * 34.0 + r * 40.0) * 0.12 * y, w = 0.56 * pow(max(0.0, 1.0 - y), 0.8) * sqrt(smoothstep(0.0, 0.3, y)) * 1.35; float f = w - abs(q.x - s); a = cut(f); c = mix(c * vec3(1.0, 0.62, 0.5), c, smoothstep(0.02, 0.12, f)); c = mix(c, vec3(1.25, 1.1, 0.72), smoothstep(0.17, 0.26, f + 0.12 * (0.5 - y))); }
        else if (kind < 7.5) { float t = atan(q.y, q.x), f = 0.52 + 0.17 * ns(vec2(t * 1.6 + r * 60.0, r * 9.0)) + 0.24 * pow(ns(vec2(t * 3.6 + r * 20.0, 4.0)), 3.0) - l; a = cut(f) * (1.0 - smoothstep(0.7, 1.0, k)); c = mix(c, c * 2.2 + 0.05, smoothstep(0.1, 0.35, f) * 0.35); }
        else if (kind < 8.5) { float w = 0.075 * (1.0 - k) + 0.006; a = cut(w - abs(l - 0.88)) * (1.0 - k * k); c = mix(c, hot, 0.35); a = max(a, 0.2 * (1.0 - k) * smoothstep(0.55, 0.88, l) * step(l, 0.88)); }
        else if (kind < 9.5) { vec2 b = abs(q); float e = 0.86 - max(b.x, b.y) - 0.05 * ns(q * 9.0 + r * 20.0), n = min(abs(max(b.x, b.y) - 0.62) - 0.045, 9.0); float s = length(vec2(q.x + 0.12, q.y - 0.05)), t = atan(q.y - 0.05, q.x + 0.12), sp = abs(fract(s * 3.0 - t / 6.2832) - 0.5) - 0.2; a = cut(e); if (max(b.x, b.y) < 0.56) a *= 1.0 - 0.92 * cut(-sp) * step(s, 0.5); a *= mix(1.0, cut(n), 0.85); a *= 0.82 + 0.18 * step(0.25, ns(q * 14.0 + r)); a *= 1.0 - smoothstep(0.72, 1.0, k); }
        else if (kind < 10.5) { float f = min(min(q.y + 0.62, 0.72 - q.y * 0.6 - q.x * 1.05), 0.6 - q.y * 0.35 + q.x * 1.2); a = cut(f); c *= q.x + q.y * 0.4 > 0.0 ? 1.08 : 0.82; }
        else if (kind < 11.5) { float y = q.y * 0.5 + 0.5, w = 0.34 * sin(3.1416 * pow(y, 1.5)); a = cut(w - abs(q.x)); c = mix(c, hot * 1.1, 0.55); }
        else { a = cut(0.62 - l) + 0.4 * max(0.0, 1.0 - l); a = min(1.0, a) * smoothstep(1.0, 0.7, k); c = mix(c, hot, 0.5 * step(l, 0.4)); }
        a *= vC.a * smoothstep(0.5, 1.4, vD); if (a < 0.004) discard;
        ${OUT}
      }` }));

  // ------------------------------------------------------------ strokes
  const SEG = 40, g2 = new THREE.InstancedBufferGeometry(), sp = new Float32Array((SEG + 1) * 6), ix = [];
  for (let i = 0; i <= SEG; i++) { sp[i * 6] = sp[i * 6 + 3] = i / SEG; sp[i * 6 + 1] = -1; sp[i * 6 + 4] = 1; if (i < SEG) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  g2.setIndex(ix); g2.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const L = pool(56, ['bA', 'bB', 'bC', 'bD', 'bE', 'bF', 'bG'], g2);
  const lines = new THREE.Mesh(g2, new THREE.ShaderMaterial({ ...BLEND, uniforms: U,
    vertexShader: `
      uniform float time; attribute vec4 bA, bB, bC, bD, bE, bF, bG; varying vec4 vS; flat varying vec4 vC, vG, vI; varying float vD;
      float age, r, kd; float hs(float n) { return fract(sin(n * 91.7) * 4375.5) - 0.5; } vec3 h3(float n) { return vec3(hs(n), hs(n + 17.3), hs(n + 41.9)); }
      vec3 way(float u) { float o = 1.0 - u; vec3 p = bA.xyz * o * o * o + bB.xyz * 3.0 * o * o * u + bC.xyz * 3.0 * o * u * u + bD.xyz * u * u * u; if (kd == 7.0) { float s = u * 10.0, i = floor(s), n = floor(age * 15.0) * 13.0 + r * 70.0; p += mix(h3(i + n), h3(i + 1.0 + n), fract(s)) * 2.0 * bF.z * sin(3.1416 * clamp(u, 0.0, 1.0)); } else if (bF.z > 0.0) { float w = u * 9.0 - age * 3.4 + r * 40.0; p += vec3(sin(w), 0.5 * cos(w * 0.8 + 1.0), cos(w * 1.1)) * bF.z * (0.25 + 0.75 * u); } return p; }
      void main() {
        age = time - bA.w; float k = age / bB.w, kind = floor(bD.w), v = position.y; r = fract(bD.w); kd = kind; if (k < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float h = clamp(age / bF.x, 0.0, 1.0); h = 1.0 - (1.0 - h) * (1.0 - h); float t = clamp((age - bF.y) / max(0.05, bB.w - bF.y), 0.0, 1.0); t = t * t * (kind == 1.0 ? 0.0 : 0.96);
        float u = mix(t, max(h, t + 0.001), position.x); vec3 p = way(u), d = normalize(way(min(1.0, u + 0.02)) - way(max(0.0, u - 0.02)) + 1e-5), eye = normalize(cameraPosition - p), s = normalize(cross(d, eye) + 1e-5), n = cross(s, d); float turn = 1.0, w = bC.w, e = position.x;
        if (bF.w != 0.0) { float q = bF.w * (u * 5.0 - age * 1.6) + r * 9.0; turn = cos(q); s = normalize(s * (abs(turn) < 0.2 ? 0.2 : turn) + n * sin(q) * 0.55); w *= 0.35 + 0.65 * abs(turn); }
        if (kind == 0.0) w *= smoothstep(0.0, 0.12, e) * (0.75 + 0.25 * smoothstep(1.0, 0.9, e)); else if (kind == 1.0) w *= 0.12 + 0.88 * pow(sin(3.1416 * clamp(pow(u, 0.62) * 0.93 + 0.05, 0.0, 1.0)), 0.75) * (0.88 + 0.12 * sin(u * 17.0 + r * 30.0));
        else if (kind == 2.0) w *= sin(3.1416 * pow(clamp(e, 0.0, 1.0), 1.6) * 0.93 + 0.05); else if (kind == 5.0) w *= sin(3.1416 * u); else if (kind == 7.0) w *= smoothstep(0.0, 0.05, e) * (1.0 - 0.55 * u); else if (kind == 8.0) w *= smoothstep(0.0, 0.1, e) * smoothstep(1.0, 0.86, e); else if (kind == 9.0) w *= smoothstep(0.0, 0.08, e) * (0.6 + 0.4 * u) * smoothstep(1.0, 0.93, e); else if (kind == 6.0) w *= smoothstep(0.0, 0.3, e) * smoothstep(1.0, 0.55, e) * (0.6 + u); else w *= smoothstep(0.0, 0.25, e) * smoothstep(1.0, 0.6, e);
        p += s * v * w; vec4 m = viewMatrix * vec4(p, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; vS = vec4(u * length(bD.xyz - bA.xyz) * 1.25, v, k, e); vC = bE; vG = bG; vI = vec4(kind, r, turn, bC.w);
      }`,
    fragmentShader: `
      uniform float time; varying vec4 vS; flat varying vec4 vC, vG, vI; varying float vD; ${NOISE}
      void main() {
        float kind = vI.x, r = vI.y, add = vG.a, e = 1.0 - abs(vS.y), a = 1.0, k = vS.z, l = vS.x / max(vI.w, 0.02); vec3 c = vC.rgb, d = vG.rgb;
        if (kind < 0.5) { float b = sin(l * 1.3 + vS.y * 1.2 + r * 20.0); a = cut(e) * (0.86 + 0.14 * smoothstep(0.0, 0.2, 0.2 - e)); c = mix(c, d, smoothstep(-0.2, 0.9, b) * 0.75 + 0.12); c *= vI.z < 0.0 ? 0.84 : 1.0; c = mix(c, vec3(0.93, 0.8, 0.5), cut(0.13 - e) * 0.75); a *= smoothstep(1.0, 0.75, k); } // satin with a gold edge
        else if (kind < 1.5) { // a full brush: wet at the start, hairs at the end, thin at the sides
          float hair = ns(vec2(l * 0.55 + r * 40.0, vS.y * 13.0 + r * 9.0)), wet = ns(vec2(l * 0.8, vS.y * 2.0 + r * 30.0)), dry = smoothstep(0.35, 1.0, vS.w) * 0.72 + k * k * 0.9; float f = min(e * 2.2 + (hair - 0.5) * 0.35, hair * 0.75 + 0.55 - dry); a = cut(f - 0.06) * vC.a; c = mix(c, d, smoothstep(0.35, 0.95, hair) * (0.12 + 0.6 * vS.w) + 0.12 * wet); a *= smoothstep(1.0, 0.72, k); }
        else if (kind < 2.5) { float n = ns(vec2(l * 0.9 - time * 7.0, vS.y * 1.6 + r * 20.0)) * 0.65 + ns(vec2(l * 2.1 - time * 11.0, vS.y * 3.0)) * 0.35, f = e * 1.25 - n * 0.62 - (1.0 - vS.w) * 0.3 - k * 0.25; a = cut(f); c = mix(c * vec3(1.0, 0.55, 0.42), c, smoothstep(0.03, 0.12, f)); c = mix(c, d, smoothstep(0.2, 0.34, f)); c = mix(c, vec3(1.15, 1.1, 0.95), smoothstep(0.46, 0.6, f)); }
        else if (kind < 3.5) { a = e * e * (3.0 - 2.0 * e) * smoothstep(0.0, 0.2, vS.w) * smoothstep(1.0, 0.8, vS.w) * (1.0 - k * k); c = mix(c, d, e * e); }
        else if (kind < 4.5) { float n = ns(vec2(l * 0.25 + r * 30.0, vS.y * 3.0)); a = cut(min(e, n * 0.7 + 0.5 - k)); }
        else if (kind < 5.5) { float o = vS.y * 0.5 + 0.5; a = cut(1.0 - o) * smoothstep(0.0, 0.85, o) * smoothstep(1.0, 0.6, k); c = mix(c, d, smoothstep(0.45, 0.95, o)); }
        else if (kind > 6.5 && kind < 7.5) { a = max(cut(e - 0.66), e * e * 0.55) * step(0.2, fract(sin(floor(time * 26.0) + r * 40.0) * 43.7)) * (1.0 - smoothstep(0.8, 1.0, k)); c = mix(c, d * 1.1, smoothstep(0.5, 0.75, e)); }
        else if (kind > 7.5 && kind < 8.5) { float s = l * 0.62 + r * 9.0, i = mod(floor(s), 2.0) < 0.5 ? 1.0 : -1.0; vec2 p = vec2((fract(s) - 0.5) * 1.6, i * vS.y - 0.5); p = vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6); float f = 0.4 - length(p * vec2(0.8, 1.5)), n = 0.15 - abs(vS.y + 0.12 * sin(l * 1.9)); a = max(cut(f), cut(n)) * smoothstep(1.0, 0.85, k); c = mix(c * 0.72, mix(c, d, smoothstep(0.0, 0.3, f)), step(n, 0.0)); c *= n < 0.0 ? 0.8 + 0.2 * smoothstep(0.02, 0.05, abs(p.y)) : 1.0; }
        else if (kind > 8.5) { float n = ns(vec2(l * 0.8 - time * 10.0, vS.y * 2.6 + r * 20.0)), f = e - 0.1 - 0.34 * n * (0.35 + 0.65 * vS.w) - k * k * 0.5; a = cut(f) * smoothstep(1.0, 0.8, k); c = mix(c * 0.82, c, smoothstep(0.1, 0.34, f)); c = mix(c, d, smoothstep(0.6, 0.85, n) * 0.7); c = mix(c, vec3(1.0), 0.85 * smoothstep(0.12, 0.03, f)); }
        else { float n = ns(vec2(l * 0.5 - time * 0.5 + r * 20.0, vS.y * 1.3)); a = cut(min(e * 1.2, n + 0.62 - k * k * 1.3)) * (1.0 - k * k); c = mix(d, c, smoothstep(-0.35, -0.2, vS.y)); }
        a *= vC.a * smoothstep(0.5, 1.4, vD); if (a < 0.004) discard;
        ${OUT}
      }` }));
  for (const [m, n, o] of [[dots, 'echo_dots', 8], [lines, 'echo_strokes', 7]]) { m.name = n; m.renderOrder = o; m.frustumCulled = false; m.visible = false; m.userData.first = true; /* look.js makes its paint before the scenery's: a fight without it is a fight without its effects */ scene.add(m); }

  // ------------------------------------------------------------ by hand
  function dot(d, x, y, z, vx = 0, vy = 0, vz = 0, scale = 1, delay = 0, color = null) {
    const i = next(S), life = d.life * (1 - d.vary * Math.random()), c = color ? (color.isColor ? color : C1.set(color)) : d.color, l = S.l;
    put(l[0], i, x, y, z, time + delay); put(l[1], i, vx, vy, vz, life); put(l[2], i, c.r * d.glow, c.g * d.glow, c.b * d.glow, d.alpha);
    put(l[3], i, d.s0 * scale, d.s1 * scale, d.g, d.kind + Math.random() * 0.98); put(l[4], i, d.mode + d.flat * 10, Math.max(0.01, d.drag), d.spin, d.lit); const e = time + delay + life; if (e > S.end) S.end = e;
  }
  function spray(d, x, y, z, n, speed, up, { spread = 0.1, scale = 1, delay = 0, color = null, vx = 0, vz = 0 } = NONE) {
    const m = Math.max(1, Math.round(n * much)), a0 = Math.random() * TAU;
    for (let i = 0; i < m; i++) { const a = a0 + (i + R(0.35)) / m * TAU, s = speed * rnd(0.6, 1.1), u = Math.sin(a), w = Math.cos(a), k = Array.isArray(color) ? color[i % color.length] : color; dot(d, x + u * spread, y + R(spread * 0.4), z + w * spread, u * s + vx, up * rnd(0.5, 1.15), w * s + vz, scale * rnd(0.75, 1.15), delay * Math.random(), k); }
  }
  function stroke(d, a, b, c, e, { width = 1, life = 1, delay = 0, color = null, color2 = null, alpha = 1, wave = 1, twist = 1 } = NONE) {
    const i = next(L), l = L.l, T2 = d.life * life, k = color ? C1.set(color) : d.color, q = color2 ? C2.set(color2) : d.color2, g = d.glow;
    put(l[0], i, a[0], a[1], a[2], time + delay); put(l[1], i, b[0], b[1], b[2], T2); put(l[2], i, c[0], c[1], c[2], d.width * width); put(l[3], i, e[0], e[1], e[2], d.kind + Math.random() * 0.98);
    put(l[4], i, k.r * g, k.g * g, k.b * g, d.alpha * alpha); put(l[5], i, d.draw * life, d.stay * life, d.wave * wave, d.twist * twist); put(l[6], i, q.r * g, q.g * g, q.b * g, d.lit); const f = time + delay + T2; if (f > L.end) L.end = f;
  }
  const api = {
    dots: DOTS, strokes: STROKES, users: 0, gone: false, dot, spray, stroke, group: [dots, lines],
    // the same recipe with other numbers, for this one time: fly(D.comet, 0.4, 0.8) = it takes 0.4 s along its way, in a bow of 0.8 m
    as(d, o) { return Object.assign(ONCE, BARE, d, o); }, fly(d, sec, bow = 0.4, o) { return Object.assign(ONCE, BARE, d, { mode: THROW, life: sec, vary: 0, g: bow }, o); }, few: n => Math.max(1, Math.round(n * much)),
    get time() { return time; }, get much() { return much; }, get busy() { return time < S.end || time < L.end; },
    // both arena and rise may call it in the same frame: the clock goes on only once
    update(dt, t) { if (t !== undefined && t === api.at) return; api.at = t; if (dt > 0) time += dt; /* a clock that is no number any more never comes back */ U.time.value = time; const n = look?.tier; if (n && n !== tier) { tier = n; much = MUCH[n] ?? 0.8; } send(S); send(L); dots.visible = time < S.end; lines.visible = time < L.end; },
    clear() { for (const P of [S, L]) { for (let i = 0; i < P.n; i++) P.l[0].array[i * 4 + 3] = -99; P.l[0].clearUpdateRanges(); P.l[0].needsUpdate = true; P.end = 0; } dots.visible = lines.visible = false; },
    dispose() { if (--api.users > 0 || api.gone) return; api.gone = true; for (const m of [dots, lines]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } quad.dispose(); },
  };
  return api;
}
