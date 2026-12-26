// THE HUNDRED WICKS: light and dark. Everything that glows is one stroke for the graphics card (sprites), everything that lies on the floor
// another one (flats): shadows, puddles, stains. And the light of a hall, that only counts while its picture is drawn.
//   const G = createSprites(scene, max)   each picture: G.start(t); G.put(kind, x, y, z, size, color, strength, turn); G.finish()
//   const L = createFlats(scene, max)     the same: L.put(kind, x, y, z, radius, color, strength, grown)
//   const N = createNight(w, layer)       N.set(theme, lamps) N.on() N.off()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';

export const SPRITE = { soft: 0, flame: 1, eye: 2, wax: 3, star: 4, column: 5, mark: 6, bolt: 7, shade: 8 }, FLAT = { shadow: 0, birth: 1, pool: 2, stain: 3, light: 4, knell: 5, verdict: 6, cross: 7, edge: 8, front: 9, stripes: 10, star: 11, round: 12, light2: 13 };
const colors = new Map(), rgb = c => { let v = colors.get(c); if (!v) colors.set(c, v = new THREE.Color(c)); return v; };

function batch(scene, max, order, vertexShader, fragmentShader, name) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), ink = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); for (const [k, a] of [['iAt', at], ['iInk', ink], ['iHow', how]]) { a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
  const uniforms = { time: { value: 0 } }, mat = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(g, mat); mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.userData.first = true; mesh.visible = false; g.instanceCount = 0; scene.add(mesh); let n = 0;
  return {
    mesh, get count() { return n; }, start(t) { n = 0; uniforms.time.value = t % 1000; },
    put(kind, x, y, z, size, color, k = 1, more = 0, way = 0) { if (n >= max || !(k > 0) || !(size > 0)) return; const c = rgb(color); at.setXYZW(n, x, y, z, size); ink.setXYZW(n, c.r, c.g, c.b, k); how.setXYZ(n, kind, more, way); n++; },
    finish() { g.instanceCount = n; mesh.visible = n > 0; if (n) for (const a of [at, ink, how]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } },
    dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); },
  };
}

