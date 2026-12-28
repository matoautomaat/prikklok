// ECHO ISLES: how a creature is drawn. Body and outline are ONE shape and one stroke for the graphics card. The colours come
// from its own small picture (painted eyes and all); lids, moods, where it looks and an open mouth are worked out for every dot of
// the screen on top of that, at the places the kit measured, so they stay sharp and move without a second picture.
//
// Every point carries: position, normal, uv, skinIndex, skinWeight and
//   mat   glow, shine, line (0 = body, 1 = the outline), - 
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';

const { Vector3, Vector4, Color, BufferAttribute } = THREE;
const v3 = a => new Vector3(...a), v4 = a => new Vector4(...a), col = c => new Color(c);

// ------------------------------------------------------------------ the shape
// f: { P, N, UV, M, J, W, I, ranges: [[first index, count], ...] } (near, middle, far) as plain lists; the outline is the same
// points once more, seen from behind and pushed out (points in one place have one normal, so the line has no gaps)
export function shapeOf(f) {
  const n = f.P.length / 3, m = n * 2, g = new THREE.BufferGeometry(), put = (name, size, Kind, a, norm) => { const o = new Kind(m * size); o.set(a); o.set(a, n * size); g.setAttribute(name, new BufferAttribute(o, size, norm)); return o; };
  put('position', 3, Float32Array, f.P); const nn = new Int8Array(m * 4); for (let i = 0; i < m; i++) for (let j = 0; j < 3; j++) nn[i * 4 + j] = f.N[i % n * 3 + j]; // four bytes a point: whole words are quick
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nn, 4), 3, 0, true)); put('uv', 2, Uint16Array, f.UV, true);
  const M = put('mat', 4, Uint8Array, f.M, true); for (let i = 0; i < n; i++) { M[i * 4 + 2] = 0; M[(n + i) * 4 + 2] = 255; } put('skinIndex', 4, Uint8Array, f.J, false); put('skinWeight', 4, Uint8Array, f.W, true);
  const idx = new (m > 65535 ? Uint32Array : Uint16Array)(f.ranges.reduce((s, r) => s + r[1] * 2, 0)), out = []; let k = 0;
  for (const [a, c] of f.ranges) { out.push([k, c, c * 2]); for (let i = a; i < a + c; i++) idx[k++] = f.I[i]; for (let i = a; i < a + c; i += 3) { idx[k++] = f.I[i] + n; idx[k++] = f.I[i + 2] + n; idx[k++] = f.I[i + 1] + n; } }
  g.setIndex(new BufferAttribute(idx, 1)); g.userData.ranges = out; g.boundingSphere = new THREE.Sphere(new Vector3(0, f.h / 2, 0), f.h * 1.2 + f.r); return g;
}

