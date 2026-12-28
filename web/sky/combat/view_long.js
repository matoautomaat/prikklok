// LONG: the weapon you really hold, grown long and made of light (spell 52, and the ones that circle you in 41). No model of its own: it takes the
// points of the weapon in your hand (view_gear.js), so a hammer stays that hammer and a named bow that bow, and pulls them out along FORMS.
//   const L = createLong(scene)
//   L.show(main, { grow 0..1, melt 0..1, time, ramp, push: [right, left] })  -> true when it is seen. main: what armory().update gives; its twin (two blades, two fists) comes along
//   L.tip(v, left) the far end · L.at(v, y, left) a point y metres above the grip · L.hide() · L.dispose()
//   createCircle(scene): the same light on small copies: start(main, ramp, time), put(at, dir, size, back), done()
// Another weapon in the hand is another shape in the same picture. While it is there main.userData tells the others where its ends are: far, horn.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { paint } from './own_paint.js';
const { min, max } = Math;

// [height on the weapon, height when it is long, how much wider, how much deeper]: straight on between two rows. Metres from the grip.
export const FORMS = {
  sword: [[-.15, -.18, 1.3, 1.3], [.1, .12, 1.5, 1.5], [.115, .15, 2.5, 2], [.2, .48, 2.6, 2.2], [.3, .8, 3.5, 2.6], [1.02, 3.33, 3.5, 2.6]],
  greatsword: [[-.24, -.3, 1.3, 1.3], [.1, .12, 1.5, 1.5], [.11, .15, 2.3, 2], [.2, .5, 2.6, 2.2], [1.19, 3.6, 3, 2.4]],
  katana: [[-.18, -.22, 1.3, 1.3], [.1, .12, 1.5, 1.5], [.115, .15, 2.1, 2.1], [.2, .4, 3.4, 2.4], [1.02, 3.4, 4, 2.6]],
  dual: [[-.15, -.18, 1.3, 1.3], [.1, .12, 1.5, 1.5], [.12, .16, 2.3, 2], [.2, .42, 3, 2.4], [.69, 2.4, 3.2, 2.4]],
  spear: [[-.6, -1.1, 1.7, 1.7], [0, 0, 1.7, 1.7], [.16, .3, 1.7, 1.7], [.5, 2.1, 2.2, 2.2], [.58, 2.4, 3.4, 2.8], [1.29, 4.25, 4, 3]],
  hammer: [[-.3, -.4, 1.5, 1.5], [.12, .16, 1.5, 1.5], [.5, 1.55, 2, 2], [.57, 1.7, 3.5, 3.2], [.86, 2.75, 3.5, 3.2]],
  gauntlets: [[-.15, -.2, 2.3, 2.3], [-.03, .1, 3.5, 3.5], [.13, .82, 3.9, 3.9]],
  staff: [[-.5, -1, 1.7, 1.7], [0, 0, 1.7, 1.7], [.3, .42, 1.7, 1.7], [.72, 1.5, 2.3, 2.3], [.8, 1.75, 3.4, 3], [1.2, 3, 3.4, 3]],
  wand: [[-.18, -.24, 1.7, 1.7], [.125, .17, 2, 2], [.56, 1.75, 3.4, 3.4], [.6, 1.87, 5.5, 5.5], [.69, 2.37, 5.5, 5.5]],
  book: [[-.23, -.5, 2.7, 2.7], [.23, .78, 2.7, 2.7]],
  bow: [[-.77, -1.25, 2.3, 2.2], [0, 0, 2, 2], [.77, 1.95, 2.3, 2.2]],
};
const TOP = { sword: 3.33, greatsword: 3.6, katana: 3.4, dual: 2.4, spear: 4.25, hammer: 2.75, gauntlets: .82, staff: 3, wand: 2.37, book: .3, bow: 0 }, STRING = 18; // the last points of a bow are its string at rest
export const kindOf = m => { const k = String(m?.name || '').replace('combat-', ''); return FORMS[k] ? k : null; };
export function stretch(kind, x, y, z) {
  const R = FORMS[kind]; let i = 1; while (i < R.length - 1 && y > R[i][0]) i++; const a = R[i - 1], b = R[i], k = (y - a[0]) / (b[0] - a[0]), w = min(1, max(0, k)), f = j => a[j] + (b[j] - a[j]) * w;
  return [x * f(2), a[1] + (b[1] - a[1]) * k, z * f(3)];
}
function light(src, kind, long) { // the points of the weapon, and where each of them goes
  const P = src.attributes.position, C = src.attributes.color, n = P.count - (kind === 'bow' && long ? STRING : 0), at = new Float32Array(n * 3), to = new Float32Array(n * 3), lum = new Float32Array(n), up = new Float32Array(n); let lo = 1e9, hi = -1e9;
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = long ? stretch(kind, x, y, z) : [x, y, z]; at.set([x, y, z], i * 3); to.set(q, i * 3); lo = min(lo, q[1]); hi = max(hi, q[1]);
    lum[i] = C ? Math.sqrt(C.getX(i) * .3 + C.getY(i) * .5 + C.getZ(i) * .2) : .6;
  }
  for (let i = 0; i < n; i++) up[i] = (to[i * 3 + 1] - lo) / (hi - lo);
  const g = new T.BufferGeometry(), put = (name, a, s) => g.setAttribute(name, new T.BufferAttribute(a, s)); put('position', to, 3); put('small', at, 3); put('lum', lum, 1); put('up', up, 1); g.userData = { lo, hi }; return g;
}

