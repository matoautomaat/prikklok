// ECHO ISLES, the living snowman: his face. Nothing of it is painted: it is worked out for every dot of the screen at places of the resting shape, so it stays
// sharp right before the lens and can feel everything. Two melon seeds with a light point, two strokes of a brush for brows, a mouth, a blush, a bead of ice.
// And his snow: blue where the light goes through it, a few grains that catch the sun, never a shine.
//   const f = createFace(material)      f.set(mood)      f.step(dt)      f.now = what it shows now (names in KEYS)
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
export const KEYS = ['lid', 'joy', 'browy', 'slant', 'smile', 'open', 'blush', 'size', 'wet', 'drop']; // drop: how far the lid hangs, outside low
//                 lid  joy  browy slant smile open blush size wet drop       joy 1 = happy bows, -1 = squeezed shut
export const FACES = {
  calm:    [0.00, 0.0, 0.10, 0.10, 0.62, 0.00, 0.60, 1.00, 0.0, 0.0],
  happy:   [0.00, 1.0, 0.55, 0.15, 1.00, 0.85, 1.00, 1.00, 0.0, 0.0],
  glad:    [0.00, 0.0, 0.50, 0.20, 1.00, 0.55, 0.90, 1.08, 0.0, 0.0],
  proud:   [0.00, 1.0, 0.95, -0.1, 0.95, 0.00, 1.00, 1.00, 0.0, 0.0],
  sad:     [0.00, 0.0, 0.25, 1.00, -0.95, 0.0, 0.35, 1.06, 1.0, 0.75],
  worried: [0.00, 0.0, 0.55, 0.80, -0.35, 0.10, 0.40, 1.04, 0.3, 0.0],
  wow:     [0.00, 0.0, 1.00, 0.20, 0.00, 0.95, 0.75, 1.20, 0.0, 0.0],
  look:    [0.00, 0.0, 0.70, 0.30, 0.15, 0.18, 0.60, 1.10, 0.0, 0.0],
  tickle:  [0.45, 0.0, 0.80, 0.50, -0.2, 0.45, 0.70, 1.00, 0.2, 0.0],
  tight:   [0.00, -1., -0.2, 0.10, 0.10, 0.35, 0.90, 1.00, 0.0, 0.0],
  tired:   [0.55, 0.0, 0.20, 0.45, -0.1, 0.00, 0.45, 1.00, 0.0, 0.0],
  sleep:   [0.97, 0.0, 0.00, 0.10, 0.30, 0.12, 0.65, 1.00, 0.0, 0.0],
  sing:    [0.00, 0.0, 0.60, 0.30, 0.25, 0.55, 0.85, 1.00, 0.0, 0.0],
};
const PARS = `
uniform vec4 pfA, pfB, pfC, pfD; // A lid joy browy slant · B smile open blush size · C where he looks x y, wet, drop · D time, sad blue, rolled up, boots tucked in
float pfRed = 0.0; // how much blush lies here: it is snow all the same
float pfK( float d, float px ) { return clamp( 0.5 - d / px, 0.0, 1.0 ); }
void pfFace( inout vec3 c0, inout float clear0 ) {
  float here = 1.0 - smoothstep( 0.04, 0.26, pfD.z ), clear = clear0; vec3 c = c0; if ( here <= 0.0 || ebM.z > 0.5 || ebO.z < 0.06 || ebO.y < 0.615 || ebO.y > 0.872 || ebM.y > 0.1 ) return;
  vec2 p = ebO.xy; float s = p.x < 0.0 ? -1.0 : 1.0, px = max( length( fwidth( p ) ) * 0.8, 0.0006 ), a; vec2 q = vec2( abs( p.x ), p.y );
  if ( length( p - vec2( 0.0, 0.738 ) ) < 0.024 ) return; // the berry
  c = mix( c, vec3( 0.88, 0.93, 0.985 ), 0.8 * smoothstep( 0.06, 0.13, ebO.z ) * smoothstep( 0.612, 0.632, p.y ) * smoothstep( 0.872, 0.84, p.y ) ); // his face is wiped smooth
  pfRed = pfB.z * 0.60 * smoothstep( 1.0, 0.1, length( ( q - vec2( 0.150, 0.700 ) ) / vec2( 0.052, 0.036 ) ) ); c = mix( c, vec3( 0.98, 0.33, 0.30 ), pfRed );
  // the eyes
  const vec2 E = vec2( 0.095, 0.758 ); const float W = 0.0335, H = 0.0430; float joy = clamp( abs( pfA.y ) * 2.0 - 1.0, 0.0, 1.0 ), lid = max( pfA.x, min( 1.0, abs( pfA.y ) * 2.0 ) );
  vec2 e = vec2( p.x - s * E.x - pfC.x, p.y - E.y - pfC.y ), o = vec2( e.x * s, e.y ); float h = H * pfB.w * ( 1.0 - 0.93 * lid ), w = W * pfB.w * ( 1.0 + 0.10 * lid ), y = ( o.y + 0.010 * lid ) / h, tap = y > 0.0 ? 1.0 - 0.20 * y * y : 1.0;
  float d = ( length( vec2( o.x / ( w * tap ), y ) ) - 1.0 ) * min( w, h ); a = pfK( d, px ) * ( 1.0 - joy );
  float lidY = H * pfB.w * ( 1.02 - 0.62 * pfC.w ) - o.x * ( 0.62 * pfC.w ); a *= pfK( o.y - lidY, px );
  if ( a > 0.0 ) {
    vec3 k = mix( vec3( 0.010, 0.006, 0.012 ), vec3( 0.16, 0.050, 0.030 ), smoothstep( 0.35, -0.9, y ) * smoothstep( -0.0125, -0.003, d ) * 0.9 ); vec2 g = e - pfC.xy * 0.35; float big = 1.0 - lid; // a warm glow along the lower edge
    k = mix( k, vec3( 1.0 ), pfK( ( length( ( g - vec2( -0.0090, 0.0165 ) ) / vec2( 0.85, 1.12 ) ) - 0.0105 ) * 1.0, px ) * smoothstep( 0.2, 0.6, big ) ); k = mix( k, vec3( 0.80, 0.90, 1.0 ), 0.9 * pfK( length( g - vec2( 0.0110, -0.0150 ) ) - 0.0052, px ) * big );
    float wet = pfC.z; if ( wet > 0.01 ) { float ww = -0.0300 + 0.0016 * sin( e.x * 170.0 + pfD.x * 2.2 ); k = mix( k, vec3( 0.62, 0.82, 1.0 ), wet * 0.85 * pfK( e.y - ww, px * 2.0 ) ); }
    c = mix( c, k, a ); clear = max( clear, a );
  }
  a = pfK( abs( o.y - lidY ) - 0.0030, px ) * pfK( abs( o.x ) - W * 1.02, px ) * smoothstep( 0.15, 0.4, pfC.w ); c = mix( c, vec3( 0.16, 0.20, 0.36 ), a * 0.8 );
  if ( joy > 0.0 ) { // a happy bow, or squeezed: > <
    float bow = o.y - 0.0145 + 19.0 * o.x * o.x, l = pfA.y > 0.0 ? max( abs( bow ) / sqrt( 1.0 + 1444.0 * o.x * o.x ) - 0.0068 * ( 1.0 - 0.35 * abs( o.x ) / W ), abs( o.x ) - W * 1.10 ) : max( abs( abs( o.y ) - 0.62 * ( o.x + W * 0.80 ) ) * 0.85 - 0.0052, abs( o.x ) - W * 0.85 );
    a = pfK( l, px ) * joy; c = mix( c, vec3( 0.014, 0.009, 0.016 ), a ); clear = max( clear, a );
  }
  // two strokes of a brush
  o = vec2( q.x - E.x - 0.002, p.y - 0.8240 - 0.012 * pfA.z ); float u = o.x / 0.0205; o.y += pfA.w * 0.0115 * u; a = pfK( ( length( vec2( u, o.y / 0.0078 ) ) - 1.0 ) * 0.0070, px ); c = mix( c, vec3( 0.055, 0.060, 0.125 ), a * 0.88 ); clear = max( clear, a * 0.7 );
  // the mouth
  float sm = pfB.x, op = pfB.y, away = smoothstep( 3.2, 5.0, distance( cameraPosition, skW ) ), mw = 0.0400 * ( 1.0 + 0.14 * away ) * mix( 0.52, 1.0, clamp( abs( sm ) * 1.3, 0.0, 1.0 ) ), m = p.x / mw, top = 0.6745 + sm * ( 13.5 * p.x * p.x - 0.0070 ) + op * 0.0110;
  if ( op > 0.03 && abs( m ) < 1.05 ) {
    float r = sqrt( max( 0.0, 1.0 - m * m ) ), up = top + ( 1.0 - clamp( sm * 1.6, 0.0, 1.0 ) ) * op * 0.0115 * r, low = top - op * 0.0400 * r; a = pfK( max( p.y - up, low - p.y ), px ) * step( abs( m ), 1.0 );
    vec3 k = mix( vec3( 0.21, 0.020, 0.032 ), vec3( 0.90, 0.24, 0.23 ), pfK( length( vec2( p.x * 0.80, p.y - low + 0.0045 ) ) - 0.0150 * op, px * 1.5 ) ); c = mix( c, k, a ); clear = max( clear, a );
  }
  a = pfK( max( abs( p.y - top ) * 0.9 - 0.0036 * ( 1.0 + 0.50 * away ) * ( 1.0 - 0.45 * m * m ), abs( p.x ) - mw ), px ) * ( 1.0 - smoothstep( 0.2, 0.5, op ) * step( sm, 0.3 ) ); c = mix( c, vec3( 0.13, 0.018, 0.040 ), a );
  // a tear is a bead of ice: it stays where it is
  if ( pfC.z > 0.45 ) { vec2 t = p - vec2( 0.112, 0.7120 ); t.x /= 1.0 - clamp( t.y * 42.0, -0.2, 0.85 ); float k = pfK( length( t ) - 0.0110 * smoothstep( 0.45, 0.9, pfC.z ), px ); c = mix( c, mix( vec3( 0.32, 0.62, 0.98 ), vec3( 0.88, 0.97, 1.0 ), smoothstep( 0.006, -0.008, t.x + t.y ) ), k ); c = mix( c, vec3( 1.0 ), k * pfK( length( t - vec2( -0.0035, 0.0030 ) ) - 0.0026, px ) ); clear = max( clear, k ); }
  c0 = mix( c0, c, here ); clear0 = mix( clear0, clear, here ); pfRed *= here; // a ball of snow has no face: it goes as a whole and comes as a whole
}
float pfH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
`;
// after the light of look.js (`alb col lit sun shade N E L` are its names): what only snow does
const SNOW = `
  { float lo = min( alb.r, min( alb.g, alb.b ) ), sn = ( ebLine || ebM.y > 0.02 ) ? 0.0 : ( pfRed > 0.0 ? 1.0 : smoothstep( 0.42 - 0.27 * pfD.z, 0.62 - 0.34 * pfD.z, lo ) * step( alb.r, alb.b + 0.03 ) ) * ( 1.0 - ebClear );
    if ( sn > 0.0 ) {
      float ball = pfD.z, own = mix( lit, smoothstep( 0.50 - e * 0.4, 0.50 + e, h ), ball ); // rolled up no shadow of his own bowl and arms runs over him
      alb = mix( alb, vec3( 0.90, 0.94, 0.99 ), ( pfRed > 0.0 ? 0.0 : sn ) * ball );
      float f = 1.0 - max( dot( N, E ), 0.0 ), day = clamp( dot( sun, vec3( 0.4 ) ), 0.0, 1.0 ) * ( 1.0 - skNight ), so = smoothstep( -0.34, 1.02, dot( N, L ) ), g3 = dot( sun, vec3( 0.333 ) ); // light goes a little way into snow: no hard edge
      vec3 su = mix( sun, vec3( g3 ), 0.65 ) * mix( 0.85, 1.62, skNight ), dim = mix( shade, vec3( dot( shade, vec3( 0.3, 0.59, 0.11 ) ) ) * vec3( 0.84, 1.0, 1.24 ), 0.62 ) * mix( 1.22, 1.75, skNight );
      vec3 c = alb * mix( dim, su, 0.80 * so + 0.20 * own * so ); c += vec3( 0.10, 0.15, 0.24 ) * f * f * 0.85 * day; // soft: light comes through its edge
      c = mix( c, dot( c, vec3( 0.24, 0.58, 0.18 ) ) * vec3( 0.74, 0.94, 1.36 ), skNight * 0.70 ); // the night colour of look.js, once more: moonlit snow
      c += alb * vec3( 0.062, 0.090, 0.165 ) * skNight * ( 0.62 + 0.38 * N.y ) * ( 1.0 - 0.35 * so ); // snow keeps the light of the whole night sky: its shade is blue, never grey
      vec3 d = skMine.xyz - skW; float q = max( glim.r, max( glim.g, glim.b ) ), side = mix( 1.0, mix( 0.45, 1.20, smoothstep( -0.55, 0.60, dot( N, d / max( length( d ), 0.05 ) ) ) ), clamp( skMine.w, 0.0, 1.0 ) * smoothstep( 6.6, 4.0, length( d ) ) ); // lamps and lanterns fall on snow as on everything; away from your lantern he stays blue
      c += alb * glim * side * mix( 1.0, 0.92 * ( 1.0 - exp( - q * 1.09 ) ) / max( q, 0.001 ), skNight );
      vec3 g = floor( ebO * 95.0 ); float k = pfH( g + 7.0 ), r = length( fract( ebO * 95.0 ) - 0.5 ); c += step( 0.955, k ) * smoothstep( 0.34, 0.12, r ) * pow( max( 0.0, sin( k * 900.0 + dot( E, vec3( 31.0, 23.0, 27.0 ) ) ) ), 10.0 ) * 0.9 * day * so * smoothstep( 0.0035, 0.0010, length( fwidth( ebO ) ) );
      col = mix( col, c, sn * mix( 0.88, 1.0, max( ball, skNight ) ) ); col = mix( col, col * vec3( 0.80, 0.90, 1.06 ), sn * pfD.y ); } }`;
