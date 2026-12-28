// CHEN'S GARDEN, the garden: terrace with parasols, the timber bar with the letters of light, the lounge with the pandas, the pond with
// koi, the lawn with trampoline, swing, slide, table tennis and basket, hedges, palms and strings of bulbs. Shapes: art/sky/resto_garden.py
// (assets/resto_garden.pack and .webp); where everything stands: places/resto_yard.js.
//
//   const g = createRestoGarden({ w, look, at })     it is empty at first; g.ready = the shapes are there
//   g.group                 metres of the site, stands at `at` by itself
//   g.update(dt, cam, night)   every picture; cam = the camera, night 0..1: the bulbs and the letters come on
//   g.inside(k)             0..1 how far you are in the house: then what you cannot see from there is not drawn
//   g.seats                 { id, table, room: 'garden', x, y, z, yaw } like SEATS of resto_plan.js: the terrace chairs and (soft: true, no table) the sofas
//   g.swings[i].set(angle)  radians, forward is plus; g.swings[i].at = where the seat hangs at rest, .top = the bar, .yaw
//   g.mat(depth)            metres the middle of the trampoline sinks (minus: it bulges)
//   g.koi (also g.fish)     .feed(x, z): they come to that place for a while; .shy(x, z): they dart away from it; .fish = [{ x, z, yaw }]
//   g.lights                places for look.lamps: { x, y, z, power } in metres of the site
//   g.fades                 boxes round one loose thing each (parasol, crown, pot, lamp): echo/fade.js lets them fade as a whole when they are in the way
// The shadow is thrown by a few boxes that lie at the end of the mesh `east`: they are only drawn into the shadow picture.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { KINDS } from '../places/resto_plan.js';
import { HEDGES, PAVILION, POND, PLAY, OUT_TABLES, SOFAS, LAMPS, TREES, BUSHES, POTS } from '../places/resto_yard.js';
import { picture, once, sheet, squeeze } from '../fetch.js';
import { breather } from './crowd_pack.js';
import { createChairs } from './garden_chairs.js';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), wrap = a => a - TAU * Math.round(a / TAU);
const place = (x, z, yaw, a, b) => [x + a * Math.cos(yaw) + b * Math.sin(yaw), z - a * Math.sin(yaw) + b * Math.cos(yaw)]; // a to the side, b ahead
const FAR = 58; // metres to the middle of the terrace: further away the simple shape is enough

// ------------------------------------------------------------ plain data: where you sit, what you bump into
export const SEATS = [...OUT_TABLES.flatMap(([t, x, z, turn, kind]) => KINDS[kind].seats.map(([a, b], i) => { const [sx, sz] = place(x, z, turn, a, b * 1.06); return { id: `${t}.${i}`, table: t, room: 'garden', x: sx, y: 0, z: sz, yaw: wrap(turn + (b > 0 ? Math.PI : 0)) }; })),
  ...SOFAS.flatMap(([x, z, yaw], n) => (n ? [-0.6, 0.6] : [-0.6, 0.05]).map((a, i) => { const [sx, sz] = place(x, z, yaw, a, 0.06); return { id: `sofa${n + 1}.${i}`, table: null, room: 'garden', soft: true, x: sx, y: 0, z: sz, yaw }; }))];
