// The great Ebbstone Coast, what moves in its air: snow in the north, the gulls of the cliffs, and the light that goes round in the dark. Three small
// drawings, each only there where you can see it. Nothing here is a rule.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { DEN, HOUSE } from '../../places/skerry.js';
const { PI, sin, cos, hypot, min, max, exp } = Math, TAU = PI * 2, BOX = 18, NESTS = [[277, -98, 13, 17], [268, -72, 12, 22], [HOUSE.x, HOUSE.z, 33, 13], [196, 44, 11, 15]]; // where they circle: x, z, height, how wide
export function createAir({ C, w, root }) {
  const U = w.look.U || {}, low = w.tier === 'low', some = n => { const q = sin(n * 91.7 + 4.1) * 43758.5453; return q - Math.floor(q); }, own = [], mesh = (g, m, name, order = 0) => { const o = new T.Mesh(g, m); o.name = name; o.frustumCulled = false; o.visible = false; o.renderOrder = order; root.add(o); own.push(g, m); return o; };
  // ---- snow: flakes in a box round the lens, that come in again on the other side
  const N = low ? 260 : 520, at = new Float32Array(N * 3), seed = Float32Array.from({ length: N * 3 }, (_, i) => some(i) * BOX), G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(at, 3).setUsage(T.DynamicDrawUsage));
  const dot = (() => { const n = 16, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = hypot(i % n - 7.5, (i / n | 0) - 7.5) / 7.5; d.set([255, 255, 255, 255 * max(0, 1 - r * r)], i * 4); } const t = new T.DataTexture(d, n, n); t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
  const snowMat = new T.PointsMaterial({ map: dot, color: '#ffffff', size: low ? .16 : .13, transparent: true, depthWrite: false, opacity: 0 }), snow = new T.Points(G, snowMat); snow.name = 'snow in the air'; snow.frustumCulled = false; snow.visible = false; snow.renderOrder = 5; root.add(snow); own.push(G, snowMat, dot);
  let k = 0, T0 = 0; const cold = (x, z) => { const t = C.toneAt(x, z); return t === 'snow' ? 1 : t === 'thin' ? .45 : t === 'ice' || t === 'frost' ? .3 : 0; };
  // ---- gulls: two wings of two pieces each, all in one drawing
  const B = low ? 9 : 16, V = 6 * 3, wing = new Float32Array(B * V * 3), WG = new T.BufferGeometry(); WG.setAttribute('position', new T.BufferAttribute(wing, 3).setUsage(T.DynamicDrawUsage));
  const gullMat = new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide }), gulls = mesh(WG, gullMat, 'gulls'), birds = Array.from({ length: B }, (_, i) => ({ n: i % 4 === 3 ? 3 : i % 3, a: some(i) * TAU, v: .16 + .1 * some(i + 9), r: .55 + .6 * some(i + 20), h: some(i + 30) * 7, f: some(i + 40) * TAU }));
  function flock() {
    let o = 0; const put = (x, y, z) => { wing[o++] = x; wing[o++] = y; wing[o++] = z; };
    for (const b of birds) { const [X, Z, H, R] = NESTS[b.n], base = C.ground(X, Z) || 0, a = b.a + T0 * b.v, r = R * b.r * (1 + .15 * sin(T0 * .3 + b.f)), x = X + sin(a) * r, z = Z + cos(a) * r, y = max(base, 0) + H * .7 + b.h + sin(T0 * .5 + b.f), fx = cos(a), fz = -sin(a), sx = fz, sz = -fx, glide = sin(T0 * .37 + b.f) > .1, u = glide ? .12 : .5 * sin(T0 * 7 + b.f), tip = glide ? -.02 : u * 1.3 - .25, s = .62;
      const P = (f, q, h) => [x + (fx * f + sx * q) * s, y + h * s, z + (fz * f + sz * q) * s], head = P(.55, 0, .02), tail = P(-.6, 0, 0); for (const q of [-1, 1]) { const m1 = P(.22, .85 * q, u * .8), m2 = P(-.2, .8 * q, u * .8), e = P(-.25, 1.75 * q, u * .8 + tip); put(...head); put(...m1); put(...tail); put(...m1); put(...m2); put(...tail); put(...m1); put(...e); put(...m2); } }
    WG.attributes.position.needsUpdate = true;
  }
  // ---- the light: two long beams that turn, only in the dark; three shells in each other, so its edge is soft
  const L = 88, BG = (() => { const p = [], c = []; const n = 10; for (const d of [0, PI]) for (const R of [8, 5.4, 3]) for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = (t, u, r) => [sin(d) * u + cos(d) * cos(t) * r, sin(t) * r, cos(d) * u - sin(d) * cos(t) * r]; for (const [v, w2] of [[q(a, 1.2, .7), 1], [q(b, 1.2, .7), 1], [q(b, L, R), 0], [q(a, 1.2, .7), 1], [q(b, L, R), 0], [q(a, L, R), 0]]) { p.push(...v); c.push(w2, w2 * .86, w2 * .6); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; })();
  const beamMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: 0, fog: false }), beam = mesh(BG, beamMat, 'the light', 6); beam.position.set(HOUSE.x, C.ground(HOUSE.x + 5, HOUSE.z) + 22.4, HOUSE.z);
  // ---- the breath of the giant: every six seconds a cloud goes up above its rocks. You see it from the pools and from the hill, long before you see who breathes
  const P = low ? 7 : 12, sg = new T.BufferGeometry(), sp = new Float32Array(P * 3); sg.setAttribute('position', new T.BufferAttribute(sp, 3).setUsage(T.DynamicDrawUsage)); const steamMat = new T.PointsMaterial({ map: dot, color: '#ffffff', size: 9, transparent: true, depthWrite: false, opacity: 0 }), steam = new T.Points(sg, steamMat); steam.name = 'its breath'; steam.frustumCulled = false; steam.visible = false; steam.renderOrder = 4; root.add(steam); own.push(sg, steamMat);
  function breathe(d, asleep, night) { const q = T0 % 6.4 / 6.4; steam.visible = asleep && d > 30 && d < 190; if (!steam.visible) return; steamMat.opacity = .5 * min(1, q * 6) * (1 - q) ** 1.3 * min(1, (d - 30) / 20); steamMat.size = 5 + 9 * q; const c = 1 - .7 * night; steamMat.color.setRGB(c * .95, c * .97, min(1, c * 1.06)); for (let i = 0; i < P; i++) { const u = i / P; sp[i * 3] = DEN.x + (some(i) - .5) * (3 + 9 * q) + 5 * q * u; sp[i * 3 + 1] = DEN.y + 3 + (5 + 19 * q) * u + 5 * q; sp[i * 3 + 2] = DEN.z + (some(i + 30) - .5) * (3 + 9 * q); } sg.attributes.position.needsUpdate = true; }
  return {
    get snowing() { return k; },
    asleep: true,
    update(dt, me) {
      T0 += dt; const night = U.night?.value ?? 0, c = w.camera.position; breathe(hypot(me.x - DEN.x, me.z - DEN.z), this.asleep, night); k += (cold(me.x, me.z) - k) * (1 - exp(-dt / 1.6)); snow.visible = k > .02;
      if (snow.visible) { snowMat.opacity = .95 * k; snowMat.color.setRGB(.8 - .4 * night, .88 - .4 * night, 1 - .3 * night); /* a little blue: white on white is not seen */ const wr = v => v - Math.floor(v / BOX) * BOX - BOX / 2; for (let i = 0; i < N; i++) { const a = i * 3, s = seed[a] / BOX; at[a] = c.x + wr(seed[a] + T0 * (.9 + s * .6) + .5 * sin(T0 * .8 + i) - c.x); at[a + 1] = c.y + wr(seed[a + 1] - T0 * (1.1 + s) - c.y); at[a + 2] = c.z + wr(seed[a + 2] + T0 * .35 + .4 * cos(T0 * .7 + i) - c.z); } G.setDrawRange(0, Math.ceil(N * min(1, k * 1.2))); G.attributes.position.needsUpdate = true; }
      gulls.visible = night < .8 && NESTS.some(([x, z]) => hypot(me.x - x, me.z - z) < 120); if (gulls.visible) { const g = 1 - .75 * night; gullMat.color.setRGB(g, g, min(1, g * 1.04)); flock(); }
      beam.visible = night > .15; if (beam.visible) { beamMat.opacity = .13 * min(1, (night - .15) / .5); beam.rotation.y = T0 * .42; }
    },
    dispose() { for (const o of [snow, gulls, beam, steam]) o.removeFromParent(); for (const q of own) q.dispose(); },
  };
}
