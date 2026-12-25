// ECHO ISLES: a dragon far away in the sky. Long, without wings: it swims. A rare sight: once or twice in a day of the isles (24 minutes) one comes up out of
// the sea of clouds, goes slowly by at the edge of the world and dives back into it. Nothing to do, nothing to win: only something to see.
//
//   acts(ms) -> what flies at that moment (nothing, nearly always)          place(act, body, t, o) -> where its head is, t seconds after it began
// Both know nothing but the clock of the server, so everybody sees the same one at the same moment, in every land. It keeps its distance: its way lies round
// the lens (as that of the far turtles, echo/travel.js), so it never comes over your head, wherever you are.
//   createDragons({ w, look, me, store, photo }) -> { update(dt, cam), list, ahead, dispose() }
//     photo(): the photo camera is open; who is looked at for a while looks back.
// The body comes from assets/dragons.pack (art/sky/dragons.py), fetched only when one is about to come. It hangs on a line of points that is put in a small
// picture every frame, and the shader bends it along that line. One stroke for the body, one for everything soft (its glow, the clouds where it dives, the cranes).
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { bytes, picture, once, sheet, squeeze } from '../fetch.js';
import { hash, rng } from './rules/rand.js';
import { skyAt } from './rules/clock.js';

const { sin, cos, hypot, min, max, abs, floor, PI } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
export const SEA = -27, DEEP = -66;            // the clouds, and so far under them that nothing shows
export const KINDS = 4;                         // jade, gold, ink, cloud
const LONG = 36;                               // the length of the body in its own measure (dragons.py: S)

// ------------------------------------------------------------ what flies when
// every so many seconds one, that begins `late` seconds later at most and takes `last` seconds with its whole tail: two in one day of the isles, one in the next.
// AWAY: how far from you it stays, m. HIGH: the middle of its way, low enough in the sky for a phone held upright (up to about 13 degrees above the horizon)
export const PASS = { every: 960, late: 480, last: 150 }, AWAY = 430, HIGH = 50;
export const begins = n => n * PASS.every + rng(hash('dragon', n))() * PASS.late;
export function act(n) {
  const R = rng(hash('dragon', n)); R(); return { n, t0: begins(n), last: PASS.last, key: 'd' + n, v: 7, dir: R() < 0.5 ? 1 : -1, a0: R() * TAU, beat: 52 + R() * 10, f: R() * TAU, seed: R() * 100, bodies: [{ kind: ((n % KINDS) + KINDS) % KINDS, long: 62 + R() * 10, i: 0 }] };
}
export function acts(ms, out = [], early = 0) { // early: also what comes within so many seconds
  const T = ms / 1000, n = floor(T / PASS.every); out.length = 0; for (let i = n - 1; i <= n; i++) { const t = T - begins(i); if (t >= -early && t < PASS.last) out.push(act(i)); } return out;
}
// where the head of body b is, t seconds after its act began (also before that and after: the tail is still on its way). Counted from the lens, y from the ground
export function place(a, b, t, o) {
  const wag = 0.075 * b.long, q = TAU / (0.62 * b.long), end = a.last - b.long / a.v - 4, up = smooth(t, 0, 20) * (1 - smooth(t, end - 20, end)), h = a.a0 + a.dir * a.v * t / AWAY, s = t * a.v, r = AWAY + wag * sin(s * q), k = a.f + TAU * t / a.beat; // it swims: a slow wave through the whole body, sideways, and a smaller one up and down
  o.x = sin(h) * r; o.z = -cos(h) * r; o.y = mix(DEEP, HIGH + 15 * sin(k) + 8 * sin(k * 0.5 + 1) + wag * 0.5 * sin(s * q * 0.77 + 1), up); return o;
}

