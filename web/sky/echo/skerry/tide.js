// The great Ebbstone Coast, the Ebb Rocks: a warm sea that comes in over the low ways and draws back, again and again. It never takes you by surprise: as long as you
// or a friend are out there it stays out, and whoever waits on the shore waits less than twenty seconds. All phones see the same sea: it follows the clock of the service. Where the ways lie: EBB in places/skerry_plan.js. Only a picture and one soft
// wall of surf (C.surf); no score, no harm, nothing to lose.
//   const D = createTide(X)     D.update(dt)     D.mate(F) a friend, each time he is drawn     D.k how far it is in, 0..1     D.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { EBB } from '../../places/skerry_plan.js';
import { ebbAt } from '../../places/skerry_ground.js';
const { PI, sin, cos, hypot, min, max, abs } = Math, soft = (a, b, v) => { v = max(0, min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const MID = { x: 256, z: 42, dir: PI * .39 }, TO = 230, OUT = 40, IN = 10.5, TURN = 7, ROUND = OUT + IN + 2 * TURN; // seconds it stays out, stays in, takes to turn; the round begins when it is out
export const tideAt = s => { const q = ((s % ROUND) + ROUND) % ROUND; return max(0, min(1, (q - OUT) / TURN, (ROUND - q) / TURN)); }; // how far it is in, 0..1, at that second of the clock
const BOX = { x: 206, z: -8, w: 104 }; // the piece of which the picture knows how deep it is
export function createTide(X) {
  const { C, w, me, ui, t, save, store } = X, look = w.look, low = w.tier === 'low', land = C.solids[0], told = k => save.told('sk.' + k), P = [], K = [], I = [], na = low ? 40 : 60, nr = low ? 9 : 14;
  for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const a = MID.dir + (i / na * 2 - 1) * PI, u = j / nr, r = TO * u * u, side = abs(a - MID.dir), x = MID.x + sin(a) * r, z = MID.z + cos(a) * r; P.push(x, 0, z); K.push(r, max(1 - soft(1.95, 2.45, side), 1 - soft(44, 72, r))); }
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const p = j * (na + 1) + i, q = [p, p + 1, p + na + 1, p + na + 2]; if (!q.some(v => K[v * 2 + 1] > 0) || q.every(v => land.sd(P[v * 3], P[v * 3 + 2]) < -5 && C.ground(P[v * 3], P[v * 3 + 2]) > -.2)) continue; if (j) I.push(p, p + na + 1, p + 1); I.push(p + 1, p + na + 1, p + na + 2); }
  const g = new T.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(K, 2));
  // how high the ground is under the water, for the light colour in the shallows and the foam: one small picture
  const N = low ? 64 : 104, px = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = BOX.x + (i + .5) / N * BOX.w, z = BOX.z + (j + .5) / N * BOX.w, d = land.sd(x, z), y = d < 0 ? C.ground(x, z) : -1.3 - d * .7; px[(j * N + i) * 4] = 255 * max(0, min(1, (y + 3.5) / 4)); px[(j * N + i) * 4 + 3] = 255; }
  const map = new T.DataTexture(px, N, N); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
  const col = new T.Color(), lin = h => { col.set(h); return `vec3(${col.r.toFixed(4)},${col.g.toFixed(4)},${col.b.toFixed(4)})`; }, U = { uT: { value: 0 }, uY: { value: EBB.low }, uMap: { value: map } };
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...look.glsl.uniforms, ...U },
    vertexShader: 'attribute vec2 aK; uniform float uY; varying vec2 vK; varying vec3 vW; void main() { vK = aK; vW = vec3(position.x, mix(uY, -1.75, smoothstep(-4.0, -40.0, position.z)), position.z); /* below the Gull Cliffs it stays low */ gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: `${look.glsl.pars}
      uniform float uT; uniform sampler2D uMap; varying vec2 vK; varying vec3 vW;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(12.71, 31.17))) * 4375.85); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() { vec2 p = vW.xz; float t = uT, a = n2(p * 0.05 + vec2(t * 0.015, t * 0.02)), b = n2(p * 0.33 + vec2(-t * 0.09, t * 0.12)), c1 = n2(p * 0.9 + vec2(t * 0.2, -t * 0.13));
        vec2 uv = (p - vec2(${BOX.x.toFixed(1)}, ${BOX.z.toFixed(1)})) / ${BOX.w.toFixed(1)}; float in1 = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0), y = mix(-3.5, texture2D(uMap, clamp(uv, 0.0, 1.0)).r * 4.0 - 3.5, in1), deep = vW.y - y;
        vec3 c = mix(${lin('#9FE8D6')}, ${lin('#37C6C4')}, smoothstep(0.0, 0.7, deep)); c = mix(c, ${lin('#1896B8')}, smoothstep(0.7, 2.0, deep + (a - 0.5) * 0.8)); c = mix(c, ${lin('#0F6AA6')}, smoothstep(55.0, 130.0, vK.x + (a - 0.5) * 40.0)); c *= 0.92 + 0.16 * b;
        float roll = sin(deep * 7.0 + t * 1.1 + a * 5.0), foam = (1.0 - smoothstep(0.04, 0.22, deep + (b - 0.5) * 0.14)) * 0.95 + smoothstep(0.86, 0.99, roll) * (1.0 - smoothstep(0.35, 1.1, deep)) * smoothstep(0.35, 0.6, c1) * 0.8;
        vec3 v = normalize(cameraPosition - vW); float flat0 = 1.0 - max(v.y, 0.0); c = mix(c, mix(skFogCol, vec3(0.45, 0.74, 0.95), 0.4), 0.34 * flat0 * flat0 * flat0); c += skSunCol * smoothstep(0.80, 0.95, b * 0.55 + c1 * 0.45) * 0.22;
        c = mix(c, vec3(1.0, 1.0, 0.98), clamp(foam, 0.0, 1.0)); float light = mix(1.0, 0.27, skNight); c = mix(c * light, c * light * vec3(0.72, 0.86, 1.15), skNight);
        float al = max(mix(0.45, 0.95, smoothstep(0.0, 0.9, deep)), clamp(foam, 0.0, 1.0)); gl_FragColor = vec4(skFog(c, vec3(vW.x, 0.0, vW.z)), al * vK.y * (1.0 - smoothstep(150.0, 222.0, vK.x))); ${look.glsl.end} }` });
  const o = new T.Mesh(g, m); o.name = 'tide sea'; o.renderOrder = 1; o.matrixAutoUpdate = o.frustumCulled = false; o.visible = false; w.scene.add(o);
  const box = new T.Box3(new T.Vector3(MID.x - 80, -2, MID.z - TO), new T.Vector3(MID.x + TO, 0, MID.z + TO)), eye = new T.Frustum(), pv = new T.Matrix4(); let k = 0, was = 0, age = 0, off = 0, seen = false; const mates = new Map(), clock = () => (store?.now ? store.now() / 1000 : age) + off;
  const before = EBB.ways.slice(0, 2).some.bind(EBB.ways.slice(0, 2)), out = (me) => { // on a rock or a way, and past the surf: on the shore side of it you are not out there
    const e = ebbAt(me.x, me.z); return !!e && (e.rock > .2 || e.way > .5 && me.y < -.5) && !before(([, [a, b], [c, d]]) => hypot(me.x - a, me.z - b) < 13 && (me.x - a) * (c - a) + (me.z - b) * (d - b) < 0);
  };
  return {
    o, get k() { return k; }, get level() { return EBB.low + (EBB.high - EBB.low) * k; }, get out() { return out(me); }, turn(v) { off = 0; off = (v ? OUT : -TURN) - clock() % ROUND; }, mate(F) { mates.set(F, age); }, // turn: for the tests and the pictures
    update(dt) {
      const d = hypot(me.x - MID.x, me.z - MID.z); U.uT.value += dt; o.visible = d < 190 && eye.setFromProjectionMatrix(pv.multiplyMatrices(w.camera.projectionMatrix, w.camera.matrixWorldInverse)).intersectsBox(box);
      age += dt; const there = out(me), waits = !there && C.surf.some(s => hypot(me.x - s.x, me.z - s.z) < 9); let held = there; for (const [F, at] of mates) if (age - at > 2) mates.delete(F); else held ||= out(F);
      const to = held ? 0 : tideAt(clock()), v = dt / (there ? 3 : TURN) * 1.02; k = to > k ? min(to, k + v) : max(to, k - v); // whoever is out there keeps it away; after that it finds the clock again
      U.uY.value = this.level + .035 * sin(U.uT.value * .9); // all of it by the same slow breath
      for (const s of C.surf) s.gone = there || k < .35;
      if (waits && k > .6 && !told('flood')) { save.tell('sk.flood'); ui.say(t('sk.flood'), { icon: 'paw', ms: 3400 }); } if (waits && seen && k < .3 && !told('ebb')) { save.tell('sk.ebb'); ui.say(t('sk.ebb'), { icon: 'paw', ms: 3000 }); } if (waits && k > .6) seen = true;
      { const way = k > was ? 1 : k < was ? -1 : 0; was = k; if (way && way !== this.way && waits) X.sound?.play?.('surf', { vol: .5 }); if (way) this.way = way; }
    },
    dispose() { for (const s of C.surf) s.gone = true; o.removeFromParent(); g.dispose(); m.dispose(); map.dispose(); },
  };
}