export const createSprites = (scene, max = 220) => batch(scene, max, 8, `
attribute vec4 iAt, iInk; attribute vec3 iHow; uniform float time; varying vec2 v; varying vec4 ink; varying float kind, own, turn;
void main() {
  kind = iHow.x; turn = iHow.y; ink = iInk; own = fract( dot( iAt.xz, vec2( 12.98, 78.23 ) ) ); vec2 q = position.xy; vec4 p = modelViewMatrix * vec4( iAt.xyz, 1.0 );
  if ( kind > 4.5 && kind < 5.5 || kind > 6.5 && kind < 7.5 ) { v = q; vec4 u = modelViewMatrix * vec4( iAt.xyz + vec3( 0.0, ( q.y * 0.5 + 0.5 ) * iAt.w * 5.0, 0.0 ), 1.0 ); u.x += q.x * iAt.w; gl_Position = projectionMatrix * u; return; } // a column of light stands upright
  v = q; if ( kind > 1.5 && kind < 2.5 ) { float c = cos( turn ), s = sin( turn ); q = vec2( c * q.x - s * q.y, s * q.x + c * q.y ); } if ( kind > 0.5 && kind < 1.5 ) { q.y = q.y * 1.7 + 0.9; }
  p.xy += q * iAt.w; p.z += kind > 1.5 && kind < 2.5 ? 0.14 : 0.03; gl_Position = projectionMatrix * p;
}`, `
uniform float time; varying vec2 v; varying vec4 ink; varying float kind, own, turn;
void main() {
  float r = length( v ), a = 0.0, solid = 0.0; vec3 c = ink.rgb;
  if ( kind < 0.5 ) { a = max( 0.0, 1.0 - r ); a *= a; }
  else if ( kind < 1.5 ) { // a candle flame: a drop that leans and never stands quite still
    float t = time * 5.0 + own * 40.0, h = v.y * 0.5 + 0.5, x = v.x + sin( t + h * 3.0 ) * 0.16 * h + sin( t * 2.3 ) * 0.07 * h, w = 0.52 * sqrt( max( 0.0, h ) ) * ( 1.0 - h ) * 2.3, tall = 0.9 + 0.1 * sin( t * 1.7 );
    float d = abs( x ) / max( w * tall, 0.001 ); a = smoothstep( 1.0, 0.55, d ) * step( h, tall ); float core = smoothstep( 0.75, 0.1, d ) * smoothstep( 0.85, 0.25, h ); c = mix( c, vec3( 1.0, 0.93, 0.7 ), core ); a += 0.16 * max( 0.0, 1.0 - r );
  } else if ( kind < 2.5 ) { // an eye: a narrow slit, hot in its middle
    float w = 0.42 * ( 1.0 - v.x * v.x ), d = abs( v.y + 0.12 * v.x * v.x ) / max( w, 0.001 ); a = abs( v.x ) < 1.0 ? smoothstep( 1.0, 0.45, d ) : 0.0; c = mix( c, vec3( 1.0, 0.9, 0.6 ), smoothstep( 0.4, 0.0, d ) * smoothstep( 0.6, 0.1, abs( v.x ) ) * 0.7 ); a += 0.3 * pow( max( 0.0, 1.0 - r ), 2.0 );
  } else if ( kind < 3.5 ) { // a drop of wax: solid
    if ( r > 1.0 ) discard; float up = sqrt( 1.0 - r * r ), l = 0.45 + 0.75 * max( 0.0, dot( vec3( v, up ), vec3( 0.35, 0.7, 0.62 ) ) ); c *= l; c += pow( max( 0.0, dot( vec3( v, up ), normalize( vec3( 0.3, 0.75, 0.6 ) ) ) ), 24.0 ) * 0.5; solid = a = smoothstep( 1.0, 0.86, r );
  } else if ( kind < 4.5 ) { float s = max( 0.0, 1.0 - abs( v.x ) * 9.0 * ( abs( v.y ) + 0.12 ) ) * max( 0.0, 1.0 - abs( v.y ) ) + max( 0.0, 1.0 - abs( v.y ) * 9.0 * ( abs( v.x ) + 0.12 ) ) * max( 0.0, 1.0 - abs( v.x ) ); a = s + 0.5 * pow( max( 0.0, 1.0 - r ), 3.0 ); }
  else if ( kind > 7.5 ) { // a tall priest of smoke: robe, hood, a pale cracked mask, dead antlers. turn = how far it leans
    float t = time * 1.4 + own * 30.0, y = v.y, x = v.x - turn * 0.3 * ( y + 1.0 ), u = ( 0.42 - y ) / 1.4, wave = sin( t + y * 5.0 ) * 0.03 + sin( x * 17.0 + t ) * 0.04;
    float robe = abs( x + wave * u ) - ( 0.13 + 0.3 * u * u + 0.05 * sin( u * 9.0 ) ), d = max( robe, max( y - 0.42, - y - 0.86 - 0.12 * sin( x * 21.0 + t * 0.7 ) ) ); d = min( d, length( vec2( x, ( y - 0.42 ) * 0.8 ) ) - 0.15 );
    float ax = abs( x ), h = 0.55 + 0.75 * ( ax - 0.06 ) - 0.35 * ax * ax, horn = max( abs( y - h ) - 0.022 * ( 1.15 - ax ), ax - 0.8 ); for ( float i = 0.0; i < 3.0; i++ ) { float b = 0.28 + i * 0.19, yb = 0.55 + 0.75 * ( b - 0.06 ) - 0.35 * b * b; horn = min( horn, max( abs( ax - b - ( y - yb ) * 0.25 ) - 0.014, max( yb - y, y - yb - 0.2 ) ) ); }
    d = min( d, horn ); float body = smoothstep( 0.02, -0.02, d ), rim = smoothstep( 0.07, 0.0, abs( d + 0.01 ) ), mask = smoothstep( 0.01, -0.01, length( vec2( x * 1.5, y - 0.41 ) ) - 0.125 ), slit = smoothstep( 0.012, 0.0, abs( x - 0.02 * sin( y * 60.0 ) ) ) * mask;
    c = mix( ink.rgb * ( 0.35 + 0.5 * ( y + 1.0 ) * 0.5 ), vec3( 0.62, 0.6, 0.55 ) * ( 1.0 - 0.7 * slit ), mask ); c += ink.rgb * rim * 0.9 * ( 1.0 - mask ); solid = a = max( body, rim * 0.35 ) * smoothstep( -1.0, -0.62, y ) * ( 0.88 + 0.12 * sin( t * 2.0 + y * 7.0 ) );
  }
  else if ( kind > 6.5 ) { // lightning that comes down: a crooked line that jumps, turn = its seed, with one side branch
    float h = ( v.y * 0.5 + 0.5 ) * 7.0 + 0.001, i = floor( h ), f = h - i; vec2 s = fract( sin( vec2( i, i + 1.0 ) * 12.9898 + floor( turn + 0.5 ) * 7.13 ) * 43758.5453 ) - 0.5; s *= min( vec2( 1.0 ), vec2( i, i + 1.0 ) * 0.6 ); float line = mix( s.x, s.y, f ) * 0.9, d = abs( v.x - line );
    float side = i > 2.5 && i < 4.5 ? abs( v.x - line - ( h - 3.0 ) * 0.28 * sign( s.x ) ) : 9.0; a = smoothstep( 0.1, 0.03, d ) * 1.2 + 0.6 * smoothstep( 0.06, 0.01, side ) + 0.35 * max( 0.0, 1.0 - d * 2.2 ) * ( 1.0 - abs( v.x ) ); c = mix( c, vec3( 1.0 ), 0.8 * smoothstep( 0.07, 0.02, d ) );
  }
  else if ( kind > 5.5 ) { // how good it is, as a shape: 1 dot, 2 diamond, 3 star, 4 crown
    float d, x = abs( v.x ); if ( turn < 1.5 ) d = r - 0.42; else if ( turn < 2.5 ) d = ( x * 1.25 + abs( v.y ) - 0.74 ) * 0.7;
    else if ( turn < 3.5 ) { float g = atan( v.x, v.y ), f = abs( fract( g * 0.79577 + 0.5 ) - 0.5 ) * 2.0; d = r - 1.0 / mix( 1.12, 2.7, f ); }
    else { float t = v.y < -0.42 ? 9.0 : ( x < 0.24 ? 0.66 - x * 3.2 : -0.1 + ( x - 0.24 ) * 1.5 ); d = max( max( v.y - t, x - 0.72 - v.y * 0.12 ), - 0.42 - v.y ) * 0.6; if ( v.y < -0.42 ) d = max( - 0.42 - v.y, x - 0.67 ); }
    solid = smoothstep( 0.05, 0.0, d - 0.07 ) * 0.75; float f = smoothstep( 0.04, 0.0, d ); a = f + 0.3 * pow( max( 0.0, 1.0 - r ), 2.0 ) * ( 1.0 - solid ); c = mix( c, vec3( 1.0 ), 0.45 * smoothstep( -0.08, -0.25, d ) );
  }
  else { float h = v.y * 0.5 + 0.5, w = 1.0 - abs( v.x ); a = pow( max( 0.0, w ), 2.0 ) * ( 1.0 - h ) * ( 1.0 - h ) + 0.8 * smoothstep( 0.86, 1.0, w ) * ( 1.0 - h ); a *= 0.85 + 0.15 * sin( h * 22.0 - time * 5.0 ); }
  a *= ink.a; if ( a < 0.004 ) discard; gl_FragColor = vec4( c, 1.0 ); 
  #include <colorspace_fragment>
  gl_FragColor = vec4( gl_FragColor.rgb * a, solid * ink.a );
}`, 'wick-sprites');