// ------------------------------------------------------------ and a line of cranes, high up, by day and when it is dry
export const LINE = { every: 215, last: 118 };
export function cranes(ms, out = []) { // -> [{ x, y, z, dx, dz, beat (their wings), show }]
  out.length = 0; const T = ms / 1000, n = floor(T / LINE.every), R = rng(hash('cranes', n)), t = T - n * LINE.every - R() * 70, k = t / LINE.last; if (k < 0 || k > 1) return out;
  const s = skyAt((n * LINE.every + 80) * 1000); if (s.weather === 'rain' || s.weather === 'storm' || s.hour > 0.74) return out;
  const h = R() * TAU, X = sin(h), Z = cos(h), off = (R() < 0.5 ? 1 : -1) * (165 + R() * 50), y = 50 + R() * 22, all = 7 + floor(R() * 5), side = R() < 0.5 ? 1 : -1, d = (k - 0.5) * 880, show = smooth(k, 0, 0.12) * (1 - smooth(k, 0.88, 1));
  for (let i = 0; i < all; i++) { const b = d - i * 8 + sin(t * 0.4 + i) * 1.2, l = off + side * i * 4.6 + sin(t * 0.31 + i * 0.5) * 1.6; out.push({ x: X * b + Z * l, z: Z * b - X * l, y: y + sin(b * 0.021) * 4 + sin(t * 0.7 + i * 0.9) * 0.7, dx: X, dz: Z, beat: t * 4.6 - i * 0.55, show }); }
  return out;
}

