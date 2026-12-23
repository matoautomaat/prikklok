// CHEN'S GARDEN, the kitchen: hearths with living fire under copper hoods, steamers, roast ducks, the dumpling table, the herb garden.
//   const K = await createRestoKitchen({ w, look, at, plan, ... })
//   K.group                       metres of the site (resto_plan.js); whoever makes it hangs it in its place
//   K.update(dt, cam, night)      in every picture while you can look in; night 0..1      K.show(on)
//   K.near(x, z, lx, lz)          the swing door gives way for who stands at x, z and for the lens
//   K.action                      what you can do here, or null: { id, d, x, z, icon, label, use }. Two things: toss the wok, fold dumplings
//   K.busy, K.hands(r), K.pose(at, X), K.stop(), K.view   while you do it, the same as in resto_play.js      K.crowd = the people: a server takes your dish away
//   K.solids, K.lights, K.fades, K.stations   plain data, K.dispose()
// Shapes, sheet and light: art/sky/resto_kitchen.py. Every point carries its light by day, in the evening and from the fire, and what it is
// made of; the shader gives copper, glaze and lacquer something to mirror. Flames and steam are flat cards that turn to you, all in one call.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet, squeeze } from '../fetch.js';
import { FLOOR, KITCHEN, ROOMS, DOORS, SEATS } from '../places/resto_plan.js';

const { PI, sin, cos, atan2, hypot, max, min, abs, sqrt, floor } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), wrap = a => atan2(sin(a), cos(a));
const [X0, Z0, X1, Z1] = ROOMS.kitchen.box, F0 = FLOOR, box = (name, x0, z0, x1, z1, y, h = y) => ({ kind: 'box', name, x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y, h }), cyl = (name, x, z, r, y, h = y) => ({ kind: 'cyl', name, x, z, r, y, h });
// what you bump into; the walls come from the plan (resto_solids.js)
export const SOLIDS = [
  box('stove', X0, Z0, -24.05, 0.37, F0 + 0.92, 0.92), box('hood', X0, -4.7, -23.85, 0.4, 3.6, 1.32), box('counter', -24.05, Z0, X1, -4.44, F0 + 0.9, 0.9), box('ducks', -20.4, Z0, -18.25, -4.5, 2.85, 2.7), box('dresser', -17.85, Z0, -15.4, -4.78, 2.95, 2.8), box('steamers', -23.1, Z0, -21.15, -4.48, 1.75, 1.6),
  box('sink', -21.82, 1.23, -16.6, Z1, F0 + 0.9, 0.9), box('table', -20.9, -2.05, -18.3, -0.95, F0 + 0.9, 0.9), cyl('jar', -16.18, 1.55, 0.27, F0 + 0.8), box('hatch', X1 - 0.3, -2.16, X1, -0.5, 1.15, 0.12),
  box('bed', -21.94, 2.71, -19.16, 3.79, 0.42), box('bed', -25.04, 2.56, -24.21, 5.94, 0.42), box('bed', -22.04, 5.31, -19.86, 6.19, 0.42), cyl('jar', -19.55, 2.42, 0.42, 0.57), box('fence', -25.42, 2.6, -25.28, 7.1, 1.2), ...[-24.62, -23.7, -22.75].map((x, i) => cyl('beans', x, i === 1 ? 6.5 : 6.55, 0.22, 1.6)),
];
const LAMPS = [[-21.9, 2.78, 1.02], [-17.3, 2.78, 1.02], [-16.6, 2.78, -3.95], [-21.6, 2.78, -3.75]];
export const LIGHTS = [...LAMPS.map(([x, y, z]) => ({ x, y, z, power: 1.1 })), { x: -23.9, y: 1.4, z: -3.3, power: 1.1 }, { x: -23.9, y: 1.4, z: -0.8, power: 1.1 }];
export const FADES = [...LAMPS.map(([x, y, z]) => ({ x, z, hx: 0.3, hz: 0.3, yaw: 0, y0: y - 0.5, y1: y + 0.8 })), { x: -19.55, z: -1.5, hx: 1.12, hz: 0.52, yaw: 0, y0: 2.2, y1: 3.4 }];
const HERBS = [[-21.7, 1.2, -19.1, 2.75], [-24.1, F0, -22.3, 2.85]]; // the window over the herb garden and the back door, for what mirrors: x0, y0, x1, y1

