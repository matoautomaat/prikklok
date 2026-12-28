// WOLKENTUIN, the hundred-year night, film 3: her eye, as large as the screen (one stroke, two triangles). The skin round it is a sculpted picture (art/sky/last_guest/eye.py); the ball, the iris,
// the wet, what she sees in it (you, kneeling, with the hat on) and the pupil that narrows into the eye of a needle are worked out here for every dot, so they are sharp on every screen.
//   const E = await createEye()   E.eye, E.mouth: { scene, set }   E.eye.set({ needle 0..1, wide -1..1 (closed .. torn open), look: [x, y], tear 0..1, lamp, cold 0..1, zoom, t })   E.mouth.set({ smile 0..1, roll, along (the lens goes with the stitches, to the right), lamp, cold, zoom, t })   E.dispose()
import { THREE } from './last_room.js';
const here = p => new URL(p, import.meta.url).href;
const FRAG = `precision highp float; uniform sampler2D skin, form; uniform float asp, needle, wide, tear, lamp, cold, zoom, t; uniform vec2 look; varying vec2 v;
float h1( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n1( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); return mix( mix( h1( i ), h1( i + vec2( 1, 0 ) ), f.x ), mix( h1( i + vec2( 0, 1 ) ), h1( i + 1.0 ), f.x ), f.y ); }
float slot( vec2 p, float w, float h ) { p.y -= clamp( p.y, -h + w, h - w ); return length( p ) - w; }
float hat( vec2 p ) { p.x -= p.y * p.y * 1.6 + p.y * 0.12; return max( abs( p.x ) - 0.034 * ( 1.0 - p.y / 0.13 ), max( -p.y, p.y - 0.13 ) ); }
vec4 at( sampler2D s, vec2 p ) { return texture2D( s, vec2( p.x / 3.4 + 0.5, p.y / 2.125 + 0.5 ) ); }
void main() {
  vec2 s = v * vec2( asp, 1.0 ) * zoom, p = s; p += vec2( 0.0, 0.02 );
  // the lids move: the picture is stretched towards the middle line of the eye, less further away
  float mid = -0.04 - 0.02 * p.x, off = p.y - mid, reach = smoothstep( 1.0, 0.25, abs( off ) ) * smoothstep( 1.35, 0.7, abs( p.x ) ); vec2 q = p; q.y = mid + off * ( 1.0 - wide * ( off > 0.0 ? 0.30 : 0.16 ) * reach );
  vec4 c4 = at( skin, q ); vec3 f = at( form, q ).rgb; vec3 N = vec3( f.xy * 2.0 - 1.0, 0.0 ); N.z = sqrt( max( 0.02, 1.0 - dot( N.xy, N.xy ) ) );
  float in1 = smoothstep( 1.72, 1.52, abs( q.x ) ) * smoothstep( 1.06, 0.80, abs( q.y ) );
  vec3 L = normalize( vec3( -0.62, -0.02, 0.62 ) ), warm = mix( vec3( 1.24, 0.92, 0.60 ), vec3( 0.80, 0.90, 1.06 ), cold ) * lamp, dim = vec3( 0.13, 0.12, 0.19 );
  float l = max( dot( N, L ), 0.0 ); vec3 col = pow( c4.rgb, vec3( 2.3 ) ) * ( dim * 0.75 + warm * ( 0.02 + 1.25 * pow( l, 1.5 ) ) ) * min( f.b * 1.25, 1.1 ); col += warm * 0.10 * pow( max( dot( N, normalize( L + vec3( 0, 0, 1 ) ) ), 0.0 ), 26.0 );
  // ---- the ball
  vec2 o = p - vec2( 0.03, 0.035 ) - look; float r = length( o ), a = atan( o.y, o.x ), R = 0.405; vec3 B = vec3( p.x / 1.3, p.y / 1.3, 0.0 ); B.z = sqrt( max( 0.05, 1.0 - dot( B.xy, B.xy ) ) ); float bl = max( dot( B, L ), 0.0 );
  vec3 w = mix( vec3( 0.72, 0.62, 0.50 ), vec3( 0.62, 0.32, 0.26 ), smoothstep( 0.55, 1.05, abs( p.x ) ) * 0.75 ); { float vn = abs( n1( p * vec2( 5.0, 9.0 ) + n1( p * 14.0 ) * 1.2 ) - 0.5 ); w = mix( w, vec3( 0.62, 0.16, 0.13 ), smoothstep( 0.055, 0.0, vn ) * 0.55 * smoothstep( 0.42, 0.95, abs( p.x ) ) ); }
  vec3 e = w * ( dim * 0.8 + warm * ( 0.03 + 0.62 * bl * bl ) );
  // iris: grey-green with threads of gold, every fibre one of them
  float k = r / R, fib = n1( vec2( a * 26.0, k * 2.4 ) ) * 0.6 + n1( vec2( a * 61.0, k * 4.0 + 9.0 ) ) * 0.4, pull = mix( 0.0, 1.0, needle ); vec3 ir = mix( vec3( 0.13, 0.20, 0.19 ), vec3( 0.36, 0.46, 0.38 ), fib ); ir = mix( ir, vec3( 0.86, 0.56, 0.16 ), smoothstep( 0.52, 0.80, n1( vec2( a * 19.0 + 3.0, k * 1.5 ) ) ) * smoothstep( 0.95, 0.35, k ) * ( 0.45 + 0.45 * pull ) );
  ir *= 0.62 + 0.55 * smoothstep( 0.35, 0.75, k ) ; ir = mix( ir, vec3( 0.03, 0.04, 0.05 ), smoothstep( 0.80, 1.02, k ) * 0.85 ); float cup = max( 0.0, dot( normalize( vec3( -o, 0.25 ) ), L ) ); ir *= dim * 1.2 + warm * ( 0.20 + 1.15 * cup );
  // the pupil: round, then the eye of a needle: a long hole in polished steel
  float d0 = r - mix( 0.165, 0.13, 0.5 + 0.5 * sin( t * 1.3 ) * 0.2 ), d1 = slot( o, 0.034, 0.225 ), d = mix( d0, d1, smoothstep( 0.0, 1.0, needle ) ), px = fwidth( r ) + 0.0015; float st = slot( o + vec2( 0.0, 0.0 ), 0.092, 0.335 ), on = smoothstep( 0.55, 1.0, needle );
  { float u = o.x / 0.092, bev = smoothstep( 0.0, 0.03, d1 ); vec3 steel = mix( vec3( 0.10, 0.11, 0.14 ), vec3( 0.95, 0.82, 0.66 ) * lamp, pow( max( 0.0, 1.0 - abs( u + 0.55 ) * 1.6 ), 2.0 ) ) + vec3( 0.55, 0.60, 0.75 ) * 0.30 * pow( max( 0.0, 1.0 - abs( u - 0.72 ) * 3.0 ), 2.0 ); steel *= 0.35 + 0.65 * bev; ir = mix( ir, steel, on * smoothstep( px, -px, st ) ); ir *= 1.0 - 0.5 * on * smoothstep( 0.05, 0.0, abs( st ) ) * step( 0.0, st ); }
  ir = mix( ir, vec3( 0.004, 0.003, 0.006 ), smoothstep( px, -px, d ) );
  e = mix( e, ir, smoothstep( R + 0.012, R - 0.012, r ) );
  // what she sees: you, small, on one knee, the hat on your head, in the light of the lamp
  { vec2 m = p - vec2( 0.175, 0.055 ); float g = exp( - dot( m, m ) * 120.0 ); vec3 rf = vec3( 1.0, 0.60, 0.24 ) * g * 0.42 * lamp; vec2 b = m * 1.15 + vec2( 0.0, 0.045 ); float bd = min( length( b * vec2( 1.0, 0.72 ) - vec2( 0.0, -0.035 ) ) - 0.040, length( b - vec2( 0.0, 0.040 ) ) - 0.024 ); bd = min( bd, hat( b - vec2( 0.0, 0.055 ) ) ); bd = min( bd, length( ( b - vec2( 0.022, -0.085 ) ) * vec2( 0.55, 1.0 ) ) - 0.026 ); e += rf * smoothstep( -0.002, 0.006, bd ) * ( 1.0 - 0.4 * needle ); e *= mix( 0.20, 1.0, smoothstep( -0.002, 0.004, bd ) * 0.75 + 0.25 * step( 0.02, bd ) ) ; }
  { vec2 m = p - vec2( -0.150, 0.150 ); m.x += 0.012 * sin( t * 6.0 + m.y * 30.0 ); float fl = smoothstep( 1.0, 0.55, length( vec2( m.x / ( 0.030 * ( 1.15 - m.y * 7.0 ) ), m.y / 0.075 ) ) ); e += vec3( 1.0, 0.86, 0.58 ) * fl * 1.5 * lamp + vec3( 1.0, 0.60, 0.25 ) * exp( - dot( m, m ) * 160.0 ) * 0.35 * lamp; }
  // shadow of the lid, the wet line along the lower one, a tear that does not fall
  { float up = 0.0, lo = 0.0; for ( int i = 1; i < 9; i ++ ) { float y = float( i ) * 0.015; up += at( skin, q + vec2( 0.0, y ) ).a; lo += at( skin, q - vec2( 0.0, y * ( 0.45 + 0.45 * tear ) ) ).a; } e *= 1.0 - 0.72 * smoothstep( 0.0, 8.0, up ); float wl = smoothstep( 0.8, 4.4, lo ) ; e += warm * wl * ( 0.10 + 0.55 * smoothstep( 0.55, 0.95, n1( vec2( p.x * 9.0, 3.0 + t * 0.15 ) ) ) ) * ( 0.35 + 0.65 * tear ); }
  float A = smoothstep( 0.25, 0.75, c4.a ); col = mix( e, col, A );
  col *= in1; float ed = length( v * vec2( 0.86, 0.92 ) ); col *= smoothstep( 1.36, 0.36, ed ); col = 1.0 - exp( - col * 1.5 ); gl_FragColor = vec4( pow( col, vec3( 0.4545 ) ), 1.0 );
}`;
// Her mouth, the same way. The smile goes on past its corners, a fold drawn shut with red thread, stitch after stitch, until it is wider than a face (smile 0..1)
const SMILE = `precision highp float; uniform sampler2D skin, form; uniform float asp, smile, lamp, cold, zoom, t, roll, along; varying vec2 v; const float PIT = 0.074, MW = 0.535;
float h1( float n ) { return fract( sin( n * 91.7 + 4.1 ) * 4375.85 ); }
vec4 at( sampler2D s, vec2 p ) { return texture2D( s, vec2( p.x / 3.4 + 0.5, p.y / 2.125 + 0.5 ) ); }
float seg( vec2 p, vec2 a, vec2 b, out float k ) { vec2 e = b - a; k = clamp( dot( p - a, e ) / max( dot( e, e ), 1e-6 ), 0.0, 1.0 ); return length( p - a - e * k ); }
float run( float x ) { return -0.16 + 0.34 * pow( x, 1.7 ); }
void main() {
  vec2 p = v * vec2( asp, 1.0 ) * zoom; p = mat2( cos( roll ), - sin( roll ), sin( roll ), cos( roll ) ) * p; p += vec2( along, 0.10 * along ); float sg = p.x < 0.0 ? -1.0 : 1.0, ax = abs( p.x ), sl = 0.578 * pow( max( ax, 1e-3 ), 0.7 ), cs = 1.0 / sqrt( 1.0 + sl * sl ), dn = ( p.y - run( ax ) ) * cs, on = smoothstep( 0.0, 0.03, smile ), tip = MW + ( 1.62 - MW ) * smile;
  vec2 q = p; q.y -= 0.020 * on * smoothstep( MW, MW + 0.3, ax ) * sign( dn ) * exp( - dn * dn * 60.0 ) * 0.0; // (the cheeks stay where they are)
  vec3 c = at( skin, q ).rgb, f = at( form, q ).rgb; vec3 N = vec3( f.xy * 2.0 - 1.0, 0.0 ); float ao = f.b * 1.25;
  // the fold that the thread makes: deep in the middle, drawn together at every stitch
  float seam = smoothstep( tip + 0.01, tip - 0.09, ax ) * smoothstep( MW - 0.05, MW + 0.02, ax ), cell = ax / PIT, puck = 0.5 + 0.5 * cos( ( cell - 0.5 ) * 6.2832 ), wd = mix( 0.030, 0.052, puck ); float g = dn / wd, hill = exp( - pow( abs( g ) - 0.9, 2.0 ) * 1.6 ); vec2 nn = vec2( - sl * sg, 1.0 ) * cs; N.xy += nn * seam * ( - 0.62 * sign( dn ) * smoothstep( 0.0, 0.35, abs( g ) ) * exp( - g * g * 0.9 ) + 0.40 * sign( dn ) * hill * step( 0.9, abs( g ) ) );
  N.x += seam * sg * 0.30 * sin( ( cell - 0.5 ) * 6.2832 ) * exp( - g * g * 0.35 ); N.z = sqrt( max( 0.03, 1.0 - min( 0.97, dot( N.xy, N.xy ) ) ) ); N = normalize( N ); ao *= 1.0 - seam * 0.66 * exp( - g * g * 5.0 ); c = mix( c, vec3( 0.60, 0.36, 0.28 ), seam * 0.40 * exp( - g * g * 1.4 ) );
  c = mix( c, vec3( 0.26, 0.15, 0.11 ), seam * smoothstep( 0.012, 0.003, abs( dn ) ) );
  vec3 L = normalize( vec3( -0.62, 0.10, 0.62 ) ), warm = mix( vec3( 1.24, 0.90, 0.56 ), vec3( 0.80, 0.90, 1.06 ), cold ) * lamp, dim = vec3( 0.13, 0.12, 0.19 ); float shade = 1.0, k, T = 9.0, lit = 0.0, tw = 0.0;
  // the thread
  float i0 = floor( cell ); for ( int j = -1; j <= 1; j ++ ) { float i = i0 + float( j ), x = ( i + 0.5 ) * PIT; if ( x < 0.0 || x > 1.68 ) continue; float grown = clamp( ( tip - x ) / PIT + 0.4, 0.0, 1.0 ) * step( MW * 0.92, x ); if ( x < MW * 0.92 ) grown = clamp( ( smile * 14.0 - ( MW - x ) / PIT * 0.0 ) - 0.2, 0.0, 1.0 ) * step( 0.40, x ); if ( grown <= 0.0 ) continue;
    float hh = 0.056 + 0.014 * h1( i + sg * 7.0 ), le = ( h1( i * 3.0 + sg ) - 0.5 ) * 0.030 + 0.012; float s1 = 0.578 * pow( x, 0.7 ), c1 = 1.0 / sqrt( 1.0 + s1 * s1 ); vec2 o = vec2( x * sg, run( x ) ), n1 = vec2( - s1 * sg, 1.0 ) * c1, e1 = vec2( c1 * sg, s1 * c1 ), a = o - n1 * hh - e1 * le, b = o + n1 * hh + e1 * le; b = mix( a, b, grown );
    float d = seg( p, a, b, k ), sd = seg( p - vec2( 0.014, -0.012 ), a, b, k ); shade *= mix( 0.45, 1.0, smoothstep( 0.004, 0.022, sd ) ); shade *= 1.0 - 0.55 * smoothstep( 0.022, 0.006, min( length( p - a ), length( p - b ) ) ); seg( p, a, b, k ); if ( d < T ) { T = d; vec2 e = normalize( b - a + 1e-5 ), m = vec2( - e.y, e.x ); float u = dot( p - a, m ) / 0.0125; vec3 tn = normalize( vec3( m * u, sqrt( max( 0.0, 1.0 - u * u ) ) + 0.05 ) ); lit = max( dot( tn, L ), 0.0 ); tw = sin( ( k * hh * 2.0 / 0.011 + u * 0.8 ) * 6.2832 * 0.5 ); } }
  // the end of it, pulled tight, out of the picture: somebody holds the needle, and you never see it
  if ( smile > 0.01 && smile < 0.995 ) { vec2 a = vec2( tip * sg, run( tip ) + 0.03 ), b = vec2( sg * 2.6, 1.5 + 0.02 * sin( t * 9.0 ) ); float d = seg( p, a, b, k ), sd = seg( p - vec2( 0.05, -0.05 ) * ( 0.3 + k * 3.0 ), a, b, k ); shade *= mix( 0.62, 1.0, smoothstep( 0.002, 0.03, sd ) ); seg( p, a, b, k ); if ( d < 0.0105 && d < T ) { T = d; lit = 0.72; tw = sin( k * 420.0 ); } }
  float l = max( dot( N, L ), 0.0 ); vec3 col = pow( c, vec3( 2.5 ) ) * ( dim * 0.6 + warm * ( 0.01 + 1.10 * pow( l, 1.9 ) ) ) * min( ao, 1.1 ) * shade; float lips = smoothstep( 0.16, 0.05, abs( dn ) ) * smoothstep( MW, MW - 0.1, ax ); col += warm * ( 0.05 + 0.10 * lips ) * pow( max( dot( N, normalize( L + vec3( 0, 0, 1 ) ) ), 0.0 ), 30.0 );
  float fw = fwidth( p.x ); vec3 red = vec3( 0.50, 0.010, 0.016 ) * ( dim * 1.3 + warm * ( 0.16 + 1.5 * lit ) ) * ( 0.80 + 0.20 * tw ) + warm * 0.10 * pow( lit, 12.0 ); col = mix( col, red, smoothstep( 0.0125 + fw * 0.7, 0.0125 - fw * 0.7, T ) );
  col *= smoothstep( 1.75, 1.45, ax ) * smoothstep( 1.06, 0.80, abs( p.y ) ); col *= smoothstep( 1.30, 0.22, length( v * vec2( 0.80, 0.92 ) + vec2( 0.10 * step( 1.0, asp ), -0.05 ) ) ); col = 1.0 - exp( - col * 1.5 ); gl_FragColor = vec4( pow( col, vec3( 0.4545 ) ), 1.0 );
}`;
export async function createEye() {
  const get = p => new Promise((yes, no) => new THREE.TextureLoader().load(here('../../assets/rose/' + p + '.webp'), x => { x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = 2; yes(x); }, undefined, no)), l = await Promise.all(['eye_skin', 'eye_form', 'mouth_skin', 'mouth_form'].map(get)), g = new THREE.PlaneGeometry(2, 2);
  const one = (frag, skin, form, more) => { const u = { skin: { value: skin }, form: { value: form }, asp: { value: 2 }, lamp: { value: 1 }, cold: { value: 0 }, zoom: { value: .8 }, t: { value: 0 }, ...more }, scene = new THREE.Scene(), m = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: frag }), o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o); return { scene, u, m, set(q) { for (const k in q) if (k === 'look') u.look.value.set(...q.look); else u[k].value = q[k]; } }; };
  const eye = one(FRAG, l[0], l[1], { needle: { value: 0 }, wide: { value: 0 }, tear: { value: .5 }, look: { value: new THREE.Vector2() } }), mouth = one(SMILE, l[2], l[3], { smile: { value: 0 }, roll: { value: 0 }, along: { value: 0 } });
  return { eye, mouth, all: [eye, mouth], dispose() { g.dispose(); eye.m.dispose(); mouth.m.dispose(); for (const x of l) x.dispose(); } };
}
