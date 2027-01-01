// Coral Beach: the sand and the sea. One mesh each. The sea is a real one: it rolls in and draws back over the wet sand, it is turquoise where it is shallow
// and deep blue far out, and it goes on until it is the sky. The numbers come from places/skerry_beach.js, so you wade as deep as you see.
//   const S = createSea({ C, w })     S.update(dt)   S.level(t) how high the edge of the water is now   S.rim() lowers the rocks of the turtle in the bay, true when done
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from '../skerry/build.js';
import { BOX, SEA_Y, shoreOf } from '../../places/skerry_beach.js';
const { sin, cos, min, max, abs } = Math, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const lineOf = x => shoreOf(clamp(x, -96, -24));
export const level = t => SEA_Y + .085 * sin(t * .62) + .02 * sin(t * 1.7);

export function createSea({ C, w }) {
  const look = w.look, rich = w.tier === 'high', land = C.solids.find(s => s.kind === 'land'), root = new THREE.Group(), own = []; root.name = 'beach-sea';
  // ---- the sand: white, with ripples of the wind, darker where the water has been. Its rim on the land is blown thin over grass and road: how much of it lies there is the fourth colour
  const thin = [], M = maker(), c = new THREE.Color(), a = new THREE.Color(), dry = new THREE.Color(0xfbeccb), warm = new THREE.Color(0xf1dcae), wet = new THREE.Color(0xcfb283), under = new THREE.Color(0x9fd8c4);
  M.sheet(rich ? 58 : 46, rich ? 30 : 24, (u, v) => {
    const x = mix(BOX.x1 + 5, BOX.x0 - 3, u) + 1.7 * sin(v * 9 + 1) * soft(.16, 0, u), far = lineOf(x) + 16, wave = sin(x * .55) * .5 + sin(x * .23 + 1) * .8, near = 43 + wave + 3 * soft(-86, -96, x) + 9 * soft(-41, -29, x), z = mix(near, far, v), d = z - lineOf(x);
    const r = .5 + .5 * sin(d * 1.9 + sin(x * .5) * 1.6), spots = .5 + .5 * sin(x * .37 + z * .21) * sin(z * .33 - x * .11); a.copy(dry).lerp(warm, .30 * r + .35 * spots); a.lerp(wet, soft(-3.6, -.8, d) * .85); a.lerp(under, soft(.5, 6, d) * .6);
    { const lace = .55 * sin(x * 1.3 + z * .7) + .45 * sin(x * .61 - z * 1.7 + 2), side = min(BOX.x1 + 5 - x, x - BOX.x0 + 3); thin.push(v < .001 || u < .001 || u > .999 ? 0 : soft(.2, 2.9, min(z - near, side) + .7 * lace)); }
    return [x, z, a, land.sd(x, z) > -.6 ? -.25 : .055];
  }, C.ground);
  const G = M.done(), K = G.attributes.color, K4 = new Float32Array(K.count * 4); for (let i = 0; i < K.count; i++) K4.set([K.getX(i), K.getY(i), K.getZ(i), thin[i]], i * 4); G.setAttribute('color', new THREE.BufferAttribute(K4, 4));
  const sand = new THREE.Mesh(G, look.toon({ kind: 'plain', vertexColors: true, transparent: true })); sand.renderOrder = -2; sand.name = 'beach-sand'; sand.receiveShadow = true; sand.matrixAutoUpdate = false; root.add(sand); own.push(sand.geometry);
  // ---- the water
  const nx = rich ? 58 : 44, nz = rich ? 38 : 28, P = [], D = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const d = -5 + 175 * (j / nz) ** 2.3, k = i / nx * 2 - 1, x = -60 + (k * 46 + k * abs(k) * (30 + d * .9)), z = lineOf(x) + d; P.push(x, SEA_Y, z); D.push(d, abs(k), land.sd(x, z) < 0 ? C.ground(x, z) : -3); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i; I.push(p, p + nx + 1, p + 1, p + 1, p + nx + 1, p + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 3)); g.computeBoundingSphere(); own.push(g);
  const N = 64, px = new Uint8Array(N * N * 4); { let s = 77; const R = () => (s = s * 16807 % 2147483647) / 2147483647, layer = (n, o) => { const q = Array.from({ length: n * n }, R); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * n, v = y / N * n, i = u | 0, j = v | 0, f = u - i, h = v - j, F = f * f * (3 - 2 * f), H = h * h * (3 - 2 * h), at = (a, b) => q[(b % n) * n + a % n]; px[(y * N + x) * 4 + o] = 255 * mix(mix(at(i, j), at(i + 1, j), F), mix(at(i, j + 1), at(i + 1, j + 1), F), H); } }; layer(8, 0); layer(16, 1); layer(8, 2); layer(32, 3); }
  const tex = new THREE.DataTexture(px, N, N); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true; own.push(tex);
  const U = { uLevel: { value: SEA_Y }, uT: { value: 0 }, uN: { value: tex }, uEve: { value: new THREE.Vector3() } }, lin = h => { c.set(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...look.glsl.uniforms, ...U },
    vertexShader: `attribute vec3 aD; uniform float uLevel, uT; varying vec3 vD, vW; varying float vC;
      void main() { vec3 p = position; float d = aD.x, roll = sin(d * 0.62 + uT * 1.15 + sin(p.x * 0.13) * 1.3), k = smoothstep(0.5, 5.0, d) * (1.0 - 0.6 * smoothstep(14.0, 60.0, d)); vC = roll * k; p.y = uLevel + 0.11 * roll * abs(roll) * k + 0.05 * k * sin(p.x * 0.4 + uT * 0.8); vW = p; vD = vec3(d, aD.y, p.y - aD.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `${look.glsl.pars}
      uniform float uT; uniform vec3 uEve; uniform vec3 skMe; uniform sampler2D uN; varying vec3 vD, vW; varying float vC;
      void main() { vec2 p = vW.xz; float d = vD.x, deep = vD.z, t = uT; vec4 a = texture2D(uN, p * 0.021 + vec2(t * 0.008, -t * 0.013)), b = texture2D(uN, p * 0.047 - vec2(t * 0.012, t * 0.017)), e = texture2D(uN, p * 0.16 + vec2(-t * 0.02, -t * 0.045));
        float edge = deep + (e.g - 0.5) * 0.05; if (edge < 0.0) discard;
        vec3 c = mix(${lin('#A9F2DE')}, ${lin('#35D2CB')}, smoothstep(0.05, 1.0, deep)); c = mix(c, ${lin('#12A6C2')}, smoothstep(9.0, 26.0, d + (a.r - 0.5) * 12.0)); c = mix(c, ${lin('#0C62A6')}, smoothstep(24.0, 66.0, d + (a.b - 0.5) * 22.0));
        float net = 1.0 - smoothstep(0.0, 0.06, abs(b.r - e.r * 0.5 - 0.25)); c += net * 0.14 * (1.0 - smoothstep(4.0, 24.0, d)); c *= 0.93 + 0.12 * vC + 0.10 * (b.g - 0.5);
        float wash = 1.0 - smoothstep(0.012, 0.075, edge), lace = smoothstep(0.38, 0.62, e.g * 0.6 + b.b * 0.5), foam = wash * (0.55 + 0.45 * lace);
        foam += smoothstep(0.62, 0.95, vC) * smoothstep(0.42, 0.62, e.r * 0.5 + b.g * 0.6) * (1.0 - smoothstep(13.0, 26.0, d)) * 0.85; foam += (1.0 - smoothstep(0.05, 0.16, abs(edge - 0.16 - 0.05 * sin(t * 0.62)))) * lace * 0.4 * (1.0 - smoothstep(2.0, 6.0, d));
        float r = length(p - skMe.xz), wade = step(skMe.y, vW.y + 0.1) * (1.0 - smoothstep(0.5, 1.9, r)); foam += wade * smoothstep(0.80, 0.98, sin(r * 8.0 - t * 5.0) * 0.5 + 0.5) * 0.6; foam = clamp(foam, 0.0, 1.0);
        vec3 v = normalize(cameraPosition - vW), n = normalize(vec3((e.r - 0.5) * 0.35 + (b.r - 0.5) * 0.3, 1.0, (e.b - 0.5) * 0.35 + (b.b - 0.5) * 0.3)); float fr = pow(1.0 - max(dot(v, n), 0.0), 4.0); vec3 air = mix(skFogCol, vec3(0.42, 0.72, 0.95), 0.45); c = mix(c, air, fr * 0.30);
        float light = mix(1.0, 0.24, skNight); c = mix(c * light, c * light * vec3(0.72, 0.86, 1.15), skNight); vec3 h = normalize(v + skSun); float sp = texture2D(uN, p * 0.73 + vec2(t * 0.05, -t * 0.04)).a * texture2D(uN, p * 0.51 - vec2(t * 0.04, t * 0.06)).a; c += skSunCol * smoothstep(0.42, 0.56, sp) * pow(max(dot(n, h), 0.0), 12.0) * 0.9;
        float eve = length(uEve); if (eve > 0.01) { float way = max(dot(normalize(p - cameraPosition.xz), uEve.xz / eve), 0.0); c = mix(c, c * vec3(1.12, 0.78, 0.80) + vec3(0.16, 0.05, 0.02), eve * 0.55); c += vec3(1.0, 0.52, 0.20) * eve * (pow(way, 14.0) * 0.16 + pow(way, 150.0) * (0.22 + 1.1 * smoothstep(0.30, 0.50, sp + (e.g - 0.5) * 0.25))); } // the road of the evening sun
        c = mix(c, vec3(1.0, 1.0, 0.98) * mix(1.0, 0.42, skNight), foam); float al = mix(0.42, 0.94, smoothstep(0.02, 1.0, deep)); al = max(al, foam); al *= 1.0 - smoothstep(0.80, 0.99, vD.y); al *= 1.0 - smoothstep(95.0, 165.0, d);
        gl_FragColor = vec4(skFog(c, vec3(vW.x, max(vW.y, 0.0), vW.z)), al); ${look.glsl.end} }` });
  const sea = new THREE.Mesh(g, m); sea.name = 'beach-water'; sea.renderOrder = 2; sea.matrixAutoUpdate = sea.frustumCulled = false; const all = [[-190, -92], [-92, -28], [-28, 80]].map(([a, b]) => new THREE.Box3(new THREE.Vector3(a, SEA_Y - 1, 60), new THREE.Vector3(b, SEA_Y + 1, 260))), eye = new THREE.Frustum(), pv = new THREE.Matrix4(); root.add(sea); w.scene.add(root); own.push(m); let t = 0, cut = 0;
  // the old rim of the turtle is worn away in the bay: here the land runs into the water
  function rim() {
    if (cut) return true; const T = w.scene.getObjectByName('turtle'); if (!T) return false; T.updateMatrixWorld(true); const V = new THREE.Vector3(), back = new THREE.Matrix4(); cut = 1;
    T.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !/^lt_(shell|growth)/.test(o.parent?.name + o.name)) return; const A = o.geometry.attributes.position, was = A.array.slice(); /* in place: on a weak phone cells.js draws this same geometry square by square, a copy would stand still */ back.copy(o.matrixWorld).invert(); let any = false;
      for (let i = 0; i < A.count; i++) { V.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld); const k = min(1, max(0, (V.x + 104) / 7)) * min(1, max(0, (-22 - V.x) / 6)) * min(1, max(0, (V.z - 26) / 4)); if (!k || V.y < -9) continue; V.y = min(V.y, mix(V.y, -9, k)); V.applyMatrix4(back); A.setXYZ(i, V.x, V.y, V.z); any = true; }
      if (any) { A.needsUpdate = true; own.push({ dispose() { A.array.set(was); A.needsUpdate = true; } }); } });
    return true;
  }
  return { eve(k, d) { U.uEve.value.set(d.x * k, 0, d.y * k); }, root, sand, sea, rim, level: () => U.uLevel.value, get t() { return t; }, update(dt) { t += dt; U.uT.value = t; U.uLevel.value = level(t); eye.setFromProjectionMatrix(pv.multiplyMatrices(w.camera.projectionMatrix, w.camera.matrixWorldInverse)); const c = w.camera.position, past = C.big && c.z < -150 && c.y < 14; sand.visible = !past; sea.visible = !past && all.some(b => eye.intersectsBox(b)); /* past: low behind the cliff in the north */ }, dispose() { root.removeFromParent(); for (const o of own) o.dispose(); } };
}
