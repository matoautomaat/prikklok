// ECHO ISLES: how a creature is drawn. Body, outline, eyes and what glows are ONE shape and one stroke for the graphics
// card. Colours sit in the points of the mesh, the face (eyes, lids, brows, nose, mouth, blush) is worked out for every dot of
// the screen, so it stays sharp at any size and can move without a picture.
//
// Every point carries: position, normal, skinIndex, skinWeight,
//   tone  r g b as painted (sRGB) + how much another hue may change it
//   mat   how open to the sky (1 = free, 0 = a deep fold), glow, shine, line (0 = body, > 0 = the outline, how wide)
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';

const { Vector3, Vector4, Color, BufferAttribute } = THREE;
const v3 = a => new Vector3(...a), v4 = a => new Vector4(...a), col = c => new Color(c);

// ------------------------------------------------------------------ the shape
// f: { P, N, T, M, J, W, I, ranges: [[first index, count], ...] } (near, middle, far) as plain lists; the outline is made here
export function shapeOf(f) {
  const n0 = f.P.length / 3, P = [], N = [], T = [], M = [], J = [], W = [], idx = [], out = [];
  const lines = f.ranges.map(([a, c]) => { // the back of the same shape, one point per place, so the line has no gaps
    const at = new Map(), of = new Map();
    for (let i = a; i < a + c; i++) { const v = f.I[i]; if (of.has(v)) continue; const k = `${Math.round(f.P[v * 3] * 4096)},${Math.round(f.P[v * 3 + 1] * 4096)},${Math.round(f.P[v * 3 + 2] * 4096)}`; let q = at.get(k); if (q === undefined) { q = n0 + P.length / 3; at.set(k, q); P.push(f.P[v * 3], f.P[v * 3 + 1], f.P[v * 3 + 2]); N.push(0, 0, 0); for (let j = 0; j < 4; j++) { T.push(f.T[v * 4 + j]); M.push(j === 3 ? Math.max(1, f.M[v * 4 + 3]) : f.M[v * 4 + j]); J.push(f.J[v * 4 + j]); W.push(f.W[v * 4 + j]); } } of.set(v, q); const o = (q - n0) * 3; for (let j = 0; j < 3; j++) N[o + j] += f.N[v * 3 + j]; }
    return of;
  });
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] *= 127 / l; N[i + 1] *= 127 / l; N[i + 2] *= 127 / l; }
  f.ranges.forEach(([a, c], k) => { const s = idx.length, of = lines[k]; for (let i = a; i < a + c; i++) idx.push(f.I[i]); for (let i = a; i < a + c; i += 3) idx.push(of.get(f.I[i]), of.get(f.I[i + 2]), of.get(f.I[i + 1])); out.push([s, c, c * 2]); });
  const n = n0 + P.length / 3, g = new THREE.BufferGeometry(), put = (name, size, Kind, a, b, norm) => { const o = new Kind(n * size); o.set(a); o.set(b, n0 * size); g.setAttribute(name, new BufferAttribute(o, size, norm)); };
  put('position', 3, Float32Array, f.P, P); const nn = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) nn[i * 4 + j] = i < n0 ? f.N[i * 3 + j] : N[(i - n0) * 3 + j]; // four bytes a point: whole words are quicker
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nn, 4), 3, 0, true));
  const mb = Uint8Array.from(f.M); for (let i = 3; i < mb.length; i += 4) mb[i] = 0;
  put('tone', 4, Uint8Array, f.T, T, true); put('mat', 4, Uint8Array, mb, M, true); put('skinIndex', 4, Uint8Array, f.J, J, false); put('skinWeight', 4, Uint8Array, f.W, W, true);
  g.setIndex(new BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); g.userData.ranges = out; g.boundingSphere = new THREE.Sphere(new Vector3(0, f.h / 2, 0), f.h * 1.2 + f.r); return g;
}

