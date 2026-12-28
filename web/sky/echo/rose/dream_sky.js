// THE DREAM CLIMB: the night around it. In front of the grey sky of the haunted garden comes a deep blue one with a huge pale moon, stars on every side and
// under you too, and far below, dark and small, the wood through a veil of mist. Petals fall slowly. Two draws, no picture to load.
//   createNight(K) -> { update(dt, here), k, dispose() }     here: somebody of us is up there, so it comes; else it goes
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const FAR = 150, MIST = 24, BOX = 26, G = v => v.toFixed(4), MOON = (a => { const l = Math.hypot(...a); return a.map(v => v / l); })([-.13, .2, -1]); // the moon stands behind the floor at the top: you climb towards it

const SKY = `
uniform float k, T; uniform vec3 eye; varying vec3 at; varying float veil;
float h1( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
vec3 h3( vec3 p ) { return vec3( h1( p ), h1( p + 17.3 ), h1( p + 41.7 ) ); }
float stars( vec3 d, float n, float r, float few ) { vec3 q = d * n, c = floor( q ), o = h3( c ); float e = length( q - c - .2 - .6 * o ), b = step( few, h1( c + 7.7 ) ); return b * smoothstep( r, r * .15, e ) * ( .55 + .45 * sin( T * ( .5 + o.x ) + o.y * 40. ) ); }
void main() {
  vec3 d = normalize( at - eye ), m = vec3( ${MOON.map(G)} ); float y = d.y, a = acos( clamp( dot( d, m ), -1., 1. ) );
  vec3 c = mix( vec3( .105, .075, .235 ), vec3( .007, .011, .058 ), smoothstep( -.02, .55, y ) ); c = mix( c, vec3( .008, .012, .046 ), smoothstep( .05, -.40, y ) );
  float w = sin( d.x * 5. + d.y * 9. + 1.3 * sin( d.z * 4. ) ) * .5 + .5, v = sin( atan( d.x, d.z ) * 3. + 2. * w + T * .01 ) * .5 + .5; c += vec3( .115, .050, .125 ) * w * v * exp( - y * y * 12. ); // rosy mist in long bands
  float s = stars( d, 34., .10, .55 ) + .7 * stars( d, 71., .15, .45 ); c += vec3( 1., .95, .84 ) * s * smoothstep( .24, .34, a );
  float R = .225, l = smoothstep( R + .004, R - .004, a ); vec3 u = normalize( cross( m, vec3( 0., 1., 0. ) ) ); vec2 p = vec2( dot( d, u ), dot( d, cross( u, m ) ) ) / sin( R );
  float sea = smoothstep( .1, .9, sin( p.x * 3.1 + 1.1 + sin( p.y * 2.7 ) ) * sin( p.y * 2.6 - .5 + sin( p.x * 3.7 ) ) ); vec3 moon = mix( vec3( .93, .87, .75 ), vec3( .47, .43, .53 ), sea * .62 ) * ( 1. - .22 * dot( p, p ) );
  c += vec3( .42, .36, .50 ) * ( exp( - max( a - R, 0. ) * 8. ) * .50 + exp( - max( a - R, 0. ) * 2.2 ) * .12 ) * ( 1. - l ); c = mix( c, moon, l );
  gl_FragColor = vec4( c, k * mix( .62, 1., smoothstep( 26., 105., veil ) ) );
#include <colorspace_fragment>
}`;
const FALL = `
attribute vec4 a; uniform float T, px, k; uniform vec3 eye; varying float turn, thin, b;
void main() { vec3 q = position * ${G(BOX)} + vec3( sin( T * .5 * a.x + a.y * 9. ) * 1.3 + T * .25, - T * ( .45 + .35 * a.z ), cos( T * .4 * a.y + a.x * 9. ) * 1.3 ); q = mod( q - eye, ${G(BOX)} ) - ${G(BOX / 2)}; float d = length( q ); vec4 m = viewMatrix * vec4( q + eye, 1. ); gl_Position = projectionMatrix * m;
  gl_PointSize = ( .13 + .08 * a.w ) * px / max( .8, - m.z ); turn = T * ( a.x - .5 ) * 1.6 + a.y * 6.28; thin = .35 + .65 * abs( sin( T * .8 * a.z + a.x * 6. ) ); b = k * smoothstep( ${G(BOX / 2)}, ${G(BOX / 3)}, d ) * smoothstep( 1.2, 2.6, - m.z ); }`;

