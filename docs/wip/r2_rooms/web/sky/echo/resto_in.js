// CHEN'S GARDEN, the rooms inside: entrance, front room, south room, veranda and bar room, with everything that stands on the tables.
//   const inn = await createRestoIn({ w, look, at })
//   inn.group                          metres of the site (resto_plan.js); whoever makes it hangs it in its place
//   inn.update(dt, cam, night)         in every picture while you are near; night 0..1
//   inn.show(on)                       the rooms are there or not
//   inn.food(seat, kind | null, left)  what stands before that chair: noodles curry rice babi scampi dumplings soup duck rolls drink; left 1..0: how
//                                      much is still on the plate; null: a clean place with a folded napkin. seat: an id, or a seat of the terrace itself
//   inn.bow(), inn.glow()              the clay warrior bows once; the lamps swell up and stay warm for a minute
//   inn.seats, inn.solids, inn.lights  plain data, inn.dispose()
// Shapes and sheet: art/sky/resto_in.py. The light is baked there, for windows and lamps apart; here it becomes day or evening. Walls are
// one-sided, so from outside you look in. The floors shine: the shader looks where the mirrored line of sight goes, to a window or to a lamp.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet, squeeze } from '../fetch.js';
import { TABLES, KINDS, SEATS, COOLERS, TABLE_H, FLOOR, BAR, BUFFET, THINGS, WALL_W, DOORS, WINDOWS, INNER, ROOMS } from '../places/resto_plan.js';

export const FOODS = ['noodles', 'curry', 'rice', 'babi', 'scampi', 'dumplings', 'soup', 'duck', 'rolls', 'drink'];
const mid = (b, y, h) => ({ kind: 'box', x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, hx: (b[2] - b[0]) / 2, hz: (b[3] - b[1]) / 2, y, h });
// what you bump into. The walls themselves come from the plan (resto_solids.js); here is what stands in the rooms
export const SOLIDS = [
  ...TABLES.map(([id, , x, z, turn, kind]) => { const q = KINDS[kind], y = FLOOR + TABLE_H; return q.r ? { kind: 'cyl', name: 'table ' + id, x, z, r: q.r, y, h: TABLE_H } : { kind: 'box', name: 'table ' + id, x, z, hx: q.hx, hz: q.hz, yaw: turn, y, h: TABLE_H }; }),
  ...SEATS.map(s => ({ kind: 'cyl', name: 'seat ' + s.id, x: s.x - Math.sin(s.yaw) * 0.06, z: s.z - Math.cos(s.yaw) * 0.06, r: 0.2, y: FLOOR + 0.9, h: 0.9 })),
  mid([BAR.box[0] - 0.05, BAR.box[1], BAR.box[2] + 0.06, BAR.box[3]], FLOOR + BAR.h, BAR.h), mid([-11.6, BAR.back[1], -11.2, BAR.back[3]], 2.6, 2.6), mid([-11.5, BAR.box[1] - 0.02, BAR.box[0], BAR.box[1] + 0.06], 2.9, 2.9), // the bar, its back, closed at the north end
  mid([-11.6, DOORS.service[3], WALL_W, 4.3], 2.9, 2.9), mid([-11.6, DOORS.service[1] - 0.05, -11.2, DOORS.service[3]], 2.9, 2.9), // beside the bar
  mid(BUFFET.box, FLOOR + BUFFET.h, BUFFET.h), { kind: 'box', x: THINGS.trolley[0], z: THINGS.trolley[1], hx: 0.42, hz: 0.64, y: FLOOR + 1.35, h: 1.35 },
  { kind: 'cyl', x: THINGS.warrior[0], z: THINGS.warrior[1], r: 0.3, y: FLOOR + 1.85, h: 1.85 }, { kind: 'cyl', x: THINGS.menutable[0], z: THINGS.menutable[1], r: 0.28, y: FLOOR + 0.76, h: 0.76 }, { kind: 'cyl', x: THINGS.wardrobe[0], z: THINGS.wardrobe[1], r: 0.15, y: FLOOR + 1.7, h: 1.7 },
  mid([-0.36, -8.1, 0.1, -0.48], 1.0, 1), mid([-0.36, 2.48, 0.1, 8.7], 1.0, 1), // the wide sills
  ...COOLERS.map(([x, z]) => ({ kind: 'cyl', name: 'cooler', x, z, r: 0.14, y: FLOOR + 0.88, h: 0.88 })),
];
// lamps that light people up in the evening
export const LIGHTS = [[-7.1, 2.4, -2.5, 1.6], [-7.1, 2.4, 1.9, 1.6], [-1, 1.8, -1.75, 0.8], [-1, 1.8, -4.15, 0.8], [-1, 1.8, -6.6, 0.8], [-1, 1.8, 3.5, 0.8], [-1, 1.8, 5.52, 0.8], [-1, 1.8, 7.54, 0.8], [-6.2, 1.8, 8.45, 0.8], [-8.5, 1.8, 8.45, 0.8], [-11.9, 1.8, 5.8, 0.8], [-2.1, 2.6, 1, 1]].map(([x, y, z, power]) => ({ x, y, z, power }));