// ------------------------------------------------------------------ the face
// everything in metres of the resting shape; one eye is described, the other is its mirror
export const FACE = {
  eye: { at: [0.06, 0.3, 0.1], out: 24, up: 4, turn: 0, w: 0.03, h: 0.04, deep: 0.05, n: 2.2, iris: [0.86, 0.9], pupil: 0.5, slit: 0.8, line: 0.16, low: 0.05, colors: { top: '#3A1C10', low: '#D9762E', pupil: '#160C0C', white: '#FFFDF6', line: '#2A1A18' }, gaze: 0.16, shine: 1 },
  brow: null,   // { at: [x, y] in eyes, long, thick, color }
  mouth: null,  // { at: [y, z], up, w, smile, cat, line, color, inside, tongue }
  nose: null,   // { y, w, h, color } from the mouth, in halves of its width
  blush: null,  // { at: [x, y, z], r, color, k }
};
const FACE_PARS = `
uniform vec3 ebEc, ebEr, ebEu, ebEn, ebI0, ebI1, ebI2, ebW, ebK, ebMc, ebMu, ebMn, ebMk, ebMi, ebMt, ebBc, ebNc; uniform vec4 ebEs, ebEl, ebEq, ebEm, ebEg, ebB, ebMs, ebMq, ebNs, ebH, ebHc;
float ebA( float d, float px ) { return clamp( d / px + 0.5, 0.0, 1.0 ); }
void ebFace( inout vec3 c, inout float clear ) {
  vec3 p = ebO; float s = p.x < 0.0 ? -1.0 : 1.0; p.x = abs( p.x ); vec3 q = p - ebEc, k = ebO - ebMc;
  vec2 e = vec2( dot( q, ebEr ), dot( q, ebEu ) ), m = vec2( ebO.x, dot( k, ebMu ) ) / max( ebMs.x, 0.0001 );
  float px = max( length( vec2( dFdx( e.y ), dFdy( e.y ) ) ), 0.001 ), pm = max( length( vec2( dFdx( m.y ), dFdy( m.y ) ) ), 0.001 );
  if ( ebHc.w > 0.0 ) { float d = length( ( p - ebH.xyz ) ) / ebH.w; c = mix( c, ebHc.rgb, ebHc.w * smoothstep( 1.0, 0.25, d ) ); } // blush
  if ( ebMs.x > 0.0 && dot( k, ebMn ) > -1.0 && abs( m.x ) < 1.4 && abs( m.y ) < 3.0 ) { // nose and mouth
    float ax = abs( m.x ) / ebMq.y, w = 1.0 - ax * ax, cat = 2.0 * ax - 1.0, y0 = - ( ebMs.y + ebMq.z ) * mix( w, 1.0 - cat * cat, ebMs.z ) + ebMq.z * 0.4, r = sqrt( max( w, 0.0 ) ), y1 = y0 - ebMq.x * r;
    float in1 = min( min( y0 - m.y, m.y - y1 ), ( 1.0 - ax ) ), o = ebA( in1, pm ) * step( 0.02, ebMq.x );
    vec3 mc = mix( ebMi, ebMt, ebA( 1.0 - length( vec2( m.x / 0.55, ( m.y - y1 ) / max( ebMq.x * 0.55, 0.01 ) ) ), pm * 2.0 ) ); 
    float l = max( ebA( ebMs.w - abs( m.y - y0 ), pm ), ebA( ebMs.w - abs( m.y - y1 ), pm ) * step( 0.02, ebMq.x ) ) * ebA( 1.02 - ax, pm );
    c = mix( c, mc, o ); c = mix( c, ebMk, l ); clear = max( clear, o * 0.5 );
    if ( ebNs.y > 0.0 ) { vec2 z = vec2( m.x, m.y - ebNs.x ) / ebNs.yz; z.x /= 1.0 + 0.45 * z.y; float d = 1.0 - pow( pow( abs( z.x ), 2.4 ) + pow( abs( z.y ), 2.4 ), 0.4167 ); c = mix( c, ebNc, ebA( d, pm / ebNs.z ) ); c = mix( c, vec3( 1.0 ), 0.55 * ebA( 0.24 - length( ( z - vec2( -0.25, 0.42 ) ) * vec2( 0.7, 1.0 ) ), pm / ebNs.z ) );
      c = mix( c, ebMk, ebA( ebMs.w * 0.8 - abs( m.x ), pm ) * step( m.y, ebNs.x ) * step( y0, m.y ) * ebNs.w ); } // the small line from nose to mouth
  }
  if ( abs( dot( q, ebEn ) ) < 1.0 ) {
    if ( ebB.w > 0.0 ) { vec2 b = e - ebB.xy - vec2( 0.0, ebEm.z ); b.y -= ebEm.w * b.x; b.y += b.x * b.x * 0.35; float t = clamp( b.x, - ebB.z, ebB.z ); c = mix( c, ebBc, ebA( ebB.w * ( 1.0 - 0.45 * abs( t / ebB.z ) ) - length( b - vec2( t, 0.0 ) ), px ) ); } // brow
    if ( max( abs( e.x ), abs( e.y ) ) < 1.7 ) {
      vec2 a = abs( e ); float n = ebEs.x, dE = 1.0 - pow( pow( a.x, n ) + pow( a.y, n ), 1.0 / n ), x = e.x, w = 1.0 - x * x;
      float top = ebEq.x + ebEq.y * x + ebEm.x * w, low = ebEq.z + ebEm.y * w, dT = top - e.y, d = min( dE, min( dT, e.y - low ) );
      float up = smoothstep( -0.45, 0.5, e.y ), t = mix( ebEl.y, ebEl.x * ( 0.75 + 0.45 * smoothstep( -0.6, 1.0, x ) ), up ); t = max( t, ebEl.x * 0.55 * smoothstep( 0.5, 0.0, top - low ) );
      float flick = ebEl.z * smoothstep( 0.55, 1.15, x ) * smoothstep( 0.9, 0.0, abs( e.y - min( top, 0.42 ) ) ); // the lash runs on a little past the corner
      float ring = ebA( d + t + flick, px ), in1 = ebA( d, px );
      vec2 g = ( e - ebEg.xy ) / ( ebEs.yz * ebEg.z ); float r = length( g ), pi = px / ebEs.z, k1 = smoothstep( 0.55, -0.85, g.y );
      vec3 ir = mix( ebI0, ebI1, k1 ); ir += ebI1 * 0.55 * smoothstep( 0.42, 0.86, r ) * smoothstep( 0.0, -0.7, g.y ); ir = mix( ir, ebI0 * 0.5, ebA( r - 0.88, pi ) );
      ir = mix( ir, ebI2, ebA( 1.0 - length( g / ( ebEs.w * vec2( ebEl.w, 1.0 ) ) ), pi / ebEs.w ) );
      vec3 w1 = mix( ebW, ir, ebA( 1.0 - r, pi ) ); w1 *= mix( vec3( 0.50, 0.46, 0.56 ), vec3( 1.0 ), smoothstep( 0.0, 0.42, min( dT, dE + max( 0.0, - e.y ) ) ) ); // the lid throws a shadow
      vec2 h = vec2( e.x * s, e.y ) - ebEg.xy * vec2( s, 1.0 ) * 0.5; float sh = ebEg.w;
      w1 = mix( w1, vec3( 1.0 ), max( ebA( 1.0 - length( ( h - vec2( -0.27, 0.36 ) ) / ( vec2( 0.23, 0.25 ) * sh ) ), px * 4.0 ), 0.8 * ebA( 1.0 - length( ( h - vec2( 0.28, -0.42 ) ) / ( vec2( 0.12, 0.12 ) * sh ) ), px * 8.0 ) ) );
      c = mix( mix( c, ebK, ring ), w1, in1 ); clear = max( clear, max( in1, ring * 0.6 ) );
    }
  }
}`;

