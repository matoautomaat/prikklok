// The real wings of a princess in her film: the same sheets, paint and bending as in the game (../../wings), hung on her chest, and sparks that gather along their real rim.
//   const W = wings(S, 'thorn', { at, size })     W.put(open 0..1.1, beat, t, { on 0..1, glow, by })  by: a place when nobody is there yet    W.sparks(k, t, amt)
import { T, V, clamp, ease } from './stage.js';
import { edge, sheets, place } from '../../wings/shape.js';
import { createPaint } from '../../wings/paint.js';
const EACH = 48; // points along the rim of one wing
export async function wings(S, id, { at = [.06, .10, -.17], size = 1, fine = 12 /* rows of corners in one sheet */ } = {}) {
  const G = sheets(id, fine), paint = createPaint(S.look, id), fit = { at, size, fold: 0 }, g = new T.BufferGeometry(), live = (n, k) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(G.n * k), k)); live('position', 3); live('normal', 3); live('aGlow', 1); g.setAttribute('uv', new T.Float32BufferAttribute(G.uv, 2)); g.setIndex(G.index);
  let U = null; const make = paint.m.onBeforeCompile; paint.m.onBeforeCompile = function (s, r) { make.call(this, s, r); U = s.uniforms; s.fragmentShader = s.fragmentShader.replace('vec2 cell = floor( vWgU * 300. );', 'vec2 cq = vWgU * 420., cell = floor( cq ); cq = fract( cq ) - .5 - .5 * vec2( wgH( cell + 3. ) - .5, wgH( cell + 7. ) - .5 ); wgM.b *= 3. * step( .62, wgH( cell + 11. ) ) * smoothstep( .26, .0, length( cq ) );') /* so near the glitter is round */; if (o) U.wgIn = { value: o.on }; }; await paint.ready;
  const o = S.own(new T.Mesh(g, paint.m)); o.name = 'wings of hers'; o.userData.end = () => { g.dispose(); paint.dispose?.(); }; o.on = 1; o.frustumCulled = false; o.renderOrder = -1; o.matrixAutoUpdate = false;
  // the rim, as points that bend along with the sheets
  const rim = { w: 14, n: 196, at: [], far: G.far, tip: G.tip }, R = new Float32Array(588), N = new Float32Array(588); for (let side = 0; side < 2; side++) for (const low of [0, 1]) { const L = edge(id, low), d = [0]; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; d.push(d[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }); for (let i = 0, j = 0; i < EACH; i++) { const s = d.at(-1) * i / EACH; while (d[j + 1] < s) j++; const a = L[j], b = L[(j + 1) % L.length], k = (s - d[j]) / Math.max(1e-6, d[j + 1] - d[j]); rim.at.push(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, low, side); } } while (rim.at.length < 784) rim.at.push(0, 0, 0, 0);
  const P = Array.from({ length: 192 }, () => V()), root = [V(), V()], far = G.at.filter((_, i) => i % 4 < 1).map((x, i) => Math.hypot(x, G.at[i * 4 + 1]) / G.far);
  const dust = S.sparks?.({ n: 2600, seed: 12, star: 1, way: `uniform vec3 rim[ 192 ]; vec4 way( vec4 q, float t ) { int w = int( q.x * 3.999 ); float s = fract( q.x * 37.0 ) * ${EACH}.0; int i = int( s ), j = ( i + 1 ) % ${EACH}; vec3 e = mix( rim[ w * ${EACH} + i ], rim[ w * ${EACH} + j ], fract( s ) ), heart = rim[ w * ${EACH} ]; float f = q.z < 0.66 ? 1.0 : sqrt( ( q.z - 0.66 ) / 0.34 ); vec3 b = mix( heart, e, f );
    float an = q.w * 6.283 + t * 0.7, g = smoothstep( 0.33 * q.w, 0.33 * q.w + 0.45, k ); vec3 a = vec3( sin( an ) * ( 0.5 + 2.2 * q.z ), 0.95 + 1.1 * cos( an * 1.3 + q.y * 9.0 ), cos( an ) * 0.9 ); vec3 p = mix( a, b, g * g * ( 3.0 - 2.0 * g ) ) + 0.012 * vec3( sin( t * 3.0 + q.y * 50.0 ), cos( t * 2.6 + q.x * 60.0 ), 0.0 ); return vec4( p, ( 0.010 + 0.022 * q.y * q.w ) * ( 0.8 + 0.5 * g ) ); }` }); if (dust) dust.u.rim = { value: P };
  const m = new T.Matrix4(), x = V(), y = V(), z = V(), c = V();
  const one = { w: 1, n: 1, at: [0, 0, 0, 0], far: G.far, tip: G.tip }, at1 = [0, 0, 0]; let now = null;
  return { mesh: o, dust, spot(x, y, low, side) { one.at = [x, y, low, side]; place(one, now, fit, at1, [0, 0, 0]); return V(...at1).applyMatrix4(m); }, // where a place of the drawing is just now
    tip: (side, v = V()) => v.fromArray([...(o.tips?.[side] || [0, 0, 0])]).applyMatrix4(o.matrix),
    put(open, beat = 0, t = 0, { on = 1, glow = 0, by = null, turn = 0 } = {}) {
      o.visible = on > 0; o.on = on; if (U) U.wgIn.value = on; if (by) m.makeRotationY(by.w || 0).setPosition(by); else { c.copy(S.bone('chest')); x.copy(S.bone('chest', 1)).sub(c).normalize(); y.copy(S.bone('chest', 0, 1)).sub(c).normalize(); z.crossVectors(x, y); m.makeBasis(x, y, z).setPosition(c); } o.matrix.copy(m); o.matrixWorld.copy(m);
      const A = g.attributes, pose = { open, beat: [beat + turn, beat - turn], t }; now = pose; o.tips = [[0, 0, 0], [0, 0, 0]]; place(G, pose, fit, A.position.array, A.normal.array, o.tips); for (let i = 0; i < G.n; i++) A.aGlow.array[i] = glow * ease(clamp((glow * 1.6 - far[i]) * 2)); for (const k of ['position', 'normal', 'aGlow']) A[k].needsUpdate = true;
      if (!dust) return; place(rim, pose, fit, R, N); P.forEach((p, i) => p.fromArray(R, i * 3).applyMatrix4(m)); },
    sparks(k, t, amt = 1) { dust.visible = true; dust.u.k.value = k; dust.u.t.value = t; dust.u.amt.value = amt; } };
}
