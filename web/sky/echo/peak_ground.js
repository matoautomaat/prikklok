// WOLKENTUIN, the long road: the paint of the ground you walk on. Ash and cinder with cracks that glow in places, painted (art/sky/forge/cinder.py), no shapes: it costs no triangle.
//   const G = createGround(look)      G.paint      G.lay(geometry): it gets its places in the picture from above      G.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once } from '../fetch.js';

const TILE = 9; // metres until it repeats
export function createGround(look) {
  const map = new THREE.DataTexture(new Uint8Array([168, 164, 166, 255]), 1, 1); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.needsUpdate = true; // plain ash until the picture is there
  const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = look.tier === 'low' ? 2 : 4;
  const paint = look.toon({ kind: 'stone', vertexColors: true, side: THREE.DoubleSide, map }), was = paint.onBeforeCompile, key = paint.customProgramCacheKey?.bind(paint); let gone = false;
  paint.onBeforeCompile = function (s, r) { was?.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  { float fire = smoothstep(0.08, 0.5, sampledDiffuseColor.r - sampledDiffuseColor.b); totalEmissiveRadiance += sampledDiffuseColor.rgb * fire * 1.15; diffuseColor.rgb *= 1.7 * (1.0 - 0.7 * fire); }'); };
  paint.customProgramCacheKey = () => (key ? key() : '') + '|cinder';
  picture(new URL('../assets/peak/cinder.webp', import.meta.url).href).then(i => { if (gone) return; t.image = i; once(t).needsUpdate = true; paint.map = t; map.dispose(); }).catch(() => {});
  return {
    paint,
    lay(g) { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + .35 * p.getY(i)) / TILE; uv[i * 2 + 1] = (p.getZ(i) + .35 * p.getY(i)) / TILE; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; },
    dispose() { gone = true; map.dispose(); t.dispose(); paint.dispose(); },
  };
}
