// WOLKENTUIN, the mountain of the giants: its picture. The rock, the caves, the paths, bridges, the great door, water, clouds, and the light on it.
//   const R = await createRock({ w, look, C })
//   R.update(dt, { me, eye, lan, room, doors, lit })   room: '' outside or the name of the room (places/peak.js C.inside); lan: { x, y, z, power }
//   R.light(x, y, z)   -> how light it is there, for figures;  R.put(name) -> a loose thing;  R.halos / R.mist: spots that turn to you;  R.flash(k)
// No lamps: how open a spot lies and how much light crystals and mushrooms give there lie baked in the points (art/sky/peak.py); your lantern is one
// point in the shader. The paint is that of the isles (assets/nature/cliff, rock), laid on from three sides. Outside is not drawn while you are inside.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet, squeeze } from '../fetch.js';
import { loadPack } from '../look.js';
import { hidden } from './peak_veil.js';
import { createFlames, takeEmbers } from './peak_flame.js';
import { Field, chop } from '../herd.js';
import { farForms, settle } from './peak_far.js';
import { createAway } from './peak_away.js';

const { min, max, abs, hypot, sin, cos, PI, exp } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), calm = (a, b, dt, k) => a + (b - a) * (1 - exp(-k * dt));
const BEYOND = 22; // metres of rock round a hall: further than the lens ever stands behind you
const VERT = `attribute vec4 aL; varying vec4 vL; varying vec3 vW, vN; varying float vI;
void main() { vec4 p = vec4(position, 1.0); vec3 n = normal; vL = aL; vI = 0.0;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = normalize(mat3(instanceMatrix) * n); vI = instanceMatrix[3].x + instanceMatrix[3].z;
  #endif
  p = modelMatrix * p; vW = p.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAG = pars => `${pars}
