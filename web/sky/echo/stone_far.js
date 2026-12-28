// WOLKENTUIN, the lands: the small Bellwater turtle in the sky of the other lands is the same stone one that you meet there. One light piece (assets/stone_far.pack, 4 170 triangles, 60 kB, art/sky/stone/far.mjs):
// its colours are in the points, so no other land fetches the great pictures of stone_turtles.js. Its legs stroke in the shader; uv = how far down the leg, and when that leg strokes.
//   stoneSky({ f, look, pieces, veil, haze })   f: the usual far turtle (turtles.js far). It keeps its place and its turning; when the piece is there, the stone one is what you see. Without it the usual one stays.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { SECONDS } from './stone_swim.js';

const LIFT = 16; // m: her legs hang lower than those of the others, and must stay out of the clouds
const SWIM = `#include <begin_vertex>
{ float sk = uv.x * uv.x, sa = uBeat + uv.y * 6.2832 - uv.x * 0.9; transformed.y += sk * 1.05 * sin(sa); transformed.x += sk * 0.95 * cos(sa); }`; // in eighths of a metre, as the pack
export async function stoneSky({ f, look, pieces, veil, haze }) {
  const end = f.dispose; f.dispose = () => { f.gone = true; end(); }; try { await pieces.add('stone_far', {}, false); } catch (e) { console.warn('sky: without the far stone turtle', e?.message); return null; }
  if (f.gone) return null; const beat = { value: 0 }, body = new THREE.Group(), rock = f.body.parent;
  const skin = look.toon({ kind: 'stone', vertexColors: true, rim: 1.1, glow: 0.04 }), glow = look.toon({ kind: 'cloth', vertexColors: true, glow: 0.9, rim: 0.3 });
  for (const p of pieces.parts('ls_sky_bellwater')) {
    const m = haze(p.name === 'glow' ? glow : skin, veil); if (p.name !== 'glow') { const g = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = function (s, r) { g.call(this, s, r); s.uniforms.uBeat = beat; s.vertexShader = 'uniform float uBeat;\n' + s.vertexShader.replace('#include <begin_vertex>', SWIM); }; m.customProgramCacheKey = function () { return k.call(this) + 'swim'; }; }
    const q = new THREE.Mesh(p.geometry, m); q.name = p.name; if (p.name !== 'glow') { q.geometry.boundingSphere.radius += 1.5; } body.add(q);
  }
  body.scale.setScalar(8); body.name = 'ls_sky_bellwater'; rock.remove(f.body, f.live.group); rock.add(body); f.live.dispose(); const ph = f.key.length * 1.7;
  f.live = { group: body, open() {} }; f.body = body; // too far to see its mouth move
  f.update = (dt, t) => { if (!f.group.visible) return; beat.value = t * Math.PI * 2 / SECONDS; rock.position.y = LIFT + 1.6 * Math.sin(t * 0.3 + ph); rock.rotation.z = 0.02 * Math.sin(t * 0.23 + ph); rock.rotation.x = 0.025 * Math.sin(t * 0.19 + ph * 2); }; // it drifts as the others do
  return body;
}