// ------------------------------------------------------------------ the face
// face (from the pack, metres of the resting shape): eyes [left, right] = { at, n: where it looks, up, w, h: halves }, lid: colour;
// from <id>.js if wanted: line (thickness, of an eye), dark (its colour), gaze (how far the iris moves), mouth { at, n, w, h, color, tongue }
const FACE_PARS = `
uniform vec3 ebEc[ 2 ], ebEr[ 2 ], ebEu[ 2 ], ebEn[ 2 ], ebLid, ebK, ebMc, ebMr, ebMu, ebMn, ebMi, ebMt; uniform vec4 ebEq, ebEm, ebEg;
float ebA( float d, float px ) { return clamp( d / px + 0.5, 0.0, 1.0 ); }
vec3 ebSkin( out float clear ) {
  int i = ebO.x > ebEg.w ? 0 : 1; vec3 q = ebO - ebEc[ i ]; vec2 e = vec2( dot( q, ebEr[ i ] ), dot( q, ebEu[ i ] ) ), dx = dFdx( ebUv ), dy = dFdy( ebUv ), ex = dFdx( e ), ey = dFdy( e ), uv = ebUv; float r = dot( e, e ), px = max( length( vec2( ex.y, ey.y ) ), 0.001 ); clear = 0.0;
  bool eye = abs( dot( q, ebEn[ i ] ) ) < 1.0 && r < 1.7 && ebM.z < 0.5;
  if ( eye && r < 1.0 ) { // it looks aside: the painted iris is moved inside the eye
    float t = ex.x * ey.y - ex.y * ey.x, k = 1.0 - r; vec2 m = ebEg.xy * k * ( 2.0 - k ); if ( abs( t ) > 1e-10 ) uv -= ( dx * ( m.x * ey.y - m.y * ey.x ) + dy * ( ex.x * m.y - ex.y * m.x ) ) / t;
  }
  vec3 c = textureGrad( ebMap, uv, dx, dy ).rgb;
  if ( eye ) {
    float x = e.x, w = max( 0.0, 1.0 - x * x ), top = ebEq.x + ebEq.y * x + ebEm.x * w, low = ebEq.z + ebEm.y * w, dE = ( 1.13 - sqrt( r ) ), d = min( top - e.y, e.y - low ), in1 = ebA( dE, 0.10 + px );
    clear = in1 * ebA( d, px ); float line = ebA( ebEg.z * ( 1.0 - 0.35 * x * x ) - abs( d ), px ) * ebA( 1.02 - abs( x ), px * 2.0 ) * step( min( top, 1.3 - low ), 1.25 );
    c = mix( c, ebLid * ( 0.94 + 0.10 * smoothstep( 1.0, -0.6, e.y ) ), in1 * ebA( - d, px ) ); c = mix( c, ebK, line * in1 );
  }
  if ( ebEm.z > 0.02 ) { // the mouth opens
    vec3 k = ebO - ebMc; if ( abs( dot( k, ebMn ) ) < 1.0 ) { vec2 m = vec2( dot( k, ebMr ), dot( k, ebMu ) ); m.y = ( m.y + 0.55 * ebEm.z ) / ebEm.z; float pm = max( fwidth( m.y ), 0.001 ), d = 1.0 - sqrt( m.x * m.x * ( 1.0 + 0.5 * step( m.y, 0.0 ) * m.y * m.y ) + m.y * m.y );
      c = mix( c, mix( ebMi, ebMt, ebA( 0.62 - length( vec2( m.x * 0.9, m.y + 0.75 ) ), pm * 2.0 ) ), ebA( d, pm ) ); clear = max( clear, ebA( d, pm ) * 0.5 ); }
  }
  return c;
}`;

// ------------------------------------------------------------------ the material: look.js' own shading, with our points and face in it
const VERT_PARS = 'attribute vec4 mat; varying vec4 ebM; varying vec3 ebO; varying vec2 ebUv; uniform float ebWide, ebOwn; uniform vec4 ebHand; varying vec3 ebP;';
const HULL = `#include <project_vertex>
  ebP = vec3( gl_Position.x * projectionMatrix[ 1 ][ 1 ] / projectionMatrix[ 0 ][ 0 ], gl_Position.yw );
  if ( mat.z > 0.5 ) { float l = length( mvPosition.xyz ), w = ebWide * 0.00235 * l / projectionMatrix[ 1 ][ 1 ] * clamp( pow( 5.0 / l, 0.55 ), 0.0, 1.5 ) * smoothstep( 60.0, 30.0, l ); vec4 q = mvPosition; q.xyz += normalize( transformedNormal ) * w; gl_Position = projectionMatrix * q; gl_Position.z += 0.00025 * gl_Position.w; }`;
