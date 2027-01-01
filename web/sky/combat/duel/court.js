// THE MIRROR COURT as you see it: a round floor of pale stone with a shell in the middle, what is left of its colonnade, and a hand of still water over all of it in which the
// two of you stand once more, upside down. Where everything is: places/skerry_court.js. The water is one thin sheet; the reflection is the same bodies drawn a second time
// under it (no second picture of the whole land, so a weak phone can do it too).
//   const K = createCourt(w, C)   K.ripple(x, z, k)   K.reflect(list of meshes)   K.update(dt, me)   K.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from '../../echo/skerry/shapes.js';
import { COLUMNS, COURT, onRing } from '../../places/skerry_court.js';
import { createSea } from './sea.js';
import { createCracks } from './cracks.js';
const { sin, cos, PI, min, max, hypot, floor, abs } = Math, TAU = PI * 2, RINGS = 10;
const rand = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, col = new T.Color(), mix = (a, b, k) => col.set(a).lerp(new T.Color(b), min(1, max(0, k))).getHex();
const PALE = 0xe3e0d4, GREY = 0xb9bcb8, DARK = 0x6f7b80, NACRE = 0xf3f2ee, WET = 0x35565c, TEAL = 0x5fb0a6, BRASS = 0xc9a45c, MOSS = 0x7f9a72;
const LEVEL = COURT.y + .085;