// ------------------------------------------------------------ the light of the rooms
const n1 = v => (+v).toFixed(3), span = (q, a, b) => `sg(${q}, ${n1(a)}, ${n1(b)}, s)`, W = WINDOWS, D = DOORS, I = INNER;
const VERT = `attribute vec4 aL; varying vec4 vL; varying vec2 vU; varying vec3 vW, vN, vS;
void main() { vec4 p = vec4(position, 1.0); vec3 n = normal; vL = aL; vU = uv;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n; vL.gb *= instanceColor.gb;
  #endif
  if (uBow > 0.001) { float k = length(modelMatrix[0].xyz); vec3 q = p.xyz * k; vec2 d = q.xz - uHero.xy; if (dot(d, d) < 0.17) { vec2 to = vec2(sin(uHero.z), cos(uHero.z)); float a = uBow * 0.75 * smoothstep(0.95, 1.3, q.y), f = dot(d, to), y = q.y - 1.05; d += to * (f * cos(a) + y * sin(a) - f); p.xyz = vec3(uHero.x + d.x, 1.05 + y * cos(a) - f * sin(a), uHero.y + d.y) / k; } } // the clay warrior bends at his belt
  p = modelMatrix * p; vW = p.xyz; vN = normalize(mat3(modelMatrix) * n); vS = (uSite * p).xyz; gl_Position = projectionMatrix * viewMatrix * p; }`.replace('void main', 'uniform mat4 uSite; uniform float uBow; uniform vec3 uHero;\nvoid main');