// How a beaten one goes (combat/view_death.js): ebEnd = how far (0 = not at all), fineness of the grain (below 0: sharp pieces), its share, width of the rim;
// ebEndA = the way it runs through the resting shape; ebEndC = colour of the rim, its strength (below 0: from the middle to both sides)
const END_PARS = `
uniform vec4 ebEnd, ebEndA, ebEndC;
float ebH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float ebNoise( vec3 p ) {
  if ( ebEnd.y < 0.0 ) { p = ( p + p.yzx * 0.45 ) * - ebEnd.y; return ebH( floor( p ) + 40.0 ); }
  p = p * ebEnd.y + 40.0; vec3 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( ebH( i ), ebH( i + vec3( 1, 0, 0 ) ), f.x ), mix( ebH( i + vec3( 0, 1, 0 ) ), ebH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( ebH( i + vec3( 0, 0, 1 ) ), ebH( i + vec3( 1, 0, 1 ) ), f.x ), mix( ebH( i + vec3( 0, 1, 1 ) ), ebH( i + 1.0 ), f.x ), f.y ), f.z );
}`;
const FRAG_PARS = `varying vec4 ebM; varying vec3 ebO; varying vec2 ebUv; uniform sampler2D ebMap; uniform vec4 ebTint; uniform float ebFade, ebGlow, ebEdge, ebCut, ebLeft; uniform vec4 ebFlash, ebHole, ebSoak, ebMoon; varying vec3 ebP;${END_PARS}${FACE_PARS}`;
const PAINT = `
  if ( ebFade < 0.995 && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) >= ebFade ) discard; // comes and goes as fine grain
  if ( ebHole.w > 0.0 && ebP.z < ebHole.w ) { vec2 k = ( ebP.xy / ebP.z - ebHole.xy ) / ebHole.z; k.y *= 0.8; if ( max( ebLeft, smoothstep( 0.72, 1.0, length( k ) ) ) <= fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard; } // GIANT: what of it stands between the lens and you opens round you
  if ( ebP.z < ebCut && ebCut - ebP.z > 0.5 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard; // GIANT: what of it is right before the lens is not there at all, instead of a screen full of grain
  float ebRim = 0.0;
  if ( ebEnd.x > 0.0 ) { float f = dot( ebO, ebEndA.xyz ) + ebEndA.w; if ( ebEndC.a < 0.0 ) f = abs( f ); f += ebEnd.z * ebNoise( ebO ); if ( f < ebEnd.x ) discard; ebRim = 1.0 - smoothstep( 0.0, ebEnd.w, f - ebEnd.x ); }
  float ebClear; vec3 ebC = ebSkin( ebClear ); bool ebLine = ebM.z > 0.5;
#ifdef DOUBLE_SIDED
  if ( ebLine && ! gl_FrontFacing ) discard; // the dark line stays a line
#endif
  { float l = dot( ebC, vec3( 0.2126, 0.7152, 0.0722 ) ), h = max( ebC.r, max( ebC.g, ebC.b ) ), z = ( h - min( ebC.r, min( ebC.g, ebC.b ) ) ) / max( h, 0.01 ); ebC = mix( ebC, ebTint.rgb * l, ebTint.a * smoothstep( 0.12, 0.6, z ) * ( 1.0 - ebClear ) ); } // another hue: what is white stays white
  diffuseColor.rgb = ebC;`;
