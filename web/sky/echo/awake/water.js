// WOLKENTUIN, the awake garden: water that moves. A spring in mossy rocks on the far bank falls in two steps into the pond, and a brook runs out of the pond over the land to its edge.
//   createWater({ w, look, C, land, low, uni }) -> { group, brook: [[x, z], ...], grow(at), near(me), dispose }     at(x, z): how awake it is there, 0..1
// One draw for all water that moves, two for the rocks. The rocks only stop you while they are there (C.more).
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { POND } from '../../places/haunt.js';
const { hypot, sin, PI } = Math;
export const FALL = { x: 18.4, z: -.25, r: 2.5, rocks: [18.4, -2.7] };
export const WAY = [[21.4, 4.6], [23.4, 4.5], [26.2, 4.7], [29.5, 6.6], [33.4, 5.2], [38, 7.4], [43, 10.4], [48, 9.2], [54, 11.4], [60, 9.6], [66, 11], [74, 10]];
const ROCK = [['rock_b', 18.4, -3.2, -.1, 1.42, .3], ['rock_a', 16.2, -2.7, -.1, .95, .5], ['rock_a', 20.7, -2.6, -.1, 1.02, 2.5], ['rock_b', 16.95, -2.35, -.1, 1.0, 1.9], ['rock_b', 19.95, -2.2, -.1, 1.12, 4.2], ['rock_a', 18.4, -1.55, -.25, .84, .1], ['rock_a', 18.3, -4.7, -.1, 1.15, 1.2]];
const DROP = [[-2.75, 2.52], [-2.2, 2.55], [-1.86, 2.38], [-1.7, 1.9], [-1.62, 1.3], [-1.45, 1.04], [-.92, .96], [-.6, .82], [-.46, .3], [-.38, -.3]]; // the sheet of water from the side: z, y