const FRAG = pars => `${pars}
#ifdef FLOOR
  #define BASE 0.11
#else
  #define BASE 0.05
#endif
uniform sampler2D map; uniform vec3 uAmb, uDay, uLamp, uWin, uBulb; uniform vec2 uGlow; uniform vec4 uLight; uniform vec4 uRegL, uRegM; uniform mat4 uSite;
varying vec4 vL; varying vec2 vU; varying vec3 vW, vN, vS;
float sg(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * smoothstep(b + s, b - s, x); }
// what a polished thing at p mirrors in the direction r: the windows (if no wall stands between), the ceiling, the two big lamps
vec3 mirror(vec3 p, vec3 r) {
  float win = 0.0, s; bool west = p.x < -4.2, back = p.z > 4.3;
  if (r.x > 0.01) { float t = -p.x / r.x; s = 0.03 + 0.035 * max(t, 0.0); vec3 q = p + r * t; float w = ${span('q.y', 1.06, 2.12)} * (${span('q.z', W.eastN[1], W.eastN[3])} + ${span('q.z', W.eastS[1], W.eastS[3])}) * (1.0 - 0.8 * smoothstep(0.47 - 0.02 * t, 0.5, abs(fract(q.z / 1.45) - 0.5)));
    if (west) { vec3 c = p + r * ((-4.2 - p.x) / r.x); w *= back ? ${span('c.z', D.archS[1], D.archS[3])} : max(${span('c.z', D.archN[1], D.archN[3])}, ${span('c.z', I.ledge[1], I.ledge[3])} * ${span('c.y', I.ledge[4], I.ledge[5])}); } win += w; }
  if (r.z > 0.01) { float z = west ? ${n1(W.gardenE[1])} : ${n1(W.south[1])}, t = (z - p.z) / r.z; s = 0.03 + 0.035 * max(t, 0.0); vec3 q = p + r * t; float w = ${span('q.y', 1.06, 2.1)} * (west ? ${span('q.x', W.gardenE[0], W.gardenE[2])} + ${span('q.x', D.garden[0], D.garden[2])} : ${span('q.x', W.south[0], W.south[2])}) * (1.0 - 0.8 * smoothstep(0.47, 0.5, abs(fract(q.x / 1.4) - 0.5)));
    if (west && !back) { vec3 c = p + r * ((4.3 - p.z) / r.z); w *= ${span('c.x', D.stone[0], D.stone[2])}; } win += w; }
  if (r.z < -0.01 && !west) { float t = (${n1(W.north[1])} - p.z) / r.z; s = 0.03 + 0.035 * max(t, 0.0); vec3 q = p + r * t; win += p.z < -0.4 ? ${span('q.y', 1.06, 2.12)} * ${span('q.x', W.north[0], W.north[2])} : 0.0; }
  if (r.x < -0.01 && back) { float t = (${n1(W.west[0])} - p.x) / r.x; s = 0.03 + 0.035 * max(t, 0.0); vec3 q = p + r * t; win += west ? ${span('q.y', 1.3, 2.05)} * ${span('q.z', W.west[1], W.west[3])} : 0.0; }
  vec3 c = (uAmb * 0.75 + uLamp * 0.10) * mix(0.4, 1.0, smoothstep(-0.5, 0.35, r.y)) + uWin * min(win, 1.0);
  #ifndef LEAN
  if (r.y > 0.05) { vec3 q = p + r * ((2.62 - p.y) / r.y); vec2 a = q.xz - vec2(-7.1, -2.5), b = q.xz - vec2(-7.1, 1.9); if (west && !back) c += uBulb * (exp(-dot(a, a) * 2.6) + exp(-dot(b, b) * 2.6)); vec2 h = vec2(q.x + 1.0, q.z); if (!west) for (int i = 0; i < 6; i++) { float z = i < 3 ? -1.75 - 2.42 * float(i) : 3.5 + 2.02 * float(i - 3); vec2 d = h - vec2(0.0, z); c += uBulb * 0.5 * exp(-dot(d, d) * 9.0); } }
  #endif
  return c;
}
void main() {
  vec3 E = normalize(cameraPosition - vW), N = normalize(vN + E * 1e-4), Ns = normalize(mat3(uSite) * N), Es = normalize(mat3(uSite) * E); float nv = clamp(dot(N, E), 0.0, 1.0), gloss = vL.a < 0.5 ? vL.a * 2.04 : 0.0, give = vL.a > 0.5 ? (vL.a - 0.51) * 2.04 : 0.0; vec3 L = vL.rgb;
  #ifdef FLOOR
    vec2 at = clamp((vS.xz - uLight.xy) / uLight.zw, 0.004, 0.996); L = texture2D(map, uRegL.xy + at * uRegL.zw).rgb; vec3 alb; give = 0.0;
    if (vL.a > 0.5) { vec2 m = vS.xz / 1.6; alb = textureGrad(map, uRegM.xy + (0.004 + 0.992 * fract(m)) * uRegM.zw, dFdx(m) * uRegM.zw, dFdy(m) * uRegM.zw).rgb; gloss = 0.85; }
    else { vec2 m = vS.xz / 0.6, f = abs(fract(m) - 0.5), w = fwidth(m), c = floor(m); float line = max(smoothstep(0.5 - 0.0045 - w.x, 0.5, f.x) / (1.0 + w.x * 60.0), smoothstep(0.5 - 0.0045 - w.y, 0.5, f.y) / (1.0 + w.y * 60.0)); alb = vec3(0.86, 0.835, 0.79) * (0.975 + 0.05 * fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453)); alb = mix(alb, vec3(0.20, 0.17, 0.15), line * 0.8); gloss = 0.96 - line; }
  #else
    vec4 tx = texture2D(map, vU); vec3 alb = tx.rgb; if (dot(N, E) < 0.0) { Ns = -Ns; }
  #endif
  vec3 light = uAmb * (0.25 + 0.75 * L.r) + uDay * L.g * (0.55 + 0.45 * L.r) + uLamp * L.b; float form = 0.88 + 0.13 * Ns.y + 0.09 * Ns.x; vec3 col = alb * light * form;
  float fr = pow(1.0 - nv, 4.0);
  #ifdef GLASS
    float a; vec3 m = mirror(vS, reflect(-Es, Ns));
    if (tx.a < 0.97) { a = tx.a * (0.55 + 0.45 * fr); col = alb * (light * 0.55 + uWin * 0.22 + uGlow.y * give) + m * fr * 0.5; } else { a = clamp((0.10 + 0.75 * pow(1.0 - nv, 1.6)) * vL.a * 2.0 + dot(m, vec3(0.12)), 0.0, 0.9); col = mix(alb * light, m, 0.45) + m * 0.35; }
    gl_FragColor = vec4(skFog(col, vW), a);
  #else
    if (gloss > 0.02) { vec3 m = mirror(vS, reflect(-Es, Ns)); col = gloss > 0.97 ? alb * (light * 0.42 + m * (0.45 + 1.1 * smoothstep(-0.05, 0.3, reflect(-Es, Ns).y) + 0.8 * smoothstep(0.55, 0.9, reflect(-Es, Ns).y))) + m * fr * 0.4 : mix(col, m, gloss * (BASE + 0.80 * fr)) + m * m * gloss * 0.05; } // metal colours what it mirrors
    col += alb * give * uGlow.x; gl_FragColor = vec4(skFog(col, vW), 1.0);
  #endif
  gl_FragColor.rgb = min(max(gl_FragColor.rgb, 0.0), 3.0); // one wild dot would become a big flare in the bloom
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

async function shapes(look) {
  const load = async () => { const s = sheet(new URL('../assets/resto_in.webp', import.meta.url).href, look.tier, look.lean), t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = look.tier === 'low' ? 2 : 6; once(t).needsUpdate = true; return t; };
  const [g, map] = await Promise.all([import('../look.js').then(m => m.loadPack('resto_in')), load()]), geo = {}; let info = null;
  g.scene.traverse(o => { if (o.userData?.seats) info = o.userData; if (!o.isMesh) return; const s = o.geometry, n = new THREE.BufferGeometry(); n.setAttribute('position', s.attributes.position); n.setAttribute('normal', s.attributes.normal); n.setAttribute('uv', s.attributes.uv); n.setAttribute('aL', s.attributes.color); n.setIndex(s.index); n.name = o.name; geo[o.name] = n; });
  return { geo, map, info };
}

export async function createRestoIn({ w, look, garden = null }) {
  const { geo, map, info } = await shapes(look), group = new THREE.Group(), own = [], low = look.tier === 'low'; group.name = 'resto_in';
  const [SW, SH] = info.size, reg = r => new THREE.Vector4(r[0] / SW, r[1] / SH, (r[2] - r[0]) / SW, (r[3] - r[1]) / SH), v3 = () => ({ value: new THREE.Vector3() });
  const U = { map: { value: map }, uAmb: v3(), uDay: v3(), uLamp: v3(), uWin: v3(), uBulb: v3(), uGlow: { value: new THREE.Vector2() }, uBow: { value: 0 }, uHero: { value: new THREE.Vector3(...THINGS.warrior) }, uSite: { value: new THREE.Matrix4() }, uLight: { value: new THREE.Vector4(...info.light) }, uRegL: { value: reg(info.regions.light) }, uRegM: { value: reg(info.regions.marble) } };
  const mat = (name, defines = {}, more = {}) => { const m = new THREE.ShaderMaterial({ name: 'resto:' + name, vertexShader: VERT, fragmentShader: FRAG(look.glsl.pars), uniforms: { ...look.glsl.uniforms, ...U }, defines: low ? { ...defines, LEAN: 1 } : defines, ...more }); own.push(m); return m; };
  const wall = mat('room'), ground = mat('floor', { FLOOR: 1 }), glass = mat('glass', { GLASS: 1 }, { transparent: true, depthWrite: false }), dish = mat('dish'); ground.userData.whole = true;
  const BIG = 4 / 8192, SMALL = 0.25 / 8192, add = (n, m, k = BIG) => { const o = new THREE.Mesh(geo[n], m); o.name = n; o.scale.setScalar(k); o.matrixAutoUpdate = false; o.updateMatrix(); group.add(o); return o; };
  const rooms = Object.keys(geo).filter(n => /^(room_|ceil)/.test(n)).map(n => add(n, wall)); add('floor', ground); const wares = add('glass', glass); wares.renderOrder = 2;

  // ------------------------------------------------------------ the chairs: one shape, drawn at every place
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), CO = new THREE.Color();
  for (const [n, arms] of [['chair', 0], ['armchair', 1]]) {
    const l = info.seats.filter(s => s[3] === arms), o = new THREE.InstancedMesh(geo[n], wall, l.length); o.name = n;
    l.forEach(([x, z, yaw, , day, lamp], i) => { o.setMatrixAt(i, M.compose(P.set(x, FLOOR, z), Q.setFromAxisAngle(UP, yaw), S.setScalar(SMALL))); o.setColorAt(i, CO.setRGB(1, day, lamp)); }); o.computeBoundingSphere(); group.add(o); own.push(o);
  }

  // ------------------------------------------------------------ what stands on the tables: one mesh, made again when something changes
  const parts = {}; for (const n in geo) if (/^(plate_|food_|far_|napkin)/.test(n)) { const g = geo[n], p = g.attributes.position, a = g.attributes.normal, u = g.attributes.uv, l = g.attributes.aL, q = parts[n] = { n: p.count, P: new Float32Array(p.count * 3), N: new Float32Array(p.count * 3), U: new Float32Array(p.count * 2), L: new Float32Array(p.count * 4), I: Uint16Array.from(g.index.array) }; for (let i = 0; i < p.count; i++) { q.P.set([p.getX(i) * SMALL, p.getY(i) * SMALL, p.getZ(i) * SMALL], i * 3); q.N.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); q.U.set([u.getX(i), u.getY(i)], i * 2); q.L.set([l.getX(i), l.getY(i), l.getZ(i), l.getW(i)], i * 4); } }
  const spots = new Map(), served = new Map(); // where a plate stands: the middle of the place mat
  function spot(s, day = 1, lamp = 0.35) { const [t] = String(s.table || '').split('.'), T = TABLES.find(q => q[0] === t), K = T && KINDS[T[5]], d = K ? (K.r ? Math.hypot(s.x - T[2], s.z - T[3]) - K.r : 0.72 - K.hz) + 0.195 : 0.5; return { x: s.x + Math.sin(s.yaw) * d, y: s.y + TABLE_H + 0.006, z: s.z + Math.cos(s.yaw) * d, yaw: s.yaw + Math.PI, day, lamp, room: !!T }; }
  SEATS.forEach((s, i) => spots.set(s.id, spot(s, info.seats[i]?.[4], info.seats[i]?.[5])));
  const table = new THREE.Mesh(new THREE.BufferGeometry(), dish); table.name = 'dishes'; table.frustumCulled = false; group.add(table); let stale = true, roomV = 0, roomI = 0; const eye = new THREE.Vector3(), here = new THREE.Vector3();
  function lay() {
    stale = false; const list = []; let nv = 0, ni = 0; const put = (n, s, k = 1, a = 0) => { const q = parts[n]; if (q) { list.push([q, s, k, a]); nv += q.n; ni += q.I.length; } };
    for (const [id, s] of spots) { const f = served.get(id); if (!f) { if (s.room) put('napkin', s, 1, 0.06); continue; } if (Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z) > 6.5) { put('far_' + f[0], s); continue; } put('plate_' + f[0], s); if (f[1] > 0.03) put('food_' + f[0], s, 0.45 + 0.55 * f[1]); }
    let g = table.geometry; if (nv > roomV || ni > roomI) { g.dispose(); g = table.geometry = new THREE.BufferGeometry(); roomV = Math.ceil(nv * 1.3); roomI = Math.ceil(ni * 1.3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(roomV * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(roomV * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(roomV * 2), 2, true)); g.setAttribute('aL', new THREE.BufferAttribute(new Uint8Array(roomV * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(roomV > 65535 ? new Uint32Array(roomI) : new Uint16Array(roomI), 1)); }
    const { position: { array: A }, normal: { array: B }, uv: { array: C }, aL: { array: L } } = g.attributes, X = g.index.array; let v = 0, i = 0;
    for (const [q, s, k, a] of list) {
      const c = Math.cos(s.yaw + a), n = Math.sin(s.yaw + a), at = v; for (let j = 0; j < q.I.length; j++) X[i++] = q.I[j] + at;
      for (let j = 0; j < q.n; j++, v++) { const x = q.P[j * 3] * k, y = q.P[j * 3 + 1] * (k * k), z = q.P[j * 3 + 2] * k, e = q.N[j * 3], f = q.N[j * 3 + 1], h = q.N[j * 3 + 2]; A[v * 3] = s.x + x * c + z * n; A[v * 3 + 1] = s.y + y; A[v * 3 + 2] = s.z - x * n + z * c; B[v * 4] = (e * c + h * n) * 127; B[v * 4 + 1] = f * 127; B[v * 4 + 2] = (h * c - e * n) * 127; C[v * 2] = q.U[j * 2] * 65535; C[v * 2 + 1] = q.U[j * 2 + 1] * 65535; L[v * 4] = q.L[j * 4] * 255; L[v * 4 + 1] = s.day * 255; L[v * 4 + 2] = s.lamp * 255; L[v * 4 + 3] = q.L[j * 4 + 3] * 255; }
    }
    for (const k in g.attributes) g.attributes[k].needsUpdate = true; g.index.needsUpdate = true; g.setDrawRange(0, i);
  }
  function food(seat, kind = null, left = 1) {
    const id = seat?.id ?? seat; if (!spots.has(id)) { const s = seat?.id ? seat : garden?.seats?.find?.(q => q.id === id); if (!s) return; spots.set(id, spot(s)); } // a chair of the terrace
    const was = served.get(id), k = Math.round(Math.max(0, Math.min(1, left)) * 8) / 8; if (!kind || !parts['plate_' + kind]) { if (was) { served.delete(id); stale = true; } return; }
    if (was && was[0] === kind && was[1] === k) return; served.set(id, [kind, k]); stale = true;
  }

  // ------------------------------------------------------------ day and evening
  let on = true, lit = -1, bowT = 0, glowT = 0, swell = 0; const mix = (o, a, b, k) => o.value.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
  function update(dt, cam, night = 0) {
    if (!on) return; group.updateWorldMatrix(true, false); U.uSite.value.copy(group.matrixWorld).invert();
    if (cam && served.size && here.copy(cam.position).applyMatrix4(U.uSite.value).distanceToSquared(eye) > 2) { eye.copy(here); stale = true; } // near dishes in full, further ones simple
    if (stale) lay(); if (bowT > 0) { bowT = Math.max(0, bowT - dt); U.uBow.value = Math.sin(Math.PI * bowT / 3.2) ** 0.8; }
    const s = glowT > 0 ? Math.min(1, (60 - glowT) / 2, glowT / 6) : 0; glowT = Math.max(0, glowT - dt);
    if (Math.abs(night - lit) > 0.004 || Math.abs(s - swell) > 0.01) { lit = night; swell = s; mix(U.uAmb, [0.50, 0.49, 0.48], [0.15, 0.13, 0.15], night); mix(U.uDay, [0.88, 0.86, 0.80], [0.03, 0.04, 0.09], night); mix(U.uLamp, [0.54, 0.43, 0.27], [1.02, 0.74, 0.44], night); mix(U.uWin, [1.5, 1.6, 1.7], [0.05, 0.08, 0.16], night); mix(U.uBulb, [0.7, 0.52, 0.28], [1.7, 1.15, 0.55], night); U.uGlow.value.set(0.75 + 0.75 * night, 0.7 + 0.8 * night).multiplyScalar(1 + 0.5 * s); U.uLamp.value.multiplyScalar(1 + 0.7 * s); U.uBulb.value.multiplyScalar(1 + s); }
  }
  update(0, w?.camera, look.U?.night?.value || 0);
  return {
    group, update, food, seats: SEATS, solids: SOLIDS, lights: LIGHTS, kinds: FOODS, get served() { return served; },
    bow() { if (!bowT) bowT = 3.2; }, glow() { glowT = glowT > 0 ? Math.max(glowT, 58) : 60; },
    show(v) { on = !!v; group.visible = on; if (on) lit = -1; },
    dispose() { group.removeFromParent(); for (const n in geo) geo[n].dispose(); table.geometry.dispose(); for (const o of own) o.dispose(); map.dispose(); spots.clear(); served.clear(); },
  };
}