// ------------------------------------------------------------------ the material: look.js' own shading, with our points and face in it
const VERT_PARS = 'attribute vec4 tone, mat; varying vec4 ebT, ebM; varying vec3 ebO; uniform float ebWide, ebOwn;';
const HULL = `#include <project_vertex>
  if ( mat.w > 0.0 ) { float l = length( mvPosition.xyz ), w = ebWide * mat.w * 0.00235 * l / projectionMatrix[ 1 ][ 1 ] * clamp( pow( 5.0 / l, 0.55 ), 0.0, 1.5 ) * smoothstep( 60.0, 30.0, l ); vec4 q = mvPosition; q.xyz += normalize( transformedNormal ) * w; gl_Position = projectionMatrix * q; gl_Position.z += 0.00025 * gl_Position.w; }`;
const FRAG_PARS = `varying vec4 ebT, ebM; varying vec3 ebO; uniform vec4 ebTint; uniform float ebFade, ebGlow; uniform vec4 ebFlash;${FACE_PARS}`;
const PAINT = `
  if ( ebFade < 0.995 && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) >= ebFade ) discard; // comes and goes as fine grain
  vec3 ebC = pow( ebT.rgb, vec3( 2.2 ) ); float ebClear = 0.0; bool ebLine = ebM.w > 0.5;
  { float l = dot( ebC, vec3( 0.2126, 0.7152, 0.0722 ) ); ebC = mix( ebC, ebTint.rgb * l, ebTint.a * ebT.a ); }
  if ( ! ebLine ) ebFace( ebC, ebClear );
  diffuseColor.rgb = ebC * mix( mix( vec3( 0.60, 0.54, 0.70 ), vec3( 1.0 ), smoothstep( 0.0, 1.0, ebM.x ) ), vec3( 1.0 ), max( ebClear, ebM.y ) );`;