function floorOf(R) { // tiles in rings; the joints are the dark stone under them
  const wet = new T.Color(WET), P = [], N = [], K = [], tri = (a, b, c, h) => { col.set(h).lerp(wet, .42); for (const q of [a, b, c]) { P.push(...q); N.push(0, 1, 0); K.push(col.r, col.g, col.b); } }, X = COURT.x, Z = COURT.z, at = (r, a, y) => [X + sin(a) * r, COURT.y + y, Z + cos(a) * r], quad = (r0, r1, a0, a1, y, h, h2 = h) => { const n = max(1, Math.round((a1 - a0) * r1 / 1.1)); for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; tri(at(r0, p, y), at(r1, p, y), at(r1, q, y), h); tri(at(r0, p, y), at(r1, q, y), at(r0, q, y), h2); } };
  quad(0, COURT.r + .5, 0, TAU, .012, 0x56636a);
  const rows = [[3.3, 4.7, 14], [4.75, 5.95, 20], [6.75, 8.3, 24], [8.35, 9.9, 28], [9.95, 11.5, 34], [11.55, 12.9, 38], [13.6, 15.1, 42], [15.15, 16.45, 46]];
  rows.forEach(([r0, r1, n], j) => { const o = R(); for (let i = 0; i < n; i++) { if (j > 5 && R() < .10) continue; const a = (i + o) / n * TAU, g = .03 / r0, c = R(); let h = mix(PALE, GREY, c * .8); if (R() < .16) h = mix(h, MOSS, .35); if (j > 4 && R() < .3) h = mix(h, DARK, .4); quad(r0 + .02, r1 - .02, a + g, a + TAU / n - g, .026 + .012 * R(), h, mix(h, NACRE, .12)); } });
  for (const [r0, r1, h, n] of [[6.02, 6.16, BRASS, 36], [6.22, 6.58, TEAL, 36], [6.62, 6.72, BRASS, 36], [12.96, 13.06, BRASS, 48], [13.12, 13.5, NACRE, 48]]) for (let i = 0; i < n; i++) { if (r0 > 12 && R() < .18) continue; quad(r0, r1, i / n * TAU + .006, (i + 1) / n * TAU - .006, .034, i % 2 && h === TEAL ? NACRE : h); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, w = TAU / 32 * .92; for (const [s, h] of [[-1, NACRE], [1, 0xd9ece6]]) { const r = 3.02 + .18 * (i % 2); tri(at(.42, a, .04), at(r, a, .04), at(r - .24, a + w * s, .034), h); if (s < 0) { const l = P.length; [P, N, K].forEach(A => { const t = A.splice(l - 6, 3); A.push(...t); }); } } quad(3.06, 3.24, a - w, a + w, .03, i % 2 ? BRASS : TEAL); } // a shell of sixteen ribs
  quad(0, .4, 0, TAU, .044, BRASS);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g;
}
function ruin(R) {
  const M = maker(10), y0 = COURT.y;
  const shaft = (x, z, r, h, broken) => { M.box(GREY, x, y0 + .16, z, r * 3, .32, r * 3, { yaw: Math.atan2(COURT.x - x, COURT.z - z) }); M.put(new T.CylinderGeometry(r * 1.28, r * 1.36, .24, 12), PALE, x, y0 + .44, z); const n = broken ? 2 : 4, l = (h - .9) / n; for (let i = 0; i < n; i++) M.put(new T.CylinderGeometry(r * (1 - .035 * (i + 1)), r * (1 - .035 * i), l - .03, 12), mix(PALE, GREY, .25 + .5 * R()), x, y0 + .56 + l * (i + .5), z, { yaw: R(), ...(broken && i === n - 1 ? { rx: .05, rz: -.06 } : {}) }); M.put(new T.CylinderGeometry(r * 1.02, r * 1.02, .05, 12), BRASS, x, y0 + .58, z); if (!broken) { M.put(new T.CylinderGeometry(r * 1.45, r * .88, .34, 12), NACRE, x, y0 + h - .17, z); M.box(PALE, x, y0 + h + .1, z, r * 3, .22, r * 3, { yaw: Math.atan2(COURT.x - x, COURT.z - z) }); } else for (let i = 0; i < 3; i++) M.box(GREY, x + (R() - .5) * 2.4, y0 + .14, z + (R() - .5) * 2.4, .5 + .4 * R(), .34, .45, { yaw: R() * 3, rz: .2 }); };
  COLUMNS.forEach(([a, h, r, arch], i) => { const [x, z] = onRing(a); shaft(x, z, r, h, h < 4);
    if (arch) { const [x1, z1] = onRing(COLUMNS[i + 1][0]), l = hypot(x1 - x, z1 - z), yaw = Math.atan2(x1 - x, z1 - z), n = 9, rise = 1.25; for (let k = 0; k < n; k++) { const at = u => [l * u, y0 + h + .25 + rise * sin(PI * min(1, max(0, u))) ** .8], [d0, v0] = at(k / n), [d1, v1] = at((k + 1) / n), m = (d0 + d1) / 2 / l, s = hypot(d1 - d0, v1 - v0); M.put(new T.BoxGeometry(.78, .5, 1), k === 4 ? NACRE : mix(PALE, GREY, .2 + .6 * R()), x + (x1 - x) * m, (v0 + v1) / 2, z + (z1 - z) * m, { quat: new T.Quaternion().setFromEuler(new T.Euler(-Math.atan2(v1 - v0, d1 - d0), yaw, 0, 'YXZ')), s: [1, 1, s * .985] }); } } });
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = 16.75 + .25 * R(), [x, z] = onRing(a, r), gate = abs(Math.atan2(sin(a - .35), cos(a - .35))) < .28; if (R() < .15) continue; M.box(mix(GREY, DARK, R() * .7), x, y0 + (gate ? -.02 : .05), z, 2.1, gate ? .2 : .26 + .26 * R(), .9, { yaw: a, rx: (R() - .5) * .06 }); }
  for (const [a, r, s] of [[2.1, 14.2, .7], [3.7, 14.4, .9], [5.3, 14.1, .6], [1.6, 14.6, .5]]) { const [x, z] = onRing(a, r); M.put(new T.CylinderGeometry(s * .6, s * .6, s * 1.7, 10), PALE, x, y0 + s * .42, z, { yaw: a * 2, rz: PI / 2 - .08 }); } // drums that fell
  return M.done();
}

const mirrored = `uniform float level; uniform vec4 disc; varying vec3 vC, vG; varying vec2 vT; varying float vH;
void flip(vec3 w){ vH = w.y - level; vec3 m = vec3(w.x, 2. * level - w.y, w.z); float q = skTime; m.x += sin(w.y * 7. + q * 1.9 + w.z * 2.) * .022 * min(vH, 1.5); m.z += cos(w.y * 6. - q * 1.6) * .02 * min(vH, 1.5);
  vec3 d = m - cameraPosition; vG = cameraPosition + d * ((level - cameraPosition.y) / min(-.001, d.y)); gl_Position = projectionMatrix * viewMatrix * vec4(m, 1.); gl_Position.z = (gl_Position.z / gl_Position.w * .001 - .998) * gl_Position.w; }`;