const box = (x0, z0, x1, z1, y, h = y) => ({ kind: 'box', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y, h }), cyl = (x, z, r, y, h = y) => ({ kind: 'cyl', x, z, r, y, h });
export const SOLIDS = (() => {
  const out = [], P = PAVILION, [bx0, bz0, bx1, bz1, bh] = P.bar, [lx0, , lx1, lz1, lh] = P.lounge, c = P.counter, T = PLAY.trampoline, S = PLAY.slide, W = PLAY.swing;
  for (const [a, b, d, e, h, leaf] of HEDGES) if (leaf === 'green') out.push(box(a, b, d, e, h));
  out.push(box(c[0] - 0.06, c[1], c[2] + 0.06, c[3], c[4]), box(P.back - 0.55, bz0, bx1, bz1, bh), box(bx0, bz0 - 0.06, bx1, bz0 + 0.08, bh), box(bx0, bz1 - 0.1, bx1, bz1 + 0.1, bh), box(lx0, lz1 - 0.12, lx1, lz1 + 0.1, lh), box(lx1 - 0.1, bz1, lx1 + 0.1, lz1, lh), box(P.planter[0], P.planter[1], P.planter[2], P.planter[3], P.planter[4]));
  out.push(box(bx0 - 0.4, bz0 - 0.2, bx1 + 0.2, bz1, bh + 0.1, 0.2), box(lx0 - 0.3, bz1, lx1 + 0.2, lz1 + 0.2, lh + 0.1, 0.2)); // the roofs
  for (const [x, z, yaw] of SOFAS) { const s = place(x, z, yaw, 0, 0.04), b = place(x, z, yaw, 0, -0.38); out.push({ kind: 'box', x: s[0], z: s[1], hx: 1.2, hz: 0.4, yaw, y: 0.44, h: 0.44 }, { kind: 'box', x: b[0], z: b[1], hx: 1.2, hz: 0.08, yaw, y: 0.86, h: 0.86 }); }
  { const [x, z, w, d, h] = P.table; out.push(box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h)); }
  out.push(box(...POND.box, POND.rail)); { const b = POND.bench; out.push(box(b[0], b[1], b[2], b[3], b[4])); }
  for (const [, x, z, turn, kind] of OUT_TABLES) out.push({ kind: 'box', x, z, hx: KINDS[kind].hx, hz: KINDS[kind].hz, yaw: turn, y: 0.76, h: 0.76 });
  for (const s of SEATS) if (!s.soft) out.push(cyl(s.x, s.z, 0.25, 0.46));
  for (const [x, z] of LAMPS) out.push(cyl(x, z, 0.1, 1));
  for (const [kind, x, z, h] of TREES) out.push(cyl(x, z, { palm: 0.16, round: 0.2, column: 0.7, conifer: 0.9, big: 0.3, poplar: 0.6 }[kind], h * 0.6));
  for (const [x, z, r] of BUSHES) out.push(cyl(x, z, r * 0.7, r * 1.4)); for (const [x, z, , s] of POTS) out.push(cyl(x, z, 0.2 * s, 0.9 * s));
  { const [x, z] = T.at; out.push({ ...cyl(x, z, T.r + 0.3, T.y, 0.12), name: 'trampoline' }); }
  { const [x, z, yaw] = S.at, up = place(x, z, yaw, 0, -0.23), mid = place(x, z, yaw, 0, 1.2), out_ = place(x, z, yaw, 0, 2.37); out.push({ kind: 'box', x: up[0], z: up[1], hx: 0.3, hz: 0.26, yaw, y: S.h, h: S.h }, { kind: 'box', x: mid[0], z: mid[1], hx: 0.28, hz: 0.6, yaw, y: 0.7, h: 0.7 }, { kind: 'box', x: out_[0], z: out_[1], hx: 0.28, hz: 0.4, yaw, y: 0.3, h: 0.3 }); }
  { const [x, z, yaw] = PLAY.pingpong.at; out.push({ kind: 'box', x, z, hx: 1.37, hz: 0.76, yaw, y: 0.76, h: 0.76 }); }
  { const [x, z, yaw] = PLAY.basket.at, p = place(x, z, yaw, 0, 0.03); out.push(cyl(p[0], p[1], 0.3, 2.7)); }
  { const [x, z, yaw] = W.at; for (const s of [-1, 1]) for (const b of [-1, 1]) { const p = place(x, z, yaw, s * (W.half + 0.86), b * 0.85); out.push(cyl(p[0], p[1], 0.09, 1.2)); } }
  return out;
})();
const LIGHTS = [[PAVILION.bar[0] - 0.4, 2.3, (PAVILION.bar[1] + PAVILION.bar[3]) / 2, 1.5], [(PAVILION.lounge[0] + PAVILION.lounge[2]) / 2, 2.4, (PAVILION.lounge[1] + PAVILION.lounge[3]) / 2, 1.2], ...OUT_TABLES.filter(t => t[5]).map(t => [t[1], 2.2, t[2], 0.9]), ...LAMPS.map(l => [l[0], 1.1, l[1], 0.5])].map(([x, y, z, power]) => ({ x, y, z, power }));
// what may fade when it is between you and the lens: each box holds one loose thing
export const FADES = [...OUT_TABLES.filter(t => t[5]).map(t => [t[1], t[2], 1.72, 1.72, 1.95, 3.05]), ...LAMPS.map(l => [l[0], l[1], 0.2, 0.2, 0, 1.3]), ...BUSHES.map(b => [b[0], b[1], b[2] * 1.15, b[2] * 1.15, 0, b[2] * 1.9]), ...POTS.map(p => [p[0], p[1], 0.55 * p[3], 0.55 * p[3], 0, 1.35 * p[3]]), [(PAVILION.counter[0] + PAVILION.counter[2]) / 2, (PAVILION.counter[1] + PAVILION.counter[3]) / 2, 0.5, 1.75, 0, 1.6, true],
  ...TREES.flatMap(([kind, x, z, h]) => (kind === 'conifer' ? [[x, z, 3.7, 3.4, 1.7, h + 0.4], [x, z, 2.6, 2.2, 0, 1.7]] : kind === 'palm' ? [[x, z, h * 0.5, h * 0.5, h * 0.3, h * 1.1]] : kind === 'column' || kind === 'poplar' ? [[x, z, h * 0.17 + 0.5, h * 0.17 + 0.5, 0, h + 0.4]] : [[x, Math.max(z - h * 0.52, x > PAVILION.lounge[0] - 4 && x < PAVILION.lounge[2] && z > PAVILION.lounge[3] ? PAVILION.lounge[3] + 0.2 : -99), z + h * 0.52, h]].map(([x, a, b, h]) => [x, (a + b) / 2, h * 0.52, (b - a) / 2, h * 0.25, h * 1.05]))), // the crown over the pavilion: its beams stay out of it
  ...[-5.5, -4.3, -3.1].map(x => [x, 21.6, 0.6, 0.4, PAVILION.planter[4] + 0.02, 2.6, true]) /* the bamboo behind the sofa */].map(([x, z, hx, hz, y0, y1, thin]) => ({ x, z, hx, hz, yaw: 0, y0, y1, thin }));

