// The dragon of 48: a long body of sea light on the way its head has gone, fins on its back, a head with a jaw that opens, horns and whiskers.
// One skin for the body, made anew every picture from 40 rings, and one fixed shape for the head: two things to draw, no file to load.
import { paint } from './own_paint.js';
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, smooth, mix } from './spell_kit.js';
const { sin, cos, PI, min, max, exp, abs } = Math, TAU = PI * 2, V = (...a) => new T.Vector3(...a);
const RINGS = 40, SIDES = 9, LONG = 9.4, STEP = .14;
const vertexShader = `
attribute float along; varying vec3 vN; varying vec3 vP; varying vec2 vU;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vU = vec2(along, uv.y); gl_Position = projectionMatrix * viewMatrix * w; }`;
const fragmentShader = `
uniform float k, time; varying vec3 vN; varying vec3 vP; varying vec2 vU;
void main(){
  vec3 v = normalize(cameraPosition - vP); float rim = pow(1. - abs(dot(normalize(vN), v)), 1.7);
  float row = vU.x * 46., s = fract(row), c = abs(fract(vU.y * 5. + .5 * floor(row)) - .5) * 2.;   // scales: arcs, every other row half a scale on
  float scale = vU.x < 0. ? 0. : smoothstep(.16, .0, abs(s - (.25 + .6 * (1. - c * c)))) * .75;
  float run = pow(.5 + .5 * sin(vU.x * 21. + time * 9.), 6.);
  vec3 deep = vec3(.0, .10, .34), sea = vec3(.02, .42, .78), foam = vec3(.82, 1., 1.);
  vec3 col = mix(deep, sea, clamp(rim * 1.2 + run * .5, 0., 1.)); col = mix(col, foam, clamp(rim * rim * .7 + scale * .42 + run * .2, 0., 1.));
  float tail = vU.x < 0. ? 1. : smoothstep(1., .72, vU.x);
  float a = k * tail * clamp(.68 + .3 * rim + scale * .3, 0., 1.);
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * .9);
}`;
// a closed form through rings [z, y, half width, half height]
function loft(rings, n, put) {
  const P = [], I = []; for (const [z, y, w, h] of rings) for (let j = 0; j < n; j++) { const t = j / n * TAU; P.push(put(V(sin(t) * w, y + cos(t) * h, z))); }
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  return [P, I];
}
function head(open) { // looks along +z, the neck at 0
  const all = [[], []], add = ([P, I]) => { const o = all[0].length; all[0].push(...P); all[1].push(...I.map(i => i + o)); }, same = p => p;
  add(loft([[-.5, .02, .3, .3], [-.1, .1, .43, .39], [.2, .14, .4, .34], [.48, .05, .27, .2], [.86, .02, .24, .15], [1.08, .06, .22, .15], [1.2, .02, .1, .07]], 10, same));
  const jaw = p => { const y = p.y + .02, z = p.z - .05; p.y = y * cos(open) - z * sin(open) - .16; p.z = y * sin(open) + z * cos(open) + .05; return p; };
  add(loft([[.05, 0, .28, .12], [.5, -.02, .21, .08], [.92, 0, .17, .07], [1.05, .03, .06, .03]], 8, jaw));
  for (const s of [-1, 1]) {
    add(loft([[0, 0, .075, .075], [.35, 0, .06, .06], [.75, 0, .04, .04], [1.15, 0, .008, .008]], 5, p => { const u = p.z; return V(s * (.2 + u * .28) + p.x, .4 + u * .42 - u * u * .16 + p.y, -.05 - u * .95); })); // horns
    add(loft([[0, 0, .045, .045], [.3, 0, .006, .006]], 4, p => V(s * (.36 + p.z * .8) + p.x, .66 + p.z * .9 + p.y, -.55 - p.z * .3)));
    add(loft([[0, 0, .02, .16], [.4, 0, .02, .2], [.8, 0, .01, .02]], 4, p => V(s * (.36 + p.z * .55) + p.x, .05 + p.y - p.z * .05, -.05 - p.z * .8))); // fins behind the jaw
    for (let i = 0; i < 3; i++) add(loft([[0, 0, .03, .03], [.13, 0, .004, .004]], 4, p => V(s * (.2 - i * .015) + p.x, -.08 - p.z, .72 + i * .15 + p.y))); // teeth
    add(loft([[0, 0, .1, .05], [.24, .04, .02, .02]], 5, p => V(s * .27 + p.x * .6, .3 + p.y, .42 - p.z))); // brows
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(all[0].flatMap(p => [p.x, p.y, p.z]), 3)); g.setIndex(all[1]); g.computeVertexNormals();
  g.setAttribute('uv', new T.Float32BufferAttribute(all[0].flatMap(() => [0, 0]), 2)); g.setAttribute('along', new T.Float32BufferAttribute(all[0].map(() => -1), 1)); return g;
}
export function createDragon(kit) {
  const mat = new T.ShaderMaterial({ uniforms: { k: { value: 0 }, time: { value: 0 } }, vertexShader, fragmentShader, transparent: true, side: T.DoubleSide, depthWrite: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  const own = paint(mat);
  const count = RINGS * (SIDES + 1) + RINGS * 2, geo = new T.BufferGeometry(), pos = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage), nor = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage), uv = new Float32Array(count * 2), along = new Float32Array(count), index = [];
  for (let i = 0; i < RINGS; i++) { for (let j = 0; j <= SIDES; j++) { const q = i * (SIDES + 1) + j; uv[q * 2 + 1] = j / SIDES; along[q] = i / (RINGS - 1); if (i + 1 < RINGS && j < SIDES) { const n = q + SIDES + 1; index.push(q, n, q + 1, q + 1, n, n + 1); } } }
  const fin = RINGS * (SIDES + 1); for (let i = 0; i < RINGS; i++) { along[fin + i * 2] = along[fin + i * 2 + 1] = i / (RINGS - 1); if (i + 1 < RINGS) { const q = fin + i * 2; index.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setAttribute('along', new T.BufferAttribute(along, 1)); geo.setIndex(index);
  const body = new T.Mesh(geo, mat), face = new T.Mesh(head(.42), mat);
  for (const m of [body, face]) { m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.userData.first = true; m.name = 'spell-dragon'; kit.scene.add(m); }
  const way = [], pool = [], spine = Array.from({ length: RINGS }, () => V()), at = V(), goal = V(), dir = V(0, 0, 1), side = V(), up = V(), a = V(), b = V(), c = V(), Y = V(0, 1, 0), M = new T.Matrix4(), hair = Array.from({ length: 9 }, () => V());
  let on = false, k = 0, age = 0, born = 0, gone = 0, size = 1;
  const thick = u => .56 * (u < .1 ? mix(.72, .86, u / .1) : u < .4 ? mix(.86, 1, (u - .1) / .3) : mix(1, .06, ((u - .4) / .6) ** 1.25));
  function clear() { on = false; k = 0; body.visible = face.visible = false; while (way.length) pool.push(way.pop()); }
  return {
    get on() { return on; }, at, clear,
    begin(from, rank) { clear(); on = true; born = age = 0; gone = 0; size = 1.12 + rank * .07; at.copy(from); way.push(V().copy(from)); dir.set(0, 1, 0); },
    leave() { if (on && !gone) gone = .001; },
    // f: the field of the rules (where its head is), or null when that is over and it only swims on and fades
    step(dt, f, low) {
      own.set(kit.ramp);
      if (!on) return; age += dt; if (gone) gone += dt; if (gone > .75) return clear();
      k = min(1, age / .18) * (gone ? 1 - smooth(gone / .7) : 1);
      if (f) { const u = min(1, f.beat / f.coil), high = f.beat <= f.coil ? mix(1.1, 2.5, smooth(u)) : mix(2.5, 1.15, smooth((f.beat - f.coil) / 16)) + .28 * sin(age * 7); goal.set(f.x, f.y + high, f.z); } else goal.copy(at).addScaledVector(dir, dt * 11).add(c.set(0, dt * 2.6, 0));
      b.copy(at); at.lerp(goal, f ? 1 - exp(-19 * dt) : 1); b.subVectors(at, b); if (b.lengthSq() > 1e-7) dir.lerp(b.normalize(), 1 - exp(-13 * dt)).normalize();
      if (at.distanceTo(way[0]) > STEP) { way.unshift((pool.pop() || V()).copy(at)); while (way.length > LONG / STEP * 1.1) pool.push(way.pop()); }
      // forty places on that way, with a wave that runs through the body
      let i = 0, left = 0, long = at.distanceTo(way[0]); for (let j = 1; j < way.length; j++) long += way[j].distanceTo(way[j - 1]); const full = min(LONG * size, long); a.copy(at); let next = 0, seg = a.distanceTo(way[0]);
      for (i = 0; i < RINGS; i++) { const want = full * i / (RINGS - 1); while (left + seg < want && next + 1 < way.length) { left += seg; a.copy(way[next++]); seg = a.distanceTo(way[next]); } spine[i].copy(a).lerp(way[next], seg > 1e-5 ? clamp((want - left) / seg) : 0); }
      for (i = 0; i < RINGS; i++) {
        const u = i / (RINGS - 1), p = spine[i]; c.copy(spine[max(0, i - 1)]).sub(spine[min(RINGS - 1, i + 1)]); if (c.lengthSq() < 1e-8) c.copy(dir); c.normalize(); side.crossVectors(Y, c); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); up.crossVectors(c, side);
        const sway = u * (1 - .25 * u) * .5; a.copy(p).addScaledVector(side, sin(u * 13 - age * 8) * sway).addScaledVector(up, cos(u * 10 - age * 7) * sway * .6);
        const r = thick(u) * size * min(1, full / 2.5);
        for (let j = 0; j <= SIDES; j++) { const t = j / SIDES * TAU, q = i * (SIDES + 1) + j, x = sin(t), y = cos(t); nor.setXYZ(q, side.x * x + up.x * y, side.y * x + up.y * y, side.z * x + up.z * y); pos.setXYZ(q, a.x + nor.getX(q) * r, a.y + nor.getY(q) * r, a.z + nor.getZ(q) * r); }
        const q = fin + i * 2, tall = r * (1.25 + .75 * abs(sin(i * 1.05))); pos.setXYZ(q, a.x + up.x * r * .8, a.y + up.y * r * .8, a.z + up.z * r * .8); pos.setXYZ(q + 1, a.x + up.x * (r + tall * .55) - c.x * tall * .4, a.y + up.y * (r + tall * .55) - c.y * tall * .4, a.z + up.z * (r + tall * .55) - c.z * tall * .4);
        nor.setXYZ(q, side.x, side.y, side.z); nor.setXYZ(q + 1, side.x, side.y, side.z);
      }
      pos.needsUpdate = nor.needsUpdate = true; mat.uniforms.k.value = k; mat.uniforms.time.value = age; body.visible = face.visible = true;
      side.crossVectors(Y, dir); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); up.crossVectors(dir, side); const s = size * 1.15 * min(1, .3 + age * 3); M.makeBasis(side, up, dir); face.quaternion.setFromRotationMatrix(M); face.scale.setScalar(s); face.position.copy(at).addScaledVector(dir, .3 * s); face.updateMatrixWorld(true);
      // eyes, whiskers, mane, and the drops it leaves
      for (const m of [-1, 1]) {
        a.set(m * .37, .24, .3).applyMatrix4(face.matrixWorld); kit.style(0x8ffaff, 0xffffff, k, .9).board('dot', a, .34 * s); kit.style(0x38d8ff, 0xffffff, .55 * k, .9).board('glow', a, .9 * s);
        a.set(m * .2, .06, 1.08).applyMatrix4(face.matrixWorld); for (let j = 0; j < 9; j++) { const u = j / 8; hair[j].copy(a).addScaledVector(side, m * (.75 * sin(u * 2.2) + .14 * sin(age * 9 - j) * u) * s).addScaledVector(up, (.32 * sin(u * 4 - age * 6) * u) * s).addScaledVector(dir, -u * u * 2.5 * s); }
        kit.style(0x2cc4ee, 0xe8ffff, .9 * k, .6).ribbon('line', hair, 9, u => .16 * (1 - u * .8) * s, u => 1 - u * .7);
      }
      for (let j = 0, n = low ? 6 : 10; j < n; j++) { const q = j / n * TAU, x = sin(q), y = cos(q); a.copy(at).addScaledVector(side, x * .36 * s).addScaledVector(up, (y * .34 + .08) * s).addScaledVector(dir, -.05); b.copy(a).addScaledVector(side, x * .5 * s).addScaledVector(up, (y * .5 + .12 * sin(age * 11 + j)) * s).addScaledVector(dir, -(1.1 + .3 * sin(j * 5)) * s); kit.style(0x1690c8, 0xd8ffff, .7 * k, .55).beam('streak', a, b, .42 * s, .1); }
      if (!gone && f) { const g = f.y + .06; kit.style(0x0a6ea8, 0x9ff2ff, .5 * k, .55).flat('glow', at.x, g, at.z, 1.7 * s); for (let j = 0; j < (low ? 1 : 3); j++) { const p = spine[(Math.random() * RINGS * .8) | 0]; kit.fly({ cell: 'dot', at: p, v: c.set((Math.random() - .5) * 1.6, Math.random() * .8, (Math.random() - .5) * 1.6), life: .6, size: .1, to: .02, edge: 0x2ab4e8, core: 0xf0ffff, add: .7, g: 4 }); } }
    },
    dispose() { for (const m of [body, face]) { m.removeFromParent(); m.geometry.dispose(); } mat.dispose(); },
  };
}