const shade = `varying vec3 vC, vG; varying vec2 vT; varying float vH; uniform vec4 disc; uniform float strong; uniform sampler2D map; uniform float pic;
void main(){ if (vH < 0. || distance(vG.xz, disc.xy) > disc.z - .5) discard; vec3 c = vC; if (pic > .5) { vec4 t = texture2D(map, vT); if (t.a < .4) discard; c *= t.rgb; }
  c = c * mix(vec3(.27, .33, .36), vec3(.09, .12, .19), skNight); float a = strong * (1. - .5 * smoothstep(0., 5., vH)) * smoothstep(disc.z - .5, disc.z - 1.8, distance(vG.xz, disc.xy)); gl_FragColor = vec4(c, a); `;
export function createCourt(w, C) {
  const look = w.look, low = w.tier === 'low', R = rand(77), root = new T.Group(); root.name = 'mirror-court'; w.scene.add(root); const made = [], D = [COURT.x, COURT.z, COURT.r + .35, 0], G = look.glsl, U = { uT: { value: 0 }, uR: { value: Array.from({ length: RINGS }, () => new T.Vector4(0, 0, 9, 0)) }, level: { value: LEVEL }, disc: { value: new T.Vector4(...D) }, strong: { value: .74 } };
  const own = o => { made.push(o); return o; }, ground = new T.Mesh(own(floorOf(R)), look.toon({ kind: 'stone', vertexColors: true, gloss: .6 })); ground.receiveShadow = true; ground.renderOrder = -12; ground.name = 'court floor'; ground.matrixAutoUpdate = false;
  const walls = new T.Mesh(own(ruin(R)), look.toon({ kind: 'stone', vertexColors: true, gloss: .5 })); walls.castShadow = walls.receiveShadow = true; walls.name = 'court columns'; walls.matrixAutoUpdate = false; walls.geometry.computeBoundingSphere(); ground.geometry.computeBoundingSphere();
  const reset = new T.Mesh(own(new T.CircleGeometry(COURT.r + .5, low ? 40 : 64).rotateX(-PI / 2).translate(COURT.x, COURT.y + .012, COURT.z)), own(new T.MeshBasicMaterial({ colorWrite: false, depthFunc: T.AlwaysDepth }))); reset.renderOrder = -10; reset.matrixAutoUpdate = false; reset.name = 'court depth';
  // ---- the reflection
  const paint = (skinned, map) => own(new T.ShaderMaterial({ vertexColors: !map, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.BackSide /* seen from below */, uniforms: { ...G.uniforms, level: U.level, disc: U.disc, strong: { value: U.strong.value }, map: { value: map || null }, pic: { value: map ? 1 : 0 } },
    vertexShader: `#include <common>\n${skinned ? '#include <skinning_pars_vertex>' : ''}\nuniform float skTime;\n${mirrored}\nvoid main(){ vT = uv; ${map ? 'vC = vec3(1.);' : 'vC = color.rgb;'} vec3 transformed = position;${skinned ? '\n#include <skinbase_vertex>\n#include <skinning_vertex>' : ''}\n flip((modelMatrix * vec4(transformed, 1.)).xyz); }`.replace('vT = uv;', map ? 'vT = uv;' : 'vT = vec2(0.);'),
    fragmentShader: `${G.pars}\n${shade}${G.end} }` }));
  const still = paint(false), stones = new T.Mesh(walls.geometry, still); stones.renderOrder = -11; stones.matrixAutoUpdate = stones.frustumCulled = false; stones.name = 'court reflection';
  // ---- the water itself
  const sea = own(createSea(G, low, w.scene));
  const water = new T.Mesh(own(new T.CircleGeometry(COURT.r + .45, low ? 40 : 64).rotateX(-PI / 2).translate(COURT.x, LEVEL, COURT.z)), own(new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...G.uniforms, ...U, open: sea.uniform }, vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `${G.pars}\nuniform float uT; uniform vec4 uR[${RINGS}]; uniform vec4 disc; uniform float open; varying vec3 vW;
      vec2 wave(vec2 p){ float t = uT; return vec2(sin(p.x * 1.7 + t * .9 + sin(p.y * 1.1 - t * .5)) + .6 * sin(p.y * 3.1 - t * 1.3 + p.x), cos(p.y * 1.5 - t * .8 + sin(p.x * 1.3 + t * .4)) + .6 * cos(p.x * 2.9 + t * 1.1 - p.y)) * .012; }
      void main(){ vec2 p = vW.xz, n = wave(p); float line = 0.; for (int i = 0; i < ${RINGS}; i++) { vec4 q = uR[i]; if (q.w < .01) continue; vec2 d = p - q.xy; float l = length(d), r = q.z * 2.7, x = (l - r) * 7., e = exp(-x * x * .35) * q.w * exp(-q.z * 1.7); n += d / max(l, .05) * cos(x * 1.6) * e * .22; line += e * smoothstep(.1, .9, cos(x * 1.6)) ; }
        vec3 N = normalize(vec3(-n.x, 1., -n.y)), V = normalize(cameraPosition - vW), r = reflect(-V, N); float f = pow(1. - clamp(dot(N, V), 0., 1.), 3.);
        vec3 sky = mix(skFogCol, mix(skFogCol, vec3(.45, .66, .86), .55), clamp(r.y * 1.6, 0., 1.)); sky = mix(sky, mix(mix(vec3(.92, .62, .52), vec3(.30, .44, .74), smoothstep(.05, .75, r.y)), vec3(.02, .04, .09), skNight), open * .85); vec3 c = mix(vec3(.20, .46, .47), sky, .35 + .65 * f); float glint = pow(max(dot(r, normalize(skSun)), 0.), 220.) + .18 * pow(max(dot(r, normalize(skSun)), 0.), 24.);
        float light = mix(1., .34, skNight); c = c * light + skSunCol * glint * .8 * (1. - skNight * .6) + vec3(.8, .95, 1.) * line * .8 * light; float rim = smoothstep(disc.z, disc.z - 1.4, distance(p, disc.xy)), a = (.20 + .42 * f + glint * .5 + line * .8) * rim;
        gl_FragColor = vec4(skFog(c, vW), clamp(a, 0., .92)); ${G.end} }` }))); water.renderOrder = 1; water.matrixAutoUpdate = false; water.name = 'court water';
  const cracks = own(createCracks(G, LEVEL, D)); root.add(ground, walls, reset, stones, water, sea.root, cracks.mesh); let next = 0, near = false; const twins = new Map(), want = new Set();
  return { root, level: LEVEL, ground: COURT.y, sea, cracks,
    ripple(x, z, k = 1) { if (hypot(x - COURT.x, z - COURT.z) > COURT.r) return; U.uR.value[next++ % RINGS].set(x, z, 0, k); },
    // which bodies stand in it once more: [mesh, paint of its own?]. Called once a picture; whoever is not named any more is gone
    reflect(list) { want.clear(); for (const m of list) { if (!m || !m.parent || !m.visible && !(m.userData.dim > 0 && m.userData.dim < 1)) continue; want.add(m); let t = twins.get(m); const map = m.material.map || null, key = m.geometry.uuid + (map?.uuid || ''); if (t && t.userData.key !== key) { t.removeFromParent(); t.material.dispose(); twins.delete(m); t = null; }
        if (!t) { t = m.isSkinnedMesh ? new T.SkinnedMesh(m.geometry, paint(true, map)) : new T.Mesh(m.geometry, paint(false, map)); if (m.isSkinnedMesh) { t.bindMode = m.bindMode; t.bind(m.skeleton, m.bindMatrix); } t.userData.key = key; t.frustumCulled = false; t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.renderOrder = -11; t.name = 'court twin'; root.add(t); twins.set(m, t); }
        m.updateWorldMatrix(true, false); t.matrixWorld.copy(m.matrixWorld); if (t.isSkinnedMesh) { if (t.skeleton !== m.skeleton) t.skeleton = m.skeleton; t.bindMatrixInverse.copy(m.matrixWorld).invert(); } t.material.uniforms.strong.value = U.strong.value * (m.userData.dim ?? 1); t.visible = near && t.material.uniforms.strong.value > .01; }
      for (const [m, t] of twins) if (!want.has(m)) t.visible = false; },
    update(dt, me) { const d = hypot(me.x - COURT.x, me.z - COURT.z); root.visible = d < 120; near = d < 34; stones.visible = reset.visible = near; water.visible = d < 70; sea.update(dt, d < 26 && d > 17 ? 'soon' : ''); cracks.update(dt); U.uT.value += dt; for (const q of U.uR.value) q.z += dt; if (!near) for (const t of twins.values()) t.visible = false; },
    dispose() { root.removeFromParent(); for (const o of made) o.dispose?.(); } };
}
