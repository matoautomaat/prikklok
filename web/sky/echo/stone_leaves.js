// WOLKENTUIN, the lion turtle of Bellwater: leaves, for whoever stands beside them. On her sheet the green of the rim is a hand's breadth to a dot, and drawn out where the rim bends;
// close by that is a smear. So near the lens one small tile of leaves lies over it, as large everywhere (it goes by metres, not by the sheet). It is painted here, once: no file, 90 kB.
//   leafy(THREE, material)   the green of this material gets leaves; what is stone or root stays as it is. Before anybody copies the material
const N = 256; let tile = null;
export function leaves(size = N, many = 760, seed = 7) { // -> brightness 0..255 a dot (128: leave it as it is), it fits onto itself on all sides
  const l = new Float32Array(size * size).fill(0.42), r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < many; n++) { const x = r() * size, y = r() * size, a = r() * 6.283, half = size * (0.034 + 0.022 * r()), wide = half * (0.42 + 0.14 * r()), up = n / many, tone = 0.62 + 0.42 * up + 0.24 * (r() - 0.5), c = Math.cos(a), s = Math.sin(a), R = Math.ceil(half) + 2;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const u = (i * c + j * s) / half, v = (j * c - i * s) / wide; if (Math.abs(u) > 1.12) continue; const edge = (1 - u * u) * (1 - 0.25 * u), d = Math.abs(v) - edge, k = ((Math.floor(y) + j) % size + size) % size * size + ((Math.floor(x) + i) % size + size) % size;
      if (d < 0) l[k] = tone * (1 + 0.16 * v - 0.14 * Math.abs(u)) + (Math.abs(v) < 0.13 && u < 0.8 ? 0.12 : 0); else if (d < 0.34) l[k] *= 0.8; } } // a leaf with its rib, and the shadow it throws on those below
  let m = 0; for (const v of l) m += v; m /= l.length; return Uint8Array.from(l, v => Math.max(0, Math.min(255, 128 * v / m)));
}
// the top of the bank, where you walk: green all over. The sheet has bare stone there, brown squares from close by, and one plate beside the next has another green: a straight seam
export const BANK = 'float bk = smoothstep( -1.6, -0.6, vLeaf.y ); lb = mix( lb, vec3( 0.075, 0.165, 0.045 ), bk * 0.93 ); lk = max( lk, bk * ( 1.0 - smoothstep( 40.0, 90.0, length( vViewPosition ) ) ) );';
export function leafy(THREE, m) {
  if (!tile) { const g = leaves(), d = new Uint8Array(N * N * 4); g.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }); tile = new THREE.DataTexture(d, N, N); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.magFilter = THREE.LinearFilter; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.needsUpdate = true; }
  const f = m.onBeforeCompile, q = m.customProgramCacheKey, leaf = { value: tile };
  m.onBeforeCompile = function (s, r) { f.call(this, s, r); s.uniforms.uLeaf = leaf;
    s.vertexShader = 'varying vec4 vLeaf;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec3 lq = transformed * length( modelMatrix[0].xyz );
#ifdef USE_INSTANCING
  lq *= length( instanceMatrix[0].xyz );
#endif
  vLeaf = vec4( lq, smoothstep( 0.35, 0.75, abs( normalize( normal ).y ) ) ); }`);
    s.fragmentShader = 'uniform sampler2D uLeaf;\nvarying vec4 vLeaf;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ float lk = 1.0 - smoothstep( 22.0, 60.0, length( vViewPosition ) ); vec3 lb = texture2D( map, vMapUv, 3.0 ).rgb; lk *= smoothstep( 0.0, 0.035, lb.g - max( lb.r, lb.b ) ); /* BANK */
  if ( lk > 0.0 ) { float lt = mix( texture2D( uLeaf, vec2( vLeaf.x - vLeaf.z, vLeaf.y * 1.2 ) * 0.42 ).r, texture2D( uLeaf, vLeaf.xz * 0.42 ).r, vLeaf.w ) * 2.0; diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb / max( sampledDiffuseColor.rgb, vec3( 0.004 ) ) * lb * ( 0.1 + 0.95 * lt ), lk ); } }`); };
  m.customProgramCacheKey = function () { return q.call(this) + '|leafy'; }; return m;
}
// Tufts of leaves that stick out of a round crown, so its outline is no smooth hill: a few small cards for each, all in one drawing.
//   tufts(THREE, look) -> { geometry, material, dispose }     for one crown; wood() (turtle_forest.js) draws them for all
export function bunch(size = 128, many = 30, seed = 11) { // one bunch: RGBA, clear round it
  const d = new Uint8Array(size * size * 4), r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < size * size; i++) { d[i * 4] = 70; d[i * 4 + 1] = 105; d[i * 4 + 2] = 48; }
  for (let n = 0; n < many; n++) { const a = (n / many - 0.5) * 2.9 * (0.75 + 0.5 * r()), q = size * (0.10 + 0.30 * r()), x = size / 2 + Math.sin(a) * q * 1.15, y = size * 0.30 + Math.cos(a) * q, half = size * (0.105 + 0.05 * r()), wide = half * 0.48, b = a + 0.5 * (r() - 0.5), c = Math.sin(b), s = Math.cos(b), tone = 0.62 + 0.5 * r();
    for (let j = Math.floor(y - half); j <= y + half; j++) for (let i = Math.floor(x - half); i <= x + half; i++) { if (i < 1 || j < 1 || i > size - 2 || j > size - 2) continue; const u = ((i - x) * c + (j - y) * s) / half, v = ((j - y) * c - (i - x) * s) / wide; if (Math.abs(u) > 1 || Math.abs(v) > (1 - u * u) * (1 - 0.25 * u)) continue; const k = (j * size + i) * 4, l = tone * (Math.abs(v) < 0.13 ? 1.18 : 1 + 0.14 * v); d[k] = Math.min(255, 92 * l); d[k + 1] = Math.min(255, 134 * l); d[k + 2] = Math.min(255, 66 * l); d[k + 3] = 255; } }
  return d;
}
export function tufts(THREE, look, per = 13) {
  const map = new THREE.DataTexture(bunch(), 128, 128); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.needsUpdate = true;
  const P = [], N = [], U = [], I = []; for (let n = 0; n < per; n++) { const up = 0.10 + 0.86 * (n + 0.5) / per, a = n * 2.399, w = Math.sqrt(1 - up * up), o = [w * Math.cos(a), up, w * Math.sin(a)], t = [-Math.sin(a), 0, Math.cos(a)], h = [-up * Math.cos(a) * 0.55 + o[0] * 0.75, w * 0.55 + up * 0.75, -up * Math.sin(a) * 0.55 + o[2] * 0.75], k = 0.030 + 0.010 * ((n * 7) % 5) / 4, c = [o[0] * 0.108, 0.004 + up * 0.084, o[2] * 0.104], b = P.length / 3; // from a point just inside the crown outwards
    for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(...c.map((v, i) => v + t[i] * x * k * 0.8 + h[i] * (y * 1.9 - 0.8) * k)); N.push(...o); U.push(x / 2 + 0.5, y); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = look.toon({ kind: 'leaf', map, alphaTest: 0.45, side: THREE.DoubleSide, sway: 0 }); return { geometry: g, material: m, dispose() { g.dispose(); map.dispose(); } };
}