// ------------------------------------------------------------ the body
const NP = 44, WIDE = NP + 1, MOST = 2; // points of the line; the last place of each row is for the head
export function read(b) { // the unpacked pack: see dragons.py
  const text = new TextDecoder(), n = new DataView(b.buffer, b.byteOffset).getUint32(4, true); if (text.decode(b.subarray(0, 4)) !== 'DRG1') throw new Error('dragons: another kind of file');
  const J = JSON.parse(text.decode(b.subarray(8, 8 + n))), out = { S: J.S }; let at = 8 + n;
  const two = (A, w, k) => { const lo = b.subarray(at, at + k * w), hi = b.subarray(at + k * w, at + 2 * k * w); at += 2 * k * w; for (let c = 0; c < w; c++) { let s = 0; for (let i = 0; i < k; i++) { s = (s + (lo[c * k + i] | hi[c * k + i] << 8)) & 65535; A[i * w + c] = s; } } return A; };
  const one = (A, w, k) => { for (let c = 0; c < w; c++) { let s = 0; for (let i = 0; i < k; i++) { s = (s + b[at + c * k + i]) & 255; A[i * w + c] = s; } } at += w * k; return A; };
  for (const [name, v, f] of J.meshes) out[name] = { X: two(new Int16Array(v * 4), 4, v), U: two(new Uint16Array(v * 2), 2, v), N: one(new Int8Array(v * 3), 3, v), M: one(new Uint8Array(v * 4), 4, v), I: two(new Uint16Array(f * 3), 1, f * 3), v, f, Q: J.Q };
  return out;
}
async function shapes(look) {
  const [b, map] = await Promise.all([bytes(new URL('../assets/dragons.pack', import.meta.url).href).then(async q => { const z = new Uint8Array(q); return z[0] !== 0x1f ? z : typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(z); }),
    (async () => { const s = sheet(new URL('../assets/dragons.webp', import.meta.url).href, look.tier, look.lean), t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; once(t).needsUpdate = true; return t; })()]), S = read(b), out = { map };
  {
    const q = S[look.tier === 'high' ? 'near' : 'far'], g = new THREE.InstancedBufferGeometry(), put = (n, a, w, o) => g.setAttribute(n, new THREE.BufferAttribute(a, w, o)), N = new Int8Array(q.v * 4); for (let i = 0; i < q.v; i++) for (let c = 0; c < 3; c++) N[i * 4 + c] = q.N[i * 3 + c];
    put('aX', q.X, 4); put('aN', N, 4, true); put('aU', q.U, 2); put('aM', q.M, 4); g.setIndex(new THREE.BufferAttribute(q.I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.userData.Q = q.Q;
    for (const n of ['iA', 'iB']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0; out.body = g;
  }
  return out;
}
// iA: row, thickness (m), kind, how much of it shows   iB: glow, haze, its own time
const BEND = `attribute vec4 aX, aN, aM; attribute vec2 aU; attribute vec4 iA, iB; uniform highp sampler2D line; uniform float skTime, dot_, q;
  vec3 dgP(int i) { return texelFetch(line, ivec2(clamp(i, 0, ${NP - 1}), int(iA.x) * 2), 0).xyz; } vec3 dgU(int i) { return texelFetch(line, ivec2(min(i, ${NP - 1}), int(iA.x) * 2 + 1), 0).xyz; }
  vec3 dgW, dgN;
  void bend() {
    vec4 p = aX / q; float k = aM.w / 32.0, wave = aM.x / 255.0, along = aM.y / 255.0, head = aM.z / 255.0, t = iB.z, r = iA.y;
    if (wave > 0.0) { float w = k > 6.5 ? 1.0 : 0.0, a = t * mix(2.1, 1.35, w) - along * mix(3.2, 7.0, w) - p.w * 0.8 + p.x * 1.3, big = wave * mix(0.34, 1.15, w); if (k > 5.5 && k < 6.5) { p.z += sin(t * 0.8 + p.w * 0.6 + sign(p.x) * 0.9) * wave * 1.5; p.y += cos(t * 0.8 + p.w * 0.6 + sign(p.x) * 0.9) * wave * 0.6; } else { p.x += sin(a) * big; p.y += cos(a * 0.83 + p.w) * big * 0.62; } }
    float f = clamp(p.w / ${LONG.toFixed(1)}, 0.0, 1.0) * ${(NP - 1).toFixed(1)}; int i = int(min(floor(f), ${(NP - 2).toFixed(1)})); float u = f - float(i); vec3 a = dgP(i - 1), b = dgP(i), c = dgP(i + 1), d = dgP(i + 2); if (i == 0) a = 2.0 * b - c;
    vec3 at = 0.5 * (2.0 * b + (c - a) * u + (2.0 * a - 5.0 * b + 4.0 * c - d) * u * u + (3.0 * b - a - 3.0 * c + d) * u * u * u), F = -normalize(0.5 * (c - a + 2.0 * (2.0 * a - 5.0 * b + 4.0 * c - d) * u + 3.0 * (3.0 * b - a - 3.0 * c + d) * u * u));
    vec3 U = mix(dgU(i), dgU(i + 1), u), X = normalize(cross(U, F)); U = cross(F, X); vec3 n = aN.xyz; dgW = at + (X * p.x + U * p.y + F * p.z) * r; dgN = X * n.x + U * n.y + F * n.z;
    if (head > 0.0) { vec3 hF = texelFetch(line, ivec2(${NP}, int(iA.x) * 2), 0).xyz, hU = texelFetch(line, ivec2(${NP}, int(iA.x) * 2 + 1), 0).xyz, hX = normalize(cross(hU, hF)); hU = cross(hF, hX); float z = p.z - p.w; vec3 w = dgP(0) + (hX * p.x + hU * p.y + hF * z) * r; dgW = mix(dgW, w, head); dgN = mix(dgN, hX * n.x + hU * n.y + hF * n.z, head); }
    dgN = normalize(dgN); if (k > 2.5) dgW += dgN * max(0.0, distance(dgW, cameraPosition) * dot_ * (k > 6.5 ? 0.62 : 0.3) - 0.03 * r); // a whisker never becomes thinner than a line you can see
  }`;
// The painted clouds stand in rows behind each other from 60 m on: at its true place a far dragon would hardly ever be seen. So for what covers what (only for that) it
// counts as nearer the further it is; the lands far away stay behind it, and most of the land you are on stays before it.
const NEARER = `vec4 nearer(vec4 m) { vec4 c = projectionMatrix * m; float d = -m.z, e = d > 130.0 ? 130.0 + (d - 130.0) * 0.45 : d; if (d > 1.0) c.z = (projectionMatrix[2][2] * -e + projectionMatrix[3][2]) / e * c.w; return c; }`;
const SKIN = ['#8CC9A9', '#E7B04B', '#4A6CB4', '#EEF1F6'], HAIR = ['#EA7363', '#D9513A', '#B9D4F2', '#F3A98A'], GLOW = ['#74FFCB', '#FFC45E', '#6FA8FF', '#A9B4FF'], hues = l => l.map(h => new THREE.Color(h));
const PAINT = `uniform sampler2D map; uniform vec3 skyLow, seaLit, skin[4], hair[4], shines[4]; uniform float night, near_; varying vec3 dW, dN; varying vec2 dU; varying vec4 dK; varying vec3 dI;
  void main() {
    if (dI.x < 0.995 && dI.x < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) || dW.y < -30.0) discard; // it goes as mist goes, and under the clouds there is nothing to see
    vec4 t = texture2D(map, dU); vec3 alb = t.rgb; float glow = clamp((t.a - 0.5) * 2.0, 0.0, 1.0); int kind = int(dK.x + 0.5); float what = dK.y;
    float green = smoothstep(0.015, 0.09, alb.g - alb.r), red = smoothstep(0.10, 0.34, alb.r - alb.g) * step(1.5, what) * (1.0 - step(2.5, what) * step(what, 4.5)); // the sheet is jade and coral: the others get their own colours over it
    float l = dot(alb, vec3(0.25, 0.65, 0.10)); alb = mix(alb, skin[kind] * (kind == 1 ? pow(l / 0.46, 0.42) * mix(vec3(1.06, 0.60, 0.34), vec3(1.0), smoothstep(0.06, 0.42, l)) : vec3(pow(l / 0.46, 0.75))) + max(l - 0.52, 0.0) * 0.5, green * step(0.5, dK.x)); // dark gold is copper, not mud
    alb = mix(alb, hair[kind] * (0.30 + 2.1 * dot(alb, vec3(0.3, 0.6, 0.1))), red * step(0.5, dK.x));
    vec3 N = normalize(dN), E = cameraPosition - dW; float far = length(E); E /= far; bool leaf = what > 1.5 && what < 2.5 || what > 4.5 && what < 5.5; if (leaf && dot(N, E) < 0.0) N = -N; vec3 L = skSun; float nv = clamp(dot(N, E), 0.0, 1.0);
    float h = dot(N, L) * 0.5 + 0.5, lit = smoothstep(0.47, 0.57, h + (l - 0.45) * 0.10), up = N.y * 0.5 + 0.5; vec3 amb = mix(skDown, skUp, smoothstep(0.12, 0.85, up)), shade = skShade * mix(vec3(1.0), amb * 1.55, 0.55) * mix(0.74, 1.0, smoothstep(0.16, 0.52, h)) * 1.32;
    float lum = dot(alb, vec3(0.2126, 0.7152, 0.0722)); vec3 deep = mix(alb * mix(vec3(1.0), alb / max(lum, 0.02), 0.16), skShade * lum * 1.55, 0.10), c = mix(deep * shade, alb * skSunCol * mix(0.93, 1.05, smoothstep(0.55, 1.0, h)), lit) + alb * skSunCol * vec3(1.0, 0.72, 0.5) * smoothstep(0.25, 0.75, lit) * smoothstep(1.0, 0.8, lit) * 0.30;
    float nh = max(dot(N, normalize(L + E)), 0.0); if (!leaf) { c += (alb * 0.6 + 0.35) * skSunCol * smoothstep(0.30, 0.62, pow(nh, 14.0) * (0.55 + 0.9 * glow + 0.6 * l)) * lit * 0.34; // the scales shine like silk
      c += (alb * 0.6 + 0.25) * skRim * smoothstep(0.50, 0.85, 1.0 - nv) * smoothstep(0.25, 0.8, up) * 0.42; c = mix(c, c * vec3(0.34, 0.30, 0.40), near_ * max(smoothstep(0.34, 0.14, nv) * 0.22, smoothstep(7.0, 2.5, nv / max(fwidth(nv), 1e-4)) * 0.75)); } // the line of the brush round its body: as wide as a brush, however flat what it draws is
    else c += alb * skSunCol * (pow(max(dot(-E, L), 0.0), 2.0) * 0.6 + 0.10); // the sun shines through the mane
    if (what > 3.5 && what < 4.5) c = max(c, alb * (0.55 + 0.6 * night)) + alb * dI.y * 0.8; // the eyes
    c += shines[kind] * night * (glow * 1.0 + 0.06) * (0.80 + 0.20 * sin(dK.z * 0.35 - skTime * 1.1)) * dI.y; // at night: a faint light under the skin that runs along it
    // the air: it belongs to the far turtles, and melts into the clouds below
    vec3 d = -E; float s = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(skSun.x, 0.0, skSun.z))), 0.0), 4.0), hz = (0.16 + 0.62 * (1.0 - exp(-1.05 * far / skFogN.y))) * dI.z; c = mix(c, mix(skFogCol, skyLow, 0.35 + 0.5 * s), hz);
    c = mix(c, mix(seaLit, skFogCol, 0.45), smoothstep(-8.0, -26.0, dW.y) * 0.96); gl_FragColor = vec4(c, 1.0);`;
function bodies(S, look, scene) {
  const U = look.U, line = new THREE.DataTexture(new Float32Array(WIDE * MOST * 2 * 4), WIDE, MOST * 2, THREE.RGBAFormat, THREE.FloatType), u = { ...look.glsl.uniforms, line: { value: line }, map: { value: S.map }, dot_: { value: 0.001 }, q: { value: S.body.userData.Q }, near_: { value: look.tier === 'high' ? 0.6 : 0.35 }, skyLow: U.skyLow, seaLit: U.seaLit, night: U.night, skin: { value: hues(SKIN) }, hair: { value: hues(HAIR) }, shines: { value: hues(GLOW) } };
  const vert = `${BEND} ${NEARER} varying vec3 dW, dN, dI; varying vec2 dU; varying vec4 dK; void main() { bend(); dW = dgW; dN = dgN; dU = aU / 8192.0; dK = vec4(iA.z, aM.w / 32.0, aX.w / q, 0.0); dI = vec3(iA.w, iB.x, iB.y); gl_Position = nearer(viewMatrix * vec4(dgW, 1.0)); }`;
  const m = new THREE.Mesh(S.body, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: vert, fragmentShader: `${look.glsl.pars}\n${PAINT}${look.glsl.end}}` }));
  m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = 'dragons:body'; m.visible = false; scene.add(m);
  return { mesh: m, line, u, dispose() { scene.remove(m); m.geometry.dispose(); m.material.dispose(); line.dispose(); S.map.dispose(); } };
}
// everything soft, in one stroke: a cloud, light, a crane
const SOFT = 64;
function soft(U, low, scene) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const at = new Float32Array(SOFT * 4), col = new Float32Array(SOFT * 4), A = [['iP', at], ['iC', col]].map(([k, a]) => { const b = new THREE.InstancedBufferAttribute(a, 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  const m = new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, uniforms: { t: U.time, lit: U.seaLit, mid: U.cloudMid, fog: U.fogCol, low, ff: U.fogFar },
    vertexShader: NEARER + 'attribute vec4 iP, iC; varying vec2 p; varying vec4 c; varying float d; void main() { p = position.xy; c = iC; vec4 m = viewMatrix * vec4(iP.xyz, 1.0); m.xy += p * vec2(1.0, c.a < 1.5 ? 0.62 : 1.0) * iP.w; if (c.a > 5.0) p.x *= c.g; d = -m.z; gl_Position = nearer(m); }',
    fragmentShader: `float seg(vec2 q, vec2 a, vec2 b, float r0, float r1) { vec2 e = b - a; float h = clamp(dot(q - a, e) / dot(e, e), 0.0, 1.0); return length(q - a - e * h) - mix(r0, r1, h); } uniform float t, ff; uniform vec3 lit, mid, fog, low; varying vec2 p; varying vec4 c; varying float d; float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float r = length(p), a, cover = 1.0; vec3 o; float hz = 1.0 - exp(-1.3 * d / ff);
        if (c.a < 1.5) { float q = n(p * 2.1 + c.r * 37.0 + t * 0.05) * 0.65 + n(p * 5.0 + c.r * 11.0 - t * 0.06) * 0.35; a = smoothstep(1.0, 0.35, r + (q - 0.5) * 0.85) * c.a; o = mix(mix(mid, lit, 0.35 + 0.65 * smoothstep(-0.5, 0.6, p.y + (q - 0.5) * 0.9)), mix(fog, low, 0.5), hz * 0.8); }
        else if (c.a < 3.0) { a = pow(max(0.0, 1.0 - r), 2.3) * (c.a - 2.0); o = c.rgb; cover = 0.0; }
        else { float f = c.r, k = max(fwidth(p.y), 0.02), body = min(seg(p, vec2(-0.20, 0.0), vec2(0.16, 0.02), 0.05, 0.075), min(seg(p, vec2(0.16, 0.03), vec2(0.60, 0.13), 0.045, 0.022), seg(p, vec2(-0.20, 0.0), vec2(-0.66, -0.05), 0.03, 0.012)));
          vec2 e = vec2(0.05, 0.34 * f + 0.10), tip = vec2(-0.22, 0.86 * f), e2 = vec2(0.14, 0.27 * f + 0.10), tip2 = vec2(-0.02, 0.70 * f); float wing = min(seg(p, vec2(0.0, 0.04), e, 0.13, 0.12), seg(p, e, tip, 0.12, 0.02)), back = min(seg(p, vec2(0.05, 0.04), e2, 0.10, 0.09), seg(p, e2, tip2, 0.09, 0.02)); float q = min(min(body, wing), back); a = smoothstep(k, -k, q) * c.b;
          float black = max(smoothstep(0.52, 0.72, abs(p.y)), smoothstep(-0.18, -0.34, p.x) * 0.7); o = mix(lit * 1.04, mid * 0.72, back < min(body, wing) ? 0.75 : smoothstep(0.02, -0.06, p.y) * 0.5); o = mix(o, mid * 0.22, black * 0.8); o = mix(o, vec3(0.75, 0.10, 0.06) * lit, smoothstep(0.10, 0.04, length(p - vec2(0.58, 0.16)))); o = mix(o, mix(fog, low, 0.5), hz * 0.42); }
        if (a < 0.004) discard; gl_FragColor = vec4(o, 1.0);\n#include <colorspace_fragment>\n gl_FragColor = vec4(gl_FragColor.rgb * a, a * cover); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 2; o.name = 'dragons:soft'; scene.add(o); let n = 0;
  const put = (x, y, z, s, r, g_, b, a) => { if (n >= SOFT) return; const i = n++ * 4; at[i] = x; at[i + 1] = y; at[i + 2] = z; at[i + 3] = s; col[i] = r; col[i + 1] = g_; col[i + 2] = b; col[i + 3] = a; };
  return { mesh: o, clear() { n = 0; }, cloud: (x, y, z, s, seed, a) => a > 0.01 && put(x, y, z, s, seed, 0, 0, min(a, 1)), light: (x, y, z, s, c, a) => a > 0.01 && put(x, y, z, s, c.r, c.g, c.b, 2 + min(a, 0.99)), crane: (x, y, z, s, wing, way, a) => put(x, y, z, s, wing, way, a, 6),
    done() { g.instanceCount = n; o.visible = n > 0; if (n) for (const b of A) b.needsUpdate = true; }, dispose() { scene.remove(o); g.dispose(); m.dispose(); } };
}

// ------------------------------------------------------------ the call of one that looks back at you: a long low tone, like a horn far away; the upper tones are what a phone can play
function sing({ ctx, sfx, wet }, loud = 1) {
  const c = ctx.currentTime + 0.05, a = ctx.createGain(), low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 520; a.gain.setValueAtTime(0, c); a.gain.linearRampToValueAtTime(0.17 * loud, c + 1.1); a.gain.setTargetAtTime(0, c + 2.2, 0.75); a.connect(low); low.connect(sfx); if (wet) low.connect(wet); let last;
  for (const [f, g] of [[1, 1], [2, 0.55], [3, 0.30], [4, 0.14]]) { const o = ctx.createOscillator(), q = ctx.createGain(); q.gain.value = g; o.frequency.setValueAtTime(62 * f, c); o.frequency.exponentialRampToValueAtTime(98 * f, c + 1.3); o.frequency.exponentialRampToValueAtTime(70 * f, c + 4.4); o.connect(q); q.connect(a); o.start(c); o.stop(c + 5.5); last = o; }
  last.onended = () => low.disconnect();
}

// ------------------------------------------------------------ all of them
const SOON = 80; // s before one comes its body is fetched
export async function createDragons(o) {
  const { w, look = w.look, store = null, same = null, photo = () => false } = o, U = look.U, F = soft(U, U.skyLow, w.scene), found = [], list = [], line = [], pool = new Map(), hue = GLOW.map(h => new THREE.Color(h)), frame = new THREE.Frustum(), PV = new THREE.Matrix4(), ball = new THREE.Sphere(), q = { x: 0, y: 0, z: 0 }, q2 = { x: 0, y: 0, z: 0 }, look_ = new THREE.Vector3();
  let T = 0, B = null, D = null, asked = 0, gone = false; const api = { list, acts: found, ahead: 0, update, dispose, get now() { return T; }, get ready() { return !!B; } }, clock = () => (same?.on ? same.now() : store?.now?.() ?? Date.now()) / 1000;
  T = clock();
  function fetch_() { // once, long before you see it. It does not come: the next one tries again
    asked = 1; shapes(look).then(S => { if (gone) { S.body.dispose(); S.map.dispose(); return; } B = bodies(S, look, w.scene); D = B.line.image.data; look.meet?.(); }, e => { asked = -1; console.warn('sky: no dragon', e?.message || e); });
  }
  // the line of a body: from the head back along the way it came. (ox, oz): it goes along with the lens for the greater part, as everything far away
  function lay(b, t, ox, oz) {
    const { act: a, body } = b, P = b.P, ds = body.long / (NP - 1); let v = a.v, s = t; place(a, body, s, q); P[0] = q.x; P[1] = q.y; P[2] = q.z;
    for (let i = 1; i < NP; i++) { const j = i * 3, x = P[j - 3], y = P[j - 2], z = P[j - 1]; let h = ds / v; for (let k = 0; k < 2; k++) { place(a, body, s - h, q); const d = hypot(q.x - x, q.y - y, q.z - z); if (abs(d - ds) < ds * 0.01) break; h *= clamp(ds / max(d, 1e-4), 0.3, 3); } place(a, body, s - h, q); s -= h; v = ds / h; P[j] = q.x; P[j + 1] = q.y; P[j + 2] = q.z; }
    place(a, body, t + 0.9, q2); const fx = q2.x - P[0], fy = q2.y - P[1], fz = q2.z - P[2], l = hypot(fx, fy, fz) || 1; b.F.set(fx / l, fy / l, fz / l); for (let i = 0; i < NP; i++) { P[i * 3] += ox; P[i * 3 + 2] += oz; }
  }
  function write(b, row) { // into the picture: places, and which way its back is (it leans into a turn)
    const P = b.P, ds2 = (b.body.long / (NP - 1)) ** 2, w0 = row * 2 * WIDE * 4, w1 = w0 + WIDE * 4;
    for (let i = 0; i < NP; i++) { const j = i * 3, k = clamp(i, 1, NP - 2) * 3, e = 42; let x = (P[k - 3] - 2 * P[k] + P[k + 3]) / ds2 * e, z = (P[k - 1] - 2 * P[k + 2] + P[k + 5]) / ds2 * e; const m = hypot(x, z); if (m > 0.8) { x *= 0.8 / m; z *= 0.8 / m; } const l = hypot(x, 1, z), n = i * 4; D[w0 + n] = P[j]; D[w0 + n + 1] = P[j + 1]; D[w0 + n + 2] = P[j + 2]; D[w1 + n] = x / l; D[w1 + n + 1] = 1 / l; D[w1 + n + 2] = z / l; }
    const n = NP * 4; D[w0 + n] = b.H.x; D[w0 + n + 1] = b.H.y; D[w0 + n + 2] = b.H.z; D[w1 + n] = D[w1] * 0.6; D[w1 + n + 1] = D[w1 + 1]; D[w1 + n + 2] = D[w1 + 2] * 0.6;
  }
  function update(dt, cam = w.camera) {
    const real = clock(); if (abs(real - T) > 3) T = real; else T += dt + clamp(real - T - dt, -dt * 0.2, dt * 0.2); // the clock of the server, without its little jumps
    const now = T + api.ahead, shot = !!photo(), e = cam.position, night = U.night.value; acts(now * 1000, found, SOON); if (found.length && asked < 1) fetch_(); else if (!found.length && asked < 0) asked = 0;
    list.length = 0; F.clear(); cam.updateMatrixWorld(); if (found.length && B) { frame.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); cam.getWorldDirection(look_); B.u.dot_.value = 2 * Math.tan(cam.fov * PI / 360) / (w.renderer.domElement.height || 1688); }
    let best = null, near = 0.97;
    if (B) for (const a of found) for (const body of a.bodies) {
      const key = a.key + body.i, t = now - a.t0; if (t < 0) continue; let b = pool.get(key); if (!b) pool.set(key, b = { key, act: a, body, P: new Float32Array(NP * 3), F: new THREE.Vector3(), H: new THREE.Vector3(0, 0, 1), show: t < 3 ? 1 : 0, eye: 0, look: 0 }); b.seen = now; b.show = min(1, b.show + dt / 5); lay(b, t, e.x * 0.8, e.z * 0.8); list.push(b); // who comes in halfway sees it come out of the haze
      const P = b.P, m = (NP >> 1) * 3; ball.center.set(P[m], P[m + 1], P[m + 2]); ball.radius = body.long * 0.56 + 14; b.in = frame.intersectsSphere(ball);
      const dx = P[0] - e.x, dy = P[1] - e.y, dz = P[2] - e.z, dd = hypot(dx, dy, dz), c = (dx * look_.x + dy * look_.y + dz * look_.z) / dd; b.d = b.head = dd; if (shot && c > near && P[1] > SEA + 6) { near = c; best = b; }
      // where it goes into the clouds and comes out: the clouds move with it
      if (b.in) for (let i = 1; i < NP; i++) { const j = i * 3, y0 = P[j - 2] - SEA - 5, y1 = P[j + 1] - SEA - 5; if ((y0 > 0) === (y1 > 0)) continue; const k = y0 / (y0 - y1), x = mix(P[j - 3], P[j], k), z = mix(P[j - 1], P[j + 2], k), g = body.long / LONG * (i > NP * 0.8 ? 0.6 : 1); for (let n = 0; n < 3; n++) F.cloud(x + (n - 1) * g * 2.6 * cos(now * 0.1 + n), SEA + 1 + g * (n === 1 ? 1.4 : 0.3), z + (n - 1) * g * 2.2, g * (5.5 + n % 2 * 2), (a.seed + n * 0.37 + i * 0.01) % 1, 0.85 * smooth(min(i, NP - i), 0, 3)); }
    }
    const ex = cam.matrixWorld.elements; for (const c of cranes(now * 1000, line)) { const v = c.dx * ex[0] + c.dz * ex[2]; F.crane(c.x, c.y, c.z, 4.6, sin(c.beat) * 0.85 + 0.15, (v < 0 ? -1 : 1) / max(0.4, abs(v)), c.show); }
    for (const [k, b] of pool) if (b.seen !== now) pool.delete(k);
    let row = 0; for (const b of list) {
      // the photo camera rests on it for a while: it turns its head and looks at you
      const on = b === best; b.look = clamp(b.look + (on ? dt : -dt * 0.8), 0, 9); const to = on && b.look > 1 ? 1 : 0; b.eye += clamp(to - b.eye, -dt * 0.7, dt * 0.55); if (on && b.look > 1 && !b.met) { b.met = true; const tap = o.audio?.tap; if (tap) sing(tap, 0.4); }
      b.H.copy(b.F); const k = b.eye * b.eye * (3 - 2 * b.eye); if (k > 0.001) { const P = b.P, x = e.x - P[0], y = e.y - P[1], z = e.z - P[2], l = hypot(x, y, z), c = (x * b.F.x + y * b.F.y + z * b.F.z) / l, m = k * smooth(c, -0.99, -0.5) * 0.92; b.H.set(mix(b.F.x, x / l, m), mix(b.F.y, y / l, m), mix(b.F.z, z / l, m)).normalize(); }
      if (!b.in || row >= MOST) continue;
      if (night > 0.3 && b.P[1] > SEA) for (let i = 0; i < 40; i += 9) F.light(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2], b.body.long * (0.15 - i * 0.0016), hue[b.body.kind], 0.12 * night * b.show);
      write(b, row); const g = B.mesh.geometry, i = row++ * 4, A = g.attributes.iA.array, I = g.attributes.iB.array; A[i] = row - 1; A[i + 1] = b.body.long / LONG * 1.65; // far away it is a little stouter, or it becomes a thread
      A[i + 2] = b.body.kind; A[i + 3] = b.show; I[i] = 1; I[i + 1] = 1; I[i + 2] = now % 3600;
    }
    if (B) { const g = B.mesh.geometry; g.instanceCount = row; B.mesh.visible = row > 0; if (row) g.attributes.iA.needsUpdate = g.attributes.iB.needsUpdate = B.line.needsUpdate = true; } F.done();
  }
  function dispose() { gone = true; B?.dispose(); F.dispose(); pool.clear(); list.length = 0; }
  return api;
}