// after the light of look.js: `alb col lit sun shade N E L` are its own names
const AFTER = `
  if ( ebLine ) { float l = dot( alb, vec3( 0.3, 0.59, 0.11 ) ); vec3 c = max( mix( vec3( l ), alb, 1.45 ), vec3( 0.0 ) ); col = mix( c * mix( vec3( 0.20, 0.15, 0.24 ), vec3( 0.42, 0.27, 0.32 ), clamp( l * 1.6, 0.0, 1.0 ) ), alb * 0.8, ebM.y ); }
  else {
    col = mix( col, alb * mix( shade, sun, 0.78 ), ebClear * 0.85 ); // eyes stay clear in the shade
    if ( ebM.z > 0.02 ) { float b = dot( reflect( - E, N ), normalize( L + vec3( 0.0, 0.9, 0.0 ) ) ), g = ebM.z; col += ( alb * 0.55 + 0.45 ) * sun * g * ( 0.75 * smoothstep( 0.90, 0.93, b ) + 0.16 * smoothstep( 0.45, 0.75, b ) ) * ( 0.45 + 0.55 * lit ); } // bamboo, copper, glaze: one clear stroke of light
    col = mix( col, alb * ( 1.05 + 0.75 * ebGlow ), ebM.y * ( 0.35 + 0.65 * ebGlow ) );
  }
  col = mix( col, ebFlash.rgb, ebFlash.a );`;
const COMPOSE = 'vec3 outgoingLight = skFog( col, skW );';

const HUE = { plain: [0, 0, 0, 0], dawn: [1.55, 0.86, 0.72, 0.42], jade: [0.42, 1.12, 1.05, 0.55], moon: [1.02, 1.16, 1.62, 0.6] }; // what a tint does to grey, and how much of it