const vertexShader = `attribute vec3 small; attribute float lum; attribute float up; uniform float grow, size; varying vec3 vP; varying vec3 vQ; varying float vL; varying float vU;
void main(){ vec3 p = mix(small * size, position, grow); vQ = position; vL = lum; vU = up;
#ifdef USE_INSTANCING
  p = (instanceMatrix * vec4(p, 1.)).xyz;
#endif
  vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const fragmentShader = `uniform float melt, time, deep; varying vec3 vP; varying vec3 vQ; varying float vL; varying float vU;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  float n = h(floor((vQ.xy + vQ.z * .7) * 22.)), end = 1. - melt * 1.14 + .12 * n; if (melt > 0. && vU > end) discard;
  vec3 N = normalize(cross(dFdx(vP), dFdy(vP))); float face = abs(dot(N, normalize(cameraPosition - vP))), rim = pow(1. - face, 1.5), run = pow(.5 + .5 * sin(vU * 15. - time * 10.), 6.);
  float hot = melt > 0. ? smoothstep(.1, 0., end - vU) : 0., edge = smoothstep(.62, .97, vL);
  vec3 col = mix(vec3(.02, .16, .72), vec3(.12, .54, 1.), clamp(vL * .5 + rim * .35 + run * .3 + .16 * N.y, 0., 1.)); col = mix(col, vec3(.88, .99, 1.), clamp(edge * .55 + rim * rim * .3 + run * .22 + hot, 0., 1.));
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
  float a = min(1., deep + .14 * edge + .2 * hot); gl_FragColor = vec4(gl_FragColor.rgb * a, a * .96);
}`;
const material = deep => new T.ShaderMaterial({ uniforms: { grow: { value: 1 }, size: { value: 1 }, melt: { value: 0 }, time: { value: 0 }, deep: { value: deep } }, vertexShader, fragmentShader, side: T.DoubleSide, transparent: true, depthWrite: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });

export function createLong(scene) {
  const part = i => { const mat = material(.86), own = paint(mat), m = new T.Mesh(new T.BufferGeometry(), mat); m.name = i ? 'spell-long-2' : 'spell-long'; m.frustumCulled = false; m.renderOrder = 6; m.userData.first = true; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); return { m, own, u: mat.uniforms, of: null, src: null, kind: null, k: 1 }; };
  const parts = [part(0), part(1)], one = new T.Vector3(1, 1, 1), p = new T.Vector3(), s = new T.Vector3(), q = new T.Quaternion(), M = new T.Matrix4();
  const back = o => { o.m.visible = false; const w = o.of; if (!w) return; if (w.userData.lent) w.visible = true; delete w.userData.lent; delete w.userData.far; delete w.userData.horn; o.of = null; };
  function put(o, w, kind, { grow = 1, melt = 0, time = 0, ramp = null, push = 0 }) {
    if (o.of !== w) back(o); if (o.src !== w.geometry) { o.m.geometry.dispose(); o.m.geometry = light(w.geometry, kind, true); o.src = w.geometry; } o.of = w; o.kind = kind;
    w.updateWorldMatrix(true, false); w.matrixWorld.decompose(p, q, s); o.k = grow; o.s = s.x; o.m.matrix.compose(p, q, one); if (push) o.m.matrix.multiply(M.makeTranslation(0, push, 0)); o.m.matrixWorldNeedsUpdate = true; o.m.matrixWorld.copy(o.m.matrix);
    o.own.set(ramp); o.u.grow.value = grow; o.u.size.value = s.x; o.u.melt.value = melt; o.u.time.value = time; o.m.visible = true;
    // the real one is inside the light and would show beside it: it steps back until the light is gone
    w.visible = false; w.userData.lent = true; const f = v => v / s.x; w.userData.far = kind === 'staff' || kind === 'wand' ? f((TOP[kind] - (kind === 'staff' ? .6 : .3)) * grow + (1 - grow) * s.x) : 0;
    if (kind === 'bow') { const e = i => stretch('bow', 0, .71 * i, -.19).map((v, j) => f(v * grow + [0, .71 * i, -.19][j] * s.x * (1 - grow))), a = e(1), b = e(-1); w.userData.horn = [a[1], b[1], a[2]]; }
  }
  const held = (w, kind) => !!w?.parent && (w.visible || w.userData.lent) && (kind === 'book' ? w.parent.name !== 'hips' : /hand_/.test(w.parent.name || 'hand_')); // on your back or your hip it is itself
  return {
    parts,
    show(main, o = {}) {
      const kind = kindOf(main); if (!kind || !held(main, kind)) { this.hide(); return false; }
      const two = main.userData.twin && held(main.userData.twin, kind) ? main.userData.twin : null; put(parts[0], main, kind, { ...o, push: o.push?.[0] }); if (two) put(parts[1], two, kind, { ...o, push: o.push?.[1] }); else back(parts[1]); return true;
    },
    get kind() { return parts[0].m.visible ? parts[0].kind : null; }, get two() { return parts[1].m.visible; },
    at(v, y, left) { const o = parts[left && parts[1].m.visible ? 1 : 0]; return v.set(0, y * o.k + (1 - o.k) * min(y, 1) * (o.s || 1), 0).applyMatrix4(o.m.matrix); },
    tip(v, left) { return this.at(v, TOP[parts[0].kind] ?? 1, left); },
    hide() { for (const o of parts) back(o); },
    dispose() { this.hide(); for (const o of parts) { o.m.removeFromParent(); o.m.geometry.dispose(); o.m.material.dispose(); } },
  };
}

// Small ones that go round you (41): as many as there are, one thing to draw.
export function createCircle(scene, most = 8) {
  const mat = material(.8), own = paint(mat), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), M = new T.Matrix4(); let it = null, src = null, n = 0, L = 1, lo = 0;
  return {
    start(main, ramp, time) { n = 0; const kind = kindOf(main); if (!kind) return false; if (src !== main.geometry) { src = main.geometry; it?.removeFromParent(); it?.geometry.dispose(); it?.dispose(); const g = light(src, kind, false); lo = g.userData.lo; g.computeBoundingBox(); const b = g.boundingBox; L = Math.max(g.userData.hi - lo, 1.25 * (b.max.x - b.min.x), 1.25 * (b.max.z - b.min.z)) * (kind === 'gauntlets' ? 1.5 : 1); it = new T.InstancedMesh(g, mat, most); it.name = 'spell-circle'; it.frustumCulled = false; it.renderOrder = 6; it.userData.first = true; scene.add(it); } own.set(ramp); mat.uniforms.time.value = time; return true; },
    put(at, dir, size, back) { if (n >= most || size <= 0 || !it) return; y.copy(dir).normalize(); x.crossVectors(y, back); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); z.crossVectors(x, y); const s = size / L; M.makeBasis(x.multiplyScalar(s), y.multiplyScalar(s), z.multiplyScalar(s)).setPosition(at.x - y.x * lo, at.y - y.y * lo, at.z - y.z * lo); it.setMatrixAt(n++, M); },
    clear() { n = 0; },
    done() { if (!it) return; it.count = n; it.visible = n > 0; if (n) it.instanceMatrix.needsUpdate = true; },
    dispose() { it?.removeFromParent(); it?.geometry.dispose(); it?.dispose(); mat.dispose(); it = src = null; },
  };
}
