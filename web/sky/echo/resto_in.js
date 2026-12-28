// CHEN'S GARDEN, the rooms inside: entrance, front room, south room, veranda and bar room, with everything that stands on the tables.
//   const inn = await createRestoIn({ w, look, at })
//   inn.loose                          the dishes, on the tables of the terrace too, and what servers carry: hangs beside the group, for it stays when the rooms are not drawn. inn.outside(camera, night): then every frame instead of update
//   inn.group                          metres of the site (resto_plan.js); whoever makes it hangs it in its place
//   inn.update(dt, cam, night)         in every picture while you are near; night 0..1
//   inn.show(on)                       the rooms are there or not
//   inn.food(seat, kind | null, left)  what stands before that chair: noodles curry rice babi scampi dumplings soup duck rolls drink; left 1..0: how
//                                      much is still on the plate; null: a clean place with a folded napkin. seat: an id, or a seat of the terrace itself
//   inn.nudge(i, dx, dz)             chair i of the plan gives way by so many metres (0 0 = back in its place)
//   inn.fades                          boxes round every loose thing: { x, z, hx, hz, yaw, y0, y1 }
//   inn.bow(), inn.glow()              the clay warrior bows once; the lamps swell up and stay warm for a minute
//   inn.seats, inn.solids, inn.lights  plain data, inn.dispose()
// Shapes, sheet and light: art/sky/resto_in*.py. The light is followed there from wall to wall, for the day and for the lamps apart: walls, floors, ceilings and
// table tops have it in a picture (resto_light.webp), the rest in its points, a chair as light from six sides. Here it becomes day or evening. What polished
// things mirror (windows, lamps, the fire of the kitchen) is worked out in the shader: it looks where the mirrored line of sight goes.
import { piecesOf, STEPS } from './table_food.js';
import { createCarry } from './table_carry.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet, squeeze } from '../fetch.js';
import { breather } from './crowd_pack.js';
import { TABLES, KINDS, SEATS, COOLERS, TABLE_H, SEAT_H, FLOOR, CEIL, BAR, BUFFET, THINGS, WALL_W, DOORS, WINDOWS, INNER, ROOMS } from '../places/resto_plan.js';

export const FOODS = ['noodles', 'curry', 'rice', 'babi', 'scampi', 'dumplings', 'soup', 'duck', 'rolls', 'drink'];
const mid = (name, b, y, h) => ({ kind: 'box', name, x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, hx: (b[2] - b[0]) / 2, hz: (b[3] - b[1]) / 2, y, h }), post = (name, [x, z], r, h) => ({ kind: 'cyl', name, x, z, r, y: FLOOR + h, h });
const WALL = ROOMS.front.box[0], BACK = BAR.back[0] - 0.11, [, , , SOUTH] = ROOMS.south.box, { street, service } = DOORS; // WALL: between the front and the bar room; BACK: the wall behind the bar
// what you bump into. The walls themselves come from the plan (resto_solids.js); here is what stands in the rooms
export const SOLIDS = [
  ...TABLES.map(([id, , x, z, turn, kind]) => { const q = KINDS[kind], y = FLOOR + TABLE_H; return q.r ? { kind: 'cyl', name: 'table ' + id, x, z, r: q.r, y, h: TABLE_H } : { kind: 'box', name: 'table ' + id, x, z, hx: q.hx, hz: q.hz, yaw: turn, y, h: TABLE_H }; }),
  ...SEATS.map(s => ({ kind: 'cyl', name: 'seat ' + s.id, x: s.x - Math.sin(s.yaw) * 0.06, z: s.z - Math.cos(s.yaw) * 0.06, r: 0.2, y: FLOOR + 1.02, h: 1.02 })),
  mid('bar', [BAR.box[0] - 0.06, BAR.box[1], BAR.box[2] + 0.1, BAR.box[3]], FLOOR + BAR.h, BAR.h), mid('bar back', [BACK, BAR.box[1], BACK + 0.56, BAR.box[3]], FLOOR + 0.92, 0.92), mid('bar north', [ROOMS.bar.box[0], BAR.box[1] - 0.08, BAR.box[2] + 0.1, BAR.box[1]], 3.3, 3.3), mid('bar post', [BAR.box[0], service[1] - 0.09, WALL_W, service[1] + 0.02], 3, 3),
  mid('buffet', BUFFET.box, FLOOR + BUFFET.h, BUFFET.h), { kind: 'box', name: 'trolley', x: THINGS.trolley[0], z: THINGS.trolley[1], hx: 0.42, hz: 0.64, y: FLOOR + 1.42, h: 1.42 },
  post('warrior', THINGS.warrior, 0.3, 1.85), post('menu table', THINGS.menutable, 0.3, 0.76), post('lamp stand', THINGS.wardrobe, 0.15, 1.8), mid('chest', [-2.0, ROOMS.entry.box[1], -0.7, ROOMS.entry.box[1] + 0.46], FLOOR + 0.8, 0.8),
  mid('sill', [-0.36, WINDOWS.eastN[1], 0.1, ROOMS.front.box[3]], 1.05, 1.05), mid('sill', [-0.36, ROOMS.south.box[1], 0.1, SOUTH], 1.05, 1.05), // the wide sills
  ...COOLERS.map(p => post('cooler', p, 0.14, 0.88)),
];
const LAMPS = [[-8.9, -3.5], [-8.9, 2.0]]; // the two big lamps of the bar room
// lamps that light people up in the evening
export const LIGHTS = [...LAMPS.map(([x, z]) => [x, 2.8, z, 1.6]), ...TABLES.filter(t => /^(f[123]|s[123]|v[12])$/.test(t[0])).map(t => [t[2], 1.9, t[3], 0.8]), [-14.95, 1.9, 7.05, 1], [-6.35, 1.9, 6.25, 0.8], [-2.6, 2.9, 1.25, 1], [-12.3, 1.6, -2.9, 0.8]].map(([x, y, z, power]) => ({ x, y, z, power }));

