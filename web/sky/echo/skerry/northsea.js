// The great Ebbstone Coast, the cold sea behind the palace of ice: the bay it stands in is an arm of this water. It goes on until it is the sky, with thin ice
// that drifts on it. One drawing, only there when you are near the snow. Nothing here is a rule: you do not come here (the bay itself: places/skerry_bay.js).
//   const N = createNorthSea({ C, w })     N.update(dt, me)     N.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { MOVE } from '../../places/skerry_plan.js';
import { wet } from '../../places/skerry_bay.js';
const { PI, sin, cos, hypot, min, max, abs } = Math, soft = (a, b, v) => { v = max(0, min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const MID = { x: -54 + MOVE.snow[0], z: -43 + MOVE.snow[1] }, LEVEL = -1.2, FROM = 24, TO = 330, DIP = .75; // the middle of the palace; from there, in metres (it begins under the water of the bay, DIP deeper: the waves there go up and down, and this sea must not come through them)
const reach = a => { let r = 52; while (r > FROM + 2 && !wet(MID.x + sin(a) * r, MID.z + cos(a) * r)) r -= .5; return r; }; // how far the water of the bay comes in this direction
// how much ice drifts there, 0..1: none within reach of the foot of the cliff and the Rime Flats east of the bay. White ice against the land looks like ground, and it does not hold you
export const drift = (land, x, z) => max(1 - soft(-62, -46, x), soft(9, 24, land.sd(x, z)));
export function createNorthSea({ C, w }) {
  const look = w.look, land = C.solids[0], low = w.tier === 'low', na = low ? 44 : 64, nr = low ? 11 : 16, P = [], K = [], ice = [], I = [], out = [];
  for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const a = PI + (i / na * 2 - 1) * 2.5, e = reach(a), u = max(0, j - 2) / (nr - 2), r = j === 0 ? FROM : j === 1 ? e - 1 : e + 2 + (TO - e - 2) * u * u, x = MID.x + sin(a) * r, z = MID.z + cos(a) * r, side = abs(a - PI); // a = PI is north
    P.push(x, LEVEL - (j < 2 ? DIP : 0), z); K.push(r, max(1 - soft(1.45, 1.95, side), 1 - soft(42, 84, r))); out.push(land.sd(x, z) > -4); ice.push(drift(land, x, z)); }
  { const m = P.length / 3; P.push(MID.x, LEVEL - DIP, MID.z); K.push(0, 1); ice.push(1); out.push(true); for (let i = 0; i < na; i++) I.push(m, i + 1, i); const s0 = m + 1; for (let i = 0; i <= 8; i++) { const a = PI + 2.5 + i / 8 * (2 * PI - 5); P.push(MID.x + sin(a) * FROM, LEVEL - DIP, MID.z + cos(a) * FROM); K.push(FROM, 1); ice.push(1); out.push(true); if (i) I.push(m, s0 + i, s0 + i - 1); } }
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const p = j * (na + 1) + i, q = [p, p + 1, p + na + 1, p + na + 2]; if (q.some(v => out[v] && K[v * 2 + 1] > 0)) I.push(p, p + 1, p + na + 1, p + 1, p + na + 2, p + na + 1); }
  const g = new T.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(K, 2)); g.setAttribute('aIce', new T.Float32BufferAttribute(ice, 1));
  const col = new T.Color(), lin = h => { col.set(h); return `vec3(${col.r.toFixed(4)},${col.g.toFixed(4)},${col.b.toFixed(4)})`; }, U = { uT: { value: 0 } };
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...look.glsl.uniforms, ...U },
    vertexShader: 'attribute vec2 aK; attribute float aIce; varying vec2 vK; varying float vIce; varying vec3 vW; void main() { vK = aK; vIce = aIce; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${look.glsl.pars}
      uniform float uT; varying vec2 vK; varying float vIce; varying vec3 vW;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(12.71, 31.17))) * 4375.85); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() { vec2 p = vW.xz; float r = vK.x, t = uT, a = n2(p * 0.045 + vec2(t * 0.012, t * 0.02)), b = n2(p * 0.21 + vec2(-t * 0.05, t * 0.07));
        vec3 c = mix(${lin('#2C6F8C')}, ${lin('#1B4F78')}, smoothstep(36.0, 90.0, r + (a - 0.5) * 30.0)); c *= 0.90 + 0.22 * b;
        vec3 v = normalize(cameraPosition - vW); float flat0 = 1.0 - max(v.y, 0.0), far = smoothstep(60.0, 190.0, distance(vW, cameraPosition)); c = mix(c, skFogCol, 0.38 * flat0 * flat0 * flat0);
        vec2 d = p * 0.085 + vec2(t * 0.006, 0.0); float ice = n2(d) * 0.72 + n2(d * 2.7) * 0.28, near = smoothstep(120.0, 40.0, r), k = smoothstep(0.66 - 0.05 * near, 0.675 - 0.05 * near, ice) * smoothstep(0.5, 0.9, vIce); c = mix(c, mix(${lin('#9CCFE4')}, ${lin('#F1F8FD')}, smoothstep(0.66, 0.72, ice)), k * 0.92); // thin ice that drifts
        c += skSunCol * smoothstep(0.80, 0.95, b * 0.7 + n2(p * 0.9 - t * 0.2) * 0.3) * 0.16 * (1.0 - k); float light = mix(1.0, 0.26, skNight); c = mix(c * light, c * light * vec3(0.74, 0.88, 1.16), skNight);
        gl_FragColor = vec4(skFog(c, vec3(vW.x, 0.0, vW.z)), 0.97 * vK.y * (1.0 - smoothstep(230.0, 325.0, r))); ${look.glsl.end} }` });
  const o = new T.Mesh(g, m); o.name = 'north sea'; o.renderOrder = 1; o.matrixAutoUpdate = o.frustumCulled = false; o.visible = false; w.scene.add(o); const box = new T.Box3().setFromBufferAttribute(g.attributes.position), eye = new T.Frustum(), pv = new T.Matrix4();
  return { o, update(dt, me) { U.uT.value += dt; o.visible = hypot(me.x - MID.x, me.z - MID.z) < 175 && eye.setFromProjectionMatrix(pv.multiplyMatrices(w.camera.projectionMatrix, w.camera.matrixWorldInverse)).intersectsBox(box); }, dispose() { o.removeFromParent(); g.dispose(); m.dispose(); } };
}