// after the light of look.js: `alb col lit sun shade N E L` are its own names
const AFTER = `
  if ( ebLine ) { float l = dot( alb, vec3( 0.3, 0.59, 0.11 ) ); vec3 c = max( mix( vec3( l ), alb, 1.45 ), vec3( 0.0 ) ); col = mix( c * mix( vec3( 0.20, 0.15, 0.24 ), vec3( 0.42, 0.27, 0.32 ), clamp( l * 1.6, 0.0, 1.0 ) ), alb * 0.8, ebM.x ); }
  else {
    col += alb * sun * 0.24 * ( 1.0 - lit ); // friendly shade: never dark, it keeps its own colour
    col = mix( col, alb * mix( shade, sun, 0.78 ), ebClear * 0.85 ); // eyes stay clear in the shade
    if ( ebM.y > 0.02 ) { float b = dot( reflect( - E, N ), normalize( L + vec3( 0.0, 0.9, 0.0 ) ) ), g = ebM.y; col += ( alb * 0.55 + 0.45 ) * sun * g * ( 0.75 * smoothstep( 0.90, 0.93, b ) + 0.16 * smoothstep( 0.45, 0.75, b ) ) * ( 0.45 + 0.55 * lit ); } // bamboo, copper, glaze: one clear stroke of light
    col = mix( col, alb * ( 1.05 + 0.75 * ebGlow ), ebM.x * ( 0.35 + 0.65 * ebGlow ) );
  }
  if ( ebSoak.a != 0.0 ) { float l = dot( col, vec3( 0.3, 0.59, 0.11 ) ), f = 1.0 - max( dot( N, E ), 0.0 ); col = mix( col, ebSoak.rgb * ( 0.3 + 1.25 * l ) + ( 0.35 + 0.65 * ebSoak.rgb ) * f * f * f * 0.7, ( ebSoak.a > 0.0 ? ebSoak.a : min( 0.9, - ebSoak.a * smoothstep( 0.3, 0.8, f ) ) ) * ( 1.0 - 0.85 * ebClear ) ); } // in the colour of an element: light and shade stay, the eyes stay clear; below 0 (a giant) only round the edge, or the colours mix to mud
  if ( ebMoon.a > 0.0 ) { float f = 1.0 - max( dot( N, E ), 0.0 ), k = ebLine ? 0.8 : smoothstep( 0.56, 0.92, f ) * ( 0.62 + 0.38 * N.y ); col = mix( col, ebMoon.rgb, ebMoon.a * k * ( 1.0 - ebM.x ) * ( 1.0 - ebClear ) ); } // moon in its file: a thin cool edge, for who is dark against a dark sky
  { float a = ebFlash.a; if ( ebEdge > 0.5 ) { float f = 1.0 - max( dot( N, E ), 0.0 ); a = min( 0.95, a * ( 0.3 + 2.2 * smoothstep( 0.3, 0.75, f ) ) ); } col = mix( col, ebFlash.rgb, a ); } // struck: the light lies round the edge, the face stays to be read
  if ( ebRim > 0.0 ) col = mix( col, ebEndC.rgb, ebRim * min( 1.0, abs( ebEndC.a ) ) );`;
const COMPOSE = 'vec3 outgoingLight = skFog( col, skW );';

const HUE = { plain: [0, 0, 0, 0], dawn: [1.55, 0.86, 0.72, 0.42], jade: [0.42, 1.12, 1.05, 0.55], moon: [1.02, 1.16, 1.62, 0.6] }; // what a tint does to grey, and how much of it

