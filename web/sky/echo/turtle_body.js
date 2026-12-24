// WOLKENTUIN, the lands: the living body of a great lion turtle (assets/lionturtle.pack + lion*.webp + mane.webp, art/sky/lion.py). One skin that bends
// over 33 bones: neck, head with jaw, lids and ears, four limbs with elbow, wrist and toes, a tail of four and flanks that breathe.
//   const B = await createBodies({ look, pieces, haze })
//   const b = B.make({ level, spec, veil, puffs, seed, hairy, one }) -> { group, head, bones, meshes, look(turn, nod, s), gaze, glance(p), close(s), open(s), update(dt, t, me), dispose }
// one: head and limbs in one thing to draw. veil: the haze it stands in (turtles.js). puffs: clouds round its paws. maps: for tests, the three pictures.
// level: 'h' near on a PC, 'm' near on a phone, 'f' far away. spec: where the parts hang (metres of size 1): { neck, legs, tail, pace, trunk }.
// Only the animal moves. The land on its back is not part of this and lies still.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet } from '../fetch.js';

const S = 8, PI = Math.PI, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = u => u * u * (3 - 2 * u), ramp = (a, b, x) => soft(clamp((x - a) / (b - a)));
const url = p => new URL(p, import.meta.url).href;
// open: how far the jaw turns to shut. The other numbers are the same as in turtle_head.py (metres): the joints of the neck, the head on it, the hinge of the jaw, the eyes (slant: the outer corner stands higher), the ears and a nostril
export const JOINT = { n0: [-6, -3, 0], n1: [12, -1, 0], n2: [26, 4, 0], head: [38, 11, 0], hinge: [38.5, 9.5, 0], eye: [49.2, 14.9, 4.45], er: 1.45, slant: 0.20, ear: [36.9, 16.0, 10.3], nose: [57.6, 9.8, 2.5], open: 0.30 };
export const LIMB = [0, 14, 27, 35], TAILS = [0, -12, -23, -33]; // shoulder, elbow, wrist, toes; the four joints of the tail
// a turtle of size 1: where neck, limbs and tail come out of the shell. legs: x, y, z, yaw, roll, size, side
export const BODY = { neck: [86, -9.5, 0, 1, 0], legs: [[50, -19, 46, -0.92, -0.10, 1.2, 1], [50, -19, -46, 0.92, -0.10, 1.2, -1], [-52, -19, 44, -2.25, -0.10, 1.05, 1], [-52, -19, -44, 2.25, -0.10, 1.05, -1]], tail: [-80, -11, 0, 1], pace: 0.60, turn: 1.15, trunk: true };

// one stroke of a paw, u in turns. It pulls back with a flat paw and spread toes, then comes forward folded and higher: never two the same at the same time
export function paddle(u, s = 1, back = false) {
  const a = u * PI * 2, w = a + 0.42 * Math.sin(a), c = Math.cos(w), rise = Math.sin(w), k = back ? 0.82 : 1; // c: 1 before, -1 behind; rise > 0: on its way back (the pull)
  return { yaw: s * (0.46 * c * k), lift: -0.15 * rise * k, twist: s * 0.24 * rise, elbow: s * (0.20 + 0.24 * c - 0.18 * rise) * k, bend: -0.10 - 0.16 * clamp(-rise), wrist: -0.12 + 0.20 * rise - 0.22 * clamp(-rise), curl: 0.10 - 0.42 * clamp(-rise), pull: clamp(rise) };
}
export const PHASE = [0, 0.5, 0.58, 0.08]; // which limb when: left before goes with right behind

const LOOSE = `attribute vec2 aLoose; uniform vec3 uGust; `, BLOW = `
{ float lw = aLoose.x; if (lw < -0.01) transformed += objectNormal * -lw * (0.10 + 0.16 * sin(uGust.x * 0.46 + 0.9)); // the nose lets air in and out, as slowly as the flanks
  else if (lw > 0.001) { float lp = aLoose.y * 6.283 + dot(transformed, vec3(0.055, 0.09, 0.07)); // the wind comes from before and runs along the mane
  vec3 lo = vec3(-0.45 + 0.5 * sin(uGust.x * 0.80 + lp), 0.55 * sin(uGust.x * 1.2 + lp * 1.3) + 0.12 * sin(uGust.x * 2.6 + lp * 2.7), 0.8 * sin(uGust.x * 0.65 + lp * 0.8)); transformed += lo * lw * uGust.y; } }`;