export function createWater({ w, look, C, land, low, uni }) {
  const group = new THREE.Group(), own = [], pos = [], aF = [], idx = []; group.name = 'awake water'; let stone = null, awake = 0;
  // ---- the brook: a ribbon that lies on the land, and falls over its edge
  const curve = new THREE.CatmullRomCurve3(WAY.map(([x, z]) => new THREE.Vector3(x, 0, z))), brook = [], N = low ? 80 : 130; let last = null, len = 0, end = false;
  for (let i = 0; i <= N && !end; i++) {
    const p = curve.getPointAt(i / N), t = curve.getTangentAt(i / N), sd = land.sd(p.x, p.z); if (sd > .2) end = true; if (last) len += hypot(p.x - last.x, p.z - last.z); last = p; const wide = 1.05 + .22 * sin(len * .55) + .15 * sin(len * 1.3 + 1), y = i < 3 ? POND.y + .03 + i * .1 : land.top(p.x, p.z) + .035;
    brook.push([p.x, p.z, wide]); for (const u of [-1, 0, 1]) { pos.push(p.x - t.z * u * wide, y, p.z + t.x * u * wide); aF.push(u, len, 0); }
    if (end) for (const [d, h] of [[.5, -.6], [.8, -3], [1, -8]]) for (const u of [-1, 0, 1]) { pos.push(p.x + t.x * d - t.z * u * wide * .8, h, p.z + t.z * d + t.x * u * wide * .8); aF.push(u, len - h, 1); }
  }
  const strip = (from, rows, n) => { for (let j = 0; j < rows - 1; j++) for (let i = 0; i < n - 1; i++) { const a = from + j * n + i; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } }; strip(0, pos.length / 9, 3);
  // ---- the fall
  let from = pos.length / 3; { let l = 0; DROP.forEach(([z, y], j) => { if (j) l += hypot(z - DROP[j - 1][0], y - DROP[j - 1][1]); const s = .5 + .28 * j / 9; for (let i = 0; i < 6; i++) { const u = i / 5 * 2 - 1; pos.push(FALL.x + u * s, y, z + .07 * (1 - u * u) + .03 * sin(i * 5)); aF.push(u, l, 1); } }); } strip(from, DROP.length, 6);
  from = pos.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(FALL.x + a * 1.7, POND.y + .035, FALL.z + .35 + b * 1.15); aF.push(a, b, 2); } idx.push(from, from + 2, from + 1, from, from + 3, from + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(aF, 3)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ name: 'awake:water', side: THREE.DoubleSide, uniforms: { ...uni, nNoise: w.nature.know.nNoise },
    vertexShader: `attribute vec3 aF; uniform vec4 nWake; varying vec3 vF, vW; varying float vK; void main() { vec3 p = position; vK = max(nWake.w, nWake.z > 0.0 ? 1.0 - smoothstep(nWake.z - 5.0, nWake.z, distance(p.xz, nWake.xy)) : 0.0); vF = aF; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `${look.glsl.pars} uniform sampler2D nNoise; uniform float nT; varying vec3 vF, vW; varying float vK;
void main() { if (vK < 0.02) discard; float u = vF.x, v = vF.y, t = nT, e = abs(u); vec3 c, day = skSunCol * 0.62 + skUp * 0.40; vec4 q = texture2D(nNoise, vW.xz * 0.35);
  if (vF.z < 0.5) { float bank = 1.0 - e + (q.r - 0.5) * 0.55; if (bank < 0.10 + (1.0 - vK)) discard; float a = texture2D(nNoise, vec2(u * 0.30, v * 0.16 - t * 0.30)).r, b = texture2D(nNoise, vec2(u * 0.55 + 0.4, v * 0.34 - t * 0.52)).g, wet = smoothstep(0.20, 0.34, bank);
    c = mix(${'vec3(0.42, 0.80, 0.80)'}, vec3(0.05, 0.42, 0.66), smoothstep(0.26, 0.95, bank)); c += vec3(0.75, 0.90, 0.92) * smoothstep(0.60, 0.74, a * 0.55 + b * 0.5) * 0.55; c += vec3(0.8) * smoothstep(0.10, 0.0, abs(bank - 0.27 - 0.04 * sin(v * 3.0 - t * 2.0))) * 0.5; float s = texture2D(nNoise, vW.xz * 2.6 + vec2(t * 0.05, 0.0)).a * texture2D(nNoise, vW.xz * 2.1 - vec2(0.0, t * 0.06)).r; c += vec3(1.3) * smoothstep(0.50, 0.58, s);
    c = mix(vec3(0.50, 0.41, 0.24) * (0.6 + 0.8 * texture2D(nNoise, vW.xz * 1.7).g), c, wet); }
  else if (vF.z < 1.5) { float a = texture2D(nNoise, vec2(u * 0.42, v * 0.10 - t * 0.42)).r, b = texture2D(nNoise, vec2(u * 0.95 + 0.3, v * 0.17 - t * 0.66)).g, k = a * 0.6 + b * 0.55; if (k < 0.30 + 0.34 * smoothstep(0.62, 1.0, e) + (1.0 - vK)) discard; c = mix(vec3(0.30, 0.70, 0.86), vec3(0.96, 1.0, 1.0), smoothstep(0.46, 0.68, k)); }
  else { float r = length(vF.xy), a = texture2D(nNoise, vW.xz * 0.55 + vec2(t * 0.05, -t * 0.09)).r, b = texture2D(nNoise, vW.xz * 1.15 - vec2(t * 0.08, t * 0.05)).b; if (a * 0.6 + b * 0.5 < 0.40 + 0.34 * r * r + (1.0 - vK)) discard; c = vec3(0.90, 0.98, 1.0); }
  gl_FragColor = vec4(skFog(c * day, vW), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const water = new THREE.Mesh(g, m); water.name = 'brook and fall'; water.frustumCulled = false; group.add(water); own.push(g, m);
  // ---- the rocks, and pebbles along the brook
  const list = ROCK.map(q => q.slice()); let seed = 91; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [a, z, s] of [[16.6, -.7, .8], [20.4, -.7, .9], [15.6, -1.5, .7], [21.7, -1.3, .8], [17.3, -.55, .5], [19.6, -.5, .55]]) list.push(['rock_c', a, z, -.22, s, a * 7]);
  for (let i = 5; i < brook.length - 1; i += low ? 2 : 1) for (const s of [-1, 1]) { if (R() < .35) continue; const [x, z, wd] = brook[i], [X, Z] = brook[i + 1], l = hypot(X - x, Z - z), d = s * (wd * .86 + R() * .25); list.push(['rock_c', x - (Z - z) / l * d, z + (X - x) / l * d, land.top(x, z) - .02, .14 + R() * R() * .34, R() * 6]); }
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), sets = ['rock_a', 'rock_b', 'rock_c'].map(n => { const k = w.nature.kin(n, n === 'rock_c' || low)[0], l = list.filter(q => q[0] === n); if (!k) return null; const o = new THREE.InstancedMesh(k.geometry, k.material, l.length); o.name = 'awake ' + n; o.frustumCulled = false; own.push(o); group.add(o); return { o, l }; }).filter(Boolean);
  return {
    group, brook,
    grow(at) { awake = at(...FALL.rocks); for (const { o, l } of sets) { l.forEach(([, x, z, y, s, a], i) => { const k = at(x, z); o.setMatrixAt(i, M.compose(P.set(x, y - (1 - k) * 2.2 * s, z), Q.setFromAxisAngle(UP, a), S.setScalar(k > .01 ? s : .0001))); }); o.instanceMatrix.needsUpdate = true; } },
    near(me) { const [x, z] = FALL.rocks; if (awake > .9 && !stone) { if (hypot(me.x - x, me.z - z) > 3.4) stone = C.more({ kind: 'cyl', look: 'none', x, y: 2.5, z, r: FALL.r, h: 3, name: 'spring' }); } else if (awake <= .9 && stone) { stone.away(); stone = null; } }, // never while you stand there
    dispose() { stone?.away(); stone = null; group.removeFromParent(); for (const o of own) o.dispose(); },
  };
}