export function createSkin(look) {
  const base = look.toon({ kind: 'cloth', gloss: 1 });
  // the numbers of one creature; form: its face; everything that moves is changed in place
  function make(form, hue = 'plain') {
    const m = base.clone(), F = form.face || {}, E = F.eyes, two = f => [0, 1].map(i => E?.[i] ? f(E[i], i) : v3([0, 0, 0])), side = (e, i) => new Vector3().crossVectors(v3(e.up), v3(e.n)).multiplyScalar(i ? -1 : 1), O = F.mouth;
    const U = m.eb = {
      ebMap: { value: form.picture }, ebWide: { value: form.line ?? 1 }, ebOwn: { value: form.h * 0.8 + 0.25 }, ebTint: { value: v4(HUE[hue] || HUE.plain) }, ebFade: { value: 1 }, ebHole: { value: v4([0, 0, 1, 0]) }, ebCut: { value: 0 }, ebLeft: { value: 0 }, // GIANT: where you are on the glass (x times its width to its height), how wide, how far away; 0: no hole. ebLeft: so much of it stays (RIDE: a parasol before you)
      ebGlow: { value: form.glow ?? 0.5 }, ebFlash: { value: v4([1, 1, 1, 0]) }, ebEdge: { value: 0 }, ebMoon: { value: v4(form.moon || [0, 0, 0, 0]) }, ebSoak: { value: v4([1, 1, 1, 0]) }, ebEnd: { value: v4([0, 8, 0, 0.1]) }, ebEndA: { value: v4([0, 1, 0, 0]) }, ebEndC: { value: v4([1, 1, 1, 0]) }, ebHand: { value: v4([0, 0, 0, 0]) }, // where a hand lies on the fur, and how far that gives way (touch.js)
      ebEc: { value: [0, 1].map(i => v3(E?.[i]?.at || [0, 1e3, 0])) }, ebEr: { value: two((e, i) => side(e, i).divideScalar(e.w)) }, ebEu: { value: two(e => v3(e.up).divideScalar(e.h)) }, ebEn: { value: E ? two(e => v3(e.n).divideScalar(Math.max(e.w, e.h) * 1.3)) : [v3([0, 1, 0]), v3([0, 1, 0])] }, // x of an eye = to its outer side
      ebEq: { value: v4([1.4, 0, -1.4, 0]) }, ebEm: { value: v4([0, 0, 0, 0]) }, ebEg: { value: v4([0, 0, F.line ?? 0.1, E?.[1] ? (E[0].at[0] + E[1].at[0]) / 2 : 0]) }, ebLid: { value: col(F.lid || '#888') }, ebK: { value: col(F.dark || '#2A1A20') },
      ebMc: { value: v3([0, 1e3, 0]) }, ebMr: { value: v3([1, 0, 0]) }, ebMu: { value: v3([0, 1, 0]) }, ebMn: { value: v3([0, 0, 1]) }, ebMi: { value: col(O?.color || '#5A1C24') }, ebMt: { value: col(O?.tongue || '#E8837A') },
    };
    if (O) { const a = (O.up ?? 0) * Math.PI / 180, w = O.w; U.ebMc.value.set(...O.at); U.ebMr.value.set(1 / w, 0, 0); U.ebMu.value.set(0, Math.cos(a), -Math.sin(a)).divideScalar(O.h ?? w); U.ebMn.value.set(0, Math.sin(a), Math.cos(a)).divideScalar(O.deep ?? w * 1.5); }
    if (form.both) m.side = 2; // seen from both sides (`both` in its file): the inside of a robe, a wing of one layer
    m.onBeforeCompile = function (p) {
      base.onBeforeCompile.call(this, p); Object.assign(p.uniforms, U); const full = p.fragmentShader.includes(COMPOSE);
      p.vertexShader = p.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`).replace('#include <begin_vertex>', '#include <begin_vertex>\n ebO = position; ebUv = uv; ebM = mat;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n if ( ebHand.w > 0.0 ) { vec3 kh = transformed - ebHand.xyz; transformed -= normalize( objectNormal ) * ebHand.w * exp( - dot( kh, kh ) * 260.0 ); }').replace('#include <project_vertex>', HULL);
      if (full) p.vertexShader = p.vertexShader.replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += skSun * ebOwn; // its own ragged shadow is left out, only that of the world falls on it\n#endif\n#include <shadowmap_vertex>');
      p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_PARS}`).replace('#include <color_fragment>', PAINT);
      p.fragmentShader = full ? p.fragmentShader.replace(COMPOSE, `${AFTER}\n  ${COMPOSE}`) : p.fragmentShader.replace('#include <opaque_fragment>', 'if ( ebLine ) outgoingLight = diffuseColor.rgb * 0.3; else outgoingLight = mix( outgoingLight, diffuseColor.rgb, max( ebClear * 0.8, ebM.x ) );\n #include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return `${base.customProgramCacheKey.call(this)}eb`; };
    return m;
  }
  const setHue = (m, hue) => m.eb.ebTint.value.set(...(HUE[hue] || HUE.plain));
  return { make, setHue };
}
