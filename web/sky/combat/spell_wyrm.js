// The storm dragon of 58: a head with a jaw that opens and one long body with legs, blades and a plume, bent along the way its head has gone.
// Black cloud, and lightning that jumps from line to line over it. Two things to draw; the shapes and the skin (assets/spell/wyrm.pack + .webp, art/sky/thunder_wyrm.py) is only
// fetched by who carries the spell and lies ready, unseen, before the first cast.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, smooth } from './spell_kit.js';
export const NOSE = 1.35; // from the middle of its head to its nose, in sizes
const { sin, cos, PI, min, max, exp } = Math, V = (...a) => new T.Vector3(...a), N = 34, Q = 8192;
export const PACK = new URL('../assets/spell/wyrm.pack', import.meta.url).href, SKIN = PACK.replace('.pack', '.webp');
// Whatever is far away it still stands before: hills, trees and the roof of a cave lie behind it, you and what fights beside you in front of it.
const DEPTH = `uniform float near_; vec4 seen(vec3 w) { vec4 v = viewMatrix * vec4(w, 1.), p = projectionMatrix * v; float d = -v.z; if (d > near_) { float q = near_ + (d - near_) * .015; p.z = (projectionMatrix[2][2] * -q + projectionMatrix[3][2]) / q * p.w; } return p; }`;
const vertexShader = `
uniform vec3 P[${N}], U[${N}]; uniform float thick, jaw; uniform mat4 place; attribute vec4 color; varying vec2 vU; varying vec4 vC; varying vec3 vN, vP, vO; varying float vA; ${DEPTH}
void main(){
  vec3 o = position / ${Q}.; vC = color; vU = uv; vec3 w;
  #ifdef HEAD
    float a = (jaw * .85 - .4) * color.g, z = o.z - .3, y = o.y; o.y = y * cos(a) - z * sin(a); o.z = y * sin(a) + z * cos(a) + .3; // the model has its mouth half open
    w = (place * vec4(o, 1.)).xyz; vN = normalize(mat3(place) * normal); vA = o.z; vO = o; vP = w;
  #else
    float f = clamp(uv.x, 0., 1.) * ${(N - 1).toFixed(1)}; int i = int(min(floor(f), ${(N - 2).toFixed(1)})); float t = f - float(i);
    vec3 b = P[i], c = P[i + 1], a = i > 0 ? P[i - 1] : 2. * b - c, d = i < ${N - 2} ? P[i + 2] : 2. * c - b;
    vec3 m = .5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - d) * t * t + (3. * b - a - 3. * c + d) * t * t * t);
    vec3 e = normalize(a - c + (b - d) * t + (c - a + b - d) * .0001), up = normalize(mix(U[i], U[i + 1], t)), s = normalize(cross(up, e)); up = cross(e, s);
    w = m + (s * o.x + up * o.y) * thick; vN = normalize(s * normal.x + up * normal.y); vA = uv.x; vP = w;
  #endif
  gl_Position = seen(w); }`;