// ------------------------------------------------------------ the light of the rooms
const n1 = v => (+v).toFixed(3), span = (q, a, b) => `sg(${q}, ${n1(Math.min(a, b))}, ${n1(Math.max(a, b))}, s)`, W = WINDOWS, D = DOORS, I = INNER, BIG = 5 / 8192, SMALL = 0.25 / 8192, SUN = [0.70, 0.50, 0.51];
const VERT = `attribute vec4 aL; varying vec4 vL; varying vec2 vU; varying vec3 vW, vN, vS; uniform mat4 uSite; uniform float uBow, uT; uniform vec3 uHero;
#ifdef CUBE
  attribute vec4 iA, iB, iC; // light from six sides: day and lamps from east, west, south, north; day from above and below, lamps from above and below
#endif
void main() { vec4 p = vec4(position, 1.0); vec3 n = normal; vL = aL; vU = uv;
  #ifdef CUBE
    p = instanceMatrix * p; n = normalize(mat3(instanceMatrix) * n); vec3 q2 = n * n; vec2 day = q2.x * (n.x > 0.0 ? vec2(iA.x, iB.x) : vec2(iA.y, iB.y)) + q2.z * (n.z > 0.0 ? vec2(iA.z, iB.z) : vec2(iA.w, iB.w)) + q2.y * (n.y > 0.0 ? iC.xz : iC.yw); vL.gb = day * vL.r; vL.r = 1.0;
  #endif
  #ifdef SWAY
    float hang = ${n1(CEIL)} - p.y * ${BIG}; p.xz += vec2(sin(uT * 0.9 + vL.r * 40.0) * 0.0065, cos(uT * 0.73 + vL.r * 61.0) * 0.0045) * hang / ${BIG}; vL.r = 1.0;
  #endif
  if (uBow > 0.001) { float k = length(modelMatrix[0].xyz); vec3 q = p.xyz * k; vec2 d = q.xz - uHero.xy; if (dot(d, d) < 0.17) { vec2 to = vec2(sin(uHero.z), cos(uHero.z)); float a = uBow * 0.75 * smoothstep(0.95, 1.3, q.y), f = dot(d, to), y = q.y - 1.05; d += to * (f * cos(a) + y * sin(a) - f); p.xyz = vec3(uHero.x + d.x, 1.05 + y * cos(a) - f * sin(a), uHero.y + d.y) / k; } } // the clay warrior bends at his belt
  p = modelMatrix * p; vW = p.xyz; vN = normalize(mat3(modelMatrix) * n); vS = (uSite * p).xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAG = (pars, tiles, hats) => `${pars}
#ifdef SHELL
  #define BASE 0.09
  uniform sampler2D uSheet; uniform vec4 uTile[${tiles}], uWide[${tiles}]; uniform vec3 uMean[${tiles}];
#else
  #define BASE 0.055