export async function createBodies({ look, pieces, haze, maps = null }) {
  const tier = look.tier?.name || look.tier || 'medium', rich = tier === 'high', plain = tier === 'low';
  const pic = async (f, color = true, repeat = false) => { const s = sheet(url(`../assets/${f}.webp`), tier, look.lean), t = new THREE.Texture(await picture(s.url).catch(() => picture(url(`../assets/${f}.webp`)))); if (color) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = plain ? 1 : rich ? 8 : 4; once(t).needsUpdate = true; return t; };
  const [lion, bump, mane] = maps ? [...maps, await pieces.add('lionturtle', {}, false)] : await Promise.all([pic('lion'), rich ? pic('lion_n', false) : null, plain ? null : pic('mane'), pieces.add('lionturtle', {}, false)]);
  const gust = { value: new THREE.Vector3(0, 1, 0) }, all = [], mats = [];
  const blown = (m, key, toned = false) => { const f = m.onBeforeCompile, q = m.customProgramCacheKey; m.onBeforeCompile = function (s, r) { f.call(m, s, r); s.uniforms.uGust = gust; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LOOSE).replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + BLOW); if (toned) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTone; varying vec3 vTone;').replace('#include <skinning_vertex>', 'vTone = exp2(aTone * vec3(1.0, 1.35, 1.75));\n#include <skinning_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTone;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vTone;'); } }; m.customProgramCacheKey = () => q.call(m) + '|' + key; mats.push(m); return m; };
  const skin = blown(look.toon({ kind: 'stone', map: lion, rim: 0.35, glow: 0.03 }), 'lion'), hair = mane && blown(look.toon({ kind: 'stone', map: mane, rim: 0.4, glow: 0.05, alphaTest: 0.42, side: THREE.DoubleSide }), 'mane', true); if (hair && rich) hair.alphaToCoverage = true; for (const m of [skin, hair]) if (m?.sk) { m.sk.u.skQ.value.x = 0.30; m.sk.u.skQ.value.w = 0; m.sk.u.skP.value.x = 0; m.sk.u.skP.value.y = 0.03; } // fur: light goes softly into shade, and stays warm there
  if (bump) { skin.normalMap = bump; skin.normalScale.set(1, 1); }
  const hazed = new Map(), dress = (m, v) => { if (!m || !v) return m; const k = m.uuid + v.id; if (!hazed.has(k)) { const c = haze(m, v); if (m.normalMap) c.normalMap = m.normalMap; hazed.set(k, c); } return hazed.get(k); };
  const geo = name => pieces.parts(name)?.[0]?.geometry || null;

  // ---------------------------------------------------------------- the eyes: a wet ball with the coloured ring lying deep in it, so it looks at you from every side
  const eyeGeo = (() => { const b = new THREE.SphereGeometry(JOINT.er, rich ? 28 : 16, rich ? 20 : 12), n = b.attributes.position.count, g = new THREE.BufferGeometry(), P = new Float32Array(n * 6), N = new Float32Array(n * 6), I = [...b.index.array, ...b.index.array.map(i => i + n)]; for (let i = 0; i < n * 2; i++) { const j = (i % n) * 3; for (let k = 0; k < 3; k++) { N[i * 3 + k] = b.attributes.normal.array[j + k]; P[i * 3 + k] = b.attributes.position.array[j + k] + (k < 2 ? JOINT.eye[k] - JOINT.head[k] : i < n ? JOINT.eye[2] : -JOINT.eye[2]); } } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); b.dispose(); return g; })(), eyeMat = v => new THREE.ShaderMaterial({
    uniforms: { ...look.glsl.uniforms, ...(v ? { skFogN: v.value } : {}), uGaze: { value: new THREE.Vector3(1, 0, 0) }, uLid: { value: 0 }, uWide: { value: 0.4 } }, vertexShader: `varying vec3 vP, vE, vW, vN; uniform vec3 uGaze; void main() { vP = normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vE = transpose(mat3(modelMatrix)) * (cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${look.glsl.pars}
      varying vec3 vP, vE, vW, vN; uniform vec3 uGaze; uniform float uLid, uWide;
      float h1(float n) { return fract(sin(n * 91.7) * 4373.1); } float ns(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
      void main() {
        vec3 p = normalize(vP), e = normalize(vE), g = normalize(uGaze), u = normalize(cross(vec3(0.0, 1.0, 0.0), g)), v = cross(g, u);
        vec3 r = refract(-e, p, 0.74); float dz = dot(p, g), t = (0.70 - dz) / min(dot(r, g), -0.12); vec3 q = p + r * max(t, 0.0); vec2 k = vec2(dot(q, u), dot(q, v)); float d = length(k) / 0.76, a = atan(k.y, k.x); // where the look through the wet front meets the ring
        float in_ = smoothstep(0.62, 0.69, dz), pu = mix(0.30, 0.45, uWide), fib = ns(a * 11.0 + 40.0) * 0.6 + ns(a * 27.0 + 90.0) * 0.4, ringy = ns(d * 9.0 + fib * 2.0);
        vec3 iris = mix(vec3(0.17, 0.085, 0.022), vec3(0.47, 0.25, 0.060), smoothstep(0.9, 0.42, d + 0.22 * (fib - 0.5))); iris = mix(iris, vec3(0.50, 0.38, 0.13), 0.25 * smoothstep(0.62, 0.40, d)) * (0.70 + 0.50 * fib) * (0.88 + 0.24 * ringy); iris *= mix(1.0, 0.22, smoothstep(0.80, 1.02, d)); iris *= 1.0 - 0.93 * smoothstep(pu + 0.05, pu - 0.03, d);
        iris *= 0.72 + 0.75 * clamp(dot(vec2(dot(skSun, normalize(vN)), 0.0), vec2(1.0, 0.0)), 0.0, 1.0); // the light gathers at the far side
        vec3 white = mix(vec3(0.060, 0.028, 0.014), vec3(0.030, 0.014, 0.009), smoothstep(0.62, 0.15, dz)); // an animal shows no white white *= 0.9 + 0.2 * ns(p.y * 30.0 + p.z * 17.0);
        vec3 c = mix(white, iris, in_), n = normalize(vN), w = normalize(cameraPosition - vW); float li = clamp(dot(n, skSun) * 0.6 + 0.4, 0.0, 1.0);
        c *= mix(skShade * 0.55 + skUp * 0.28, skSunCol * 0.95 + skUp * 0.18, li); c *= mix(0.20, 1.0, smoothstep(0.62, -0.05, p.y + uLid * 0.8 - 0.05)); // the shadow of the lid
        vec3 b = reflect(-w, n); float s = max(dot(b, skSun), 0.0); c += skSunCol * (pow(s, 420.0) * 1.5 + pow(s, 26.0) * 0.16); vec3 h = normalize(vec3(0.35, 0.80, 0.45)); c += mix(skUp, vec3(1.0), 0.35) * smoothstep(0.988, 0.995, dot(p, normalize(g + u * 0.24 + v * 0.30))) * (0.45 - 0.25 * skNight); c += skUp * pow(1.0 - max(dot(n, w), 0.0), 3.0) * 0.30 * smoothstep(-0.2, 0.7, b.y);
        c += vec3(0.30, 0.24, 0.08) * skNight * in_ * smoothstep(pu + 0.02, pu - 0.10, d) * (0.25 + 0.75 * pow(max(dot(g, normalize(e)), 0.0), 4.0)); // at night the eye of a cat gives a little light back
        gl_FragColor = vec4(skFog(c, vW), 1.0); ${look.glsl.end} }` });

  // ---------------------------------------------------------------- the wake: tufts of cloud the paws pull along
  const PUFF = rich ? 56 : 32, quad = new THREE.PlaneGeometry(1, 1), wakeMat = v => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...look.glsl.uniforms, ...(v ? { skFogN: v.value } : {}), uLit: look.U.cloudLit, uMid: look.U.cloudMid },
    vertexShader: `attribute vec4 aAt, aHow; varying vec2 vQ; varying vec3 vW, vR, vU; varying float vA, vS; void main() { vec4 w = modelMatrix * vec4(aAt.xyz, 1.0); vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float k = length(modelMatrix[0].xyz), c = cos(aHow.x), s = sin(aHow.x); vec2 p = mat2(c, s, -s, c) * position.xy; w.xyz += (r * p.x * 1.25 + u * p.y * 0.85) * aAt.w * k; vQ = position.xy * 2.0; vW = w.xyz; vR = r * c + u * s; vU = u * c - r * s; vA = aHow.y; vS = aHow.z; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${look.glsl.pars}
      varying vec2 vQ; varying vec3 vW, vR, vU; varying float vA, vS; uniform vec3 uLit, uMid;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main() { float r = length(vQ), f = n2(vQ * 1.8 + vS) * 0.6 + n2(vQ * 4.1 + vS * 2.0) * 0.4, b = (1.0 - r) + (f - 0.5) * 0.9, a = smoothstep(0.02, 0.62, b) * smoothstep(1.0, 0.72, r) * vA; if (a < 0.01) discard;
        vec3 n = normalize(vR * (vQ.x + (f - 0.5)) + vU * (vQ.y + (f - 0.5)) + cross(vR, vU) * 0.75); float l = clamp(dot(n, skSun) * 0.55 + 0.5 + (f - 0.5) * 0.35, 0.0, 1.0); vec3 w = vW; w.y = max(w.y, mix(skFogN.z, skFogN.w, 0.35)); gl_FragColor = vec4(skFog(mix(uMid, uLit, l), w), a); ${look.glsl.end} }` });
  function wake(v) {
    const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.instanceCount = PUFF; const at = new THREE.InstancedBufferAttribute(new Float32Array(PUFF * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(PUFF * 4), 4); at.setUsage(THREE.DynamicDrawUsage); how.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', at); g.setAttribute('aHow', how);
    const mesh = new THREE.Mesh(g, wakeMat(v)), P = Array.from({ length: PUFF }, () => ({ age: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1, a: 0, w: 0, s: Math.random() * 40, k: 0 })); let i = 0; mesh.name = 'wake'; mesh.frustumCulled = false; mesh.renderOrder = 3;
    return { mesh, puff(x, y, z, k, side) { const p = P[i = (i + 1) % PUFF], q = Math.random; Object.assign(p, { age: 0, life: 5.5 + q() * 3.5, x: x + (q() - 0.5) * 7 * k, y: y + (q() - 0.7) * 3 * k, z: z + (q() - 0.5) * 7 * k, vx: -(1.6 + q() * 1.4) * k, vy: (0.10 + q() * 0.35) * k, vz: side * (0.2 + q() * 0.7) * k, r: (6 + q() * 5) * k, a: q() * 6.28, w: (q() - 0.5) * 0.12, k: 0.5 + 0.3 * q() }); },
      update(dt) { P.forEach((p, j) => { p.age += dt; const u = p.age / p.life, on = u < 1; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; const o = j * 4; at.array[o] = p.x; at.array[o + 1] = p.y; at.array[o + 2] = p.z; at.array[o + 3] = on ? p.r * (0.55 + 1.05 * Math.sqrt(u)) : 0; how.array[o] = p.a; how.array[o + 1] = on ? p.k * Math.min(1, u * 6) * (1 - u) ** 1.3 : 0; how.array[o + 2] = p.s; }); at.needsUpdate = how.needsUpdate = true; }, dispose() { g.dispose(); mesh.material.dispose(); } };
  }

  // ---------------------------------------------------------------- one skin out of the parts. The bones it hangs on follow from where a point is
  const BONES = 33, B0 = { root: 0, chest: 1, neck: 2, head: 5, jaw: 6, lids: 7, ears: 11, legs: 13, tail: 29 };
  function sew() {
    const pos = [], nor = [], uv = [], si = [], sw = [], lo = [], idx = [], tone = [], v = new THREE.Vector3(), n3 = new THREE.Matrix3();
    // m: from the part to the resting body. hold(x, y, z, r, g): up to four [bone, share]. s: -1 = its mirror
    const add = (g, m, s, hold, loose = null, swap = 1) => { if (!g) return; const A = g.attributes, o = pos.length / 3, n = A.position.count; n3.getNormalMatrix(m);
      for (let i = 0; i < n; i++) { const x = A.position.getX(i) * S, y = A.position.getY(i) * S, z = A.position.getZ(i) * S, r = A.color.getX(i), q = A.color.getY(i), b = A.color.getZ(i); v.set(x, y, z * s).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.set(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i) * s).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z); uv.push(A.uv.getX(i), A.uv.getY(i));
        const h = hold(x, y, z * s, r, q).filter(k => k[1] > 0.002).sort((a, b) => b[1] - a[1]).slice(0, 4), t = h.reduce((a, k) => a + k[1], 0) || 1; for (let k = 0; k < 4; k++) { si.push(h[k]?.[0] ?? 0); sw.push(h[k] ? h[k][1] / t : 0); } const l = loose ? loose(r, b, x, y, z) : [b * 1.5, wave(x, y, z)]; lo.push(l[0], l[1]); if (l.length > 2) tone.push(l[2]); }
      const I = g.index; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i) + o, b = I.getX(i + 1) + o, c = I.getX(i + 2) + o; if (s * swap > 0) idx.push(a, b, c); else idx.push(a, c, b); } };
    const done = () => { const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); f('position', pos, 3); f('normal', nor, 3); f('uv', uv, 2); f('skinWeight', sw, 4); f('aLoose', lo, 2); if (tone.length) f('aTone', tone, 1); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(si), 4)); g.setIndex(new THREE.BufferAttribute(pos.length / 3 < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), 1)); return g; };
    return { add, done };
  }
  // below 0: it breathes (the wing of the nose and the lip beside it). Above 0: hair in the wind
  const wave = (x, y, z) => x * 0.021 + y * 0.034 + Math.abs(z) * 0.027 + (z < 0 ? 0.31 : 0), furred = (r, b, x, y, z) => { const n = ramp(2.6, 0.6, Math.hypot(x - JOINT.nose[0], (y - JOINT.nose[1]) * 1.2, Math.abs(z) - JOINT.nose[2])), l = 0.35 * ramp(3.4, 1, Math.hypot(x - JOINT.nose[0] + 3, y - JOINT.nose[1] + 3, Math.abs(z) - 5)); return n + l > 0.02 ? [-Math.max(n, l) * (1 - r), 0] : [b * 1.1, wave(x, y, z)]; };
  const E3 = JOINT.ear, HX = [JOINT.n0[0], JOINT.head[0]], neckHold = x => { const a = ramp(4, 18, x), b = ramp(19, 32, x), c = ramp(31, 38, x); return [[2, 1 - a], [3, a - b], [4, b - c], [5, c]]; };
  const headHold = (x, y, z, r, q) => { const l = neckHold(mix(HX[0], HX[1], q)), e = ramp(4.6, 2.6, Math.hypot((x - E3[0] - 0.7) * 1.1, y - E3[1] - 3.8, Math.abs(z) - E3[2] - 2.4)) * ramp(15.8, 17.6, y), h = l[3][1]; l[3][1] = h * (1 - r) * (1 - e); return [...l, [6, h * r], [z > 0 ? 11 : 12, h * (1 - r) * e]]; };
  const limbHold = i => x => { const a = ramp(8, 20, x), b = ramp(23, 31, x), c = ramp(33, 39, x), k = B0.legs + i * 4; return [[k, 1 - a], [k + 1, a - b], [k + 2, b - c], [k + 3, c]]; };
  const tailHold = x => { const a = ramp(-6, -18, x), b = ramp(-18, -28, x), c = ramp(-28, -38, x); return [[29, 1 - a], [30, a - b], [31, b - c], [32, c]]; };
  // red of the loose hair: 1 = hair of the chin, it goes with the jaw; any other: its own tone, lighter or darker than its strip (tone() in turtle_mane.py)
  const shapes = new Map(); // the same animal is sewn only once

  function make({ level = 'm', spec = BODY, veil = null, puffs = false, seed = 0, hairy = true, one = level === 'f' } = {}) {
    const group = new THREE.Group(), bones = Array.from({ length: BONES }, () => { const b = new THREE.Bone(); b.rotation.order = 'YZX'; return b; }), [root, chest, n0, n1, n2, head, jaw] = bones, lids = bones.slice(7, 11), ears = bones.slice(11, 13), J = JOINT, off = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; group.name = 'body';
    root.add(chest, n0); n0.add(n1); n1.add(n2); n2.add(head); head.add(jaw, ...lids, ...ears); const [nx, ny, nz, nk, lift] = spec.neck; n0.position.set(nx + J.n0[0] * nk, ny + J.n0[1] * nk, nz); n0.scale.setScalar(nk); n1.position.set(...off(J.n1, J.n0)); n2.position.set(...off(J.n2, J.n1)); head.position.set(...off(J.head, J.n2)); jaw.position.set(...off(J.hinge, J.head));
    const eyes = [1, -1].map(s => [J.eye[0], J.eye[1], J.eye[2] * s]); lids.forEach((l, i) => { l.position.set(...off(eyes[i % 2], J.head)); l.rotation.order = 'YXZ'; }); ears.forEach((e, i) => e.position.set(...off([E3[0], E3[1], E3[2] * (i ? -1 : 1)], J.head)));
    const legs = spec.legs.map(([x, y, z, yw, rl, k, s], i) => { const b = bones.slice(13 + i * 4, 17 + i * 4); root.add(b[0]); b[0].position.set(x, y, z); b[0].scale.setScalar(k); for (let j = 1; j < 4; j++) { b[j - 1].add(b[j]); b[j].position.set(LIMB[j] - LIMB[j - 1], j === 3 ? -1.4 : 0, 0); } return { b, yw, rl, k, s, back: x < 0, was: 0, next: 0 }; }), tail = bones.slice(29), [tx, ty, tz, tk] = spec.tail; root.add(tail[0]); tail[0].position.set(tx, ty, tz); tail[0].scale.setScalar(tk); for (let j = 1; j < 4; j++) { tail[j - 1].add(tail[j]); tail[j].position.set(TAILS[j] - TAILS[j - 1], 0, 0); }
    legs.forEach(l => l.b[0].rotation.set(0, l.yw, l.rl)); root.updateMatrixWorld(true); // the way it is sewn
    const key = level + one + hairy + JSON.stringify(spec); let G = shapes.get(key); if (!G) {
      const at = new THREE.Matrix4().multiplyMatrices(n0.matrixWorld, new THREE.Matrix4().makeTranslation(-J.n0[0], -J.n0[1], 0)), lv = n => geo(`lb_${n}_${level}`), H = sew(), L = one ? H : sew(), R = sew(), still = new THREE.Matrix4();
      for (const s of [1, -1]) { H.add(lv('head'), at, s, headHold, furred); if (level !== 'f') for (const [n, k] of [['lid_u', 0], ['lid_d', 2]]) { const g = lv(n), b = B0.lids + k + (s > 0 ? 0 : 1); H.add(g, bones[b].matrixWorld, s, () => [[b, 1]], () => [0, 0]); } if (level !== 'f' && hair && hairy) R.add(lv('hair'), at, s, (x, y, z, r, q) => headHold(x, y, z, r > 0.9 ? 1 : 0, q), (r, b, x, y, z) => [b * 2.6, wave(x, y, z), r > 0.9 ? 0 : (r ** (1 / 2.2) - 0.45) * 5]); }
      legs.forEach((l, i) => L.add(lv('limb'), l.b[0].matrixWorld, l.s, limbHold(i))); L.add(lv('tail'), tail[0].matrixWorld, 1, tailHold); if (spec.trunk) for (const s of [1, -1]) L.add(lv('trunk'), still, s, () => [[1, 1]]);
      shapes.set(key, G = { head: H.done(), limbs: one ? null : L.done(), hair: level !== 'f' && hair && hairy ? R.done() : null, users: 0 });
    } G.users++;
    const skel = new THREE.Skeleton(bones), sk = (g, m, name) => { const o = new THREE.SkinnedMesh(g, dress(m, veil)); o.name = name; o.bind(skel, one4); o.frustumCulled = false; group.add(o); return o; }, one4 = new THREE.Matrix4(); group.add(root);
    // the head and the mane are not drawn when you look the other way (a ball round everything they can reach)
    const face = sk(G.head, skin, 'lt_head'), limbs = G.limbs && sk(G.limbs, skin, 'lt_limbs'), tress = G.hair ? sk(G.hair, hair, 'lt_mane') : null, ball = o => { if (!o) return; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(nx + 21 * nk, ny + 5 * nk, nz), 49 * nk); o.frustumCulled = true; }, eye = level === 'f' ? null : eyeMat(veil), balls = eye ? [new THREE.Mesh(eyeGeo, eye)] : [], W = puffs && !plain ? wake(veil) : null; if (!one) { ball(face); ball(tress); } if (W) group.add(W.mesh); for (const m of balls) { m.name = 'eye'; head.add(m); }

    let until = 3 + seed % 3, from = [0, 0, 0], to = [0, 0, 0], turn = 1, long = 3, blink = 2 + seed % 2, shut = 0, call = 0, callFor = 0, flick = 4, gone = false, nap = 0; const g = [0, 0, 0], e = new THREE.Vector3(), q = new THREE.Vector3(), turnMax = spec.turn ?? 1.15, dart = [0, 0], want = [0, 0]; let hold = 0;
    const pose = (t, dt) => {
      const w = t * spec.pace / (PI * 2) + seed * 0.37, breath = Math.sin(t * 0.46 + seed), deep = 0.5 + 0.5 * breath;
      legs.forEach((l, i) => { const p = paddle(w + PHASE[i], l.s, l.back), [a, b, c, d] = l.b; a.rotation.set(p.twist * 0.5, l.yw + p.yaw, l.rl + p.lift); b.rotation.set(p.twist * 0.4, p.elbow, p.bend); c.rotation.set(p.twist * 0.5, p.elbow * 0.5, p.wrist); d.rotation.set(0, 0, p.curl); l.pull = p.pull; });
      tail.forEach((b, j) => b.rotation.set(0.05 * Math.sin(t * 0.3 - j * 0.6), (0.09 + 0.07 * j) * Math.sin(t * 0.52 - j * 0.85 + seed), (j ? 0.045 : -0.10) + (0.05 + 0.03 * j) * Math.sin(t * 0.37 - j * 0.7)));
      chest.scale.set(1 + 0.004 * breath, 1 + 0.014 * breath, 1 + 0.012 * breath); chest.position.y = -0.25 * deep; // the flanks go out, the edge of the shell stays where it is
      const [a, b, r] = g, idle = 0.018 * Math.sin(t * 0.31 + seed); n0.scale.set(nk, nk * (1 + 0.012 * breath), nk * (1 + 0.016 * breath)); n0.rotation.set(0, a * 0.16, lift + b * 0.25 + 0.016 * breath); n1.rotation.set(r * 0.25, a * 0.26, b * 0.25 + 0.012 * Math.sin(t * 0.46 + seed - 0.6)); n2.rotation.set(r * 0.35, a * 0.28, b * 0.2 - lift * 0.35 + 0.012 * Math.sin(t * 0.46 + seed - 1.1)); head.rotation.set(r * 0.4 + idle, a * 0.30, b * 0.3 - lift * 0.65 - 0.02 * breath);
    };
    const api = { group, head: face, bones, skel, meshes: [face, limbs, tress, ...balls].filter(Boolean), legs, wake: W, get gaze() { return [g[0], g[1]]; },
      look(a, b, s = 3) { from = [...g]; to = [clamp(a, -turnMax, turnMax), clamp(b, -0.32, 0.36), clamp(a, -1, 1) * 0.10 * (Math.random() < 0.5 ? 1 : -0.6)]; turn = 0; long = s; until = 8 + s; },
      close(s = 2) { shut = Math.max(shut, s); }, open(s = 3) { call = callFor = s; }, get calling() { return call > 0 ? 1 - call / callFor : -1; },
      // which way the face goes to see somebody (in metres of the body)
      glance(p) { e.set(p.x, p.y, p.z); group.worldToLocal(e); const x = e.x - nx - 20 * nk, y = e.y - ny - 6 * nk, z = e.z - nz; return [Math.atan2(-z, x), clamp(Math.atan2(y, Math.hypot(x, z)), -0.32, 0.3), Math.hypot(x, y, z)]; },
      update(dt, t, me) {
        dt = Math.min(dt, 0.1); if ((until -= dt) < 0) { until = 7 + Math.random() * 8; let a = (Math.random() - 0.5) * 1.1, b = (Math.random() - 0.45) * 0.3; if (me && Math.random() < 0.6) { const l = api.glance(me); if (l[2] < 190 * Math.max(1, nk) && Math.abs(l[0]) < turnMax + 1.2) { a = clamp(l[0] * 0.86, -turnMax, turnMax); b = l[1]; hold = 6; } } api.look(a, b, 2.6 + 1.6 * Math.abs(a - g[0]) + Math.random()); } // now and then at you
        if (turn < 1) { turn = Math.min(1, turn + dt / long); const k = soft(turn); for (let i = 0; i < 3; i++) g[i] = mix(from[i], to[i], k); } pose(t, dt); hold = Math.max(0, hold - dt);
        if (level !== 'f') { // eyes: first the eyes go, then the head; small jumps while it looks round
          if ((flick -= dt) < 0) { flick = 0.8 + Math.random() * 2.6; want[0] = (Math.random() - 0.5) * 0.34; want[1] = (Math.random() - 0.5) * 0.16; } const lead = turn < 1 ? clamp((to[0] - g[0]) * 0.7, -0.42, 0.42) : 0, k = 1 - Math.exp(-dt * 16);
          if (me && hold > 0) { q.set(me.x, me.y + 1, me.z); head.worldToLocal(q); q.x -= J.eye[0] - J.head[0]; q.y -= J.eye[1] - J.head[1]; const a = Math.atan2(-q.z, q.x); if (Math.abs(a) < 1.3) { dart[0] = mix(dart[0], clamp(a, -0.5, 0.5), k); dart[1] = mix(dart[1], clamp(Math.atan2(q.y, Math.hypot(q.x, q.z)), -0.3, 0.25), k); } } else { dart[0] = mix(dart[0], lead + want[0], k); dart[1] = mix(dart[1], want[1], k); }
          const c = Math.cos(dart[1]), z = -Math.sin(dart[0]) * c; eye.uniforms.uGaze.value.set(Math.cos(dart[0]) * c, Math.sin(dart[1]), z);
          if ((blink -= dt) < -0.46) blink = (Math.random() < 0.18 ? 0.25 : 3.2) + Math.random() * 5; shut = Math.max(0, shut - dt); const bl = blink < 0 ? Math.sin(PI * clamp(-blink / 0.46)) ** 0.7 : 0, s = Math.max(bl, clamp(shut * 2)), up = mix(0.29 + dart[1] * 0.6 - (call > 0 ? 0.10 : 0), -0.10, s), dn = mix(-0.36 + dart[1] * 0.4, -0.08, s); lids.forEach((l, i) => { l.rotation.set(i % 2 ? J.slant : -J.slant, i % 2 ? 0.40 : -0.40, i < 2 ? up : dn); }); eye.uniforms.uLid.value = s; eye.uniforms.uWide.value = clamp(0.25 + (look.glsl.uniforms.skNight?.value ?? 0) * 0.9);
          ears.forEach((l, i) => { const x = Math.max(0, Math.sin(t * 0.7 + i * 2.1 + seed)) ** 14; l.rotation.set((i ? -1 : 1) * (0.06 * Math.sin(t * 0.4 + i) + 0.20 * x), (i ? 1 : -1) * 0.25 * x, 0); });
        }
        let o = 0.010 + 0.008 * Math.sin(t * 0.46 + seed); if (call > 0) { call = Math.max(0, call - dt); const u = 1 - call / callFor; o = mix(o, 0.42, ramp(0, 0.16, u) * ramp(1, 0.72, u) * (0.93 + 0.07 * Math.sin(u * 40))); head.rotation.z += 0.16 * ramp(0, 0.2, u) * ramp(1, 0.6, u); } jaw.rotation.z = J.open * 0.97 - o;
        if (W) { root.updateMatrixWorld(true); for (const l of legs) { l.next -= dt * (0.25 + 1.6 * l.pull); if (l.next < 0) { l.next = rich ? 0.42 : 0.75; l.b[3].getWorldPosition(q); group.worldToLocal(q); W.puff(q.x, q.y - 1.5 * l.k, q.z, l.k, l.s); } } W.update(dt); }
      },
      dispose() { if (gone) return; gone = true; if (!--G.users) { G.head.dispose(); G.limbs?.dispose(); G.hair?.dispose(); shapes.delete(key); } eye?.dispose(); W?.dispose(); skel.dispose(); group.removeFromParent(); const i = all.indexOf(api); if (i >= 0) all.splice(i, 1); } };
    pose(0, 0); jaw.rotation.z = J.open * 0.95; if (W) for (let i = 0; i < 80; i++) api.update(0.1, i * 0.1, null); all.push(api); return api;
  }
  return { make, skin, hair, level: rich ? 'h' : 'm', wind(t, power = 1) { gust.value.set(t, power, 0); }, dispose() { for (const b of [...all]) b.dispose(); lion.dispose(); bump?.dispose(); mane?.dispose(); eyeGeo.dispose(); quad.dispose(); for (const m of mats) m.dispose(); for (const m of hazed.values()) m.dispose(); } };
}