const fragmentShader = `
uniform float k, lit, eyes, time, beat, hot, floor_; uniform sampler2D skin; varying vec2 vU; varying vec4 vC; varying vec3 vN, vP, vO; varying float vA;
float h(float n){ return fract(sin(n * 91.7 + 3.1) * 4375.85); }
float jag(float x, float s){ float i = floor(x), f = fract(x); return mix(h(i + s), h(i + 1. + s), f) - .5; }          // a line that breaks, other breaks at every beat
float line(float d, float w){ d = abs(d); return smoothstep(w, w * .25, d) + .33 * smoothstep(w * 5., 0., d); }
void main(){
  if (vP.y < floor_) discard; // what has gone into the ground
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN); if (dot(n, v) < 0.) n = -n; float rim = pow(1. - dot(n, v), 2.6), s = floor(beat) * 7.3, L = 0., red = 0., edge = 1.; vec3 body;
  float top = .5 + .5 * n.y, cloud = .5 + .5 * sin(vP.x * 1.9 + time * 1.3) * sin(vP.y * 2.3 - time) * sin(vP.z * 1.7 + time * .7);
  #ifdef HEAD
    vec4 q = texture2D(skin, vU); red = smoothstep(.45, .8, q.r - q.g * 1.4) * step(vO.y, .55); float horn = smoothstep(.02, .2, vC.r);
    body = q.rgb * (.16 + .5 * top * top + .3 * lit) * mix(vec3(.62, .82, 1.25), vec3(.55, .85, 1.2), horn);
    L = max(0., q.a * 2. - 1.) * 1.3 + horn * (.12 + .75 * vC.r * vC.r) + line(vO.y - .55 * vO.z - .5 - .5 * jag(vO.x * 4. + vO.z * 3., s), .03) * step(.4, h(s + floor(vO.x * 2.))) * (1. - horn) * step(vO.z, .5) * .8;
    L += horn * line(abs(vO.x) - .35 - .36 * vO.y - .22 * jag(vO.y * 5., s), .05);
    float run = pow(.5 + .5 * sin(vO.y * 3. + vO.z * 2. - time * 11.), 4.);
  #else
    float a = min(vU.y, 1. - vU.y) * 2., own = step(.5, vC.a), horn = step(.3, vC.b); // a: 0 on the back, 1 on the belly
    vec2 c = vec2(vA * 150., a * 6.5); c.x += .5 * mod(floor(c.y), 2.); c = fract(c) - vec2(.5, .3); float scale = smoothstep(.62, .3, length(c * vec2(1., .8)));
    body = mix(vec3(.004, .007, .016), vec3(.02, .032, .07), top * top * (.35 + .65 * scale) * (.6 + .4 * cloud)) * (1. + lit) + horn * vec3(.05, .08, .12);
    if (own < .5) { float row = vA * 62., r = floor(row); L = line(a - .05 - .07 * abs(jag(vA * 190., s)), .035) * 1.2 + line(a - (.52 + .12 * jag(vA * 150., s + 9.)), .022) * step(.5, h(floor(vA * 24.) + s)) + .8 * line(fract(row) - .5 - .28 * (a - .5) - .3 * jag(a * 7., s + r), .06) * step(.62, h(r + s)) * smoothstep(1., .75, a) * smoothstep(.0, .06, vA); }
    else { edge = .3; L = vC.r * vC.r * vC.r * .7 + line(vU.y - .3 - .2 * jag(vA * 260., s), .04) * .5 * smoothstep(.0, .06, vA); }
    float run = pow(.5 + .5 * sin(vA * 17. - time * 11.), 5.);
  #endif
  L *= lit * (.55 + .75 * run + hot * 1.2);
  vec3 col = body + rim * vec3(.008, .042, .14) * (.25 + .6 * lit) * edge + L * vec3(.18, .62, 1.25) + L * L * vec3(.35, .42, .45) + hot * vec3(.012, .04, .085); float al = clamp(k * 2.2, 0., 1.); col *= k * k; // out of the black, not through glass
  if (red > .01) { col = mix(col, vec3(1.6, .05, .02) + red * red * vec3(.2, .35, .16), red) ; al = max(al * mix(1., eyes, red), red * eyes); }
  gl_FragColor = vec4(min(col, 1.), 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * al, al);
}`;
export function createWyrm(kit) {
  const own = { place: { value: new T.Matrix4() }, P: { value: Array.from({ length: N }, () => V()) }, U: { value: Array.from({ length: N }, () => V(0, 1, 0)) } }; own.skin = { value: null }; for (const n of ['k', 'lit', 'eyes', 'time', 'beat', 'hot', 'thick', 'jaw', 'near_']) own[n] = { value: 0 }; own.floor_ = { value: -1e5 };
  const mat = more => new T.ShaderMaterial({ uniforms: own, defines: more, vertexShader, fragmentShader, transparent: true, side: T.DoubleSide, depthWrite: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  const way = [], a = V(), b = V(), c = V(), side = V(), up = V(), Y = V(0, 1, 0), M = new T.Matrix4(), hair = Array.from({ length: 10 }, () => V()); let list = null, asked = null, dead = false;
  const p0 = V(), p1 = V(), p2 = V(), dir = V(0, -1, 0); let gone = 0;
  const neck = V(), down = V(), D = { wave: 1, at: V(), look: V(0, 0, 1), size: 2, thick: 1.15, long: 44, jaw: 0, k: 0, lit: 0, eyes: 0, hot: 0, near: 8, age: 0, get ready() { return !!list; }, get meshes() { return list; },
    load() { return asked ||= Promise.all([import('../look.js').then(m => m.loadPack(PACK)), new T.TextureLoader().loadAsync(SKIN)]).then(([g, skin]) => {
      if (dead) { skin.dispose(); return; } skin.flipY = false; skin.colorSpace = T.SRGBColorSpace; own.skin.value = skin; const got = {}; g.scene.traverse(o => { if (o.isMesh) got[o.name] = o.geometry; });
      list = ['head', 'body'].map(n => { const m = new T.Mesh(got[n], mat(n === 'head' ? { HEAD: 1 } : {})); m.name = 'spell-wyrm'; m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.userData.first = true; m.matrixAutoUpdate = false; kit.scene.add(m); return m; });
    }).catch(e => { asked = null; if (!dead) console.warn('the storm dragon did not come', e?.message || e); }); },
    // It hangs at `at` and its body lies behind it in the clouds; back: the way it came from (flat)
    begin(at, back) { D.at.copy(at); D.age = 0; D.wave = 1; own.floor_.value = -1e5; gone = 0; way.length = 0; side.crossVectors(Y, back).normalize(); for (let s = 0; s <= D.long * 1.05; s += .5) way.push(V().copy(at).addScaledVector(back, s * .55).addScaledVector(side, 6.5 * sin(s * .17) * min(1, s / 9)).addScaledVector(Y, 2.2 * sin(s * .23 + .4) + s * .12 - .85)); },
    go(to, k) { D.at.lerp(to, k); },
    // For a film that is only a function of time (finale_wyrm.js): path(d, out): where its body lies, d metres behind its head; age: its own clock; floor: the ground it goes into. Then step(0).
    lay(path, look, age, floor = -1e5) { path(0, D.at); D.look.copy(look); D.age = age; own.floor_.value = D.floor = floor; const n = Math.ceil(D.long * 1.05 / .5); while (way.length < n) way.push(V()); way.length = n; for (let i = 0; i < n; i++) path(i * .5, way[i]); },
    // THE RAM. aim(): from where it hangs now. fall(u, hit): u 0..1 along a bow that ends steep, faster and faster, its nose on `hit` (which may still move) at 1.
    // sink(dt): its head is under, the rest of it follows through the same hole; true: all of it is in. flee(dt): called off in the air, so up and away; true: out of sight.
    aim() { p0.copy(D.at); gone = 0; },
    fall(u, hit) {
      const f = .22 * u + .78 * u * u; dir.subVectors(hit, p0).setY(0); const flat = dir.length() || 1, high = max(1, p0.y - hit.y); dir.multiplyScalar(min(.8 * high, .6 * flat) / flat).setY(-high).normalize(); p2.copy(hit).addScaledVector(dir, -NOSE * D.size); p1.copy(p2).addScaledVector(dir, -.4 * high);
      const g = 1 - f; D.at.copy(p0).multiplyScalar(g * g).addScaledVector(p1, 2 * g * f).addScaledVector(p2, f * f); c.subVectors(p1, p0).multiplyScalar(g).addScaledVector(b.subVectors(p2, p1), f).normalize(); D.look.lerp(c, smooth(u * 2.6)).normalize(); if (u >= 1) D.look.copy(dir); D.wave = 1 - .8 * smooth(u * 1.6);
    },
    sink(dt, speed) { own.floor_.value = D.floor; D.wave = .2; D.look.copy(dir); const l = speed * dt; gone += l; D.at.addScaledVector(dir, l); return gone > D.long + 2 * D.size; },
    flee(dt) { if (!gone) { dir.copy(D.look).setY(0).normalize().multiplyScalar(.5).setY(1).normalize(); } const v = 14 + 95 * smooth(gone / 45); gone += v * dt + .001; D.look.lerp(dir, 1 - exp(-9 * dt)).normalize(); D.at.addScaledVector(D.look, v * dt); return gone > D.long + 60; },
    step(dt) {
      if (!way.length) return D.hide(); D.age += dt; const t = D.age;
      if (D.at.distanceTo(way[0]) > .45) { way.unshift(V().copy(D.at)); if (way.length > 260) way.length = 260; }
      side.crossVectors(Y, D.look); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); up.crossVectors(D.look, side); M.makeBasis(side, up, D.look).scale(c.setScalar(D.size)).setPosition(D.at); own.place.value.copy(M);
      neck.set(.2, -.8, -.6).applyMatrix4(M); down.set(-.02, -.88, -.45).applyMatrix4(M).sub(D.at).normalize(); // the body begins in the neck and bends from there into its way
      // so many places on its way, with a wave that runs through it
      const S = D.long / (N - 1), P = own.P.value, W = own.U.value; let i = 0, left = 0, n = 0; a.copy(D.at); let seg = a.distanceTo(way[0]);
      for (; i < N; i++) { const want = S * i; while (left + seg < want && n + 1 < way.length) { left += seg; a.copy(way[n++]); seg = a.distanceTo(way[n]); } P[i].copy(a).lerp(way[n], seg > 1e-5 ? clamp((want - left) / seg) : 0); }
      for (i = N - 1; i >= 0; i--) { const u = i / (N - 1); c.subVectors(P[max(0, i - 1)], P[min(N - 1, i + 1)]).normalize(); side.crossVectors(Y, c); if (side.lengthSq() < 1e-3) side.set(1, 0, 0); side.normalize(); up.crossVectors(c, side); W[i].copy(up).addScaledVector(side, .35 * sin(u * 9 - t * 2)).normalize(); const f = min(1, u * 6); b.copy(side).multiplyScalar(1.1 * D.wave * f * sin(u * 15 - t * 5)).addScaledVector(up, .8 * D.wave * f * cos(u * 12 - t * 4.2)); hair[0].copy(b); P[i].add(hair[0]); const f2 = smooth(S * i / (3.6 * D.size)); if (f2 < 1) P[i].lerp(a.copy(neck).addScaledVector(down, S * i), 1 - f2); }
      own.k.value = D.k; own.lit.value = D.lit; own.eyes.value = D.eyes; own.hot.value = D.hot; own.time.value = t; side.crossVectors(Y, D.look).normalize(); up.crossVectors(D.look, side); own.beat.value = t * (kit.reduced ? 5 : 13); own.thick.value = D.thick; own.jaw.value = D.jaw; own.near_.value = D.near;
            if (list) for (const m of list) m.visible = D.k > .01 || D.eyes > .01; if (D.at.y < own.floor_.value) return; // its head is under: no eyes, no whiskers
      if (D.eyes > .02) for (const m of [-1, 1]) { a.set(m * .27, .23, .7).applyMatrix4(M); b.copy(kit.camera.position).sub(a).normalize(); a.addScaledVector(b, .5); lamp(a, D.eyes, D.size); }
      if (D.lit > .05) for (const m of [-1, 1]) for (const w of [0, 1]) { a.set(m * (w ? .5 : .2), w ? .05 : -.12, w ? .75 : 1.42).applyMatrix4(M); // four whiskers, themselves lightning
        for (let j = 0; j < 10; j++) { const u = j / 9; hair[j].copy(a).addScaledVector(side, m * D.size * (w ? .7 : 1.1) * sin(u * 2.1) + .16 * D.size * u * sin(t * 6 + j * 1.7)).addScaledVector(up, D.size * (.5 * sin(u * 4.2 - t * 5 + w) * u + (j % 2 ? .06 : -.06))).addScaledVector(D.look, -D.size * u * u * (w ? 1.1 : 1.8)); }
        whisk(hair, D.lit * D.k, D.size); }
    },
    hide() { D.k = D.lit = D.eyes = D.hot = 0; if (list) for (const m of list) m.visible = false; }, clear() { way.length = 0; D.hide(); },
    dispose() { dead = true; if (list) for (const m of list) { m.removeFromParent(); m.material.dispose(); } own.skin.value?.dispose(); list = null; } };
  // what glows is drawn by the batch of the spells; it has to lie as near as the dragon seems to, or a roof would hide it
  const pull = (p, more = 0) => { const e = kit.camera.position, d = p.distanceTo(e); const n = D.near + more; if (d > n) p.sub(e).multiplyScalar(n / d).add(e); return d > n ? n / d : 1; };
  function lamp(p, k, s) { const f = pull(p); kit.style(0xff1a10, 0xff7a4a, .4 * k, .85).board('glow', p, .62 * s * f, .42 * s * f); kit.style(0xff2010, 0xffd0a0, .6 * k, .9).board('streak', p, .04 * s * f, .5 * s * f, PI / 2); }
  function whisk(l, k, s) { let f = 1; for (const p of l) f = pull(p); kit.style(0x1c6cff, 0xbfeaff, .9 * k, .7).ribbon('line', l, 10, u => .09 * s * f * (1 - .8 * u), u => 1 - .6 * u); }
  D.pull = pull; return D;
}