export const createFlats = (scene, max = 80) => batch(scene, max, 1, `
attribute vec4 iAt, iInk; attribute vec3 iHow; varying vec2 v; varying vec4 ink; varying float kind, own, grown, size, way;
void main() { kind = iHow.x; grown = iHow.y; way = iHow.z; ink = iInk; size = iAt.w; own = fract( dot( iAt.xz, vec2( 0.913, 0.377 ) ) ); v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( iAt.x + position.x * iAt.w, iAt.y + 0.012 + iHow.x * 0.003, iAt.z - position.y * iAt.w, 1.0 ); }`, `
uniform float time; varying vec2 v; varying vec4 ink; varying float kind, own, grown, size, way;
float hash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float noise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); return mix( mix( hash( i ), hash( i + vec2( 1, 0 ) ), f.x ), mix( hash( i + vec2( 0, 1 ) ), hash( i + 1.0 ), f.x ), f.y ); }
void main() {
  float r = length( v ), a = 0.0, cover = 0.0; vec3 c = ink.rgb;
  if ( r > 1.0 ) discard;
  if ( kind < 0.5 ) { cover = smoothstep( 1.0, 0.35, r ) * ink.a; gl_FragColor = vec4( 0.0, 0.0, 0.0, cover ); return; }
  float t = atan( v.y, v.x ), rag = noise( vec2( cos( t ), sin( t ) ) * 2.6 + own * 90.0 ), edge = 0.66 + 0.3 * rag;
  if ( kind < 1.5 ) { // where they will stand up: the floor melts, bright at its rim, black in its middle
    float k = grown * edge, in1 = smoothstep( k, k - 0.07, r ), rim = smoothstep( 0.2, 0.0, abs( r - k + 0.07 ) ), n = noise( v * 5.0 + vec2( time * 0.5, own * 40.0 ) ); cover = in1 * 0.8; a = in1 * ( 0.16 + 0.8 * smoothstep( 0.52, 0.72, n ) ) + rim * 1.1; c = mix( c, vec3( 1.0, 0.86, 0.5 ), rim * 0.6 ); a += 0.3 * grown * pow( 1.0 - r, 2.0 );
  } else if ( kind < 2.5 ) { // a pool that hurts: exactly as wide as it hurts
    float n = noise( v * size * 2.4 + vec2( time * 0.3, -time * 0.22 ) ), m = noise( v * size * 5.0 - time * 0.4 ), in1 = smoothstep( 1.0, 0.97, r ), rim = smoothstep( 0.9, 0.975, r ) * in1; cover = in1 * 0.62; a = in1 * ( 0.2 + 0.5 * smoothstep( 0.45, 0.75, n * 0.7 + m * 0.3 ) ) + rim * 0.85; c = mix( c, vec3( 1.0, 0.9, 0.62 ), rim * 0.55 );
  } else if ( kind < 3.5 ) { // cold wax that stays lying
    float k = edge * grown, in1 = smoothstep( k, k - 0.05, r ); cover = in1 * 0.75; a = in1 * ( 0.5 + 0.5 * smoothstep( 0.2, 0.0, abs( r - k + 0.11 ) ) ) * 0.5;
  } else if ( kind < 4.5 ) { a = pow( 1.0 - r, 2.0 ); }
  else if ( kind > 12.5 ) { // a circle of candle light that keeps you safe: warm and even, a clear rim, a second ring that turns
    float t2 = atan( v.y, v.x ), rim = smoothstep( 0.93, 0.965, r ) * smoothstep( 1.0, 0.985, r ), ring = smoothstep( 0.03, 0.0, abs( r - 0.84 ) ) * step( 0.35, fract( t2 * 1.9099 + time * 0.12 ) ); a = 0.34 + 0.3 * ( 1.0 - r ) + rim * 0.9 + ring * 0.45; c = mix( c, vec3( 1.0, 0.97, 0.86 ), rim * 0.6 ); cover = 0.12;
  } else if ( kind > 11.5 ) { // the breath that goes all the way round. way = where its line lies, the sign of grown = which way it turns: bright where it comes, dark behind it
    float side = sign( grown ), to = atan( v.x, - v.y ), an = mod( side * ( to - way ) + 6.283185, 6.283185 ), d = r * size, sd = abs( d * sin( to - way ) ), on = step( cos( to - way ), 0.0 ), beam = ( 1.0 - on ) * step( sd, 1.75 ), line = ( 1.0 - on ) * smoothstep( 0.12, 0.03, abs( sd - 1.75 ) );
    float u = 1.0 - an / 6.283185, run = smoothstep( 0.45, 0.0, abs( fract( an * 1.9 - time * 0.9 + r * 0.6 ) - 0.5 ) - 0.02 ), rim = smoothstep( 0.965, 0.99, r ), late = smoothstep( 0.24, 0.42, u ); a = late * ( 0.12 + 0.3 * u * u + 0.2 * run * u ) + beam * ( 0.25 + 0.5 * step( r, abs( grown ) ) ) + line * 0.9 + rim * 0.5 * late; c = mix( c, vec3( 1.0, 0.82, 0.6 ), line * 0.6 ); cover = late * 0.25;
  } else if ( kind > 10.5 ) { // the star: five arms from him outward. grown below 1: where they turn already, pale; else coals that run along them
    float to = atan( v.x, - v.y ), st = 1.256637, o = mod( to - way + st * 0.5, st ) - st * 0.5, al = r * size * cos( o ), sd = r * size * sin( o ); if ( abs( sd ) > 0.65 || al < 1.6 ) discard; float l = smoothstep( 0.5, 0.62, abs( sd ) );
    if ( grown < 1.0 ) { a = 0.16 + 0.35 * step( ( al - 1.6 ) / size, grown ) + l * 0.75; cover = 0.3; } else { float f = fract( al * 0.42 - time * 2.4 ), h = length( vec2( ( f - 0.5 ) * 2.0, sd * 1.5 ) ); a = 0.55 + l * 0.5 + 1.1 * smoothstep( 0.95, 0.2, h ); c = mix( c, vec3( 1.0, 0.88, 0.55 ), smoothstep( 0.7, 0.1, h ) ); cover = 0.65; }
  } else if ( kind > 9.5 ) { // three of six stripes of the floor. way: the even or the odd ones, grown below 1: they begin to glow, from 1 on they burn
    vec2 p = vec2( v.x, - v.y ) * size; float h = size / 1.4143; if ( max( abs( p.x ), abs( p.y ) ) > h ) discard; float q = ( p.x + h ) / ( h / 3.0 ), i = floor( q ), f = fract( q ) * h / 3.0; if ( abs( mod( i, 2.0 ) - way ) > 0.5 ) discard;
    float m = min( f, h / 3.0 - f ), l = smoothstep( 0.2, 0.04, m ), n = noise( p * 1.1 + vec2( time * 0.3, -time * 0.24 ) ), c1 = smoothstep( 0.46, 0.74, n );
    if ( grown < 1.0 ) { a = l * ( 0.3 + 0.7 * grown ) + grown * ( 0.1 + 0.3 * c1 ) + 0.12 * step( abs( p.y ) / h, grown ); cover = 0.2 * grown; } else { a = 0.3 + 0.6 * c1 + l * 0.9; cover = 0.68; } c = mix( c, vec3( 1.0, 0.9, 0.62 ), l * 0.5 );
  } else if ( kind > 8.5 ) { // a front of your own that runs over the floor. grown: how far, plus twice ten times half its angle, plus a hundred times its style
    float st = floor( grown / 100.0 ), rest = grown - st * 100.0, ten = floor( rest * 0.5 ), k = rest - ten * 2.0, to = atan( v.x, - v.y ), off = abs( atan( sin( to - way ), cos( to - way ) ) ), half1 = ten * 0.1; if ( off > half1 + 0.04 ) discard;
    float n = noise( vec2( to * 5.0, r * 4.0 - time * 3.0 ) ), spike = abs( fract( to * 3.5 + 0.13 ) - 0.5 ) * 2.0, claw = smoothstep( 0.62, 0.95, abs( fract( to * 5.6 ) - 0.5 ) * 2.0 );
    float w = st < 0.5 ? 0.2 + 0.16 * n : st < 1.5 ? 0.1 + 0.3 * spike : 0.5, u = ( r - k + w ) / w; if ( u < 0.0 || u > 1.0 ) discard;
    a = st < 0.5 ? u * u * ( 0.6 + 0.6 * n ) : st < 1.5 ? 0.35 * u + smoothstep( 0.8, 1.0, u ) : claw * u * 0.9 + smoothstep( 0.9, 1.0, u ) * 0.7; c = mix( c, vec3( 1.0, 0.98, 0.92 ), 0.22 * smoothstep( 0.86, 1.0, u ) ); a *= smoothstep( half1 + 0.04, half1 - 0.02, off ) * smoothstep( 1.0, 0.96, r * step( k, 0.97 ) );
  } else if ( kind > 7.5 ) { // the edge that burns: from grown metres to the wall at way metres, measured as the hall is, square
    vec2 p = abs( v * size ); float m = max( p.x, p.y ); if ( m < grown || m > way ) discard; float n = noise( v * size * 0.9 + vec2( time * 0.25, -time * 0.2 ) ), l = smoothstep( 0.22, 0.02, m - grown ); cover = 0.7; a = 0.25 + 0.65 * smoothstep( 0.42, 0.75, n ) + l * 0.9; c = mix( c, vec3( 1.0, 0.9, 0.62 ), l * 0.6 );
  } else if ( kind > 6.5 ) { // four walls of wax, a metre wide, open between three and five metres
    vec2 p = vec2( v.x, - v.y ) * size; float s1 = sin( way ), c1 = cos( way ), al = p.x * s1 + p.y * c1, sd = p.x * c1 - p.y * s1, m = min( abs( al ), abs( sd ) ), d = length( p ); if ( m > 0.5 || d < 0.4 || d > 3.0 && d < 5.0 ) discard; float l = smoothstep( 0.36, 0.48, m );
    if ( grown < 1.0 ) { a = 0.2 + 0.4 * step( d / size, grown ) + l * 0.7; cover = 0.3; } else { a = 0.7 + 0.5 * noise( p * 2.0 - time ) + l * 0.4; c = mix( c, vec3( 1.0, 0.88, 0.55 ), 1.0 - m * 1.6 ); cover = 0.6; }
  } else if ( kind > 5.5 ) { // the Verdict: eight slices, way = which are guilty. They fill from the middle; the free ones stay dark with a pale rim
    float to = atan( v.x, - v.y ) / 0.785398 + 0.5, i = mod( floor( to ), 8.0 ), f = fract( to ), bad = mod( floor( way / exp2( i ) + 0.001 ), 2.0 ), m = min( f, 1.0 - f ) * 0.785398 * r * size, line = smoothstep( 0.09, 0.02, m ), front = smoothstep( 0.02, 0.0, abs( r - grown ) );
    a = bad * ( 0.16 + 0.5 * step( r, grown ) + 0.6 * front ) + line * 0.9; c = mix( c, vec3( 1.0, 0.82, 0.42 ), line ); cover = bad * 0.35; a += ( 1.0 - bad ) * 0.03;
  } else { // the Death Knell: two slices stay free, opposite each other. grown below 0: only where it will come; else the front that runs, grown = its inside
    float to = atan( v.x, - v.y ), off = abs( atan( sin( 2.0 * ( to - way ) ), cos( 2.0 * ( to - way ) ) ) ) * 0.5 - 0.3927, m = off * r * size, dry = step( off, 0.0 ), line = smoothstep( 0.1, 0.02, abs( m ) ) * step( 1.0 / size, r );
    if ( grown < 0.0 ) { float k = - grown, w = smoothstep( 0.05, 0.0, abs( r - fract( k * 3.0 ) * k ) ); a = ( 1.0 - dry ) * ( 0.12 + 0.3 * k + 0.22 * w * k ) + line * 0.95; c = mix( c, vec3( 1.0, 0.86, 0.74 ), line * 0.8 ); cover = ( 1.0 - dry ) * 0.25 + dry * 0.0; a += dry * 0.05; }
    else { if ( dry > 0.5 || r < grown ) discard; float u = ( r - grown ) / max( 0.001, 1.0 - grown ); a = 0.35 + 0.95 * u * u; c = mix( c, vec3( 1.0, 0.95, 0.85 ), smoothstep( 0.7, 1.0, u ) ); cover = 0.4; }
  }
  gl_FragColor = vec4( c, 1.0 );
  #include <colorspace_fragment>
  gl_FragColor = vec4( gl_FragColor.rgb * a * ink.a, cover * ink.a );
}`, 'wick-floor');

