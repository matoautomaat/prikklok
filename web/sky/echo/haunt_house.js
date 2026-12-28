// WOLKENTUIN, the haunted house: its picture. The rooms, the garden, the doors and the loose things, and the light on all of it.
//   const H = await createHouse({ w, look, C })
//   H.update(dt, { me, eye, lan, warm(zone) })   eye: { x, y, z, yaw }; lan: { x, y, z, power }
//   H.zone, H.sees (Set of what is drawn), H.doors, H.put(name, zone) -> a loose thing, H.halo(...), H.puff(...), H.dispose()
// The lamps are no real lamps: how open a spot lies, how much moon comes in and how much of the room's own lamps lie baked in the points (art/sky/haunt.py);
// the lantern you carry is one point in the shader. Only the rooms you can see through open doors are drawn.
import { createFront } from './before.js'; import { createThinner, request } from './thin.js';
import { createCover } from './haunt_cover.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet, squeeze } from '../fetch.js';
import { loadPack } from '../look.js';
import { DOORS, GROVE, FENCE, STONES, GATE, CANDLES, POND, THINGS } from '../places/haunt.js';
import { ZONE, WAYS, roomAt, inSight } from './haunt_rules.js';

const { min, max, abs, hypot, sin, cos, PI, exp } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), calm = (a, b, dt, k) => a + (b - a) * (1 - exp(-k * dt));
const VERT = `attribute vec4 aL; varying vec4 vL; varying vec2 vU; varying vec3 vW, vN;
void main() { vec4 p = vec4(position, 1.0); vec3 n = normal; vL = aL; vU = uv;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  p = modelMatrix * p; vW = p.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAG = pars => `${pars}
uniform sampler2D map; uniform vec3 uAmb, uMoon, uMoonDir, uLampC, uLanC, uPane, uLamp; uniform vec4 uLan, uWake; uniform vec3 uSun, uSunC; uniform float uWarm, uFade;
varying vec4 vL; varying vec2 vU; varying vec3 vW, vN;
void main() {
  vec4 tx = texture2D(map, vU);
  #ifdef CUT
    if (tx.a < 0.42) discard;
  #endif
  const vec3 HOME = vec3(1.0, 0.66, 0.22); vec3 E = normalize(cameraPosition - vW), N = normalize(vN); float side = dot(N, E); if (side < 0.0 && vL.a < 0.0) N = -N;
  float gloss = vL.a < 0.5 ? vL.a * 2.04 : 0.0, give = vL.a > 0.505 ? (vL.a - 0.51) * 2.04 : 0.0; bool lamp = vL.b > vL.g; vec3 alb = tx.rgb;
  #ifdef OUT
    float wk = max(uWake.w, uWake.z > 0.0 ? 1.0 - smoothstep(uWake.z - 5.0, uWake.z, distance(vW.xz, uWake.xy)) : 0.0);
  #endif
  vec3 d = uLan.xyz - vW; float r = length(d), hl = dot(N, d / r) * 0.5 + 0.5, fall = uLan.w / (1.0 + 0.10 * r + 0.16 * r * r) * smoothstep(13.0, 5.0, r);
  if (give > 0.0) { // it shines by itself: a window with the moon behind it, a flame, a paper lamp
    if (lamp && give > 0.93 && uWarm < 0.03) discard;
    vec3 g = lamp ? uLamp * uWarm : mix(uPane, uLamp * 0.8, OUTSIDE * uWarm); vec3 c = alb * (uAmb * 0.8 + uLanC * fall * hl * hl) * (1.0 - give * uWarm) * (lamp && give > 0.5 ? 0.42 : 1.0) + alb * g * give;
    #ifdef OUT
      if (!lamp) c = mix(c, mix(mix(vec3(0.20, 0.42, 0.62), vec3(0.78, 0.92, 1.0), smoothstep(-0.2, 0.7, reflect(-E, N).y)), HOME * 1.25, 0.8 * step(dot(N, uSun), 0.05)) * (0.35 + 1.5 * dot(alb, vec3(0.333))), wk); // a window by day: the sky in it
    #endif
    #ifdef OUT
      if (lamp) c *= 1.0 - 0.62 * wk; // and nobody needs the lamps
      if (lamp) c = mix(c, alb * vec3(1.25, 0.50, 0.24) * (0.80 + 0.30 * N.y + 0.45 * max(dot(N, uSun), 0.0)), wk * step(alb.b, alb.r * 0.98)); // red paper in the light of day
      if (lamp && wk > 0.0) c = mix(c, mix(vec3(0.16, 0.36, 0.56), vec3(0.62, 0.82, 0.95), smoothstep(-0.2, 0.7, reflect(-E, N).y)) * (0.7 + dot(alb, vec3(0.5))), smoothstep(1.0, 1.25, alb.b / (alb.r + 0.001)) * step(abs(N.y), 0.3) * wk * 0.8); // the glass of a room where a candle may burn
    #endif
    gl_FragColor = vec4(skFog(c, vW), 1.0);
  } else {
    #ifdef OUT
      float moon = max(dot(N, uMoonDir), 0.0) * 0.85 + 0.15; vec3 light = uAmb * (0.25 + 0.75 * vL.r) * (0.8 + 0.2 * N.y) + uMoon * moon * vL.g + uLampC * uWarm * 0.10;
      if (wk > 0.0) { float sun = max(dot(N, uSun), 0.0) * smoothstep(0.04, 0.45, vL.r); light = mix(light, vec3(0.88, 0.76, 0.78) * (0.30 + 0.70 * vL.r) * (0.86 + 0.14 * N.y) + vec3(0.20, 0.23, 0.08) * max(-N.y * 0.5 + 0.5, 0.0) * vL.r + uSunC * sun * 1.15, wk); alb = mix(alb, AWAKE, wk); }
    #else
      vec3 light = uAmb * (0.16 + 0.84 * vL.r) * (0.92 + 0.10 * N.y) + uMoon * vL.g + uLampC * vL.b * uWarm * 1.15 + uAmb * uWarm * 0.8 * vL.r + uLampC * uWarm * 0.26 * (0.35 + 0.65 * vL.r);
    #endif
    light += uLanC * fall * hl * hl * (0.45 + 0.55 * vL.r); vec3 c = alb * light;
    if (gloss > 0.01) { vec3 m = reflect(-E, N); float s = max(dot(m, d / r), 0.0); c += (uLanC * fall * 0.6 * pow(s, 26.0) + uMoon * vL.g * 0.25 * pow(1.0 - abs(side), 3.0) + uLampC * uWarm * vL.b * 0.12 * pow(max(m.y, 0.0), 6.0)) * gloss * (alb * 0.7 + 0.3); }
    #ifdef OUT
      if (wk > 0.0) { float pane = smoothstep(0.10, 0.03, max(alb.r, alb.g) / 1.4) * step(alb.r * 1.15, alb.b) * step(abs(N.y), 0.3); vec3 sky = mix(vec3(0.16, 0.36, 0.56), vec3(0.62, 0.82, 0.95), smoothstep(-0.2, 0.7, reflect(-E, N).y)); c = mix(c, mix(sky, HOME * 1.1, 0.8 * step(dot(N, uSun), 0.05)), pane * wk * 0.72); } // a dark room behind the glass: by day the sky lies in it
    #endif
    gl_FragColor = vec4(skFog(c, vW), 1.0);
  }
  gl_FragColor.rgb = min(gl_FragColor.rgb, 1.5);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// moonlight and cobwebs: light comes on top, a web lies over it
const FXF = `uniform sampler2D map; uniform vec3 uMoon; uniform float uWarm, uFade; varying vec4 vL; varying vec2 vU; varying vec3 vW, vN;
void main() { vec4 tx = texture2D(map, vU); float web = 1.0 - step(0.5, vL.r), near = smoothstep(0.6, 5.0, distance(cameraPosition, vW)); vec3 l = tx.rgb * tx.a * uMoon * mix(1.0, 0.35, uWarm) * (vL.a > 0.01 ? vL.a * 0.42 * near * smoothstep(0.04, 0.5, abs(dot(normalize(vN), normalize(cameraPosition - vW)))) : 0.62) * uFade;
  gl_FragColor = vec4(mix(l, vec3(0.30, 0.34, 0.42) * tx.a * 0.7, web), web * tx.a * 0.55);
  #include <colorspace_fragment>
}`;
// halos and mist: flat spots that turn to you
const SPOTV = `attribute vec4 aAt, aTint; varying vec4 vT; varying vec2 vU; varying vec3 vW;
varying vec3 vP;
void main() { vec4 c = viewMatrix * vec4(aAt.xyz, 1.0); vU = uv; vT = aTint; vec2 s = position.xy * aAt.w; vP = vec3(position.xy, 9.0);
  #ifdef MIST
    s.y *= 0.42; vT.a *= smoothstep(1.2, 5.0, -c.z); if (aAt.w > 2.0) vP.z = aAt.y + s.y * viewMatrix[1][1]; // mist over the lawn goes thin where it meets the ground, else you see a hard line there
  #endif
  c.xy += s; vW = aAt.xyz; gl_Position = projectionMatrix * c; }`;
const SPOTF = pars => `${pars}
uniform sampler2D map; varying vec4 vT; varying vec2 vU; varying vec3 vW, vP;
void main() { float a = texture2D(map, vU).a * vT.a * smoothstep(1.0, 0.82, max(abs(vP.x), abs(vP.y))) * smoothstep(-0.05, 1.0, vP.z);
  #ifdef MIST
    gl_FragColor = vec4(skFog(vT.rgb, vW) * a, a);
  #else
    gl_FragColor = vec4(vT.rgb * a, 0.0);
  #endif
  #include <colorspace_fragment>
}`;

export function houseDoors(C) {
  return DOORS.map(d => ({ ...d, open: 0, want: 0, dir: 1, held: 0, shut: 0, solid: C.more({ kind: 'box', look: 'none', wall: true, name: 'door', x: d.x, z: d.z, hx: d.ax === 'x' ? 0.09 : d.w / 2, hz: d.ax === 'x' ? d.w / 2 : 0.09, y: d.y + d.h, h: d.h }) }));
}

// Keep the moving leaf and its collision box together, even on a replay.
export function stepDoor(d, dt, me, sound) {
  const along = d.ax === 'x' ? me.x - d.x : me.z - d.z, across = abs(d.ax === 'x' ? me.z - d.z : me.x - d.x);
  const level = abs(me.y - d.y) < 1.6, by = level && abs(along) < 2.1 && across < d.w / 2 + 0.7;
  const near = by && !(d.locked && along > 0);
  if (d.shut > 0) d.shut -= dt;
  if (d.held > 0) d.held -= dt;
  if (by && d.locked) { if (near) d.locked = false; else sound?.('locked', d); }
  // A fright can slam the door after its warning. Wait until the player clears the threshold.
  const occupied = d.solid.gone && level && abs(along) < 0.6 && across < d.w / 2;
  if (occupied) d.want = 1;
  else if (d.shut > 0) d.want = 0;
  else if (d.held > 0 || d.stay) d.want = 1;
  else if (d.secret) d.want = 0;
  else if (near) {
    if (!d.want) { d.dir = along > 0 ? -1 : 1; sound?.('creak', d); }
    d.want = 1;
  } else if (d.want && (abs(along) > 3 || !level || across > d.w)) {
    d.want = 0;
    sound?.('close', d);
  }
  const was = d.open;
  d.open = d.want ? min(1, d.open + dt * 2.6) : max(0, d.open - dt * (d.shut > 0 ? 3.4 : 1.5));
  d.solid.gone = d.open > 0.35;
  if (was > 0 && d.open === 0) sound?.('thud', d);
}

export async function createHouse({ w, look, C }) {
  const load = async () => { const s = sheet(new URL('../assets/haunt.webp', import.meta.url).href, look.tier, look.lean), t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = look.tier === 'low' ? 1 : 4; once(t).needsUpdate = true; return t; };
  const open = a => { const b = new Uint16Array(a.length); let hi = 0; for (let i = 0; i < a.length; i++) { b[i] = hi - a[i]; if (!a[i]) hi++; } return new THREE.BufferAttribute(b, 1); }; // the triangles are kept as 'how far below the highest so far' (art/sky/haunt.py, close)
  const [pack, map] = await Promise.all([loadPack('haunt'), load()]), geo = {}; let info = null;
  pack.scene.traverse(o => { if (o.userData?.place) info = o.userData; if (!o.isMesh) return; const s = o.geometry, n = new THREE.BufferGeometry(); for (const [a, b] of [['position', 'position'], ['normal', 'normal'], ['uv', 'uv'], ['aL', 'color']]) n.setAttribute(a, s.attributes[b]); n.setIndex(info?.coded ? open(s.index.array) : s.index); geo[o.name] = n; });
  const group = new THREE.Group(), own = []; group.name = 'haunt'; w.scene.add(group); const col = (r, g, b) => ({ value: new THREE.Vector3(r, g, b) });
  const U = { map: { value: map }, uAmb: col(0.085, 0.105, 0.195), uMoon: col(0.52, 0.66, 0.98), uMoonDir: { value: new THREE.Vector3(-0.45, 0.62, 0.64).normalize() }, uLampC: col(1.16, 0.80, 0.46), uLanC: col(1.75, 1.10, 0.52), uPane: col(0.62, 0.80, 1.12), uLamp: col(1.55, 1.02, 0.5), uLan: { value: new THREE.Vector4(0, -99, 0, 0) }, uWarm: { value: 0 }, uFade: { value: 1 }, uWake: { value: w.nature?.wake || new THREE.Vector4() }, uSun: look.U.sunDir, uSunC: look.U.sunCol };
  const O = { ...U, uAmb: col(0.20, 0.25, 0.40), uMoon: col(0.50, 0.62, 0.86) }, uni = o => ({ ...look.glsl.uniforms, ...o });
  const mat = (name, uniforms, defines, more = {}, vs = VERT, fs = FRAG(look.glsl.pars)) => { const m = new THREE.ShaderMaterial({ name: 'haunt:' + name, vertexShader: vs, fragmentShader: fs, uniforms: uni(uniforms), defines, ...more }); own.push(m); return m; };
  const cover = createCover(THINGS), WHO = [], IN = mat('in', { ...U, ...cover.uniforms }, { OUTSIDE: '0.0' }, { alphaToCoverage: !!w.veiled }, VERT, cover.frag(FRAG(look.glsl.pars), !!w.veiled)), OUT = mat('out', O, { OUTSIDE: '1.0', OUT: 1, CUT: 1, AWAKE: 'alb * vec3(1.42, 1.22, 1.08) + vec3(0.015)' }), LOOSE = mat('loose', U, { OUTSIDE: '0.0', CUT: 1 }, { side: THREE.DoubleSide });
  // CLEAR: what stands alone in the garden and is taller than you opens before you and before the animal you fight (before.js)
  const POSTS = [...GROVE.map(([, x, z]) => ({ x, y: 0.4, z })), ...STONES.map(([x, z]) => ({ x, y: 0.4, z })), ...[-1, 1].map(i => ({ x: GATE.x + i * 2.35, y: 0, z: GATE.z })), { x: SIGN.x, y: 0, z: SIGN.z }];
  const WOOD = mat('wood', O, { OUTSIDE: '1.0', OUT: 1, CUT: 1, AWAKE: 'mix(alb * vec3(2.3, 1.75, 1.25) + vec3(0.05, 0.03, 0.01), vec3(0.20, 0.34, 0.07) * (0.6 + 2.0 * alb.g), smoothstep(0.1, 0.8, N.y + 0.35 * sin(vW.x * 5.0 + vW.y * 3.0)) * 0.8)' }); if (w.dissolve && w.thin) { w.dissolve(WOOD, false, w.veiled); w.thin(WOOD, '1.8', '3.6', w.veiled); } // CLEAR: a bare tree between the lens and you opens, as every tree outside this garden does
  const front = createFront(w, new THREE.Group(), POSTS);
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, FX = mat('fx', U, {}, { ...over, side: THREE.DoubleSide }, VERT, FXF);
  let warm = () => 0; const SEES = new Set(), hall = { warm: {}, dim: {} }; // dim: how much of the moonbeams is left in a room (somebody stands before the window)
  const dress = (m, zone, fixed) => { m.userData.zone = zone; m.matrixAutoUpdate = false; m.onBeforeRender = (_, __, ___, ____, mt) => { const v = fixed ?? hall.warm[m.userData.zone] ?? 0; mt.uniforms.uWarm.value = v; mt.uniforms.uFade.value = hall.dim[m.userData.zone] ?? 1; mt.uniformsNeedUpdate = true; }; return m; };
  const mesh = (n, m, zone, fixed) => { const o = dress(new THREE.Mesh(geo[n], m), zone, fixed), p = info.place[n]; o.name = n; o.position.set(p[0], p[1], p[2]); o.scale.setScalar(p[3] / 8192); o.updateMatrix(); group.add(o); return o; };
  const rooms = Object.keys(geo).filter(n => n.startsWith('in_') || n.startsWith('fx_')).map(n => { const o = mesh(n, n[0] === 'i' ? IN : FX, n.slice(3)); if (n[0] === 'f') o.renderOrder = 3; return o; }), ext = mesh('ext', OUT, 'out');
  // the garden: everything more than once is one draw
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), EU = new THREE.Euler(); const lawn = C.solids.find(s => s.kind === 'land'), top = (x, z) => lawn.top(x, z);
  function many(n, m, l, zone, fixed) { const o = dress(new THREE.InstancedMesh(geo[n], m, max(1, l.length)), zone, fixed), k = info.place[n][3] / 8192; l.forEach((q, i) => o.setMatrixAt(i, M.compose(P.set(q.x, q.y, q.z), Q.setFromAxisAngle(UP, q.yaw || 0), S.setScalar(k * (q.size || 1))))); o.name = n; o.count = l.length; o.updateMatrix(); o.computeBoundingSphere(); group.add(o); own.push(o); return o; }
  const garden = [ext, many('tree_a', WOOD, GROVE.filter(g => g[0] === 'tree_a').map(([, x, z, yaw, size]) => ({ x, y: top(x, z), z, yaw, size })), 'out'), many('tree_b', WOOD, GROVE.filter(g => g[0] === 'tree_b').map(([, x, z, yaw, size]) => ({ x, y: top(x, z), z, yaw, size })), 'out'),
    many('gate', WOOD, [{ x: GATE.x, y: 0, z: GATE.z }], 'out'), many('fence', WOOD, FENCE.map(f => ({ ...f, y: 0, yaw: 0 })), 'out'), many('stonelamp', WOOD, STONES.map(([x, z], i) => ({ x, y: top(x, z), z, yaw: i * 1.7 })), 'out', 0.75), many('signpost', WOOD, [{ x: SIGN.x, y: 0, z: SIGN.z, yaw: SIGN.yaw }], 'out', 0.4)];

  // SPEED: a thousand triangles a tree, and most of the grove stands behind you: only the trees that may be in view. With a wide edge: the camera is that of the picture before
  const grove = garden.slice(1, 3).map(o => { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); return { o, all: o.instanceMatrix.array.slice(), sum: '', far: null, balls: Array.from({ length: o.count }, (_, i) => { o.getMatrixAt(i, M); return g.boundingSphere.clone().applyMatrix4(M); }) }; }), LENS = new THREE.Frustum();
  // a tree further on has a simpler form of itself (thin.js, made beside the game): half the triangles, its bark moves less than two dots of a phone. Until that is there, and on a strong computer, every tree is whole
  let forms = null; if (look.tier !== 'high') { forms = createThinner(); Promise.all(grove.map(async g => { const k = Math.cbrt(Math.abs(M.fromArray(g.all).determinant())), l = await forms.ask(request(g.o.geometry, [.15, .25], { scale: k })), f = l[0]; if (!f || !forms) return; const s = new THREE.BufferGeometry(); for (const a in g.o.geometry.attributes) s.setAttribute(a, g.o.geometry.attributes[a]); s.setIndex(new THREE.BufferAttribute(f.idx, 1)); s.boundingSphere = g.o.geometry.boundingSphere; const o = dress(new THREE.InstancedMesh(s, g.o.material, g.balls.length), 'out'); o.name = g.o.name + ' far'; o.count = 0; o.boundingSphere = g.o.boundingSphere; o.updateMatrix(); own.push(o, s); group.add(o); garden.push(o); g.far = o; g.sum = ''; })).finally(() => { forms?.dispose(); forms = null; }); }
  function thin(c) {
    forms?.step([], .8); LENS.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    for (const g of grove) {
      let sum = ''; for (let i = 0; i < g.balls.length; i++) { const b = g.balls[i], d = b.center.distanceTo(c.position), far = 2 + d * .12 + b.radius; let on = 1; for (let k = 0; k < 5 && on; k++) if (LENS.planes[k].distanceToPoint(b.center) < -far) on = 0; if (on && g.far && d > (g.sum[i] === '2' ? 14 : 15)) on = 2; sum += on; }
      if (sum === g.sum) continue; g.sum = sum; for (const [o, kind] of [[g.o, '1'], [g.far, '2']]) { if (!o) continue; let n = 0; const A = o.instanceMatrix.array; for (let i = 0; i < sum.length; i++) if (sum[i] === kind) { for (let k = 0; k < 16; k++) A[n * 16 + k] = g.all[i * 16 + k]; n++; } o.count = n; o.instanceMatrix.needsUpdate = true; }
    }
  }

  // ------------------------------------------------------------ the doors: two leaves, they turn away from you
  const doors = houseDoors(C), byId = Object.fromEntries(doors.map(d => [d.id, d]));
  const leaves = dress(new THREE.InstancedMesh(geo.leaf, LOOSE, doors.length * 2), 'leaf'), books = dress(new THREE.InstancedMesh(geo.bookleaf, LOOSE, 1), 'library'); leaves.frustumCulled = books.frustumCulled = false; own.push(leaves, books); group.add(leaves, books); const LK = info.place.leaf[3] / 8192;
  function turnDoors(dt, me, sound) {
    let n = 0; books.visible = false;
    for (const d of doors) {
      stepDoor(d, dt, me, sound);
      const drawn = SEES.has(ZONE(d.a) === 'garden' ? 'out' : ZONE(d.a)) || SEES.has(d.b === 'garden' ? 'out' : ZONE(d.b)); if (!drawn) continue; const k = d.open * d.open * (3 - 2 * d.open);
      if (d.secret) { books.visible = true; const bk = info.place.bookleaf[3] / 8192; books.setMatrixAt(0, M.compose(P.set(d.x - k * (d.w + 0.05), d.y, d.z), Q.identity(), S.set(bk * (d.w + 0.24), bk * (d.h + 0.1), bk))); books.instanceMatrix.needsUpdate = true; continue; }
      for (const s of [-1, 1]) { const a = k * 1.62 * d.dir, w2 = d.w / 2, base = d.ax === 'x' ? PI / 2 : 0, hx = d.ax === 'x' ? d.x : d.x + s * w2, hz = d.ax === 'x' ? d.z + s * w2 : d.z, face = d.ax === 'x' ? (s > 0 ? PI / 2 : -PI / 2) : (s > 0 ? PI : 0), swing = d.ax === 'x' ? s * a : -s * a; leaves.setMatrixAt(n++, M.compose(P.set(hx, d.y + 0.01, hz), Q.setFromAxisAngle(UP, face + swing), S.set(LK * w2, LK * d.h, LK))); }
    }
    leaves.count = n; leaves.visible = n > 0; leaves.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------ loose things, flames, halos, mist
  const loose = []; function put(n, zone, { m = LOOSE, fixed } = {}) { const o = dress(new THREE.Mesh(geo[n], m), zone, fixed), k = info.place[n][3] / 8192; o.name = n; o.scale.setScalar(k); o.userData.k = k; o.matrixAutoUpdate = true; group.add(o); loose.push(o); return o; }
  const quad = (n, mist) => { const g = new THREE.InstancedBufferGeometry(), q = info.regions[mist ? 'puff' : 'halo'], [SW, SH] = info.size, u0 = (q[0] + 1) / SW, u1 = (q[2] - 1) / SW, v0 = (q[1] + 1) / SH, v1 = (q[3] - 1) / SH; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([u0, v1, u1, v1, u1, v0, u0, v0]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), tint = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); at.setUsage(THREE.DynamicDrawUsage); tint.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', at); g.setAttribute('aTint', tint); const m = mat(mist ? 'mist' : 'halo', { map: U.map }, mist ? { MIST: 1 } : {}, over, SPOTV, SPOTF(look.glsl.pars)), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = mist ? 4 : 5; o.name = mist ? 'mist' : 'halo'; group.add(o); own.push(g); let i = 0;
    return { o, start() { i = 0; }, add(x, y, z, r, c, a) { if (i >= n || a < 0.004) return; at.setXYZW(i, x, y, z, r); tint.setXYZW(i++, c[0], c[1], c[2], a); }, end() { g.instanceCount = i; o.visible = i > 0; at.needsUpdate = tint.needsUpdate = true; } }; };
  const halos = quad(48, false), mist = quad(26, true), WARMC = [1.0, 0.62, 0.26], fog = Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, d = 8 + (i * 7.3) % 26; return { x: cos(a) * d * 1.2, z: 9 + sin(a) * d * 0.9, r: 4 + (i * 3.1) % 3.4, v: 0.18 + (i % 4) * 0.07, p: i * 1.7 }; }), puffs = [];

  // ------------------------------------------------------------ every picture
  let T = 0, zone = 'out', V = new THREE.Vector3(); const F = new THREE.Vector3();
  function update(dt, { me, eye, lan, warm: f, sound }) {
    front.step(w.camera, me); WHO.length = 0; WHO.push(me); if (w.cam?.view?.inn) WHO.push(...w.cam.view.inn); cover.step(dt, w.camera.position, WHO);
    T += dt; warm = f; const room = roomAt(me.x, me.y, me.z); zone = room ? ZONE(room) : 'out'; const er = roomAt(eye.x, eye.y - 0.3, eye.z, 0.3), ez = er ? ZONE(er) : 'out'; w.camera.getWorldDirection(F); thin(w.camera);
    SEES.clear(); const open = q => (q.door ? byId[q.id].open : 1), sees = q => { V.set(q.x - eye.x, q.y - eye.y, q.z - eye.z); const l = V.length(); return l < 3.4 || V.dot(F) / l > 0.35; }; inSight(zone, open, sees, SEES); if (ez !== zone) inSight(ez, open, sees, SEES, 1); if (SEES.has('out') && me.y < 4 && hypot(me.x + 9, me.z + 4) < 17) SEES.add('vault');
    for (const z of ['hall', 'dining', 'kitchen', 'library', 'music', 'back', 'west', 'run', 'child', 'attic', 'jars', 'vault', 'out']) { const g = f(z), v = hall.warm[z] ?? g; hall.warm[z] = abs(g - v) < 0.002 ? g : calm(v, g, dt, 0.9); } hall.warm.leaf = hall.warm[zone] * 0.8;
    turnDoors(dt, me, sound); U.uLan.value.set(lan.x, lan.y, lan.z, lan.power);
    for (const o of rooms) o.visible = SEES.has(o.userData.zone); for (const o of garden) o.visible = SEES.has('out'); for (const o of loose) if (o.userData.on !== undefined) o.visible = o.userData.on && SEES.has(o.userData.zone);
    // mist over the lawn, and what somebody blew
    mist.start(); const still = (1 - (hall.awake || 0)) ** 2; if (SEES.has('out') && still > 0.01) for (const m of fog) { const x = m.x + sin(T * m.v * 0.5 + m.p) * 4, z = m.z + cos(T * m.v * 0.37 + m.p) * 3; if (z < -5 && abs(x) < 17) continue; mist.add(x, 0.7, z, m.r, [0.50, 0.60, 0.68], (0.20 + 0.06 * sin(T * 0.3 + m.p)) * still); } for (let i = 0; i < 3; i++) if (SEES.has('out')) mist.add(POND.x + sin(T * 0.2 + i * 2) * 3, 0.55, POND.z + cos(T * 0.17 + i * 2.2) * 3, 3.4, [0.44, 0.62, 0.60], 0.24 * still);
    for (let i = puffs.length - 1; i >= 0; i--) { const q = puffs[i]; q.t += dt; if (q.t > q.life) { puffs.splice(i, 1); continue; } const u = q.t / q.life; mist.add(q.x + q.vx * q.t, q.y + q.vy * q.t, q.z + q.vz * q.t, q.r * (0.5 + 0.8 * u), q.c, q.a * sin(PI * min(1, u * 1.15 + 0.02))); } mist.end();
  }
  const STAR = STONES.map(([x, z]) => ({ x, y: top(x, z) + 1.04, z }));
  return { group, geo, info, cover, U, O, IN, LOOSE, OUT, doors: byId, list: doors, rooms, put, many, halos, WARMC, stones: STAR, top, get zone() { return zone; }, sees: SEES, warm: hall.warm, dim: hall.dim, set awake(v) { hall.awake = v; }, get awake() { return hall.awake || 0; }, update,
    puff(x, y, z, n = 5, c = [0.40, 0.48, 0.64], a = 0.26, r = 0.8) { for (let i = 0; i < n && puffs.length < 12; i++) puffs.push({ x, y, z, vx: (Math.random() - 0.5) * 0.9, vy: 0.15 + Math.random() * 0.4, vz: (Math.random() - 0.5) * 0.9, r: r * (0.7 + Math.random() * 0.6), a, c, t: 0, life: 1.4 + Math.random() }); },
    dispose() { forms?.dispose(); forms = null; group.removeFromParent(); for (const d of doors) d.solid.away(); for (const n in geo) geo[n].dispose(); for (const o of own) o.dispose?.(); map.dispose(); } };
}
export const SIGN = { x: 3.4, z: 26.2, yaw: 0.25 }; void CANDLES;