// ------------------------------------------------------------ the paint
const VERT = `attribute vec4 aL, aE, aG; uniform vec4 uPiv[48]; uniform float uT; uniform vec4 uWok; uniform float uFood; uniform vec2 uDoor; uniform mat4 uSite; varying vec3 vDay, vEve, vW, vN, vS; varying float vFire, vKind, vLev; varying vec2 vU;
void main() {
  float k = length(modelMatrix[0].xyz); vec3 q = position * k, n = normal; int g = int(aG.x * 255.0 + 0.5);
  if (g > 0) { vec4 P = uPiv[g]; vec3 d = q - P.xyz; float h = P.x * 1.7 + P.z * 2.3;
    if (P.w > 0.0) { float a = P.w * (sin(uT * 1.15 + h) + 0.4 * sin(uT * 2.6 + h * 1.7)), b = P.w * 0.7 * sin(uT * 0.93 + h * 2.1); d.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * d.xy; d.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * d.yz; n.xy += a * vec2(-n.y, n.x); }
    else if (P.w > -2.5) { if (P.w < -1.5) d *= uFood; float a = uWok.w; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); d.xy = m * d.xy; n.xy = m * n.xy; d += uWok.xyz; }
    else { float a = P.w < -3.5 ? uDoor.y : uDoor.x; mat2 m = mat2(cos(a), -sin(a), sin(a), cos(a)); d.xz = m * d.xz; n.xz = m * n.xz; }
    q = P.xyz + d; }
  vDay = aL.rgb * aL.rgb * 2.0; vFire = aL.a * aL.a * 2.0; vec3 e = aE.rgb / 255.0; vEve = e * e * 2.0; vKind = floor(aE.w / 16.0 + 0.01); vLev = (aE.w - vKind * 16.0) / 15.0; vU = uv;
  vec4 p = modelMatrix * vec4(q / k, 1.0); vW = p.xyz; vN = mat3(modelMatrix) * n; vS = (uSite * p).xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const n1 = v => (+v).toFixed(3);
const FRAG = pars => `${pars}
uniform sampler2D map; uniform vec3 uDay, uEve, uFire, uWin, uBulb, uSky; uniform float uGive, uBreath; uniform mat4 uSite; uniform vec4 uRF, uRD, uRN, uRB; uniform vec4 uGlow;
varying vec3 vDay, vEve, vW, vN, vS; varying float vFire, vKind, vLev; varying vec2 vU;
float sg(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * smoothstep(b + s, b - s, x); }
vec3 sq(vec3 c) { return c * c * 2.0; }
// what a polished thing at p mirrors in the direction r: the four walls, the bright window and door, the fires, the lamps
vec3 mirror(vec3 p, vec3 r, float s) {
  vec3 i = 1.0 / (abs(r) + 1e-4), t = (mix(vec3(${n1(X0)}, ${n1(F0)}, ${n1(Z0)}), vec3(${n1(X1)}, 3.6, ${n1(Z1)}), step(0.0, r)) - p) * sign(r) * i; float d = max(min(t.x, min(t.y, t.z)), 0.0); vec3 h = p + r * d; s += 0.03 * d;
  vec3 c = mix(vec3(0.30, 0.19, 0.12), vec3(0.80, 0.70, 0.56), smoothstep(-0.55, 0.45, r.y)) * (uDay * 0.30 + uEve * 0.30);
  c += uWin * sg(h.z, ${n1(Z1 - 0.1)}, 9.0, 0.05) * (sg(h.x, ${n1(HERBS[0][0])}, ${n1(HERBS[0][2])}, s) * sg(h.y, ${n1(HERBS[0][1])}, ${n1(HERBS[0][3])}, s) + sg(h.x, ${n1(HERBS[1][0])}, ${n1(HERBS[1][2])}, s) * sg(h.y, 0.6, 2.85, s));
  c += uWin * 0.35 * sg(h.x, ${n1(X1 - 0.1)}, 9.0, 0.05) * sg(h.z, -4.0, 1.4, s + 0.2) * sg(h.y, 1.1, 2.5, s);
  c += uFire * 2.2 * sg(h.x, -99.0, ${n1(X0 + 0.1)}, 0.05) * sg(h.z, -4.9, 0.6, 0.25 + s) * exp(-3.5 * (h.y - 1.15) * (h.y - 1.15)) * (0.6 + 0.4 * sin(h.z * 5.2 + 1.1));
  if (r.y > 0.02) { vec3 q = p + r * ((2.78 - p.y) / r.y); float b = 0.0; ${LAMPS.map(([x, , z]) => `{ vec2 e = q.xz - vec2(${n1(x)}, ${n1(z)}); b += exp(-dot(e, e) * 5.0); }`).join(' ')} c += uBulb * b * step(p.y, 2.78); }
  return c;
}
void main() {
  vec3 E = normalize(cameraPosition - vW), N = normalize(vN + E * 1e-4), day = vDay, eve = vEve; float fire = vFire, kind = floor(vKind + 0.5), lev = vLev; vec4 tx = texture2D(map, vU); vec3 alb = tx.rgb;
  if (kind > 14.5) { vec2 m = vS.xz / 1.6, l = clamp((vS.xz - uRB.xy) / uRB.zw, 0.004, 0.996); alb = textureGrad(map, uRF.xy + (0.004 + 0.992 * fract(m)) * uRF.zw, dFdx(m) * uRF.zw, dFdy(m) * uRF.zw).rgb; day = sq(pow(texture2D(map, uRD.xy + l * uRD.zw).rgb, vec3(0.4545))); eve = sq(pow(texture2D(map, uRN.xy + l * uRN.zw).rgb, vec3(0.4545))); fire = sq(pow(texture2D(map, uRL2).rgb, vec3(0.4545))).r; kind = 1.0; lev = 0.75; }
  #ifdef GLASS
    if (dot(N, E) < 0.0) N = -N; vec3 Ng = normalize(mat3(uSite) * N), Eg = normalize(mat3(uSite) * E), m = mirror(vS, reflect(-Eg, Ng), 0.02); float f = pow(1.0 - clamp(dot(N, E), 0.0, 1.0), 3.0); gl_FragColor = vec4(skFog(m * 0.8 + 0.02, vW), 0.05 + 0.5 * f + 0.10 * smoothstep(0.55, 0.62, fract((vS.x + vS.z + vS.y * 0.7) * 0.42)) * (1.0 - f));
  #else
  if (kind == 5.0) { if (tx.a < 0.45) discard; if (dot(N, E) < 0.0) N = -N; } else if (dot(N, E) < 0.0) N = -N;
  vec3 Ns = normalize(mat3(uSite) * N), Es = normalize(mat3(uSite) * E); float nv = clamp(dot(N, E), 0.0, 1.0), fr = pow(1.0 - nv, 4.0);
  vec3 light = day * uDay + eve * uEve + uFire * fire; float form = 0.90 + 0.12 * Ns.y + 0.07 * Ns.x; vec3 col = alb * light * form;
  if (kind == 6.0) col = alb * alb * (0.6 + 2.6 * lev) * uBreath + col * 0.2; // embers
  else if (kind == 4.0) col = mix(col, alb * (0.55 + 0.75 * uGive), lev); // what gives light itself
  else if (kind == 3.0) { vec3 m = mirror(vS, reflect(-Es, Ns), 0.10 - 0.05 * lev); float b = dot(m, vec3(0.33)); m = m * (0.75 + 0.5 * smoothstep(0.35, 0.75, b)); col = alb * (light * 0.48 + m * (0.55 + 0.75 * lev)) + m * (0.05 + 0.30 * fr) * lev; } // metal colours what it mirrors
  else if (kind == 1.0 || kind == 2.0) { float g = kind == 2.0 ? 0.045 + 0.55 * fr : 0.02 + 0.34 * fr; vec3 m = mirror(vS, reflect(-Es, Ns), kind == 2.0 ? 0.03 : 0.16); col = mix(col, m, g * lev); if (kind == 2.0) col += m * smoothstep(0.7, 1.2, dot(m, vec3(0.33))) * 0.22 * lev; }
  col += alb * vec3(1.0, 0.72, 0.42) * pow(1.0 - nv, 3.0) * 0.10 * (0.4 + fire); // a warm edge, as in a painting
  gl_FragColor = vec4(skFog(min(max(col, 0.0), 1.7), vW), 1.0);
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`.replace('uRL2)', 'uRL.xy + l * uRL.zw)').replace('uRB; ', 'uRB, uRL; ');

// fire, steam and soft light: cards that turn to the lens. aA: where they start and what they are; aB: wide, high, phase, whose fire
const FV = `attribute vec4 aA, aB; uniform float uT; uniform vec4 uPow, uHot; varying vec2 vC; varying float vK, vP, vA; varying vec3 vW;
void main() {
  vK = floor(aA.w); vP = aB.z; vec2 c = position.xy; vec3 o = aA.xyz; float w = aB.x, h = aB.y, age = 0.0; vA = 1.0; int who = int(aB.w + 0.5); float pow_ = who == 0 ? uPow.x : who == 1 ? uPow.y : who == 2 ? uPow.z : who == 3 ? uPow.w : who == 4 ? uHot.x : 1.0;
  vec3 O = (modelMatrix * vec4(o, 1.0)).xyz, to = cameraPosition - O; vec3 side, up = vec3(0.0, 1.0, 0.0);
  if (vK < 0.5) { h *= (0.72 + 0.28 * sin(uT * (7.0 + 3.0 * fract(vP * 3.7)) + vP * 9.0)) * pow_; w *= 0.8 + 0.2 * pow_; side = normalize(vec3(to.z, 0.0, -to.x)); vA = min(1.0, pow_ * 1.5); }
  else if (vK < 1.5) { age = fract(uT * (0.16 + 0.05 * fract(vP * 5.1)) + vP); O += vec3(0.10 * sin(vP * 40.0 + uT * 0.7) * age, age * h * 2.6, 0.10 * cos(vP * 31.0 + uT * 0.6) * age); w *= 0.45 + 1.2 * age; h = w; vA = smoothstep(0.0, 0.16, age) * (1.0 - age) * (1.0 - age) * 1.5 * pow_; side = normalize(vec3(to.z, 0.0, -to.x)); up = normalize(cross(to, side)); }
  else { side = normalize(vec3(to.z, 0.0, -to.x)); up = normalize(cross(to, side)); O += normalize(to) * 0.12; vA = pow_ * (0.92 + 0.08 * sin(uT * 9.0 + vP * 7.0) * (vK < 2.5 ? 1.0 : 0.0)); }
  vC = c; float lift = vK < 0.5 ? c.y : c.y - 0.5; vec3 P = O + side * (c.x - 0.5) * w + up * lift * h; vW = P; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }`;
const FF = pars => `${pars}
uniform float uT, uNight; uniform vec3 uSteam; varying vec2 vC; varying float vK, vP, vA; varying vec3 vW;
float hs(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec4 o; vec2 c = vC;
  if (vK < 0.5) { // a painted flame: tongues in four flat tones
    float t = uT * 1.9 + vP * 17.0, x = (c.x - 0.5) * 2.0; x += (ns(vec2(c.x * 2.0 + vP * 9.0, c.y * 2.4 - t)) - 0.5) * 1.1 * c.y; float w = (1.0 - c.y) * (0.62 + 0.38 * sin(c.y * 3.1416)) * smoothstep(-0.05, 0.16, c.y) + 0.02, n = ns(vec2(c.x * 5.0 + vP * 5.0, c.y * 3.6 - t * 1.5)), v = 1.0 - abs(x) / w - (1.0 - n) * 0.62 * c.y - c.y * 0.12;
    float a = smoothstep(0.0, 0.10, v); vec3 col = mix(vec3(0.86, 0.14, 0.03), vec3(1.0, 0.36, 0.05), smoothstep(0.10, 0.22, v)); col = mix(col, vec3(1.0, 0.66, 0.14), smoothstep(0.34, 0.46, v)); col = mix(col, vec3(1.0, 0.93, 0.58), smoothstep(0.62, 0.74, v)); col = mix(col, vec3(0.30, 0.50, 1.0), smoothstep(0.10, 0.0, c.y) * 0.5);
    o = vec4(col * 1.35 * a, a * 0.62) * vA; }
  else if (vK < 1.5) { vec2 q = (c - 0.5) * 2.0; float r = length(q), n = ns(q * 1.7 + vP * 13.0 + vec2(0.0, -uT * 0.35)) * 0.6 + ns(q * 3.6 - vP * 7.0 + vec2(uT * 0.1, -uT * 0.5)) * 0.4, a = smoothstep(1.0, 0.25, r + (n - 0.5) * 0.9) * vA * 0.34; o = vec4(uSteam * (0.86 + 0.2 * n) * a, a); }
  else { float r = length(c - 0.5) * 2.0, a = pow(max(0.0, 1.0 - r), 2.2) * vA; o = vec4((vK < 2.5 ? vec3(1.0, 0.46, 0.14) : vec3(1.0, 0.68, 0.34)) * a * (vK < 2.5 ? 0.42 : 0.10 + 0.26 * uNight), 0.0); }
  gl_FragColor = o;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

async function shapes(look) {
  const load = async () => { const s = sheet(new URL('../assets/resto_kitchen.webp', import.meta.url).href, look.tier, look.lean), t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = look.tier === 'low' ? 2 : 6; once(t).needsUpdate = true; return t; };
  const [g, map] = await Promise.all([import('../look.js').then(m => m.loadPack('resto_kitchen')), load()]), geo = {}; let info = null;
  g.scene.traverse(o => { if (o.userData?.pivots) info = o.userData; if (!o.isMesh) return; const s = o.geometry.attributes, n = new THREE.BufferGeometry(); for (const [a, b] of [['position', 'position'], ['normal', 'normal'], ['uv', 'uv'], ['aL', 'color'], ['aE', 'skinIndex'], ['aG', 'skinWeight']]) n.setAttribute(a, s[b]); n.setIndex(o.geometry.index); n.name = o.name; geo[o.name] = n; });
  return { geo, map, info };
}

export async function createRestoKitchen(env) {
  const { w, look, at } = env, { geo, map, info } = await shapes(look), group = new THREE.Group(), garden = new THREE.Group(), own = []; group.name = 'resto_kitchen'; garden.name = 'resto_herbs';
  const [SW, SH] = info.size, reg = r => new THREE.Vector4(r[0] / SW, r[1] / SH, (r[2] - r[0]) / SW, (r[3] - r[1]) / SH), v3 = () => ({ value: new THREE.Vector3() }), v4 = (...a) => ({ value: new THREE.Vector4(...a) }), piv = Array.from({ length: 48 }, (_, i) => new THREE.Vector4(...(info.pivots[i] || [0, 0, 0, 0])));
  const U = { map: { value: map }, uPiv: { value: piv }, uT: { value: 0 }, uWok: v4(0, 0, 0, 0), uFood: { value: 1 }, uDoor: { value: new THREE.Vector2() }, uSite: { value: new THREE.Matrix4() }, uDay: v3(), uEve: v3(), uFire: v3(), uWin: v3(), uBulb: v3(), uSky: v3(), uGive: { value: 1 }, uBreath: { value: 1 }, uRF: { value: reg(info.regions.floor) }, uRD: { value: reg(info.regions.day) }, uRN: { value: reg(info.regions.night) }, uRL: { value: reg(info.regions.fire) }, uRB: v4(X0, Z0, X1 - X0, Z1 - Z0), uPow: v4(1, 1, 1, 1), uHot: v4(0, 0, 0, 0), uNight: { value: 0 }, uSteam: v3() };
  const mat = (name, defines = {}, more = {}) => { const m = new THREE.ShaderMaterial({ name: 'kitchen:' + name, vertexShader: VERT, fragmentShader: FRAG(look.glsl.pars), uniforms: { ...look.glsl.uniforms, ...U }, defines, ...more }); own.push(m); return m; };
  const paint = mat('paint'), out = mat('herbs', {}, { side: THREE.DoubleSide }), glass = mat('glass', { GLASS: 1 }, { transparent: true, depthWrite: false }); paint.userData.whole = false;
  const BIG = 4 / 8192, SMALL = 0.25 / 8192, add = (n, m, to) => { const o = new THREE.Mesh(geo[n], m); o.name = n; o.scale.setScalar(BIG); o.position.fromArray(info.off); o.matrixAutoUpdate = false; o.updateMatrix(); to.add(o); return o; };
  add('room', paint, group); add('move', paint, group); add('herbs', out, garden).receiveShadow = false; add('glass', glass, group).renderOrder = 2; (env.group || group).add(garden);

  // ------------------------------------------------------------ fire and steam
  const cards = [], card = (x, y, z, kind, wide, high, who = 9) => cards.push([x, y, z, kind, wide, high, (cards.length * 0.6180339) % 1, who]), WOK = info.woks, low = look.tier === 'low';
  WOK.forEach(([x, y, z], i) => { const r = i ? 0.33 : 0.13, n = low ? 6 : 9; for (let j = 0; j < n; j++) { const a = j / n * PI * 2; card(x + cos(a) * r, y - 0.02, z + sin(a) * r, 0, i ? 0.20 : 0.15, i ? 0.27 : 0.20, i); } card(x + 0.12, y + 0.12, z, 2, 1.5, 1.2, i); });
  info.mouths.forEach(([x, y, z], i) => { for (let j = 0; j < 3; j++) card(x - 0.16 + 0.05 * (j % 2), y - 0.01, z + (j - 1) * 0.15, 0, 0.26, 0.30 + 0.06 * (j === 1)); card(x + 0.06, y + 0.2, z, 2, 0.95, 0.85); });
  { const [x, y, z] = WOK[3]; for (let j = 0; j < 5; j++) card(x + 0.02 * j, y + 0.06, z + (j - 2) * 0.15, 0, 0.42, 0.95, 4); card(x + 0.3, y + 0.5, z, 2, 2.4, 2.2, 4); } // the big flame when you toss
  for (const [i, n] of [[1, 5], [2, 6], [3, 4]]) for (let j = 0; j < (low ? 3 : n); j++) card(WOK[i][0] + 0.1 * cos(j * 2.4), WOK[i][1] + 0.2, WOK[i][2] + 0.1 * sin(j * 2.4), 1, 0.36, 0.36); // steam
  for (const [x, y, z] of info.steam) for (let j = 0; j < (low ? 3 : 5); j++) card(x + 0.13 * cos(j * 2.4), y + 0.02, z + 0.13 * sin(j * 2.4), 1, 0.34, 0.30);
  for (const [x, y, z] of LAMPS) card(x, y, z, 3, 1.5, 1.5); const COVER = cards.length; for (let j = 0; j < 4; j++) card(0, -9, 0, 1, 0.32, 0.3); // the last ones: over what you make yourself
  const fireG = new THREE.InstancedBufferGeometry(), A = new THREE.InstancedBufferAttribute(new Float32Array(cards.length * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(cards.length * 4), 4); fireG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); fireG.setIndex([0, 1, 2, 0, 2, 3]); cards.forEach((c, i) => { A.setXYZW(i, c[0], c[1], c[2], c[3] + 0.1); B.setXYZW(i, c[4], c[5], c[6], c[7]); }); fireG.setAttribute('aA', A); fireG.setAttribute('aB', B); fireG.instanceCount = cards.length; fireG.boundingSphere = new THREE.Sphere(new THREE.Vector3((X0 + X1) / 2, 1.6, (Z0 + Z1) / 2), 6.6); fireG.boundingBox = new THREE.Box3(new THREE.Vector3(X0, 0, Z0), new THREE.Vector3(X1, 3.6, Z1));
  const fireM = new THREE.ShaderMaterial({ name: 'kitchen:fire', vertexShader: FV, fragmentShader: FF(look.glsl.pars), uniforms: { ...look.glsl.uniforms, uT: U.uT, uPow: U.uPow, uHot: U.uHot, uNight: U.uNight, uSteam: U.uSteam }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); fireM.userData.whole = true; const flames = new THREE.Mesh(fireG, fireM); flames.name = 'fire'; flames.renderOrder = 3; group.add(flames); own.push(fireM, fireG);

  // ------------------------------------------------------------ day and evening, the swing door
  let on = true, lit = -1, time = 0; const door = { a: 0, v: 0, to: 0, side: 1 }, D = DOORS.kitchen, DZ = (D[1] + D[3]) / 2, set = (o, a, b, k) => o.value.set(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k));
  function near(x, z, lx = x, lz = z) { // open while you or the lens are near, or on different sides of it
    const by = (a, b) => abs(a - D[0] - 0.05) < 1.6 && abs(b - DZ) < 1.7, across = (x > D[0]) !== (lx > D[0]) && abs(z - DZ) < 3 && abs(x - D[0]) < 5, open = by(x, z) || across || by(lx, lz) && abs(x - D[0]) < 5; if (open && !door.to && abs(door.a) < 0.5) door.side = x > D[0] ? -1 : 1; door.to = open ? 1 : 0; // it swings away from you
  }
  function update(dt, cam, night = 0) {
    time += dt; U.uT.value = time % 1000; if (act.on) step(dt);
    { const n = max(1, Math.ceil(dt / 0.02)); for (let i = 0; i < n; i++) { const h = dt / n; door.v += ((door.to * door.side * 1.42 - door.a) * 34 - door.v * (door.to ? 9 : 5)) * h; door.a += door.v * h; } U.uDoor.value.set(door.a, -door.a); }
    if (!on && !act.on) { if (garden.visible) tone(night); return; } group.updateWorldMatrix(true, false); U.uSite.value.copy(group.matrixWorld).invert(); tone(night);
    const f = 0.9 + 0.07 * sin(time * 7.3) + 0.05 * sin(time * 12.7 + 1) + 0.04 * sin(time * 23.1), b = U.uHot.value.x; U.uBreath.value = f + b * 0.3; set(U.uFire, [0.62, 0.30, 0.10], [1.05, 0.50, 0.17], night); U.uFire.value.multiplyScalar(f + b * 0.8);
  }
  function tone(night) {
    if (abs(night - lit) < 0.004) return; lit = night; U.uNight.value = night; set(U.uDay, [1.12, 1.09, 1.03], [0.05, 0.06, 0.13], night); set(U.uEve, [0.34, 0.30, 0.24], [1.02, 0.86, 0.66], night); set(U.uWin, [1.35, 1.5, 1.55], [0.05, 0.08, 0.18], night); set(U.uBulb, [1.0, 0.72, 0.38], [2.0, 1.35, 0.62], night); set(U.uSteam, [0.98, 0.95, 0.90], [0.86, 0.66, 0.46], night); U.uGive.value = 0.75 + 0.45 * night;
  }

  const act = { on: null }, api = { group, update, near, solids: SOLIDS, lights: LIGHTS, fades: FADES, stations: KITCHEN.stations, crowd: null, show(v) { on = !!v; group.visible = on; if (on) lit = -1; }, get action() { return null; }, get busy() { return ''; }, get view() { return null; }, hands() {}, pose() { return false; }, stop() {}, dispose() { group.removeFromParent(); garden.removeFromParent(); for (const n in geo) geo[n].dispose(); for (const o of own) o.dispose(); map.dispose(); } };
  function step() {}
  update(0, w?.camera, look.U?.night?.value || 0); return api;
}
