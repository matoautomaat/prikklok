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
export function leafy(THREE, m) {
  if (!tile) { const g = leaves(), d = new Uint8Array(N * N * 4); g.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }); tile = new THREE.DataTexture(d, N, N); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.magFilter = THREE.LinearFilter; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.needsUpdate = true; }
  const f = m.onBeforeCompile, q = m.customProgramCacheKey, leaf = { value: tile };
  m.onBeforeCompile = function (s, r) { f.call(this, s, r); s.uniforms.uLeaf = leaf;
    s.vertexShader = 'varying vec4 vLeaf;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec3 lq = transformed * 8.0;
#ifdef USE_INSTANCING
  lq *= length( instanceMatrix[0].xyz ) / 8.0;
#endif
  vLeaf = vec4( lq, smoothstep( 0.35, 0.75, abs( normalize( normal ).y ) ) ); }`);
    s.fragmentShader = 'uniform sampler2D uLeaf;\nvarying vec4 vLeaf;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ float lk = 1.0 - smoothstep( 22.0, 60.0, length( vViewPosition ) ); vec3 lb = texture2D( map, vMapUv, 3.0 ).rgb; lk *= smoothstep( 0.0, 0.035, lb.g - max( lb.r, lb.b ) );
  if ( lk > 0.0 ) { float lt = mix( texture2D( uLeaf, vec2( vLeaf.x - vLeaf.z, vLeaf.y * 1.2 ) * 0.42 ).r, texture2D( uLeaf, vLeaf.xz * 0.42 ).r, vLeaf.w ) * 2.0; diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb / max( sampledDiffuseColor.rgb, vec3( 0.004 ) ) * lb * ( 0.1 + 0.95 * lt ), lk ); } }`); };
  m.customProgramCacheKey = function () { return q.call(this) + '|leafy'; }; return m;
}