export function createSkin(look) {
  const base = look.toon({ kind: 'cloth', gloss: 1 });
  // the numbers of one creature; form: its face; everything that moves is changed in place
  function make(form, hue = 'plain') {
    const m = base.clone(), F = form.face || {}, E = { ...FACE.eye, ...F.eye, colors: { ...FACE.eye.colors, ...F.eye?.colors } }, D = Math.PI / 180;
    const U = m.eb = {
      ebWide: { value: form.line ?? 1 }, ebOwn: { value: form.h * 0.8 + 0.25 }, ebTint: { value: v4(HUE[hue] || HUE.plain) }, ebFade: { value: 1 }, ebGlow: { value: form.glow ?? 0.5 }, ebFlash: { value: v4([1, 1, 1, 0]) },
      ebEc: { value: v3([1e3, 0, 0]) }, ebEr: { value: v3([1, 0, 0]) }, ebEu: { value: v3([0, 1, 0]) }, ebEn: { value: v3([0, 0, 1]) }, ebEs: { value: v4([E.n, E.iris[0], E.iris[1], E.pupil]) }, ebEl: { value: v4([E.line, E.low, E.flick ?? 0.12, E.slit]) },
      ebEq: { value: v4([1.4, 0, -1.4, 0]) }, ebEm: { value: v4([0, 0, 0, 0]) }, ebEg: { value: v4([0, 0, 1, E.shine]) }, ebI0: { value: col(E.colors.top) }, ebI1: { value: col(E.colors.low) }, ebI2: { value: col(E.colors.pupil) }, ebW: { value: col(E.colors.white) }, ebK: { value: col(E.colors.line) },
      ebB: { value: v4([0, 0, 1, 0]) }, ebBc: { value: col('#456') }, ebMc: { value: v3([0, 1e3, 0]) }, ebMu: { value: v3([0, 1, 0]) }, ebMn: { value: v3([0, 0, 1]) }, ebMs: { value: v4([0, 0, 0, 0]) }, ebMq: { value: v4([0, 1, 0, 0]) }, ebMk: { value: col('#5A3030') }, ebMi: { value: col('#7A2A32') }, ebMt: { value: col('#E88A86') }, ebNs: { value: v4([0, 0, 0, 0]) }, ebNc: { value: col('#E59A8C') }, ebH: { value: v4([1e3, 0, 0, 1]) }, ebHc: { value: v4([1, 0.5, 0.5, 0]) },
    };
    if (F.eye !== null) { // which way the eye looks: out = degrees to the side, up = degrees up, turn = the eye tilted in its own plane
      const a = E.out * D, b = E.up * D, n = v3([Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]), r = v3([Math.cos(a), 0, -Math.sin(a)]), u = new Vector3().crossVectors(n, r), c = Math.cos(E.turn * D), s = Math.sin(E.turn * D);
      U.ebEc.value.set(...E.at); U.ebEr.value.copy(r).multiplyScalar(c).addScaledVector(u, s).divideScalar(E.w); U.ebEu.value.copy(u).multiplyScalar(c).addScaledVector(r, -s).divideScalar(E.h); U.ebEn.value.copy(n).divideScalar(E.deep);
    }
    const B = F.brow; if (B) { U.ebB.value.set(B.at[0], B.at[1], B.long ?? 0.35, B.thick ?? 0.12); U.ebBc.value.set(B.color); }
    const O = F.mouth; if (O) { const a = (O.up ?? 0) * D; U.ebMc.value.set(0, ...O.at); U.ebMu.value.set(0, Math.cos(a), -Math.sin(a)); U.ebMn.value.set(0, Math.sin(a), Math.cos(a)).divideScalar(O.deep ?? 0.05); U.ebMs.value.set(O.w, O.smile ?? 0.3, O.cat ?? 1, O.line ?? 0.07); if (O.color) U.ebMk.value.set(O.color); if (O.inside) U.ebMi.value.set(O.inside); if (O.tongue) U.ebMt.value.set(O.tongue); }
    const S = F.nose; if (S) { U.ebNs.value.set(S.y, S.w, S.h, S.stem ?? 1); U.ebNc.value.set(S.color); }
    const H = F.blush; if (H) { U.ebH.value.set(...H.at, H.r); const c = col(H.color); U.ebHc.value.set(c.r, c.g, c.b, H.k ?? 0.4); }
    m.onBeforeCompile = function (p) {
      base.onBeforeCompile.call(this, p); Object.assign(p.uniforms, U); const full = p.fragmentShader.includes(COMPOSE);
      p.vertexShader = p.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`).replace('#include <begin_vertex>', '#include <begin_vertex>\n ebO = position; ebT = tone; ebM = mat;').replace('#include <project_vertex>', HULL);
      if (full) p.vertexShader = p.vertexShader.replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += skSun * ebOwn; // its own ragged shadow is left out, only that of the world falls on it\n#endif\n#include <shadowmap_vertex>');
      p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_PARS}`).replace('#include <color_fragment>', PAINT);
      p.fragmentShader = full ? p.fragmentShader.replace(COMPOSE, `${AFTER}\n  ${COMPOSE}`) : p.fragmentShader.replace('#include <opaque_fragment>', 'if ( ebLine ) outgoingLight = diffuseColor.rgb * 0.3; else outgoingLight = mix( outgoingLight, diffuseColor.rgb, max( ebClear * 0.8, ebM.y ) );\n #include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return `${base.customProgramCacheKey.call(this)}eb`; };
    return m;
  }
  const setHue = (m, hue) => m.eb.ebTint.value.set(...(HUE[hue] || HUE.plain));
  return { make, setHue };
}