// ------------------------------------------------------------ the shapes
async function shapes(look) {
  const [g, map] = await Promise.all([import('../look.js').then(m => m.loadPack('resto_garden')), (async () => {
    const big = new URL('../assets/resto_garden.webp', import.meta.url).href, s = sheet(big, look.tier, look.lean), t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = look.tier === 'low' ? 2 : 6; once(t).needsUpdate = true; return t; })()]);
  let info = null; g.scene.traverse(o => { if (o.userData?.scale) info = o.userData; }); const out = {}, k = info.scale / 8192;
  const meshes = [], breath = breather(); g.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
  for (const o of meshes) { await breath(); const s = o.geometry.attributes, n = s.position.count, q = new THREE.BufferGeometry(), P = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), G = new Float32Array(n);
    for (let i = 0; i < n; i++) { if (i % 1000 === 999) await breath(); P[i * 3] = s.position.getX(i) * k; P[i * 3 + 1] = s.position.getY(i) * k; P[i * 3 + 2] = s.position.getZ(i) * k; U[i * 2] = s.uv.getX(i) * info.turns; U[i * 2 + 1] = s.uv.getY(i); for (let c = 0; c < 3; c++) C[i * 3 + c] = Math.pow(s.color.getComponent(i, c), 2.2); G[i] = s.color.getW(i); }
    q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', s.normal); q.setAttribute('uv', new THREE.BufferAttribute(U, 2)); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.setAttribute('aG', new THREE.BufferAttribute(G, 1)); q.setIndex(o.geometry.index); q.computeBoundingSphere(); q.name = o.name; out[o.name] = q; }
  out.east.userData = { solid: info.solid, all: out.east.index.count }; out.east.userData.sections = [info.solid, out.east.index.count - info.solid]; out.east.setDrawRange(0, info.solid);
  return { g: out, map };
}
// one more thing in a material of the look: what gives light by itself (aG), and whatever `more` adds
function patch(m0, name, U, { vert = '', head = '', frag = '' } = {}) {
  const m = m0.clone(), first = m0.onBeforeCompile, key = m0.customProgramCacheKey; m.name = 'garden:' + name;
  m.onBeforeCompile = function (s, r) { first.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aG; varying float vG; ${head}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvG = aG; ${vert}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG; uniform float gLamp;').replace('#include <map_fragment>', `${frag}\n#include <map_fragment>`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vG * gLamp;'); };
  m.customProgramCacheKey = () => key.call(m) + '|garden' + name; return m;
}

// ------------------------------------------------------------ the water of the pond: dark and green, the sky lies on it, rings where the water falls in
function water(look, U) {
  const [x0, z0, x1, z1] = POND.box, e = 0.28, g = new THREE.PlaneGeometry(x1 - x0 - e * 2, z1 - z0 - e * 2).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, POND.y, (z0 + z1) / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...look.glsl.uniforms, ...U, spout: { value: new THREE.Vector2(POND.spout[0], POND.spout[1] + 0.32) }, half2: { value: new THREE.Vector4((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 - e, (z1 - z0) / 2 - e) } },
    vertexShader: 'varying vec3 p, w; void main() { p = position; vec4 m = modelMatrix * vec4(position, 1.0); w = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }',
    fragmentShader: `${look.glsl.pars} uniform vec2 spout; uniform vec4 half2; uniform float gLamp; varying vec3 p, w;
      float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float t = skTime; vec2 q = p.xz; float a = n(q * 1.5 + vec2(t * 0.22, -t * 0.16)), b = n(q * 2.7 - vec2(t * 0.26, t * 0.2)), r = length(q - spout), ring = sin(r * 16.0 - t * 7.0) * exp(-r * 1.5);
        vec3 N = normalize(vec3((a - 0.5) * 0.34 + ring * 0.25, 1.0, (b - 0.5) * 0.34 + ring * 0.2)), v = normalize(cameraPosition - w); float fr = pow(1.0 - clamp(dot(v, N), 0.0, 1.0), 3.0); vec3 s = reflect(-v, N);
        vec3 c = mix(vec3(0.016, 0.070, 0.050), vec3(0.045, 0.135, 0.085), a * 0.6 + b * 0.4) * (0.55 + 0.6 * skSunCol); float net = 1.0 - smoothstep(0.0, 0.06, abs(a - b + (n(q * 5.0) - 0.5) * 0.2)); c += net * vec3(0.03, 0.07, 0.045) * skSunCol;
        c = mix(c, skUp * 0.95, clamp(fr * 0.6 + 0.02, 0.0, 0.62)); c += skSunCol * smoothstep(0.985, 0.999, dot(normalize(s + (n(q * 15.0 + t * 0.9) - 0.5) * vec3(0.5, 0.0, 0.5)), skSun)) * 0.7 + vec3(1.0, 0.72, 0.38) * gLamp * 0.05 * smoothstep(0.55, 0.8, a) * smoothstep(0.45, 0.7, b);
        vec2 o = half2.zw - abs(q - half2.xy); float edge = min(o.x, o.y) + (b - 0.5) * 0.05, foam = max(1.0 - smoothstep(0.02, 0.05, edge), (1.0 - smoothstep(0.10, 0.2, r + (b - 0.5) * 0.16)) * 0.9); foam = max(foam, smoothstep(0.75, 0.95, ring) * 0.5); c = mix(c, vec3(0.86, 0.95, 0.92) * (0.35 + 0.65 * skSunCol), foam * 0.7);
        gl_FragColor = vec4(skFog(c, w), mix(0.5, 0.92, clamp(fr + foam, 0.0, 1.0))); ${look.glsl.end} }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 2; o.name = 'garden:water'; return o;
}

// ------------------------------------------------------------ the koi: each one looks for a place of its own, never in a hurry, unless there is food
const KOI = 10, WAG = `{ float s = clamp(0.5 - position.z, 0.0, 1.0), a = aK.x - s * 3.4; transformed.x += sin(a) * 0.15 * s * s * aK.z; } `;
function school(mat, geo) {
  const g = geo.clone(), K = new Float32Array(KOI * 3), aK = new THREE.InstancedBufferAttribute(K, 3).setUsage(THREE.DynamicDrawUsage), mesh = new THREE.InstancedMesh(g, mat, KOI), [x0, z0, x1, z1] = POND.box, m = 0.55, R = Math.random, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  g.setAttribute('aK', aK); mesh.frustumCulled = false; mesh.name = 'garden:koi'; const inX = x => clamp(x, x0 + m, x1 - m), inZ = z => clamp(z, z0 + m, z1 - m), food = { x: 0, z: 0, t: 0 };
  const fish = Array.from({ length: KOI }, (_, i) => ({ x: x0 + m + R() * (x1 - x0 - 2 * m), z: z0 + m + R() * (z1 - z0 - 2 * m), yaw: R() * TAU, v: 0.2, tx: 0, tz: 0, wait: 0, wag: R() * 9, size: 0.38 + (i * 37 % 10) / 10 * 0.3, deep: 0.075 + (i * 53 % 10) / 10 * 0.05 }));
  fish.forEach((f, i) => { K[i * 3 + 1] = i % 4; f.tx = f.x; f.tz = f.z; });
  return { mesh, fish, feed(x, z, s = 9) { food.x = inX(x); food.z = inZ(z); food.t = s; }, shy(x, z) { for (const f of fish) { const d = Math.hypot(f.x - x, f.z - z) || 1; if (d < 1.8) { f.tx = inX(f.x + (f.x - x) / d * 2); f.tz = inZ(f.z + (f.z - z) / d * 2); f.v = 1.5; f.wait = 1.5; } } },
    update(dt) { food.t -= dt; const eat = food.t > 0; dt = Math.min(dt, 0.05);
      fish.forEach((f, i) => {
        if (eat) { const a = i / KOI * TAU + food.t * 0.25; f.tx = inX(food.x + Math.sin(a) * 0.34); f.tz = inZ(food.z + Math.cos(a) * 0.34); }
        else if ((f.wait -= dt) < 0 || Math.hypot(f.tx - f.x, f.tz - f.z) < 0.25) { f.wait = 4 + R() * 6; f.tx = x0 + m + R() * (x1 - x0 - 2 * m); f.tz = z0 + m + R() * (z1 - z0 - 2 * m); }
        const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz), turn = wrap(Math.atan2(dx, dz) - f.yaw), want = eat ? clamp(d * 1.6, 0.12, 0.95) : clamp(d * 0.5, 0.1, 0.32) * (Math.abs(turn) > 1.2 ? 0.55 : 1);
        f.v += (want - f.v) * Math.min(1, dt * (eat ? 3 : 1.2)); f.yaw += clamp(turn, -1, 1) * dt * (0.9 + f.v * 2.4); f.x = inX(f.x + Math.sin(f.yaw) * f.v * dt); f.z = inZ(f.z + Math.cos(f.yaw) * f.v * dt); f.wag = (f.wag + dt * (2.6 + f.v * 11)) % (TAU * 8);
        K[i * 3] = f.wag; K[i * 3 + 2] = 0.55 + f.v * 0.6; mesh.setMatrixAt(i, M.compose(P.set(f.x, POND.y - f.deep + (eat && d < 0.5 ? 0.035 : 0), f.z), Q.setFromAxisAngle(Y, f.yaw), S.setScalar(f.size)));
      }); aK.needsUpdate = mesh.instanceMatrix.needsUpdate = true; } };
}

// ------------------------------------------------------------ all of it
export function createRestoGarden({ w, look, at }) {
  const group = new THREE.Group(), own = [], O = {}, U = { gLamp: { value: 0.5 } }, me = look.U.me.value, half = PLAY.swing.half, turn = [0, 0], M = new THREE.Matrix4(), tilt = new THREE.Matrix4(), T = PLAY.trampoline; let gone = false, map = null, koi = null, rest = null, depth = 0, indoors = 0, swung = true, chairs = null;
  group.name = 'resto:garden'; group.position.set(at.x, at.y, at.z); group.rotation.y = at.yaw; const add = (name, o, shade = 0) => { o.castShadow = shade > 0; o.receiveShadow = shade > -1; o.matrixAutoUpdate = false; o.updateMatrix(); group.add(O[name] = o); return o; };
  const cos = Math.cos(at.yaw), sin = Math.sin(at.yaw), site = { x: 0, y: 0, z: 0 }, [sx, sz, syaw] = PLAY.swing.at;
  const ready = shapes(look).then(q => {
    map = q.map; if (gone) { map.dispose(); return; } const g = q.g, soft = look.toon({ kind: 'stone', map, vertexColors: true, gloss: 0.7 }), leaf = look.toon({ kind: 'leaf', map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42 });
    const main = patch(soft, 'main', U), leaves = patch(leaf, 'leaves', U), swim = patch(soft, 'koi', U, { head: 'attribute vec3 aK;', vert: `${WAG} vMapUv.y += aK.y * ${(96 / 1536).toFixed(5)};` }); leaves.defines = { ...leaves.defines, FD_LEAF: '' }; own.push(main, leaves, swim); swim.userData.whole = true;
    leaves.onBeforeCompile = (f => function (s, r) { f.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nnormal = normalize(vNormal); // a card has the light of the bush it belongs to, on both sides'); })(leaves.onBeforeCompile);
    { const { position: p, normal: u } = g.east.attributes, a = p.array, x = PAVILION.bar[0] + 0.14, z = PAVILION.bar[3]; for (let i = 0; i < a.length; i += 3) if (a[i + 1] < 0.03 && Math.abs(u.getY(i / 3)) < 0.5 && Math.abs(a[i] - x) < 0.15 && Math.abs(a[i + 2] - z) < 0.15) a[i + 1] = -0.3; p.needsUpdate = true; } // this post stands at the end of the counter: its foot goes below the ground, so it stays whole when the counter fades
    chairs = createChairs(g.east.attributes.position, g.east.index, SEATS);
    for (const n of ['east', 'west', 'far']) add(n, new THREE.Mesh(g[n], main), n === 'east' ? 1 : 0);
    { const e = g.east, { solid, all } = e.userData; O.east.onBeforeShadow = () => e.setDrawRange(solid, all - solid); O.east.onAfterShadow = () => e.setDrawRange(0, solid); } // the boxes throw the shadow of everything here
    add('leaves', new THREE.Mesh(g.leaves, leaves), 0);
    const mat = add('mat', new THREE.Mesh(g.mat, main), 0); mat.position.set(T.at[0], T.y, T.at[1]); mat.updateMatrix();
    // Only the depth changes as you bounce. Keep the mat's radial weights with its resting heights.
    const pos = g.mat.attributes.position; pos.setUsage(THREE.DynamicDrawUsage); rest = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const r = Math.min(1, Math.hypot(pos.getX(i), pos.getZ(i)) / T.r);
      rest[i * 2] = pos.getY(i); rest[i * 2 + 1] = (1 - r * r) * (1 - 0.35 * r);
    }
    const seat = add('seat', new THREE.InstancedMesh(g.seat, main, 2), 1); seat.frustumCulled = false; koi = school(swim, g.koi); add('koi', koi.mesh, 0); const pool = add('water', water(look, U), -1); own.push(pool.material); own.push(...Object.values(g), pool.geometry, koi.mesh.geometry); for (const n in O) O[n].name = 'garden:' + n; api.koi.fish = koi.fish; swung = true; see();
  });
  // what is drawn: near everything, further away the simple shape; from indoors only what lies before the windows
  function see() {
    if (!O.east) return; const d = Math.hypot(site.x + 9, site.z - 15.5), near = d < FAR, lawn = near && (indoors < 0.5 ? !(site.x > 1.5 && site.z < 15) : site.x < -9), pond = Math.hypot(site.x + 10, site.z - 18.5) < 26, toys = Math.hypot(site.x - T.at[0], site.z - T.at[1]) < 32;
    O.far.visible = !near; // from the car park house and bar stand before the lawn
    O.east.visible = O.leaves.visible = near; O.west.visible = lawn; O.mat.visible = O.seat.visible = lawn && toys; O.koi.visible = O.water.visible = near && pond;
  }
  function hang() { if (!O.seat) return; swung = false; for (let i = 0; i < 2; i++) { const [x, z] = place(sx, sz, syaw, i ? half : -half, 0); M.makeRotationY(syaw).multiply(tilt.makeRotationX(-turn[i])).setPosition(x, PLAY.swing.top - 0.05, z); O.seat.setMatrixAt(i, M); } O.seat.instanceMatrix.needsUpdate = true; }
  const fish = { fish: [], feed: (...a) => koi?.feed(...a), shy: (...a) => koi?.shy(...a) };
  const api = {
    group, ready, solids: SOLIDS, seats: SEATS, lights: LIGHTS, fades: FADES,
    swings: [0, 1].map(i => { const [x, z] = place(sx, sz, syaw, i ? half : -half, 0); return { at: { x, y: 0.48, z }, top: PLAY.swing.top - 0.05, yaw: syaw, get angle() { return turn[i]; }, set(a) { if (a !== turn[i]) { turn[i] = a; swung = true; } } }; }),
    mat(m = 0) { if (!rest || Math.abs(m - depth) < 1e-4) return; depth = m; const p = O.mat.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = rest[i * 2] - m * rest[i * 2 + 1]; p.needsUpdate = true; },
    koi: fish, fish, pull: (id, m) => !!chairs?.pull(id, m), // who sits down there draws the chair back: garden_chairs.js
    inside(k) { indoors = +k || 0; },
    update(dt, cam, night = 0) {
      const x = me.x - at.x, z = me.z - at.z; site.x = x * cos - z * sin; site.y = me.y - at.y; site.z = x * sin + z * cos; U.gLamp.value = 0.42 + 1.0 * clamp(night);
      see(); if (swung) hang(); if (O.koi?.visible) koi.update(dt);
    },
    dispose() { gone = true; group.removeFromParent(); for (const o of own) o.dispose(); O.seat?.dispose(); O.koi?.dispose(); map?.dispose(); },
  };
  return api;
}