export function createNight(K) {
  const { w } = K, M = { k: { value: 0 }, T: { value: 0 }, eye: { value: new THREE.Vector3() }, px: { value: 400 } }, own = [], size = new THREE.Vector2(), add = (o, order, name) => { o.name = name; o.renderOrder = order; o.frustumCulled = false; o.visible = false; o.userData.first = 1; own.push(o.geometry, o.material); w.scene.add(o); return o; };
  // the air, and the mist under you: a flat round at a fixed height, in the same colours, so that there is no edge between them
  const ball = new THREE.SphereGeometry(FAR, 24, 14), disc = new THREE.CircleGeometry(FAR, 40), g = new THREE.BufferGeometry(), n = ball.attributes.position.count, pos = new Float32Array((n + disc.attributes.position.count) * 3), low = new Float32Array(pos.length / 3);
  pos.set(ball.attributes.position.array); for (let i = 0; i < disc.attributes.position.count; i++) { pos[(n + i) * 3] = disc.attributes.position.getX(i); pos[(n + i) * 3 + 2] = -disc.attributes.position.getY(i); low[n + i] = 1; } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('low', new THREE.BufferAttribute(low, 1)); g.setIndex([...ball.index.array, ...[...disc.index.array].map(i => i + n)]); ball.dispose(); disc.dispose();
  const sky = add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: M, vertexShader: `attribute float low; uniform vec3 eye; varying vec3 at; varying float veil; void main() { at = position + eye; if ( low > .5 ) at.y = ${G(MIST)}; veil = low > .5 ? length( position ) : 999.; gl_Position = projectionMatrix * viewMatrix * vec4( at, 1. ); }`, fragmentShader: 'precision highp float;' + SKY })), -9, 'dream night');
  const N = K.low ? 70 : 130, p = new Float32Array(N * 3).map(() => Math.random()), a = new Float32Array(N * 4).map(() => Math.random()), f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(p, 3)); f.setAttribute('a', new THREE.BufferAttribute(a, 4));
  const fall = add(new THREE.Points(f, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: M, vertexShader: FALL, fragmentShader: `varying float turn, thin, b; void main() { vec2 q = gl_PointCoord * 2. - 1.; float s = sin( turn ), c = cos( turn ); q = vec2( q.x * c - q.y * s, ( q.x * s + q.y * c ) / thin ); q.x += .35 * q.y * q.y; float r = length( q * vec2( .95, 1.35 ) ); if ( r > 1. ) discard; gl_FragColor = vec4( mix( vec3( 1., .90, .92 ), vec3( .95, .62, .72 ), r ), b * .9 * smoothstep( 1., .8, r ) );\n#include <colorspace_fragment>\n}` })), 7, 'dream petals');
  let k = 0;
  return {
    get k() { return k; },
    update(dt, here) {
      k = Math.max(0, Math.min(1, k + (here ? dt / .7 : -dt / .4))); sky.visible = fall.visible = k > 0; if (!k) return; M.k.value = k; M.T.value += K.still ? dt * .15 : dt; if (w.renderer?.getDrawingBufferSize) M.px.value = w.renderer.getDrawingBufferSize(size).y;
    },
    late() { if (k) M.eye.value.copy(w.camera.position); }, // after the camera has moved
    dispose() { for (const o of [sky, fall]) o.removeFromParent(); for (const o of own) o.dispose(); },
  };
}
