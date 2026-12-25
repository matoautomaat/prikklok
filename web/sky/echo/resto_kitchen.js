// CHEN'S GARDEN, the kitchen: hearths with living fire under copper hoods, steamers, roast ducks, the dumpling table, the herb garden.
//   const K = await createRestoKitchen({ w, look, at, plan, ... })
//   K.group                       metres of the site (resto_plan.js); whoever makes it hangs it in its place
//   K.update(dt, cam, night)      in every picture while you can look in; night 0..1      K.show(on)
//   K.near(x, z, lx, lz)          the swing door gives way for who stands at x, z and for the lens
//   K.action                      what you can do here, or null: { id, d, x, z, icon, label, use }. Two things: toss the wok, fold dumplings
//   K.busy, K.hands(r), K.pose(at, X), K.stop(), K.view   while you do it, the same as in resto_play.js      K.crowd = the people: a server takes your dish away
//   K.cut(o), K.layers(n, on)   for the kitchen game (kitchen/index.js): what of the room is left out (CUT of kitchen/plan.js, null: nothing), and the room in a layer of its own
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
uniform sampler2D map; uniform vec3 uDay, uEve, uFire, uWin, uBulb, uSky; uniform float uGive, uBreath; uniform vec4 uCut, uTop[4]; uniform float uTopY[4]; uniform mat4 uSite; uniform vec4 uRF, uRD, uRN, uRB; uniform vec4 uGlow;
varying vec3 vDay, vEve, vW, vN, vS; varying float vFire, vKind, vLev; varying vec2 vU;
float sg(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * smoothstep(b + s, b - s, x); }
vec3 sq(vec3 c) { return c * c * 2.0; }
// the kitchen game looks in from above: no hoods and lamps, no wall in front of the lens, nothing on the counters
bool gone(vec3 p) { if (p.y > uCut.x || p.x > uCut.y || p.z > uCut.z && p.y > uCut.w) return true; for (int i = 0; i < 4; i++) { vec4 b = uTop[i]; if (p.y > uTopY[i] && p.x > b.x && p.x < b.z && p.z > b.y && p.z < b.w) return true; } return false; }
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
  if (uCut.x > 0.0 && gone(vS)) discard;
  vec3 E = normalize(cameraPosition - vW), N = normalize(vN + E * 1e-4), day = vDay, eve = vEve; float fire = vFire, kind = floor(vKind + 0.5), lev = vLev; vec4 tx = texture2D(map, vU); vec3 alb = tx.rgb;
  if (kind > 14.5) { vec2 m = vS.xz / 1.6, l = clamp((vS.xz - uRB.xy) / uRB.zw, 0.004, 0.996); alb = textureGrad(map, uRF.xy + (0.004 + 0.992 * fract(m)) * uRF.zw, dFdx(m) * uRF.zw, dFdy(m) * uRF.zw).rgb; day = sq(pow(texture2D(map, uRD.xy + l * uRD.zw).rgb, vec3(0.4545))); eve = sq(pow(texture2D(map, uRN.xy + l * uRN.zw).rgb, vec3(0.4545))); fire = sq(pow(texture2D(map, uRL2).rgb, vec3(0.4545))).r; kind = 1.0; lev = 0.75; }
  #ifdef GLASS
    if (dot(N, E) < 0.0) N = -N; vec3 Ng = normalize(mat3(uSite) * N), Eg = normalize(mat3(uSite) * E), m = mirror(vS, reflect(-Eg, Ng), 0.02); float f = pow(1.0 - clamp(dot(N, E), 0.0, 1.0), 3.0); gl_FragColor = vec4(skFog(m * 0.8 + 0.02, vW), 0.05 + 0.5 * f + 0.10 * smoothstep(0.55, 0.62, fract((vS.x + vS.z + vS.y * 0.7) * 0.42)) * (1.0 - f));
  #else
  if (kind == 5.0) { if (tx.a < 0.45) discard; if (dot(N, E) < 0.0) N = -N; } else if (dot(N, E) < 0.0) N = -N;
  vec3 Ns = normalize(mat3(uSite) * N), Es = normalize(mat3(uSite) * E); float nv = clamp(dot(N, E), 0.0, 1.0), fr = pow(1.0 - nv, 4.0);
  vec3 light = day * uDay + eve * uEve + uFire * fire; { float L = max(light.r, max(light.g, light.b)); if (L > 0.8) light *= (0.8 + 0.34 * (1.0 - exp((0.8 - L) / 0.34))) / L; } float form = 0.90 + 0.12 * Ns.y + 0.07 * Ns.x; /* the table under the window stays wood, not white */ vec3 col = alb * light * form;
  if (kind == 6.0) col = alb * alb * (0.6 + 2.6 * lev) * uBreath + col * 0.2; // embers
  else if (kind == 4.0) col = mix(col, alb * (0.55 + 0.75 * uGive), lev); // what gives light itself
  else if (kind == 3.0) { vec3 m = mirror(vS, reflect(-Es, Ns), 0.10 - 0.05 * lev); float b = dot(m, vec3(0.33)); m = m * (0.75 + 0.5 * smoothstep(0.35, 0.75, b)); vec3 flat_ = mix(alb, vec3(dot(alb, vec3(0.45, 0.40, 0.15))) * alb / (dot(alb, vec3(0.34)) + 0.02), 0.35); col = flat_ * (light * 0.42 + m * (0.60 + 0.95 * lev)) + m * (0.06 + 0.34 * fr) * lev; } // metal colours what it mirrors
  else if (kind == 1.0 || kind == 2.0) { float g = kind == 2.0 ? 0.045 + 0.55 * fr : 0.02 + 0.34 * fr; vec3 m = mirror(vS, reflect(-Es, Ns), kind == 2.0 ? 0.03 : 0.16); col = mix(col, m, g * lev); if (kind == 2.0) col += m * smoothstep(0.7, 1.2, dot(m, vec3(0.33))) * 0.22 * lev; }
  col += alb * vec3(1.0, 0.72, 0.42) * pow(1.0 - nv, 3.0) * 0.10 * (0.4 + fire); // a warm edge, as in a painting
  gl_FragColor = vec4(skFog(min(max(col, 0.0), 1.7), vW), 1.0);
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`.replace('uRL2)', 'uRL.xy + l * uRL.zw)').replace('uRB; ', 'uRB, uRL; ');

// fire, steam and soft light: cards that turn to the lens. aA: where they start and what they are; aB: wide, high, phase, whose fire
const FV = `attribute vec4 aA, aB; uniform float uT; uniform vec4 uPow, uHot, uCut; varying vec2 vC; varying float vK, vP, vA; varying vec3 vW;
void main() {
  vK = floor(aA.w); vP = aB.z; vec2 c = position.xy; vec3 o = aA.xyz; float w = aB.x, h = aB.y, age = 0.0; vA = 1.0; int who = int(aB.w + 0.5); float pow_ = who == 0 ? uPow.x : who == 1 ? uPow.y : who == 2 ? uPow.z : who == 3 ? uPow.w : who == 4 ? uHot.x : 1.0;
  if (uCut.x > 0.0 && (o.y > 0.9 || vK > 0.5)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } // the kitchen game: only the fire below, in the hearths
  vec3 O = (modelMatrix * vec4(o, 1.0)).xyz, to = cameraPosition - O; vec3 side, up = vec3(0.0, 1.0, 0.0);
  if (vK < 0.5) { h *= (0.80 + 0.20 * sin(uT * (4.2 + 2.0 * fract(vP * 3.7)) + vP * 9.0)) * pow_; w *= 0.8 + 0.2 * pow_; side = normalize(vec3(to.z, 0.0, -to.x)); vA = min(1.0, pow_ * 1.5); }
  else if (vK < 1.5) { age = fract(uT * (0.16 + 0.05 * fract(vP * 5.1)) + vP); O += vec3(0.10 * sin(vP * 40.0 + uT * 0.7) * age, age * h * 2.6, 0.10 * cos(vP * 31.0 + uT * 0.6) * age); w *= 0.45 + 1.2 * age; h = w; vA = smoothstep(0.0, 0.16, age) * (1.0 - age) * (1.0 - age) * 1.5 * pow_; side = normalize(vec3(to.z, 0.0, -to.x)); up = normalize(cross(to, side)); }
  else { side = normalize(vec3(to.z, 0.0, -to.x)); up = normalize(cross(to, side)); O += normalize(to) * 0.12; vA = pow_ * (0.92 + 0.08 * sin(uT * 9.0 + vP * 7.0) * (vK < 2.5 ? 1.0 : 0.0)); }
  vC = c; float lift = vK < 0.5 ? c.y : c.y - 0.5; vec3 P = O + side * (c.x - 0.5) * w + up * lift * h; vW = P; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }`;
const FF = pars => `${pars}
uniform float uT, uNight; uniform vec3 uSteam; varying vec2 vC; varying float vK, vP, vA; varying vec3 vW;
float hs(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec4 o; vec2 c = vC;
  if (vK < 0.5) { // a painted flame in four soft tones
    float t = uT * 1.25 + vP * 17.0, y = c.y, x = (c.x - 0.5) * 2.0 + (ns(vec2(vP * 9.0, y * 1.6 - t)) - 0.5) * 1.1 * y + sin(t * 2.1 + y * 3.0) * 0.12 * y, n = ns(vec2(c.x * 3.0 + vP * 5.0, y * 2.6 - t * 2.0)) * 0.65 + ns(vec2(c.x * 6.0 - vP * 3.0, y * 5.0 - t * 3.2)) * 0.35;
    float w = 0.62 * sqrt(clamp(y / 0.2, 0.0, 1.0)) * sqrt(max(0.0, 1.0 - pow(max(0.0, y - 0.2) / 0.8, 1.3))) + 0.001, v = 1.0 - x * x / (w * w) - (1.0 - n) * (0.25 + 1.15 * y), a = smoothstep(0.0, 0.22, v) * (1.0 - 0.35 * y), h = v + 0.28 * (1.0 - y) - 0.1; // a drop, round below, that bends and lets go of small tongues
    vec3 col = mix(vec3(0.80, 0.09, 0.01), vec3(1.0, 0.24, 0.02), smoothstep(0.02, 0.30, h)); col = mix(col, vec3(1.0, 0.50, 0.06), smoothstep(0.30, 0.62, h)); col = mix(col, vec3(1.0, 0.78, 0.28), smoothstep(0.66, 1.0, h));
    o = vec4(col, a * 0.92 * vA); }
  else if (vK < 1.5) { vec2 q = (c - 0.5) * 2.0; float r = length(q), n = ns(q * 1.7 + vP * 13.0 + vec2(0.0, -uT * 0.35)) * 0.6 + ns(q * 3.6 - vP * 7.0 + vec2(uT * 0.1, -uT * 0.5)) * 0.4, a = smoothstep(1.0, 0.25, r + (n - 0.5) * 0.9) * vA * 0.34; o = vec4(uSteam * (0.86 + 0.2 * n), a); }
  else { float r = length(c - 0.5) * 2.0, a = pow(max(0.0, 1.0 - r), 2.2) * vA * (vK < 2.5 ? 0.20 + 0.22 * uNight : 0.07 + 0.26 * uNight); gl_FragColor = vec4((vK < 2.5 ? vec3(1.0, 0.56, 0.24) : vec3(1.0, 0.78, 0.50)) * a, a * 0.75); return; } // glow: straight to the screen, and it takes away what it gives, so nothing burns out
  gl_FragColor = o;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a; // only now: a colour made thin before it goes to the screen comes out far too bright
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
  const U = { map: { value: map }, uPiv: { value: piv }, uT: { value: 0 }, uWok: v4(0, 0, 0, 0), uFood: { value: 1 }, uDoor: { value: new THREE.Vector2() }, uSite: { value: new THREE.Matrix4() }, uDay: v3(), uEve: v3(), uFire: v3(), uWin: v3(), uBulb: v3(), uSky: v3(), uGive: { value: 1 }, uBreath: { value: 1 }, uRF: { value: reg(info.regions.floor) }, uRD: { value: reg(info.regions.day) }, uRN: { value: reg(info.regions.night) }, uRL: { value: reg(info.regions.fire) }, uRB: v4(X0, Z0, X1 - X0, Z1 - Z0), uPow: v4(1, 1, 1, 1), uHot: v4(0, 0, 0, 0), uNight: { value: 0 }, uSteam: v3(), uCut: v4(0, 0, 0, 0), uTop: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uTopY: { value: [9, 9, 9, 9] } };
  const mat = (name, defines = {}, more = {}) => { const m = new THREE.ShaderMaterial({ name: 'kitchen:' + name, vertexShader: VERT, fragmentShader: FRAG(look.glsl.pars), uniforms: { ...look.glsl.uniforms, ...U }, defines, ...more }); own.push(m); return m; };
  const paint = mat('paint'), out = mat('herbs', {}, { side: THREE.DoubleSide }), glass = mat('glass', { GLASS: 1 }, { transparent: true, depthWrite: false }); paint.userData.whole = false;
  const BIG = 4 / 8192, SMALL = 0.25 / 8192, add = (n, m, to) => { const o = new THREE.Mesh(geo[n], m); o.name = n; o.scale.setScalar(BIG); o.position.fromArray(info.off); o.matrixAutoUpdate = false; o.updateMatrix(); to.add(o); return o; };
  add('room', paint, group); add('move', paint, group); add('herbs', out, garden).receiveShadow = false; add('glass', glass, group).renderOrder = 2; (env.group || group).add(garden);

  // ------------------------------------------------------------ fire and steam
  const cards = [], card = (x, y, z, kind, wide, high, who = 9) => cards.push([x, y, z, kind, wide, high, (cards.length * 0.6180339) % 1, who]), WOK = info.woks, low = look.tier === 'low';
  WOK.forEach(([x, y, z], i) => { const r = i ? 0.35 : 0.14, n = low ? 7 : 11; for (let j = 0; j < n; j++) { const a = j / n * PI * 2; card(x + cos(a) * r, y - 0.03, z + sin(a) * r, 0, i ? 0.27 : 0.17, i ? 0.27 + 0.09 * ((j * 0.618) % 1) : 0.19, i); } card(x + 0.12, y + 0.12, z, 2, 1.5, 1.2, i); });
  info.mouths.forEach(([x, y, z], i) => { for (let j = 0; j < 3; j++) card(x - 0.16 + 0.05 * (j % 2), y - 0.01, z + (j - 1) * 0.15, 0, 0.30, 0.29 + 0.07 * (j === 1)); card(x + 0.06, y + 0.2, z, 2, 0.95, 0.85); });
  { const [x, y, z] = WOK[3]; for (let j = 0; j < 5; j++) card(x + 0.02 * j, y + 0.04, z + (j - 2) * 0.14, 0, 0.50, 0.80 + 0.12 * ((j * 0.618) % 1), 4); card(x + 0.3, y + 0.5, z, 2, 2.4, 2.2, 4); } // the big flame when you toss
  for (const [i, n] of [[1, 5], [2, 6], [3, 4]]) for (let j = 0; j < (low ? 3 : n); j++) card(WOK[i][0] + 0.1 * cos(j * 2.4), WOK[i][1] + 0.2, WOK[i][2] + 0.1 * sin(j * 2.4), 1, 0.36, 0.36); // steam
  for (const [x, y, z] of info.steam) for (let j = 0; j < (low ? 3 : 5); j++) card(x + 0.13 * cos(j * 2.4), y + 0.02, z + 0.13 * sin(j * 2.4), 1, 0.34, 0.30);
  for (const [x, y, z] of LAMPS) card(x, y, z, 3, 1.5, 1.5); const COVER = cards.length; for (let j = 0; j < 4; j++) card(0, -9, 0, 1, 0.32, 0.3); // the last ones: over what you make yourself
  const fireG = new THREE.InstancedBufferGeometry(), A = new THREE.InstancedBufferAttribute(new Float32Array(cards.length * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(cards.length * 4), 4); fireG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); fireG.setIndex([0, 1, 2, 0, 2, 3]); cards.forEach((c, i) => { A.setXYZW(i, c[0], c[1], c[2], c[3] + 0.1); B.setXYZW(i, c[4], c[5], c[6], c[7]); }); fireG.setAttribute('aA', A); fireG.setAttribute('aB', B); fireG.instanceCount = cards.length; fireG.boundingSphere = new THREE.Sphere(new THREE.Vector3((X0 + X1) / 2, 1.6, (Z0 + Z1) / 2), 6.6); fireG.boundingBox = new THREE.Box3(new THREE.Vector3(X0, 0, Z0), new THREE.Vector3(X1, 3.6, Z1));
  const fireM = new THREE.ShaderMaterial({ name: 'kitchen:fire', vertexShader: FV, fragmentShader: FF(look.glsl.pars), uniforms: { ...look.glsl.uniforms, uT: U.uT, uPow: U.uPow, uHot: U.uHot, uNight: U.uNight, uSteam: U.uSteam, uCut: U.uCut }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); fireM.userData.whole = true; const flames = new THREE.Mesh(fireG, fireM); flames.name = 'fire'; flames.renderOrder = 3; flames.frustumCulled = false; /* resto.js looks at the points, and these stand elsewhere */ group.add(flames); own.push(fireM, fireG);

  // ------------------------------------------------------------ day and evening, the swing door
  let on = true, lit = -1, time = 0; const door = { a: 0, v: 0, to: 0, side: 1 }, D = DOORS.kitchen, DZ = (D[1] + D[3]) / 2, set = (o, a, b, k) => o.value.set(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k));
  function near(x, z, lx = x, lz = z) { // open while you or the lens are near, or on different sides of it
    const by = (a, b) => abs(a - D[0] - 0.05) < 1.6 && abs(b - DZ) < 1.7, across = (x > D[0]) !== (lx > D[0]) && abs(z - DZ) < 3 && abs(x - D[0]) < 5, open = by(x, z) || across || by(lx, lz) && abs(x - D[0]) < 5; if (open && !door.to && abs(door.a) < 0.5) door.side = x > D[0] ? -1 : 1; door.to = open ? 1 : 0; // it swings away from you
  }
  function update(dt, cam, night = 0) {
    time += dt; U.uT.value = time % 1000; if (act.on) step(dt); else if (on) seek(dt);
    { const n = max(1, Math.ceil(dt / 0.02)); for (let i = 0; i < n; i++) { const h = dt / n; door.v += ((door.to * door.side * 1.42 - door.a) * 34 - door.v * (door.to ? 9 : 5)) * h; door.a += door.v * h; } U.uDoor.value.set(door.a, -door.a); }
    if (!on && !act.on) { if (garden.visible) tone(night); return; } group.updateWorldMatrix(true, false); U.uSite.value.copy(group.matrixWorld).invert(); tone(night);
    const f = 0.9 + 0.07 * sin(time * 7.3) + 0.05 * sin(time * 12.7 + 1) + 0.04 * sin(time * 23.1), b = U.uHot.value.x; U.uBreath.value = f + b * 0.3; set(U.uFire, [0.62, 0.30, 0.10], [1.05, 0.50, 0.17], night); U.uFire.value.multiplyScalar(f + b * 0.8);
  }
  function tone(night) {
    if (abs(night - lit) < 0.004) return; lit = night; U.uNight.value = night; set(U.uDay, [1.12, 1.09, 1.03], [0.05, 0.06, 0.13], night); set(U.uEve, [0.34, 0.30, 0.24], [1.02, 0.86, 0.66], night); set(U.uWin, [1.35, 1.5, 1.55], [0.05, 0.08, 0.18], night); set(U.uBulb, [1.0, 0.72, 0.38], [2.0, 1.35, 0.62], night); set(U.uSteam, [0.98, 0.95, 0.90], [0.86, 0.66, 0.46], night); U.uGive.value = 0.75 + 0.45 * night;
  }

  const act = { on: null };

  // ============================================================ what you do yourself: toss the wok, fold dumplings
  // small parts from the pack in one mesh, laid down anew in every picture while you are busy
  const parts = {}; for (const n in geo) if (n.startsWith('p_')) { const g = geo[n], a = g.attributes, c = a.position.count, q = parts[n.slice(2)] = { n: c, I: g.index.array, P: new Float32Array(c * 3), N: new Float32Array(c * 3), L: new Uint8Array(c * 4), E: new Uint8Array(c * 4), T: new Float32Array(c * 2) }; for (let i = 0; i < c; i++) { q.P.set([a.position.getX(i) * SMALL, a.position.getY(i) * SMALL, a.position.getZ(i) * SMALL], i * 3); q.N.set([a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)], i * 3); q.T.set([a.uv.getX(i), a.uv.getY(i)], i * 2); q.L.set([a.aL.getX(i) * 255, a.aL.getY(i) * 255, a.aL.getZ(i) * 255, a.aL.getW(i) * 255], i * 4); q.E.set([a.aE.getX(i), a.aE.getY(i), a.aE.getZ(i), a.aE.getW(i)], i * 4); } }
  const MV = 2600, MI = 9000, made = new THREE.BufferGeometry(), buf = (n, a, k, norm) => { const b = new THREE.BufferAttribute(a, k, norm); b.setUsage(THREE.DynamicDrawUsage); made.setAttribute(n, b); return a; }; const BP = buf('position', new Float32Array(MV * 3), 3), BN = buf('normal', new Int8Array(MV * 4), 4, true), BU = buf('uv', new Float32Array(MV * 2), 2), BL = buf('aL', new Uint8Array(MV * 4), 4, true), BE = buf('aE', new Uint8Array(MV * 4), 4); buf('aG', new Uint8Array(MV * 4), 4, true); const BI = new Uint16Array(MI); made.setIndex(new THREE.BufferAttribute(BI, 1)); made.boundingSphere = new THREE.Sphere(new THREE.Vector3(-22, 1.4, -1), 5);
  const mine = new THREE.Mesh(made, paint); mine.name = 'yours'; mine.visible = mine.frustumCulled = false; group.add(mine); own.push(made); let nv = 0, ni = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), PO = new THREE.Vector3(), SC = new THREE.Vector3(), V = new THREE.Vector3();
  function put(n, x, y, z, yaw = 0, s = 1, tip = 0, roll = 0, k = 0, glow = 1) { // k: the dumpling, how far its edge is closed
    const q = parts[n], b = n === 'fold0' ? parts.fold1 : null; if (nv + q.n > MV || ni + q.I.length > MI) return; M.compose(PO.set(x, y, z), Q.setFromEuler(EU.set(tip, yaw, roll, 'YXZ')), SC.setScalar(s)); for (let i = 0; i < q.I.length; i++) BI[ni++] = q.I[i] + nv;
    for (let i = 0; i < q.n; i++, nv++) { let g = 0; if (b) g = ease(clamp((k * 1.14 - i % 25 / 24) / 0.14)); const j = i * 3, B = b || q; V.set(mix(q.P[j], B.P[j], g), mix(q.P[j + 1], B.P[j + 1], g), mix(q.P[j + 2], B.P[j + 2], g)).applyMatrix4(M); BP[nv * 3] = V.x; BP[nv * 3 + 1] = V.y; BP[nv * 3 + 2] = V.z; V.set(mix(q.N[j], B.N[j], g), mix(q.N[j + 1], B.N[j + 1], g), mix(q.N[j + 2], B.N[j + 2], g)).applyQuaternion(Q).normalize(); BN[nv * 4] = V.x * 127; BN[nv * 4 + 1] = V.y * 127; BN[nv * 4 + 2] = V.z * 127; BU[nv * 2] = q.T[i * 2]; BU[nv * 2 + 1] = q.T[i * 2 + 1]; for (let c = 0; c < 4; c++) { BL[nv * 4 + c] = min(255, q.L[i * 4 + c] * glow); BE[nv * 4 + c] = c < 3 ? min(255, q.E[i * 4 + c] * 0.85 * glow) : q.E[i * 4 + 3]; } }
  }
  const lay = () => { for (const n in made.attributes) made.attributes[n].needsUpdate = true; made.index.needsUpdate = true; made.setDrawRange(0, ni); mine.visible = ni > 0; };
  const steam = (x, y, z, k) => { for (let j = 0; j < 4; j++) { A.setXYZW(COVER + j, x + 0.1 * cos(j * 2.4), k ? y : -9, z + 0.1 * sin(j * 2.4), 1.1); B.setX(COVER + j, 0.34 * k); } A.needsUpdate = B.needsUpdate = true; };

  // ---- the figure: an arm that reaches for a point (as in resto_play.js), and a back that bends
  const F = { x: 0, y: F0, z: 0, yaw: 0, k: 0, lean: 0, nod: 0, l: [0, 0, 0], r: [0, 0, 0], face: undefined }, q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3_ = new THREE.Vector3(), pole = new THREE.Vector3(), AX = new THREE.Vector3(1, 0, 0), DOWN = { l: new THREE.Vector3(cos(0.8727), -sin(0.8727), 0), r: new THREE.Vector3(-cos(0.8727), -sin(0.8727), 0) }, UPPER = 0.222, FORE = 0.265;
  function reach(by, s, T, k) { // T: to its left, up, ahead
    const up = by['upperarm_' + s], fore = by['forearm_' + s], hand = by['hand_' + s], fing = by['fingers_' + s]; if (!up || k < 0.01) return; v0.set(0, 0, 0); q0.identity(); for (const n of ['hips', 'spine', 'chest', 'shoulder_' + s]) { v0.add(v1.copy(by[n].position).applyQuaternion(q0)); q0.multiply(by[n].quaternion); } v0.add(v1.copy(up.position).applyQuaternion(q0));
    v1.set(T[0], T[1], T[2]).sub(v0); const d = clamp(v1.length(), 0.1, UPPER + FORE - 0.004), c = (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d); v1.normalize(); pole.set(s === 'l' ? 0.7 : -0.7, -1, -0.35); pole.addScaledVector(v1, -pole.dot(v1)).normalize(); v2.copy(v1).multiplyScalar(c).addScaledVector(pole, sqrt(max(0, 1 - c * c))); v3_.copy(v1).multiplyScalar(d).addScaledVector(v2, -UPPER).normalize();
    q1.setFromUnitVectors(DOWN[s], v2); q2.setFromUnitVectors(DOWN[s], v3_); fore.quaternion.slerp(q3.copy(q1).invert().multiply(q2), k); up.quaternion.slerp(q0.invert().multiply(q1), k); hand.quaternion.slerp(q2.identity(), k); fing?.quaternion.slerp(q2.setFromAxisAngle(v3_.set(0, 0, 1), (s === 'l' ? -1 : 1) * 0.8), k);
  }
  const bend = by => { if (F.k < 0.01) return; for (const [n, a] of [['spine', F.lean], ['head', F.nod]]) by[n]?.quaternion.multiply(q2.setFromAxisAngle(AX, a * F.k)); reach(by, 'l', F.l, F.k); reach(by, 'r', F.r, F.k); };
  const hand = (o, x, y, z) => { const dx = x - F.x, dz = z - F.z, s = sin(F.yaw), c = cos(F.yaw); o[0] = dx * c - dz * s; o[1] = y - F.y; o[2] = dx * s + dz * c; };

  // ---- two rings: tap when the big one meets the small one
  const ringG = new THREE.RingGeometry(0.86, 1, 48), rings = [0, 1].map(() => { const m = new THREE.MeshBasicMaterial({ color: '#fff4d6', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }), o = new THREE.Mesh(ringG, m); m.userData.whole = true; o.renderOrder = 7; o.visible = o.frustumCulled = false; group.add(o); own.push(m); return o; }); own.push(ringG);
  const cue = (x, y, z, r, far, a) => { rings.forEach((o, i) => { o.visible = a > 0.02; o.position.set(x, y, z); o.quaternion.copy(w.camera.quaternion); o.scale.setScalar(r * (i ? 1 + clamp(far) * 1.3 : 1)); o.material.opacity = a * (i ? 1 - clamp(far) * 0.8 : 0.45); o.material.color.set(far < 0.16 ? '#ffe27a' : i ? '#ff9a2e' : '#ffffff'); }); };

  const { me, p, cam: held, input, ui, fx, you, X } = env, t = env.t, told = new Set(), say = (k, icon, one) => { if (one && told.has(k)) return; told.add(k); ui?.say?.(t('resto.' + k), { icon, ms: 2600 }); }, buzz = n => input?.tick?.(n), hear = (n, vol, pitch = 1) => env.audio?.play?.(n, { vol, pitch });
  const world = (x, y, z, o = {}) => { const c = cos(at.yaw), s = sin(at.yaw); o.x = at.x + x * c + z * s; o.y = at.y + y; o.z = at.z - x * s + z * c; return o; }, O = { x: 0, y: 0, z: 0 }, burst = (k, x, y, z, o) => { world(x, y, z, O); fx?.burst?.(k, O.x, O.y, O.z, o); };
  const H = { tap: false, held: true, slide: 0, down: false, lx: 0, ly: 0 }, W4 = WOK[3], TOP = F0 + 0.9, OUT = { id: 'out.kitchen', d: 0, x: 0, z: 0, icon: 'back', label: '', use: () => { if (act.on) act.on.out = true; } }; let action = null, seekT = 0;
  // a finger anywhere on the picture counts too: a tap, and how far it slides (px)
  const finger = e => { if (!act.on || e.target?.closest?.('button')) return; if (e.type === 'pointerdown') { H.down = true; H.lx = e.clientX; H.ly = e.clientY; if (act.on.kind === 'wok') H.tap = true; } else if (e.type === 'pointermove') { if (H.down) { H.slide += hypot(e.clientX - H.lx, e.clientY - H.ly); H.lx = e.clientX; H.ly = e.clientY; } } else H.down = false; }, EV = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'], listen = v => { for (const k of EV) window[v ? 'addEventListener' : 'removeEventListener'](k, finger, { capture: true, passive: true }); };
  // a lens of its own while you work: beside the wok, or over the table with the fire behind you. It glides there from behind you and back
  const VIEW = { wok: { dist: 2.4, from: [-22.62, F0 + 1.74, W4[2] + 1.26], to: [-24.02, F0 + 1.14, W4[2] - 0.04] }, fold: { dist: 1.9, from: [-19.68, F0 + 1.80, -1.45], to: [-20.82, F0 + 0.88, -1.45] } }, LM = new THREE.Matrix4(), LQ = new THREE.Quaternion(), LA = new THREE.Vector3(), LB = new THREE.Vector3(), follow = held?.follow;
  if (follow) held.follow = function (...a) { const r = follow.apply(this, a), v = act.on && VIEW[act.on.kind], c = w.camera; if (v && F.k > 0) { world(...v.from, LA); world(...v.to, LB); LQ.setFromRotationMatrix(LM.lookAt(LA, LB, c.up)); c.position.lerp(LA, F.k); c.quaternion.slerp(LQ, F.k); c.updateMatrixWorld(); } return r; };
  const SPOTS = [{ kind: 'wok', x: -23.5, z: W4[2], r: 1.05, icon: 'bowl', yaw: -PI / 2 }, { kind: 'fold', x: -21.25, z: -1.5, r: 0.95, icon: 'dumpling', yaw: PI / 2 }];
  // a full plate goes to somebody who sits at a table; a server brings it
  function serve(kind) { const c = api.crowd || env.crowd, l = SEATS.filter(s => c?.taken?.(s.id)); if (l.length) c.serve?.(l[floor(Math.random() * l.length)].id, kind)?.catch?.(() => {}); }
  function start(s) {
    act.on = { kind: s.kind, s, t: 0, k: 0, n: 0, u: 9, prog: 0, pl: 0, out: false, bits: [], end: 0, hop: 9, lid: 0 }; H.tap = false; H.held = true; H.slide = 0; H.down = false; p.vx = p.vz = 0; input?.show?.(s.kind === 'wok' ? 'jump' : 'hand', 'back', true); OUT.label = t('resto.stop'); listen(true); F.k = 0; F.yaw = s.yaw; F.face = undefined;
    if (s.kind === 'wok') { F.x = -23.66; F.z = W4[2]; say('wok.how', 'bowl', true); turnTo(-PI / 2 - 0.55, 0.2); } else { F.x = -21.07; F.z = -1.5; say('fold.how', 'dumpling', true); turnTo(-PI / 2, 0.42); }
  }
  const turnTo = (yaw, pitch) => { if (held) { held.yaw = wrap(yaw + at.yaw); held.pitch = pitch; held.hands = 0.6; } };
  function done() { act.on = null; H.tap = false; listen(false); cue(0, 0, 0, 1, 1, 0); U.uHot.value.x = 0; U.uWok.value.set(0, 0, 0, 0); U.uFood.value = 1; nv = ni = 0; lay(); steam(0, 0, 0, 0); if (X) { X.anim = null; X.bend = null; X.face = undefined; } action = null; seekT = 0; }
  const BITS = ['noodle', 'noodle', 'noodle', 'pepper', 'green', 'carrot', 'noodle', 'shrimp', 'mush', 'noodle', 'green'];
  const DO = {
    wok(a, dt) { // a flame that rises and falls; tap: everything flies up and falls back. After three good ones a big flame, and a plate that goes to a table
      const BEAT = 1.7, AIR = 0.95, [x, y, z] = W4, hot = U.uHot.value; a.u += dt; const air = a.u < AIR, f = (a.t / BEAT) % 1, rise = f > 0.5 ? ease((f - 0.5) * 2) : ease(1 - min(1, f * 4)), end = a.n >= 3;
      if (H.tap && !air && !end && a.t > 0.4) { const e = min(f, 1 - f) * BEAT, good = e < 0.26; a.u = 0; a.good = good; if (good) a.n++; a.high = good ? 0.78 + 0.1 * a.n : 0.42; a.bits = Array.from({ length: low ? 18 : 28 }, (_, i) => { const r = 0.22 * sqrt(Math.random()), b = Math.random() * PI * 2; return [BITS[i % BITS.length], r * cos(b), r * sin(b), a.high * (0.62 + 0.5 * Math.random()), Math.random() * 6, 4 + 7 * Math.random(), (Math.random() - 0.5) * 0.3, 1 + 0.35 * Math.random()]; }); buzz(good ? 14 : 7); hear('steam', 0.4, 0.8); if (good) burst('glow', x, y + 0.4, z, { scale: 0.35 }); if (a.n >= 3) a.end = 0; }
      const v = clamp(a.u / 0.34), jerk = air || a.u < 1.2 ? sin(v * PI) : 0, idle = air ? 0 : sin(a.t * 5.2) * 0.012; U.uWok.value.set(jerk * 0.10 + idle, jerk * 0.09, 0, -jerk * 0.42 + idle * 0.8); U.uFood.value = air ? 0.35 : mix(0.35, 1, clamp((a.u - AIR) * 7));
      nv = ni = 0; if (air) for (const [n, bx, bz, h, r, s, dx, k] of a.bits) { const g = a.u / AIR, up = 4 * h * g * (1 - g); put(n, x + bx * (0.7 + 0.5 * sin(g * PI)) + dx * sin(g * PI) * 0.5, y + 0.12 + up, z + bz * (0.7 + 0.6 * sin(g * PI)), r + a.u * s, 1.7 * k, a.u * s * 1.3, a.u * s * 0.7, 0, 1.15); } if (a.was && !air) { hear('steam', 0.3, 1.1); buzz(5); steam(x, y + 0.2, z, 1); } a.was = air;
      let blaze = end ? 0 : rise * 0.55; if (end) { if (!air) { a.end += dt; if (a.end < 0.1 && !a.lit) { a.lit = true; hear('lantern', 0.3); buzz(26); burst('stars', x + 0.2, y + 0.9, z); F.face = 'joy'; say('wok.done', 'heart'); serve(Math.random() < 0.5 ? 'noodles' : 'rice'); } blaze = a.end < 1.6 ? 1.25 * sin(min(1, a.end / 0.5) * PI / 2) * (1 - ease(clamp((a.end - 0.9) / 0.7))) : 0; const g = ease(clamp((a.end - 0.5) / 0.6)); if (g > 0) { const px = x + 0.33 * g, py = y + 0.15 + 0.25 * sin(g * PI) - 0.14 * g, pz = z + 0.42 * g; put('dish', px, py, pz, 0.4, 0.5 + 0.75 * g, 0, 0, 0, 1.2); steam(px, py + 0.1, pz, g); } if (a.end > 3.4) a.out = true; } else blaze = 0.7; }
      hot.x += (blaze - hot.x) * (1 - Math.exp(-dt * (end ? 9 : 14))); if (!end) { if (air) cue(0, 0, 0, 1, 1, 0); else cue(x + 0.05, y + 0.30, z, 0.23, f > 0.45 ? (1 - f) / 0.55 : 1, a.k * (f > 0.45 ? 1 : 0.4)); } else cue(0, 0, 0, 1, 1, 0);
      lay(); const wx = x + 0.44 + U.uWok.value.x, wy = y + 0.20 + U.uWok.value.y + jerk * 0.10; hand(F.r, wx, wy, z - 0.07); hand(F.l, wx, wy, z + 0.07); if (end && a.end > 0.6) { hand(F.l, x + 0.45, y + 0.18, z + 0.38); } F.lean = 0.10 - jerk * 0.16; F.nod = air ? -0.28 * sin(a.u / AIR * PI) : 0.12;
    },
    fold(a, dt) { // slide along the edge, pleat by pleat. Five of them go into the basket, the lid on, steam
      const D = [-20.63, TOP + 0.004, -1.66], K = [-20.56, TOP + 0.002, -1.235], slot = i => [K[0] + 0.125 * cos(i * 1.2566 + 0.5), K[1] + 0.035, K[2] + 0.125 * sin(i * 1.2566 + 0.5)], end = a.n >= 5;
      if (!end && a.hop > 0.62) { const was = a.prog; a.prog = min(1, a.prog + H.slide / (innerWidth * 0.55) + (H.tap ? 0.145 : 0)); const pl = floor(a.prog * 7); if (pl > a.pl) { a.pl = pl; buzz(7); if (pl % 2) burst('dust', D[0], D[1] + 0.05, D[2] + 0.15 - 0.3 * a.prog, { scale: 0.12, n: 3 }); } if (a.prog >= 1 && was < 1) { a.hop = 0; a.from = a.n; buzz(14); } } H.slide = 0;
      nv = ni = 0; put('basket', ...K); for (let i = 0; i < a.n; i++) { const s = slot(i); put('small', ...s, i * 1.2566 + 0.5 + PI / 2, 1.3, 0, 0, 0, a.cooked ? 1.25 : 1); }
      if (a.hop < 0.62) { a.hop += dt; const g = clamp(a.hop / 0.5), e = ease(g), s = slot(a.n), y = mix(D[1], s[1], e) + 0.26 * sin(g * PI); put('fold0', mix(D[0], s[0], e), y, mix(D[2], s[2], e), PI / 2 - e * 0.6, mix(1, 0.52, e), 0, sin(g * PI) * 0.3, 1); if (a.hop >= 0.62) { a.n++; a.prog = 0; a.pl = 0; burst('glow', ...s, { scale: 0.2 }); if (a.n >= 5) a.end = 0; } } else if (!end) put('fold0', D[0], D[1], D[2], PI / 2, ease(clamp(a.t * 3 - 0.3)), 0, 0, a.prog, 1.05);
      if (end) { a.end += dt; const e = a.end, down = ease(clamp(e / 0.45)), up = ease(clamp((e - 2.5) / 0.5)), ly = K[1] + 0.10 + 0.5 * (1 - down) + 0.35 * sin(up * PI) - 0.09 * up, lz = K[2] - 0.55 * up, lx = K[0] - 0.02 * up; put('lid', lx, ly, lz, 0, 1, up * 0.12); if (e > 0.45) steam(K[0], K[1] + (up ? 0.14 : 0.2), K[2], min(1.5, (e - 0.45) * 1.4)); if (e > 0.45 && !a.lit) { a.lit = true; hear('steam', 0.3); } if (up > 0.2 && !a.cooked) { a.cooked = true; F.face = 'joy'; buzz(20); burst('stars', K[0], K[1] + 0.35, K[2]); say('fold.done', 'heart'); serve('dumplings'); } if (e > 5.2) a.out = true; }
      const at_ = 1 - a.prog, busy_ = !end && a.hop > 0.62; hand(F.l, D[0] - 0.09, D[1] + 0.06, D[2] - 0.13); hand(F.r, busy_ ? D[0] - 0.05 : K[0] - 0.14, D[1] + (busy_ ? 0.09 : 0.14), busy_ ? D[2] - 0.10 + 0.25 * at_ : K[2] + 0.02); F.lean = 0.34; F.nod = 0.30; lay();
    },
  };
  function step(dt) {
    const a = act.on; a.t += dt; if (hypot(p.x - at.x - a.s.x, p.z - at.z - a.s.z) > 6) return done(); a.k = clamp(a.k + (a.out ? -dt : dt) / 0.45); F.k = ease(a.k); if (a.out && a.k <= 0) return done(); DO[a.kind](a, dt); H.tap = false;
  }
  function seek(dt) { if ((seekT -= dt) > 0) return; seekT = 0.15; action = null; if (!p || !me || !p.ground || hypot(p.vx, p.vz) > 7) return; const c = cos(at.yaw), s = sin(at.yaw), dx = me.x - at.x, dz = me.z - at.z, x = dx * c - dz * s, z = dx * s + dz * c; for (const o of SPOTS) { const d = hypot(x - o.x, z - o.z); if (d < o.r && (!action || d < action.d)) action = { id: o.kind, kind: o.kind, d: max(0.1, d - 0.2), ...world(o.x + sin(o.yaw) * 0.5, F0, o.z), icon: o.icon, label: t('resto.' + o.kind), use: () => start(o) }; } }
  function pose(o, x) { // between where your runner stands and where you work
    const a = act.on; if (!a) return false; const k = F.k; world(F.x, F.y, F.z, O); o.x = mix(o.x, O.x, k); o.y = mix(o.y, O.y, k); o.z = mix(o.z, O.z, k); o.yaw = wrap(o.yaw + wrap(F.yaw + at.yaw - o.yaw) * k); o.vx = o.vy = o.vz = 0; o.moving = false; x.x = o.x; x.y = o.y; x.z = o.z; x.yaw = o.yaw; x.anim = null; x.face = F.face; x.bend = bend;
    const m = you?.motion; if (m && !m.bent) { const f = m.update; m.update = (c, dt, tt, e) => { f(c, dt, tt, e); e?.bend?.(you.bones); }; m.bent = true; } return true; // after the clip, before the clothes swing
  }
  const api = {
    group, update, near, pose, solids: SOLIDS, lights: LIGHTS, fades: FADES, stations: KITCHEN.stations, crowd: null, show(v) { on = !!v; group.visible = on; if (on) lit = -1; else if (act.on) done(); },
    get action() { return act.on ? (act.on.out ? null : OUT) : action; }, get busy() { return act.on ? act.on.kind : ''; }, get view() { return act.on ? VIEW[act.on.kind] : null; }, get state() { return act.on; },
    hands(r) { const j = !!r.jump; if (j && !H.held) H.tap = true; H.held = j; }, use() { (act.on ? OUT : action)?.use(); }, stop() { if (act.on) done(); },
    cut(o) { if (!o) { U.uCut.value.set(0, 0, 0, 0); return; } U.uCut.value.set(o.y, o.east, ...o.south); for (let i = 0; i < 4; i++) { const b = o.tops[i]; U.uTopY.value[i] = b ? b[4] : 99; if (b) U.uTop.value[i].set(b[0], b[1], b[2], b[3]); } },
    layers(n, v) { const b = 1 << n; for (const o of group.children) if (o.name === 'room' || o.name === 'move' || o.name === 'fire') { const u = o.userData; /* mask: resto.js put it aside while the mesh is out of the picture */ if (u.mask) u.mask = v ? u.mask | b : u.mask & ~b; if (o.layers.mask) o.layers.mask = v ? o.layers.mask | b : o.layers.mask & ~b; } },
    dispose() { api.stop(); if (follow) held.follow = follow; group.removeFromParent(); garden.removeFromParent(); for (const n in geo) geo[n].dispose(); for (const o of own) o.dispose(); map.dispose(); },
  };
  update(0, w?.camera, look.U?.night?.value || 0); return api;
}