uniform sampler2D tRock, tCliff; uniform vec3 uAmb, uCold, uLive, uLanC, uFlash, uMouthC; uniform vec4 uLan, uMouth; uniform float uIn, uPulse; varying vec4 vL; varying vec3 vW, vN; varying float vI;
void main() {
  vec3 N = normalize(vN), E = normalize(cameraPosition - vW); vec3 a = abs(N), w = a * a * a; w /= w.x + w.y + w.z; float kind = vL.a;
  if (kind > 0.9) { // it gives light itself: crystal and mushroom
    float g = vL.g / (vL.g + vL.b + 0.001), rim = 1.0 - max(dot(N, E), 0.0), q = 0.80 + 0.20 * sin(skTime * 0.9 + vW.x * 0.6 + vW.z * 0.4); vec3 c = mix(uLive, uCold, g);
    if (abs(g - 0.5) < 0.12) c = vec3(1.5, 0.44, 0.14); c = c * (0.10 + 0.52 * vL.r * vL.r * vL.r + 0.55 * rim * rim) * q * uPulse; c += vec3(0.75, 0.85, 1.0) * pow(max(dot(reflect(-E, N), normalize(vec3(0.3, 0.9, 0.2))), 0.0), 14.0) * 0.28;
    gl_FragColor = vec4(skFog(c, vW), 1.0);
  } else {
    // paint: blocks on what stands, worn stone on what lies
    vec2 s = vec2(0.055, 0.074); vec3 up = texture2D(tRock, vW.xz * 0.16 + vI).rgb, side; float st = w.x + w.z, wide = texture2D(tRock, vec2(vW.x - vW.z, vW.y * 0.5) * 0.021 + vW.y * 0.004).g;
    if (uIn > 0.5) side = texture2D(tCliff, vec2(vW.z, vW.y) * s + 0.31).rgb * w.x + texture2D(tCliff, vec2(vW.x, vW.y) * s).rgb * w.z;
    else { float far = smoothstep(26.0, 74.0, distance(cameraPosition, vW)); vec2 q = abs(N.x) > abs(N.z) ? vec2(vW.z, vW.y) + 5.6 : vW.xy; side = mix(texture2D(tCliff, q * s).rgb, texture2D(tCliff, q * vec2(0.0155, 0.0125) + 0.17).rgb, 0.12 + 0.88 * far) * st; } // from far away blocks as large as houses
    vec3 alb = mix(up * 1.05, side / max(st, 0.001), smoothstep(0.25, 0.75, st)), fine = mix(texture2D(tRock, vec2(vW.x + vW.z, vW.y) * 0.31 + vI).rgb, texture2D(tRock, vW.xz * 0.23 + vI).rgb, smoothstep(0.35, 0.65, w.y)); float l = dot(alb, vec3(0.3, 0.55, 0.15));
    if (kind < 0.12) { alb = mix(vec3(l), alb, 0.34) * mix(vec3(0.56, 0.62, 0.78), vec3(0.74, 0.76, 0.82), smoothstep(0.2, 0.7, l)); alb *= 0.80 + 0.45 * fine.g;
      if (uIn < 0.5) { // moss below, bare dark rock, frost above the clouds
        alb *= 0.62 + 0.72 * wide; float lie = smoothstep(0.42, 0.80, N.y + (fine.g - 0.6) * 0.5), f = smoothstep(56.0, 92.0, vW.y + 26.0 * (wide - 0.55)) * lie, m = smoothstep(30.0, 3.0, vW.y + 14.0 * (wide - 0.55)) * lie; alb = mix(alb, vec3(0.30, 0.40, 0.20) * (0.55 + 0.75 * fine.g), m * 0.72 * (0.35 + 0.65 * vL.r)); alb = mix(alb, vec3(0.50, 0.60, 0.80) * (0.62 + 0.45 * fine.g), f * 0.52 * vL.r); } }
    else if (kind < 0.37) { alb = mix(vec3(dot(fine, vec3(0.33))), fine, 0.4) * vec3(0.72, 0.78, 0.80) * 0.95; if (uIn < 0.5) alb = mix(alb, vec3(0.50, 0.60, 0.80) * (0.62 + 0.45 * fine.g), 0.45 * smoothstep(56.0, 92.0, vW.y) * smoothstep(0.5, 0.8, N.y)); }
    else if (kind < 0.62) { alb = fine * vec3(0.60, 0.40, 0.28); }
    else { alb = mix(vec3(dot(fine, vec3(0.33))), fine, 0.7) * vec3(1.02, 0.95, 0.80); }
    vec3 light; float ao = vL.r;
    if (uIn > 0.5) { light = uAmb * (0.22 + 0.78 * ao) * (0.85 + 0.25 * N.y) + uCold * vL.g * 0.95 + uLive * vL.b * 0.72; }
    else { float sun = dot(N, skSun), lit = smoothstep(-0.05, 0.12, sun) * 0.55 + smoothstep(0.35, 0.62, sun) * 0.45; light = mix(skDown, skUp, N.y * 0.5 + 0.5) * (0.30 + 0.62 * ao) + skSunCol * lit * (0.25 + 0.75 * ao) * 0.95 + skRim * pow(1.0 - max(dot(N, E), 0.0), 4.0) * 0.16 * ao + vec3(1.45, 0.40, 0.10) * vL.g * uPulse * (0.35 + 0.9 * smoothstep(0.45, 0.75, fine.g)); }
    if (uIn < 0.5) light += vec3(0.78, 0.88, 1.24) * max(0.30 - dot(light, vec3(0.333)), 0.0) * (0.35 + 0.65 * ao); // dusk and storm: never so dark that you cannot see where the wall is
    vec3 d = uLan.xyz - vW; float r = length(d), hl = dot(N, d / r) * 0.5 + 0.5, fall = uLan.w / (1.0 + 0.10 * r + 0.13 * r * r) * smoothstep(17.0, 6.0, r);
    vec3 m = uMouth.xyz - vW; float mr = length(m); light += uMouthC * (dot(N, m / mr) * 0.5 + 0.5) * uMouth.w / (1.0 + 0.05 * mr * mr) * smoothstep(20.0, 8.0, mr) * (0.35 + 0.65 * ao); // the way in: from outside two lanterns, from inside the day
    light += uLanC * fall * hl * hl * (0.45 + 0.55 * ao) + uFlash * (0.35 + 0.65 * max(N.y, 0.0)) * ao; vec3 c = alb * alb * 1.35 * light + alb * light * 0.25, f = skFog(c, vW); if (uIn < 0.5) f = mix(c * 1.25, f, 0.52) * mix(1.0, 0.86, smoothstep(40.0, 150.0, distance(cameraPosition, vW))); // seen from afar it stands dark against the sky, and keeps its blocks and its snow
    gl_FragColor = vec4(f, 1.0);
  }
  gl_FragColor.rgb = min(gl_FragColor.rgb, 1.6);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// the black lake and the water on the slide: still, dark, with what shines above it in it; rings where a stone went under
const WATER = pars => `${pars}
uniform sampler2D tRock; uniform vec3 uAmb, uCold, uLive, uLanC; uniform vec4 uLan, uRing; uniform float uFlow; varying vec3 vW; varying vec4 vL;
void main() { vec3 E = normalize(cameraPosition - vW); float t = skTime; vec2 q = vW.xz; float a = texture2D(tRock, q * 0.07 + vec2(t * 0.006, t * 0.004)).g, b = texture2D(tRock, q * 0.19 - vec2(t * 0.012, t * 0.009)).g;
  vec3 N = normalize(vec3((a - 0.5) * 0.35 + (b - 0.5) * 0.25, 1.0, (b - 0.5) * 0.35)); float fres = pow(1.0 - max(dot(N, E), 0.0), 3.0); vec3 c = vec3(0.006, 0.014, 0.022) + uAmb * 0.10 + (uCold * vL.g + uLive * vL.b) * (0.10 + 0.55 * fres);
  vec3 d = uLan.xyz - vW; float r = length(d); vec3 R = reflect(-E, N); c += uLanC * uLan.w * (0.02 / (1.0 + 0.08 * r * r) + 0.55 * pow(max(dot(R, d / r), 0.0), 40.0) * smoothstep(20.0, 4.0, r)); float e = distance(q, uRing.xy); c += uCold * 0.35 * uRing.w * smoothstep(0.35, 0.0, abs(e - uRing.z));
  if (uFlow > 0.5) { float side = abs(vL.r - 1.0), wild = texture2D(tRock, vec2(vL.r * 0.3, vL.a * 0.23 - t * 0.30)).g; if (side > 0.74 + 0.36 * wild || vL.g < 1.7 * wild) discard; /* a torn edge, never a straight one */ float f = texture2D(tRock, vec2(vL.r * 0.55, vL.a * 0.10 - t * 0.55)).g, g = texture2D(tRock, vec2(vL.r * 1.3 + 0.4, vL.a * 0.22 - t * 0.9)).r; c = mix(vec3(0.02, 0.10, 0.14), vec3(0.42, 0.80, 0.88), smoothstep(0.52, 0.78, f * 0.6 + g * 0.5)) * (0.35 + uLan.w * 1.1 / (1.0 + 0.05 * r * r)) * (1.0 + 0.45 * smoothstep(0.45, 0.85, side)); }
  gl_FragColor = vec4(skFog(c, vW), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SPOTV = `attribute vec4 aAt, aTint; varying vec4 vT; varying vec2 vU; varying vec3 vW;
void main() { vec4 c = viewMatrix * vec4(aAt.xyz, 1.0); vU = position.xy; vT = aTint; vec2 s = position.xy * aAt.w;
  #ifdef MIST
    s.y *= 0.46; vT.a *= smoothstep(1.5, 9.0, -c.z);
  #endif
  c.xy += s; vW = aAt.xyz; gl_Position = projectionMatrix * c; }`;
const SPOTF = pars => `${pars}
uniform sampler2D tRock; varying vec4 vT; varying vec2 vU; varying vec3 vW;
void main() { float r = length(vU);
  #ifdef MIST
    float n = texture2D(tRock, vU * 0.22 + vW.xz * 0.013 + skTime * 0.004).g; float a = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.9) * smoothstep(1.0, 0.62, r) * vT.a; /* and nothing left where its square ends */ vec3 c = skFog(vT.rgb * (0.80 + 0.22 * vU.y), vW); gl_FragColor = vec4(c * a, a);
  #else
    float a = (exp(-r * r * 7.0) * 0.8 + exp(-r * r * 46.0) * 0.7) * smoothstep(1.0, 0.7, r) * vT.a; gl_FragColor = vec4(vT.rgb * a, 0.0);
  #endif
  #include <colorspace_fragment>
}`;
// which parts are drawn from which room: what you can see of the others from there
const SEE = { crack: ['a'], hall_a: ['a'], gap: ['a'], hall_b: ['a'], down_a: ['a'], heart: ['a', 'b', 'h'], stairs: ['h', 'a'], holle: ['h'], descent: ['a', 'b'], maze: ['b'], den: ['b'], krakel: ['b'], slide_a: ['c', 'b'], bowl: ['c'], slide_b: ['c'], lake: ['c'] };

export async function createRock({ w, look, C }) {
  const Q = C.plan, load = async (n, small) => { const s = sheet(new URL(`../assets/nature/${n}.webp`, import.meta.url).href, small ? look.tier : 'high', look.lean), t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = look.tier === 'low' ? 1 : 4; once(t).needsUpdate = true; return t; };
  const [pack, tRock, tCliff] = await Promise.all([loadPack('peak'), load('rock'), load('cliff', true)]), geo = {}; let info = null;
  pack.scene.traverse(o => { if (o.userData?.place) info = { ...o.userData, place: Object.fromEntries(Object.entries(o.userData.place).map(([k, p]) => [k, [p[0], p[1], p[2], p[3] / 8192]])) }; /* the points lie in steps of 1/8192 of the piece */ if (!o.isMesh) return; const s = o.geometry, n = new THREE.BufferGeometry(); for (const [a, b] of [['position', 'position'], ['normal', 'normal'], ['aL', 'color']]) n.setAttribute(a, s.attributes[b]); n.setIndex(s.index); geo[o.name] = n; });
  const group = new THREE.Group(), out = new THREE.Group(), ins = {}, own = []; group.name = 'peak'; w.scene.add(group); group.add(out); const col = (r, g, b) => ({ value: new THREE.Vector3(r, g, b) });
  const U = { tRock: { value: tRock }, tCliff: { value: tCliff }, uAmb: col(0.060, 0.078, 0.135), uCold: col(0.26, 0.86, 1.10), uLive: col(0.52, 0.80, 0.42), uLanC: col(1.95, 1.18, 0.55), uFlash: col(0, 0, 0), uLan: { value: new THREE.Vector4(0, -99, 0, 0) }, uPulse: { value: 1 }, uMouth: { value: new THREE.Vector4(0, -99, 0, 0) }, uMouthC: col(1.9, 0.98, 0.40), uRing: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const mat = (name, uniforms, defines = {}, more = {}, vs = VERT, fs = FRAG(look.glsl.pars)) => { const m = new THREE.ShaderMaterial({ name: 'peak:' + name, vertexShader: vs, fragmentShader: fs, uniforms: { ...look.glsl.uniforms, ...uniforms }, defines, ...more }); own.push(m); return m; };
  const OUT = mat('out', { ...U, uIn: { value: 0 } }), IN = mat('in', { ...U, uIn: { value: 1 } }), two = { side: THREE.DoubleSide }, OUT2 = mat('out2', { ...U, uIn: { value: 0 } }, {}, two), DAY = new THREE.Vector3(), IN2 = mat('in2', { ...U, uIn: { value: 1 }, uMouthC: { value: DAY } }, {}, two); IN.uniforms.uMouthC = { value: DAY };
  const PIT = mat('pit', { ...U, uIn: { value: 0 } }); w.dissolve?.(PIT); w.thin?.(PIT, '1.4', '3.2', false, true); // LAIR: never the floor: with the lens low you looked through it at the land below. JOIN: the bare trees of the Old Nian's quarry are one piece with it, and stood before you in the fight; now they open round you like every other tree (world.js: the round hole)
  // LAIR: in a fight with a giant the rock opens round you too (world.js: lair). Only then: everywhere else it stays shut and costs nothing more. Outside it takes the paint of the quarry, in the caves one of its own.
  const SHELL = mat('shell', { ...U, uIn: { value: 1 }, uMouthC: IN.uniforms.uMouthC }); w.dissolve?.(SHELL); // no thinning before the lens: behind the wall of a cave there is nothing
  const GROWN = mat('grown', { ...U, uIn: { value: 1 }, uMouthC: IN.uniforms.uMouthC }); w.dissolve?.(GROWN); w.thin?.(GROWN); // CLEAR: crystals and mushrooms stood before you in the fight with a giant; the rock itself stays shut
  const mesh = (n, m, to) => { const o = new THREE.Mesh(geo[n], m), p = info.place[n]; o.name = n; o.position.set(p[0], p[1], p[2]); o.scale.setScalar(p[3]); o.updateMatrix(); o.matrixAutoUpdate = false; to.add(o); return o; };
  for (const n in geo) if (!info.place[n]) delete geo[n];
  if (geo.walk && Q.mouth) { const p = geo.walk.attributes.position, m = Q.mouth, o = info.place.walk, k = o[3]; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * k + o[0] - m.x, y = p.getY(i) * k + o[1], z = p.getZ(i) * k + o[2] - m.z; if (abs(y) < 0.6 && x * m.ox + z * m.oz > -1.6 && hypot(x, z) < 13) p.setY(i, Math.round((y - 0.45 - o[1]) / k)); } p.needsUpdate = true; } // before the opening the meadow is the floor: the bare slab lies under the grass, not through it
  const SPARKS = geo.walk ? takeEmbers(geo.walk.index.array, geo.walk.attributes, info.place.walk) : { at: [] }; if (SPARKS.at.length) geo.walk.setIndex(SPARKS.index); // the small lights on the low wall burn too (below, FIRE)
  // the outside is one thing to draw, cut into squares of 9 m: only those in view, and not what stands behind the mountain itself (world.js asks this once a picture)
  const blocks = []; const LIST = [...Object.keys(geo).filter(n => /^(rock|walk|nest|mark$)/.test(n)).map(n => [n, 0, 0, 0, 1]), ...(Q.fires || []).map(f => ['lamp', f.x, f.y, f.z, 0.85])], bake = ([n, fx, fy, fz, fk]) => { const s = geo[n], q = [info.place[n][0] * fk + fx, info.place[n][1] * fk + fy, info.place[n][2] * fk + fz, info.place[n][3] * fk], a = s.attributes.position, pos = new Float32Array(a.count * 3), idx0 = Uint32Array.from(n === 'mark' ? [...s.index.array, ...Array.from(s.index.array).reverse()] : s.index.array), g = new THREE.BufferGeometry(); for (let i = 0; i < a.count; i++) { pos[i * 3] = a.getX(i) * q[3] + q[0]; pos[i * 3 + 1] = a.getY(i) * q[3] + q[1]; pos[i * 3 + 2] = a.getZ(i) * q[3] + q[2]; }
    const plain = (b, m) => { const o = new b.array.constructor(a.count * m); for (let i = 0; i < a.count; i++) for (let c = 0; c < m; c++) o[i * m + c] = b.isInterleavedBufferAttribute ? b.data.array[i * b.data.stride + b.offset + c] : b.array[i * b.itemSize + c]; return new THREE.BufferAttribute(o, m, b.normalized); }, near = chop(pos, idx0, 9, 0.1), idx = idx0, cuts = near;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', plain(s.attributes.normal, 3)); g.setAttribute('aL', plain(s.attributes.aL, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return { geo: g, cuts, on: true, raw: look.tier !== 'high' && idx0.length > 900 && { pos, idx: idx0 } }; }, face = new Field(OUT, LIST.map(bake)), far_ = face.list.filter(q => q.raw).map(q => { const r = q.raw; q.raw = null; return { q, ...r }; }); let nets = far_.length ? farForms(face, far_, look.tier === 'low') : null, begun = 0; /* SPEED: its lighter nets come while you play */ face.name = 'face'; out.add(face); own.push(face); if (w.nature) w.nature.guest = { field: face, behind: hidden };
  const away = createAway({ face, list: LIST, bake, paint: OUT, group: out, thinner: () => look.thinner, guest: f => { if (w.nature?.guest) w.nature.guest.field = f; } }); // from far down the long road: a simpler mountain (peak_away.js)
  for (const n in geo) { const k = /^(?:in|gl)_(\w)/.exec(n)?.[1]; if (k) { ins[k] ||= new THREE.Group(); mesh(n, IN, ins[k]); } }
  if (geo.quarry) mesh('quarry', PIT, out); // on its own: its bare trees open round you in a fight, the mountain does not
  for (const k in ins) group.add(ins[k]);
  // both paints are made before anybody needs them (look.js: a thing with a paint the card does not know yet is left out of the picture for a moment)
  { const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['aL', 4]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * k), k)); g.setIndex([0, 1, 2]); const b = new THREE.BatchedMesh(1, 3, 3, PIT), m = new THREE.Mesh(g, SHELL); b.addGeometry(g); for (const o of [b, m]) { o.visible = false; o.name = 'paint'; group.add(o); } own.push(b, g); }
  const walls = Object.values(ins).flatMap(g => g.children.filter(o => o.material === IN && !o.isInstancedMesh)); let bare = false;
  function open_(on) { if (on === bare) return; bare = on; face.material = on ? PIT : OUT; for (const o of walls) o.material = on ? SHELL : IN; }

  // BEYOND: in a fight in a cave the lens stands in the rock behind you and looks past the round wall of the hall, where nothing is made: that was black.
  // There is rock there now: a floor round the hall, a wall far behind the lens and a roof. One thing to draw, only then.
  const beyond = (() => { const n = 36, L = [[0.5, 0, 0, 1], [1, 0, 0, 1], [1, 0, 1, 0], [1, 1, 1, 0], [1, 1, 0, -1], [0, 1.2, 0, -1]], P = [], N = [], A = [], I = [], g = new THREE.BufferGeometry(); // [how far out, how high, the normal: to the middle, up]
    L.forEach(([out_, up, to_, y], j) => { for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; P.push(sin(a) * out_, up, cos(a) * out_); N.push(-sin(a) * to_, y, -cos(a) * to_); A.push(0.62, 0.11 + 0.05 * sin(a * 5 + up), 0.02, 0.04); if (i < n && j % 2 === 0) { const o = j * (n + 1) + i, k = o + n + 1; I.push(o, k, o + 1, o + 1, k, k + 1); } } });
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); const o = new THREE.Mesh(g, SHELL); o.name = 'beyond'; o.visible = false; o.frustumCulled = false; group.add(o); own.push(g); return o; })();
  let hall = ''; function round(r) { const R = bare && !Q.ROOM?.[r]?.hx && Q.ROOM?.[r]; beyond.visible = !!R; if (R) { if (hall !== r) { hall = r; const p = beyond.geometry.attributes.position, k = R.r * 0.96 / (R.r + BEYOND); for (let i = 0; i <= 36; i++) p.setXYZ(i, sin(i / 36 * PI * 2) * k, 0, cos(i / 36 * PI * 2) * k); p.needsUpdate = true; } beyond.position.set(R.x, R.y - 0.15, R.z); beyond.scale.set(R.r + BEYOND, R.h + 3, R.r + BEYOND); } }

  // ------------------------------------------------------------ what moves with the rules: planks, stones, tiles, doors
  const M4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), P0 = new THREE.Vector3(), S0 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), EU = new THREE.Euler(), size = n => info.place[n][3], shift = n => info.place[n];
  function many(n, m, l, to) { const o = new THREE.InstancedMesh(geo[n], m, max(1, l.length)); o.frustumCulled = false; o.name = n; o.count = l.length; to.add(o); own.push(o); return o; }
  const at = (o, i, n, x, y, z, yaw, sx, sy, sz, rx = 0, rz = 0) => { const p = shift(n), k = p[3]; q0.setFromEuler(EU.set(rx, yaw, rz, 'YXZ')); P0.set(p[0] * sx, p[1] * sy, p[2] * sz).applyQuaternion(q0).add(S0.set(x, y, z)); o.setMatrixAt(i, M4.compose(P0, q0, S0.set(k * sx, k * sy, k * sz))); };
  // the way in: two bowls of fire beside it, so you know it from the camp; and from inside the day stands in the opening, so you always see the way out
  const FIRES = Q.fires || [], [FX, FY, FZ, FK] = info.place.flame, FB = (geo.flame.computeBoundingBox(), geo.flame.boundingBox), FIRE = createFlames(look, FIRES.map(q => [q.x + FX * 0.85, q.y + (FY + FK * FB.min.y) * 0.85, q.z + FZ * 0.85]).concat(SPARKS.at.map(q => [...q, 0.55])), FK * (FB.max.y - FB.min.y) * 1.15); out.add(FIRE.mesh); own.push(FIRE); // the bowls themselves never move: they are in the field above
  let gate = null; if (Q.mouth) { const m = Q.mouth, g = new THREE.PlaneGeometry(9, 9); U.uMouth.value.set(m.x, m.y + 2.2, m.z, 1); gate = new THREE.Mesh(g, mat('day', { uDay: { value: DAY } }, {}, {}, 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', `uniform vec3 uDay; varying vec2 vU; void main() { float h = vU.y; gl_FragColor = vec4(uDay * mix(0.46, 0.92, smoothstep(0.35, 0.85, h)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`)); gate.name = 'day'; gate.position.set(m.x + m.ox * m.out, m.y + 2.6, m.z + m.oz * m.out); gate.rotation.y = Math.atan2(-m.ox, -m.oz); gate.updateMatrix(); gate.matrixAutoUpdate = false; ins.a.add(gate); own.push(g); }
  const byId = new Map(C.solids.map(s => [s.id, s])), planks = Q.bridges.flatMap(b => b.planks.map(i => ({ s: byId.get(i), b }))), stones = Q.teeth.filter(t => t.live && !t.wet).map(t => ({ s: byId.get(t.i), t })), sink = Q.teeth.filter(t => t.wet).map(t => ({ s: byId.get(t.i), t })), tiles = Q.drops.map(d => ({ s: byId.get(d.i), d }));
  const span = b => new THREE.Sphere(new THREE.Vector3(b.x, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2), hypot(b.y1 - b.y0, b.z1 - b.z0) / 2 + b.w + 2.5), decks = Q.bridges.map(b => { const l = planks.filter(q => q.b === b), o = many('plank', OUT, l, out); o.boundingSphere = span(b); o.frustumCulled = true; return { l, o }; }); // a bridge out of view is not drawn
  const ST = many('stone', OUT, stones, out), SI = many('stone', IN, sink, ins.c), TI = many('tile', IN, tiles, ins.b), LEAF = many('leaf', IN, [0, 1], ins.a), LAMP = many('lamp', IN, [0, 1, 2, 3], ins.a), FLAME = many('flame', IN, [0, 1, 2, 3], ins.a); LEAF.count = 2;
  const show = s => (s.gone ? 0 : 1), slip = s => (s.crumble && s.trod > 0 ? 1 : 0);
  let kDoor = 0; const flames = [[-9.2, -45.2], [-6.9, -47.2], [6.9, -47.2], [9.2, -45.2]].map(([x, z]) => ({ x, y: -12, z, on: 0 }));
  for (const k in info.grow || {}) for (const n in info.grow[k]) { const l = info.grow[k][n], o = many(n, GROWN, l, ins[k]); l.forEach(([x, y, z, s, a], i) => at(o, i, n, x, y, z, a, s, s, s)); } // mushrooms and crystals
  if (Q.rubble) { const o = many('stone', IN, Q.rubble, ins.a); Q.rubble.forEach(([x, y, z, k], i) => at(o, i, 'stone', x, y, z, i * 1.3, k, 1.5, k)); } // MOVE: the bottom of the pit, where your feet are
  // the ropes of the bridges: they hang from post to post and swing with the planks
  const ropes = Q.bridges.map(b => { const n = 16, l = 2, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3 * l * 2), id = [], c = new Float32Array(n * 4 * l * 2).fill(0), nn = new Float32Array(n * 3 * l * 2); for (let k = 0; k < l; k++) for (let i = 0; i < n; i++) for (let e = 0; e < 2; e++) { const v = k * n * 2 + i * 2 + e; c.set([0.85, 0, 0, 0.5], v * 4); nn.set([0, 1, 0], v * 3); if (i < n - 1 && !e) id.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('aL', new THREE.BufferAttribute(c, 4)); g.setIndex(id); const o = new THREE.Mesh(g, OUT2); g.boundingSphere = span(b); out.add(o); own.push(g); return { b, n, o, pos }; });
  function hang(t) { for (const { b, n, o, pos } of ropes) { for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const u = i / (n - 1), e = sin(PI * u), sway = b.sway * e * sin(t * 0.95 + u * 1.1), x = b.x + (k ? 1 : -1) * (b.w + 0.3 + 0.06 * abs(2 * u - 1)) + sway, y = b.y0 + (b.y1 - b.y0) * u - b.sag * e * 1.4 + 1.45, z = b.z0 + (b.z1 - b.z0) * u; for (let q = 0; q < 2; q++) { const v = (k * n * 2 + i * 2 + q) * 3; pos[v] = x; pos[v + 1] = y + (q ? 0.05 : -0.05); pos[v + 2] = z; } } o.geometry.attributes.position.needsUpdate = true; } }

  // ------------------------------------------------------------ water
  const glowAt = (key, x, y, z) => { const L = info.lights[key]; if (!L) return [0, 0]; const s = l => { let a = 0; for (const [lx, ly, lz, k] of l) { const d2 = (lx - x) ** 2 + (ly - y) ** 2 + (lz - z) ** 2; if (d2 < 170) a += k * 0.62 / (1 + 0.35 * d2) * clamp((13 - Math.sqrt(d2)) / 7); } return 1 - exp(-a * 0.95); }; return [s(L.cold), s(L.live)]; };
  const WV = 'attribute vec4 aL; varying vec4 vL; varying vec3 vW; void main() { vL = aL; vec4 p = modelMatrix * vec4(position, 1.0); vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }';
  { const L = Q.water, n = 30, m = 7, V = [], c = [], id = []; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * PI * 2, r = (L.r + 4) * j / m, x = L.x + r * sin(a), z = L.z + r * cos(a), g = glowAt('c', x, L.y, z); V.push(x, L.y, z); c.push(0, g[0], g[1], 0); if (j < m) { const o = j * n + i, k = j * n + (i + 1) % n; id.push(o, o + n, k, k, o + n, k + n); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(id); const o = new THREE.Mesh(g, mat('water', { ...U, uFlow: { value: 0 } }, {}, two, WV, WATER(look.glsl.pars))); o.name = 'water'; ins.c.add(o); own.push(g); }
  { const V = [], c = [], id = []; let n0 = 0; for (const k of ['slide_a', 'slide_b']) { const [a, b] = Q.WAYS[k].p, dx = b[0] - a[0], dz = b[2] - a[2], l = hypot(dx, dz), sx = dz / l, sz = -dx / l, n = 14, wd = Q.WAYS[k].w * 0.86; for (let i = 0; i <= n; i++) { const u = i / n; for (let j = 0; j < 5; j++) { const s = (j / 2 - 1) * wd; V.push(a[0] + dx * u + sx * s, a[1] + (b[1] - a[1]) * u + 0.07 + 0.26 * (j / 2 - 1) ** 2, a[2] + dz * u + sz * s); c.push(j / 2, min(u, 1 - u) * l, 0, u * l); if (i < n && j < 4) { const o = n0 + i * 5 + j; id.push(o, o + 1, o + 5, o + 1, o + 6, o + 5); } } } n0 += (n + 1) * 5; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(id); const o = new THREE.Mesh(g, mat('slide', { ...U, uFlow: { value: 1 } }, {}, two, WV, WATER(look.glsl.pars))); o.name = 'slide'; o.frustumCulled = false; ins.c.add(o); own.push(g); }

  // ------------------------------------------------------------ halos and clouds
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const quad = (n, mist) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', a); g.setAttribute('aTint', c); const o = new THREE.Mesh(g, mat(mist ? 'mist' : 'halo', { tRock: U.tRock }, mist ? { MIST: 1 } : {}, over, SPOTV, SPOTF(look.glsl.pars))); o.frustumCulled = false; o.renderOrder = mist ? 4 : 5; o.name = mist ? 'mist' : 'halo'; group.add(o); own.push(g); let i = 0;
    return { o, start() { i = 0; }, add(x, y, z, r, k, v) { if (i >= n || v < 0.004) return; a.setXYZW(i, x, y, z, r); c.setXYZW(i++, k[0], k[1], k[2], v); }, end() { g.instanceCount = i; o.visible = i > 0; a.needsUpdate = c.needsUpdate = true; } }; };
  const halos = quad(68, false), mist = quad(46, true), clouds = Array.from({ length: 34 }, (_, i) => { const a = i * 2.399, r = 21 + (i * 7.7) % 15; return { a, r, y: Q.cloud[0] + 1 + (i * 3.9) % 15, s: 10 + (i * 2.3) % 8, v: 0.012 + (i % 5) * 0.004 }; }), puffs = [];

  // ------------------------------------------------------------ loose things
  // LAIR: they open round you as well: the hoist beside a lair stood like a beam before the lens
  function put(n, inside = false) { const o = new THREE.Mesh(geo[n], inside ? GROWN : PIT), g = new THREE.Group(), p = info.place[n]; o.position.set(p[0], p[1], p[2]); o.scale.setScalar(p[3]); g.add(o); group.add(g); g.body = o; return g; }
  let T = 0, room = '', far = ''; const V = new THREE.Vector3(), flash = { v: 0 };
  function light(x, y, z) { const d2 = (x - U.uLan.value.x) ** 2 + (y - U.uLan.value.y) ** 2 + (z - U.uLan.value.z) ** 2, d = Math.sqrt(d2), k = U.uLan.value.w / (1 + 0.1 * d + 0.13 * d2), key = SEE[room]?.[0], g = key ? glowAt(key, x, y, z) : [0, 0]; return [0.10 + 1.7 * k + 0.26 * g[0] + 0.5 * g[1], 0.13 + 1.05 * k + 0.86 * g[0] + 0.8 * g[1], 0.22 + 0.5 * k + 1.1 * g[0] + 0.42 * g[1], room ? 1 : 0.4]; }
  function update(dt, { me, eye, lan, room: r, open = 0, lit = 0, t = 0 }) {
    T += dt; room = r; open_(!!w.lair); round(r); const inn = !!r, see = SEE[r] || []; out.visible = !inn; if (nets && w.playing !== false && ++begun > 30 && !look.ahead && !w.nature?.busy) for (const t = performance.now(); nets && performance.now() - t < 5;) { const q = nets.next(); if (q.done) { blocks.push(...q.value); nets = null; } } if (!inn) settle(blocks, eye); for (const k in ins) ins[k].visible = inn ? see.includes(k) : false; U.uLan.value.set(lan.x, lan.y, lan.z, lan.power); flash.v = max(0, flash.v - dt * 0.9); const f = sin(PI * clamp(flash.v)) * 0.55; U.uFlash.value.set(f * 0.8, f * 0.9, f * 1.15); U.uPulse.value = 0.92 + 0.08 * sin(T * 0.7);
    const dk = look.dusk || 0; DAY.set(0.86 - 0.74 * dk, 0.98 - 0.80 * dk, 1.22 - 0.84 * dk); U.uMouth.value.w = inn ? 1 : 0.62 + 0.38 * dk;
    if (out.visible) { FIRE.update(T); for (const { l, o } of decks) { l.forEach(({ s, b }, i) => { const k = show(s), sh = slip(s) * 0.05 * sin(T * 40); at(o, i, 'plank', s.cx + sh, s.cy, s.cz, 0, b.w * k, k, s.hz * k || 0.0001, 0, 0.05 * sin(T * 0.95 + i)); }); o.instanceMatrix.needsUpdate = true; } stones.forEach(({ s, t: q }, i) => { const k = show(s), sh = slip(s) * 0.05 * sin(T * 40); at(ST, i, 'stone', s.cx + sh, s.cy, s.cz, i * 1.3, q.r * k, max(k, 0.0001), q.r * k); }); ST.instanceMatrix.needsUpdate = true; hang(t); }
    if (ins.c.visible) { sink.forEach(({ s, t: q }, i) => { const low = s.gone ? 1.4 : slip(s) * clamp((s.trod_ = (s.trod_ || 0) + dt) / 0.95) * 0.35; if (!s.trod || s.gone) s.trod_ = 0; at(SI, i, 'stone', s.cx, s.cy - low, s.cz, i * 1.9, q.r, 0.55, q.r); }); SI.instanceMatrix.needsUpdate = true; }
    if (ins.b.visible) { tiles.forEach(({ s, d }, i) => at(TI, i, 'tile', d.x, (s.cy ?? s.y) - 0.35, d.z, i * 1.1, 1.35, 1, 1.35)); TI.instanceMatrix.needsUpdate = true; }
    if (ins.a.visible) { kDoor = calm(kDoor, open, dt, 0.55); const a = kDoor * 1.35, D = Q.door; at(LEAF, 0, 'leaf', D.x - 3.4, D.y, D.z + 0.4, a, 1.06, 1.05, 1); at(LEAF, 1, 'leaf', D.x + 3.4, D.y, D.z + 0.4, -a, -1.06, 1.05, 1); LEAF.instanceMatrix.needsUpdate = true; flames.forEach((q, i) => { q.on = calm(q.on, i < lit ? 1 : 0, dt, 1.4); at(LAMP, i, 'lamp', q.x, q.y, q.z, 0, 1.5, 1.5, 1.5); const f = max(0.0001, q.on * 1.5), y = f * (1 + 0.10 * sin(T * 5.1 + i * 2)); at(FLAME, i, 'flame', q.x, q.y + 2.6 * (1 - q.on), q.z, T * 0.3 + i, f, y, f); }); LAMP.instanceMatrix.needsUpdate = FLAME.instanceMatrix.needsUpdate = true; }
    halos.start(); mist.start();
    if (lan.power > 0.05) halos.add(lan.x, lan.y, lan.z, 0.85, [1.0, 0.60, 0.24], 0.42 * lan.power);
    if (inn) { const L = info.lights[see[0]], c = [[0.18, 0.62, 0.80], [0.34, 0.55, 0.22]]; if (L) [L.cold, L.live].forEach((l, k) => { for (const [x, y, z, s] of l) { const d = hypot(x - eye.x, y - eye.y, z - eye.z); if (d < 34 && d > 1.2) halos.add(x, y, z, 0.9 + s * 0.9, c[k], 0.30 * clamp((34 - d) / 14) * clamp(d - 1.2)); } }); if (ins.a.visible) for (const q of flames) halos.add(q.x, q.y + 3.5, q.z, 2.6, [1.0, 0.72, 0.36], q.on * 0.7); if (r === 'lake') for (let i = 0; i < 8; i++) mist.add(Q.water.x + 24 * sin(i * 2.1 + T * 0.02), Q.water.y + 2.6, Q.water.z + 22 * cos(i * 1.7 - T * 0.017), 8, [0.07, 0.12, 0.16], 0.34); if (r === 'gap' || r === 'hall_a' || r === 'hall_b') mist.add(-4.7, -9.6, -5, 5, [0.04, 0.06, 0.09], 0.7); }
    else { const N = C.plan.ROOM.nest, far = hypot(N.x - eye.x, 132 - eye.y, N.z + 17 - eye.z), k = clamp((far - 14) / 30); if (k > 0) { halos.add(N.x, 131, N.z + 17, 5 + far * 0.035, [1.0, 0.56, 0.22], 0.62 * k); halos.add(N.x, 131, N.z + 17, 2 + far * 0.012, [1.0, 0.80, 0.50], 0.8 * k); } // the fire at the top: your goal, seen from the whole mountain
      for (const q of FIRES) if (hypot(q.x - eye.x, q.z - eye.z) < 90) halos.add(q.x, q.y + 2.0, q.z, 1.9, [1.0, 0.62, 0.26], 0.55); for (const [x, y, z] of SPARKS.at) if (hypot(x - eye.x, y - eye.y, z - eye.z) < 40) halos.add(x, y + 0.3, z, 0.8, [1.0, 0.62, 0.26], 0.5); for (const k of clouds) { const a = k.a + T * k.v, x = C.plan.ROOM.nest.x + k.r * sin(a), z = C.plan.ROOM.nest.z + k.r * cos(a), d = hypot(x - eye.x, k.y - eye.y, z - eye.z); mist.add(x, k.y, z, k.s, [0.30, 0.36, 0.50], (0.20 + 0.20 * clamp(d / 60)) * clamp((d - 4) / 12)); } }
    for (let i = puffs.length - 1; i >= 0; i--) { const q = puffs[i]; q.t += dt; if (q.t > q.life) { puffs.splice(i, 1); continue; } const u = q.t / q.life; mist.add(q.x + q.vx * q.t, q.y + q.vy * q.t, q.z + q.vz * q.t, q.r * (0.5 + 0.9 * u), q.c, q.a * sin(PI * min(1, u * 1.1 + 0.03))); }
    void V; void far; void UP;
  }
  return { group, geo, info, U, OUT, IN, OUT2, IN2, out, ins, put, halos, mist, flames, light, flash(k = 1) { flash.v = k; }, get door() { return kDoor; }, set door(v) { kDoor = v; }, update, end() { halos.end(); mist.end(); },
    ring(x, z, r, k) { U.uRing.value.set(x, z, r, k); }, puff(x, y, z, n = 5, c = [0.30, 0.32, 0.38], a = 0.4, r = 1.2) { for (let i = 0; i < n && puffs.length < 16; i++) puffs.push({ x, y, z, vx: (Math.random() - 0.5) * 1.6, vy: 0.2 + Math.random() * 0.7, vz: (Math.random() - 0.5) * 1.6, r: r * (0.7 + Math.random() * 0.6), a, c, t: 0, life: 1.4 + Math.random() }); },
    get away() { return away; }, dispose() { away.dispose(); if (w.nature?.guest && [face, away.field].includes(w.nature.guest.field)) w.nature.guest = null; group.removeFromParent(); for (const n in geo) geo[n].dispose(); for (const o of own) o.dispose?.(); tRock.dispose(); tCliff.dispose(); } };
}