// ------------------------------------------------------------------ the five nights, one a stage. These are the hues; how bright they are stands in LIFT below.
export const NIGHTS = [
  { name: 'ember', floor: ['#322e3d', '#2b2836', '#3a3445'], joint: '#14121b', wall: '#2c2838', low: '#1a1722', beam: '#15121a', trim: '#4a3530', cloth: '#5e1f22', wax: '#8c7a66', window: '#40547e', fire: '#ff9a3c', sun: '#a9b2e4', shade: '#565c8e', up: '#8f94c8', down: '#4a3448', rim: '#ffb98c', back: '#08070c' },
  { name: 'moss', floor: ['#28332f', '#232e2a', '#303d36'], joint: '#101815', wall: '#25302e', low: '#151d1b', beam: '#111816', trim: '#4c5638', cloth: '#23483a', wax: '#7d8168', window: '#3e7a6a', fire: '#9dff7a', sun: '#a4c8c0', shade: '#4d7074', up: '#86b0a4', down: '#364a3c', rim: '#c4ffb0', back: '#060a09' },
  { name: 'gold', floor: ['#2c2a30', '#252329', '#353138'], joint: '#111014', wall: '#28252c', low: '#17151a', beam: '#121014', trim: '#6e5630', cloth: '#6a1c1c', wax: '#8a7550', window: '#7a5a34', fire: '#ffc860', sun: '#c4b8c8', shade: '#62587a', up: '#a498a8', down: '#54402c', rim: '#ffd88c', back: '#090807' },
  { name: 'furnace', floor: ['#2d282c', '#262226', '#37303a'], joint: '#1a0f10', wall: '#30262a', low: '#1f1416', beam: '#180f11', trim: '#5a4024', cloth: '#7a2018', wax: '#8a6050', window: '#8c3420', fire: '#ff6a2a', sun: '#c8b0b4', shade: '#665270', up: '#a87a8c', down: '#64302a', rim: '#ff9a68', back: '#0c0505' },
  { name: 'white', floor: ['#3e3c44', '#36343c', '#484650'], joint: '#201f26', wall: '#45434c', low: '#28262e', beam: '#1c1a22', trim: '#8c8478', cloth: '#4a4450', wax: '#b4aa9a', window: '#8c94a4', fire: '#fff0c8', sun: '#c8ccdc', shade: '#666a8c', up: '#a8acc4', down: '#565060', rim: '#fff4dc', back: '#0b0b10' },
];
// On a phone in daylight a dark floor is a black screen: the floor and what lights it are lifted here, all five in the same measure. The floor
// gets the most, walls less, so that bodies still stand out dark with a bright rim, and a red sign still is the brightest thing on the ground.
const LIFT = { floor: 3.1, joint: 2.6, wall: 2.6, low: 2.2, beam: 1.8, trim: 1.9, cloth: 1.7, shade: 1.55, up: 1.45, down: 1.5, window: 1.35 };
const lift = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
for (const T of NIGHTS) for (const k in LIFT) T[k] = Array.isArray(T[k]) ? T[k].map(c => lift(c, LIFT[k])) : lift(T[k], LIFT[k]);
export const nightOf = stage => NIGHTS[(Math.max(1, stage) - 1) % NIGHTS.length];

