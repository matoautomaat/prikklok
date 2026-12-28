// CLOUD GARDEN: everything that grows, flows and drifts. The islands are made
// from the same sd() and top() the rules walk on, so feet stand on what you see.
// The models and the painted pictures come from art/sky/nature.py. Nothing here
// decides anything about the game, and nothing is made while you play.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { Field, Meadow, chop, boxOf, inside, round } from './herd.js';
import { loadPack } from './look.js';
import { picture as fetchPicture, once, sheet, squeeze } from './fetch.js';
import { QUAY } from './places/wharf.js';
const hypot = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z); // SPEED: the one of Math is slow on every phone

export const NATURE = ['tree_round', 'tree_gold', 'tree_maple', 'bamboo', 'bush', 'rock_a', 'rock_b', 'rock_c', 'reeds', 'flowers', 'lotus_small', 'islet_far', 'tree_blossom', 'tree_elder', 'heath'];
// the same leaves in another colour, no new model: name: [the model it is made of, how much red, green and blue its leaves get]. Blue above 5 is a sign for the paint (leaf): 10 blossom, 20 heather. The bark stays as it is
const DYED = { tree_blossom: ['tree_gold', 1, 1, 10], tree_elder: ['tree_round', 0.74, 0.8, 0.86], heath: ['bush', 1, 1, 20] };
function dyed(g, r, gr, b) { const n = g.clone(), A = g.attributes, c = new Float32Array(A.color.count * 3), leafy = A._card; for (let i = 0; i < A.color.count; i++) { const on = leafy && (leafy.getX(i) || leafy.getY?.(i)); c[i * 3] = A.color.getX(i) * (on ? r : 1); c[i * 3 + 1] = A.color.getY(i) * (on ? gr : 1); c[i * 3 + 2] = on && b > 5 ? b : A.color.getZ(i) * (on ? b : 1); } n.setAttribute('color', new THREE.BufferAttribute(c, 3)); return n; }
const HERE = new URL('./assets/nature/', import.meta.url).href, TAU = Math.PI * 2;
// grass: tufts on a square metre; far: where the last tuft is gone; lod: from here a lighter model will do; rim: how fine an edge is, in metres; soon: how much sooner the big lots change to their light form
const TIER = {
  high: { fine: 1, grass: 11, far: 52, lod: 40, rim: 0.5, blades: 1, flower: 1, air: 90, shade: 60, wild: 1 },
  medium: { grass: 7, far: 33, lod: 24, rim: 0.75, blades: 1, flower: 0.5, air: 50, shade: 34, wild: 0.7, soon: 0.6 },
  low: { grass: 3.2, far: 22, lod: 12, rim: 1.0, blades: 0, flower: 0.2, air: 28, shade: 0, wild: 0.4, soon: 0.9 },
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lin = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
// four soft clouds in one small tile: wind, patches of colour and water all read from it
function clouds() {
  const n = 256, d = new Uint8Array(n * n * 4), R = dice(5);
  for (let c = 0; c < 4; c++) { const a = new Float32Array(n * n); for (const [q, w] of [[4, 1], [8, 0.62], [17, 0.36], [36, 0.18]]) { const g = Float32Array.from({ length: q * q }, R); for (let j = 0; j < n; j++) { const v = j / n * q, y = v | 0, t = v - y, f = t * t * (3 - 2 * t), y1 = (y + 1) % q; for (let i = 0; i < n; i++) { const u = i / n * q, x = u | 0, s = u - x, e = s * s * (3 - 2 * s), x1 = (x + 1) % q; a[j * n + i] += w * ((g[y * q + x] * (1 - e) + g[y * q + x1] * e) * (1 - f) + (g[y1 * q + x] * (1 - e) + g[y1 * q + x1] * e) * f - 0.5); } } }
    let m = 0; for (const v of a) m += v * v; m = Math.sqrt(m / a.length); for (let i = 0; i < a.length; i++) d[i * 4 + c] = clamp((a[i] / m * 0.21 + 0.5) * 255, 0, 255); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- what every shader here knows
// The wind walks over the garden in long waves; the meadow has large soft patches of colour.
const COMMON = `uniform sampler2D nNoise, nMap; uniform float nT; uniform vec3 nMe; uniform vec4 nBox; uniform vec4 nBody[6]; uniform sampler2D nTone; uniform float nRain, nOpen; uniform vec2 nFar; uniform vec3 nWind; uniform float nLod; uniform sampler2D nPaint;
  #define NW normalize(nWind.xy + vec2(0.0001))
  float nGust(vec2 p) { vec2 w = NW, q = vec2(dot(p, w), dot(p, vec2(-w.y, w.x))); float a = texture2D(nNoise, vec2(q.x * 0.040 - nT * 0.115, q.y * 0.013 + nT * 0.004)).r, b = texture2D(nNoise, vec2(q.x * 0.110 - nT * 0.230, q.y * 0.045)).g; return smoothstep(0.34, 0.80, a * 0.74 + b * 0.30); }
  #ifdef NPAINTED // a weak phone reads it from one small picture: paint()
  vec3 nMeadow(vec2 p) { vec3 c = texture2D(nPaint, (p - nBox.xy) * nBox.zw).rgb; return c * c; }
  #else
  vec3 nMeadow(vec2 p) { vec4 a = texture2D(nNoise, p * 0.0137), b = texture2D(nNoise, p * 0.049 + 0.31);
    vec3 c = mix(${lin('#829A3C')}, ${lin('#9FAE46')}, smoothstep(0.32, 0.62, a.g)); c = mix(c, ${lin('#C6C460')}, smoothstep(0.48, 0.74, b.b) * 0.75); c = mix(c, ${lin('#6FA84E')}, smoothstep(0.54, 0.76, b.r) * 0.55);
    vec4 o = texture2D(nTone, (p - nBox.xy) * nBox.zw); return mix(c, o.rgb * o.rgb * (0.62 + 1.05 * dot(c, vec3(0.34, 0.56, 0.1))) * mix(vec3(1.0), vec3(1.16, 1.0, 0.84), (b.g - 0.5) * 1.6), o.a); } // every area has its own grass (nTone)
  #endif
  // where a blade is pushed: by you, and by whoever else walks here. xy: which way, z: how much
  vec3 nPush(vec3 at, vec2 tip) { vec2 m = tip - nMe.xz; float n = length(m), k = (1.0 - smoothstep(0.20, 0.95, n)) * step(abs(nMe.y - at.y - 0.3), 1.2); vec3 r = vec3(m / (n + 0.05), k);
    if (nOpen > 0.5) for (int i = 0; i < 6; i++) { vec4 b = nBody[i]; if (abs(b.y - at.y - 0.3) > 1.4) continue; m = tip - b.xz; n = length(m); k = 1.0 - smoothstep(b.w * 0.45, b.w * 1.35 + 0.25, n); if (k > r.z) r = vec3(m / (n + 0.05), k); } return r; }
`;
const FRAGS = `varying vec3 nV, nM; varying vec3 nP, nN; uniform vec3 nSun, nSunCol, nSkyLow, nSkyTop;
  float nDots(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  uniform vec4 nHole; uniform vec2 nWide; float nKeep = 1.0;
  // what stands between the camera and the player goes thin: an even veil, a quarter of it is left. Every leaf of a crown covers the same quarter
  // of the samples of a dot, so ten leaves behind each other are as thin as one. Without those samples (lean) it is done with dots, in a fixed pattern
  void nClear() { float before = nV.z - nM.z; vec2 a = nV.xy / -nV.z - nM.xy / -nM.z; float r = length(a * vec2(0.80, a.y > 0.0 ? 0.42 : 0.85)) * -nM.z; // more above your head: that is where you look
    float k = max(smoothstep(0.8, 1.8, before) * (1.0 - smoothstep(1.1, 2.1, r)) * 0.75, 1.0 - smoothstep(0.9, 2.6, -nV.z));
    vec2 h = gl_FragCoord.xy - nHole.xy; h.y *= 0.8; k = max(k, nWide.y * (1.0 - smoothstep(0.62, 1.0, length(h) / (nHole.z * nWide.x))) * (1.0 - smoothstep(nHole.w - 1.2, nHole.w, -nV.z))); // in a fight: whoever you fight with as well (combat/framing.js). nWide: how wide, and how much of a leaf goes
    #ifdef NVEIL
      if (k > 0.96) discard; nKeep = 1.0 - k;
    #else
      vec2 c = floor(mod(gl_FragCoord.xy, 4.0)); if (k > 0.0 && k > fract(dot(c, vec2(0.25, 0.5)) + 0.5 * mod(c.x * floor(c.y * 0.5) + c.y * floor(c.x * 0.5), 2.0) + 0.03125 + fract(c.x * 0.5) * 0.375)) discard;
    #endif
  }
`;
const PLACE = `{ vec4 w = vec4(transformed, 1.0); vec3 nn = objectNormal;
  #ifdef USE_INSTANCING
    w = instanceMatrix * w; nn = mat3(instanceMatrix) * nn;
  #endif
  w = modelMatrix * w; nP = w.xyz; nN = normalize(mat3(modelMatrix) * nn); nV = (viewMatrix * w).xyz; nM = (viewMatrix * vec4(nMe + vec3(0.0, 1.0, 0.0), 1.0)).xyz; }`;

export async function createNature(look) {
  const U = look.U, tierName = () => (typeof look.tier === 'string' && TIER[look.tier] ? look.tier : 'medium');
  const pic = async (f, { srgb = true, wrap = true, small = false } = {}) => { const s = small ? sheet(HERE + f, tierName(), look.lean) : { url: HERE + f, most: 0 }, t = new THREE.Texture(squeeze(await fetchPicture(s.url), s.most)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; once(t).needsUpdate = true; return t; };
  const [gltf, atlas, grassTex, stoneTex, rockTex, cliffTex] = await Promise.all([loadPack('nature'), pic('leaves.webp', { wrap: false, small: true }), pic('grass.webp', { srgb: false }), pic('stone.webp'), pic('rock.webp'), pic('cliff.webp', { small: true })]), noise = clouds();
  const model = {}; gltf.scene.traverse(o => { if (o.isMesh) model[o.name] = o.geometry; });
  for (const k in DYED) for (const s of ['', '_lo', '_leaf', '_leaf_lo']) { const [from, ...c] = DYED[k], g = model[from + s]; if (g) model[k + s] = dyed(g, ...c); }
  const flat = new THREE.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1); flat.needsUpdate = true; const flat0 = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); flat0.needsUpdate = true;
  const N = { nNoise: { value: noise }, nMap: { value: flat }, nT: { value: 0 }, nMe: { value: new THREE.Vector3(0, -99, 0) }, nBox: { value: new THREE.Vector4(0, 0, 1, 1) }, nFar: { value: new THREE.Vector2(12, 32) }, nLod: { value: 1 }, nGrass: { value: grassTex }, nRock: { value: rockTex }, nCrag: { value: new THREE.Vector2(1e9, 0) } /* C.crag: { x, y }: east of x steep ground is grey rock and cold water dark, above y there is snow in its cracks (places/peak_east.js) */, nCliff: { value: cliffTex }, nSun: U.sunDir, nSunCol: U.sunCol, nHole: { value: new THREE.Vector4(0, 0, 0.01, 0) }, nWide: { value: new THREE.Vector2(1, 0.75) }, nSkyLow: U.skyLow, nSkyTop: U.skyTop, nWind: U.wind,
    nTone: { value: flat0 }, nPaint: { value: flat0 }, nOpen: { value: 0 }, nMoss: { value: 1 }, nBody: U.bodies || { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -999, 0, 0)) }, nRain: U.rain || { value: 0 }, nNight: U.night || { value: 0 }, nMoon: U.moon || { value: 0 }, nStars: U.stars || { value: 0 }, nMoonAt: U.moonAt || { value: new THREE.Vector3(0, 1, 0) }, nWay: U.way || { value: new THREE.Vector3(0, 0, -1) }, nAir: { value: new Float32Array(8) } };
  const trash = [], own = x => { trash.push(x); return x; }; // trash: what belongs to the world that is standing now

  // The colour of the meadow does not change, but every bit of ground, grass, rock and paving asks for it in every picture, and that is three looks
  // and a lot of mixing. On a low quality it is painted once for the whole land (half a metre a dot, 1 MB at most) and after that it is one look.
  const painted = () => !!look.paint && tierName() === 'low'; let done = false;
  function paint() {
    if (done || !painted() || !group) return; done = true; const { z, w } = N.nBox.value, k = 512 * Math.min(z, w), t = look.paint(`varying vec2 vUv; ${COMMON} void main() { gl_FragColor = vec4(sqrt(nMeadow(nBox.xy + vUv / nBox.zw)), 1.0); }`, N, Math.ceil(k / z), Math.ceil(k / w)); trash.push(t); N.nPaint.value = t.texture;
  }

  // ---------------------------------------------------------------- materials
  // LOOK decides how light falls; here we only put in our own movement and paint.
  const made = new Map();
  function dress(key, o, p, as = key) {
    if (made.has(as)) return made.get(as);
    const base = look.toon(o), m = base.clone(), first = base.onBeforeCompile, k0 = base.customProgramCacheKey;
    if (p.shade && m.sk) { m.sk.u.skTint.value.set(...p.shade); m.sk.u.skQ.value.w = 0.04; }
    if (p.clear) { m.transparent = true; m.depthWrite = false; m.forceSinglePass = true; /* falling water once, not its back and its front apart */ } if (p.set) Object.assign(m, p.set); if (p.see && look.veiled) m.alphaToCoverage = true;
    m.onBeforeCompile = (s, r) => {
      Object.assign(s.uniforms, N); const v = s.vertexShader, f = s.fragmentShader, know = painted() ? '#define NPAINTED\n' + COMMON : COMMON;
      s.vertexShader = v.replace('#include <batching_vertex>', '#ifdef USE_BATCHING\n mat4 batchingMatrix = mat4(1.0); // a field lies where it was made\n#endif').replace('#include <common>', `#include <common>\n${know} varying vec3 nV, nM; varying vec3 nP, nN;\n${p.head || ''}`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (p.normal || '')).replace('#include <begin_vertex>', `#include <begin_vertex>\n${p.vertex || ''}\n${PLACE}`);
      s.fragmentShader = f.replace('#include <common>', `#include <common>\n${know}${p.see && look.veiled ? '#define NVEIL\n' : ''}${FRAGS}${p.fragHead || ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${p.see ? 'nClear();' : ''}\n${p.colour || ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${p.set?.side === 2 || o.side === THREE.DoubleSide ? 'normal = normalize(vNormal); // a thin thing has the same light on both sides' : ''}\n${!p.glow ? '' : p.keep ? p.glow : `{ vec3 e0 = totalEmissiveRadiance; ${p.glow} totalEmissiveRadiance = e0 + ( totalEmissiveRadiance - e0 ) * ( 1.0 - 0.94 * skNight ); }`}`); // at night the light of the day that is painted in goes too
      if (p.see && look.veiled) { const i = s.fragmentShader.lastIndexOf('}'); s.fragmentShader = s.fragmentShader.slice(0, i) + ' gl_FragColor.a *= nKeep;\n' + s.fragmentShader.slice(i); }
      first?.call(m, s, r);
    };
    m.customProgramCacheKey = () => k0.call(m) + '|nature|' + key + (painted() ? '|painted' : ''); m.name = 'nature:' + key; made.set(as, m); return m;
  }
  // The meadow, and the bare earth at the edges, beside the path and by the water. nMap: [path, things that stand here, edge of the land, water]
  const GREEN = [1.02, 1.10, 0.66]; // the shade in the meadow and under a tree is deep moss green, not blue
  const ground = () => dress('ground', { color: '#ffffff', kind: 'plain' }, { shade: GREEN, vertex: '{ float p = (texture2D(nMap, (position.xz - nBox.xy) * nBox.zw).r - 0.5) * 4.0; transformed.y -= 0.045 * smoothstep(0.0, -0.9, p); } // a path is trodden a little lower', fragHead: 'uniform sampler2D nGrass, nRock; uniform vec2 nCrag;', colour: `
    { vec4 g = texture2D(nMap, (nP.xz - nBox.xy) * nBox.zw); vec4 q = texture2D(nNoise, nP.xz * 0.21); vec3 t = texture2D(nGrass, nP.xz * 0.23).rgb, t2 = texture2D(nGrass, vec2(nP.z, -nP.x) * 0.061 + 0.4).rgb;
      float path = (g.r - 0.5) * 4.0, thing = (g.g - 0.5) * 4.0, edge = g.b * 4.0, wet = (g.a - 0.5) * 4.0, away = length(nV), wob = (q.r - 0.5) * 0.7, wave = nGust(nP.xz), far = smoothstep(nFar.x, nFar.y, away);
      vec3 c = nMeadow(nP.xz) * (0.66 + 0.62 * t.g) * (0.84 + 0.32 * t2.g);
      c *= mix(vec3(0.66, 0.74, 0.66), vec3(1.10, 1.08, 1.0) + vec3(0.26, 0.22, 0.10) * (wave - 0.35), far); // between the blades it is darker; far away the ground itself shows the wind
      vec3 earth = mix(${lin('#94713F')}, ${lin('#C9A268')}, t.r * 0.9 + (q.g - 0.5) * 0.5), sand = ${lin('#DCC593')} * (0.75 + 0.5 * t.r);
      float steep = smoothstep(0.76, 0.66, nN.y + (q.b - 0.5) * 0.14 + (t.g - 0.5) * 0.12) * smoothstep(0.05, 0.30, edge), way = 1.0 - smoothstep(-0.34, 0.16, path + wob * 1.1 + (t.g - 0.5) * 1.1), worn = smoothstep(-0.45, -1.05, path + wob * 1.4), tuft = smoothstep(0.50, 0.60, q.b * 0.62 + t.g * 0.38 + (0.5 - q.g) * 0.25);
      vec3 trod = mix(${lin('#8E6E3E')}, ${lin('#D8BA80')}, clamp(0.20 + 0.34 * worn + (q.g - 0.5) * 0.7 + (t.r - 0.5) * 1.7 + (t2.r - 0.5) * 0.6, 0.0, 1.0)); // warm earth with grit in it, lightest where most feet go; grass creeps in from the sides and stands in it in patches
      float white = 0.0; if (nP.x > nCrag.x) { white = 1.0; vec3 a3 = abs(nN); float k3 = smoothstep(0.42, 0.58, a3.z / (a3.x + a3.z + 0.001)), cold = smoothstep(nCrag.y - 3.0, nCrag.y + 3.0, nP.y + (q.r - 0.5) * 7.0), layer = 0.86 + 0.22 * smoothstep(-0.5, 0.6, sin(nP.y * 1.5 + q.r * 4.0 + 0.6 * sin(nP.x * 0.11 + nP.z * 0.17)));
        vec3 r3 = mix(texture2D(nRock, nP.zy * 0.13).rgb, texture2D(nRock, nP.xy * 0.13 + 0.37).rgb, k3); earth = mix(vec3(dot(r3, vec3(0.34))), r3, 0.35) * vec3(0.56, 0.60, 0.76) * layer; // grey, in layers
        float lie = cold * smoothstep(0.68, 0.80, nN.y * 1.0 + (q.b - 0.5) * 0.20 + (t.g - 0.5) * 0.16 + 0.05 * (layer - 0.97) * 5.0); earth *= 0.46 + 0.95 * max(0.0, dot(nN, normalize(vec3(skSun.x, 0.25, skSun.z)))); /* a light and a shadow side */ earth = mix(earth, vec3(0.80, 0.87, 1.0), lie); trod = mix(trod, vec3(0.50, 0.57, 0.74) * (0.72 + 0.5 * t.r), cold * 0.9); sand = mix(sand, vec3(0.34, 0.38, 0.42) * (0.6 + 0.8 * t.r), 0.85); way = 0.82 * (1.0 - smoothstep(-0.85, 0.30, path + wob * 1.7 + (t.g - 0.5) * 1.3)); trod = mix(trod, c * vec3(0.95, 0.86, 0.72), 0.42 * (1.0 - cold)); /* a foot path: no hard edge */ white = cold * smoothstep(0.62, 0.80, nN.y + (q.b - 0.5) * 0.24 + (t.g - 0.5) * 0.12); }
      c = mix(c, trod, way * (1.0 - 0.80 * tuft * (1.0 - worn * 0.35)) * 0.94); float dirt = steep; c = mix(c, earth, dirt * 0.9); float shore = 1.0 - smoothstep(-0.02, 0.34, wet + wob * 0.6); c = mix(c, sand, shore); c *= mix(1.0, 0.62, 1.0 - smoothstep(-0.5, 0.05, wet));
      if (white > 0.01) { vec4 d = texture2D(nNoise, vec2(nP.x * 0.8 + nP.z * 0.6, nP.z * 0.8 - nP.x * 0.6) * 0.031); vec2 e = vec2(0.5, 0.0), at = nP.xz - nBox.xy, gr = vec2(texture2D(nMap, (at + e.xy) * nBox.zw).r - texture2D(nMap, (at - e.xy) * nBox.zw).r, texture2D(nMap, (at + e.yx) * nBox.zw).r - texture2D(nMap, (at - e.yx) * nBox.zw).r); gr /= max(0.0001, length(gr)); // real snow: drifts, blue where it lies low, a trodden line with the prints of who went before
        float walk = 1.0 - smoothstep(-0.75, 0.15, path + wob), turn = floor(atan(gr.x, -gr.y) / 0.3927 + 0.5) * 0.3927, pace = dot(nP.xz, vec2(cos(turn), sin(turn))) / 0.46, side = mod(floor(pace), 2.0) * 2.0 - 1.0; // one walker: left, right, left, along the side of the path
        float print = (1.0 - smoothstep(0.35, 1.0, length(vec2((fract(pace) - 0.5) * 0.46 / 0.19, (path + 0.10 - side * 0.13) / 0.10)))) * (1.0 - far);
        vec3 snow = mix(vec3(0.48, 0.62, 1.0), vec3(0.72, 0.85, 1.14), smoothstep(0.30, 0.66, d.r * 0.7 + q.g * 0.2 + t.g * 0.1)) * (0.94 + 0.10 * t.r); snow = mix(snow, vec3(0.60, 0.70, 0.93) * (0.88 + 0.2 * t.g), 0.42 * walk); snow = mix(snow, vec3(0.42, 0.55, 0.92), 0.62 * print); c = mix(c, snow, white); }
      c *= mix(vec3(0.42, 0.50, 0.52), vec3(1.0), smoothstep(-0.30, 0.55, thing)); // soft dark where something stands on the land
      diffuseColor.rgb = c; }` });
  const TUFT = `attribute vec4 aA, aB; attribute vec4 aC; varying vec3 nC; varying float nH;
    float nSize(float away) { return smoothstep(0.0, 0.16, clamp((nFar.y - away) / (nFar.y - nFar.x), 0.0, 1.0) * 1.16 - aB.z); }`;
  const BEND = `float away = distance(cameraPosition, aA.xyz), big = nSize(away), h = position.y, a = aB.x * 6.2831853, ca = cos(a), sa = sin(a), g = nGust(aA.xz), s = aA.w * big * smoothstep(0.9, 3.4, away); vec3 q = position; // blades right before the lens lie down: you look over them
    
    q.xz = vec2(ca * q.x + sa * q.z, ca * q.z - sa * q.x) * big; `;
  const grass = () => dress('grass', { color: '#ffffff', kind: 'plain', side: THREE.DoubleSide }, {
    shade: GREEN, head: TUFT, normal: 'objectNormal = normalize(vec3(aC.x, 1.0, aC.y));',
    vertex: `{ ${BEND} q.xz *= 1.0 + away * 0.016; q.y *= s;
      vec2 push = NW * (0.05 + 0.62 * g) * h * h * s + vec2(sin(nT * 4.1 + aB.z * 40.0), cos(nT * 3.3 + aB.y * 40.0)) * (0.012 + 0.03 * g) * h;
      vec3 m = away < 26.0 ? nPush(aA.xyz, aA.xz + q.xz) : vec3(0.0); float near = m.z; push = mix(push, m.xy * h * 0.42, near); q.y *= 1.0 - near * 0.62; q.y -= dot(push, push) * 0.7;
      transformed = aA.xyz + vec3(q.x + push.x, q.y, q.z + push.y);
      vec3 c = nMeadow(aA.xz), root = c * vec3(0.50, 0.62, 0.52), tip = mix(c * vec3(1.02, 1.04, 0.98), c * vec3(1.30, 1.22, 1.06), aB.y) * (0.94 + 0.36 * g * h); nC = mix(root, tip, smoothstep(0.0, 0.85, h)); nC = mix(nC, c * vec3(1.10, 1.08, 1.0), smoothstep(nFar.x, nFar.y, away) * 0.8); nH = h; }`,
    fragHead: 'varying vec3 nC; varying float nH;', colour: 'diffuseColor.rgb = nC;', glow: 'totalEmissiveRadiance += nC * nSunCol * nH * nH * (0.05 + 0.30 * pow(clamp(dot(normalize(nP - cameraPosition), nSun), 0.0, 1.0), 2.0));' });
  const flower = () => dress('flower', { color: '#ffffff', vertexColors: true, kind: 'plain', side: THREE.DoubleSide }, {
    head: TUFT, normal: 'objectNormal = vec3(0.0, 1.0, 0.0);',
    vertex: `{ ${BEND} q *= s; vec2 push = NW * (0.04 + 0.42 * g) * h * h * s; vec3 m = away < 26.0 ? nPush(aA.xyz, aA.xz) : vec3(0.0); float near = m.z; push = mix(push, m.xy * h * 0.3, near); q.y *= 1.0 - near * 0.5;
      transformed = aA.xyz + vec3(q.x + push.x, q.y, q.z + push.y); nC = mix(vec3(1.0), aC.rgb, uv.x); nH = h; }`,
    fragHead: 'varying vec3 nC; varying float nH;', colour: 'diffuseColor.rgb *= nC;', glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.12;' });
  // Crowns: every leaf cluster is a card that always faces the camera, lit as a piece of one big round volume. _card: [sideways, up], _sway: how loose it hangs
  const SWAY = `attribute vec2 _card; attribute float _sway;`, LEAF = `{ vec3 o = position;
      #ifdef USE_INSTANCING
        mat3 I = mat3(instanceMatrix); o = instanceMatrix[3].xyz; float ph = dot(position, vec3(1.7, 2.3, 1.1));
      #else
        mat3 I = mat3(1.0); float ph = dot(position, vec3(1.3, 0.7, 1.9));
      #endif
      float g = nGust(o.xz), sz = length(I[0]), b = sin(nT * 1.25 + o.x * 0.7 + ph * 0.25) * 0.5 + 0.5; vec3 wind = vec3(NW.x, -0.12, NW.y) * (0.05 + 0.26 * g + 0.07 * b) * _sway;
      wind.y += sin(nT * 2.1 + ph) * 0.035 * _sway; transformed += transpose(I) * wind / (sz * sz);
      if (_card.x != 0.0 || _card.y != 0.0) { float t = sin(nT * 1.9 + ph * 1.7) * (0.05 + 0.09 * g); vec2 c = vec2(_card.x * cos(t) - _card.y * sin(t), _card.x * sin(t) + _card.y * cos(t));
        transformed += transpose(I) * (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * c.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * c.y) / sz; } }`;
  const BALL = `if (_card.x != 0.0 || _card.y != 0.0) { vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * _card.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * _card.y;
      #ifdef USE_INSTANCING
        r = transpose(mat3(instanceMatrix)) * r; r /= length(instanceMatrix[0].xyz);
      #endif
      objectNormal = normalize(objectNormal + r / (length(_card) + 0.001) * 0.62); }`;
  // Yellow and red leaves never turn brown in the shade. far: the light models of a whole piece of the garden in one mesh; aO: middle of
  // the plant, and how near you must be before the good model takes over.
  const GONE = 'if (distance(cameraPosition, aO.xyz) < aO.w * nLod) transformed = aO.xyz;';
  const leaf = (far, still) => dress(far ? 'leaffar' : 'leaf', { map: atlas, color: '#ffffff', vertexColors: true, kind: 'leaf', side: THREE.DoubleSide, alphaTest: 0.42 }, { shade: [1.0, 1.06, 0.80], head: SWAY + (far ? 'attribute vec4 aO;' : ''), vertex: LEAF + (far ? GONE : ''), see: !far, normal: BALL, colour: (far ? 'if (vColor.b > 0.99) diffuseColor.rgb = vColor.r > 0.99 ?' : 'if (vColor.b > 5.0) diffuseColor.rgb = vColor.b > 15.0 ?') + ' diffuseColor.g * vec3(1.30, 0.70, 1.55) : diffuseColor.r * vec3(1.12, 0.80, 0.93); diffuseColor.rgb *= 1.594; { float gk = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 4.0, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.26, 0.84, 1.10), gk); } /* olive, not lime: the green of the drawings */',
    glow: 'totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(0.09, 0.11, 0.12), vec3(0.48, 0.24, 0.05), smoothstep(0.0, 0.30, diffuseColor.r - diffuseColor.g * 0.80));' }, far ? 'leaffar' : still ? 'leafstill' : 'leaf');
  const leafDepth = () => { if (made.has('leafDepth')) return made.get('leafDepth'); const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: atlas, alphaTest: 0.42, side: THREE.DoubleSide });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, N); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${COMMON}${SWAY}`).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + LEAF); }; m.customProgramCacheKey = () => 'natureLeafDepth'; made.set('leafDepth', m); return m; };
  // Painted rock, laid on from the sides; moss where it looks up. The colour of the corners is light and dark from the model.
  const rock = far => dress(far ? 'rockfar' : 'rock', { color: '#ffffff', vertexColors: true, kind: 'stone' }, { see: !far, head: far ? 'attribute vec4 aO;' : '', vertex: far ? GONE : '', fragHead: 'uniform sampler2D nRock, nGrass;', colour: `
    { vec3 n = normalize(nN), w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; float k = 0.19; vec4 q = texture2D(nNoise, nP.xz * 0.13), b = texture2D(nNoise, nP.xz * 0.6); // the moss is laid on from straight above: with some of the height in it, it ran out into long stripes on every slope of one steepness
      vec3 c = texture2D(nRock, vec2(nP.z, nP.y) * k).rgb * w.x + texture2D(nRock, vec2(nP.x, nP.y) * k + 0.37).rgb * w.z + texture2D(nRock, nP.xz * k).rgb * w.y;
      float t = texture2D(nGrass, nP.xz * 0.45).g, m = smoothstep(0.66, 0.84, n.y + (q.r - 0.5) * 1.5 + (b.g - 0.5) * 1.1 + (t - 0.5) * 0.7); c = mix(c, nMeadow(nP.xz) * vec3(0.86, 0.92, 0.9) * (0.45 + 0.75 * t), m * 0.95); diffuseColor.rgb *= c * 1.594; }`, glow: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.18, 0.17, 0.16);' });
  const isle = () => dress('isle', { color: '#ffffff', vertexColors: true, kind: 'stone' }, { fragHead: 'uniform sampler2D nCliff, nGrass;', colour: `
    { vec3 n = normalize(nN); float a = smoothstep(0.42, 0.58, abs(n.x) / (abs(n.x) + abs(n.z) + 0.001)), t = texture2D(nGrass, nP.xz * 0.12).g; vec4 q = texture2D(nNoise, vec2(nP.x + nP.z, nP.y) * 0.03);
      vec3 c = mix(texture2D(nCliff, vec2(nP.x * 0.062, nP.y * 0.085)).rgb, texture2D(nCliff, vec2(nP.z * 0.062 + 0.4, nP.y * 0.085)).rgb, a) * 1.1; float m = smoothstep(0.22, 0.48, n.y + (q.r - 0.5) * 1.3 + (t - 0.5) * 0.4); c = mix(c, nMeadow(nP.xz) * (0.6 + 0.6 * t), m); diffuseColor.rgb *= c * 1.594; }`, glow: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.17, 0.17, 0.18);' });
  // The cliff is one painted cloth; here it gets patches of moss and big soft changes of tone, so the cloth is never seen twice.
  const cliff = () => dress('cliff', { map: cliffTex, color: '#ffffff', vertexColors: true, kind: 'stone' }, { fragHead: 'uniform sampler2D nGrass; uniform float nMoss;', colour: `
    { vec4 q = texture2D(nNoise, vec2(nP.x + nP.z, nP.y) * 0.041), b = texture2D(nNoise, vec2(nP.x - nP.z, nP.y * 1.7) * 0.17); vec3 c = diffuseColor.rgb * 1.594; c *= mix(vec3(0.86, 0.94, 1.06), vec3(1.12, 1.03, 0.92), smoothstep(0.32, 0.68, q.g)); float deep = clamp((1.02 - vColor.r / max(vColor.b, 0.01)) / (0.06 + 0.10 * vColor.r / max(vColor.b, 0.01)), 0.0, 1.0); // how far below the turf, 0..1 (cliffs() writes it into the colour)
      float t = texture2D(nGrass, vec2(nP.x + nP.z, nP.y) * 0.35).g, m = smoothstep(0.30, 0.45, normalize(cross(dFdx(nP), dFdy(nP))).y + (q.r - 0.5) * 1.2 + (b.g - 0.5) * 0.6 + (t - 0.5) * 0.4); c = mix(c, nMeadow(nP.xz) * vec3(0.8, 0.88, 0.86) * (0.42 + 0.75 * t), m * 0.9);
      vec2 side = vec2(nP.x + nP.z, nP.y); vec4 h = texture2D(nNoise, side * vec2(0.16, 0.022)), k = texture2D(nNoise, side * vec2(0.55, 0.05) + 0.3); float leaf = texture2D(nGrass, side * vec2(0.42, 0.20)).g;
      float hang = smoothstep(0.10, -0.10, deep - 0.24 - (h.r - 0.5) * 0.9 - (k.g - 0.5) * 0.45) * nMoss, root = (1.0 - smoothstep(0.012, 0.045, abs(k.b - h.b + (b.r - 0.5) * 0.10))) * smoothstep(0.75, 0.25, deep) * nMoss; // green that hangs down from the turf in long tongues, and thin roots over the rock
      c = mix(c, ${lin('#7A5A38')} * (0.7 + 0.6 * leaf), root * 0.55); c = mix(c, nMeadow(nP.xz) * mix(vec3(0.42, 0.60, 0.50), vec3(0.86, 0.94, 0.74), smoothstep(0.34, 0.66, k.r * 0.6 + b.g * 0.4)) * (0.22 + 1.15 * leaf) * (1.12 - 0.5 * deep), hang * 0.9);
      diffuseColor.rgb = c * vec3(1.30, 1.24, 1.14); }`, set: { flatShading: true }, glow: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.17, 0.17, 0.18);' });
  const slab = () => dress('slab', { map: stoneTex, color: '#ffffff', vertexColors: true, kind: 'stone' }, { colour: '{ float m = smoothstep(0.58, 0.74, texture2D(nNoise, nP.xz * 0.23).b) * 0.30; diffuseColor.rgb = mix(diffuseColor.rgb * 1.594, nMeadow(nP.xz) * 0.9, m); }' });
  const water = () => dress('water', { color: '#ffffff', kind: 'plain' }, { clear: true, keep: true, shade: [1.8, 1.5, 0.98], head: 'attribute vec3 aW; varying vec3 nW;', vertex: 'nW = aW;', fragHead: 'varying vec3 nW; vec3 nShine; uniform vec2 nCrag; uniform vec3 nMoonAt; uniform float nMoon, nNight, nStars;', colour: `
    { vec2 p = nP.xz; float t = nT; vec4 a = texture2D(nNoise, p * 0.085 + vec2(t * 0.012, t * 0.017)), b = texture2D(nNoise, p * 0.13 - vec2(t * 0.019, -t * 0.008)), c4 = texture2D(nNoise, p * 0.45 + vec2(-t * 0.03, t * 0.04));
      float deep = nW.x, shore = nW.y, d = smoothstep(0.0, 0.75, deep + (a.r - 0.5) * 0.16);
      vec3 c = mix(${lin('#8FE3CB')}, ${lin('#3CBFB4')}, smoothstep(0.0, 0.42, d)); c = mix(c, ${lin('#17899B')}, smoothstep(0.36, 1.0, d)); if (nP.x > nCrag.x) c = mix(mix(${lin('#A9D6E4')}, ${lin('#4C9CC2')}, smoothstep(0.0, 0.42, d)), ${lin('#226C9C')}, smoothstep(0.36, 1.0, d)); // a cold lake
      float net = 1.0 - smoothstep(0.0, 0.055, abs(a.b - b.b + (c4.r - 0.5) * 0.12)); c += net * 0.16 * (1.0 - d * 0.5); // light that plays on the bottom
      float w = (c4.g - 0.5) * 0.22 + (a.g - 0.5) * 0.20, e = shore + w * 0.6, line = 1.0 - smoothstep(0.035, 0.075, e), roll = fract(t * 0.16), back = (1.0 - smoothstep(0.035, 0.06, abs(e - 0.14 - roll * 0.75))) * (1.0 - roll) * smoothstep(0.35, 0.6, c4.b + 0.12);
      vec2 m = p - nMe.xz; float r = length(m), wade = step(abs(nMe.y - nP.y + 0.2), 0.8) * (1.0 - smoothstep(0.6, 1.9, r)); float ring = wade * smoothstep(0.86, 0.98, sin(r * 9.0 - t * 6.0 + (c4.r - 0.5) * 2.0) * 0.5 + 0.5) * 0.8 + (1.0 - smoothstep(0.33, 0.41, r + (c4.g - 0.5) * 0.2)) * step(0.01, wade);
      if (nOpen > 0.5) { for (int i = 0; i < 6; i++) { vec4 o = nBody[i]; if (abs(o.y - nP.y + 0.2) > 0.9) continue; float q = length(p - o.xz) / max(o.w * 1.6, 0.4), k = 1.0 - smoothstep(0.6, 1.9, q); ring += k * smoothstep(0.86, 0.98, sin(q * 9.0 - t * 5.0 + (c4.r - 0.5) * 2.0) * 0.5 + 0.5) * 0.7; }
        if (nRain > 0.01) for (int i = 0; i < 2; i++) { vec2 g = p * 1.7 + float(i) * 0.37, id = floor(g); float h = nDots(id + float(i) * 17.0), age = fract(t * 1.1 + h * 7.0), hit = step(nDots(id * 1.7 + floor(t * 1.1 + h * 7.0)), nRain * 0.8); vec2 f = fract(g) - 0.5 - 0.22 * vec2(sin(h * 40.0), cos(h * 50.0)); ring += hit * (1.0 - age) * (1.0 - smoothstep(0.02, 0.06, abs(length(f) - age * 0.28))) * 0.8; } }
      if (e < -0.03) discard; float foam = clamp(line + back * 0.8 + ring * 0.75, 0.0, 1.0);
      vec3 v = normalize(cameraPosition - nP); vec3 nn = normalize(vec3((a.r - b.g) * 0.5, 1.0, (a.b - b.r) * 0.5)); float fr = pow(1.0 - clamp(dot(v, nn), 0.0, 1.0), 3.0); vec3 rr = reflect(-v, nn);
      c = mix(c, mix(nSkyLow, nSkyTop, clamp(0.12 + rr.y * 0.7, 0.0, 0.5)), fr * 0.26 * (1.0 - foam));
float sp = texture2D(nNoise, p * 2.7 + vec2(t * 0.05, -t * 0.03)).a * texture2D(nNoise, p * 2.1 - vec2(t * 0.04, t * 0.06)).r, star = smoothstep(0.55, 0.62, sp) * smoothstep(0.45, 0.95, dot(rr, nSun)); // small sparks on the side of the sun
      nShine = nSunCol * star * 1.1 * (1.0 - foam);
      if (nOpen > 0.5) { // the moon in the water, and at the hidden isle a pool as black as ink
        vec3 wob = normalize(rr + vec3((c4.r - 0.5) * 0.05 + (a.r - b.g) * 0.10, 0.0, (c4.b - 0.5) * 0.05)); float md = dot(normalize(vec3(wob.x, max(wob.y, 0.02), wob.z)), nMoonAt), disc = smoothstep(0.9875, 0.9895, md) + 0.30 * smoothstep(0.90, 0.99, md); float ink = nW.z;
        vec3 black = mix(${lin('#1B2A44')}, ${lin('#070C18')}, d) + net * 0.03 + mix(nSkyLow, nSkyTop, 0.5) * (0.10 + 0.45 * fr); float curl = smoothstep(0.03, 0.0, abs(a.g + 0.35 * c4.b - 0.66 - 0.06 * sin(t * 0.13))) * smoothstep(0.2, 0.6, d); c = mix(c, black * (1.0 - curl * 0.75), ink); foam *= 1.0 - 0.72 * ink;
        nShine += vec3(0.95, 0.97, 1.0) * disc * nMoon * mix(0.40, 0.85, ink) * (1.0 - foam); d = max(d, ink);
        if (nStars > 0.05) { vec3 u = normalize(rr + vec3((a.r - b.g) * 0.03, 0.0, (a.b - b.r) * 0.03)); vec2 g = vec2(atan(u.x, u.z) * 26.0, u.y * 34.0), id = floor(g); float h = nDots(id + 3.0), h2 = nDots(id * 1.3 + 41.0), q = length(g - id - 0.25 - 0.5 * vec2(h2, fract(h * 57.0))); // the stars in still water: they tremble
          nShine += mix(vec3(0.70, 0.82, 1.0), vec3(1.0, 0.84, 0.62), h2) * step(0.66, h) * smoothstep(0.16, 0.03, q) * (0.25 + 0.75 * h2) * (0.7 + 0.3 * sin(t * 2.3 + h * 60.0)) * nStars * mix(0.42, 0.75, ink) * (1.0 - foam) * smoothstep(0.02, 0.2, u.y); } }
      diffuseColor = vec4(mix(c, vec3(1.0), foam), max(mix(0.50, 0.95, d), foam)); }`, glow: 'totalEmissiveRadiance += nShine + diffuseColor.rgb * 0.10 * (1.0 - 0.94 * skNight);' });
  // Falling water: long painted streaks in three layers that fall at their own speed, foam at the lip, and it dissolves on its way down. aF: [across -1..1, metres fallen, layer, how thin]
  const fallMat = () => dress('fall', { color: '#ffffff', kind: 'plain', side: THREE.DoubleSide }, { clear: true, shade: [1.45, 1.45, 1.12], head: 'attribute vec4 aF; attribute vec2 aL; varying vec4 nF; varying vec2 nL;', vertex: `nF = aF; nL = aL; { float k = smoothstep(0.0, 6.0, aF.y); transformed.xz += NW * (nGust(position.xz) * 0.5 + sin(nT * 0.9 + aF.y * 0.35) * 0.12) * k; }`,
    fragHead: 'varying vec4 nF; varying vec2 nL;', colour: `
    { float x = nF.x * nL.y, y = nF.y, v = sqrt(y + 0.12) * 1.9; float t = nT * (1.0 + nF.z * 0.22), k = nF.z * 0.37;
      float s1 = texture2D(nNoise, vec2(x * 0.19 + k, v * 0.034 - t * 0.17)).r, s2 = texture2D(nNoise, vec2(x * 0.62 + k * 2.0, v * 0.050 - t * 0.27)).b, s3 = texture2D(nNoise, vec2(x * 0.07 + 0.3 + k, v * 0.09 - t * 0.12)).g, s4 = texture2D(nNoise, vec2(x * 0.30 + k, v * 0.32 - t * 0.62)).a;
      float s = s1 * 0.42 + s2 * 0.44 + s3 * 0.24, side = 1.0 - smoothstep(0.62, 0.98, abs(nF.x) + (s2 - 0.5) * 0.7 + (s4 - 0.5) * 0.25), white = smoothstep(0.56, 0.70, s + (s4 - 0.5) * 0.30), mid = smoothstep(0.40, 0.60, s);
      float lip = 1.0 - smoothstep(0.02, 0.55, y + (s2 - 0.5) * 0.7), foot = 1.0 - smoothstep(0.05, 0.75, nF.w + (s1 - 0.5) * 0.9); white = max(white, max(lip * smoothstep(0.42, 0.56, s4 + lip * 0.16), foot * smoothstep(0.25, 0.5, s4 + foot * 0.3)));
      vec3 c = mix(${lin('#4FB0D6')}, ${lin('#A6DDEC')}, mid); c = mix(c, vec3(0.94, 0.98, 1.0), white);
      float gone = 1.0 - smoothstep(0.30, 1.0, y / max(1.0, nL.x) + (s - 0.5) * 0.7); diffuseColor = vec4(c, side * gone * smoothstep(-0.3, 0.12, y) * mix(nF.z > 0.5 ? 0.08 : 0.72, 0.97, max(white, mid * 0.35))); }`, glow: 'totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * diffuseColor.rgb * 0.14 + diffuseColor.rgb * 0.05;' });
  // Mist and spray: soft round clouds that rise, grow and fade. aA: place + size, aB: [start, thick, way up, turn]
  const mist = () => dress('mist', { color: '#ffffff', kind: 'plain' }, { clear: true, head: 'attribute vec4 aA, aB; varying vec2 nQ; varying float nK;', vertex: `
    { float life = fract(nT * (0.10 + 0.05 * aB.y) + aB.x), s = aA.w * (0.55 + 0.75 * life); vec3 c = aA.xyz + vec3(NW.x * life * 1.6, life * aB.z, NW.y * life * 1.6); nQ = position.xy * 2.0; nK = aB.y * smoothstep(0.0, 0.2, life) * (1.0 - smoothstep(0.45, 1.0, life)) * smoothstep(1.0, 4.0, distance(cameraPosition, c));
      float t = aB.w * 6.28 + life; vec2 p = vec2(position.x * cos(t) - position.y * sin(t), position.x * sin(t) + position.y * cos(t)) * s; transformed = c + vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * p.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * p.y; }`,
    normal: 'objectNormal = vec3(0.0, 1.0, 0.0);', fragHead: 'varying vec2 nQ; varying float nK;', colour: '{ float r = length(nQ), n = texture2D(nNoise, nQ * 0.16 + nK).r; float a = (1.0 - smoothstep(0.15, 1.0, r + (n - 0.5) * 0.7)) * nK; a *= 0.72; if (a < 0.01) discard; diffuseColor = vec4(vec3(0.90, 0.95, 1.0), a); }', glow: 'totalEmissiveRadiance += vec3(0.22, 0.26, 0.30);' });
  // Leaves and petals on the wind, always round the player. aB: [three dice, kind]
  const drift = () => dress('drift', { map: atlas, color: '#ffffff', kind: 'leaf', side: THREE.DoubleSide, alphaTest: 0.4 }, { head: 'attribute vec4 aB; uniform vec3 nWay; uniform float nAir[8];', vertex: `
    { vec3 box = vec3(34.0, 11.0, 34.0), p = aB.xyz * box + vec3(NW.x * 2.1, -0.42 - aB.x * 0.3, NW.y * 2.1) * nT; p.xz += vec2(sin(nT * 0.7 + aB.x * 30.0), cos(nT * 0.6 + aB.y * 30.0)) * 0.9; vec3 c = nMe + vec3(nWay.x * 8.0, 2.5, nWay.z * 8.0); p = mod(p - c + box * 0.5, box) - box * 0.5 + c;
      float a = nT * (1.2 + aB.x * 2.0) + aB.y * 40.0, b = nT * (0.9 + aB.z) + aB.x * 40.0; vec3 q = position; q.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.yz; q.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.xz;
      vec3 e = abs(p - c) / box * 2.0; transformed = p + q * (1.0 - smoothstep(0.75, 1.0, max(e.x, max(e.y, e.z)))) * (nOpen > 0.5 ? step(fract(aB.x * 7.13 + aB.w * 0.25), nAir[1]) : 1.0); }` });

  // ---------------------------------------------------------------- the world being built
  let parts = [], T = TIER.medium, cells = [], meadows = [], herds = [], bundles = [], s2b = new Map(), cam = null, live = '', far = 36, lod = 24, share = 1, fine = 1, group = null, hush = 0, rests = 1, further = 0, below = null, guest = null, hides = null, about = null; /* hush: 0..1, everything further away takes its light form sooner (world.js) */
  const put = (geo, mat, o = {}) => { const m = new THREE.Mesh(own(geo), mat); m.receiveShadow = o.receive !== false; m.castShadow = !!o.cast; m.matrixAutoUpdate = false; if (o.order) m.renderOrder = o.order; if (o.depth) m.customDepthMaterial = o.depth; m.name = o.name || 'nature'; group.add(m); parts.push(m); return m; };
  const fours = nor => { const n = nor.length / 3, o = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) o[i * 4 + c] = clamp(Math.round(nor[i * 3 + c] * 127), -127, 127); return new THREE.BufferAttribute(o, 4, true); }; // in fours: an iPhone copies whatever does not come in steps of four bytes
  const bytes = (a, T, k) => { const o = new T(a.length), m = T === Uint8Array ? 255 : 127, lo = T === Uint8Array ? 0 : -127; for (let i = 0; i < o.length; i++) o[i] = clamp(Math.round(a[i] * k * m), lo, m); return o; };
  const geom = (pos, nor, idx, extra = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', fours(nor)); // light and dark is kept in bytes, 1 stands for 1.594, as in the models
    for (const k in extra) g.setAttribute(k, k === 'color' ? new THREE.BufferAttribute(bytes(extra[k][0], Uint8Array, 1 / 1.594), 3, true) : new THREE.Float32BufferAttribute(extra[k][0], extra[k][1])); if (idx) g.setIndex(idx); g.computeBoundingSphere(); return g; };

  // How far to the edge: read from the grid of the mesh, and asked again only where it matters.
  const rough = new Map(), dist = (s, x, z) => { const f = rough.get(s), u = (x - f.ox) / f.F, v = (z - f.oz) / f.F, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= f.W - 1 || j >= f.nz) return s.sd(x, z); const a = u - i, b = v - j, k = j * f.W + i, d = (f.sdv[k] * (1 - a) + f.sdv[k + 1] * a) * (1 - b) + (f.sdv[k + f.W] * (1 - a) + f.sdv[k + f.W + 1] * a) * b; return Math.abs(d) < 0.8 ? s.sd(x, z) : d; };

  // The ground of an island: big triangles where it is flat, small ones on hills and along the edge.
  function topOf(s, F = T.rim, bend = 0.024, far = false) {
    const top = s.drawn || s.top /* a shore over which something else lies: places/skerry_bay.js */, ROOT = 8, V = s.vast, lay = (a, b) => (V ? (Math.ceil(b / TILE) - Math.floor(a / TILE) + 2) * TILE / F : Math.ceil((b - a) / (F * ROOT)) * ROOT + 2 * ROOT), nx = lay(s.x0, s.x1), nz = lay(s.z0, s.z1), ox = V ? (Math.floor(s.x0 / TILE) - 1) * TILE : (s.x0 + s.x1) / 2 - nx * F / 2, oz = V ? (Math.floor(s.z0 / TILE) - 1) * TILE : (s.z0 + s.z1) / 2 - nz * F / 2; // a vast land: no triangle over the border of a tile
    const size = new Uint8Array(nx * nz), X = i => ox + i * F, Z = j => oz + j * F, W = nx + 1, tops = new Float32Array(W * (nz + 1)).fill(NaN), H = (i, j) => { const k = j * W + i; let v = tops[k]; if (v !== v) v = tops[k] = top(X(i), Z(j)); return v; };
    const sdv = new Float32Array(W * (nz + 1)); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) sdv[j * W + i] = s.sd(X(i), Z(j));
    const mark = (i, j, n) => { for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) size[(j + b) * nx + i + a] = n; };
    const cut = (i, j, n) => { // may this square stay whole?
      if (n > 1) { let lo = 1e9, hi = -1e9; for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) { const v = sdv[(j + b) * W + i + a]; if (v < lo) lo = v; if (v > hi) hi = v; }
        let split = hi > -0.35 && lo < 0.35; if (!split && lo < 0) { const a = H(i, j), b = H(i + n, j), c = H(i, j + n), d = H(i + n, j + n); for (let y = 0; y <= n && !split; y++) for (let x = 0; x <= n; x++) { const u = x / n, v = y / n; if (Math.abs(H(i + x, j + y) - (a * (1 - u) + b * u) * (1 - v) - (c * (1 - u) + d * u) * v) > bend) { split = true; break; } } }
        if (split) { const h = n / 2; cut(i, j, h); cut(i + h, j, h); cut(i, j + h, h); cut(i + h, j + h, h); return; } }
      mark(i, j, n); };
    for (let j = 0; j < nz; j += ROOT) for (let i = 0; i < nx; i += ROOT) cut(i, j, ROOT);
    const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? 99 : size[j * nx + i]);
    for (let again = true; again;) { again = false; // neighbours differ one step at most
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const n = size[j * nx + i]; if (n < 4 || i % n || j % n) continue; let small = false; for (let a = 0; a < n && !small; a++) small = Math.min(at(i + a, j - 1), at(i + a, j + n), at(i - 1, j + a), at(i + n, j + a)) < n / 2; if (small) { const h = n / 2; mark(i, j, h); mark(i + h, j, h); mark(i, j + h, h); mark(i + h, j + h, h); again = true; } } }
    const pos = [], nor = [], idx = [], ids = new Map();
    const vert = (x, z) => { const y = top(x, z), e = 0.12, a = top(x - e, z) - top(x + e, z), b = top(x, z - e) - top(x, z + e), l = Math.hypot(a, 2 * e, b); pos.push(x, y, z); nor.push(a / l, 2 * e / l, b / l); return pos.length / 3 - 1; };
    const P = (i, j) => { const k = j * 2 * (W * 2) + i * 2; let v = ids.get(k); if (v === undefined) ids.set(k, v = vert(X(i), Z(j))); return v; };
    const E = (i, j, i2, j2) => { const k = (j + j2) * (W * 2) + i + i2 + 0.5; let v = ids.get(k); if (v === undefined) { let a = 0, b = 1; const va = sdv[j * W + i]; for (let q = 0; q < 12; q++) { const m = (a + b) / 2, d = s.sd(X(i + (i2 - i) * m), Z(j + (j2 - j) * m)); if ((d < 0) === (va < 0)) a = m; else b = m; } const m = (a + b) / 2; ids.set(k, v = vert(X(i + (i2 - i) * m), Z(j + (j2 - j) * m))); } return v; };
    const segs = new Map();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const n = size[j * nx + i]; if (i % n || j % n) continue;
      if (n > 1) { if (sdv[j * W + i] >= 0) continue; const h = n / 2, ring = [P(i, j)]; if (at(i - 1, j) < n) ring.push(P(i, j + h)); ring.push(P(i, j + n)); if (at(i, j + n) < n) ring.push(P(i + h, j + n)); ring.push(P(i + n, j + n)); if (at(i + n, j) < n) ring.push(P(i + n, j + h)); ring.push(P(i + n, j)); if (at(i, j - 1) < n) ring.push(P(i + h, j));
        if (ring.length === 4) idx.push(ring[0], ring[1], ring[2], ring[0], ring[2], ring[3]); else { const c = P(i + h, j + h); for (let a = 0; a < ring.length; a++) idx.push(c, ring[a], ring[(a + 1) % ring.length]); } continue; }
      const c = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], v = c.map(([a, b]) => sdv[b * W + a]), poly = []; let from = -1, to = -1, many = 0;
      for (let a = 0; a < 4; a++) { const b = (a + 1) % 4; if (v[a] < 0) poly.push(P(...c[a])); if ((v[a] < 0) !== (v[b] < 0)) { const e = E(...c[a], ...c[b]); poly.push(e); many++; if (v[a] < 0) from = e; else to = e; } }
      if (poly.length < 3) continue;
      if (poly.length === 4 && !many) { // folded along its better diagonal, or with a point in the middle where the ground bends
        const y = k => pos[poly[k] * 3 + 1], mid = top(X(i + 0.5), Z(j + 0.5)), a = Math.abs(mid - (y(0) + y(2)) / 2), b = Math.abs(mid - (y(1) + y(3)) / 2);
        if (Math.min(a, b) > 0.018) { const m = vert(X(i + 0.5), Z(j + 0.5)); for (let k = 0; k < 4; k++) idx.push(m, poly[k], poly[(k + 1) % 4]); continue; } if (b < a) { idx.push(poly[1], poly[2], poly[3], poly[1], poly[3], poly[0]); continue; } }
      for (let a = 1; a < poly.length - 1; a++) idx.push(poly[0], poly[a], poly[a + 1]); if (many === 2) segs.set(from, to); }
    // the edge as closed lines, with the land always on the same side
    const loops = []; while (segs.size) { const first = segs.keys().next().value, l = []; let v = first; while (segs.has(v)) { l.push([pos[v * 3], pos[v * 3 + 2]]); const w = segs.get(v); segs.delete(v); v = w; } if (l.length > 5) loops.push(l); }
    if (!far) rough.set(s, { sdv, W, nz, F, ox, oz }); return { pos, nor, idx, loops };
  }
  // The way out of the land at a place, and the same line cut into even steps.
  const exact = (s, x, z) => s.sd(x, z);
  const outward = (s, x, z, e = 0.7, sample = exact) => { const a = sample(s, x + e, z) - sample(s, x - e, z), b = sample(s, x, z + e) - sample(s, x, z - e), l = Math.hypot(a, b) || 1e-6; return [a / l, b / l, Math.min(1, l / (2 * e))]; };
  function even(loop, step) { const n = loop.length; let L = 0; const at = [0]; for (let i = 0; i < n; i++) { const a = loop[i], b = loop[(i + 1) % n]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); at.push(L); } const m = Math.max(6, Math.round(L / step)), out = []; let k = 0; for (let i = 0; i < m; i++) { const d = i / m * L; while (at[k + 1] < d) k++; const u = (d - at[k]) / (at[k + 1] - at[k] || 1), a = loop[k], b = loop[(k + 1) % n]; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } out.L = L; return out; }

  const by = (o, x, z, m = 0) => x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m; // is it worth asking how far that land is?
  // Neighbouring islands go into one bundle: one mesh for all their grass, one for all their rock and so on. from, to: at what distance it is drawn
  const SHOW = { land: [0, 1e9], lip: [0, 1.6], cliff: [0, 0.9], cliff_lo: [0.9, 1e9], cliff_only: [0, 1e9], path: [0, 0.9], path_lo: [0.9, 1e9], fringe: [0, 2.9], plant: [0, 7], small: [0, 2.2], stone: [0, 7], pebble: [0, 1.8] }, PAINT = { land: ground, lip: ground, cliff, cliff_lo: cliff, cliff_only: cliff, path: slab, path_lo: slab, fringe: () => leaf(0, 1), plant: () => leaf(1), small: () => leaf(1), stone: () => rock(1), pebble: () => rock(1) }, WIDTH = { color: 3, uv: 2, _sway: 1, _card: 2, aO: 4, aW: 3 };
  // the open world: everything goes into one heap first and is then cut into squares, big ones for what you see from afar and small ones for what counts near you
  const HEAP = { path: 13, path_lo: 13, land: 48, cliff: 48, cliff_lo: 48, cliff_only: 48, plant: 48, stone: 48 }, NEARBY = 26, FAR_OUT = { path_lo: 4.5, stone: 6, lip: 1.1, small: 1.9, pebble: 1.5, fringe: 1.9 };
  function split(b) { const all = new Map(); for (const name in b.buf) { const o = b.buf[name], S = HEAP[name.split('@')[0]] || NEARBY, P = o.pos, ids = new Map(), keys = Object.keys(o.extra);
      for (let i = 0; i < o.idx.length; i += 3) { const x = (P[o.idx[i] * 3] + P[o.idx[i + 1] * 3] + P[o.idx[i + 2] * 3]) / 3, z = (P[o.idx[i] * 3 + 2] + P[o.idx[i + 1] * 3 + 2] + P[o.idx[i + 2] * 3 + 2]) / 3, u = Math.floor(x / S), w = Math.floor(z / S), key = (S * 4096 + u + 2048) * 4096 + w + 2048; let q = all.get(key); if (!q) all.set(key, q = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, buf: {} });
        let t = q.buf[name]; if (!t) { t = q.buf[name] = { pos: [], nor: [], idx: [], extra: {} }; for (const k of keys) t.extra[k] = []; ids.set(q, new Map()); } const m = ids.get(q);
        for (let k = 0; k < 3; k++) { const a = o.idx[i + k]; let n = m.get(a); if (n === undefined) { m.set(a, n = t.pos.length / 3); for (let c = 0; c < 3; c++) { t.pos.push(P[a * 3 + c]); t.nor.push(o.nor[a * 3 + c]); } for (const e of keys) { const W = WIDTH[e], A = o.extra[e], B = t.extra[e]; for (let c = 0; c < W; c++) B.push(A[a * W + c]); } q.x0 = Math.min(q.x0, P[a * 3]); q.x1 = Math.max(q.x1, P[a * 3]); q.z0 = Math.min(q.z0, P[a * 3 + 2]); q.z1 = Math.max(q.z1, P[a * 3 + 2]); } t.idx.push(n); } } }
    return [...all.values()]; }
  function gather(lands, open) { const out = []; if (open) { const q = { x0: -1e3, x1: 1e3, z0: -1e3, z1: 1e3, buf: {}, open: true }; for (const s of lands) s2b.set(s, q); return [q]; } let b = null; for (const s of [...lands].sort((a, c) => c.z1 - a.z1)) { if (!b || Math.max(b.z1, s.z1) - Math.min(b.z0, s.z0) > 50) out.push(b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, buf: {} }); b.x0 = Math.min(b.x0, s.x0); b.x1 = Math.max(b.x1, s.x1); b.z0 = Math.min(b.z0, s.z0); b.z1 = Math.max(b.z1, s.z1); s2b.set(s, b); } return out; }
  // A land may say what nobody can ever see: C.hides(x, y, z, the land it belongs to), inside a higher terrace. Triangles that are in there with all of their corners and their middles are left out
  function bare({ pos, idx }) { if (!hides) return idx; const M = new Uint8Array(pos.length / 3), hid = v => (M[v] ||= hides(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], about) ? 2 : 1) > 1, mid = (...l) => { const n = l.length, q = k => l.reduce((t, v) => t + pos[v * 3 + k], 0) / n; return hides(q(0), q(1), q(2), about); }, out = []; for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2]; if (!(hid(a) && hid(b) && hid(c) && mid(a, b, c) && mid(a, b) && mid(b, c) && mid(c, a))) out.push(a, b, c); } return out; }
  function add(b, name, pos, nor, idx, extra = {}) { if (hides && idx && /^(land|cliff)/.test(name)) idx = bare({ pos, idx }); const o = b.buf[name] ||= { pos: [], nor: [], idx: [], extra: {} }, n = o.pos.length / 3; const put = (to, l) => { for (let i = 0, m = l.length; i < m; i++) to.push(l[i]); }; put(o.pos, pos); put(o.nor, nor); if (idx) for (let i = 0, m = idx.length; i < m; i++) o.idx.push(idx[i] + n); else for (let i = 0; i < pos.length / 3; i++) o.idx.push(n + i); for (const k in extra) put(o.extra[k] ||= [], extra[k]); }
  function lay(b, open) { b.show = []; for (const tag in b.buf) { const [name, i] = tag.split('@'), o = b.buf[tag], ex = {}; for (const k in o.extra) ex[k] = [o.extra[k], WIDTH[k]]; const v = i && isles[i].vast, q = strew(PAINT[name](), o, ex, { name, side: v ? TILE : 16 }); if (v) tiled(q, false); q.isle = i && !v ? isles[i] : null; const [from, to0] = SHOW[name], to = open && FAR_OUT[name] || to0; b.show.push({ q, from: name === 'path_lo' && !b.buf.path ? 0 : from, to }); } b.buf = null; }
  // everything of one paint becomes one object (herd.js: Field), cut into small squares so that little is drawn beside the picture
  // In the open world an isle that is far away (all of it) has a simpler form: isles: [{ x0, x1, z0, z1, far, show: what it is made of then }]
  // A vast land (places/big.js) has both forms for each tile of its own: tiles by place. The far form hangs down a little along the border of a tile, so no light comes through where the two meet
  const TILE = 24, EDGE = 180; let tiles = new Map(); const tileOf = (x, z) => { const i = Math.floor(x / TILE), j = Math.floor(z / TILE), k = i * 4096 + j; let t = tiles.get(k); if (!t) tiles.set(k, t = { x0: i * TILE, x1: (i + 1) * TILE, z0: j * TILE, z1: (j + 1) * TILE, far: false }); return t; };
  const tiled = (q, away) => { q.away = away; for (const c of q.cuts) c.tile = tileOf((c.i + 0.5) * TILE, (c.j + 0.5) * TILE); return q; };
  function skirt({ pos, nor, idx }) { const on = v => v === Math.round(v / TILE) * TILE, n = idx.length; for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { const a = idx[i + k], b = idx[i + (k + 1) % 3]; for (const c of [0, 2]) if (pos[a * 3 + c] === pos[b * 3 + c] && on(pos[a * 3 + c])) { const m = pos.length / 3; for (const v of [a, b]) { pos.push(pos[v * 3], pos[v * 3 + 1] - 0.5, pos[v * 3 + 2]); nor.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); } idx.push(a, m, b, b, m, m + 1); } } }
  const MIX = 32, LAP = 17, LAST = 70; let isles = [], fields = [], sown = new Map(); const LEAFY = { fringe: 1.6, plant: 2.5, small: 1.6, water: 0.6, fall: 1.6, up: 3.5 };
  // SPEED: what of these is far away gets simpler forms after you have begun to play (echo/thin.js). What of a corner has to stay as it is: which way the ground looks, the light on the rock, how deep the water is and how near its shore (further than a metre is all the same)
  const LATER = { land: (ex, o) => [{ a: Float32Array.from(o.nor), size: 3, w: .3 }], cliff: rocky, cliff_lo: rocky, cliff_only: rocky, water: ex => [{ a: ex.aW[0].slice(), size: 3, w: 2.5 }] }; function rocky(ex) { return [{ a: ex.color[0].slice(), size: 3, w: .3 }]; }
  function strew(mat, o, ex, { name, order = 0, runs = null, side = 16 }) { const pad = LEAFY[name] || 0.4, cuts = runs ? runs.map(([a, b]) => ({ from: a, count: b - a, box: boxOf(o.pos, o.idx, a, b, pad) })) : chop(o.pos, o.idx, side, pad), q = { geo: geom(o.pos, o.nor, o.idx, ex), cuts, on: true }; if (LATER[name] && side !== TILE /* a vast land has its own forms, tile by tile */) q.raw = { pos: q.geo.attributes.position.array, idx: q.geo.index.array, extra: LATER[name](ex, o), cells: name.startsWith('cliff') ? [.12, .25, .6, 1.6] : [.07, .15, .4, 1] }; if (hides && name.startsWith('land')) for (const c of q.cuts) c.box.up = steep(o, c); if (hides && name.startsWith('cliff')) for (const c of q.cuts) c.box.cone = looks(o, c); let l = sown.get(mat); if (!l) sown.set(mat, l = { name, order, list: [] }); l.list.push(q); return q; }
  // how steep a square of ground is at most. Ground is drawn from above only: with the lens lower than all of its planes there is nothing of it to see (over: see cull). What hangs down along the border does not count
  function steep({ pos: P, idx }, { from, count }) { let k = 0; for (let i = from; i < from + count; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, z); if (y > l * 0.1) k = Math.max(k, l / y); } return k; }
  // which way a square of rock looks: [the middle of its directions, how far the others lie from it, half its size]. Rock is drawn from the outside only: does all of it look away from the lens, then there is nothing to see (gone)
  function looks({ pos: P, idx }, { from, count, box: b }) { const l = [], m = [0, 0, 0]; for (let i = from; i < from + count; i += 3) { const [a, c, d] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const k = Math.hypot(...n); if (k < 1e-6) continue; for (let j = 0; j < 3; j++) { m[j] += n[j]; n[j] /= k; } l.push(n); }
    const k = Math.hypot(...m); if (k < 1e-6) return null; let low = 1; for (const n of l) low = Math.min(low, (n[0] * m[0] + n[1] * m[1] + n[2] * m[2]) / k); return low < 0.05 ? null : [m[0] / k, m[1] / k, m[2] / k, Math.acos(Math.min(1, low)), Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2]; }
  const gone = b => { const c = b.cone, x = eye.x - (b[0] + b[3]) / 2, y = eye.y - (b[1] + b[4]) / 2, z = eye.z - (b[2] + b[5]) / 2, d = Math.hypot(x, y, z); return d > c[4] && Math.acos(clamp((x * c[0] + y * c[1] + z * c[2]) / d, -1, 1)) > Math.PI / 2 + c[3] + Math.asin(c[4] / d); };
  const over = b => b[1] > eye.y + 0.1 + b.up * hypot(Math.max(eye.x - b[0], b[3] - eye.x), Math.max(eye.z - b[2], b[5] - eye.z));
  function settle() { for (const [mat, l] of sown) { const f = new Field(mat, l.list); f.name = l.name; f.renderOrder = l.order; f.receiveShadow = l.name !== 'plant' && l.name !== 'small'; group.add(f); fields.push(f); trash.push(f); } sown = new Map(); }

  // A large flat turtle deck has no hills to triangulate. Keep the same
  // signed-distance edge and walking surface, and spend detail on the rim.
  const broadDeck = s => s.flat && !s.ragged && !s.hills?.length && s.x1 - s.x0 > 400;
  function island(s, lands) { about = s;
    const R = dice(s.id * 977 + 5), { pos, nor, idx, loops } = topOf(s, broadDeck(s) ? (T.blades ? 1.5 : 2) : T.rim), open = s2b.get(s).open, tag = open ? '@' + isles.length : '';
    if (open) { const f = topOf(s, s.vast ? 3 : broadDeck(s) ? 4 : 1.5, s.vast ? T.shade ? 0.1 : s.plain || 0.2 : 0.06, true); for (let i = 1; i < f.pos.length; i += 3) f.pos[i] -= s.vast ? T.shade ? 0.08 : 0.16 : 0.05; if (s.vast) skirt(f); f.idx = bare(f); const q = strew(ground(), f, {}, { name: 'land', side: s.vast ? TILE : 16 }); if (s.vast) tiled(q, true); if (s.vast && (s.afar || Math.max(s.x1 - s.x0, s.z1 - s.z0) > 300)) { const e = topOf(s, 6, 1.2, true); for (let i = 1; i < e.pos.length; i += 3) e.pos[i] -= 0.3; skirt(e); e.idx = bare(e); const r = tiled(strew(ground(), e, {}, { name: 'land', side: TILE }), true); r.last = q.thin = true; } /* and beyond EDGE metres once more, in squares of six metres */ isles.push({ x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1, far: false, vast: s.vast, show: s.vast ? [] : [q], last: null, to: 0, out: false });
      if (!s.vast && !T.blades && !broadDeck(s)) { const g = topOf(s, 4, 0.25, true); for (let i = 1; i < g.pos.length; i += 3) g.pos[i] -= 0.12; isles[isles.length - 1].last = [strew(ground(), g, {}, { name: 'land' })]; } } // LIGHT: once more for an isle on the horizon, only on the lightest setting // a little lower, so what lies on it stays on it
    // the turf hangs over the edge a little: a soft lip under the grass
    add(s2b.get(s), 'land' + tag, pos, nor, idx); pos.length = nor.length = idx.length = 0;
    for (const l of loops) { const base = pos.length / 3, n = l.length; for (const [x, z] of l) { const [ox, oz] = outward(s, x, z, 0.4), y = s.top(x, z); pos.push(x, y, z, x + ox * 0.07, y - 0.09, z + oz * 0.07, x - ox * 0.10, y - 0.30, z - oz * 0.10); const c = 0.55; nor.push(0, 1, 0, ox * 0.8, c, oz * 0.8, ox * 0.9, -0.4, oz * 0.9); }
      for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = base + i * 3 + k, b = base + (i + 1) % n * 3 + k; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
    if (idx.length) add(s2b.get(s), 'lip', pos, nor, idx);
    cliffs(s, loops, lands, R, tag); if (!s.bald) hanging(s, loops, R, lands); return loops; // bald: no green over its edge (snow, sand, bare basalt)
  }
  // The rock under the turf. A cloth of broken blocks (the model 'cliff', 12 m wide and 9 m high) goes round the edge: straight
  // where you can walk or run along it, then it draws in and hangs down; where two sides meet it stops, and that is the keel.
  function cliffs(s, loops, lands, R, tag) {
    const away = { pos: [], nor: [], idx: [], extra: { color: [], uv: [] } }, thinnest = { pos: [], nor: [], idx: [], extra: { color: [], uv: [] } };
    // The invisible underside can extend hundreds of metres. Walk its
    // inward normals over the distance grid made by topOf, at a coarser
    // spacing. dist still evaluates the exact outline at the waterline.
    const stride = broadDeck(s) ? 4 : 0.5, sample = broadDeck(s) ? dist : exact;
    let wide = 0; for (const b of s.blobs) wide = Math.max(wide, b[2]); const H = s.flat || hides && s.h > 15 ? s.h : clamp(wide * 1.12, s.h, 15), usual = Math.min(2.4, H * 0.36), seed = R() * 60;
    for (const loop of loops) { if (loop.length < 8) continue; const l = even(loop, 0.8), n = l.length, line = [];
      for (const [x, z] of l) { const [ox, oz] = outward(s, x, z, 0.8), y = s.top(x, z), p = { x, z, y, ox, oz, xs: [x], zs: [z], keep: usual, max: 0 }; let a = x, b = z;
        while (p.max < wide) { const [u, v, g] = outward(s, a, b, 0.8, sample); if (g < 0.4) break; a -= u * stride; b -= v * stride; if (sample(s, a, b) > -p.max * 0.35) break; p.xs.push(a); p.zs.push(b); p.max += stride; }
        for (const o of lands) if (o !== s && by(o, x + ox * 0.7, z + oz * 0.7) && o.sd(x + ox * 0.7, z + oz * 0.7) < 0.5) { const t = o.top(x + ox * 0.7, z + oz * 0.7); if (t < y - 0.5 && t > y - H - 3) p.keep = Math.max(p.keep, Math.min((y - t) * (hides ? 1.26 : 1) /* the cloth ripples a fifth up and down */ + 0.5, H - 0.4)); }
        line.push(p); }
      const keep = line.map((p, i) => { let k = 0; for (let j = -4; j <= 4; j++) k = Math.max(k, line[(i + j + n) % n].keep - Math.abs(j) * 0.3); return k; }); line.forEach((p, i) => { p.keep = Math.max(p.keep, keep[i]); });
      // which way is to the right, seen from outside?
      let turn = 0; for (let i = 0; i < n; i++) { const p = line[i], q = line[(i + 1) % n]; turn += (q.x - p.x) * p.oz - (q.z - p.z) * p.ox; } if (turn < 0) line.reverse(); const reach = Math.max(1, ...line.map(p => p.max)) * 1.04; // as deep as the middle, so that the sides always meet
      const many = Math.max(1, Math.round(l.L / 12)), su = n / (12 * many), shift = Math.floor(R() * n), e = [0, 0, 0], at = (u, v, h, out) => { const f = ((u * su + shift) % n + n) % n, i = Math.floor(f), t = f - i, A = line[i % n], B = line[(i + 1) % n], k = A.keep * (1 - t) + B.keep * t, mx = A.max * (1 - t) + B.max * t, way = reach;
        const S = H - k + way * 0.72, q = hides && k > 4.5 ? (v < 6.2 ? v * k / 6.2 : k + (v - 6.2) * S / 2.8) /* a high wall on a very wide land: rows of the cloth down to its foot, or it hangs loose above the grass (6.2: a row in every cloth) */ : v < 4 ? v : 4 + (v - 4) * Math.max(1, (S + k - 4) / 5), over = Math.max(0, q - k), w = Math.min(1, over / S); let ins = way * Math.pow(w, 1.22), d = q < k ? q : k + (H - k) * Math.pow(w, 0.92); let past = 0; if (ins > mx) { ins = mx; past = 0.35; // a little past the middle: no gap where two sides meet
          d = k + (H - k) * Math.pow(Math.pow(mx / way, 1 / 1.22), 0.92); }
        const go = P => { const g = Math.min(ins, P.max) / stride, j = Math.floor(g), r = g - j, j1 = Math.min(j + 1, P.xs.length - 1); e[0] = P.xs[j] * (1 - r) + P.xs[j1] * r; e[1] = P.zs[j] * (1 - r) + P.zs[j1] * r; }; go(A); let x = e[0] * (1 - t), z = e[1] * (1 - t); go(B); x += e[0] * t; z += e[1] * t;
        const low = smooth(k - 0.4, k + 1.2, d), swell = 0.75 + 0.5 * Math.sin(f * 0.31 + seed) * Math.sin(f * 0.13 + seed * 2), hh = v < 0.05 ? -0.06 : (clamp(h * 0.35, -0.15, 0.12) * (1 - low) + h * swell * low) * (1 - 0.75 * smooth(0.5, 1, ins / Math.max(mx, 0.5))) - past;
        out[0] = x + (A.ox * (1 - t) + B.ox * t) * hh; out[1] = (A.y * (1 - t) + B.y * t) - 0.10 - d * (1 + 0.20 * low * Math.sin(x * 0.62 + seed) * Math.cos(z * 0.55 - seed)); out[2] = z + (A.oz * (1 - t) + B.oz * t) * hh; out[3] = d / H; };
      const make = (cloth, name, to = away) => { const up = name === 'cliff' ? 0 : name === 'cliff_only' && !tag ? 0 : 0.09;  const C = cloth.attributes.position, uvs = cloth.attributes.uv, ix = cloth.index, one = weld(cloth), pos = [], nor = [], col = [], uv = [], idx = [], V = [], A = new THREE.Vector3(), B = new THREE.Vector3(), spot = [], id = []; // every corner once (it is flat all the same, see the paint), so a quarter of the memory and of the work
        for (let m = 0; m < many; m++) { spot.length = id.length = 0; for (let i = 0; i < ix.count; i += 3) { for (let k = 0; k < 3; k++) { const q = one[ix.getX(i + k)]; let v = spot[q]; if (!v) { at(C.getX(q) + m * 12, -C.getY(q), C.getZ(q), v = spot[q] = []); if (up && C.getY(q) > -0.05) v[1] += up; } V[k] = v; } A.set(V[1][0] - V[0][0], V[1][1] - V[0][1], V[1][2] - V[0][2]); B.set(V[2][0] - V[0][0], V[2][1] - V[0][1], V[2][2] - V[0][2]); A.cross(B); const area = A.length(); if (area < 0.004) continue; A.divideScalar(area);
          for (let k = 0; k < 3; k++) { const q = one[ix.getX(i + k)], v = V[k], d = v[3]; let n = id[q]; if (n === undefined) { n = id[q] = pos.length / 3; const c = (0.62 + 0.38 * smooth(0, 0.07, d)) * (1.04 - 0.46 * smooth(0.25, 1.0, d)); pos.push(v[0], v[1], v[2]); nor.push(0, 0, 0); { const q = s.tint || ONE; col.push(c * (1.02 - 0.06 * d) * q[0], c * q[1], c * (1 + 0.10 * d) * q[2]); } /* tint: its own colour of rock; red below 0.86 of blue also takes the hanging moss away */ uv.push(uvs.getX(q), uvs.getY(q)); } nor[n * 3] += A.x; nor[n * 3 + 1] += A.y; nor[n * 3 + 2] += A.z; idx.push(n); } } }
        for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
        if (name) add(s2b.get(s), name + tag, pos, nor, idx, { color: col, uv }); else add({ buf: { away: to } }, 'away', pos, nor, idx, { color: col, uv }); };
      if (hides) { // behind a high wall hangs a plain cloth of the same rock, 1.6 m in: the blocks have slits in tight corners and there is nothing behind them any more
        const pos = [], nor = [], col = [], uv = [], idx = [], q = s.tint || ONE, step = Math.max(1, Math.round(n / Math.round(n / 5))); for (let i = 0; i < n; i += step) { const A = line[i], B = line[Math.min(i + step, n) % n]; if (Math.min(A.keep, B.keep) < 4.5) continue; const m = pos.length / 3;
          for (const [P, u] of [[A, i / 15], [B, (i + step) / 15]]) for (const k of [0.3, P.keep]) { pos.push(P.x - P.ox * 1.6, P.y - k, P.z - P.oz * 1.6); nor.push(P.ox, 0, P.oz); col.push(0.72 * q[0], 0.72 * q[1], 0.75 * q[2]); uv.push(u, 1 - k / P.keep * 0.69); }
          const face = (B.z - A.z) * A.ox - (B.x - A.x) * A.oz; idx.push(...(face > 0 ? [m, m + 2, m + 1, m + 2, m + 3, m + 1] : [m, m + 1, m + 2, m + 2, m + 1, m + 3])); }
        if (idx.length) { add(s2b.get(s), 'cliff_only' + tag, pos, nor, idx, { color: col, uv }); if (tag) add({ buf: { away } }, 'away', pos, nor, idx, { color: col, uv }); } }
      if (T.blades) make(model.cliff, 'cliff'); make(model.cliff_lo, T.blades ? 'cliff_lo' : 'cliff_only'); if (tag) make(farCloth(), ''); if (tag && (s.vast || isles[isles.length - 1].last)) make(farCloth(s.vast ? 2 : 1), '', thinnest);
    }
    away.idx = bare(away); if (away.idx.length) { const q = strew(cliff(), away, { color: [away.extra.color, 3], uv: [away.extra.uv, 2] }, { name: 'cliff', side: s.vast ? TILE : 16 }); if (s.vast) tiled(q, true); else isles[isles.length - 1].show.push(q);
      thinnest.idx = bare(thinnest); if (thinnest.idx.length && !s.vast) isles[isles.length - 1].last.push(strew(cliff(), thinnest, { color: [thinnest.extra.color, 3], uv: [thinnest.extra.uv, 2] }, { name: 'cliff' })); else if (thinnest.idx.length) { const e = tiled(strew(cliff(), thinnest, { color: [thinnest.extra.color, 3], uv: [thinnest.extra.uv, 2] }, { name: 'cliff', side: TILE }), true); e.last = q.thin = true; } } // beyond EDGE metres the rock too once more, in blocks of four metres
  }
  // which corner of a cloth is the first one on that spot with that place in the picture
  const welded = new Map(); function weld(g) { let l = welded.get(g); if (l) return l; const p = g.attributes.position, u = g.attributes.uv, seen = new Map(); l = new Uint32Array(p.count); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i), u.getX(i), u.getY(i)].map(v => Math.round(v * 2048)).join(); if (!seen.has(k)) seen.set(k, i); l[i] = seen.get(k); } welded.set(g, l); return l; }
  // the same cloth once more in blocks of two metres, for isles far away
  const ONE = [1, 1, 1], cloths = []; function farCloth(kind = 0) { // 1: blocks of four metres, for an isle on the horizon; 2: and two rows, for what of a vast land is beyond EDGE
    if (cloths[kind]) return cloths[kind]; const A = model.cliff_lo.attributes.position, X = kind ? 3 : 6, W = 12 / X, Y = [[0, -1.5, -3.6, -6.2, -9], [0, -2.4, -5.6, -9], [0, -6.2, -9]][kind], pos = [], uv = [], idx = [];
    for (let j = 0; j < Y.length; j++) for (let i = 0; i <= X; i++) { const x = i % X * W; let h = 0, n = 0; for (let k = 0; k < A.count; k++) { const dx = Math.abs(A.getX(k) - x), w = Math.max(0, 1.2 - Math.min(dx, 12 - dx)) * Math.max(0, 1.4 - Math.abs(A.getY(k) - Y[j])); h += A.getZ(k) * w; n += w; } pos.push(i * W, Y[j], n ? h / n : 0); uv.push(i / X, 1 + Y[j] / 9); }
    for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i, b = a + X + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = cloths[kind] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  // Grass and creepers that hang over the edge.
  function hanging(s, loops, R, lands) {
    const pos = [], nor = [], uv = [], col = [], sway = [], card = [], idx = [], corner = (x, y, z, nx, ny, nz, u, v, c, w) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(u, v); col.push(c, c, c); sway.push(w); card.push(0, 0); };
    const strip = (x, z, ox, oz, y, w, len, r, out, rows, tone) => { const b = pos.length / 3; for (let k = 0; k <= rows; k++) for (const m of [-1, 1]) { const t = k / rows, o = k ? out + 0.05 * t : -0.10, f = k ? (k - 1) / (rows - 1) : 0; corner(x + ox * o - oz * m * w / 2, y - 0.035 - f * len, z + oz * o + ox * m * w / 2, ox * 0.55, 0.83, oz * 0.55, r[0] + (m + 1) / 2 * r[2], r[1] + r[3] * (1 - t), tone * (1.05 - 0.25 * t), t * len * 0.22); }
      for (let k = 0; k < rows; k++) { const a = b + k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
    for (const loop of loops) { for (const [x, z] of even(loop, 0.58)) { const [ox, oz] = outward(s, x, z, 0.4), y = s.top(x, z), X = x + ox * 0.3, Z = z + oz * 0.3;
        if (lands.some(o => o !== s && by(o, X, Z) && o.sd(X, Z) < 0.1 && o.top(X, Z) > y - 0.3)) continue; // the lawn goes on in the next island: no edge here, so no fringe
        strip(x, z, ox, oz, y, 0.95 + R() * 0.3, 0.42 + R() * 0.40, CELL.fringe[Math.floor(R() * 2)], 0.11, 2, 0.86 + R() * 0.22);
        if (R() < 0.34 * T.wild) strip(x + (R() - 0.5) * 0.3, z, ox, oz, y - 0.05, 0.55 + R() * 0.35, 0.9 + R() * 1.7, CELL.vine[0], 0.15, 4, 0.75 + R() * 0.25); } }
    if (idx.length) add(s2b.get(s), 'fringe', pos, nor, idx, { uv, color: col, _sway: sway, _card: card });
  }
  // What grows by itself: bushes that cling to the cliffs, stones in the air below them, pebbles and reeds at the water.
  function wild(C, lands, loops, map) {
    const R = dice(C.seed * 17 + 3), out = [], others = C.solids.filter(s => s.kind !== 'land'), free = (x, z, y, r) => { for (const o of others) if (Math.hypot(o.x - x, o.z - z) < r + (o.r || Math.max(o.hx, o.hz)) && Math.abs(o.y - y) < 3.5) return false; for (const f of C.falls) if (Math.hypot(f.x - x, f.z - z) < f.w * 0.6 + r) return false; return true; };
    for (const s of lands) { if (s.flat) continue; for (const loop of loops.get(s)) { for (const [x, z] of even(loop, 1.7)) { if (R() > 0.62 * T.wild) continue; const [ox, oz] = outward(s, x, z, 0.8), y = s.top(x, z), k = 0.42 + R() * 0.5, d = k * 1.02 + 0.1 + R() * R() * 2.2; if (C.wet?.(x, z) || !free(x + ox, z + oz, y, 1.0) || lands.some(o => o !== s && by(o, x + ox, z + oz, 1) && o.sd(x + ox, z + oz) < 1 && o.top(x, z) < y)) continue; out.push(['bush', x + ox * 0.05, y - d, z + oz * 0.05, R() * TAU, k, k, k]); }
        for (const [x, z] of even(loop, 30)) { if (R() > 0.7 * T.wild) continue; const [ox, oz] = outward(s, x, z, 0.8), o = 1.2 + R() * 2.2, k = 0.7 + R() * 1.3, y = s.top(x, z) - 3.2 - R() * 4; if (free(x + ox * o, z + oz * o, y, 2) && !lands.some(q => q !== s && by(q, x + ox * o, z + oz * o, 1.5) && q.sd(x + ox * o, z + oz * o) < 1.5)) out.push([R() < 0.5 ? 'rock_c' : 'rock_a', x + ox * o, y, z + oz * o, R() * TAU, k * 0.6, k * 0.9, k * 0.6]); } } }
    for (const v of [...C.water, ...(C.shore || [])]) { if (!v.land) continue; for (const [bx, bz, r] of v.blobs) { if (r < 0.6) continue; const n = Math.round(r * 5); for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * 0.2; let x = 0, z = 0, d = 9; for (let q = r * 0.5; q < r + 1.5; q += 0.08) { x = v.x + bx + Math.cos(a) * q; z = v.z + bz + Math.sin(a) * q; d = shoreOf(v, x, z); if (d < 0.03) break; } if (Math.abs(d) > 0.2 || C.wet?.(x, z) || !free(x, z, v.y, 0.4)) continue; const k = 0.16 + R() * R() * 0.2, u = R(); if (u < 0.10) out.push(['rock_c', x, v.y - 0.10 * k - 0.05, z, R() * TAU, k, k * (0.8 + R() * 0.5), k]); else if (u < 0.10 + 0.34 * T.wild && Math.sin(a * 3 + v.x) > -0.2) out.push(['reeds', x, v.y - 0.1, z, R() * TAU, 0.6 + R() * 0.4, 0.5 + R() * 0.4, 0.6 + R() * 0.4]); /* reeds stand in groups, with open shore between them */ } } }
    return out;
  }

  // ---------------------------------------------------------------- a map of the garden, for the ground and for the grass
  // How far it is to the path, to things that stand here, to the edge and to the water, on a grid of 25 cm.
  const waterSd = (w, x, z) => { let d = 1e9; const l = w.blobs, ax = x - w.x, az = z - w.z; for (let i = 0; i < l.length; i++) { const q = l[i], a = ax - q[0], b = az - q[1], e = Math.sqrt(a * a + b * b) - q[2], u = 2 - Math.abs(d - e); if (e < d) d = e; if (u > 0) d -= u * u * 0.125; } return d; };
  function chart(C, lands, sizes) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const s of lands) { x0 = Math.min(x0, s.x0 - 1); x1 = Math.max(x1, s.x1 + 1); z0 = Math.min(z0, s.z0 - 1); z1 = Math.max(z1, s.z1 + 1); }
    if (x1 < x0) { x0 = z0 = 0; x1 = z1 = 1; } const q = Math.min(4, (!T.blades && C.park ? 1023 : 2047) / Math.max(x1 - x0, z1 - z0)), w = Math.ceil((x1 - x0) * q), h = Math.ceil((z1 - z0) * q), f = [0, 1, 2, 3].map(k => new Float32Array(w * h).fill(k === 2 ? -1 : 9)), [path, thing, edge, wet] = f;
    const each = (a, b, c, d, fn) => { const i0 = Math.max(0, Math.floor((a - x0) * q)), i1 = Math.min(w - 1, Math.ceil((b - x0) * q)), j0 = Math.max(0, Math.floor((c - z0) * q)), j1 = Math.min(h - 1, Math.ceil((d - z0) * q)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * w + i, x0 + (i + 0.5) / q, z0 + (j + 0.5) / q); };
    const landAt = (x, z, y) => { let best = null, d = 1e9; for (const s of lands) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.sd(x, z) < 0.6) { const e = Math.abs(s.top(x, z) - y); if (e < d) { d = e; best = s; } } return best; };
    for (const s of lands) each(s.x0, s.x1, s.z0, s.z1, (i, x, z) => { const d = -dist(s, x, z); if (d > edge[i]) edge[i] = d; });
    for (const p of C.paths) for (let k = 0; k < p.pts.length - 1; k++) { const [ax, az] = p.pts[k], [bx, bz] = p.pts[k + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, m = p.w / 2 + 2; each(Math.min(ax, bx) - m, Math.max(ax, bx) + m, Math.min(az, bz) - m, Math.max(az, bz) + m, (i, x, z) => { const u = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1), d = Math.hypot(x - ax - dx * u, z - az - dz * u) - p.w / 2; if (d < path[i]) path[i] = d; }); }
    const road = C.bare?.length ? path.slice() : path; for (const b of C.bare || []) each(b.x - b.r - 1, b.x + b.r + 1, b.z - b.r - 1, b.z + b.r + 1, (i, x, z) => { const d = Math.max(-0.15, Math.hypot(x - b.x, z - b.z) - b.r); if (d < path[i]) path[i] = d; }); // trodden earth (echo/habitat/ground.js): no grass, and no paving
    const stand = (x, z, yaw, hx, hz, r) => { const R = (r || Math.hypot(hx, hz)) + 2, c = Math.cos(yaw), n = Math.sin(yaw); each(x - R, x + R, z - R, z + R, (i, px, pz) => { const a = px - x, b = pz - z; let d; if (r) d = Math.hypot(a, b) - r; else { const u = Math.abs(a * c - b * n) - hx, v = Math.abs(a * n + b * c) - hz; d = Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0); } if (d < thing[i]) thing[i] = d; }); };
    if (C.harbour) { const H = C.harbour, [a, b, c, d] = QUAY, u = (a + b) / 2, v = (c + d) / 2, k = Math.cos(H.yaw), n = Math.sin(H.yaw); stand(H.x + u * k + v * n, H.z + v * k - u * n, H.yaw, (b - a) / 2, (d - c) / 2); } // the quay is put down later (places/wharf.js): no grass and no stones through its planks
    for (const s of C.solids) { if (s.kind === 'land' || s.move || s.rail) continue; let l = null, t = 0; const c = Math.cos(s.yaw || 0), q = Math.sin(s.yaw || 0); // its middle may hang over the edge while an end rests on the grass
      for (const [a, b] of [[0, 0], [-0.8, 0], [0.8, 0], [0, -0.8], [0, 0.8]]) { const u = a * (s.r || s.hx), v = b * (s.r || s.hz), x = s.x + u * c + v * q, z = s.z - u * q + v * c; if ((l = landAt(x, z, s.y - s.h / 2))) { t = l.top(x, z); break; } }
      if (!l) continue; const low = (s.kind === 'ramp' ? Math.min(s.y0, s.y1) : s.y) - s.h; if (low < t + 0.45 && s.y > t - 0.3) stand(s.x, s.z, s.yaw || 0, s.hx, s.hz, s.kind === 'cyl' ? s.r : 0); }
    for (const d of C.decor) { const p = sizes[d.name], k = d.s || 1; if (p && !NATURE.includes(d.name)) { if (p.r || p.hx) stand(d.x, d.z, d.yaw || 0, (p.hx || 0) * k, (p.hz || 0) * k, p.hx ? 0 : p.r * k); } else if (FOOT[d.name]) stand(d.x, d.z, 0, 0, 0, FOOT[d.name] * k); }
    for (const v of [...C.water, ...(C.shore || [])]) { // C.shore: sand without water
      // A river can run a long way from its origin. Cover its actual banks
      // plus two metres of smooth blending and two of shoreline texture.
      let left = Infinity, right = -Infinity, near = Infinity, far = -Infinity;
      for (const [x, z, r] of v.blobs) {
        left = Math.min(left, x - r); right = Math.max(right, x + r);
        near = Math.min(near, z - r); far = Math.max(far, z + r);
      }
      const l = v.land = landAt(v.x + v.blobs[0][0], v.z + v.blobs[0][1], v.y);
      each(v.x + left - 4, v.x + right + 4, v.z + near - 4, v.z + far + 4, (i, x, z) => {
        // e8 saturates at 2 m. Terrain slope can only make this point drier.
        const d = waterSd(v, x, z);
        if (d >= 2 || d >= wet[i]) return;
        const bank = -shoreOf(v, x, z, -d);
        if (bank < wet[i] && !(C.fall && lands.some(s => s !== l && s.y > v.y + 9 && s.sd(x, z) < 0.6))) wet[i] = bank;
      });
    }
    const px = new Uint8Array(w * h * 4), e8 = v => clamp((v / 4 + 0.5) * 255, 0, 255); for (let i = 0; i < w * h; i++) { px[i * 4] = e8(path[i]); px[i * 4 + 1] = e8(thing[i]); px[i * 4 + 2] = clamp(edge[i] / 4 * 255, 0, 255); px[i * 4 + 3] = e8(wet[i]); }
    const t = own(new THREE.DataTexture(px, w, h)); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; N.nMap.value = t; N.nBox.value.set(x0, z0, q / w, q / h);
    const get = (a, x, z) => { const u = clamp((x - x0) * q - 0.5, 0, w - 1.01), v = clamp((z - z0) * q - 0.5, 0, h - 1.01), i = Math.floor(u), j = Math.floor(v), s = u - i, r = v - j, k = j * w + i; return (a[k] * (1 - s) + a[k + 1] * s) * (1 - r) + (a[k + w] * (1 - s) + a[k + w + 1] * s) * r; };
    return { path: (x, z) => get(path, x, z), road: (x, z) => get(road, x, z), thing: (x, z) => get(thing, x, z), wet: (x, z) => get(wet, x, z), edge: (x, z) => get(edge, x, z), landAt };
  }
  // metres from the shore into the water: where the blobs end, or where the hollow in the land comes up out of it
  function shoreOf(v, x, z, a = -waterSd(v, x, z)) { const l = v.land; if (!l) return a; const t = l.top(x, z), e = 0.2, g = Math.hypot(l.top(x + e, z) - l.top(x - e, z), l.top(x, z + e) - l.top(x, z - e)) / (2 * e), deep = v.y - t; return deep > -0.06 && g < 0.04 ? a : Math.min(a, deep / Math.max(0.16, g)); }

  // ---------------------------------------------------------------- grass and flowers
  // A tuft: broad soft blades that lean outwards. y is 0 at the root and 1 at the longest tip.
  function tuft(blades, segs, fat = 1) { const R = dice(blades * 31 + segs), pos = [], idx = []; for (let b = 0; b < blades; b++) { const a = b / blades * TAU + R() * 0.8, r = 0.05 + 0.15 * R(), x = Math.cos(a) * r, z = Math.sin(a) * r, f = a + (R() - 0.5) * 1.6, w = (0.017 + R() * 0.011) * fat, tall = 0.62 + 0.38 * R(), lean = 0.10 + R() * 0.17, cx = Math.cos(f + 1.57) * w, cz = Math.sin(f + 1.57) * w, o = pos.length / 3;
      for (let k = 0; k <= segs; k++) { const t = k / segs, l = lean * t * t, k2 = k === segs ? 0 : 1 - 0.45 * t * t; const px = x + Math.cos(f) * l, pz = z + Math.sin(f) * l; pos.push(px + cx * k2, t * tall, pz + cz * k2); if (k < segs) pos.push(px - cx * k2, t * tall, pz - cz * k2); }
      for (let k = 0; k < segs; k++) { const a2 = o + k * 2; if (k === segs - 1) idx.push(a2, a2 + 1, a2 + 2); else idx.push(a2, a2 + 1, a2 + 2, a2 + 2, a2 + 1, a2 + 3); } }
    return { pos, idx }; }
  // A flower: a stem with a leaf, and open petals round a yellow heart. uv.x: how much of its own colour a part has
  function bloom(petals, rad, cup, far = false) { const pos = [], idx = [], col = [], uv = [], v = (x, y, z, c, u) => { pos.push(x, y, z); col.push(...c); uv.push(u, 0); return pos.length / 3 - 1; }, G = [0.22, 0.42, 0.10], G2 = [0.30, 0.55, 0.14];
    const s1 = v(-0.012, 0, 0, G, 0), s2 = v(0.012, 0, 0, G, 0), s3 = v(0.02, 0.93, 0.01, G2, 0); idx.push(s1, s2, s3); if (far) { for (let i = 0; i < petals; i++) { const a = i / petals * TAU, w = TAU / petals * 0.46, at = (d, t, y, c) => v(0.02 + Math.cos(a + t) * d, 0.94 + y, 0.01 + Math.sin(a + t) * d, [c, c, c], 1); idx.push(at(0, 0, 0, 0.7), at(rad * 0.95, -w, cup, 0.96), at(rad * 0.95, w, cup, 0.94)); } const c = [0.97, 0.66, 0.11], q = rad * 0.26; idx.push(v(0.02 - q, 0.965, 0.01 - q, c, 0), v(0.02 + q, 0.965, 0.01 - q, c, 0), v(0.02, 0.965, 0.01 + q, c, 0)); return { pos, idx, col, uv }; } idx.push(v(0, 0.05, 0, G, 0), v(0.10, 0.34, 0.03, G2, 0), v(0.03, 0.30, -0.05, G2, 0)); idx.push(v(0, 0.02, 0, G, 0), v(-0.11, 0.26, 0.04, G2, 0), v(-0.05, 0.28, -0.04, G2, 0));
    for (let i = 0; i < petals; i++) { const a = i / petals * TAU, w = TAU / petals * 0.42, r = rad, at = (d, t, y, c) => v(0.02 + Math.cos(a + t) * d, 0.94 + y, 0.01 + Math.sin(a + t) * d, [c, c, c], 1), c0 = at(r * 0.12, 0, 0, 0.62), l = at(r * 0.72, -w, cup * 0.75, 0.94), e = at(r, 0, cup, 1), g = at(r * 0.72, w, cup * 0.75, 0.90); idx.push(c0, l, e, c0, e, g); }
    const h = []; for (let i = 0; i < 5; i++) h.push(v(0.02 + Math.cos(i / 5 * TAU) * rad * 0.24, 0.955, 0.01 + Math.sin(i / 5 * TAU) * rad * 0.24, [0.95, 0.60, 0.08], 0)); const top = v(0.02, 1.0, 0.01, [1, 0.78, 0.16], 0); for (let i = 0; i < 5; i++) idx.push(h[i], h[(i + 1) % 5], top); return { pos, idx, col, uv }; }
  function sow(C, lands, map) {
    const kin = (x, z) => { const k = C.open && (C.toneAt ? C.toneAt(x, z) : C.areaAt(x, z)?.key); return k && (C.fields?.[k] || FIELD[k]) || FIELD.any; }; // C.toneAt, C.fields, C.tones: a great land says itself what grows where, in which colour
    const R = dice(C.seed * 131 + 7), blades = new Map(), heads = new Map(), into = (m, x, z, a) => { const S = m === blades ? 9 : T.fine ? 18 : 12, k = Math.floor(x / S) * 4096 + Math.floor(z / S) + (a.y > 24 ? Math.floor(a.y / 24) * 1e9 : 0); /* high above it another island: squares of its own */ (m.get(k) || m.set(k, []).get(k)).push(a); };
    const over = new Map(), covered = (s, x, z, y) => { let l = over.get(s); if (!l) over.set(s, l = lands.filter(o => o !== s && o.x0 < s.x1 && o.x1 > s.x0 && o.z0 < s.z1 && o.z1 > s.z0)); for (const o of l) if (x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && o.sd(x, z) < 0.05) { const t = o.top(x, z); if (t > y && t - Math.max(o.h, 2) < y + 0.4) return true; } return false; };
    const soft = (x, z, f, p) => 0.5 + 0.25 * Math.sin(x * f + p + 1.7 * Math.sin(z * f * 0.7 + p)) + 0.25 * Math.sin(z * f * 1.3 - p + 1.3 * Math.sin(x * f * 0.9));
    const plant = (s, x, z, head, big) => { const y = s.top(x, z), e = 0.2, nx = (y - s.top(x + e, z)) / e, nz = (y - s.top(x, z + e)) / e; if (nx * nx + nz * nz > 0.75 || covered(s, x, z, y)) return; into(head ? heads : blades, x, z, { x, y: y - 0.02, z, s: big, a: R(), t: R(), o: R(), nx, nz, head }); };
    for (const s of lands) { if (s.look !== 'grass' && s.look) continue; const step = 1 / Math.sqrt(T.grass);
      for (let z = s.z0; z < s.z1; z += step) for (let x = s.x0; x < s.x1; x += step) { const px = x + R() * step, pz = z + R() * step, d = dist(s, px, pz); if (d > -0.03) continue; const p = map.path(px, pz), q = map.thing(px, pz), w = map.wet(px, pz); if (p < -0.85 || q < 0.04 || w < 0.14) continue; if (p < 0.02 && (p < -0.25 ? R() > 0.5 || soft(px, pz, 1.7, 3) < 0.62 : R() > 0.6)) continue; // a little short grass creeps onto the path
        const low = Math.min(smooth(-0.1, 0.7, p), smooth(-0.1, 0.5, q)); if (R() > 0.35 + 0.65 * low) continue; const F = kin(px, pz); if (F.thin && R() < F.thin) continue; plant(s, px, pz, null, (0.17 + 0.15 * soft(px, pz, 0.31, 2)) * (0.62 + 0.38 * low) * (0.85 + R() * 0.3) * F.tall);
        if (d > -0.55) for (let k = 0; k < 2; k++) { const a = R() * TAU, u = px + Math.cos(a) * 0.2, v = pz + Math.sin(a) * 0.2; if (s.sd(u, v) < 0.02 && map.thing(u, v) > 0.04 && map.path(u, v) > -0.2 && map.wet(u, v) > 0.14) plant(s, u, v, null, 0.18 + R() * 0.13); } } // thicker along the edge
      for (const v of C.water) if (v.land === s) for (const [bx, bz, r] of v.blobs) { const n = Math.round(r * 9 * Math.max(0.4, T.flower)), l = kin(v.x + bx, v.z + bz).heads || HEADS; for (let i = 0; i < n; i++) { const a = R() * TAU, k = r + 0.2 + R() * 0.9, x = v.x + bx + Math.cos(a) * k, z = v.z + bz + Math.sin(a) * k, w = map.wet(x, z); if (Math.sin(a * 2 + v.z) < 0.1 || w < 0.16 || w > 1.1 || s.sd(x, z) > -0.2 || map.thing(x, z) < 0.05 || map.path(x, z) < 0.1) continue; plant(s, x, z, l[Math.floor(R() * l.length)], 0.26 + R() * 0.18); } } // flowers at the water, where the stones were
      const f = 1 / Math.sqrt(3 * T.flower); for (let z = s.z0; z < s.z1; z += f) for (let x = s.x0; x < s.x1; x += f) { const px = x + R() * f, pz = z + R() * f; if (dist(s, px, pz) > -0.25 || map.path(px, pz) < 0.12 || map.thing(px, pz) < 0.1 || map.wet(px, pz) < 0.25) continue; const k = soft(px, pz, 0.42, 5.1) * 0.6 + soft(px, pz, 1.1, 0.7) * 0.4; const F = kin(px, pz), l = F.heads || HEADS; if (k < 0.57 - F.rich || R() > (k - 0.5 + F.rich) * 4) continue; plant(s, px, pz, l[Math.floor(soft(px, pz, F.heads ? 0.33 : 0.17, 9) * (l.length - 0.4)) % l.length], (0.30 + R() * 0.16) * (F.heads ? 0.75 + 0.25 * F.tall : 1)); } }
    for (const d of C.decor) if (d.name === 'flowers') { const s = map.landAt(d.x, d.z, d.y); if (!s) continue; const n = Math.round(16 * (d.s || 1) * Math.max(0.5, T.flower)), l = kin(d.x, d.z).heads || HEADS, hue = l[Math.floor(R() * l.length)]; for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 1.25 * (d.s || 1), x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r; if (s.sd(x, z) < -0.15 && map.thing(x, z) > 0) plant(s, x, z, R() < 0.8 ? hue : l[0], 0.28 + R() * 0.2); } }
    const build = (m, shape, mat, name, flowers, cuts) => { const M = own(new Meadow(group, name, mat, shape, cuts)); meadows.push(M); for (const list of m.values()) { list.sort((a, b) => a.o - b.o); const n = list.length, A = new Float32Array(n * 4), B = new Uint8Array(n * 4), D = flowers ? new Uint8Array(n * 4) : new Int8Array(n * 4); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
        list.forEach((q, i) => { const k = i * 4; A[k] = q.x; A[k + 1] = q.y; A[k + 2] = q.z; A[k + 3] = q.s; B[k] = q.a * 255; B[k + 1] = q.t * 255; B[k + 2] = (i + 0.5) / n * 255; if (flowers) D.set(q.head, k); else { D[k] = clamp(q.nx * 127, -127, 127); D[k + 1] = clamp(q.nz * 127, -127, 127); } x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); });
        const c = { id: cells.length + 1, name, n, count: n, on: true, d: 0, A, B, D, ball: [(x0 + x1) / 2, (y0 + y1) / 2 + 0.2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 0.7], x0, x1, z0, z1, y0, y1, y: (y0 + y1) / 2, grass: !flowers, light: 1 }; cells.push(c); M.cells.push(c); } };
    const attr = s => { const o = { position: new THREE.Float32BufferAttribute(s.pos, 3), index: new THREE.Uint16BufferAttribute(s.idx, 1), normal: new THREE.Float32BufferAttribute(new Float32Array(s.pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3) }; if (s.col) { o.color = new THREE.Float32BufferAttribute(s.col, 3); o.uv = new THREE.Float32BufferAttribute(s.uv, 2); } return o; };
    // near you a full tuft; from a few steps on seven broad blades look the same, and from a dozen steps four. They lie in one index, a cell draws the part it needs
    const joined = l => { const o = { pos: [], idx: [], col: [], uv: [], cuts: [] }; for (const q of l) { const at = o.pos.length / 3; o.cuts.push(o.idx.length, q.idx.length); for (const k of ['pos', 'col', 'uv']) if (q[k]) o[k].push(...q[k]); for (const i of q.idx) o.idx.push(i + at); } if (!o.col.length) o.col = null; return o; };
    const g = joined([tuft(9, 2), tuft(7, 1, 1.45), tuft(4, 1, 2.3)]), h = joined([bloom(6, 0.17, 0.06), bloom(5, 0.17, 0.06, true)]); h.cuts = [h.cuts[0], h.cuts[1], h.cuts[0], h.cuts[1], h.cuts[2], h.cuts[3]];
    build(blades, attr(g), grass(), 'grass', false, g.cuts); build(heads, attr(h), flower(), 'flowers', true, h.cuts);
  }

  // ---------------------------------------------------------------- on the path of earth: a few flat stepping stones, no two alike, sunk into the ground
  function paving(C, lands, map) {
    for (const s of lands) { const pos = [], nor = [], uv = [], col = [], idx = [], P = [], M = [], U = [], K = [], I = [], laid = new Set(); // a second time as flat tops only, for far away
      for (const p of C.paths) { const R = dice(Math.round(p.pts[0][0] * 77 + p.pts[0][1] * 13) + 99), step = 0.86, rise = step * 0.78; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const m = p.w / 2 + 1.6; x0 -= m; x1 += m; z0 -= m; z1 += m; if (x1 < s.x0 || x0 > s.x1 || z1 < s.z0 || z0 > s.z1) continue;
        // a loose grid, every point pushed about: each stone is the ground that lies nearest to its own point.
        // One grid for the whole garden, and each stone once: where two paths meet they share their stones
        const i0 = Math.floor(x0 / step), i1 = Math.ceil(x1 / step), j0 = Math.floor(z0 / rise), j1 = Math.ceil(z1 / rise), luck = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, at = (i, j) => [(i + 0.5 * (j & 1) + 0.5 + (luck(i, j, 1) - 0.5) * 0.62) * step, (j + 0.5 + (luck(i, j, 2) - 0.5) * 0.62) * rise, luck(i, j, 3)];
        const flag = (i, j) => { const v = luck(i, j, 5); if (Math.sin(i * 0.23 + Math.sin(j * 0.31) * 1.4) + Math.sin(j * 0.27 + 2) < -0.7 || v > 0.11) return false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && luck(i + a, j + b, 5) < v) return false; return true; }; // here and there one flat stone, never two together, and long pieces without any
        for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const own = i + ' ' + j; if (laid.has(own) || !flag(i, j)) continue; const [cx, cz, r] = at(i, j); if (cx > (C.crag?.x ?? 1e9) - 18) continue; /* a path in the mountains has no flat stones, nor the last bit before it */ const d = map.road(cx, cz); if (d > -0.42 || s.sd(cx, cz) > -0.5 || map.thing(cx, cz) < 0.35 || map.wet(cx, cz) < 0.35) continue; const near = map.landAt(cx, cz, s.y); if (near !== s) continue;
          let poly = [[-0.9, -0.9], [-0.9, 0.9], [0.9, 0.9], [0.9, -0.9]]; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { if (!a && !b) continue; const q = at(i + a, j + b), vx = q[0] - cx, vz = q[1] - cz, L = Math.hypot(vx, vz), h = L / 2 - 0.035 - r * 0.02, ux = vx / L, uz = vz / L, out = []; for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], da = A[0] * ux + A[1] * uz - h, db = B[0] * ux + B[1] * uz - h; if (da <= 0) out.push(A); if ((da < 0) !== (db < 0)) { const t = da / (da - db); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } } poly = out; if (poly.length < 3) break; }
          if (poly.length < 3) continue; const soft = []; for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 0.10) { soft.push([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]); continue; } const c = Math.min(0.28, 0.09 / l); soft.push([A[0] + (B[0] - A[0]) * c, A[1] + (B[1] - A[1]) * c], [B[0] + (A[0] - B[0]) * c, B[1] + (A[1] - B[1]) * c]); }
          let area = 0; for (let k = 0; k < soft.length; k++) { const A = soft[k], B = soft[(k + 1) % soft.length]; area += A[0] * B[1] - A[1] * B[0]; } if (Math.abs(area) < 0.24) continue; laid.add(own); const n = soft.length, o = pos.length / 3, tone = 0.86 + R() * 0.22, warm = (R() - 0.5) * 0.08, ou = R() * 3, ov = R() * 3, turn = R() * 6.28, ct = Math.cos(turn), st = Math.sin(turn), mid = soft.reduce((v, [a, b]) => v + s.top(cx + a, cz + b), 0) / n, lift = 0.014 + r * 0.012 + clamp(s.top(cx, cz) - mid, 0, 0.05), tilt = [(R() - 0.5) * 0.018, (R() - 0.5) * 0.018];
          // Phone paving only uses the top. Do not construct and throw
          // away the bevels, wall indices or underside for every stone.
          if (!T.blades) {
            const f = P.length / 3;
            for (let k = 0; k < n; k += 2) {
              const [a, b] = soft[k], x = cx + a * 0.95, z = cz + b * 0.95;
              P.push(x, s.top(x, z) + lift + (a * tilt[0] + b * tilt[1]), z);
              M.push(0, 1, 0); K.push(tone * (1 + warm), tone, tone * (1 - warm));
              U.push(ou + (a * ct - b * st) * 0.42, ov + (a * st + b * ct) * 0.42);
            }
            for (let k = 1; k < Math.ceil(n / 2) - 1; k++) I.push(f, f + (area > 0 ? k + 1 : k), f + (area > 0 ? k : k + 1));
            continue;
          }
          for (const [k, sc, dy, sh] of T.fine ? [[0, 0.93, 0, 1], [1, 1, -0.018, 0.86], [2, 1.02, -0.07, 0.42]] : [[0, 0.95, 0, 1], [2, 1.02, -0.06, 0.50]]) for (const [a, b] of soft) { const x = cx + a * sc, z = cz + b * sc; pos.push(x, s.top(x, z) + lift + dy + (k ? 0 : a * tilt[0] + b * tilt[1]), z); const l = Math.hypot(a, b) || 1, up = k === 0 ? 1 : k === 1 ? 0.72 : 0.2, side = Math.sqrt(1 - up * up); nor.push(a / l * side, up, b / l * side); uv.push(ou + (a * ct - b * st) * 0.42, ov + (a * st + b * ct) * 0.42); const e = tone * sh; col.push(e * (1 + warm), e, e * (1 - warm)); }
          { const f = P.length / 3; let m = 0; for (let k = 0; k < n; k += 2) { m++; for (let c = 0; c < 3; c++) { P.push(pos[(o + k) * 3 + c]); M.push(c === 1 ? 1 : 0); K.push(col[(o + k) * 3 + c]); } U.push(uv[(o + k) * 2], uv[(o + k) * 2 + 1]); } for (let k = 1; k < m - 1; k++) I.push(f, f + (area > 0 ? k + 1 : k), f + (area > 0 ? k : k + 1)); }
          for (let k = 1; k < n - 1; k++) idx.push(o, o + (area > 0 ? k + 1 : k), o + (area > 0 ? k : k + 1)); for (let ring = 0; ring < (T.fine ? 2 : 1); ring++) for (let k = 0; k < n; k++) { const a = o + ring * n + k, b = o + ring * n + (k + 1) % n; if (area > 0) idx.push(a, b, a + n, b, b + n, a + n); else idx.push(a, a + n, b, b, a + n, b + n); } } }
      if (I.length) { if (T.blades) add(s2b.get(s), 'path', pos, nor, idx, { uv, color: col }); add(s2b.get(s), 'path_lo', P, M, I, { uv: U, color: K }); } }
  }

  // ---------------------------------------------------------------- water, falls, mist
  function pools(C) {
    const all = { buf: {} };
    for (const v of C.water) for (const away of C.big ? [false, true] : [false]) { if (v.own) continue; /* it has a picture of its own */ let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [bx, bz, r] of v.blobs) { x0 = Math.min(x0, v.x + bx - r); x1 = Math.max(x1, v.x + bx + r); z0 = Math.min(z0, v.z + bz - r); z1 = Math.max(z1, v.z + bz + r); } x0 -= 1; z0 -= 1; x1 += 1; z1 += 1; const wide = x1 - x0 > 24, tile = !!C.big; if (away && !tile) continue; if (tile) { x0 = Math.floor(x0 / 4) * 4; z0 = Math.floor(z0 / 4) * 4; x1 = Math.ceil(x1 / 4) * 4; z1 = Math.ceil(z1 / 4) * 4; } /* on a big land every water has a far form too, by the same tiles as the ground */ const F = away ? wide ? 2 : 1 : wide ? 1 : 0.5, nx = Math.ceil((x1 - x0) / F), nz = Math.ceil((z1 - z0) / F), pos = [], nor = [], aW = [], idx = [], ink = C.open && C.areaAt?.(v.x, v.z)?.key === 'moon' ? 1 : 0, id = new Int32Array((nx + 1) * (nz + 1)).fill(-1), sh = new Float32Array((nx + 1) * (nz + 1));
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) sh[j * (nx + 1) + i] = shoreOf(v, x0 + i * F, z0 + j * F);
      const V = (i, j) => { const k = j * (nx + 1) + i; if (id[k] < 0) { const x = x0 + i * F, z = z0 + j * F, deep = v.land ? v.y - v.land.top(x, z) : 1; id[k] = pos.length / 3; pos.push(x, v.y, z); nor.push(0, 1, 0); aW.push(Math.min(1.2, Math.max(deep, Math.min(0.55, Math.max(0, sh[k]) * 0.35))), Math.min(1.2, sh[k]), ink); } return id[k]; };
      // a wide water: far from its shore squares of four metres, along it the fine ones
      const G = away ? 2 : 4, gx = Math.floor(nx / G), whole = new Uint8Array(gx * Math.floor(nz / G)), at = (i, j) => (i >= 0 && j >= 0 && i < gx && j * gx + i < whole.length ? whole[j * gx + i] : 0);
      if (wide) for (let b = 0; b < whole.length; b++) { const i = b % gx * G, j = Math.floor(b / gx) * G; let lo = 9; for (let y = 0; y <= G; y++) for (let x = 0; x <= G; x++) lo = Math.min(lo, sh[(j + y) * (nx + 1) + i + x]); whole[b] = lo > 3 ? 1 : 0; }
      for (let b = 0; b < whole.length; b++) if (whole[b]) { const u = b % gx, w = Math.floor(b / gx), i = u * G, j = w * G, ring = []; for (const [x, y, dx, dy, ox, oy] of [[0, 0, 0, 1, -1, 0], [0, G, 1, 0, 0, 1], [G, G, 0, -1, 1, 0], [G, 0, -1, 0, 0, -1]]) { const step = at(u + ox, w + oy) ? G : 1; for (let k = 0; k < G; k += step) ring.push(V(i + x + dx * k, j + y + dy * k)); }
        if (ring.length === 4) idx.push(ring[0], ring[1], ring[2], ring[0], ring[2], ring[3]); else { const c = V(i + G / 2, j + G / 2); for (let k = 0; k < ring.length; k++) idx.push(c, ring[k], ring[(k + 1) % ring.length]); } }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (at(Math.floor(i / G), Math.floor(j / G))) continue; const k = j * (nx + 1) + i; if (Math.max(sh[k], sh[k + 1], sh[k + nx + 1], sh[k + nx + 2]) < -0.02) continue; const a = V(i, j), b = V(i, j + 1), c = V(i + 1, j + 1), d = V(i + 1, j); idx.push(a, b, c, a, c, d); }
      if (idx.length && !tile) strew(water(), { pos, nor, idx }, { aW: [aW, 3] }, { name: 'water', order: 2 }); else if (idx.length) add(all, away ? 'water_far' : 'water_near', pos, nor, idx, { aW }); }
    for (const k of ['water_near', 'water_far']) { const o = all.buf[k]; if (o) tiled(strew(water(), o, { aW: [o.extra.aW, 3] }, { name: 'water', order: 2, side: TILE }), k === 'water_far'); }
  }
  function falls(C, lands) {
    const pA = [], pB = [], R = dice(31), all = { buf: {} }, runs = [];
    for (const f of C.falls) { if (f.up) continue; const pos = [], nor = [], aF = [], aL = [], idx = [], dx = Math.sin(f.yaw || 0), dz = Math.cos(f.yaw || 0), L0 = f.drop, r0 = 0.5 + Math.sqrt(L0) * 0.42, hx = f.x + dx * r0, hz = f.z + dz * r0; let bed = -1e9; // what it falls on, if anything
      for (const s of lands) if (s.sd(hx, hz) < 0.3) { const h = s.top(hx, hz); if (h < f.y - 0.4 && h > f.y - L0 - 1.6) bed = Math.max(bed, h); } for (const v of C.water) if (waterSd(v, hx, hz) < 0.5 && Math.abs(v.y - f.y + L0) < 1.6) bed = Math.max(bed, v.y); const hit = bed > -1e8, L = hit ? f.y - bed : L0, rows = Math.max(8, Math.min(18, Math.round(L * 0.9))), cols = Math.max(4, Math.min(10, Math.round(f.w * 1.6)));
      for (let k = 0; k < (T.blades ? 3 : 2); k++) { const o = pos.length / 3, wide = f.w / 2 * [1, 0.92, 1.06][k], fwd = [0, 0.16, 0.30][k]; for (let j = 0; j <= rows; j++) { const t = j / rows, y = L * Math.pow(t, 1.35); for (let i = 0; i <= cols; i++) { const u = i / cols * 2 - 1, bow = 0.10 * Math.sin(u * 5 + k * 2) + 0.12 * (1 - u * u), out = (Math.sqrt(y + 0.0001) * 0.42 + fwd * Math.min(1, y * 1.4) + bow * Math.min(1, y)) , back = j === 0 ? -0.9 : 0, w = wide * (1 + 0.05 * Math.sqrt(y)) * (j === 0 ? 0.92 : 1), ex = u * w, ez = out + back + 0.05; pos.push(f.x + dz * ex + dx * ez, f.y + 0.04 + 0.012 * k - y, f.z - dx * ex + dz * ez); nor.push(dx * 0.75, 0.66, dz * 0.75); aF.push(u, j === 0 ? -0.3 : y, k, hit ? L - y : 9); aL.push(hit ? 999 : L, f.w / 2); } }
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = o + j * (cols + 1) + i; idx.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2); } }
      { const a = all.buf.fall?.idx.length || 0; add(all, 'fall', pos, nor, idx, { aF, aL }); runs.push([a, all.buf.fall.idx.length]); }
      const n = Math.round((6 + f.w * 1.5) * (T.blades ? 1 : 0.5)); for (let i = 0; i < n; i++) { const u = R() * 2 - 1, low = i < n * 0.72, big = hit ? clamp(L * 0.16, 0.22, 1) : clamp(L * 0.12, 0.3, 1), y = low ? L * (hit ? 0.96 : 0.62 + 0.42 * R()) : L * 0.03, out = Math.sqrt(y) * 0.42 + 0.3 * big + R() * (low ? 1.2 * big : 0.2); pA.push(f.x + dz * u * f.w * 0.6 + dx * out, f.y - y, f.z - dx * u * f.w * 0.6 + dz * out, low ? (2.2 + R() * 2.6 + f.w * 0.25) * big : 0.7 + R() * 0.5); pB.push(R(), low ? 0.34 + R() * 0.3 : 0.30, low ? (2.2 + R() * 1.6) * big : 0.5, R()); } }
    const w = all.buf.fall; if (w) strew(fallMat(), w, { aF: [w.extra.aF, 4], aL: [w.extra.aL, 2] }, { name: 'fall', order: 3, runs });
    if (pA.length) mists(pA, pB, 'mist');
  }
  function mists(pA, pB, name) { const g = own(new THREE.InstancedBufferGeometry()), q = new THREE.PlaneGeometry(1, 1); g.setAttribute('position', q.attributes.position); g.setAttribute('normal', q.attributes.normal); g.setIndex(q.index); g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(pA), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(pB), 4)); g.instanceCount = pA.length / 4; const m = new THREE.Mesh(g, mist()); m.frustumCulled = false; m.renderOrder = 4; m.matrixAutoUpdate = false; m.name = name; group.add(m); }
  function breeze() { const n = T.air, R = dice(77), g = own(new THREE.InstancedBufferGeometry()), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) B.set([R(), R(), R(), i % 4], i * 4); const c = CELL.single, w = 0.085, pos = [], uv = [], idx = [0, 1, 2, 0, 2, 3]; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(a * w, b * w, 0.02 * a * b); uv.push(c[0] + (a + 1) / 2 * c[2], c[1] + (b + 1) / 2 * c[3]); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n; const m = new THREE.Mesh(g, drift()); m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = 'drift'; group.add(m); leaves = m; }

  // ---------------------------------------------------------------- the open world
  // One small picture over the whole world says which grass grows where; its borders are wide and soft.
  function tones(C) {
    const B = N.nBox.value, big = Math.max(1 / B.z, 1 / B.w) > 300 ? 2 : 1, w = 96 * big, h = 96 * big, sx = 1 / B.z, sz = 1 / B.w, px = new Uint8Array(w * h * 4), T4 = {}, all = { ...TONE, ...C.tones }; for (const k in all) { const c = new THREE.Color(all[k][0]); T4[k] = [Math.sqrt(c.r) * 255, Math.sqrt(c.g) * 255, Math.sqrt(c.b) * 255, all[k][1] * 255]; }
    let a = new Float32Array(w * h * 4), b = new Float32Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = B.x + (i + 0.5) / w * sx, z = B.y + (j + 0.5) / h * sz; a.set(T4[C.toneAt ? C.toneAt(x, z) : C.areaAt(x, z)?.key] || T4.meadow, (j * w + i) * 4); }
    for (let n = 0; n < 2 * big; n++) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let c = 0; c < 4; c++) { let v = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) v += a[(clamp(j + y, 0, h - 1) * w + clamp(i + x, 0, w - 1)) * 4 + c]; b[(j * w + i) * 4 + c] = v / 9; } [a, b] = [b, a]; }
    px.set(a); const t = own(new THREE.DataTexture(px, w, h)); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; N.nTone.value = t;
  }
  // Water that flows up: a rope of glassy bands that turn round each other, a ring of foam at its foot and drops that rise with it.
  // aR: [how far round, metres up, which band (4 = the core, 5 = the ring at the foot), how high in all]
  const upMat = () => dress('up', { color: '#ffffff', kind: 'plain', side: THREE.DoubleSide }, { clear: true, shade: [1.4, 1.4, 1.12], head: 'attribute vec4 aR; attribute vec2 aS; varying vec4 nR; varying vec2 nS;', vertex: `nR = aR; nS = aS; { float y = aR.y, k = y / aR.w, band = aR.z; vec3 o = position; if (band < 4.5) {
        float turn = y * 0.42 - nT * 0.55 + band * 1.571 + 0.35 * sin(y * 0.23 + nT * 0.31), wide = aS.y * (1.05 - 0.42 * smoothstep(0.0, 0.55, k) + 1.25 * pow(k, 5.0)) * (1.0 + 0.10 * sin(y * 0.9 - nT * 1.7 + band)); float a = turn + (aR.x - 0.5) * (band < 3.5 ? 1.45 : 6.2832), r = wide * (band < 3.5 ? 0.62 + 0.30 * sin(aR.x * 3.1416) : 0.34);
        o.xz += vec2(cos(a), sin(a)) * r + vec2(sin(y * 0.21 + nT * 0.4), cos(y * 0.17 + nT * 0.33)) * 0.22 * smoothstep(0.0, 3.0, y); } transformed = o; }`, normal: 'objectNormal = vec3(0.0, 1.0, 0.0);',
    fragHead: 'varying vec4 nR; varying vec2 nS;', colour: `
    { float y = nR.y, k = y / nR.w, band = nR.z, u = nR.x; float t = nT; vec3 c; float al;
      if (band > 4.5) { float r = u, n = texture2D(nNoise, vec2(nS.x * 0.7, r * 0.6 + t * 0.25)).r, m = texture2D(nNoise, vec2(nS.x * 1.9 + 0.3, r * 1.1 + t * 0.4)).b; al = smoothstep(0.42, 0.62, n * 0.6 + m * 0.5) * smoothstep(1.0, 0.45, r) * smoothstep(0.10, 0.35, r); c = vec3(0.95, 0.99, 1.0); if (al < 0.02) discard; }
      else { float s1 = texture2D(nNoise, vec2(u * 0.35 + band * 0.31, y * 0.055 - t * 0.16)).r, s2 = texture2D(nNoise, vec2(u * 0.9 + band * 0.17, y * 0.11 - t * 0.30)).b, edge = 1.0 - abs(u * 2.0 - 1.0), side = smoothstep(0.0, 0.22, edge + (s2 - 0.5) * 0.25);
        vec3 v = normalize(cameraPosition - nP); c = mix(${lin('#3FB9C9')}, ${lin('#A9E9EC')}, smoothstep(0.35, 0.62, s1)); c = mix(c, ${lin('#C9B4F2')}, smoothstep(0.42, 0.70, texture2D(nNoise, vec2(u * 0.2 + band * 0.4, y * 0.03 - t * 0.07)).g) * 0.75); float white = max(smoothstep(0.60, 0.72, s1 * 0.55 + s2 * 0.5), smoothstep(0.24, 0.05, edge) * 0.7) ; c = mix(c, vec3(0.97, 1.0, 1.0), white);
        al = side * mix(band < 3.5 ? 0.44 : 0.20, 0.95, white) * (1.0 - smoothstep(0.80, 1.0, k + (s2 - 0.5) * 0.35)) * smoothstep(-0.1, 0.5, y); al *= mix(0.12, 1.0, smoothstep(5.6, 8.6, distance(cameraPosition, nP))); /* who rides up sees herself */ if (al < 0.02) discard; }
      diffuseColor = vec4(c, al); }`, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.22;' });
  function rising(C) {
    const list = [...C.falls.filter(f => f.up).map(f => ({ x: f.x, z: f.z, y: f.y - f.drop, h: f.drop, r: f.w / 2 })), ...(C.wonders || []).filter(w => w.kind === 'upfall').map(w => ({ x: w.x, y: w.y, z: w.z, h: (w.y1 ?? w.y + 20) - w.y, r: w.r || 1.6 }))]; const pos = [], nor = [], aR = [], aS = [], idx = [], A = [], B = [], R = dice(61), runs = [];
    for (const f of list) { const a0 = idx.length; const rows = Math.round(f.h * 1.6), cols = T.blades ? 6 : 4;
      for (let b = 0; b < 5; b++) { const o = pos.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { pos.push(f.x, f.y + j / rows * f.h, f.z); nor.push(0, 1, 0); aR.push(i / cols, j / rows * f.h, b, f.h); aS.push(0, f.r); } for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = o + j * (cols + 1) + i; idx.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1); } }
      const o = pos.length / 3, S = 28; for (let j = 0; j <= 3; j++) for (let i = 0; i <= S; i++) { const a = i / S * TAU, r = f.r * (0.2 + 1.9 * j / 3); pos.push(f.x + Math.cos(a) * r, f.y + 0.10 + 0.10 * (1 - j / 3), f.z + Math.sin(a) * r); nor.push(0, 1, 0); aR.push(j / 3, 0, 5, f.h); aS.push(i / S * 6, f.r); } for (let j = 0; j < 3; j++) for (let i = 0; i < S; i++) { const a = o + j * (S + 1) + i; idx.push(a, a + 1, a + S + 1, a + 1, a + S + 2, a + S + 1); }
      for (let i = 0; i < 14; i++) { const a = R() * TAU, r = f.r * (0.4 + 0.9 * R()); A.push(f.x + Math.cos(a) * r, f.y + 0.2, f.z + Math.sin(a) * r, 1.6 + R() * 1.6); B.push(R(), 0.28 + R() * 0.2, 1.6 + R() * 2.2, R()); } A.push(f.x, f.y + f.h * 0.93, f.z, 5); B.push(0.3, 0.3, 1.5, 0.2); runs.push([a0, idx.length]); }
    if (idx.length) { strew(upMat(), { pos, nor, idx }, { aR: [aR, 4], aS: [aS, 2] }, { name: 'up', order: 3, runs }); mists(A, B, 'mist_up'); }
    // the rainbow stands in the spray of the falls, always across from you; after rain a big one far away
    const a = C.rainbow || (C.areas || []).find(q => q.key === 'falls'), low = a && C.water.filter(v => Math.hypot(v.x - a.x, v.z - a.z) < 30).sort((p, q) => p.y - q.y)[0]; if (!a) return; const S = T.blades ? 40 : 26, P = [], I = [], Q = [], O = []; [[low?.x ?? a.x, (low?.y ?? a.y) - 2, low?.z ?? a.z, 13], [0, -40, 0, 300]].forEach(([x, y, z, r], k) => { const o = P.length / 3; for (let i = 0; i <= S; i++) for (const v of [0, 1]) { P.push(x, y, z); Q.push(i / S * Math.PI, v, r, k); O.push(x, y, z); } for (let i = 0; i < S; i++) { const b = o + i * 2; I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } });
    const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I); bow = new THREE.Mesh(g, bowMat()); bow.frustumCulled = false; bow.matrixAutoUpdate = false; bow.renderOrder = 5; bow.name = 'rainbow'; bow.visible = false; group.add(bow);
  }
  let bow = null; const bowK = { value: new THREE.Vector2(0, 0) }; // how strong they are: by the falls, after rain
  const bowMat = () => { if (made.has('bow')) return made.get('bow'); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { bowK, sun: N.nSun, me: N.nMe }, vertexShader: `attribute vec4 aQ; uniform vec2 bowK; uniform vec3 sun, me; varying float v, k; void main() { vec3 c = position, f; if (aQ.w > 0.5) { f = normalize(vec3(sun.x, 0.0, sun.z)); c = cameraPosition - f * 480.0; c.y = -60.0; } else f = normalize(vec3(cameraPosition.x - c.x, 0.0, cameraPosition.z - c.z));
        float r = aQ.z * (1.0 - 0.115 * aQ.y); vec3 p = c + vec3(f.z, 0.0, -f.x) * cos(aQ.x) * r + vec3(0.0, sin(aQ.x) * r, 0.0); v = aQ.y; float d = distance(cameraPosition.xz, c.xz); k = (aQ.w > 0.5 ? bowK.y : bowK.x * smoothstep(9.0, 20.0, d) * (1.0 - smoothstep(60.0, 110.0, d))) * smoothstep(0.02, 0.5, sin(aQ.x)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `varying float v, k; void main() { if (k < 0.004) discard; float h = (v - 0.12) / 0.76; vec3 c = clamp(vec3(1.0 - 2.4 * abs(h - 0.12) * step(0.12, h) + 0.5 * smoothstep(0.80, 1.0, h), 1.05 - 2.6 * abs(h - 0.46), 1.0 - 2.7 * abs(h - 0.78)), 0.0, 1.0); gl_FragColor = vec4((c * 0.85 + 0.10) * smoothstep(0.0, 0.22, v) * smoothstep(1.0, 0.80, v) * k, 1.0);\n#include <colorspace_fragment>\n}` }); made.set('bow', m); return m; };
  // What hangs in the air round you, of every area its own: fireflies, seeds, steam, dust of crystal, ink; and the rain. One mesh; what is not there costs nothing.
  // aB: [three dice, kind]; nAir: how much of each there is now. Drawn so that light things add and dark things cover
  const AIRS = { fire: 0, petal: 1, seed: 2, steam: 3, dust: 4, ink: 5, rain: 6 };
  function airMat() { if (made.has('air')) return made.get('air'); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { nNoise: N.nNoise, nT: N.nT, nMe: N.nMe, nWay: N.nWay, nWind: N.nWind, nAir: N.nAir, nNight: N.nNight, nSkyLow: N.nSkyLow, fog: U.fogCol, lit: U.sunCol },
      vertexShader: `attribute vec4 aB; uniform float nT, nNight, nAir[8]; uniform vec3 nMe, nWay, nWind; varying vec3 q; varying float kind, k; varying vec2 dice; varying float lift;
        void main() { int n = int(aB.w + 0.5); kind = aB.w; float have = nAir[n], on = smoothstep(0.0, 0.12, have - fract(aB.x * 9.17 + aB.y * 3.3) * 0.92); q = vec3(position.xy * 2.0, 0.0); dice = aB.xy; k = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (on < 0.01) return;
          vec2 w = normalize(nWind.xy + 0.0001); vec3 box = vec3(30.0, 7.0, 30.0), go = vec3(0.0), c = nMe + vec3(nWay.x * 9.0, 2.6, nWay.z * 9.0); vec2 size = vec2(0.1); float t = nT, a = aB.x * 6.283, b = aB.y * 6.283;
          if (n == 0) { box.y = 4.4; c.y -= 0.9; go = vec3(sin(t * 0.31 + a) * 1.5 + sin(t * 0.83 + b) * 0.5, sin(t * 0.47 + b) * 0.7, cos(t * 0.27 + b) * 1.5 + cos(t * 0.71 + a) * 0.5); size = vec2(0.17); }
          else if (n == 2) { go = vec3(w.x * 1.1 * t, 0.10 * t + 0.25 * sin(t * 0.8 + a), w.y * 1.1 * t) * (0.7 + 0.6 * aB.z) * (0.5 + 0.5 * nWind.z); size = vec2(0.075 + 0.03 * aB.z); }
          else if (n == 3) { box = vec3(34.0, 3.2, 34.0); c.y -= 1.6; go = vec3(w.x * 0.35 * t, 0.05 * t, w.y * 0.35 * t); size = vec2(3.2 + 2.6 * aB.z, 1.5 + aB.z); }
          else if (n == 4) { go = vec3(w.x * 0.5 * t, 0.16 * t, w.y * 0.5 * t) + 0.3 * vec3(sin(t * 0.5 + a), 0.0, cos(t * 0.4 + b)); size = vec2(0.09 + 0.07 * aB.z); }
          else if (n == 5) { box = vec3(32.0, 6.0, 32.0); c.y += 0.6; go = vec3(w.x * 0.45 * t, 0.12 * sin(t * 0.4 + a), w.y * 0.45 * t); size = vec2(1.9 + 1.6 * aB.z, 0.8 + 0.5 * aB.z); }
          else if (n == 6) { box = vec3(18.0, 9.0, 18.0); c = nMe + vec3(nWay.x * 4.0, 3.6, nWay.z * 4.0); go = vec3(w.x * 2.2 * nWind.z, -10.5, w.y * 2.2 * nWind.z) * t * (0.85 + 0.3 * aB.z); size = vec2(0.011, 0.30); }
          vec3 p = aB.xyz * box + go; p = mod(p - c + box * 0.5, box) - box * 0.5 + c; vec3 e = abs(p - c) / box * 2.0; float d = distance(cameraPosition, p); k = on * (1.0 - smoothstep(0.75, 1.0, max(e.x, max(e.y * 0.98, e.z)))) * smoothstep(n == 3 || n == 5 ? 2.5 : 0.8, n == 3 || n == 5 ? 6.0 : 2.0, d);
          vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); if (n == 6) { u = normalize(vec3(w.x * 2.2 * nWind.z, -10.5, w.y * 2.2 * nWind.z)); r = normalize(cross(u, p - cameraPosition)); } else if (n == 5) { float s = 0.25 * sin(t * 0.2 + a); vec3 r2 = r * cos(s) + u * sin(s); u = u * cos(s) - r * sin(s); r = r2; }
          if (n == 0) k *= smoothstep(-0.25, 0.5, sin(t * (0.9 + aB.z) + a * 3.0)); if (n == 4) k *= 0.35 + 0.65 * pow(max(0.0, sin(t * (1.2 + aB.z) + a * 5.0)), 3.0); if (n < 5 && n != 3) size = max(size, vec2(d * 0.0042)); p += r * position.x * 2.0 * size.x + u * position.y * 2.0 * size.y; lift = p.y - nMe.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D nNoise; uniform float nT, nNight; uniform vec3 nSkyLow, fog, lit; varying vec3 q; varying float kind, k; varying vec2 dice; varying float lift;
        void main() { if (k < 0.004) discard; int n = int(kind + 0.5); float r = length(q.xy), a = 0.0, add = 0.0; vec3 c = vec3(1.0);
          if (n == 0) { a = pow(max(0.0, 1.0 - r), 2.4) * 0.8 + smoothstep(0.24, 0.12, r); c = mix(vec3(1.0, 0.80, 0.30), vec3(0.72, 1.0, 0.46), step(0.72, dice.x)); c = mix(c, vec3(1.0, 0.98, 0.8), smoothstep(0.2, 0.05, r)); add = 1.0; }
          else if (n == 2) { float g = atan(q.y, q.x); a = smoothstep(0.96, 0.6, r) * (0.30 + 0.70 * smoothstep(0.55, 0.95, abs(cos(g * 5.0)))) * step(0.0, q.y + 0.35) + smoothstep(0.10, 0.03, length(vec2(q.x, (q.y + 0.55) * 0.35))); a = min(a, 1.0) * 0.85; c = vec3(1.0, 0.99, 0.95) * mix(1.0, 0.22, nNight); }
          else if (n == 3) { float v = texture2D(nNoise, q.xy * vec2(0.20, 0.13) + dice + vec2(nT * 0.012, -nT * 0.02)).r; a = smoothstep(1.0, 0.1, r + (v - 0.5) * 0.9) * smoothstep(1.0, 0.62, r) * smoothstep(0.05, 1.3, lift) * 0.34; /* thin at the ground: else it ends in a straight line on the grass */ c = mix(fog, nSkyLow, 0.35) * 1.05 + lit * 0.06; }
          else if (n == 4) { vec2 s = abs(q.xy); a = max(smoothstep(0.10, 0.0, s.x * (0.5 + s.y * 1.5)) * smoothstep(1.0, 0.1, s.y), smoothstep(0.10, 0.0, s.y * (0.5 + s.x * 1.5)) * smoothstep(1.0, 0.1, s.x)) + smoothstep(0.35, 0.0, r) * 0.7; c = dice.y < 0.4 ? vec3(0.80, 0.66, 1.0) : dice.y < 0.75 ? vec3(0.58, 0.96, 0.98) : vec3(1.0, 0.98, 0.9); add = 0.7; }
          else if (n == 5) { float w1 = 0.38 * sin(q.x * 2.6 + dice.x * 6.0 + nT * 0.25) * (0.4 + 0.6 * smoothstep(-1.0, 0.6, q.x)), v = texture2D(nNoise, vec2(q.x * 0.35 + dice.x * 3.0, q.y * 0.9 + dice.y)).b, th = 0.20 * (1.0 - q.x * q.x) * (0.55 + 0.45 * sin(q.x * 1.7 + dice.y * 5.0)); float e = abs(q.y - w1); a = smoothstep(th, th * 0.35, e) * smoothstep(0.32, 0.55, v + 0.25 * (1.0 - e / max(th, 0.01))) * smoothstep(1.0, 0.75, abs(q.x)); a = max(a, smoothstep(0.022, 0.0, abs(q.y - w1 * 1.35 - 0.10 * sin(q.x * 4.0))) * 0.55 * smoothstep(0.95, 0.4, abs(q.x))); c = mix(vec3(0.02, 0.03, 0.06), vec3(0.16, 0.21, 0.36), v); a *= 0.62; }
          else { a = smoothstep(1.0, 0.2, abs(q.x)) * smoothstep(1.0, 0.2, abs(q.y)) * 0.34; c = nSkyLow * 0.5 + 0.45 * mix(1.0, 0.24, nNight); }
          a *= k; gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - add)); }` }); m.name = 'nature:air'; made.set('air', m); return m; }
  function aloft() { // the kinds lie one after the other, so only what may be seen is ever drawn
    const n = T.air / 50, MANY = { fire: 44, seed: 30, steam: 16, dust: 40, ink: 12, rain: 260 }, R = dice(303), B = []; for (const k in MANY) for (let i = 0; i < MANY[k] * n; i++) B.push(R(), R(), R(), AIRS[k]);
    const g = own(new THREE.InstancedBufferGeometry()), q = new THREE.PlaneGeometry(1, 1); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = B.length / 4; g.userData = { dry: B.length / 4 - Math.ceil(MANY.rain * n), all: B.length / 4 }; const m = new THREE.Mesh(g, airMat()); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 6; m.name = 'air'; group.add(m); air = m;
  }
  let fliers = null, air = null, leaves = null, motes = 1, wetness = 0;
  function openAir(dt) { // once a picture
    const a = look.air, v = N.nAir.value; if (!a) return; let sum = 0; for (const k in AIRS) { v[AIRS[k]] = k === 'rain' ? N.nRain.value : a[k] || 0; if (k !== 'petal') sum += v[AIRS[k]]; } if (air) { air.visible = sum > 0.01; air.geometry.instanceCount = v[6] > 0.01 ? air.geometry.userData.all : Math.ceil(air.geometry.userData.dry * motes); }
    const rain = N.nRain.value, night = N.nNight.value; if (rain > 0.5) wetness = 1; else if (rain < 0.35) wetness = Math.max(0, wetness - dt / 100); // the far rainbow stays a minute and a half
    bowK.value.set(0.42 * (1 - night) * (1 - rain) * (1 - 0.6 * (look.weather?.mist || 0)), 0.34 * (1 - night) * Math.min(1, wetness * 2.2) * smooth(0.45, 0.1, rain)); if (bow) { const p = bow.geometry.attributes.position.array, d = Math.hypot(p[0] - eye.x, p[2] - eye.z); bow.visible = bowK.value.y > 0.004 || bowK.value.x > 0.004 && d > 9 && d < 110; bow.userData.far = bowK.value.y > 0.004; } // SPEED: beyond 110 m the near one is nothing (see k in bowMat)
  }
  // Butterflies that dance over the flowers, and a few white birds far away. aA: middle and how wide they fly, aB: [dice, size, how fast, bird]
  const wing = () => dress('wing', { color: '#ffffff', vertexColors: true, kind: 'plain', side: THREE.DoubleSide }, { head: 'attribute vec4 aA, aB; varying vec3 nC;', normal: 'objectNormal = vec3(0.0, 1.0, 0.0);', vertex: `
    { float t = nT * aB.z + aB.x * 60.0, bird = aB.w; vec3 c = aA.xyz + mix(vec3(sin(t) + 0.4 * sin(t * 2.7), 0.35 * sin(t * 1.9) + 0.25 * sin(t * 4.3), cos(t * 0.8) + 0.4 * cos(t * 2.3)), vec3(sin(t), 0.06 * sin(t * 3.0), cos(t)), bird) * aA.w; if (bird > 0.5) c.z += nMe.z * (1.0 - nOpen);
      float f = bird > 0.5 ? sin(nT * 5.0 + aB.x * 40.0) * 0.45 * smoothstep(-0.2, 0.6, sin(nT * 0.7 + aB.x * 30.0)) + 0.12 : sin(nT * 17.0 + aB.x * 40.0) * 1.0 + 0.35, a = -t + (bird > 0.5 ? 0.0 : 1.2); vec3 q = position; q = vec3(q.x * cos(f), abs(q.x) * sin(f) + q.y, q.z); q = vec3(cos(a) * q.x + sin(a) * q.z, q.y, cos(a) * q.z - sin(a) * q.x) * aB.y; transformed = c + q;
      nC = mix(mix(vec3(1.0, 0.86, 0.35), vec3(0.60, 0.86, 1.0), step(0.5, fract(aB.x * 7.0))), vec3(1.0, 0.99, 0.96), bird); }`, fragHead: 'varying vec3 nC;', colour: 'diffuseColor.rgb *= nC;', glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.18;' });
  function wings(C, lands, map) {
    const R = dice(C.seed + 40), A = [], B = [], spots = cells.filter(c => c.name === 'flowers'); for (let i = 0; i < Math.min(spots.length, 26) * T.wild; i++) { const c = spots[Math.floor(R() * spots.length)]; A.push((c.x0 + c.x1) / 2, c.y + 0.75 + R() * 0.5, (c.z0 + c.z1) / 2, 0.8 + R() * 0.9); B.push(R(), 0.10 + R() * 0.04, 0.55 + R() * 0.4, 0); }
    for (let i = 0; i < 9 * T.wild; i++) { if (C.open) { const a = (i + R() * 0.7) / (9 * T.wild) * TAU, r = 60 + R() * 60; A.push(Math.sin(a) * r, 16 + R() * 16, Math.cos(a) * r, 12 + R() * 9); } else A.push(-34 + R() * 9 + (i % 2) * 58, 9 + R() * 12, -70 - R() * 40, 12 + R() * 9); B.push(R() * 0.3, 0.85 + R() * 0.3, 0.13 + R() * 0.03, 1); }
    // two wings of two triangles each: broad in front, a small one behind
    const pos = [], col = [], idx = []; for (const m of [-1, 1]) { const b = pos.length / 3; for (const [x, z, c] of [[0, -0.18, 0.5], [1, -0.55, 1], [0.92, 0.02, 0.9], [0, 0.12, 0.5], [0.62, 0.55, 0.85]]) { pos.push(m * x, 0, z); col.push(c, c, c); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 3, b + 2, b + 4); }
    const g = own(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = A.length / 4;
    const m = new THREE.Mesh(g, wing()); m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = 'wings'; group.add(m); void lands; void map;
    fliers = { m, l: C.open ? Array.from({ length: A.length / 4 }, (_, i) => [A[i * 4], A[i * 4 + 1], A[i * 4 + 2], A[i * 4 + 3] * 1.5 + 1.2]) : null }; // the ball each of them stays in (see wing()); in a straight land the birds go along with you: always drawn
  }

  // ---------------------------------------------------------------- trees, rocks and the rest
  // Near you: a herd, one kind of thing drawn in one go. Further away: the light models of everything in a bundle as one mesh.
  const ROCKS = { rock_a: 1, rock_b: 1, rock_c: 1, islet_far: 1 }, LOD = { bush: 0.45, heath: 0.4, reeds: 0.6, rock_c: 0.6, lotus_small: 1.4 }, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  function flock(C, more) {
    const by = {}; for (const [name, ...m] of more) (by[name] ||= []).push(m); for (const d of C.decor) if (d.name !== 'flowers' && NATURE.includes(d.name)) (by[d.name] ||= []).push([d.x, d.y, d.z, d.yaw || 0, d.s || 1, d.s || 1, d.s || 1]);
    for (const s of C.solids) if (NATURE.includes(s.look)) { const b = SIZE[s.look] || [1, 1, 1], hx = s.r || s.hx, hz = s.r || s.hz; (by[s.look] ||= []).push([s.x, s.y - s.h, s.z, s.yaw || 0, hx / b[0], s.h / b[1], hz / b[2]]); }
    for (const name in by) for (const part of ['', '_leaf']) { const near = model[name + part], far = model[name + part + '_lo'], isle_ = name === 'islet_far'; if (!near) continue; near.boundingSphere || near.computeBoundingSphere();
      const n = by[name].length, R = dice(name.length * 7 + n), r0 = near.boundingSphere, stone = ROCKS[name] && !part, lod = isle_ ? 1e9 : T.lod * (LOD[name] || 1), items = by[name].map(([x, y, z, yaw, a, b, c]) => { _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(_up, yaw), _s.set(a, b, c)); const o = r0.center.clone().applyMatrix4(_m), k = 0.93 + R() * 0.14, w = (R() - 0.5) * 0.10; return { m: _m.clone().elements, x: o.x, y: o.y, z: o.z, r: r0.radius * Math.max(a, b, c), c: [k + w, k, k - w], at: 0 }; });
      const m = new THREE.InstancedMesh(near, isle_ && stone ? isle() : stone ? rock() : leaf(), n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.frustumCulled = false; m.castShadow = T.shade > 0 && !isle_ && !part; m.receiveShadow = !!stone; // a crown is shaded by its shape, not by its own ragged shadow
      if (!stone && m.castShadow) m.customDepthMaterial = leafDepth(); m.matrixAutoUpdate = false; m.name = name + part; group.add(m); trash.push({ dispose: () => m.dispose() }); for (const o of items) o.at = 1; fill(m, items); m.count = Math.min(1, n);
      // on a phone the light tree throws the shadow of the full one (look.js: shades); both stand at the same places
      let shade = null; if (far && m.castShadow && !T.fine) { shade = new THREE.InstancedMesh(far, m.material, 1); shade.instanceMatrix = m.instanceMatrix; shade.instanceColor = m.instanceColor; shade.customDepthMaterial = m.customDepthMaterial; shade.castShadow = true; shade.receiveShadow = m.receiveShadow; shade.visible = shade.frustumCulled = shade.matrixAutoUpdate = false; shade.name = m.name; shade.count = 0; group.add(shade); look.shades?.add(shade); m.castShadow = false; }
      herds.push({ items, near: m, shade, sum: -1, lod, k: LOD[name] || 1, cast: m.castShadow || !!shade }); if (far && bundles.length) for (const o of items) { let b = bundles[0], best = 1e9; for (const q of bundles) { const d = Math.max(q.z0 - o.z, 0, o.z - q.z1); if (d < best) { best = d; b = q; } } bake(b, stone ? (name === 'rock_c' ? 'pebble' : 'stone') : LOD[name] || part ? 'small' : 'plant', far, o, lod + o.r); } }
  }
  // leaves that fell: under the yellow and the red trees, on the grass and on the path
  function litter(C, map) {
    const R = dice(501); for (const d of C.decor) { const k = d.name === 'tree_gold' ? 0 : d.name === 'tree_maple' ? 3 : -1; if (k < 0) continue; const n = Math.round(34 * T.wild), s0 = map.landAt(d.x, d.z, d.y); if (!s0) continue; const pos = [], nor = [], uv = [], col = [], sway = [], card = [], idx = [], [u0, v0, cw, ch] = CELL.single;
      for (let i = 0; i < n; i++) { const a = R() * TAU, r = (0.5 + 3.4 * Math.sqrt(R())) * (d.s || 1), x = d.x + Math.cos(a) * r + 0.5, z = d.z + Math.sin(a) * r; if (s0.sd(x, z) > -0.2 || map.wet(x, z) < 0.1 || map.thing(x, z) < 0) continue; const y = s0.top(x, z) + (map.path(x, z) < 0 ? 0.055 : 0.13 + R() * 0.07), b = pos.length / 3, t = R() * TAU, w = 0.07 + R() * 0.045, c = Math.cos(t) * w, q = Math.sin(t) * w, h = (R() - 0.5) * 0.05, g = (R() - 0.5) * 0.05, tone = 0.85 + R() * 0.25;
        for (const [i2, j2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + c * i2 - q * j2, y + h * i2 + g * j2, z + q * i2 + c * j2); nor.push(0, 1, 0); uv.push(u0 + cw * (k % 2 + (i2 + 1) / 2), v0 + ch * ((k > 1 ? 0 : 1) + (j2 + 1) / 2)); col.push(tone, tone, tone); sway.push(0); card.push(0, 0); } idx.push(b, b + 2, b + 1, b, b + 3, b + 2); }
      if (idx.length) add(s2b.get(s0), 'fringe', pos, nor, idx, { uv, color: col, _sway: sway, _card: card }); }
  }
  // one light model into the mesh of its bundle
  function bake(b, kind, g, o, w) {
    const A = g.attributes, n = A.position.count, pos = [], nor = [], col = [], uv = [], card = [], sway = [], aO = [], s = Math.hypot(o.m[0], o.m[1], o.m[2]); _m.fromArray(o.m);
    for (let i = 0; i < n; i++) { _p.fromBufferAttribute(A.position, i).applyMatrix4(_m); pos.push(_p.x, _p.y, _p.z); _p.fromBufferAttribute(A.normal, i).transformDirection(_m); nor.push(_p.x, _p.y, _p.z); const dye = A.color.getZ(i), top = A._card ? 1.55 : 9, c3 = [0, 1, 2].map(k => Math.min(top, A.color.getComponent(i, k) * o.c[k] * 1.594)); if (dye > 5) { c3[2] = 9; if (dye > 15) c3[0] = 9; } col.push(...c3); /* the far form keeps bytes: full blue is blossom, full blue and red heather */ aO.push(o.x, o.y, o.z, w); if (A._card) { uv.push(A.uv.getX(i), A.uv.getY(i)); card.push(A._card.getX(i) * s, A._card.getY(i) * s); sway.push(A._sway.getX(i)); } }
    add(b, kind, pos, nor, g.index.array, g.attributes.uv && g.attributes._card ? { color: col, uv, _card: card, _sway: sway, aO } : { color: col, aO });
  }
  // who is near and in view; only when that changes something goes to the graphics card
  const eye = new THREE.Vector3(), cone = new THREE.Frustum(), ball = new THREE.Sphere(), pv = new THREE.Matrix4();
  function muster() {
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); cone.setFromProjectionMatrix(pv);
    for (const h of herds) { let n = 0, sum = 0; const { near, items } = h;
      for (let i = 0; i < items.length; i++) { const o = items[i]; ball.center.set(o.x, o.y, o.z); ball.radius = o.r + (h.dark ? 7 : 1); o.at = hypot(o.x - eye.x, o.y - eye.y, o.z - eye.z) - o.r < h.lod && cone.intersectsSphere(ball) ? 1 : 0; if (o.at) { n++; sum = (sum * 31 + i + 1) | 0; } }
      if (sum !== h.sum) { h.sum = sum; fill(near, items); near.count = n; near.visible = n > 0; } if (h.shade) h.shade.count = h.dark ? near.count : 0; }
  }
  function fill(mesh, items) { let n = 0; const M = mesh.instanceMatrix.array, K = mesh.instanceColor.array; for (let i = 0; i < items.length; i++) { const o = items[i]; if (!o.at) continue; for (let j = 0; j < 16; j++) M[n * 16 + j] = o.m[j]; K[n * 3] = o.c[0]; K[n * 3 + 1] = o.c[1]; K[n * 3 + 2] = o.c[2]; n++; } mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true; }

  // ---------------------------------------------------------------- the outside
  function clear() { look.shades?.clear(); group?.removeFromParent(); group = null; isles = []; tiles = new Map(); fields = []; sown = new Map(); parts = []; cells = []; meadows = []; herds = []; bundles = []; s2b.clear(); rough.clear(); bow = air = leaves = null; for (const x of trash) x.dispose(); trash.length = 0; done = false; N.nPaint.value = flat0; }
    return {
    build(...a) { for (const _ of this.making(...a)); },
    // the same in pieces: after every yield (0..1: how much of it stands) something else may have its turn, so it can be made while the rest is still on its way (world.js)
    *making(C, into, { sizes = {} } = {}) {
      clear(); T = TIER[tierName()]; group = new THREE.Group(); group.name = 'nature'; group.userData.nature = true; into.add(group); live = ''; N.nFar.value.set(T.far * 0.3, T.far);
      const lands = C.solids.filter(s => s.kind === 'land' && !s.bare /* draws itself: the cinder road */), loops = new Map(); N.nOpen.value = C.open ? 1 : 0; N.nMoss.value = C.moss ?? 1; N.nCrag.value.set(C.crag?.x ?? 1e9, C.crag?.y ?? 0); hides = C.hides || null; /* a dark mountain says moss: 0 */ N.nTone.value = flat0; if (C.big) for (const s of lands) if (Math.max(s.x1 - s.x0, s.z1 - s.z0) > 40) s.vast ??= true; /* on a big land every wide piece is drawn by tiles, unless it says vast: false */ bundles = gather(lands, C.open); for (const s of lands) { loops.set(s, island(s, lands)); yield 0.45 * loops.size / lands.length; } const map = chart(C, lands, sizes); yield 0.6; paving(C, lands, map); yield 0.62; sow(C, lands, map); yield 0.82; pools(C); falls(C, lands); yield 0.85; flock(C, wild(C, lands, loops, map)); litter(C, map); yield 0.9; if (C.open) { bundles = split(bundles[0]); tones(C); yield 0.94; } for (const b of bundles) lay(b, C.open); s2b.clear(); /* what everything was made from: on a big land that is 31 MB nobody needs any more */ if (C.open) { rising(C); aloft(C); } settle(); paint(); breeze(); wings(C, lands, map);
      // the camera tells itself who it is: the leaves on the wind are always drawn, they pass it on
      group.children.find(o => o.name === 'drift').onBeforeRender = (r, sc, c) => { if (c.isPerspectiveCamera) cam = c; };
    },
    update(t, dt, me) {
      N.nT.value = t; if (me) N.nMe.value.set(me.x, me.y, me.z); const c = look.camera || cam; if (!c) return; cam = c; eye.setFromMatrixPosition(c.matrixWorld);
      // the picture quality may change while you play: less grass and nearer, without building again
      const name = tierName(); if (name !== live) { live = name; paint(); const L = TIER[name]; far = L.far; lod = L.lod; share = Math.min(1, L.grass / T.grass); fine = T.blades && L.blades; N.nFar.value.set(far * 0.3, far); N.nLod.value = Math.min(1, lod / T.lod); for (const h of herds) { h.dark = h.cast && L.shade > 0; h.near.castShadow = h.dark && !(h.shade && look.shades); h.sum = -1; if (h.lod < 1e8) h.lod = Math.min(T.lod, lod) * h.k; } }
      const fight = clamp((N.nWide.value.x - 1) / 0.4, 0, 1), reach = far * rests * (guest?.meadow || 1) * (1 + .27 * further), fn = reach * 0.3, dozen = reach * (0.36 - 0.16 * fight); if (N.nFar.value.y !== reach) N.nFar.value.set(fn, reach); for (const q of cells) { const dx = Math.max(q.x0 - eye.x, 0, eye.x - q.x1), dz = Math.max(q.z0 - eye.z, 0, eye.z - q.z1), d = hypot(dx, dz, Math.max(q.y0 - eye.y, 0, eye.y - q.y1)) /* also far below you, as the blades themselves do */, k = clamp((reach - d) / (reach - fn), 0, 1) * (hush > 1 ? 0.75 : 1.16 - 0.30 * fight), up = eye.y - q.y; q.d = d; q.on = k > (q.grass ? 0 : 0.75); const step = Math.max(4, q.n >> 4); q.count = Math.max(1, Math.min(q.n, Math.ceil(q.n * k * share / step) * step)); // in steps: else the row is written again at every pace
        { const light = fine && hush <= 1 && d * d + up * up < 7 ? 0 : d > (q.grass ? dozen : dozen / 2) ? 2 : 1; q.light = light; } }
      for (const b of bundles) { const d = hypot(Math.max(b.x0 - eye.x, 0, eye.x - b.x1), Math.max(b.z0 - eye.z, 0, eye.z - b.z1)) / (lod * (TIER[live].soon || 1) * (1 - 0.45 * hush)); for (const s of b.show) s.q.on = d >= s.from && d < s.to; }
      for (const q of isles) { const d = hypot(Math.max(q.x0 - eye.x, 0, eye.x - q.x1), Math.max(q.z0 - eye.z, 0, eye.z - q.z1)); q.far = d > (q.far ? far * 1.2 : far * 1.3);
        // LIGHT, on the lightest setting: of a large isle you are on, what lies further than MIX has the simpler form too (its squares lie over each other for LAP metres, so there is never a gap); an isle beyond LAST has the simplest one
        q.last && (q.out = live === 'low' && d > (q.out ? LAST * .94 : LAST)); q.to = live === 'low' && !q.far && !q.vast ? MIX + LAP : 0; for (const s of q.show) { s.on = q.far && !q.out || q.to > 0; s.from = q.to ? MIX : 0; } if (q.last) for (const s of q.last) s.on = q.out; }
      for (const q of tiles.values()) { const d = hypot(Math.max(q.x0 - eye.x, 0, eye.x - q.x1), Math.max(q.z0 - eye.z, 0, eye.z - q.z1)); q.far = d > Math.max(30, far) * (q.far ? 1.2 : 1.3); const l = guest?.last || EDGE; q.last = d > (q.last ? l - 12 : l); }
      if (leaves) leaves.geometry.instanceCount = Math.ceil(leaves.geometry.attributes.aB.count * motes); muster(); if (N.nOpen.value) openAir(dt || 0);
    },
    // for the small games (echo/games/stage.js): this water, and one tree or stone of ours, to stand in a picture of their own
    get water() { return water(); }, kin: (name, lo) => ['', '_leaf'].map(p => ({ geometry: lo && model[name + p + '_lo'] || model[name + p], material: ROCKS[name] && !p ? rock() : leaf() })).filter(q => q.geometry),
    set motes(v) { motes = v; }, set rest(v) { rests = v; }, // SPEED: how much of the usual distance the grass keeps (quiet.js)
    set reach(v) { further = v; }, // REACH: 0..1, there is room to show the grass further (echo/reach.js)
    set hush(v) { hush = v; }, set hole(v) { N.nHole = v; }, // the round hole of the world
    set brawl(v) { N.nWide.value.set(1 + 0.4 * v, 0.75 + 0.25 * v); }, // PLAY: in a fight a crown before you is gone, and further round you; a quarter of every leaf was still a wall of dots
    // once a picture, with the lens as it is now: the squares you see
    cull(planes, every, dot = 0, walls = null) { if (fliers?.l) fliers.m.visible = every || fliers.l.some(b => inside(planes, b) && !walls?.(round(b))); if (cam) eye.setFromMatrixPosition(cam.matrixWorld); for (const m of meadows) m.cull(planes, every, walls); const past = guest ? b => !!walls?.(b) || guest.behind(eye, b) : walls /* walls(box): behind the walls of the room you are in */, veil = hides ? b => b.up !== undefined && over(b) || b.cone && gone(b) || !!past && past(b) : past; for (const f of fields) f.cull(planes, every, f.name === 'cliff' && guest?.above ? ALL : f.name === 'cliff' || f.name === 'fringe' ? below : null, veil, eye, dot); if (guest?.field.parent?.visible) guest.field.cull(planes, every, null, veil, eye, dot); },
    get fields() { return fields; },
    set guest(v) { guest = v; }, get guest() { return guest; }, // a mountain on the land (echo/peak_rock.js): its own Field, what stands behind it, and above: you stand on the land, so its outside edge is out of sight
    set below(b) { below = b; }, // the rock of the island you stand on: you never see it from there
    // after this build() may be called again: only the world that was standing is gone, not the paint
    dispose() { clear(); },
  };
}
const ALL = [-1e9, -1e9, -1e9, 1e9, 1e9, 1e9];
// where the pictures are in leaves.webp: [u, v, width, height] (v from below); see art/sky/nature.py
const CELL = { fringe: [[0, 0.25, 0.25, 0.25], [0.25, 0.25, 0.25, 0.25]], vine: [[0.5, 0.25, 0.25, 0.25]], single: [0.75, 0.25, 0.125, 0.125] };
// colours of flowers; how much ground a thing takes; the size of the rocks (half width, height, half depth)
const HEADS = [[255, 252, 244, 255], [255, 214, 70, 255], [255, 252, 244, 255], [255, 158, 178, 255]];
// the areas of the open world: how tall the grass is, how thin it stands, how many flowers more, and their colours
const FIELD = {
  any: { tall: 1, rich: 0 }, camp: { tall: 0.80, rich: 0.02, heads: [[255, 252, 244, 255], [255, 220, 90, 255], [255, 252, 244, 255]] },
  meadow: { tall: 1.06, rich: 0.13, heads: [[255, 252, 244, 255], [255, 126, 108, 255], [255, 222, 92, 255], [255, 150, 160, 255], [255, 246, 214, 255]] }, grove: { tall: 0.72, thin: 0.25, rich: 0.0, heads: [[150, 190, 255, 255], [196, 160, 255, 255], [214, 236, 255, 255]] },
  falls: { tall: 0.95, rich: 0.08, heads: [[255, 236, 246, 255], [196, 208, 255, 255], [255, 190, 212, 255], [255, 252, 244, 255]] }, ember: { tall: 1.12, rich: 0.04, heads: [[255, 150, 70, 255], [255, 206, 92, 255], [246, 96, 62, 255]] },
  bw_marsh: { tall: 1.2, rich: 0.1, heads: [[196, 208, 255, 255], [255, 252, 244, 255]] }, bw_village: { tall: 0.8, rich: 0.04, heads: [[255, 222, 92, 255], [255, 150, 70, 255]] }, bw_orchard: { tall: 0.95, rich: 0.1, heads: [[255, 190, 212, 255], [255, 236, 246, 255], [255, 158, 178, 255]] }, bw_grove: { tall: 0.8, thin: 0.25, rich: 0, heads: [[150, 190, 255, 255], [214, 236, 255, 255]] }, bw_bells: { tall: 0.7, thin: 0.3, rich: -0.02, heads: [[196, 160, 255, 255], [214, 176, 246, 255], [244, 240, 255, 255]] }, bw_shelf: { tall: 0.6, thin: 0.35, rich: -0.03, heads: [[244, 240, 255, 255]] }, // BELLWATER, by region
  crags: { tall: 0.60, thin: 0.35, rich: -0.03, heads: [[244, 240, 255, 255], [196, 176, 246, 255]] }, moon: { tall: 1.25, thin: 0.15, rich: 0.05, heads: [[240, 246, 255, 255], [214, 228, 255, 255]] }, resto: { tall: 0.62, thin: 0.3, rich: -0.02, heads: [[255, 252, 244, 255], [255, 222, 92, 255]] },
};
// the colour of the grass there, and how much of it: [colour, 0..1]
const TONE = { camp: ['#B4BC52', 0.35], meadow: ['#8DB653', 0.55], grove: ['#3F7A66', 0.86], falls: ['#7FB86A', 0.55], ember: ['#DDB256', 0.88], crags: ['#94A468', 0.70], moon: ['#93ABA4', 0.92], resto: ['#86B455', 0.6] };
const FOOT = { tree_blossom: 0.36, tree_elder: 0.34, tree_round: 0.34, tree_gold: 0.36, tree_maple: 0.32, bamboo: 0.5, bush: 0.55, rock_a: 1.1, rock_b: 0.9, rock_c: 0.55, reeds: 0.1 };
const SIZE = { rock_a: [1.5, 1.35, 1.2], rock_b: [1.0, 1.9, 0.9], rock_c: [0.8, 0.55, 0.65] };
