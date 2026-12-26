// The storm dragon of 58: a head with a jaw that opens and one long body with legs, blades and a plume, bent along the way its head has gone.
// Black cloud, and lightning that jumps from line to line over it. Two things to draw; the shape (assets/spell/wyrm.pack, art/sky/thunder_wyrm.py) is only
// fetched by who carries the spell and lies ready, unseen, before the first cast.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, smooth } from './spell_kit.js';
const { sin, cos, PI, min, max, exp } = Math, V = (...a) => new T.Vector3(...a), N = 34, Q = 8192;
export const PACK = new URL('../assets/spell/wyrm.pack', import.meta.url).href;
// Whatever is far away it still stands before: hills, trees and the roof of a cave lie behind it, you and what fights beside you in front of it.
const DEPTH = `uniform float near_; vec4 seen(vec3 w) { vec4 v = viewMatrix * vec4(w, 1.), p = projectionMatrix * v; float d = -v.z; if (d > near_) { float q = near_ + (d - near_) * .015; p.z = (projectionMatrix[2][2] * -q + projectionMatrix[3][2]) / q * p.w; } return p; }`;
const vertexShader = `
uniform vec3 P[${N}], U[${N}]; uniform float thick, jaw; uniform mat4 place; attribute vec4 color; varying vec2 vU; varying vec4 vC; varying vec3 vN, vP; varying float vA; ${DEPTH}
void main(){
  vec3 o = position / ${Q}.; vC = color; vU = uv; vec3 w;
  #ifdef HEAD
    float a = jaw * color.g, z = o.z - .02, y = o.y + .2; if (color.g > .5) { o.y = y * cos(a) - z * sin(a) - .2; o.z = y * sin(a) + z * cos(a) + .02; }
    w = (place * vec4(o, 1.)).xyz; vN = normalize(mat3(place) * normal); vA = o.z; vP = w;
  #else
    float f = clamp(uv.x, 0., 1.) * ${(N - 1).toFixed(1)}; int i = int(min(floor(f), ${(N - 2).toFixed(1)})); float t = f - float(i);
    vec3 b = P[i], c = P[i + 1], a = i > 0 ? P[i - 1] : 2. * b - c, d = i < ${N - 2} ? P[i + 2] : 2. * c - b;
    vec3 m = .5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - d) * t * t + (3. * b - a - 3. * c + d) * t * t * t);
    vec3 e = normalize(a - c + (b - d) * t + (c - a + b - d) * .0001), up = normalize(mix(U[i], U[i + 1], t)), s = normalize(cross(up, e)); up = cross(e, s);
    w = m + (s * o.x + up * o.y) * thick; vN = normalize(s * normal.x + up * normal.y); vA = uv.x; vP = w;
  #endif
  gl_Position = seen(w); }`;