const KEYS = ['shade', 'up', 'down', 'rim', 'fogCol', 'glow'];
// The light of the hall lies over the light of the world while this camera draws this layer, and is taken away again behind it (as in depths/room.js).
export function createNight(w, layer) {
  const { scene, look, camera } = w, U = look.U, C = () => new THREE.Color(), L = { sunCol: C(), dir: new THREE.Vector3(-.4, .95, .55).normalize(), lamps: [0, 1, 2].map(() => new THREE.Vector4(0, -999, 0, 0)), torch: new THREE.Vector4(0, -999, 0, 1), fog: new THREE.Vector4(13, 38, -9999, -99999) }; for (const k of KEYS) L[k] = C();
  const G = { cols: KEYS.map(C), sunCol: C(), dir: new THREE.Vector3(), fogN: new THREE.Vector4(), torch: new THREE.Vector4(), lamps: L.lamps.map(() => new THREE.Vector4()) }; let before, after, lit = false, on = false;
  function shine(r, s, c, t) {
    before?.call(scene, r, s, c, t); if (c !== camera || lit || c.layers.mask !== 1 << layer) return; lit = true; KEYS.forEach((k, i) => { G.cols[i].copy(U[k].value); U[k].value.copy(L[k]); }); G.sunCol.copy(U.sunCol.value); U.sunCol.value.copy(L.sunCol); G.dir.copy(U.sunDir.value); U.sunDir.value.copy(L.dir);
    G.fogN.copy(U.fogN.value); U.fogN.value.copy(L.fog); G.dark = U.dark.value; U.dark.value = 0; G.eve = U.eve.value; U.eve.value = 1; G.box = U.glowBox.value.clone(); U.glowBox.value.set(9999, 9999, 0.001, 0.001); G.torch.copy(U.mine.value); U.mine.value.copy(L.torch); G.expo = r.toneMappingExposure; r.toneMappingExposure = 1; L.lamps.forEach((v, i) => { G.lamps[i].copy(U.lamps.value[i]); U.lamps.value[i].copy(v); });
  }
  function dim(r, s, c) {
    after?.call(scene, r, s, c); if (!lit || c !== camera) return; lit = false; KEYS.forEach((k, i) => U[k].value.copy(G.cols[i])); U.sunCol.value.copy(G.sunCol); U.sunDir.value.copy(G.dir); U.fogN.value.copy(G.fogN); U.dark.value = G.dark; U.eve.value = G.eve; U.glowBox.value.copy(G.box); U.mine.value.copy(G.torch); r.toneMappingExposure = G.expo; L.lamps.forEach((v, i) => U.lamps.value[i].copy(G.lamps[i]));
  }
  return {
    L, set(T, bright = 1) { for (const k of ['shade', 'up', 'down', 'rim']) L[k].set(T[k]); L.sunCol.set(T.sun).multiplyScalar(.92 * bright); L.fogCol.set(T.back); L.glow.set(T.back); },
    torch(x, y, z, k = 1) { L.torch.set(x, y, z, k); },
    on() { if (on) return; on = true; before = scene.onBeforeRender; after = scene.onAfterRender; scene.onBeforeRender = shine; scene.onAfterRender = dim; },
    off() { if (!on) return; on = false; if (lit) dim(w.renderer, scene, camera); scene.onBeforeRender = before; scene.onAfterRender = after; },
  };
}