// Rolled up he IS a ball: every point of his snow goes to its place on it, his scarf lies round it as one band, arms, leaves, berry and boots go inside.
// pfT (pal.js): where that place is, and what the point belongs to: 0 bowl and twig, 1 snow, 2 goes inside, 3 boots, 4 scarf and bell
const HEAD = 'attribute vec4 pfT; uniform vec4 pfD;';
const TURN = `if ( pfT.w > 0.5 && pfT.w < 1.5 && pfD.z > 0.0 ) objectNormal = normalize( mix( objectNormal, mat3( getBoneMatrix( 0.0 ) ) * ( pfT.xyz - vec3( 0.0, 0.30, 0.0 ) ) * 3.0, pfD.z ) );`;
const MOVE = `if ( pfT.w > 0.5 ) { float k = pfT.w > 2.5 && pfT.w < 3.5 ? pfD.w : pfT.w > 1.5 && pfT.w < 2.5 ? min( 1.0, pfD.z * 6.0 ) : pfD.z; if ( k > 0.0 ) transformed = mix( transformed, ( getBoneMatrix( 0.0 ) * vec4( pfT.xyz, 1.0 ) ).xyz, k ); }`;
export function createFace(mat) {
  const V = () => ({ value: new THREE.Vector4() }), U = { pfA: V(), pfB: V(), pfC: V(), pfD: V() }, was = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  mat.onBeforeCompile = function (p, r) {
    was.call(this, p, r); Object.assign(p.uniforms, U); const F = p.fragmentShader, put = 'vec3 ebC = ebSkin( ebClear );', end = 'if ( ebSoak.a != 0.0 )'; if (!F.includes(put)) console.warn('snow: his face has no place in the shader');
    p.vertexShader = p.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>\n${TURN}`).replace('#include <skinning_vertex>', `#include <skinning_vertex>\n${MOVE}`);
    p.fragmentShader = F.replace('void main() {', `${PARS}\nvoid main() {`).replace(put, `${put} pfFace( ebC, ebClear );`).replace(end, `${SNOW}\n  ${end}`);
  };
  mat.customProgramCacheKey = function () { return `${key.call(this)}snowpal`; };
  const now = Float32Array.from(FACES.calm), aim = Float32Array.from(FACES.calm); let blink = 0, wait = 2, t = 0;
  return {
    now, U, gaze: [0, 0], sad: 0, ball: 0, boots: 0, still: false,
    set(name, k = 1) { const f = FACES[name] || FACES.calm; for (let i = 0; i < now.length; i++) aim[i] = FACES.calm[i] + (f[i] - FACES.calm[i]) * k; return this; },
    put(key, v) { const i = KEYS.indexOf(key); aim[i] = v; return this; }, // after set(): one thing of it by hand (a singing mouth)
    snap() { now.set(aim); blink = 0; return this; },
    step(dt) {
      t += dt; const k = Math.min(1, dt * 13); for (let i = 0; i < now.length; i++) now[i] += (aim[i] - now[i]) * (i === 5 ? Math.min(1, dt * 22) : k);
      if (!this.still && (wait -= dt) < 0) { wait = Math.random() < .2 ? .22 : 1.8 + Math.random() * 3.4; blink = 1; } const b = blink > 0 ? Math.sin(Math.PI * (1 - blink)) : 0; if (blink > 0) blink = Math.max(0, blink - dt * 6.2);
      U.pfA.value.set(Math.max(now[0], b * (1 - Math.min(1, Math.abs(now[1]) * 2))), now[1], now[2], now[3]); U.pfB.value.set(now[4], now[5], now[6], now[7]); U.pfC.value.set(this.gaze[0], this.gaze[1], now[8], now[9]); U.pfD.value.set(t, this.sad, this.ball, this.boots);
    },
  };
}