const fragmentShader = `
uniform float k, lit, eyes, time, beat, hot; varying vec2 vU; varying vec4 vC; varying vec3 vN, vP; varying float vA;
float h(float n){ return fract(sin(n * 91.7 + 3.1) * 4375.85); }
float jag(float x, float s){ float i = floor(x), f = fract(x); return mix(h(i + s), h(i + 1. + s), f) - .5; }          // a line that breaks, other breaks at every beat
float line(float d, float w){ d = abs(d); return smoothstep(w, w * .25, d) + .33 * smoothstep(w * 5., 0., d); }
void main(){
  vec3 v = normalize(cameraPosition - vP); float rim = pow(1. - abs(dot(normalize(vN), v)), 2.2), s = floor(beat) * 7.3, L = 0., own = step(.5, vC.a), horn = step(.3, vC.b) * step(vC.b, .7), eye = step(.7, vC.b);
  #ifdef HEAD
    float c = abs(vU.x * 2. - 1.); // 1 on top, 0 below
    if (own < .5 && horn < .5) { float z = vA * 5.; L = line(c - (.93 + .05 * jag(z * 1.3, s)), .035) + line(c - (.62 + .16 * jag(z, s + 5.)), .03) * step(.35, h(floor(z) + s)) + .8 * line(fract(vA * 2.2 + .25 * c + .2 * jag(c * 9., s)) - .5, .045) * step(.45, h(floor(vA * 2.2) + s)) * step(.35, c); }
    else L = line(vU.x - .5 - .22 * jag(vA * 6., s), .09) * (.35 + vC.r) + vC.r * vC.r * .7;
  #else
    float a = min(vU.y, 1. - vU.y) * 2.; // 0 on the back, 1 on the belly
    if (own < .5) { float row = vA * 62., r = floor(row); L = line(a - .05 - .07 * abs(jag(vA * 190., s)), .035) * 1.2 + line(a - (.52 + .12 * jag(vA * 150., s + 9.)), .022) * step(.5, h(floor(vA * 24.) + s)) + line(fract(row) - .5 - .28 * (a - .5) - .3 * jag(a * 7., s + r), .06) * step(.42, h(r + s)) * smoothstep(1., .75, a); }
    else L = vC.r * vC.r * .9 + line(vU.y - .3 - .2 * jag(vA * 260., s), .05) * .6;
  #endif
  float run = pow(.5 + .5 * sin(vA * 17. - time * 11.), 5.); L *= lit * (.55 + .75 * run + hot * 1.4);
  float cloud = .5 + .5 * sin(vP.x * 1.9 + time * 1.3) * sin(vP.y * 2.3 - time) * sin(vP.z * 1.7 + time * .7);
  vec3 body = mix(vec3(.0015, .003, .008), vec3(.006, .014, .036), cloud) + rim * rim * vec3(.012, .06, .19) * (.2 + lit) + horn * vec3(.02, .045, .08) * lit;
  vec3 col = body + L * vec3(.18, .62, 1.25) + L * L * vec3(.35, .42, .45) + hot * vec3(.012, .04, .085);
  float al = k * mix(1., .72 + .28 * cloud, rim); 
  if (eye > .5) { col = mix(vec3(1.5, .03, .02), vec3(1.9, .62, .3), smoothstep(.42, .1, abs(vU.x - .5 + .0))); col *= eyes; al = eyes; }
  gl_FragColor = vec4(min(col, 1.), 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * al, al);
}`;
export function createWyrm(kit) {
  const own = { place: { value: new T.Matrix4() }, P: { value: Array.from({ length: N }, () => V()) }, U: { value: Array.from({ length: N }, () => V(0, 1, 0)) } }; for (const n of ['k', 'lit', 'eyes', 'time', 'beat', 'hot', 'thick', 'jaw', 'near_']) own[n] = { value: 0 };
  const mat = more => new T.ShaderMaterial({ uniforms: own, defines: more, vertexShader, fragmentShader, transparent: true, side: T.DoubleSide, depthWrite: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  const way = [], a = V(), b = V(), c = V(), side = V(), up = V(), Y = V(0, 1, 0), M = new T.Matrix4(), hair = Array.from({ length: 10 }, () => V()); let list = null, asked = null, dead = false;
  const D = { at: V(), look: V(0, 0, 1), size: 2, thick: 1.15, long: 44, jaw: 0, k: 0, lit: 0, eyes: 0, hot: 0, near: 8, age: 0, get ready() { return !!list; }, get meshes() { return list; },
    load(get) { return asked ||= Promise.resolve(get ? get(PACK) : import('../look.js').then(m => m.loadPack(PACK))).then(g => {
      if (dead) return; const got = {}; g.scene.traverse(o => { if (o.isMesh) got[o.name] = o.geometry; });
      list = ['head', 'body'].map(n => { const m = new T.Mesh(got[n], mat(n === 'head' ? { HEAD: 1 } : {})); m.name = 'spell-wyrm'; m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.userData.first = true; m.matrixAutoUpdate = false; kit.scene.add(m); return m; });
    }).catch(e => { asked = null; if (!dead) console.warn('the storm dragon did not come', e?.message || e); }); },
    // It hangs at `at` and its body lies behind it in the clouds; back: the way it came from (flat)
    begin(at, back) { D.at.copy(at); D.age = 0; way.length = 0; side.crossVectors(Y, back).normalize(); for (let s = 0; s <= D.long * 1.05; s += .5) way.push(V().copy(at).addScaledVector(back, s * .55).addScaledVector(side, 6.5 * sin(s * .17) * min(1, s / 9)).addScaledVector(Y, 2.2 * sin(s * .23 + .4) + s * .12 - .85)); },
    go(to, k) { D.at.lerp(to, k); },
    step(dt) {
      if (!way.length) return D.hide(); D.age += dt; const t = D.age;
      if (D.at.distanceTo(way[0]) > .45) { way.unshift(V().copy(D.at)); if (way.length > 260) way.length = 260; }
      // so many places on its way, with a wave that runs through it
      const S = D.long / (N - 1), P = own.P.value, W = own.U.value; let i = 0, left = 0, n = 0; a.copy(D.at); let seg = a.distanceTo(way[0]);
      for (; i < N; i++) { const want = S * i; while (left + seg < want && n + 1 < way.length) { left += seg; a.copy(way[n++]); seg = a.distanceTo(way[n]); } P[i].copy(a).lerp(way[n], seg > 1e-5 ? clamp((want - left) / seg) : 0); }
      for (i = N - 1; i >= 0; i--) { const u = i / (N - 1); c.subVectors(P[max(0, i - 1)], P[min(N - 1, i + 1)]).normalize(); side.crossVectors(Y, c); if (side.lengthSq() < 1e-3) side.set(1, 0, 0); side.normalize(); up.crossVectors(c, side); W[i].copy(up).addScaledVector(side, .35 * sin(u * 9 - t * 2)).normalize(); const f = min(1, u * 6); b.copy(side).multiplyScalar(1.1 * f * sin(u * 15 - t * 5)).addScaledVector(up, .8 * f * cos(u * 12 - t * 4.2)); hair[0].copy(b); P[i].add(hair[0]); }
      own.k.value = D.k; own.lit.value = D.lit; own.eyes.value = D.eyes; own.hot.value = D.hot; own.time.value = t; own.beat.value = t * (kit.reduced ? 5 : 13); own.thick.value = D.thick; own.jaw.value = D.jaw; own.near_.value = D.near;
      side.crossVectors(Y, D.look); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); up.crossVectors(D.look, side); M.makeBasis(side, up, D.look).scale(c.setScalar(D.size)).setPosition(D.at); own.place.value.copy(M);
      if (list) for (const m of list) m.visible = D.k > .01 || D.eyes > .01;
      if (D.eyes > .02) for (const m of [-1, 1]) { a.set(m * .66, .31, .56).applyMatrix4(M); b.copy(kit.camera.position).sub(a).normalize(); a.addScaledVector(b, .5); lamp(a, D.eyes, D.size); }
      if (D.lit > .05) for (const m of [-1, 1]) for (const w of [0, 1]) { a.set(m * (w ? .5 : .38), w ? .0 : .16, w ? .9 : 1.75).applyMatrix4(M); // four whiskers, themselves lightning
        for (let j = 0; j < 10; j++) { const u = j / 9; hair[j].copy(a).addScaledVector(side, m * D.size * (w ? .9 : 1.5) * sin(u * 2.1) + .16 * D.size * u * sin(t * 6 + j * 1.7)).addScaledVector(up, D.size * (.5 * sin(u * 4.2 - t * 5 + w) * u + (j % 2 ? .06 : -.06))).addScaledVector(D.look, -D.size * u * u * (w ? 1.6 : 2.6)); }
        whisk(hair, D.lit * D.k, D.size); }
    },
    hide() { D.k = D.lit = D.eyes = D.hot = 0; if (list) for (const m of list) m.visible = false; }, clear() { way.length = 0; D.hide(); },
    dispose() { dead = true; if (list) for (const m of list) { m.removeFromParent(); m.material.dispose(); } list = null; } };
  // what glows is drawn by the batch of the spells; it has to lie as near as the dragon seems to, or a roof would hide it
  const pull = (p, more = 0) => { const e = kit.camera.position, d = p.distanceTo(e); const n = D.near + more; if (d > n) p.sub(e).multiplyScalar(n / d).add(e); return d > n ? n / d : 1; };
  function lamp(p, k, s) { const f = pull(p); kit.style(0xff1a10, 0xff7a4a, .4 * k, .85).board('glow', p, 1.15 * s * f, .8 * s * f); kit.style(0xff2010, 0xffd0a0, .6 * k, .9).board('streak', p, .07 * s * f, .85 * s * f, PI / 2); }
  function whisk(l, k, s) { let f = 1; for (const p of l) f = pull(p); kit.style(0x1c6cff, 0xbfeaff, .9 * k, .7).ribbon('line', l, 10, u => .17 * s * f * (1 - .8 * u), u => 1 - .6 * u); }
  D.pull = pull; return D;
}