#endif
uniform sampler2D map; uniform vec3 uAmb, uDay, uLamp, uWin, uBulb, uFire; uniform vec2 uGlow; uniform vec3 uHat[${hats}]; uniform mat4 uSite;
varying vec4 vL; varying vec2 vU; varying vec3 vW, vN, vS;
float sg(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * smoothstep(b + s, b - s, x); }
// what a polished thing at p mirrors in the direction r: the windows (if no wall stands between), the ceiling, the lamps, the fire behind the round window
vec3 mirror(vec3 p, vec3 r) {
  float win = 0.0, s; bool west = p.x < ${n1(WALL)}, back = p.z > ${n1(ROOMS.veranda.box[1])};
  if (r.x > 0.01) { float t = -p.x / r.x; s = 0.03 + 0.035 * max(t, 0.0); vec3 q = p + r * t; float w = ${span('q.y', 1.12, 2.46)} * (${span('q.z', W.eastN[1], W.eastN[3])} + ${span('q.z', W.eastS[1], W.eastS[3])}) + ${span('q.y', 0.25, 2.8)} * ${span('q.z', street[1], street[3])}; w *= 1.0 - 0.8 * smoothstep(0.47 - 0.02 * t, 0.5, abs(fract(q.z / 1.72) - 0.5));
    if (west) { vec3 c = p + r * ((${n1(WALL)} - p.x) / r.x); w *= back ? ${span('c.z', D.archS[1], D.archS[3])} : max(${span('c.z', D.archN[1], D.archN[3])}, ${span('c.z', I.ledge[1], I.ledge[3])} * ${span('c.y', I.ledge[4], I.ledge[5])}); } win += w; }
  if (r.z > 0.01) { float z = west ? ${n1(W.gardenE[1])} : ${n1(W.south[1])}, t = (z - p.z) / r.z; s = 0.03 + 0.035 * max(t, 0.0); vec3 q = p + r * t; float w = west ? ${span('q.y', 1.12, 2.5)} * ${span('q.x', W.gardenE[0], W.gardenE[2])} + ${span('q.y', 0.25, 2.8)} * ${span('q.x', D.garden[0], D.garden[2])} : ${span('q.y', 1.12, 1.76)} * ${span('q.x', W.south[0], W.south[2])}; w *= 1.0 - 0.8 * smoothstep(0.47, 0.5, abs(fract(q.x / 1.64) - 0.5));
    if (west && !back) { vec3 c = p + r * ((${n1(ROOMS.veranda.box[1])} - p.z) / r.z); w *= ${span('c.x', D.stone[0], D.stone[2])}; } if (!west && p.z < ${n1(ROOMS.south.box[1])}) w = 0.0; win += w; }
  if (r.z < -0.01 && !west && p.z < ${n1(ROOMS.front.box[3])}) { float t = (${n1(W.north[1])} - p.z) / r.z; s = 0.03 + 0.035 * max(t, 0.0); vec3 q = p + r * t; win += ${span('q.y', 1.12, 2.46)} * ${span('q.x', W.north[0], W.north[2])}; }
  if (r.x < -0.01 && back) { float t = (${n1(W.west[0])} - p.x) / r.x; s = 0.03 + 0.035 * max(t, 0.0); vec3 q = p + r * t; win += west ? ${span('q.y', 1.35, 2.4)} * ${span('q.z', W.west[1], W.west[3])} : 0.0; }
  vec3 c = (uAmb * 1.6 + uLamp * 0.16 + uDay * 0.10) * mix(0.35, 1.0, smoothstep(-0.5, 0.35, r.y)) + uWin * min(win, 1.0);
  #ifndef LEAN
  if (r.x < -0.01 && west && !back) { float t = (${n1(BACK)} - p.x) / r.x; vec2 q = (p + r * t).zy - vec2(-3.25, 1.9); c += uFire * exp(-dot(q, q) * (2.4 / (1.0 + 0.1 * t))); }
  if (r.y > 0.05) { vec3 q = p + r * ((2.84 - p.y) / r.y); vec2 a = abs(q.xz - vec2(${n1(LAMPS[0][0])}, ${n1((LAMPS[0][1] + LAMPS[1][1]) / 2)})) - vec2(0.0, ${n1((LAMPS[1][1] - LAMPS[0][1]) / 2)}); if (west && !back) c += uBulb * exp(-dot(a, a) * 1.9); else { vec2 h = p.xz + r.xz * ((1.95 - p.y) / r.y); for (int i = 0; i < ${hats}; i++) { vec2 d = h - uHat[i].xz; c += uBulb * 0.55 * exp(-dot(d, d) * 9.0); } } }
  #endif
  return c;
}
void main() {
  vec3 E = normalize(cameraPosition - vW), N = normalize(vN + E * 1e-4), Ns = normalize(mat3(uSite) * N), Es = normalize(mat3(uSite) * E); float nv = clamp(dot(N, E), 0.0, 1.0), gloss = vL.a < 0.5 ? vL.a * 2.04 : 0.0, give = vL.a > 0.5 ? (vL.a - 0.51) * 2.04 : 0.0; vec3 day, lamp, alb; float open = vL.r;
  #ifdef SHELL
    int k = int(vL.r * 255.0 + 0.5); vec4 T = uTile[k], Z = uWide[k]; vec3 an = abs(Ns); bool flat_ = an.y > 0.75; vec2 m = flat_ ? vS.xz : vec2(an.x > an.z ? vS.z : vS.x, vS.y - max(Z.z, 0.0)); m /= vec2(Z.x * (0.5 + vL.b), Z.y); m.x += vL.g; if (!flat_) m.y = 1.0 - m.y;
    vec2 dx = dFdx(m) * T.zw, dy = dFdy(m) * T.zw, f = fract(m); float lod = log2(max(max(length(dx), length(dy)) * Z.w, 1e-4)); vec2 e = min(vec2(0.06), 0.6 * exp2(max(lod, 0.0)) / (T.zw * Z.w)); if (Z.z < -5.0) { f = 0.09 + 0.82 * abs(2.0 * fract(m * 0.5) - 1.0); dx *= 0.82; dy *= 0.82; } alb = mix(textureGrad(uSheet, T.xy + clamp(f, e, 1.0 - e) * T.zw, dx, dy).rgb, uMean[k], smoothstep(2.4, 4.2, lod));
    open = 1.0; if (k == 5 || k == 6) { // glossy tiles, 60 cm: each a little different, clouds in the glaze, soft worn joints. In the passage small grey ones
      float w = k == 5 ? 0.6 : 0.3; vec2 g = vS.xz / w, fw = fwidth(g), h = abs(fract(g) - 0.5), c = floor(g); float line = max(smoothstep(0.5 - 0.006 - fw.x, 0.5, h.x) / (1.0 + fw.x * 40.0), smoothstep(0.5 - 0.006 - fw.y, 0.5, h.y) / (1.0 + fw.y * 40.0)), one = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453), rim = smoothstep(0.40, 0.5, max(h.x, h.y)) * smoothstep(0.25, 0.05, max(fw.x, fw.y));
      vec3 cloud = mix(alb / uMean[k], textureGrad(uSheet, T.xy + (0.12 + 0.76 * abs(2.0 * fract(m * 0.18 + one * 0.6) - 1.0)) * T.zw, dx * 0.28, dy * 0.28).rgb / uMean[k], 0.5); alb = (k == 5 ? vec3(0.70, 0.675, 0.62) : vec3(0.60, 0.585, 0.56)) * mix(vec3(1.0), cloud, 1.4) * (0.95 + 0.07 * one) * (1.0 - 0.05 * rim); alb = mix(alb, k == 5 ? vec3(0.42, 0.36, 0.31) : vec3(0.30, 0.28, 0.27), line * 0.75); gloss *= 1.0 - line; }
    if (k == 7) alb = min(alb * 1.03 + 0.01, 1.0);
    vec2 half_ = vec2(vU.x * 0.5, vU.y); day = pow(texture2D(map, half_).rgb, vec3(2.2)); lamp = pow(texture2D(map, half_ + vec2(0.5, 0.0)).rgb, vec3(2.2));
  #else
    vec4 tx = texture2D(map, vU); alb = tx.rgb; if (dot(N, E) < 0.0) { Ns = -Ns; } day = vec3(vL.g); lamp = vec3(vL.b);
  #endif
  vec3 light = uAmb * open + uDay * day + uLamp * lamp; float lum = dot(light, vec3(0.3, 0.55, 0.15)); light *= mix(vec3(0.90, 0.94, 1.14), vec3(1.03, 1.0, 0.95), smoothstep(0.08, 0.75, lum)); // shade is cool, light is warm
  #ifndef SHELL
    light *= 0.94 + 0.07 * Ns.y + 0.05 * Ns.x;
  #endif
  vec3 col = alb * light; float fr = pow(1.0 - nv, 4.0);
  #ifdef GLASS
    float a; vec3 m2 = mirror(vS, reflect(-Es, Ns));
    if (tx.a < 0.97) { a = tx.a * (0.55 + 0.45 * fr); col = alb * (light * 0.6 + uWin * 0.22 + uGlow.y * give) + m2 * fr * 0.5; } else { a = clamp((0.10 + 0.75 * pow(1.0 - nv, 1.6)) * vL.a * 2.0 + dot(m2, vec3(0.12)), 0.0, 0.9); col = mix(alb * light, m2, 0.45) + m2 * 0.35; }
    gl_FragColor = vec4(skFog(col, vW), a);
  #else
    if (gloss > 0.02) { vec3 r = reflect(-Es, Ns), m2 = mirror(vS, r);
      #ifndef SHELL
        if (gloss > 0.97) { float st = 0.5 + 0.5 * sin(atan(r.z, r.x) * 2.0 + r.y * 2.6 + 0.8); st = smoothstep(0.12, 0.88, st); col = alb * mix(vec3(0.34, 0.26, 0.24), vec3(1.0), st) * (light * 0.4 + m2 * (0.45 + 0.9 * smoothstep(-0.05, 0.3, r.y) + 0.7 * smoothstep(0.55, 0.9, r.y))) + m2 * (fr * 0.35 + 0.22 * pow(st, 8.0)); } else // metal colours what it mirrors, in light and dark bands: in a white room it would be one flat colour
      #endif
      col = mix(col, m2, gloss * (BASE + 0.80 * fr)) + m2 * m2 * gloss * 0.05; }
    col += alb * give * uGlow.x; gl_FragColor = vec4(skFog(col, vW), 1.0);
  #endif
  gl_FragColor.rgb = min(max(gl_FragColor.rgb, 0.0), 1.6); // one wild dot would become a big flare in the bloom
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ------------------------------------------------------------ from the pack to what is drawn
async function shapes(look) {
  const load = async (name, colour) => { const s = colour ? sheet(new URL(`../assets/${name}.webp`, import.meta.url).href, look.tier, look.lean) : { url: new URL(`../assets/${name}.webp`, import.meta.url).href, most: 4096 }, t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; if (!colour) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.anisotropy = !colour ? 1 : look.tier === 'low' ? 2 : 6; once(t).needsUpdate = true; return t; };
  const [g, map, light] = await Promise.all([import('../look.js').then(m => m.loadPack('resto_in')), load('resto_in', true), load('resto_light', false)]), geo = {}; let info = null;
  g.scene.traverse(o => { if (o.userData?.seats) info = o.userData; if (!o.isMesh) return; const s = o.geometry, n = new THREE.BufferGeometry(); n.setAttribute('position', s.attributes.position); n.setAttribute('normal', s.attributes.normal); n.setAttribute('uv', s.attributes.uv); n.setAttribute('aL', s.attributes.color); n.setIndex(s.index); n.name = o.name; geo[o.name] = n; });
  await copies(geo, info, breather()); oneShell(geo); return { geo, map, light, info };
}
// the bare walls, floors and ceilings of the four parts of the house wear the same paint and are light (1,350 triangles together): one drawing instead of up to four
function oneShell(geo) {
  const l = Object.keys(geo).filter(n => /^shell_/.test(n)); if (l.length < 2) return; let nv = 0, ni = 0; for (const n of l) { nv += geo[n].attributes.position.count; ni += geo[n].index.count; }
  const P = new Int16Array(nv * 4), N = new Int8Array(nv * 4), U = new Uint16Array(nv * 2), L = new Uint8Array(nv * 4), X = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), { round } = Math; let v = 0, i = 0;
  for (const n of l) { const g = geo[n], { position: p, normal: m, uv: u, aL: a } = g.attributes; for (let j = 0; j < g.index.count; j++) X[i++] = g.index.getX(j) + v; for (let j = 0; j < p.count; j++, v++) { P.set([p.getX(j), p.getY(j), p.getZ(j)], v * 4); N.set([round(m.getX(j) * 127), round(m.getY(j) * 127), round(m.getZ(j) * 127)], v * 4); U.set([round(u.getX(j) * 65535), round(u.getY(j) * 65535)], v * 2); L.set([round(a.getX(j) * 255), round(a.getY(j) * 255), round(a.getZ(j) * 255), round(a.getW(j) * 255)], v * 4); } g.dispose(); delete geo[n]; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(P, 4), 3, 0, false)); o.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); o.setAttribute('aL', new THREE.BufferAttribute(L, 4, true)); o.setIndex(new THREE.BufferAttribute(X, 1)); o.name = 'shell_all'; geo.shell_all = o;
}
// things that are there more than once (table feet, bottles, glasses, coolers, orchids ...) lie in the pack one time; here every copy goes into the mesh of its room, with the light of its own place
async function copies(geo, info, breath) { // breath: now and then a picture in between, you are walking here
  const ROOM = ['room_north', 'room_south', 'room_bar', 'room_veranda', 'glass', 'hang'], K = SMALL / BIG, un = {}; for (const n of info.names) un[n] = geo['u_' + n];
  for (let r = 0; r < ROOM.length; r++) {
    await breath(); const list = info.copies.filter(c => c[1] === r); if (!list.length) continue; const base = geo[ROOM[r]]; let nv = base ? base.attributes.position.count : 0, ni = base ? base.index.count : 0; for (const c of list) { const g = un[info.names[c[0]]]; nv += g.attributes.position.count; ni += g.index.count; }
    const A = new Int16Array(nv * 4), B = new Int8Array(nv * 4), C = new Uint16Array(nv * 2), L = new Uint8Array(nv * 4), X = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
    if (base) { const { position: p, normal: n, uv: u, aL: l } = base.attributes; X.set(base.index.array); i = base.index.count; for (; v < p.count; v++) { if (v % 1500 === 1499) await breath(); A[v * 4] = p.getX(v); A[v * 4 + 1] = p.getY(v); A[v * 4 + 2] = p.getZ(v); B[v * 4] = n.getX(v) * 127; B[v * 4 + 1] = n.getY(v) * 127; B[v * 4 + 2] = n.getZ(v) * 127; C[v * 2] = u.getX(v) * 65535; C[v * 2 + 1] = u.getY(v) * 65535; L[v * 4] = l.getX(v) * 255 + 0.5; L[v * 4 + 1] = l.getY(v) * 255 + 0.5; L[v * 4 + 2] = l.getZ(v) * 255 + 0.5; L[v * 4 + 3] = l.getW(v) * 255 + 0.5; } }
    for (const [nr, [q, , x, y, z, yaw, s, du, ...l]] of list.entries()) { await breath();
      const g = un[info.names[q]], { position: p, normal: n, uv: u, aL: a } = g.attributes, c = Math.cos(yaw), e = Math.sin(yaw), at = v, ix = g.index.array, shift = du / info.size[0] * 65535, ph = (nr * 0.37) % 1; for (let j = 0; j < ix.length; j++) X[i++] = ix[j] + at;
      for (let j = 0; j < p.count; j++, v++) {
        const px = p.getX(j) * s * K, pz = p.getZ(j) * s * K, nx = n.getX(j), ny = n.getY(j), nz = n.getZ(j), mx = nx * c + nz * e, mz = -nx * e + nz * c, sum = mx * mx + ny * ny + mz * mz || 1, six = o => (mx * mx * l[o + (mx > 0 ? 0 : 1)] + mz * mz * l[o + (mz > 0 ? 2 : 3)] + ny * ny * l[o + (ny > 0 ? 4 : 5)]) / sum / 99, ao = a.getX(j);
        A[v * 4] = x / BIG + px * c + pz * e; A[v * 4 + 1] = y / BIG + p.getY(j) * s * K; A[v * 4 + 2] = z / BIG - px * e + pz * c; B[v * 4] = mx * 127; B[v * 4 + 1] = ny * 127; B[v * 4 + 2] = mz * 127; C[v * 2] = u.getX(j) * 65535 + shift; C[v * 2 + 1] = u.getY(j) * 65535; L[v * 4] = (r === 5 ? ph : ao) * 255; L[v * 4 + 1] = six(0) * ao * 255; L[v * 4 + 2] = six(6) * ao * 255; L[v * 4 + 3] = a.getW(j) * 255 + 0.5;
      }
    }
    const o = new THREE.BufferGeometry(), at4 = (arr, unit, norm) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(arr, 4), unit, 0, norm); o.setAttribute('position', at4(A, 3, false)); o.setAttribute('normal', at4(B, 3, true)); o.setAttribute('uv', new THREE.BufferAttribute(C, 2, true)); o.setAttribute('aL', new THREE.BufferAttribute(L, 4, true)); o.setIndex(new THREE.BufferAttribute(X, 1)); o.name = ROOM[r]; base?.dispose(); geo[ROOM[r]] = o;
  }
  for (const n of info.names) { un[n].dispose(); delete geo['u_' + n]; }
}
// dust that turns slowly where the sun falls in: points in the slanting beams behind the windows
function dust(rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }) {
  const P = [], [sx, sy, sz] = SUN, beams = [[W.eastN, 2.45, 46], [W.eastS, 2.45, 40], [[0, street[1], 0, street[3], 0.3], 2.8, 14], [W.gardenE, 2.5, 34], [D.garden.slice(0, 4).concat(0.3), 2.8, 14], [W.south, 1.75, 8]]; let i = 0;
  for (const [w, top, n] of beams) for (let k = 0; k < n; k++, i++) { const u = rnd(i, 1), y = w[4] + (top - w[4]) * rnd(i, 2), t = rnd(i, 3) * (y - FLOOR) / sy; P.push(w[0] + (w[2] - w[0]) * u - sx * t, y - sy * t, w[1] + (w[3] - w[1]) * u - sz * t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(P.map((_, k) => rnd(k, 5)), 3)); return g;
}
const DUST_V = `attribute vec3 aR; uniform float uT, uPx; varying float vA; void main() { vec3 p = position + vec3(sin(uT * 0.21 * (0.5 + aR.x) + aR.y * 40.0), sin(uT * 0.13 + aR.z * 50.0) * 0.8, cos(uT * 0.17 * (0.5 + aR.z) + aR.x * 30.0)) * 0.16; vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float d = -v.z, s = uPx * (0.0055 + 0.006 * aR.x) / max(d, 0.4); gl_PointSize = clamp(s, 1.6, 9.0); vA = min(1.0, s / 1.6) * smoothstep(0.5, 1.1, d) * smoothstep(9.0, 5.0, d) * (0.35 + 0.65 * abs(sin(uT * 0.6 * (0.4 + aR.y) + aR.z * 20.0))); }`;
const DUST_F = 'uniform float uK; varying float vA; void main() { vec2 d = gl_PointCoord - 0.5; gl_FragColor = vec4(vec3(1.0, 0.88, 0.62) * 0.75 * uK * vA * smoothstep(0.5, 0.1, length(d)), 0.0); }';

export async function createRestoIn({ w, look, garden = null }) {
  const { geo, map, light, info } = await shapes(look), group = new THREE.Group(), own = [], low = look.tier === 'low'; group.name = 'resto_in';
  const v3 = () => ({ value: new THREE.Vector3() }), hats = info.copies.filter(c => c[1] === 5).map(c => new THREE.Vector3(c[2], c[3], c[4])), [SW, SH] = info.size;
  const U = { map: { value: map }, uAmb: v3(), uDay: v3(), uLamp: v3(), uWin: v3(), uBulb: v3(), uFire: v3(), uGlow: { value: new THREE.Vector2() }, uBow: { value: 0 }, uT: { value: 0 }, uHero: { value: new THREE.Vector3(...THINGS.warrior) }, uSite: { value: new THREE.Matrix4() }, uHat: { value: hats } };
  const S_ = { ...U, map: { value: light }, uSheet: { value: map }, uTile: { value: info.tiles.map(t => new THREE.Vector4(t[1] / SW, t[2] / SH, (t[3] - t[1]) / SW, (t[4] - t[2]) / SH)) }, uWide: { value: info.tiles.map(t => new THREE.Vector4(t[5], t[6], /^(plaster|ceil|white|tile|leather)$/.test(t[0]) ? -9 : t[7], (map.image?.width || SW))) }, uMean: { value: info.tiles.map(t => new THREE.Vector3(...t.slice(8, 11).map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)))) } };
  const mat = (name, defines = {}, more = {}, uni = U) => { const m = new THREE.ShaderMaterial({ name: 'resto:' + name, vertexShader: VERT, fragmentShader: FRAG(look.glsl.pars, info.tiles.length, hats.length), uniforms: { ...look.glsl.uniforms, ...uni }, defines: low ? { ...defines, LEAN: 1 } : defines, ...more }); own.push(m); return m; };
  const wall = mat('room'), shell = mat('shell', { SHELL: 1 }, {}, S_), seat = mat('seat', { CUBE: 1 }), hung = mat('hang', { SWAY: 1 }), glass = mat('glass', { GLASS: 1 }, { transparent: true, depthWrite: false }), dish = mat('dish'); shell.userData.whole = true; wall.userData.still = shell.userData.still = glass.userData.still = hung.userData.still = true; // they stand still: only the part in view is drawn (unseen.js, lighter.js)
  const add = (n, m, k = BIG) => { const o = new THREE.Mesh(geo[n], m); o.name = n; o.scale.setScalar(k); o.matrixAutoUpdate = false; o.updateMatrix(); group.add(o); return o; };
  for (const n in geo) if (/^shell_/.test(n)) add(n, shell); for (const n in geo) if (/^room_/.test(n)) add(n, wall); add('hang', hung); const wares = add('glass', glass); wares.renderOrder = 2;
  const motes = new THREE.Points(dust(), new THREE.ShaderMaterial({ name: 'resto:dust', vertexShader: DUST_V, fragmentShader: DUST_F, uniforms: { uT: U.uT, uPx: { value: 900 }, uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); motes.name = 'dust'; motes.renderOrder = 3; motes.material.userData.whole = true; own.push(motes.material, motes.geometry); if (!low) group.add(motes);

  // ------------------------------------------------------------ the chairs: one shape, drawn at every place; those further away in a simple shape
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(SMALL, SMALL, SMALL), shift = SEATS.map(() => [0, 0]), pulled = SEATS.map(() => [0, 0]) /* by who sits down there: table.js */, NEAR = look.tier === 'high' ? 8 : 4.6; let shuffle = true;
  const chairs = [['chair', 0, 0], ['armchair', 1, 0], ['chair_s', 0, 1], ['armchair_s', 1, 1]].map(([n, arms, far]) => {
    const l = info.seats.map((s, i) => [...s, i]).filter(s => s[3] === arms), o = new THREE.InstancedMesh(geo[n], seat, l.length); o.name = n; o.frustumCulled = false; o.count = 0; group.add(o); own.push(o); const at = ['iA', 'iB', 'iC'].map(k => { const a = new THREE.InstancedBufferAttribute(new Uint8Array(l.length * 4), 4, true); geo[n].setAttribute(k, a); return a; }); return { o, l, far, at };
  });
  // which chairs are in the picture (a little more than that): a chair behind you is not drawn. One number a chair, so only a change is work
  const FR = new THREE.Frustum(), VP = new THREE.Matrix4(), BALL = new THREE.Sphere(new THREE.Vector3(), 1.6), inView = new Uint8Array(info.seats.length).fill(1), here2 = new THREE.Vector3();
  function turned(cam) { FR.setFromProjectionMatrix(VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(M.copy(U.uSite.value).invert())); let is = false; for (let i = 0; i < inView.length; i++) { const s = info.seats[i]; BALL.center.set(s[0] + shift[i][0] + pulled[i][0], FLOOR + .5, s[1] + shift[i][1] + pulled[i][1]); const v = FR.intersectsSphere(BALL) && !w?.unseen?.walled(here2.copy(BALL.center).applyMatrix4(group.matrixWorld), .75) ? 1 : 0; /* nor behind the walls of this room */ if (v !== inView[i]) { inView[i] = v; is = true; } } return is; }
  function range(eye) { // near in full, far simple, in the order of the plan
    shuffle = false; for (const { o, l, far, at } of chairs) { let n = 0; for (const s of l) { const i = s.at(-1), x = s[0] + shift[i][0] + pulled[i][0], z = s[1] + shift[i][1] + pulled[i][1]; if ((Math.hypot(x - eye.x, z - eye.z) > NEAR) !== !!far || !inView[i]) continue; o.setMatrixAt(n, M.compose(P.set(x, FLOOR, z), Q.setFromAxisAngle(UP, s[2]), S)); const d = s.slice(4, 10), b = s.slice(10, 16); [[d[0], d[1], d[2], d[3]], [b[0], b[1], b[2], b[3]], [d[4], d[5], b[4], b[5]]].forEach((v, k) => v.forEach((c, j) => { at[k].array[n * 4 + j] = Math.min(255, c * 255); })); n++; } o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; for (const a of at) a.needsUpdate = true; }
  }

  // ------------------------------------------------------------ what stands on the tables: one mesh, made again when something changes
  const parts = {}; for (const n in geo) if (/^(plate_|food_|far_|napkin)/.test(n)) { const g = geo[n], p = g.attributes.position, a = g.attributes.normal, u = g.attributes.uv, l = g.attributes.aL, q = parts[n] = { n: p.count, P: new Float32Array(p.count * 3), N: new Float32Array(p.count * 3), U: new Float32Array(p.count * 2), L: new Float32Array(p.count * 4), I: Uint16Array.from(g.index.array) }; for (let i = 0; i < p.count; i++) { q.P.set([p.getX(i) * SMALL, p.getY(i) * SMALL, p.getZ(i) * SMALL], i * 3); q.N.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); q.U.set([u.getX(i), u.getY(i)], i * 2); q.L.set([l.getX(i), l.getY(i), l.getZ(i), l.getW(i)], i * 4); } }
  const cut = {}, pieces = k => (parts['food_' + k] ? cut[k] ||= piecesOf(parts['food_' + k]) : null), FINE = low ? 8 : STEPS; // table_food.js: the pieces of a dish
  const spots = new Map(), served = new Map(); // where a plate stands: the middle of the place mat
  function spot(s, day = 1, lamp = 0.35) { const [t] = String(s.table || '').split('.'), T = TABLES.find(q => q[0] === t), K = T && KINDS[T[5]], d = K ? (K.r ? Math.hypot(s.x - T[2], s.z - T[3]) - K.r : 0.72 - K.hz) + 0.195 : 0.5; return { x: s.x + Math.sin(s.yaw) * d, y: s.y + TABLE_H + 0.006, z: s.z + Math.cos(s.yaw) * d, yaw: s.yaw + Math.PI, day, lamp, room: !!T }; }
  SEATS.forEach((s, i) => spots.set(s.id, spot(s, info.seats[i]?.[8], info.seats[i]?.[14])));
  const table = new THREE.Mesh(new THREE.BufferGeometry(), dish); table.name = 'dishes'; const loose = new THREE.Group(); loose.name = 'resto_food'; loose.add(table); let stale = true, roomV = 0, roomI = 0; const eye = new THREE.Vector3(), here = new THREE.Vector3();
  const way_ = createCarry({ THREE, group: loose, material: dish, parts, pieces, spots, eye }); // what a server brings
  function lay() {
    stale = false; const list = []; let nv = 0, ni = 0; const put = (n, s, k = 1, a = 0) => { const q = parts[n] || n; if (q?.n) { list.push([q, s, k, a]); nv += q.n; ni += q.I.length; } };
    for (const [id, s] of spots) { if (!on && s.room) continue; const f = served.get(id); if (!f) { if (s.room) put('napkin', s, 1, 0.06); continue; } if (Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z) > 6.5 && f[1] >= 0.5) { put('far_' + f[0], s); continue; } put('plate_' + f[0], s); if (f[1] > 0.03) put(pieces(f[0])?.at(f[1]), s); }
    let g = table.geometry; if (nv > roomV || ni > roomI) { g.dispose(); g = table.geometry = new THREE.BufferGeometry(); roomV = Math.ceil(nv * 1.3); roomI = Math.ceil(ni * 1.3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(roomV * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(roomV * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(roomV * 2), 2, true)); g.setAttribute('aL', new THREE.BufferAttribute(new Uint8Array(roomV * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(roomV > 65535 ? new Uint32Array(roomI) : new Uint16Array(roomI), 1)); }
    const { position: { array: A }, normal: { array: B }, uv: { array: C }, aL: { array: L } } = g.attributes, X = g.index.array; let v = 0, i = 0;
    const cuts = [], at0 = new Map(); // every place at a table a square of its own: only those in view, and not behind a wall, are drawn (lighter.js)
    for (const [q, s, k, a] of list) {
      const from = i, top = v;       const c = Math.cos(s.yaw + a), n = Math.sin(s.yaw + a), at = v; for (let j = 0; j < q.I.length; j++) X[i++] = q.I[j] + at;
      for (let j = 0; j < q.n; j++, v++) { const x = q.P[j * 3] * k, y = q.P[j * 3 + 1] * (k * k), z = q.P[j * 3 + 2] * k, e = q.N[j * 3], f = q.N[j * 3 + 1], h = q.N[j * 3 + 2]; A[v * 3] = s.x + x * c + z * n; A[v * 3 + 1] = s.y + y; A[v * 3 + 2] = s.z - x * n + z * c; B[v * 4] = (e * c + h * n) * 127; B[v * 4 + 1] = f * 127; B[v * 4 + 2] = (h * c - e * n) * 127; C[v * 2] = q.U[j * 2] * 65535; C[v * 2 + 1] = q.U[j * 2 + 1] * 65535; L[v * 4] = q.L[j * 4] * 255; L[v * 4 + 1] = s.day * 255; L[v * 4 + 2] = s.lamp * 255; L[v * 4 + 3] = q.L[j * 4 + 3] * 255; }
      const b = new THREE.Box3(), c3 = new THREE.Vector3(); for (let j = top; j < v; j++) b.expandByPoint(c3.set(A[j * 3], A[j * 3 + 1], A[j * 3 + 2])); const was = at0.get(s); if (was) { was.box.union(b); was.count[0] += i - from; } else { const c = { box: b, from: [from], count: [i - from] }; cuts.push(c); at0.set(s, c); }
    }
    g.userData.lite = { full: i, all: g.index.array.length, forms: [], cuts }; g.boundingSphere ??= new THREE.Sphere(); g.boundingBox = null; if (i) { const b = cuts.reduce((q, c) => q.union(c.box), new THREE.Box3()); b.getBoundingSphere(g.boundingSphere); }
    for (const k in g.attributes) g.attributes[k].needsUpdate = true; g.index.needsUpdate = true; g.setDrawRange(0, i);
  }
  function food(seat, kind = null, left = 1) {
    const id = seat?.id ?? seat; if (!spots.has(id)) { const s = seat?.id ? seat : garden?.seats?.find?.(q => q.id === id); if (!s) return; spots.set(id, spot(s)); } // a chair of the terrace
    const was = served.get(id), k = Math.round(Math.max(0, Math.min(1, left)) * FINE) / FINE; if (!kind || !parts['plate_' + kind]) { if (was) { served.delete(id); stale = true; } return; }
    if (was && was[0] === kind && was[1] === k) return; served.set(id, [kind, k]); stale = true;
  }

  // ------------------------------------------------------------ day and evening
  let on = true, lit = -1, bowT = 0, glowT = 0, swell = 0; const mix = (o, a, b, k) => o.value.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
  function dusk(night, s) {
    if (Math.abs(night - lit) > 0.004 || Math.abs(s - swell) > 0.01) { lit = night; swell = s; mix(U.uAmb, [0.17, 0.168, 0.172], [0.070, 0.056, 0.044], night); mix(U.uDay, [1.17, 1.15, 1.10], [0.030, 0.045, 0.100], Math.min(1, night * 1.6)) /* the patches of sun on the floor are gone before it is dark */; mix(U.uLamp, [0.98, 0.94, 0.87], [1.55, 1.36, 1.12], night); mix(U.uWin, [1.15, 1.22, 1.30], [0.05, 0.08, 0.16], night); mix(U.uBulb, [0.7, 0.52, 0.28], [1.7, 1.15, 0.55], night); mix(U.uFire, [0.75, 0.36, 0.12], [1.3, 0.62, 0.2], night); U.uGlow.value.set(0.75 + 0.75 * night, 0.7 + 0.8 * night).multiplyScalar(1 + 0.5 * s); U.uLamp.value.multiplyScalar(1 + 0.7 * s); U.uBulb.value.multiplyScalar(1 + s); motes.material.uniforms.uK.value = Math.max(0, 1 - night * 1.6); motes.visible = night < 0.6; }
  }
  function update(dt, cam, night = 0) {
    if (!on) return; group.updateWorldMatrix(true, false); U.uSite.value.copy(group.matrixWorld).invert(); U.uT.value = (U.uT.value + dt) % 3600;
    if (cam && here.copy(cam.position).applyMatrix4(U.uSite.value).distanceToSquared(eye) > 1) { eye.copy(here); stale ||= served.size > 0; shuffle = true; } if (cam && turned(cam)) shuffle = true; if (shuffle) range(eye); // near dishes and chairs in full, further ones simple
    if (stale) lay(); if (bowT > 0) { bowT = Math.max(0, bowT - dt); U.uBow.value = Math.sin(Math.PI * bowT / 3.2) ** 0.8; }
    const s = glowT > 0 ? Math.min(1, (60 - glowT) / 2, glowT / 6) : 0; glowT = Math.max(0, glowT - dt);
    dusk(night, s);
  }
  function outside(cam, night = 0) { dusk(night, 0); loose.updateWorldMatrix(true, false); U.uSite.value.copy(loose.matrixWorld).invert(); if (cam && here.copy(cam.position).applyMatrix4(U.uSite.value).distanceToSquared(eye) > 1) { eye.copy(here); stale ||= served.size > 0; } if (stale) lay(); }
  update(0, w?.camera, look.U?.night?.value || 0);
  return {
    group, loose, update, outside, food, seats: SEATS, solids: SOLIDS, lights: LIGHTS, fades: [...info.fades.map(([x, z, hx, hz, yaw, y0, y1]) => ({ x, z, hx, hz, yaw, y0, y1 })), { x: -4.27, z: -1.51, hx: 0.13, hz: 0.89, yaw: 0, y0: 0.15, y1: 2.9, thin: true }], /* the last: the open glass door of the entrance */ kinds: FOODS, get served() { return served; },
    // table.js: the chair goes m metres back from its table; where the next piece on this plate lies (metres of the site)
    pull(id, m) { const i = SEATS.findIndex(s => s.id === id), s = SEATS[i], q = pulled[i]; if (!s) return false; const x = -Math.sin(s.yaw) * m, z = -Math.cos(s.yaw) * m; if (q[0] !== x || q[1] !== z) { q[0] = x; q[1] = z; shuffle = true; } return true; },
    carry: way_.carry, morsel(id) { const s = spots.get(id), f = served.get(id), D = f && pieces(f[0]); if (!s || !D) return null; const [x, y, z] = D.next(f[1]), c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [s.x + x * c + z * n, s.y + y, s.z - x * n + z * c]; },
    nudge(i, dx, dz) { const s = shift[i]; if (s && (s[0] !== dx || s[1] !== dz)) { s[0] = dx; s[1] = dz; shuffle = true; } },
    bow() { if (!bowT) bowT = 3.2; }, glow() { glowT = glowT > 0 ? Math.max(glowT, 58) : 60; },
    show(v) { if (on !== !!v) stale = true; on = !!v; group.visible = on; if (on) lit = -1; },
    dispose() { group.removeFromParent(); loose.removeFromParent(); for (const n in geo) geo[n].dispose(); table.geometry.dispose(); way_.dispose(); for (const o of own) o.dispose(); map.dispose(); light.dispose(); spots.clear(); served.clear(); },
  };
}
