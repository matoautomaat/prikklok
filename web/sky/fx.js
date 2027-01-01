// CLOUD GARDEN: dust, wind, light and petals. Painted like the effects in a drawn film: puffs with a sharp edge
// that fall apart into curls, white brush strokes for wind, four-pointed stars for light.
//   const fx = createFx(scene, look)
//   fx.on(event, p, W)          an event of W.ev (or just its name) -> the right effect, by floor and by strength
//   fx.trail(c, p, dt)          every frame for a runner that is near: run dust, slide, wind ribbons, umbrella, rail, wall, their own trail
//   fx.burst(kind, x, y, z, o)  by hand: see BURST at the bottom. o: { n, scale, dx, dy, dz, color, floor }
//   fx.update(dt, camera)       once a frame, after the trails
//   fx.course(C)                where the columns of steam, the lit lanterns and the coins are (on() finds it by itself at the first event)
//   fx.counter(nx, ny)          where on the screen the coins fly to, -1..1 (nx to the right, ny up); never called: they fly into the runner
//   fx.tier('high'|'medium'|'low')   how much of everything; follows look.tier by itself
// Three draw calls: small pictures (sprites), bent strips (rings, arcs, spirals, rays) and ribbons that remember where a hand
// or a foot has been. The graphics card moves all of them: the game only says how each one starts, so nothing is made per frame.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { picture as fetchPicture, once, sheet } from './fetch.js';
import { floorKind, floorAt, place } from './audio.js'; // what is under your feet: heard and seen the same way
import { wayOf } from './moves.js'; // OWN MOVES: how much this person stirs up

const TAU = Math.PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const R = (a = 1) => (Math.random() * 2 - 1) * a, rnd = (a, b) => a + Math.random() * (b - a);
const MUCH = { high: 1, medium: 0.72, low: 0.45 };
// the cells of the painted sheet (art/sky/fx.py)
const PUFF = [0, 1, 2, 3], TAIL = [4, 5], STAR = [6], GLOW = [7], PETAL = [8, 9], GINKGO = [10, 11], BAMBOO = [12], BLADE = [13, 14], LEAF = [15], CHIP = [16, 17], SPLINTER = [18], SHARD = [19], DROP = [20], SPARK = [21], COIN = [22], DUMPLING = [23];
const FLY = 0, GATHER = 1, COUNTER = 2, WANDER = 3, ORBIT = 4; // how a sprite moves
const LONG = -1, ALONG = -2; // instead of a spin: drawn out along its way, or only pointing along it
const cols = a => a.map(c => new THREE.Color(c));
const WHITE = cols(['#FFFFFF', '#F7FBFF']), CREAM = cols(['#FFF9EC', '#F8EFDC']), GOLD = cols(['#FFB440', '#FFCB72', '#FFA62C']), JADE = cols(['#9DF0D2', '#DDFFF2', '#FFD084']), WARM = cols(['#FFA045', '#FFBB66']);
const DUST = { grass: cols(['#FCF7E8', '#F2ECD6']), stone: cols(['#F7EFE2', '#EADFCF']), wood: cols(['#F8EAD0', '#ECD8B6']), tiles: cols(['#EDF3F4', '#DDE8EA']), water: WHITE, snow: cols(['#FFFFFF', '#E9F6FF']), metal: cols(['#F2F1E6', '#DFE6E0']) };
const GREEN = cols(['#A6DB62', '#7CC04E', '#D2EE86']), PINK = cols(['#F9B8CC', '#FFDCE6', '#F59DB8']), YELLOW = cols(['#F7C644', '#FFDD72', '#EFAE2E']), STONE = cols(['#CFC7B8', '#B3AA9B', '#E3DCCD']), WOOD = cols(['#B98A56', '#9A6C3E', '#D7AE78']), PAPER = cols(['#FBF3DF', '#F3E4C2']), CLAY = cols(['#5E9BC0', '#F4F2EA', '#3C7BA6']), JADEBIT = cols(['#7FC9AE', '#5BA98F']), WATER = cols(['#D9F6FA', '#FFFFFF', '#A9E3EC']);
const MIXED = [...PINK, ...YELLOW, ...PINK], RAINBOW = cols(['#FF9AA2', '#FFC98A', '#FFF0A0', '#A8EBC0', '#9AD6FA', '#CDB2F7']);

// ---- the recipes. life and size in s and m, s0 -> s1; g gravity; drag how fast the air stops it; lit: 0 covers, 1 adds light; glow: brighter than white
const D = (cell, col, o) => ({ cell, col, life: 0.6, vary: 0.3, s0: 0.3, s1: 0.6, g: 0, drag: 1.5, mode: FLY, spin: 0.6, alpha: 1, lit: 0, glow: 1, ...o });
const FROSTS = cols(['#ffffff', '#cfeeff', '#9fdcff']), FROST = FROSTS[1];
const FX = {
  puff: D(PUFF, CREAM, { life: 0.6, s0: 0.17, s1: 0.5, drag: 3.6, g: -0.35, spin: 0.9, alpha: 0.86 }),
  puffS: D(PUFF, CREAM, { life: 0.44, s0: 0.1, s1: 0.31, drag: 3, g: -0.5, spin: 1.2, alpha: 0.9 }),
  puffL: D(PUFF, CREAM, { life: 0.8, s0: 0.3, s1: 0.86, drag: 3.6, g: -0.3, spin: 0.6, alpha: 0.94 }),
  tail: D(TAIL, CREAM, { life: 0.46, s0: 0.22, s1: 0.62, drag: 3.4, g: -0.6, spin: ALONG, alpha: 0.86 }),
  cloud: D(PUFF, WHITE, { life: 1.9, s0: 1.0, s1: 3.4, drag: 1.6, g: 0.5, spin: 0.35, alpha: 0.95 }),
  star: D(STAR, GOLD, { life: 0.42, vary: 0, s0: 1.5, s1: 1.7, spin: 0.35, lit: 0.08, glow: 1.1 }),
  starS: D(STAR, WHITE, { life: 0.3, s0: 0.55, s1: 0.6, spin: 0.5, lit: 0.08, glow: 1.1 }),
  spark: D(SPARK, GOLD, { life: 0.5, s0: 0.2, s1: 0.04, g: 5, drag: 1.8, spin: 0.8, lit: 0.1, glow: 1.15 }),
  frost: D(SPARK, FROSTS, { life: 1.7, s0: 0.085, s1: 0.03, g: 0.9, drag: 1.6, spin: 0.8, lit: 0.2, glow: 1.15 }), // PRINCESS WINGS: fine ice that falls out of them
  twinkle: D(SPARK, GOLD, { life: 0.7, s0: 0.24, s1: 0.2, g: -0.4, drag: 2.2, spin: 0.5, lit: 0.1, glow: 1.15 }),
  streak: D(SPARK, GOLD, { life: 0.42, s0: 0.1, s1: 0.03, g: 13, drag: 0.7, spin: LONG, lit: 0.12, glow: 1.25 }),
  toCount: D(SPARK, GOLD, { life: 0.62, vary: 0, s0: 0.2, s1: 0.09, mode: COUNTER, spin: 0, lit: 0.25, glow: 1.25 }),
  coin: D(COIN, GOLD, { life: 0.48, vary: 0, s0: 0.74, s1: 0.5, g: 7, drag: 0.4, spin: 0, glow: 1.12 }),
  dumpling: D(DUMPLING, YELLOW, { life: 1.7, vary: 0, s0: 0.35, s1: 1.15, g: 0, drag: 2.6, spin: 0, glow: 1.15 }),
  glow: D(GLOW, WARM, { life: 0.8, vary: 0, s0: 0.5, s1: 2.1, spin: 0, lit: 0.5, glow: 0.9, alpha: 0.34 }),
  fly: D(GLOW, WARM, { life: 3.4, vary: 0.4, s0: 0.16, s1: 0.13, mode: WANDER, spin: 0, lit: 0.5, glow: 1.3 }),
  petal: D(PETAL, MIXED, { life: 2.3, vary: 0.4, s0: 0.17, s1: 0.17, g: 3.2, drag: 2.6, spin: 2.2 }),
  ginkgo: D(GINKGO, YELLOW, { life: 2.8, vary: 0.4, s0: 0.27, s1: 0.27, g: 3.0, drag: 2.5, spin: 1.7 }),
  leaf: D([12, 15], GREEN, { life: 1.8, vary: 0.4, s0: 0.2, s1: 0.2, g: 4, drag: 2.3, spin: 2.4 }),
  blade: D(BLADE, GREEN, { life: 0.8, s0: 0.36, s1: 0.32, g: 10, drag: 1.5, spin: 4 }),
  chip: D(CHIP, STONE, { life: 0.7, s0: 0.11, s1: 0.09, g: 15, drag: 0.6, spin: 6 }),
  splinter: D(SPLINTER, WOOD, { life: 0.95, s0: 0.42, s1: 0.4, g: 14, drag: 0.8, spin: 6 }),
  shard: D(SHARD, CLAY, { life: 0.95, s0: 0.36, s1: 0.34, g: 14, drag: 0.7, spin: 5 }),
  paper: D([15, 19], PAPER, { life: 1.6, s0: 0.3, s1: 0.3, g: 5, drag: 2.4, spin: 3 }),
  drop: D(DROP, WATER, { life: 0.85, s0: 0.2, s1: 0.11, g: 17, drag: 0.4, spin: LONG, glow: 1.05 }),
  gather: D([8, 9, 8, 11], MIXED, { life: 0.8, vary: 0.25, s0: 0.12, s1: 0.2, mode: GATHER, spin: 1.8 }),
  whirl: D(PUFF, WHITE, { life: 0.5, s0: 0.14, s1: 0.42, mode: ORBIT, spin: 1.5, alpha: 0.9 }),
  upLeaf: D([8, 12, 15, 11], [...GREEN, ...PINK, YELLOW[0]], { life: 2.0, s0: 0.17, s1: 0.17, mode: ORBIT, spin: 2 }),
};
// strips. kind: ring (flat on D), helix (round axis D), arc (a crescent in front of D), line (along D), column (a strand of an endless whirl), ray (in the
// plane of the picture, D.x = angle), hoop (a standing band)
const RING = 0, HELIX = 1, ARC = 2, LINE = 3, COLUMN = 4, RAY = 5, HOOP = 6;
const T = (kind, col, o) => ({ kind, col, life: 0.4, r0: 0.2, r1: 1, w: 0.1, turns: 1, h: 0, speed: 0, alpha: 0.95, lit: 0, glow: 1, rough: 0.5, ...o });
const ST = {
  ring: T(RING, WHITE, { life: 0.4, r0: 0.35, r1: 1.25, w: 0.085, alpha: 0.7 }),
  ripple: T(RING, WATER, { life: 0.95, r0: 0.2, r1: 1.4, w: 0.09, alpha: 0.9 }),
  gold: T(RING, GOLD, { life: 0.42, r0: 0.35, r1: 1.6, w: 0.13, lit: 0.05, glow: 1.12 }),
  helix: T(HELIX, WHITE, { life: 0.42, r0: 0.24, r1: 0.62, w: 0.024, alpha: 0.75, turns: 1.3, h: 0.7, rough: 0.3 }),
  rim: T(HELIX, WHITE, { life: 0.6, r0: 0.86, r1: 1.02, w: 0.014, alpha: 0.75, turns: 1.2, h: 0.12, rough: 0.3 }), // round the edge of the umbrella
  wrap: T(HELIX, WHITE, { life: 0.8, r0: 0.75, r1: 0.4, w: 0.018, alpha: 0.8, turns: 2.1, h: 1.5, rough: 0.3 }), // round somebody who comes back, or goes up
  swoosh: T(ARC, WHITE, { life: 0.28, r0: 0.7, r1: 1.05, w: 0.13, alpha: 0.75, turns: 0.46 }),
  slash: T(ARC, WHITE, { life: 0.24, r0: 0.45, r1: 0.85, w: 0.075, alpha: 0.7, turns: 0.4 }),
  line: T(LINE, WHITE, { life: 0.3, r0: 0, r1: 2.2, w: 0.012, h: 0.12, alpha: 0.55, rough: 0.35 }),
  waft: T(LINE, WHITE, { life: 0.8, r0: 0, r1: 5, w: 0.015, h: 0.55, alpha: 0.6, rough: 0.35 }),
  strand: T(COLUMN, cols(['#FFFFFF', '#E4F7F6']), { life: 1e9, w: 0.11, turns: 1.5, speed: 0.5, alpha: 0.6 }),
  ray: T(RAY, GOLD, { life: 1.5, r0: 0.3, r1: 3.4, w: 0.3, lit: 0.3, glow: 1.08, alpha: 0.65 }),
  bell: T(RING, JADE, { life: 1.25, r0: 0.6, r1: 7.5, w: 0.34, lit: 0.06, glow: 1.1 }),
  hoop: T(HOOP, JADE, { life: 1.0, r0: 0.9, r1: 3.4, w: 0.5, h: 0.8, lit: 0.1, glow: 1.08, alpha: 0.8 }),
  crown: T(HOOP, WATER, { life: 0.5, r0: 0.3, r1: 0.85, w: 0.5, h: 0.75, glow: 1.0, alpha: 0.9 }), // water thrown up
};

