// WOLKENTUIN, the dark mountain: the pieces of the Horned Gate, as they come out of the pack (made by art/sky/forge/horngate.py; the names, sizes and zero points stand there).
//   const G = await loadGate(look)          look: createLook(...)
//   G.geo(name, light)                      BufferGeometry in metres, y up, front = +z: gate gate_leaf_l gate_leaf_r gate_bell palisade outpost platform banner banner_cloth brazier rack heap stone
//   G.paint                                 one paint for all of them (instancing and batching work too); what is ember in the picture shines by itself
//   G.at[name]                              where a loose part hangs on its gate or banner: [x, y, z]
//   G.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { loadPack } from '../look.js';
import { once } from '../fetch.js';

export async function loadGate(look, file = './assets/peak/horngate.pack', label = 'horngate') { // the same paint and parts for the other packs of the bull's herd: cowroad.pack
  const g = await loadPack(file), info = g.scene.userData, raw = {}, made = new Map(); g.scene.traverse(o => { if (o.isMesh) raw[o.name] = o.geometry; });
  const names = Object.keys(info.model), bytes = i => g.parser.getDependency('bufferView', i), shade = {}, light = {}; await Promise.all(names.map(async n => { shade[n] = new Uint8Array(await bytes(info.model[n].shade)); light[n] = new Uint16Array(await bytes(info.model[n].light)); }));
  const web = await g.parser.getDependency('bufferView', info.picture), b = await createImageBitmap(new Blob([web], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const map = new THREE.Texture(b); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = look.tier === 'low' ? 1 : 4; once(map).needsUpdate = true;
  // stone of the look; where the picture is ember (red far above blue, and bright) it gives light itself, up and down like coals. Nothing else in this picture has that colour
  const paint = look.toon({ kind: 'cloth', map, vertexColors: true }).clone(), first = paint.onBeforeCompile, key = paint.customProgramCacheKey; paint.name = label;
  paint.onBeforeCompile = function (s, r) { first.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `{ float hot = smoothstep(0.42, 0.80, diffuseColor.r) * smoothstep(0.25, 0.50, diffuseColor.r - diffuseColor.b * 2.0) * smoothstep(0.52, 0.34, diffuseColor.g / max(diffuseColor.r, 0.01)); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.085, 0.060, 0.055); /* so much is always left of it: black timber against a night sky is a hole */ totalEmissiveRadiance += diffuseColor.rgb * hot * (0.80 + 0.18 * sin(skTime * 1.3 + skW.x * 0.7 + skW.y * 0.5)); }
  #include <color_fragment>`); };
  paint.customProgramCacheKey = function () { return key.call(this) + '|horngate'; };
  // Every piece lies once in the pack; a model is a list of placings: [piece, turn (9), size (3), place (3), tint (3), fat, flip], as Model.put in art/sky/forge/scenery.py.
  // Put together here once per model; the light copy has the same points and fewer triangles.
  const build = name => {
    const { put } = info.model[name]; let n = 0, m = 0; for (const [p] of put) { n += raw[p].attributes.position.count; m += raw[p].index.count; }
    const P = new Float32Array(n * 3), N = new Int8Array(n * 4), U = new Uint16Array(n * 2), C = new Uint8Array(n * 4), I = new Uint16Array(m), dark = shade[name]; let v = 0, t = 0;
    for (const [p, a, b, c, d, e, f, g_, h, i, sx, sy, sz, x, y, z, r1, g1, b1, fat, flip] of put) {
      const s = raw[p], q = s.attributes.position, w = s.attributes.normal, u = s.attributes.uv, [mx, my, mz, k] = info.part[p], from = v, det = a * (e * i - f * h) - b * (d * i - f * g_) + c * (d * h - e * g_), turn = (det * sx * sy * sz > 0) === !flip, o = flip ? -127 : 127;
      for (let j = 0; j < q.count; j++, v++) {
        const X = (q.getX(j) * k + mx) * sx, Y = (q.getY(j) * k + my) * sy, Z = (q.getZ(j) * k + mz) * sz, A = w.getX(j) / sx, B = w.getY(j) / sy, D = w.getZ(j) / sz; let l = a * A + b * B + c * D, M = d * A + e * B + f * D, O = g_ * A + h * B + i * D; const L = 1 / (Math.hypot(l, M, O) || 1); l *= L; M *= L; O *= L;
        P[v * 3] = a * X + b * Y + c * Z + x + l * fat; P[v * 3 + 1] = d * X + e * Y + f * Z + y + M * fat; P[v * 3 + 2] = g_ * X + h * Y + i * Z + z + O * fat; N[v * 4] = l * o; N[v * 4 + 1] = M * o; N[v * 4 + 2] = O * o; U[v * 2] = u.getX(j) * 65535 + 0.5; U[v * 2 + 1] = u.getY(j) * 65535 + 0.5;
        const S = dark[v] / 63, K = 255 * (0.36 + 0.64 * S); C[v * 4] = Math.min(255, r1 * K * (0.92 + 0.08 * S)); C[v * 4 + 1] = Math.min(255, g1 * K * (0.90 + 0.10 * S)); C[v * 4 + 2] = Math.min(255, b1 * K * (1.02 - 0.02 * S)); C[v * 4 + 3] = 255; }   // a shadow is a little violet
      for (let j = 0; j < s.index.count; j += 3) { I[t++] = from + s.index.getX(j + (turn ? 0 : 2)); I[t++] = from + s.index.getX(j + 1); I[t++] = from + s.index.getX(j + (turn ? 2 : 0)); } }
    const A = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 4, true), uv: new THREE.BufferAttribute(U, 2, true), color: new THREE.BufferAttribute(C, 4, true) };
    for (const [key, index] of [[name, I], [name + '_light', light[name]]]) { const q = new THREE.BufferGeometry(); for (const a in A) q.setAttribute(a, A[a]); q.setIndex(new THREE.BufferAttribute(index, 1)); made.set(key, q); } };
  const geo = (name, less = false) => { const n = less ? name + '_light' : name; if (!made.has(n)) build(name); return made.get(n); };
  return { geo, paint, at: info.at, names, dispose() { for (const q of made.values()) q.dispose(); paint.dispose(); map.dispose(); } };
}
