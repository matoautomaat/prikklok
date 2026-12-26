// THE HUNDRED WICKS: what lies there to be taken, and how you know somebody of rank.
//   const D = createDrops({ hall, beast, floor, low })   D.draw(F, dt, reduced)   D.took(e)   D.clear()   D.dispose()
// F.horde.drops: [{ x, z, item: { slot, id, q } }], q 1 to 4: grey dot, blue diamond, purple star, gold crown: always a shape beside the
// colour, and a higher column for a better one. F.horde.chest: { x, z, open, q }. An elite (e.props): a crown over its head and
//   smoulder  embers that rise from it     dome  a shell of old bronze that breaks     toll  three small bells of light that go round it
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { SPRITE, FLAT } from './light.js';
const { sin, cos, min, max, PI } = Math, TAU = PI * 2, SLOTS = 4;
export const QUALITY = [null, { color: '#c4c0cc', tall: .55 }, { color: '#5aa8ff', tall: .75 }, { color: '#c06aff', tall: 1 }, { color: '#ffc83a', tall: 1.3 }], qualityOf = q => QUALITY[max(1, min(4, q | 0 || 1))];
const SHELL = { v: 'varying vec3 n, e, p; void main() { vec4 q = modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); p = position; n = normalize( normalMatrix * mat3( instanceMatrix ) * normal ); e = normalize( - q.xyz ); gl_Position = projectionMatrix * q; }',
  f: 'uniform float time; varying vec3 n, e, p; void main() { float r = pow( 1.0 - abs( dot( normalize( n ), normalize( e ) ) ), 2.2 ), a = atan( p.x, p.z ), l = smoothstep( 0.06, 0.0, abs( fract( p.y * 4.0 ) - 0.5 ) ) * 0.35 + smoothstep( 0.05, 0.0, abs( fract( a * 1.9099 + step( 0.5, fract( p.y * 2.0 ) ) * 0.5 ) - 0.5 ) ) * 0.2, g = pow( max( 0.0, sin( p.y * 5.0 - time * 2.2 ) ), 12.0 ) * 0.25; float k = r * 0.9 + l + g + 0.05; gl_FragColor = vec4( mix( vec3( 0.32, 0.55, 0.36 ), vec3( 1.0, 0.74, 0.32 ), r ), min( 0.85, k ) ); }' };
export function createDrops({ hall, beast = () => null, floor = () => 0 }) {
  const { sprites, flats } = hall, uniforms = { time: { value: 0 } }, geo = new THREE.SphereGeometry(1, 20, 9, 0, TAU, 0, PI / 2), mat = new THREE.ShaderMaterial({ uniforms, vertexShader: SHELL.v, fragmentShader: SHELL.f, transparent: true, depthWrite: false, toneMapped: false }), domes = new THREE.InstancedMesh(geo, mat, SLOTS);
  domes.name = 'domes'; domes.frustumCulled = false; domes.renderOrder = 7; domes.count = 0; domes.visible = false; hall.scene?.add(domes);
  const M = new THREE.Matrix4(), seen = new Map(), up = new Map(); let t = 0;
  const y0 = p => { const y = floor(p.x, p.z, p.y || 0); return Number.isFinite(y) ? y : p.y || 0; };
  function column(p, q, k, y) { const Q = qualityOf(q), s = Q.tall; flats.put(FLAT.light, p.x, y, p.z, .9 + .3 * s, Q.color, .8 * k); sprites.put(SPRITE.column, p.x, y, p.z, .42 * s * (.6 + .4 * k), Q.color, .85 * k); sprites.put(SPRITE.mark, p.x, y + .95 + .1 * sin(t * 2.2 + p.x), p.z, .34, Q.color, k, max(1, min(4, q || 1))); }
  return {
    draw(F, dt, reduced = false) {
      t += dt; uniforms.time.value = reduced ? 0 : t % 1000; let n = 0; const H = F?.horde; if (!H) { domes.visible = false; return; }
      const now = new Set(); for (const d of H.drops || []) { now.add(d); const a = min(1, (seen.get(d) || 0) + dt * 2.5); seen.set(d, a); column(d, d.item?.q ?? d.q, a, y0(d)); } for (const d of seen.keys()) if (!now.has(d)) seen.delete(d);
      const c = H.chest; hall.chest?.(c ? { ...c, y: y0(c) } : null, dt); if (c && !c.open) { const y = y0(c); flats.put(FLAT.light, c.x, y, c.z, 1.5, qualityOf(c.q).color, .5 + .12 * sin(t * 2)); sprites.put(SPRITE.mark, c.x, y + 1.5 + .06 * sin(t * 2), c.z, .22, qualityOf(c.q).color, .9, max(1, min(4, c.q || 1))); }
      for (const e of F.enemies) {
        if (!e.props?.length || !(e.hp > 0) || e.born > 0) continue; const B = beast(e); if (!B?.root) continue; const p = B.root.position, y = y0(p) + (e.lift || 0), h = B.h || 1.6, r = max(.55, h * .42);
        flats.put(FLAT.light, p.x, y0(p), p.z, r * 2, '#ff9a3a', .5); sprites.put(SPRITE.mark, p.x, y + h * 1.12 + .22 + .04 * sin(t * 3), p.z, .17 + .03 * h, '#ffc83a', .95, 4);
        if (e.props.includes('smoulder')) for (let i = 0; i < 6; i++) { const u = (t * .55 + i / 6) % 1, a = i * 2.4 + t * .7; sprites.put(SPRITE.soft, p.x + sin(a) * r * (.7 + .3 * u), y + u * h * 1.15, p.z + cos(a) * r * (.7 + .3 * u), (.3 * (1 - u) + .08), i % 2 ? '#ff7a1e' : '#ffb84a', (1 - u) * min(1, u * 6)); }
        if (e.props.includes('toll')) for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * TAU / 3; sprites.put(SPRITE.star, p.x + sin(a) * r * 1.3, y + h * .72, p.z + cos(a) * r * 1.3, .3, '#c79aff', .9); }
        if (e.props.includes('dome')) { const k = up.get(e) || 0, w = e.shield > 0 ? 1 : 0, s = k + (w - k) * min(1, dt * (w ? 6 : 14)); up.set(e, s); if (s > .03 && n < SLOTS) domes.setMatrixAt(n++, M.makeScale(r * 1.5 * (w ? s : 2 - s), h * 1.18 * s, r * 1.5 * (w ? s : 2 - s)).setPosition(p.x, y, p.z)); }
      }
      for (const e of up.keys()) if (!(e.hp > 0)) up.delete(e);
      domes.count = n; domes.visible = n > 0; if (n) domes.instanceMatrix.needsUpdate = true;
    },
    clear() { seen.clear(); up.clear(); domes.count = 0; domes.visible = false; hall.chest?.(null, 0); },
    dispose() { domes.removeFromParent(); geo.dispose(); mat.dispose(); domes.dispose?.(); },
  };
}