const FOG = 'float fog = smoothstep(fogNear, fogFar, vD); c = mix(c, fogCol * (1.0 - add), fog);';
const OUT = 'gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - add));';
const BLEND = { transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }; // light adds, the rest covers

export function createFx(scene, look = null) {
  const U0 = look?.U || {}, uni = (n, v) => (U0[n] && U0[n].value !== undefined ? U0[n] : { value: v });
  const map = new THREE.Texture(); map.wrapS = THREE.RepeatWrapping; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 2;
  const U = {
    time: { value: 0 }, map: { value: map }, hud: { value: new THREE.Vector2(0.78, 0.86) }, // its own clock: it stands still when the game does
    sunDir: uni('sunDir', new THREE.Vector3(0.5, 0.75, 0.4).normalize()), lit: { value: new THREE.Color(1.06, 1.03, 0.97) }, dark: { value: new THREE.Color(0.66, 0.73, 0.9) },
    fogCol: uni('fogCol', new THREE.Color('#CFE6F2')), fogNear: uni('fogNear', 60), fogFar: uni('fogFar', 260),
  };
  const ready = typeof Image === 'undefined' ? Promise.resolve(false) : fetchPicture(sheet(new URL('./assets/fx/fx.webp', import.meta.url).href, look?.tier || 'high').url).then(i => { map.image = i; once(map).needsUpdate = true; return true; }, () => false);
  let much = 1, tier = '', time = 0, C = null, WW = null;
  const Q = n => { const v = n * much, i = Math.floor(v); return i + (Math.random() < v - i ? 1 : 0); }; // a number of things, less of them on a weak phone

  // ------------------------------------------------------------ 1. small pictures
  const N = 1300, quad = new THREE.PlaneGeometry(1, 1);
  const pool = (n, names, geo, count) => { const a = names.map(k => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, b); return b; }); for (let i = 0; i < n; i++) { a[0].array[i * 4 + 3] = -99; a[1].array[i * 4 + 3] = 0.01; } geo.instanceCount = count; return a; };
  const sg = new THREE.InstancedBufferGeometry(); sg.index = quad.index; sg.setAttribute('position', quad.attributes.position);
  const S = pool(N, ['aP', 'aV', 'aC', 'aS', 'aM'], sg, N), [aP, aV, aC, aS, aM] = S; // place + birth, speed + life, colour + alpha, size0 size1 gravity cell+chance, mode drag spin lit
  const sprites = new THREE.Mesh(sg, new THREE.ShaderMaterial({ ...BLEND, uniforms: U,
    vertexShader: `
      uniform float time; uniform vec2 hud; uniform vec3 sunDir; attribute vec4 aP, aV, aC, aS, aM;
      varying vec2 vUv; flat varying vec4 vC, vI; flat varying vec3 vL; varying float vD;
      void main() {
        float age = time - aP.w, k = age / aV.w, cell = floor(aS.w), r = fract(aS.w), mode = aM.x, drag = aM.y;
        if (k < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float slow = exp(-drag * age), out1 = 1.0 - k, ease = 1.0 - out1 * out1 * out1, tone = 1.0; vec3 p = aP.xyz;
        if (mode == 1.0) { float q = 1.0 - k * k * (3.0 - 2.0 * k), w = q * q * 3.4; p += vec3(aV.x * cos(w) + aV.z * sin(w), aV.y, aV.z * cos(w) - aV.x * sin(w)) * q; } // comes together
        else if (mode == 3.0) p += vec3(sin(age * 1.7 + r * 40.0) * 0.45, 0.0, cos(age * 1.3 + r * 70.0) * 0.45) * min(1.0, age) + aV.xyz * age; // a firefly
        else if (mode == 4.0) { float w = r * 97.0 + aV.y * age, q = aV.x * (1.0 + aS.z * k); p += vec3(cos(w) * q, aV.z * age, sin(w) * q); } // round and round, and up
        else { p += aV.xyz * (1.0 - slow) / drag - vec3(0.0, aS.z * (age - (1.0 - slow) / drag) / drag, 0.0); if (cell > 7.5 && cell < 15.5) p.xz += vec2(sin(age * 3.1 + r * 50.0), cos(age * 2.7 + r * 90.0)) * 0.22 * min(1.0, age * 1.4); }
        float size = mix(aS.x, aS.y, ease); vec2 q = position.xy;
        if (cell == 6.0) size *= smoothstep(0.0, 0.18, k) * (1.0 - smoothstep(0.35, 1.0, k) * 0.85);
        else if (cell == 7.0) size *= smoothstep(0.0, 0.12, k); else if (cell == 23.0) size *= 1.0 - smoothstep(0.86, 1.0, k);
        else if (cell > 7.5) size *= smoothstep(1.0, 0.82, k) * smoothstep(0.0, 0.08, k);
        vec4 mv = viewMatrix * vec4(p, 1.0); vL = vec3(0.0);
        if (mode == 2.0) { // to the counter in the corner of the screen, as big on the screen as it was
          float e = k * k * (3.0 - 2.0 * k), far = 1.5; vec3 to = vec3(hud / vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * far, -far); float z0 = -mv.z; mv.xyz = mix(mv.xyz, to, e); mv.y += sin(k * 3.1416) * 0.12 * -mv.z; size *= min(1.0, -mv.z / 7.0);
        }
        vD = -mv.z;
        if (aM.z < -0.5) { // along its way
          vec3 v3 = (viewMatrix * vec4(aV.xyz * slow - vec3(0.0, aS.z * (1.0 - slow) / drag, 0.0), 0.0)).xyz; float l = length(v3.xy); vec2 v = l > 0.01 ? v3.xy / l : vec2(0.0, 1.0);
          q.y *= aM.z > -1.5 ? 1.0 + min(l, 14.0) * 0.16 : 1.0; q = v * q.y + vec2(v.y, -v.x) * q.x; vL = (viewMatrix * vec4(sunDir, 0.0)).xyz; vL.xy = vec2(dot(vL.xy, vec2(v.y, -v.x)), dot(vL.xy, v));
        } else {
          float a = (cell == 22.0 || cell == 23.0 || cell == 6.0 && aM.z == 0.0 ? 0.0 : cell == 6.0 || cell == 21.0 ? (r - 0.5) * 0.5 : r * 6.283) + age * aM.z * (fract(r * 13.0) > 0.5 ? 1.0 : -1.0);
          if (cell > 7.5 && cell < 19.5) { float c = cos(age * (3.0 + aM.z * 1.4) * (0.7 + r * 0.6) + r * 40.0); q.x *= mix(0.22, 1.0, abs(c)); tone = 0.8 + 0.25 * c; } // it tumbles
          if (cell == 22.0) { float c = cos(age * 26.0); q.x *= max(0.1, abs(c)); tone = 0.8 + 0.4 * abs(c); }
          mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); q = m * q; vL = (viewMatrix * vec4(sunDir, 0.0)).xyz; vL.xy = vL.xy * m;
        }
        mv.xy += q * size; gl_Position = projectionMatrix * mv; if (cell < 8.0) { vec4 d = projectionMatrix * vec4(mv.xy, min(mv.z + size * 0.5, -0.2), 1.0); gl_Position.z = d.z / d.w * gl_Position.w; }
        if (mode == 2.0) gl_Position.z = -0.98 * gl_Position.w;
        vL.xy = normalize(vL.xy + vec2(0.0, 0.35)); vL.z = tone; vC = aC; vI = vec4(cell, k, aM.w, r);
        vec2 u = (position.xy) * 0.97 + 0.5; bool big = cell < 8.0; float n = big ? 4.0 : 8.0, i = big ? cell : cell - 8.0; vec2 at = vec2(mod(i, n), floor(i / n) + (big ? 0.0 : 4.0));
        vUv = vec2(at.x + u.x, n - at.y - 1.0 + u.y) / n;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 lit, dark, fogCol; uniform float fogNear, fogFar; varying vec2 vUv; flat varying vec4 vC, vI; flat varying vec3 vL; varying float vD;
      void main() {
        vec4 q = texture2D(map, vUv); float k = vI.y, add = vI.z, a; vec3 c = vC.rgb;
        if (vI.x < 6.0) { // a puff: two flat tones, and the curls stay longest
          float cut = 0.05 + 0.60 * k * (0.35 + 0.65 * k), w = fwidth(q.r) * 0.75 + 0.012, l = dot(q.gb * 2.0 - 1.0, vL.xy); a = smoothstep(cut - w, cut + w, q.r) * vC.a;
          c *= mix(dark, lit, smoothstep(-0.42, -0.3, l) * 0.8 + 0.2 * smoothstep(0.1, 0.2, l)); c = mix(c, lit, 0.55 * smoothstep(cut + 0.14, cut + 0.02, q.r)); a *= smoothstep(1.0, 0.42, k); // it goes away as a whole: the thin curls of the end never stay behind as a drawing
        } else if (vI.x < 7.5 || vI.x == 21.0) { // light: a white heart in a coloured haze
          float fade = vI.x == 7.0 ? 1.0 - k * k : 1.0, h = vI.x == 21.0 ? q.r : smoothstep(0.3, 0.85, q.b); a = max(q.r, q.b * 0.75) * vC.a * fade; c = mix(c, vec3(max(c.r, max(c.g, c.b))) * vec3(1.0, 0.985, 0.92), vI.x == 7.0 ? h * 0.55 : q.r * (0.15 + 0.85 * h)); add = mix(0.35, add, q.r);
        } else { float w = fwidth(q.r) * 0.6 + 0.05; a = smoothstep(0.5 - w, 0.5 + w, q.r) * vC.a; c *= mix(dark * 0.98, lit, q.g) * vL.z; c += (c * 0.4 + 0.18) * q.b; if (vI.x == 20.0) a *= 0.55 + 0.45 * max(q.b, 1.0 - q.g); }
        a *= smoothstep(1.2, 3.6, vD); if (a < 0.01) discard;
        ${FOG}
        ${OUT}
      }` }));
  sprites.frustumCulled = false; sprites.renderOrder = 6; sprites.name = 'fx_sprites'; scene.add(sprites);
  let head = 0, sFree = 0, sLow = N, sHigh = 0, sTop = 0, sEnd = 0; const ends = new Float64Array(N); // ends: when each is over; sFree: before this one all are taken in this picture; sLow, sHigh: what is new; sTop: up to here some still live, only those are drawn
  function put(d, x, y, z, vx, vy, vz, scale = 1, delay = 0, col = d.col) {
    let i = sFree; while (i < N && ends[i] > time) i++; /* the first free place, as with the strips */ sFree = Math.min(N, i + 1); if (i === N) { i = head; head = (head + 1) % N; }
    const life = d.life * (1 - d.vary * Math.random()), c = col[(Math.random() * col.length) | 0], g = d.glow;
    aP.setXYZW(i, x, y, z, time + delay); aV.setXYZW(i, vx, vy, vz, life); aC.setXYZW(i, c.r * g, c.g * g, c.b * g, d.alpha);
    aS.setXYZW(i, d.s0 * scale, d.s1 * scale, d.g, d.cell[(Math.random() * d.cell.length) | 0] + Math.random() * 0.98); aM.setXYZW(i, d.mode, d.drag, d.spin, d.lit);
    ends[i] = time + delay + life; sEnd = Math.max(sEnd, ends[i]); sLow = Math.min(sLow, i); sHigh = Math.max(sHigh, i + 1); sTop = Math.max(sTop, i + 1);
  }
  // only what is new goes to the graphics card
  function send(list, first, from, n, max) { // first..max is the part that goes round; n < 0: all of it
    const k = Math.min(n, max - from);
    for (const b of list) {
      const q = b.box ||= [{ start: 0, count: 0 }, { start: 0, count: 0 }], u = b.updateRanges, all = n < 0 || u.length > 0; u.length = 0; // still waiting: it was not drawn, so send everything
      u.push(q[0]); if (all) { q[0].start = 0; q[0].count = max * 4; } else { q[0].start = from * 4; q[0].count = k * 4; if (n > k) { q[1].start = first * 4; q[1].count = (n - k) * 4; u.push(q[1]); } }
      b.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------ 2. bent strips
  const SEG = look?.tier === 'low' ? 24 : 36, M = 66, LIFT = 30, qg = new THREE.InstancedBufferGeometry(); // the first LIFT strips belong to the columns of steam
  { const p = new Float32Array((SEG + 1) * 6), ix = []; for (let i = 0; i <= SEG; i++) { p[i * 6] = p[i * 6 + 3] = i / SEG; p[i * 6 + 1] = -1; p[i * 6 + 4] = 1; if (i < SEG) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } qg.setAttribute('position', new THREE.BufferAttribute(p, 3)); qg.setIndex(ix); }
  const B = pool(M, ['bP', 'bD', 'bC', 'bS', 'bT'], qg, M), [bP, bD, bC, bS, bT] = B; // place + birth, direction + life, colour + alpha, kind+chance r0 r1 width, turns height speed lit(+rough)
  const STROKE = `
      uniform sampler2D map; uniform vec3 fogCol; uniform float fogNear, fogFar; varying vec3 vS; flat varying vec4 vC, vI; varying float vD;
      void main() { // vS: along, across, how much of the stroke is worn off; vI: chance, lit, way of painting, roughness
        float e = 1.0 - abs(vS.y), a, add = vI.y; vec3 c = vC.rgb;
        if (vI.z > 1.5) { // one side sharp, the other runs out in the hairs of the brush
          float b = texture2D(map, vec2(vS.x * 0.3 + vI.x * 7.0, 0.1875 + vS.y * 0.055)).r, n = texture2D(map, vec2(vS.x * 0.07 + vI.x * 3.0, 0.21)).r, o = vS.y * 0.5 + 0.5, w = fwidth(o) * 1.1 + 0.004;
          float h = b * 0.62 + o * 0.62 - (1.0 - n) * 0.3, cut = 0.46 + vS.z * 0.85, u = fwidth(h) * 0.7 + 0.02; a = smoothstep(0.0, w, 1.0 - o) * smoothstep(cut - u, cut + u, h) * (0.6 + 0.4 * smoothstep(0.3, 0.8, o)); c = mix(c, vec3(max(c.r, max(c.g, c.b))), 0.7 * smoothstep(0.72, 0.9, o));
        } else if (vI.z > 0.5) { a = e * e * (3.0 - 2.0 * e) * vS.z; }
        else {
          float b = texture2D(map, vec2(vS.x * 0.35 + vI.x * 7.0, 0.1875 + vS.y * 0.05)).r, w = fwidth(e) * 1.1 + 0.01, h = b * vI.w + (1.0 - vI.w) * 0.5 + e * 0.5, u = fwidth(h) * 0.7 + 0.02, cut = vS.z * 1.25 - 0.1;
          a = smoothstep(0.0, w, e) * smoothstep(cut - u, cut + u, h); c = mix(c, vec3(max(c.r, max(c.g, c.b))), 0.45 * smoothstep(0.35, 0.75, e));
        }
        a *= vC.a * smoothstep(1.8, 5.0, vD); if (a < 0.01) discard; // nothing white right before the lens
        ${FOG}
        ${OUT}
      }`;
  const strips = new THREE.Mesh(qg, new THREE.ShaderMaterial({ ...BLEND, uniforms: U, fragmentShader: STROKE,
    vertexShader: `
      uniform float time; attribute vec4 bP, bD, bC, bS, bT; varying vec3 vS; flat varying vec4 vC, vI; varying float vD;
      float kind, k, ease, r; vec3 D, X, Y;
      vec3 curve(float u) {
        if (kind == 0.0 || kind == 6.0) { float a = u * 6.28319 + r * 6.283, q = mix(bS.y, bS.z, ease) * (1.0 + 0.03 * sin(a * 2.0 + r * 30.0) + 0.018 * sin(a * 3.0 + r * 60.0)); return (X * cos(a) + Y * sin(a)) * q; }
        if (kind == 1.0) { float a = (u * bT.x + r + k * 0.6) * 6.28319; return (X * cos(a) + Y * sin(a)) * mix(bS.y, bS.z, u) * (0.6 + 0.4 * ease) + D * bT.y * (u * 0.8 + 0.5 * ease); }
        if (kind == 2.0) { float a = (u - 0.5) * bT.x * 6.28319; return (D * cos(a) + X * sin(a)) * mix(bS.y, bS.z, ease) + D * bT.z * ease; }
        if (kind == 3.0) return D * (mix(bS.y, bS.z, u) + bT.z * k) + (X * sin(u * 3.1416) + Y * sin(u * 6.283) * 0.4) * bT.y;
        if (kind == 4.0) { float f = fract(time * bT.z * (0.85 + r * 0.3) + r * 17.0) * 1.5 - 0.25, y = clamp(f + (u - 0.5) * 0.55, 0.0, 1.0), a = (y * bT.x + r * 3.0) * 6.28319 + time * 2.2; return vec3(cos(a), 0.0, sin(a)) * bS.y * (0.75 + 0.25 * r + 0.18 * sin(y * 9.0 + r * 20.0)) + vec3(0.0, y * bT.y, 0.0); }
        return D * mix(bS.y, bS.z * (0.8 + 0.2 * sin(time * 5.0 + r * 40.0)), u * ease);
      }
      void main() {
        kind = floor(bS.x); r = fract(bS.x); float u = position.x, v = position.y, age = time - bP.w; k = age / bD.w;
        if (k < 0.0 || k > 1.0 || bC.a <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float o = 1.0 - k; ease = 1.0 - o * o * o; D = normalize(bD.xyz); X = normalize(cross(abs(D.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), D)); Y = cross(D, X);
        float rough = fract(bT.w), lit = floor(bT.w) / 100.0, w = bS.w, worn = 0.0, soft = 0.0;
        if (kind == 2.0) { float a = r * 6.283; vec3 q = X * cos(a) + Y * sin(a); Y = Y * cos(a) - X * sin(a); X = q; }
        if (kind == 3.0) { float a = r * 6.283; vec3 q = X * cos(a) + Y * sin(a); Y = Y * cos(a) - X * sin(a); X = q; }
        if (kind == 5.0) { float a = bD.x + time * bT.z; D = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * cos(a) + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * sin(a); soft = 1.0; }
        vec3 p = curve(u), q = curve(u + 0.012), eye = cameraPosition - bP.xyz - p, side;
        if (kind == 0.0) { side = normalize(p); w *= 0.6 + 0.4 * sin(k * 3.1416); worn = k * k; soft = 2.0; } // flat, as if drawn on the ground
        else if (kind == 1.0) { side = normalize(D + normalize(p - D * dot(p, D) + 1e-4) * 0.8); } // a band that opens to the top
        else if (kind == 6.0) { side = -D; w = bT.y * 0.5 * sin(min(1.0, k * 1.25 + 0.12) * 3.1416) + 0.02; p += D * w; soft = 2.0; worn = 0.2 + 0.8 * k * k; }
        else { side = cross(q - p, eye); side = normalize(side + vec3(0.0, 1e-5, 0.0)); if (kind == 2.0) { soft = 2.0; if (dot(side, p) < 0.0) side = -side; } }
        float in1 = 1.0;
        if (kind == 1.0) { float hd = 0.3 + k * 1.75, x = hd - u; w *= smoothstep(0.0, 0.25, x) * smoothstep(1.05, 0.45, x) * smoothstep(0.0, 0.15, u); worn = k * 0.8; }
        else if (kind == 2.0) { float t = sin(u * 3.1416); w *= t * t * (1.0 - k * 0.5); worn = k * k * 1.15 - 0.22; p -= side * w; }
        else if (kind == 3.0) { float hd = k * 1.7, x = hd - u; w *= smoothstep(0.0, 0.2, x) * smoothstep(0.75, 0.2, x); worn = 0.3 * k; }
        else if (kind == 4.0) { float t = sin(u * 3.1416), y = p.y / bT.y; w *= t * smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.72, y); worn = -0.1 + 0.3 * abs(u - 0.4); soft = 2.0; }
        else if (kind == 5.0) { w *= mix(0.12, 1.0, u); worn = (1.0 - u) * smoothstep(0.0, 0.05, u) * smoothstep(0.0, 0.12, k) * (1.0 - k) ; }
        vec4 mv = viewMatrix * vec4(bP.xyz + p + side * v * w, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv;
        vS = vec3(kind == 0.0 || kind == 6.0 ? u * 6.0 : u * 2.0 - (kind == 4.0 ? 0.0 : k), v, worn); vC = bC; vI = vec4(r, lit, soft, rough);
      }` }));
  strips.frustumCulled = false; strips.renderOrder = 5; strips.name = 'fx_strips'; scene.add(strips);
  let bHead = LIFT, bFrom = LIFT, bNew = 0, bEnd = 0, bTop = LIFT; const until = new Float64Array(M); // until: when each strip is over; bTop: up to here there are strips that still live, only those are drawn
  function strip(d, x, y, z, dx, dy, dz, scale = 1, delay = 0, col = d.col, at = -1, chance = Math.random()) {
    let i = at; if (i < 0) { i = LIFT; while (i < M && until[i] > time) i++; /* the first free place, so there are few to draw */ if (i === bHead || i === M) { i = bHead; if (++bHead >= M) bHead = LIFT; if (bNew < M - LIFT) bNew++; } else dirty = true; until[i] = time + delay + Math.min(d.life, 60); bTop = Math.max(bTop, i + 1); }
    const c = col[(Math.random() * col.length) | 0], g = d.glow;
    bP.setXYZW(i, x, y, z, time + delay); bD.setXYZW(i, dx, dy, dz, d.life); bC.setXYZW(i, c.r * g, c.g * g, c.b * g, d.alpha); bS.setXYZW(i, d.kind + chance * 0.99, d.r0 * scale, d.r1 * scale, d.w * scale); bT.setXYZW(i, d.turns, d.h * scale, d.speed, Math.round(d.lit * 100) + d.rough * 0.99);
    bEnd = Math.max(bEnd, time + delay + Math.min(d.life, 60));
  }

  // ------------------------------------------------------------ 3. ribbons that follow a hand, a foot or the rim of the umbrella
  const RN = 14, RM = 24, rg = new THREE.BufferGeometry(), rp = new THREE.BufferAttribute(new Float32Array(RN * RM * 6), 3), rs = new THREE.BufferAttribute(new Float32Array(RN * RM * 6), 3), rc = new THREE.BufferAttribute(new Float32Array(RN * RM * 8), 4);
  { const ix = []; for (let j = 0; j < RN; j++) for (let i = 0; i < RM - 1; i++) { const a = (j * RM + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } rg.setIndex(ix); for (const [n, a] of [['position', rp], ['aS', rs], ['aC', rc]]) { a.setUsage(THREE.DynamicDrawUsage); rg.setAttribute(n, a); } }
  const ribbons = new THREE.Mesh(rg, new THREE.ShaderMaterial({ ...BLEND, uniforms: U, fragmentShader: STROKE, vertexShader: `
      attribute vec3 aS; attribute vec4 aC; varying vec3 vS; flat varying vec4 vC, vI; varying float vD;
      void main() { vec4 mv = viewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; vS = aS; vC = aC; vI = vec4(0.37, 0.0, 0.0, 0.55); }` }));
  ribbons.frustumCulled = false; ribbons.renderOrder = 5; ribbons.name = 'fx_ribbons'; scene.add(ribbons);
  const rib = Array.from({ length: RN }, () => ({ used: false, on: false, n: 0, at: 0, last: 0, w: 0.05, life: 0.3, a: 1, r: 1, g: 1, b: 1, h: new Float32Array(RM * 4) })); // h: x y z time, a ring of places
  function take(w, life, col, a = 0.9) { for (let i = 0; i < RN; i++) { const q = rib[i]; if (!q.used) { q.used = q.on = true; q.n = 0; q.at = 0; q.w = w; q.life = life; q.a = a; q.r = col.r; q.g = col.g; q.b = col.b; return i; } } return -1; }
  function feed(i, x, y, z) { const q = rib[i], h = q.h; if (q.n && time - q.last < q.life / (RM - 3)) { h[q.at * 4] = x; h[q.at * 4 + 1] = y; h[q.at * 4 + 2] = z; h[q.at * 4 + 3] = time; return; } q.at = (q.at + 1) % RM; if (q.n < RM) q.n++; h[q.at * 4] = x; h[q.at * 4 + 1] = y; h[q.at * 4 + 2] = z; h[q.at * 4 + 3] = time; q.last = time; }
  const let_go = i => { if (i >= 0) rib[i].on = false; };
  let shown = false;
  function weave(cam) {
    let any = false; const P = rp.array, A = rs.array, K = rc.array, e = cam?.matrixWorld?.elements, ex = e ? e[12] : 0, ey = e ? e[13] : 10, ez = e ? e[14] : 10;
    for (let j = 0; j < RN; j++) {
      const q = rib[j]; if (!q.used) continue; any = true; const h = q.h; let alive = false;
      for (let i = 1; i < q.n - 1; i++) { const m = ((q.at - i + RM) % RM) * 4, a = ((q.at - i + 1 + RM) % RM) * 4, b = ((q.at - i - 1 + RM) % RM) * 4; for (let k = 0; k < 3; k++) h[m + k] += ((h[a + k] + h[b + k]) / 2 - h[m + k]) * 0.28; } // like silk
      let px = 0, py = 0, pz = 0, sx = 0, sy = 1, sz = 0;
      for (let i = 0; i < RM; i++) {
        const c = Math.min(i, q.n - 1), m = ((q.at - c + RM) % RM) * 4, x = h[m], y = h[m + 1], z = h[m + 2], old = clamp((time - h[m + 3]) / q.life, 0, 1), v = (j * RM + i) * 2; if (old < 1) alive = true;
        const n = ((q.at - Math.min(c + 1, q.n - 1) + RM) % RM) * 4; let tx = (i ? px : x) - h[n], ty = (i ? py : y) - h[n + 1], tz = (i ? pz : z) - h[n + 2]; const wx = ex - x, wy = ey - y, wz = ez - z; // across: along the way x to the eye
        const cx = ty * wz - tz * wy, cy = tz * wx - tx * wz, cz = tx * wy - ty * wx, l = Math.hypot(cx, cy, cz); if (l > 1e-5) { sx = cx / l; sy = cy / l; sz = cz / l; }
        const w = i >= q.n ? 0 : q.w * Math.min(1, (i + 0.15) / 4) * (1 - old) ** 0.8;
        P[v * 3] = x + sx * w; P[v * 3 + 1] = y + sy * w; P[v * 3 + 2] = z + sz * w; P[v * 3 + 3] = x - sx * w; P[v * 3 + 4] = y - sy * w; P[v * 3 + 5] = z - sz * w;
        A[v * 3] = A[v * 3 + 3] = h[m + 3] * 2.2 % 64; A[v * 3 + 1] = 1; A[v * 3 + 4] = -1; A[v * 3 + 2] = A[v * 3 + 5] = 0.15 + old * 0.55;
        for (let s = 0; s < 2; s++) { const u = (v + s) * 4; K[u] = q.r; K[u + 1] = q.g; K[u + 2] = q.b; K[u + 3] = q.a; }
        px = x; py = y; pz = z;
      }
      if (!q.on && !alive) { q.used = false; P.fill(0, j * RM * 6, (j + 1) * RM * 6); }
    }
    ribbons.visible = any || time < 0.5; if (any || shown) { rp.needsUpdate = rs.needsUpdate = rc.needsUpdate = true; } shown = any;
  }

  // ------------------------------------------------------------ what the effects are made of
  // n of them, outwards over the floor
  function spray(d, x, y, z, n, speed, up, { spread = 0.15, scale = 1, col = d.col, delay = 0, from = 0, to = TAU, vx = 0, vz = 0 } = NONE) {
    const m = Q(n), a0 = Math.random() * TAU;
    for (let i = 0; i < m; i++) { const a = to - from >= TAU - 0.01 ? a0 + (i + R(0.35)) / m * TAU : from + (to - from) * (i + Math.random()) / m, s = speed * rnd(0.65, 1.1), c = Math.sin(a), e = Math.cos(a); put(d, x + c * spread, y + R(spread * 0.3), z + e * spread, c * s + vx, up * rnd(0.5, 1.15), e * s + vz, scale * rnd(0.75, 1.2), delay * Math.random(), col); }
  }
  const NONE = {}, opt = { spread: 0.15, scale: 1, col: null, delay: 0, from: 0, to: TAU, vx: 0, vz: 0 }; // one box of options, used again and again
  const O = (spread, scale, col, delay = 0, vx = 0, vz = 0, from = 0, to = TAU) => { opt.spread = spread; opt.scale = scale; opt.col = col; opt.delay = delay; opt.vx = vx; opt.vz = vz; opt.from = from; opt.to = to; return opt; };
  // bits of the floor
  function bits(f, x, y, z, n, speed, up, vx = 0, vz = 0) {
    if (f === 'grass') { spray(FX.blade, x, y + 0.05, z, n, speed, up, O(0.25, 1, GREEN, 0, vx, vz)); spray(FX.petal, x, y + 0.1, z, n * 0.4, speed * 0.7, up * 0.8, O(0.3, 0.8, MIXED, 0, vx * 0.6, vz * 0.6)); }
    else if (f === 'water') spray(FX.drop, x, y + 0.05, z, n * 1.6, speed * 1.1, up * 1.4, O(0.2, 1, WATER, 0, vx, vz));
    else if (f === 'snow') spray(FX.twinkle, x, y + 0.1, z, n * 0.7, speed, up * 0.6, O(0.25, 0.8, DUST.snow, 0, vx, vz));
    else spray(FX.chip, x, y + 0.05, z, n * 0.7, speed, up, O(0.2, f === 'wood' ? 0.8 : 1, f === 'wood' ? WOOD : f === 'tiles' || f === 'metal' ? JADEBIT : STONE, 0, vx, vz));
  }
  // what is under these feet: 'grass' 'stone' 'wood' 'water' 'tiles' 'metal'
  const floor = (p, name) => p?.ground?.spray || floorAt(p, name, C); // spray: a floor that says itself what flies up: 'snow' in the palace of ice, 'water' on the slides of the peak
  const NOTHING = [];
  const light = (x, y, z, s, col = WARM) => put(FX.glow, x, y, z, 0, 0, 0, s, 0, col);

  function land(x, y, z, p, v, f, soft) { // v: how hard, m/s
    const own = stir(p), s = clamp((v - 3) / 15, 0, 1), px = (p?.vx || 0) * 0.18, pz = (p?.vz || 0) * 0.18, col = DUST[f];
    if (f === 'water') { splash(x, p ? waterAt(p) : y, z, 0.5 + s * 0.6); return; }
    if (soft) { spray(FX.puffS, x, y + 0.08, z, 4, 1.2, 0.3, O(0.2, own, col)); strip(ST.ring, x, y + 0.05, z, 0, 1, 0, 0.6); if (f === 'grass') bits(f, x, y, z, 3, 1.2, 1.6); return; }
    spray(FX.puff, x, y + 0.1, z, 5 + s * 4, 2.2 + s * 2.8, 0.35, O(0.22, (0.75 + s * 0.45) * own, col, 0, px, pz));
    bits(f, x, y, z, 3 + s * 9, 1.6 + s * 2, 2.6 + s * 2.6, px, pz);
    if (s > 0.42) { strip(ST.ring, x, y + 0.06, z, 0, 1, 0, 0.8 + s * 0.8); }
    if (s > 0.7) { spray(FX.puffL, x, y + 0.15, z, 5, 4.4, 0.5, O(0.4, 0.8, col, 0.05)); strip(ST.ring, x, y + 0.08, z, 0, 1, 0, 1.9, 0.05); }
  }
  function splash(x, y, z, s) {
    spray(FX.drop, x, y + 0.1, z, 10 + 12 * s, 1.4 + 1.8 * s, 4.2 + 3.4 * s, O(0.18, 0.9 + s * 0.6, WATER)); spray(FX.drop, x, y + 0.08, z, 6 + 6 * s, 3 + 2.4 * s, 2 + 1.4 * s, O(0.3, 0.8, WATER));
    strip(ST.crown, x, y, z, 0, 1, 0, 0.6 + s * 0.9); strip(ST.crown, x, y, z, 0, 1, 0, 0.35 + s * 0.6, 0.05); spray(FX.puffS, x, y + 0.1, z, 4 * s + 1, 1.8 + s, 0.6, O(0.3, 0.7 + s * 0.6, WHITE)); strip(ST.ripple, x, y + 0.03, z, 0, 1, 0, 0.7 + s); strip(ST.ripple, x, y + 0.025, z, 0, 1, 0, 0.45 + s * 0.6, 0.12); strip(ST.ripple, x, y + 0.02, z, 0, 1, 0, 0.3 + s * 0.4, 0.26);
  }
  const lines = (x, y, z, dx, dy, dz, n, spread, d = ST.line, scale = 1) => { const l = Math.hypot(dx, dy, dz) || 1, m = Q(n); for (let i = 0; i < m; i++) strip(d, x + R(spread), y + R(spread), z + R(spread), dx / l, dy / l, dz / l, scale * rnd(0.7, 1.2), Math.random() * 0.08); };
  function petals(x, y, z, n, speed = 2, up = 3, spread = 0.4) { spray(FX.petal, x, y, z, n * 0.6, speed, up, O(spread, 1.1, PINK, 0.15)); spray(FX.ginkgo, x, y, z, n * 0.4, speed, up, O(spread, 1, YELLOW, 0.15)); }
  let rain = 0, rx = 0, ry = 0, rz = 0; // the finish: petals and golden leaves come down for some seconds

  // ------------------------------------------------------------ what happens
  const ON = {
    go(e, x, y, z) { strip(ST.ring, x, y + 0.06, z, 0, 1, 0, 1); },
    jump(e, x, y, z, p, f) {
      const a = p ? Math.atan2(p.vx, p.vz) : 0, v = p ? Math.hypot(p.vx, p.vz) : 0;
      if (f === 'water') return splash(x, waterAt(p), z, 0.35);
      if (e.k === 'long' || e.k === 'spring') { const c = Math.sin(a), s = Math.cos(a); spray(FX.tail, x, y + 0.15, z, 5, 3.4, 0.7, O(0.15, 0.9, DUST[f], 0, 0, 0, a + Math.PI - 0.7, a + Math.PI + 0.7)); bits(f, x, y, z, 5, 1.6, 2.6, -c * 2, -s * 2); strip(ST.slash, x, y + 0.35, z, c, 0.25, s, 1, 0, WHITE, -1, 0.02); lines(x, y + 0.7, z, -c, 0, -s, 4, 0.55); }
      else { spray(FX.puffS, x, y + 0.08, z, 4 + v * 0.2, 1.9, 0.3, O(0.15, 1.05, DUST[f], 0, -(p?.vx || 0) * 0.12, -(p?.vz || 0) * 0.12)); if (f === 'grass') bits(f, x, y, z, 2, 1, 2.2); }
    },
    jump2(e, x, y, z, p) {
      strip(ST.helix, x, y - 0.25, z, 0, 1, 0, 1.15, 0, WHITE, -1, 0.1); strip(ST.helix, x, y - 0.25, z, 0, 1, 0, 1.15, 0, WHITE, -1, 0.6); strip(ST.ring, x, y - 0.02, z, 0, 1, 0, 0.75);
      for (let i = Q(6); i > 0; i--) put(FX.whirl, x, y - 0.12, z, rnd(0.25, 0.5), 9, -0.7, rnd(0.8, 1.2)); spray(FX.petal, x, y, z, 3, 1.4, 0.8, O(0.2, 0.85, MIXED));
    },
    land(e, x, y, z, p, f) { land(x, y, z, p, -(e.v ?? -10), f, (e.v ?? -10) > -4.5 && !e.dive); if (e.dive) { const a = p ? Math.atan2(p.vx, p.vz) : 0; spray(FX.tail, x, y + 0.12, z, 5, 4.4, 0.5, O(0.2, 1.05, DUST[f], 0, 0, 0, a - 1.5, a + 1.5)); } },
    slide(e, x, y, z, p, f) { const a = p ? Math.atan2(p.vx, p.vz) : 0; spray(FX.tail, x, y + 0.14, z, 6, 3.6, 0.8, O(0.2, 1, DUST[f], 0, 0, 0, a + Math.PI - 0.8, a + Math.PI + 0.8)); bits(f, x, y, z, 6, 1.6, 2.6); strip(ST.slash, x, y + 0.12, z, Math.sin(a), 0, Math.cos(a), 1.1, 0, WHITE, -1, 0); },
    dive(e, x, y, z, p) {
      const v = Math.hypot(p?.vx || 0, p?.vz || 0) || 1, c = p ? p.vx / v : 0, s = p ? p.vz / v : -1;
      strip(ST.swoosh, x - c * 0.3, y + 0.75, z - s * 0.3, c, 0.12, s, 1.2, 0, WHITE, -1, 0.04); strip(ST.slash, x - c * 1.1, y + 0.7, z - s * 1.1, c, 0.12, s, 1.15, 0.05, WHITE, -1, 0.05); strip(ST.slash, x - c * 1.8, y + 0.65, z - s * 1.8, c, 0.12, s, 0.85, 0.1, WHITE, -1, 0.03);
      spray(FX.puffS, x - c * 0.5, y + 0.5, z - s * 0.5, 5, 1.8, 0.4, O(0.2, 1.1, WHITE, 0, -c * 1.5, -s * 1.5)); lines(x + c, y + 0.8, z + s, -c, -0.1, -s, 6, 0.8);
    },
    perfect(e, x, y, z, p) {
      const v = Math.hypot(p?.vx || 0, p?.vz || 0) || 1, c = p ? p.vx / v : 0, s = p ? p.vz / v : -1;
      put(FX.star, x, y + 0.45, z, (p?.vx || 0) * 0.4, 0.3, (p?.vz || 0) * 0.4, 1.2); strip(ST.gold, x, y + 0.55, z, c, 0.25, s, 1); strip(ST.gold, x, y + 0.05, z, 0, 1, 0, 0.9, 0.05); spray(FX.spark, x, y + 0.5, z, 9, 3.6, 2.4, O(0.15, 1, GOLD)); light(x, y + 0.5, z, 0.55, GOLD);
    },
    wall(e, x, y, z, p) { // a flat fan on the wall itself
      const nx = e.nx, nz = e.nz, X = x - nx * 0.38, Z = z - nz * 0.38, f = 'stone', m = Q(12);
      for (let i = 0; i < m; i++) { const a = -2.7 + (i + Math.random()) / m * 5.4, s = rnd(2.2, 4.4), u = Math.sin(a) * s; put(FX.puffS, X, y + 0.25, Z, -nz * u + nx * 0.4, -Math.cos(a) * s, nx * u + nz * 0.4, rnd(1.1, 1.75), 0, DUST[f]); }
      strip(ST.ring, X + nx * 0.06, y + 0.3, Z + nz * 0.06, nx, 0, nz, 0.75); put(FX.starS, X + nx * 0.15, y + 0.35, Z + nz * 0.15, nx, 0.5, nz, 1.25); spray(FX.chip, X + nx * 0.1, y + 0.3, Z + nz * 0.1, 3, 1.2, 1.2, O(0.05, 0.8, STONE, 0, nx * 1.5, nz * 1.5));
    },
    touch(e, x, y, z) { spray(FX.puffS, x - e.nx * 0.36, y + 0.7, z - e.nz * 0.36, 3, 0.9, 0.4, O(0.08, 0.8, DUST.stone)); },
    mantle(e, x, y, z, p, f) { const a = p?.yaw ?? 0; spray(FX.puffS, x + Math.sin(a) * 0.45, y + 1.0, z + Math.cos(a) * 0.45, 4, 1.2, 0.5, O(0.25, 0.85, DUST[f])); },
    glide(e, x, y, z, p) { strip(ST.ring, x, y + 2.0, z, 0, 1, 0, 1); strip(ST.rim, x, y + 1.95, z, 0, 1, 0, 1, 0, WHITE, -1, 0.3); strip(ST.rim, x, y + 1.95, z, 0, 1, 0, 1.2, 0.06, WHITE, -1, 0.8); spray(FX.puffS, x, y + 1.9, z, 6, 2.4, 0.2, O(0.6, 0.95, WHITE)); spray(FX.petal, x, y + 1.9, z, 4, 1.8, 1, O(0.6, 0.9, MIXED)); },
    fold(e, x, y, z) { spray(FX.puffS, x, y + 1.7, z, 3, 1.2, 0.2, O(0.3, 0.8, WHITE)); },
    lift(e, x, y, z) { strip(ST.ring, x, y + 0.1, z, 0, 1, 0, 1.1); strip(ST.wrap, x, y, z, 0, 1, 0, 1.5, 0, WHITE, -1, 0.2); strip(ST.wrap, x, y, z, 0, 1, 0, 1.5, 0.05, WHITE, -1, 0.7); spray(FX.puff, x, y + 0.1, z, 6, 2.2, 2.4, O(0.3, 0.9, WHITE)); spray(FX.leaf, x, y + 0.3, z, 4, 1.4, 5, O(0.4, 1, GREEN)); },
    rail(e, x, y, z, p) { spray(FX.streak, x, y + 0.08, z, 10, 2.8, 3.2, O(0.1, 1, GOLD, 0, 0, (p?.vz || 0) * 0.3)); put(FX.starS, x, y + 0.15, z, 0, 0.3, 0, 1.4, 0, GOLD); strip(ST.gold, x, y + 0.1, z, 0, 1, 0, 0.5); },
    grab(e, x, y, z) { spray(FX.leaf, x, y + 1.7, z, 5, 1.1, 0.6, O(0.2, 0.9, GREEN)); spray(FX.puffS, x, y + 1.5, z, 3, 0.9, 0.3, O(0.12, 0.7, CREAM)); },
    letgo(e, x, y, z, p) { lines(x, y + 0.8, z, -(p?.vx || 0), -(p?.vy || 0), -(p?.vz || 0), 4, 0.5); strip(ST.slash, x, y + 0.6, z, p?.vx || 0, p?.vy || 1, p?.vz || -1, 1, 0, WHITE, -1, 0.1); },
    smash(e, x, y, z, p) {
      const s = WW?.C?.solids[e.s], jar = /jar|pot|vase/.test(s?.look || ''), k = 0.45, vx = (p?.vx || 0) * k, vz = (p?.vz || 0) * k;
      spray(jar ? FX.shard : FX.splinter, x, y, z, 15, 3.2, 5.4, O(0.55, 1, jar ? CLAY : WOOD, 0, vx, vz)); if (!jar) spray(FX.paper, x, y + 0.3, z, 9, 2.4, 3.4, O(0.7, 1, PAPER, 0, vx, vz)); else spray(FX.petal, x, y, z, 10, 2, 5, O(0.3, 1, MIXED, 0, vx * 0.5, vz * 0.5));
      spray(FX.puffL, x, y - 0.3, z, 8, 3.8, 0.9, O(0.4, 0.95, CREAM, 0.04, vx * 0.7, vz * 0.7)); put(FX.star, x, y + 0.1, z, 0, 0, 0, 1.05, 0, CREAM); strip(ST.ring, x, y, z, vx || 0.01, 0, vz || 1, 1.25); lines(x, y, z, vx, 0.2, vz, 7, 0.9, ST.line, 1.2);
    },
    bounce(e, x, y, z) { strip(ST.ring, x, y + 0.08, z, 0, 1, 0, 1.4); strip(ST.gold, x, y + 0.12, z, 0, 1, 0, 0.9, 0.06); spray(FX.puff, x, y + 0.12, z, 8, 3.8, 0.4, O(0.5, 0.85, WHITE)); spray(FX.twinkle, x, y + 0.3, z, 6, 2, 3, O(0.4, 1, GOLD)); lines(x, y + 0.6, z, 0, 1, 0, 5, 0.6); },
    coin(e, x, y, z) {
      const k = C?.coins?.[e.c]; if (k) { x = k.x; y = k.y; z = k.z; } else y += 0.9;
      strip(ST.gold, x, y, z, R(0.3), 1, 0.4, 0.42); put(FX.starS, x, y + 0.1, z, 0, 1, 0, 1.1, 0.04, GOLD); spray(FX.twinkle, x, y, z, 5, 1.7, 1.2, O(0.12, 0.8, GOLD));
      for (let i = 0; i < 7; i++) put(FX.toCount, x, y + 0.35, z, 0, 0, 0, 1.25 - i * 0.14, 0.16 + i * 0.022); // a thin line of sparks to the counter
    },
    lantern(e, x, y, z) {
      const l = C?.lanterns?.[e.l], w = l?.yaw || 0; x += Math.cos(w) * 0.62; z -= Math.sin(w) * 0.62; y += 1.95; if (l) { l.fx = x; l.fy = y; l.fz = z; }
      light(x, y, z, 0.85); light(x, y, z, 0.34, GOLD); put(FX.star, x, y, z, 0, 0, 0, 0.75, 0, GOLD); strip(ST.gold, x, y, z, 0, 1, 0, 0.9, 0.05, WARM); spray(FX.twinkle, x, y, z, 7, 1.6, 1.2, O(0.2, 1, WARM));
      for (let i = Q(14); i > 0; i--) put(FX.fly, x + R(0.7), y - rnd(0, 1.4), z + R(0.7), R(0.12), rnd(0.35, 0.8), R(0.12), rnd(0.7, 1.35), Math.random() * 0.7);
    },
    gem(e, x, y, z) { // a real moment
      const k = C?.gems?.[e.g]; if (k) { x = k.x; y = k.y; z = k.z; }
      put(FX.dumpling, x, y, z, 0, 2.6, 0); for (let i = 0; i < 11; i++) strip(ST.ray, x, y + 0.75, z, i / 11 * TAU + R(0.12), 0, 0, i % 2 ? 1.15 : 0.75, 0.04 + Math.random() * 0.08);
      light(x, y + 0.7, z, 1.05, GOLD); put(FX.star, x, y + 0.7, z, 0, 0, 0, 1.5, 0.05); strip(ST.gold, x, y + 0.2, z, 0, 1, 0, 1.7); strip(ST.gold, x, y + 0.2, z, 0, 1, 0, 1.2, 0.14); spray(FX.spark, x, y + 0.4, z, 14, 4, 4.4, O(0.2, 1.3, GOLD));
      for (let i = Q(12); i > 0; i--) put(FX.starS, x + R(1.3), y + 0.7 + R(1), z + R(1.3), 0, 0.3, 0, rnd(0.5, 1), rnd(0.15, 1.1), GOLD); petals(x, y + 0.6, z, 14, 2.4, 4.4, 0.3);
    },
    hit(e, x, y, z) { put(FX.star, x, y + 0.8, z, 0, 0, 0, 1.2, 0, WHITE); strip(ST.ring, x, y + 0.8, z, 0, 0.2, 1, 1.1); spray(FX.puff, x, y + 0.7, z, 7, 3.4, 1, O(0.2, 0.9, CREAM)); spray(FX.spark, x, y + 0.8, z, 7, 4.6, 3, O(0.1, 1.2, GOLD)); },
    respawn(e, x, y, z) { // petals come together where you will stand
      for (let i = Q(46); i > 0; i--) { const h = Math.random(), a = Math.random() * TAU, w = h < 0.45 ? 0.16 : h < 0.8 ? 0.26 : 0.17, b = Math.random() * TAU, d = rnd(1.4, 2.6); put(FX.gather, x + Math.sin(b) * w, y - 1.15 + h * 1.6, z + Math.cos(b) * w, Math.sin(a) * d, R(0.9), Math.cos(a) * d, 1.1, Math.random() * 0.18); }
      strip(ST.wrap, x, y - 1.2, z, 0, 1, 0, 1, 0.12, WHITE, -1, 0.15); strip(ST.wrap, x, y - 1.2, z, 0, 1, 0, 1, 0.2, PINK, -1, 0.65); light(x, y - 0.4, z, 0.7, PINK); spray(FX.twinkle, x, y - 0.4, z, 8, 1.4, 1.2, O(0.4, 1, JADE, 0.6));
    },
    check(e, x, y, z) { const k = C?.checkpoints?.[e.cp]; if (k) y = k.y; strip(ST.bell, x, y + 0.08, z, 0, 1, 0, 1); strip(ST.bell, x, y + 0.08, z, 0, 1, 0, 0.62, 0.16); strip(ST.hoop, x, y + 0.1, z, 0, 1, 0, 1); strip(ST.hoop, x, y + 0.1, z, 0, 1, 0, 0.7, 0.15, GOLD); spray(FX.twinkle, x, y + 0.4, z, 12, 3.4, 3, O(0.4, 1.3, JADE)); if (!C?.under) petals(x, y + 0.4, z, 9, 2.4, 3.6); /* no petals in a cave (places/peak.js) */ },
    finish(e, x, y, z) { rain = 7; rx = x; ry = y; rz = z; ON.check(NONE, x, y, z); petals(x, y + 1, z, 40, 4.5, 7, 0.8); put(FX.star, x, y + 1.6, z, 0, 0, 0, 1.6); },
    splash(e, x, y, z) { spray(FX.cloud, x, y + 0.4, z, 9, 3.4, 1.4, O(0.5, 0.9, WHITE)); spray(FX.puffL, x, y + 0.4, z, 8, 2, 4.6, O(0.4, 1.1, WHITE)); strip(ST.ring, x, y + 0.5, z, 0, 1, 0, 2.6); }, // into the sea of clouds
    creak(e, x, y, z) { spray(FX.chip, x, y - 0.3, z, 4, 0.8, 0.4, O(0.6, 0.8, WOOD)); spray(FX.puffS, x, y, z, 4, 1, 0.3, O(0.6, 0.9, DUST.wood)); },
    crack(e, x, y, z) { spray(FX.splinter, x, y - 0.1, z, 7, 1.8, 2.4, O(0.7, 0.9, WOOD)); spray(FX.puff, x, y, z, 7, 1.8, 0.4, O(0.7, 1, DUST.wood)); },
    emote(e, x, y, z) { spray(FX.twinkle, x, y + 1.7, z, 5, 1, 1.4, O(0.35, 0.9, GOLD)); },
  };
  ON.swept = ON.splash; ON.pop = ON.bounce; ON.steam = ON.lift; ON.dumpling = ON.gem;

  // ------------------------------------------------------------ every frame, for who is near
  const runners = new Map(), bone = (c, ...n) => { for (const k of n) { const b = c?.bones?.[k] || c?.bones?.get?.(k); if (b?.isObject3D) return b; } return null; }, v3 = new THREE.Vector3();
  function mark(c, p) {
    const key = c || p; let m = runners.get(key);
    if (!m) { m = { r: [-1, -1, -1, -1], g: [-1, -1], step: 0, side: 1, run: 0, own: 0, x: p.x, z: p.z, seen: 0, bones: null, from: null, spin: 0 }; runners.set(key, m); }
    if (c && m.from !== c.bones) { m.from = c.bones; m.bones = [bone(c, 'hand_l', 'handL', 'Hand_L'), bone(c, 'hand_r', 'handR', 'Hand_R'), bone(c, 'foot_l', 'footL', 'toe_l'), bone(c, 'foot_r', 'footR', 'toe_r')]; }
    m.seen = time; return m;
  }
  const HANDS = [[0.42, 0.95, -0.15], [-0.42, 0.95, -0.15], [0.14, 0.1, -0.3], [-0.14, 0.1, -0.3]]; // where hands and feet are when we do not know the bones: aside, up, forward
  const drops = (list) => { for (let i = 0; i < list.length; i++) if (list[i] >= 0) { let_go(list[i]); list[i] = -1; } };
  const feet = new WeakMap(), stir = p => wayOf(p && feet.get(p) || p?.look?.who).dust; // OWN MOVES: whose feet these are, and how much they stir up
  function trail(c, p, dt) {
    if (!dt || !p) return; if (c?.who) feet.set(p, c.who); const m = mark(c, p), at = c?.root?.position, x = at ? at.x : p.x, y = at ? at.y : p.y, z = at ? at.z : p.z;
    if (p.dead > 0) { drops(m.r); drops(m.g); return; }
    const sp = Math.hypot(p.vx, p.vz), fast = Math.hypot(sp, p.vy), g = p.ground, ux = sp > 0.1 ? p.vx / sp : Math.sin(p.yaw), uz = sp > 0.1 ? p.vz / sp : Math.cos(p.yaw), f = g ? floor(p) : 'grass'; m.run += dt * much;
    // running: a puff at every step, bigger when you are quick
    if (g && !p.rail && !(p.slide > 0) && sp > 3.2) {
      m.step += sp * dt; if (m.step > 1.75) { m.step = 0; m.side = -m.side; const q = clamp((sp - 5) / 5, 0, 1), sx = x + uz * 0.13 * m.side - ux * 0.15, sz = z - ux * 0.13 * m.side - uz * 0.15;
        if (f === 'water') { spray(FX.drop, sx, y + 0.05, sz, 5, 1.4, 3, O(0.08, 0.8, WATER, 0, p.vx * 0.3, p.vz * 0.3)); strip(ST.ripple, sx, waterAt(p) + 0.02, sz, 0, 1, 0, 0.5); }
        else { put(q > 0.55 ? FX.tail : FX.puffS, sx, y + 0.1, sz, -ux * (0.5 + q) + R(0.3), 0.35 + q * 0.4, -uz * (0.5 + q) + R(0.3), (0.6 + q * 0.45) * stir(p), 0, DUST[f]); if (f === 'grass' && Math.random() < (0.35 + q * 0.5) * much) put(FX.blade, sx, y + 0.08, sz, -ux * 1.2 + R(0.8), rnd(1.6, 2.6), -uz * 1.2 + R(0.8), 0.8); } }
    }
    // sliding: dust to both sides, with blades of grass or little stones
    if (g && p.slide > 0 && sp > 2) { m.own += dt * much; while (m.own > 0.032) { m.own -= 0.032; m.side = -m.side; const s = m.side, a = 0.9 + Math.random() * 1.6;
      if (f === 'water') put(FX.drop, x + uz * s * 0.25, y + 0.05, z - ux * s * 0.25, uz * s * a * 2 + p.vx * 0.3, rnd(1.5, 3.4), -ux * s * a * 2 + p.vz * 0.3, 1.2, 0, WATER);
      else { put(FX.tail, x + uz * s * 0.22 - ux * 0.1, y + 0.12, z - ux * s * 0.22 - uz * 0.1, uz * s * a * 1.5 - ux * 0.6, 0.6 + Math.random() * 0.5, -ux * s * a * 1.5 - uz * 0.6, rnd(0.65, 1) * stir(p), 0, DUST[f]); if (f === 'snow') { if (Math.random() < 0.6) put(FX.twinkle, x + uz * s * 0.3, y + 0.15, z - ux * s * 0.3, uz * s * a * 1.4, rnd(0.8, 1.8), -ux * s * a * 1.4, rnd(0.6, 1), 0, DUST.snow); } else if (Math.random() < 0.6) put(f === 'grass' ? FX.blade : FX.chip, x + uz * s * 0.25, y + 0.06, z - ux * s * 0.25, uz * s * a * 1.6 + p.vx * 0.25, rnd(1.6, 3), -ux * s * a * 1.6 + p.vz * 0.25, f === 'grass' ? 0.95 : 1.1, 0, f === 'grass' ? GREEN : f === 'wood' ? WOOD : STONE); } } }
    // along a wall
    if (p.sinking) { m.own += dt * much; while (m.own > 0.045) { m.own -= 0.045; const s = R(0.22); put(FX.puffS, x - p.wnx * 0.36 - p.wnz * s, y + (Math.random() < 0.5 ? 0.1 : 0.95), z - p.wnz * 0.36 + p.wnx * s, p.wnx * 0.5 + R(0.4), rnd(0.6, 1.4), p.wnz * 0.5 + R(0.4), rnd(0.6, 0.95), 0, DUST.stone); if (Math.random() < 0.3) put(FX.chip, x - p.wnx * 0.34, y + 0.15, z - p.wnz * 0.34, p.wnx * 1.2 + R(0.6), 0.5, p.wnz * 1.2 + R(0.6), 0.7, 0, STONE); } }
    // on the rail
    if (p.rail) { m.own += dt * much; while (m.own > 0.016) { m.own -= 0.016; put(FX.streak, x + R(0.06), y + 0.05, z - uz * 0.1, R(2.2), rnd(1.4, 4), -p.vz * 0.15 + R(1.4), rnd(0.8, 1.5)); if (Math.random() < 0.12) put(FX.starS, x + R(0.15), y + 0.1, z, 0, 0.6, -p.vz * 0.1, rnd(0.4, 0.7), 0, GOLD); } }
    // wind from hands and feet above 9 m/s, and white lines past you
    const wind = fast > 9 && !(p.glide) && p.stun <= 0 && !(p.dead > 0);
    if (wind) { const few = much < 0.6 ? 2 : 4;
      for (let i = 0; i < few; i++) { if (m.r[i] < 0) m.r[i] = take(i < 2 ? 0.022 : 0.015, i < 2 ? 0.3 : 0.22, p.rail ? GOLD[1] : WHITE[0], i < 2 ? 0.62 : 0.45); if (m.r[i] < 0) continue; const b = m.bones?.[i], h = HANDS[i]; if (b) { v3.setFromMatrixPosition(b.matrixWorld); if (Math.abs(v3.x - x) > 3 || Math.abs(v3.z - z) > 3) v3.set(x, y + h[1], z); } else v3.set(x + uz * h[0] + ux * h[2], y + h[1], z - ux * h[0] + uz * h[2]); feed(m.r[i], v3.x, v3.y, v3.z); }
      if (m.run > 0.085) { m.run = 0; const a = Math.random() * TAU, q = rnd(0.7, 1.7), d = rnd(1.2, 3.2), i = 1 / fast; strip(ST.line, x + uz * Math.cos(a) * q + p.vx * i * d, Math.max(y + 0.15, y + 0.75 + Math.sin(a) * q * 0.8 + p.vy * i * d), z - ux * Math.cos(a) * q + p.vz * i * d, -p.vx * i, -p.vy * i, -p.vz * i, rnd(0.8, 1.3)); }
    } else drops(m.r);
    // the umbrella: strokes along its rim, and long lines of air underneath
    if (p.glide && !c?.mounted && c?.wings && c.wings.open > .5) { const W = c.wings; // PRINCESS WINGS: two lines from the tips, and the glitter that falls from them
      for (let i = 0; i < 2; i++) { if (m.g[i] < 0) m.g[i] = take(0.022, 0.75, FROST, 0.62); const q = W.tips[i]; if (m.g[i] >= 0 && Math.abs(q.x - x) + Math.abs(q.z - z) < 6) feed(m.g[i], q.x, q.y, q.z); }
      if (m.run > (W.t < 1.2 ? 0.03 : 0.07) / Math.max(.4, much)) { m.run = 0; const q = W.tips[Math.random() < .5 ? 0 : 1], k = rnd(.25, 1); put(FX.frost, x + (q.x - x) * k + R(.12), y + 1.1 + (q.y - y - 1.1) * k + R(.1), z + (q.z - z) * k + R(.12), p.vx * .25 + R(.25), rnd(-.4, .2), p.vz * .25 + R(.25), rnd(.8, 1.7)); }
    } else if (p.glide && !c?.mounted) { m.spin += dt * 1.6;
      for (let i = 0; i < 2; i++) { if (m.g[i] < 0) m.g[i] = take(0.018, 0.5, WHITE[0], 0.6); if (m.g[i] < 0) continue; const s = i ? -1 : 1, w = Math.sin(m.spin * 5 + i * 3) * 0.1; feed(m.g[i], x + uz * 0.8 * s - ux * 0.1, y + 1.95 + w, z - ux * 0.8 * s - uz * 0.1); }
      if (m.run > 0.17) { m.run = 0; const s = Math.random() < 0.5 ? 1 : -1, q = rnd(0.5, 1.6); strip(ST.waft, x + uz * q * s + ux * 2.6, y + rnd(0.2, 2.6), z - ux * q * s + uz * 2.6, -ux, 0.12, -uz, rnd(0.7, 1.1)); if (Math.random() < 0.7) strip(ST.rim, x + p.vx * 0.1, y + 1.88, z + p.vz * 0.1, 0, 1, 0, rnd(0.95, 1.1), 0, WHITE); if (Math.random() < 0.5) put(FX.petal, x + ux * 1.5 + R(1.2), y + rnd(0.5, 2.4), z + uz * 1.5 + R(1.2), -ux, 0.6, -uz, 0.9); }
    } else drops(m.g);
    // dizzy
    if (p.stun > 0.2 && Math.random() < dt * 14) put(FX.twinkle, x + R(0.4), y + 1.6, z + R(0.4), 0, 0.3, 0, 1);
    own(c?.look?.trail || p.look?.trail, m, x, y, z, sp, dt);
  }
  function gone(m, k) { if (time - m.seen > 0.25) { drops(m.r); drops(m.g); if (time - m.seen > 3) runners.delete(k); } }
  const waterAt = p => { for (const w of C?.water || NOTHING) if (p.y < w.y + 0.05 && p.y > w.y - 0.8) return w.y; return p.y; };
  // the trail somebody chose: only to look at
  const OWN = { petals: [FX.petal, 0.07, PINK, 0.9], flour: [FX.puffS, 0.06, WHITE, 0.9], stars: [FX.twinkle, 0.05, GOLD, 1.2], sparks: [FX.streak, 0.022, WARM, 2.1], steam: [FX.whirl, 0.08, WHITE, 0.9], rainbow: [FX.puffS, 0.04, RAINBOW, 1], ginkgo: [FX.ginkgo, 0.08, YELLOW, 0.9], fireflies: [FX.fly, 0.1, WARM, 1], lotus: [FX.petal, 0.06, cols(['#FBE3EC', '#F6A9C4']), 1.1] };
  function own(name, m, x, y, z, sp, dt) { const o = Object.hasOwn(OWN, name || '') ? OWN[name] : null; if (!o || sp < 2.5) return; m.t = (m.t || 0) + dt * much; let n = 0; while (m.t > o[1] && n++ < 4) { m.t -= o[1]; const d = o[0]; if (d.mode === ORBIT) put(d, x, y + 0.2, z, 0.3, 6, 0.5, o[3], 0, o[2]); else put(d, x + R(0.22), y + rnd(0.15, 1), z + R(0.22), R(0.4), rnd(0.2, 1), R(0.4), o[3], 0, o[2]); } }

  // ------------------------------------------------------------ the world itself: columns of steam, fireflies at lit lanterns
  const slots = Array.from({ length: 5 }, () => ({ l: null, a: 0, t: 0 })), EACH = LIFT / 5; let look4 = 0, amb = 0, taker = null, fixed = false; const V = new THREE.Vector3(); // taker: who took the last coin
  function columns(dt, cx, cy, cz) {
    steaming = 0; high = 0; if (!C?.lifts?.length) return; look4 -= dt;
    if (look4 <= 0) { look4 = 0.5; for (const s of slots) if (s.l && Math.abs(s.l.z - cz) > 72) s.l = null, clear(s); for (const l of C.lifts) if (Math.abs(l.z - cz) < 62 && !slots.some(s => s.l === l)) { const s = slots.find(q => !q.l); if (s) { s.l = l; s.a = -1; } } }
    for (let j = 0; j < slots.length; j++) { const s = slots[j], l = s.l; if (!l) continue;
      const on = !l.on || l.on(WW ? WW.t : time) ? 1 : 0, was = s.a; s.a = s.a < 0 ? on : clamp(s.a + (on ? dt * 5 : -dt * 3), 0, 1);
      if (was !== s.a) { const n = much > 0.9 ? EACH : EACH - 1; for (let i = 0; i < EACH; i++) { const q = j * EACH + i; if (was < 0) { ST.strand.r0 = l.r * (0.55 + 0.42 * (i % 2)); ST.strand.h = l.y1 - l.y0; ST.strand.turns = 0.10 * (l.y1 - l.y0) + 0.5; ST.strand.speed = 0.055 * l.v / Math.max(0.6, (l.y1 - l.y0) / 9); ST.strand.w = 0.09 + l.r * 0.04; strip(ST.strand, l.x, l.y0, l.z, 0, 1, 0, 1, -10, ST.strand.col, q, (i + 0.3) / EACH); } bC.array[q * 4 + 3] = i < n ? s.a * ST.strand.alpha : 0; } dirty = true; }
      if (s.a > 0) { steaming++; high = (j + 1) * EACH; }
      if (s.a > 0.4 && Math.abs(l.z - cz) < 46) { s.t += dt * much; while (s.t > 0.055) { s.t -= 0.055; const h = l.y1 - l.y0, q = Math.random(); if (q < 0.3) put(FX.upLeaf, l.x, l.y0 + Math.random() * h * 0.4, l.z, l.r * rnd(0.4, 0.95), rnd(3, 5), l.v * rnd(0.45, 0.8), rnd(0.8, 1.2)); else if (q < 0.9) put(FX.puff, l.x + R(l.r * 0.6), l.y0 + 0.15, l.z + R(l.r * 0.6), R(0.4), l.v * rnd(0.35, 0.7), R(0.4), rnd(0.9, 1.5), 0, WHITE); else strip(ST.ring, l.x, l.y0 + rnd(0.2, h * 0.7), l.z, 0, 1, 0, l.r * 0.75); } } }
  }
  let steaming = 0, high = 0; // high: up to which strip there is steam
  const clear = s => { const j = slots.indexOf(s); for (let i = 0; i < EACH; i++) bC.array[(j * EACH + i) * 4 + 3] = 0; dirty = true; };
  let dirty = false;

  const BURST = {
    frost(x, y, z, o) { spray(FX.frost, x, y, z, o.n || 24, 2.4, 1.6, O(0.5, 1.5, FROSTS)); light(x, y, z, 0.5, FROSTS); }, // PRINCESS WINGS // by hand, for the menu, the podium and the ends of things
    slide: (x, y, z, o) => { if (o.floor === 'water') spray(FX.drop, x, y, z, 9, 1.8, 3, O(0.2, 1, WATER)); else { spray(FX.puffS, x, y, z, 6, 1.6, 0.6, O(0.15, 1, WHITE)); if (o.floor === 'snow') bits('snow', x, y, z, 9, 2, 2.4); } }, // you sit down on a slide (echo/slide.js)
    dust: (x, y, z, o) => spray(FX.puff, x, y + 0.1, z, o.n || 8, 2.6, 0.4, O(0.2, o.scale || 1, DUST[o.floor] || CREAM)), puff: (x, y, z, o) => spray(FX.puffS, x, y, z, o.n || 6, 1.6, 0.6, O(0.15, o.scale || 1, WHITE)),
    petals: (x, y, z, o) => petals(x, y, z, o.n || 14), leaves: (x, y, z, o) => spray(FX.leaf, x, y, z, o.n || 10, 2, 3, O(0.4, o.scale || 1, GREEN)), confetti: (x, y, z, o) => petals(x, y, z, o.n || 40, 4, 6, 1),
    stars: (x, y, z, o) => { put(FX.star, x, y, z, 0, 0, 0, o.scale || 1); spray(FX.spark, x, y, z, o.n || 9, 3, 3, O(0.1, 1, GOLD)); }, sparks: (x, y, z, o) => spray(FX.streak, x, y, z, o.n || 12, 4, 4, O(0.1, o.scale || 1, GOLD)),
    glow: (x, y, z, o) => light(x, y, z, o.scale || 1), fireflies: (x, y, z, o) => { for (let i = Q(o.n || 10); i > 0; i--) put(FX.fly, x + R(1), y + R(0.6), z + R(1), R(0.12), rnd(0.2, 0.6), R(0.12), rnd(0.7, 1.3)); }, ring: (x, y, z, o) => strip(ST.ring, x, y + 0.06, z, o.dx || 0, o.dy ?? 1, o.dz || 0, o.scale || 1),
    lines: (x, y, z, o) => lines(x, y, z, o.dx || 0, o.dy || 0, o.dz ?? 1, o.n || 6, 0.8, ST.line, o.scale || 1), water: (x, y, z, o) => splash(x, y, z, o.scale || 0.7), land: (x, y, z, o) => land(x, y, z, null, o.v || 14, o.floor || 'grass', false),
  };
  const api = {
    ready, floor,
    on(e, p = null, W = null) {
      const ev = typeof e === 'string' ? { type: e } : e, f = ON[ev.type]; if (W && W !== WW) { WW = W; if (W.C && W.C !== C) api.course(W.C); } if (!f || !Object.hasOwn(ON, ev.type)) return;
      if (ev.type === 'coin') taker = p; const x = ev.x ?? p?.x ?? 0, y = ev.y ?? p?.y ?? 0, z = ev.z ?? p?.z ?? 0; f(ev, x, y, z, p, floor(p, ev.look && floorKind(ev.look) !== 'grass' ? ev.look : null));
    },
    trail, burst(kind, x, y, z, o) { if (Object.hasOwn(BURST, kind)) BURST[kind](x, y, z, o || NONE); else if (Object.hasOwn(ON, kind)) ON[kind](o || NONE, x, y, z, null, o?.floor || 'grass'); },
    course(c) { C = place.C = c; look4 = 0; rain = 0; for (const s of slots) { if (s.l) clear(s); s.l = null; } }, counter(nx, ny) { fixed = nx !== undefined; if (fixed) U.hud.value.set(nx, ny); },
    tier(t) { tier = t; much = MUCH[t] ?? 1; },
    update(dt, camera) {
      time += dt; U.time.value = time; { const n = U0.dark?.value || 0; U.lit.value.setRGB(1.06 - 0.86 * n, 1.03 - 0.79 * n, 0.97 - 0.62 * n); U.dark.value.setRGB(0.66 - 0.57 * n, 0.73 - 0.61 * n, 0.9 - 0.66 * n); } const t = look?.tier; if (t && t !== tier && Object.hasOwn(MUCH, t)) api.tier(t); // dust and leaves are dark at night, sparks are not
      const e = camera?.matrixWorld?.elements, cx = e ? e[12] : 0, cy = e ? e[13] : 0, cz = e ? e[14] : 0;
      columns(dt, cx, cy, cz);
      amb += dt * much; if (amb > 0.3) { amb = 0; const l = C?.lanterns; if (l?.length) { const q = l[(Math.random() * l.length) | 0]; if (q.lit && q.fx !== undefined && Math.abs(q.fz - cz) < 34) put(FX.fly, q.fx + R(0.8), q.fy - rnd(0.2, 1.2), q.fz + R(0.8), R(0.1), rnd(0.1, 0.35), R(0.1), rnd(0.6, 1)); } }
      if (rain > 0) { rain -= dt; for (let i = Q(dt * 46); i > 0; i--) put(Math.random() < 0.5 ? FX.ginkgo : FX.petal, rx + R(7), ry + rnd(4, 7.5), rz + R(7), R(0.8), -0.4, R(0.8), 1.15, 0, Math.random() < 0.5 ? YELLOW : MIXED); }
      runners.forEach(gone);
      weave(camera);
      if (!fixed && taker && camera) { V.set(taker.x, taker.y + 0.95, taker.z).project(camera); if (V.z < 1) U.hud.value.set(clamp(V.x, -1, 1), clamp(V.y, -1, 1)); }
      sFree = 0; if (sHigh) { send(S, 0, sLow, sHigh - sLow, N); sLow = N; sHigh = 0; }
      if (dirty || bNew) { send(B, LIFT, bFrom, dirty ? -1 : bNew, M); dirty = false; bFrom = bHead; bNew = 0; }
      const warm = time < 0.5; sprites.visible = warm || time < sEnd; strips.visible = warm || time < bEnd || steaming > 0; while (sTop && ends[sTop - 1] <= time) sTop--; sg.instanceCount = warm ? N : sTop; while (bTop > LIFT && until[bTop - 1] <= time) bTop--; qg.instanceCount = warm ? M : bTop > LIFT ? bTop : high; // nothing to draw: no draw call. The first half second always, so the shaders are ready
    },
    dispose() { for (const m of [sprites, strips, ribbons]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } quad.dispose(); map.dispose(); runners.clear(); },
  };
  return api;
}
