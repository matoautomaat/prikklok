// WOLKENTUIN, the hundred-year night, film 3: the room. A long table, one lamp, twelve chairs nobody used for a hundred years. Built from sums only, no download.
//   const R = createRoom({ low })   R.scene   R.lamp { at, k, col }   R.lights [Vector4 x4] small flames (place, strength)   R.table(half length)   R.seats(n => ({ x, z, yaw, back }))
//   R.casters: who throws a shadow (Object3D, layer CAST)   R.shade(renderer) draws the shadows: call it once before the picture   R.look at the wall the lamp shines on: R.aim(x, y, z)
// One paint for everything (createPaint): lamp, four flames, a little moon, the real shadow of the lamp. World: the table lies along x, she sits at +x, you at -x. y 0 = floor. The back wall: z = -BACK.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, PI, max, min } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
export { THREE, V, C };
export const BACK = 3.6, FRONT = 4.6, END = 8.2, HIGH = 6.2, TOP = .80, WIDE = .62, CAST = 5;
export const PLAIN = 0, WOOD = 1, WALL = 2, FLOOR = 3, CLOTH = 4, GLOW = 5;

// ------------------------------------------------------------------ the clay: boxes, turned pieces, sheets, all in one shape with a colour and a kind for every point
export function createClay() {
  const P = [], N = [], Q = [], K = [], I = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), n3 = new THREE.Matrix3(), v = V(), c = new THREE.Color();
  const put = (g, color, kind, at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1]) => {
    m.compose(V(...at), q.setFromEuler(new THREE.Euler(...turn)), V(...[].concat(size).length === 3 ? size : [size, size, size])); n3.getNormalMatrix(m); const o = P.length / 3, a = g.attributes.position, b = g.attributes.normal; c.set(color);
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); Q.push(c.r, c.g, c.b); K.push(kind); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(o + g.index.getX(i)); else for (let i = 0; i < a.count; i++) I.push(o + i); g.dispose(); return A;
  };
  const A = { put,
    box: (w, h, d, color, kind, at, turn) => put(new THREE.BoxGeometry(w, h, d), color, kind, at, turn),
    turned: (l, n, color, kind, at, turn, size) => put(new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), n), color, kind, at, turn, size),
    sheet: (f, a, b, color, kind) => { const g = new THREE.PlaneGeometry(1, 1, a, b), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i) + .5, p.getY(i) + .5)); g.computeVertexNormals(); return put(g, color, kind); },
    make() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g; } };
  return A;
}

// ------------------------------------------------------------------ the paint
const NOISE = `float h1( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n1( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); return mix( mix( h1( i ), h1( i + vec2( 1, 0 ) ), f.x ), mix( h1( i + vec2( 0, 1 ) ), h1( i + 1.0 ), f.x ), f.y ); }`;
export { NOISE };
export function createPaint() {
  const U = { lampAt: { value: V(0, 1.4, 0) }, lampCol: { value: C('#ffb060') }, lampK: { value: 1 }, flames: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -50, 0, 0)) }, moonDir: { value: V(-.35, .6, .72).normalize() }, moonCol: { value: C('#5d7fc0').multiplyScalar(.10) }, air: { value: C('#04050c') }, warm: { value: 0 }, shadow: { value: null }, shadowM: { value: new THREE.Matrix4() }, shadowK: { value: 0 }, soft: { value: .006 }, time: { value: 0 }, eye: { value: V() } };
  const make = (own = {}, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...own }, ...o,
    vertexShader: `attribute vec3 tint; attribute float kind; varying vec3 vC, vN, vW, vO; varying float vK; void main() { vec4 p = vec4( position, 1.0 ); vec3 n = normal;
      #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = mat3( instanceMatrix ) * n;
      #endif
      vO = position; p = modelMatrix * p; vN = mat3( modelMatrix ) * n; vW = p.xyz; vC = tint; vK = kind; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform vec3 lampAt, lampCol, moonDir, moonCol, air; uniform vec4 flames[ 4 ]; uniform float lampK, shadowK, soft, time, warm; uniform sampler2D shadow; uniform mat4 shadowM; varying vec3 vC, vN, vW, vO; varying float vK;
    ${NOISE}
    float shade( vec3 w ) { vec4 q = shadowM * vec4( w, 1.0 ); if ( q.w < 0.05 ) return 1.0; vec2 p = q.xy / q.w; float r = soft * ( 0.6 + 0.9 * length( w - lampAt ) ), s = 0.0, m = max( 0.0, log2( r * float( textureSize( shadow, 0 ).x ) * 0.7 ) ); vec2 e = min( p, 1.0 - p );
      s += textureLod( shadow, p, m ).r * 2.0; for ( int i = 0; i < 6; i ++ ) { float a = float( i ) * 1.047; s += textureLod( shadow, p + vec2( cos( a ), sin( a ) ) * r, m ).r; } return mix( 1.0, s / 8.0, shadowK * smoothstep( 0.0, 0.05, min( e.x, e.y ) ) ); }
    void main() {
      vec3 N = normalize( vN ), E = normalize( cameraPosition - vW ), c = vC; if ( ! gl_FrontFacing ) N = - N; float bump = 0.0, wet = 0.0; int k = int( vK + 0.5 );
      if ( k == ${WOOD} ) { vec3 a = abs( N ); vec2 p = a.y > 0.6 ? vO.xz : a.x > a.z ? vO.zy : vO.xy; float g = n1( p * vec2( 38.0, 5.0 ) + n1( p * 4.0 ) * 3.0 ), r = n1( p * vec2( 9.0, 2.2 ) ); c *= 0.62 + 0.42 * g + 0.34 * r; wet = 0.5; bump = ( g - 0.5 ) * 0.25; }
      else if ( k == ${WALL} ) { // old paper: a woven thorn, twice as high as wide; it hangs loose and is stained
        vec2 p = vec2( abs( N.z ) > 0.5 ? vW.x : vW.z, vW.y ), q = p * vec2( 1.55, 0.95 ); q.x += 0.5 * mod( floor( q.y ), 2.0 ); vec2 f = fract( q ) - 0.5; float a = abs( f.x ), l = abs( a - 0.17 * cos( f.y * 6.283 ) - 0.10 ), s = abs( length( f * vec2( 1.0, 0.8 ) ) - 0.16 ), t = abs( a - 0.30 + 0.16 * sin( f.y * 12.566 ) ), w = smoothstep( 0.040, 0.018, min( min( l, s ), t * 1.4 ) );
        float st = n1( p * 0.8 ) * 0.6 + n1( p * 3.1 ) * 0.3 + n1( p * 11.0 ) * 0.1, drip = n1( vec2( p.x * 7.0, p.y * 0.5 ) ); c = mix( c, c * 2.0 + vec3( 0.03, 0.018, 0.004 ), w * smoothstep( 0.30, 0.58, st ) ); c *= 0.55 + 0.85 * st; c *= 1.0 - 0.45 * smoothstep( 0.62, 0.85, drip ) * smoothstep( 1.5, 4.5, p.y ); c *= 0.75 + 0.25 * smoothstep( 0.0, 0.02, abs( fract( p.x * 0.78 ) - 0.5 ) ); }
      else if ( k == ${FLOOR} ) { vec2 p = vW.xz; float b = floor( p.y / 0.22 ), x = p.x + h1( vec2( b, 3.0 ) ) * 5.0, e = min( fract( p.y / 0.22 ), 1.0 - fract( p.y / 0.22 ) ), j = min( fract( x / 2.3 ), 1.0 - fract( x / 2.3 ) ) * 10.0; float t = h1( vec2( b, floor( x / 2.3 ) ) ), g = n1( vec2( x * 3.0, p.y * 46.0 + t * 90.0 ) ); c *= ( 0.55 + 0.35 * t + 0.42 * g ) * smoothstep( 0.0, 0.09, min( e, j ) ); wet = 0.9 * ( 0.5 + 0.5 * n1( p * 1.7 ) ); }
      else if ( k == ${CLOTH} ) { vec2 p = vW.xz + vW.y; float w = 0.5 + 0.5 * sin( p.x * 260.0 ) * sin( p.y * 260.0 ), st = n1( vO.xz * 2.4 + vO.y ) * 0.6 + n1( vO.xz * 9.0 + vO.y * 6.0 ) * 0.4; c *= ( 0.80 + 0.28 * st ) * ( 0.95 + 0.05 * w ); c = mix( c, c * vec3( 0.62, 0.46, 0.34 ), smoothstep( 0.60, 0.78, st ) ); }
      vec3 d = lampAt - vW; float q = dot( d, d ), l = dot( N, d ) * inversesqrt( q ), sh = shade( vW + N * 0.02 ); float hl = smoothstep( -0.12, 0.72, l + bump ) * sh; vec3 lit = lampCol * lampK * hl * ( 1.0 / ( 0.35 + q * 0.32 ) );
      vec3 H = normalize( normalize( d ) + E ); float sp = pow( max( dot( N, H ), 0.0 ), 34.0 ) * wet * sh; vec3 col = c * lit + lampCol * lampK * sp * 0.30 / ( 0.4 + q * 0.3 );
      for ( int i = 0; i < 4; i ++ ) { vec4 F = flames[ i ]; if ( F.w > 0.001 ) { vec3 e = F.xyz - vW; float r = dot( e, e ); col += c * vec3( 1.0, 0.58, 0.24 ) * F.w * smoothstep( -0.25, 0.8, dot( N, e ) * inversesqrt( r ) ) / ( 0.25 + r * 1.1 ); } }
      float rim = pow( 1.0 - max( dot( N, E ), 0.0 ), 3.0 ); col += moonCol * ( c * 2.2 * ( 0.35 + 0.65 * max( dot( N, moonDir ), 0.0 ) ) + 0.35 * rim ); col = mix( col, c * vec3( 1.0, 0.72, 0.42 ) * ( 0.55 + 0.45 * hl ), warm );
      if ( k == ${GLOW} ) col = vC * ( 0.6 + 2.0 * lampK );
      gl_FragColor = vec4( mix( air, col, exp( - max( 0.0, length( cameraPosition - vW ) - 7.0 ) * 0.045 ) ), 1.0 );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  return { U, make };
}

// ------------------------------------------------------------------ the pieces
const OAK = '#5a3420', DARK = '#3a2016', BRASS = '#b98434', LINEN = '#c9bda6', PAPER = '#4a2a34';
function walls() {
  const A = createClay(), D = BACK + FRONT, mz = (FRONT - BACK) / 2; A.put(new THREE.PlaneGeometry(END * 2, HIGH), PAPER, WALL, [0, HIGH / 2, -BACK]); A.put(new THREE.PlaneGeometry(D, HIGH), PAPER, WALL, [END, HIGH / 2, mz], [0, -PI / 2, 0]); A.put(new THREE.PlaneGeometry(D, HIGH), PAPER, WALL, [-END, HIGH / 2, mz], [0, PI / 2, 0]);
  A.put(new THREE.PlaneGeometry(END * 2, HIGH), PAPER, WALL, [0, HIGH / 2, FRONT], [0, PI, 0]); A.put(new THREE.PlaneGeometry(END * 2, D), '#6b452c', FLOOR, [0, 0, mz], [-PI / 2, 0, 0]); A.put(new THREE.PlaneGeometry(END * 2, D), '#2a1c18', WOOD, [0, HIGH, mz], [PI / 2, 0, 0]);
  for (const [len, at, yaw] of [[END * 2, [0, 0, -BACK], 0], [D, [END, 0, mz], -PI / 2], [D, [-END, 0, mz], PI / 2]]) { // panels as high as a table, a rail, a skirting, beams
    const g = (w, h, d, x, y, z, c = DARK) => { const a = cos(yaw), b = sin(yaw); A.box(w, h, d, c, WOOD, [at[0] + x * a + z * b, y, at[2] - x * b + z * a], [0, yaw, 0]); }; g(len, 1.05, .05, 0, .525, .02, OAK); g(len, .09, .12, 0, 1.08, .05); g(len, .20, .10, 0, .10, .04); g(len, .16, .16, 0, HIGH - .9, .06);
    const n = Math.round(len / .82); for (let i = 0; i <= n; i++) g(.10, .84, .06, (i / n - .5) * (len - .1), .61, .055);
  }
  for (let i = -2; i <= 2; i++) A.box(.26, .30, D, DARK, WOOD, [i * 3.3, HIGH - .15, mz]);
  for (const [x, y, w, h] of [[-5.6, 2.55, .82, 1.05], [-3.5, 2.75, .62, .78], [3.1, 2.7, .66, .84], [5.2, 2.5, .86, 1.1]]) { for (const [bw, bh, dx, dy] of [[w + .2, .1, 0, h / 2 + .05], [w + .2, .1, 0, -h / 2 - .05], [.1, h, w / 2 + .05, 0], [.1, h, -w / 2 - .05, 0]]) A.box(bw, bh, .08, '#8a5f28', WOOD, [x + dx, y + dy, -BACK + .05]); A.box(w, h, .03, '#171013', PLAIN, [x, y, -BACK + .02]); A.turned([[.001, .3], [.10, .27], [.13, .17], [.10, .06], [.07, .0], [.20, -.10], [.25, -.3], [.001, -.3]], 10, '#2b2023', PLAIN, [x, y - .02, -BACK + .035], [0, 0, 0], [1, 1, .06]); } // people who are nearly black by now
  return A.make();
}
function chairShape() { // high, narrow, with thorns for a crown: the chairs of the house
  const A = createClay(), leg = [[.026, 0], [.034, .05], [.020, .10], [.034, .24], [.022, .30], [.036, .43]]; for (const x of [-.2, .2]) { A.turned(leg, 7, DARK, WOOD, [x, 0, .2]); A.box(.045, 1.52, .05, DARK, WOOD, [x, .76, -.215], [-.05, 0, 0]); A.turned([[.001, .17], [.012, .10], [.030, .05], [.018, 0]], 6, OAK, WOOD, [x, 1.50, -.255]); }
  A.box(.48, .055, .46, OAK, WOOD, [0, .445, 0]); A.turned([[.001, .055], [.17, .05], [.215, .02], [.22, 0]], 12, '#5c1a26', CLOTH, [0, .47, .01], [0, 0, 0], [1, 1, .95]);
  for (const y of [.62, 1.40]) A.box(.40, .07, .035, OAK, WOOD, [0, y, -.225 - (y - .6) * .04]); for (let i = -2; i <= 2; i++) A.box(.028, .76, .022, DARK, WOOD, [i * .068, 1.0, -.24], [-.05, 0, i * -.02]);
  for (let i = -3; i <= 3; i++) A.put(new THREE.ConeGeometry(.026, .20 - Math.abs(i) * .025, 5), OAK, WOOD, [i * .055, 1.50 + (3 - Math.abs(i)) * .02, -.262], [0, 0, -i * .16]); return A.make();
}
function tableTop() { // 2 long, is stretched; the cloth has folds and hangs down to the seats
  const A = createClay(), w = WIDE; A.box(2, .06, w * 2 - .06, DARK, WOOD, [0, TOP - .04, 0]);
  A.sheet((u, v) => { const x = (u - .5) * 2.02, s = (v - .5) * 2, over = max(0, Math.abs(s) - .72) / .28, f = sin(x * 34 + (s > 0 ? 1 : 4)) * .55 + sin(x * 71 + 2) * .25; const z = Math.sign(s) * (min(Math.abs(s), .72) / .72 * (w + .012) + over * (.025 + .035 * f)); return [x, TOP - .30 * over - .03 * over * sin(x * 9 + s) + (over ? 0 : .002), -z]; }, 90, 22, LINEN, CLOTH); return A.make();
}
function plate() { const A = createClay(); A.turned([[.001, .012], [.075, .010], [.085, .018], [.125, .030], [.127, .024], [.08, 0], [.001, 0]], 20, '#b9ab98', WOOD, [0, TOP + .003, 0]); A.turned([[.001, .004], [.034, .002], [.008, .014], [.007, .075], [.030, .100], [.042, .14], [.036, .185], [.033, .185], [.038, .14], [.001, .105]], 12, '#6e5a3c', WOOD, [.19, TOP + .003, .06]); A.box(.014, .004, .17, '#8c8474', WOOD, [-.17, TOP + .006, 0], [0, .1, 0]); return A.make(); }
function candle() { const A = createClay(); A.turned([[.001, .012], [.075, .008], [.080, 0], [.012, .024], [.018, .06], [.010, .10], [.030, .135], [.034, .15], [.001, .15]], 12, BRASS, WOOD, [0, TOP, 0]); A.turned([[.001, .325], [.012, .33], [.017, .32], [.019, .27], [.024, .24], [.019, .22], [.022, .15]], 10, '#d8c79c', PLAIN, [0, TOP, 0]); return A.make(); }
function lampShape() { const A = createClay(); A.turned([[.001, .0], [.095, 0], [.10, .015], [.05, .03], [.022, .06], [.030, .09], [.075, .125], [.085, .165], [.070, .20], [.035, .215], [.040, .24], [.001, .24]], 16, BRASS, WOOD, [0, TOP, 0]); A.turned([[.034, .24], [.066, .30], [.060, .37], [.036, .44], [.030, .54]], 14, '#ffce86', GLOW, [0, TOP, 0]); return A.make(); }

export function createRoom({ low } = {}) {
  const scene = new THREE.Scene(), P = createPaint(), mat = P.make(), glass = P.make({}, { side: THREE.DoubleSide }), own = [], keep = o => { own.push(o); return o; }, hide = o => { o.frustumCulled = false; return o; }; scene.background = C('#020208');
  const mesh = (g, m = mat, n = 0) => { const o = hide(n ? new THREE.InstancedMesh(keep(g), m, n) : new THREE.Mesh(keep(g), m)); scene.add(o); return o; };
  const box = mesh(walls()), top = mesh(tableTop(), glass), chairs = mesh(chairShape(), mat, 14), plates = mesh(plate(), mat, 14), sticks = mesh(candle(), mat, 4), lampO = mesh(lampShape(), glass);
  const LEAN = { value: 0 };
  // ---- flames: a leaf of light that always looks at you
  const fg = keep(new THREE.PlaneGeometry(1, 1)), fm = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: P.U.time, lean: LEAN }, vertexShader: 'attribute vec4 spot; varying vec2 p; varying float k; void main() { p = position.xy * 2.0; k = spot.w; vec4 c = viewMatrix * vec4( spot.xyz, 1.0 ); c.xy += position.xy * vec2( 0.62, 0.62 ) * step( 0.001, k ); gl_Position = projectionMatrix * c; }',
    fragmentShader: 'uniform float time, lean; varying vec2 p; varying float k; void main() { vec2 q = p; q.x -= lean * 0.9 * max( 0.0, p.y + 0.12 ); q.y += abs( lean ) * 0.25 * max( 0.0, p.y + 0.12 ); q.x += 0.02 * sin( time * 7.0 + p.y * 9.0 ) * smoothstep( -0.1, 0.4, p.y ); float y = ( q.y + 0.12 ) / 0.34, w = 0.055 * sqrt( max( y, 0.0 ) ) * ( 1.0 - y ) * 2.4, f = smoothstep( w, w * 0.35, abs( q.x ) ) * step( 0.0, y ) * step( y, 1.0 ), h = exp( - dot( p, p ) * 9.0 ) * 0.30 * smoothstep( 1.0, 0.6, length( p ) ); vec3 c = mix( vec3( 1.0, 0.45, 0.10 ), vec3( 1.0, 0.93, 0.70 ), smoothstep( 0.15, 0.6, f * ( 1.0 - 0.5 * y ) ) ) * f * 1.4 + vec3( 1.0, 0.50, 0.18 ) * h; gl_FragColor = vec4( c * k, 1.0 ); }' }));
  const flames = hide(new THREE.InstancedMesh(fg, fm, 5)), spot = new THREE.InstancedBufferAttribute(new Float32Array(20), 4); fg.setAttribute('spot', spot); flames.renderOrder = 20; scene.add(flames); for (let i = 0; i < 5; i++) flames.setMatrixAt(i, new THREE.Matrix4());
  // ---- the shadow of the lamp: the same room seen from the lamp, black on white
  const size = low ? 512 : 1024, sun = keep(new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })), eye = new THREE.PerspectiveCamera(100, 1, .12, 40), black = keep(new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide })), B = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); eye.layers.set(CAST); P.U.shadow.value = sun.texture; const goal = V(0, 1.5, -BACK); for (const o of [top, chairs, plates, sticks]) o.layers.enable(CAST);
  const at = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = V(0, 1, 0), one = V(1, 1, 1), white = C('#ffffff'), was = C('#000'), lamp = { at: V(0, TOP + .36, 0), k: 1, col: C('#ffad5c') };
  const R = { lean: LEAN, scene, U: P.U, paint: P, lamp, lights: P.U.flames.value, box, top, chairs, plates, sticks, lampO, mesh, keep, own, eye, black, sun,
    aim(x, y, z, fov = 100) { goal.set(x, y, z); eye.fov = fov; },
    table(half, x = 0) { top.scale.set(half, 1, 1); top.position.x = x; }, // half its length
    seats(l) { chairs.count = l.length; l.forEach((s, i) => { at.compose(V(s.x, s.y || 0, s.z), q.setFromEuler(new THREE.Euler(s.tip || 0, s.yaw, s.roll || 0, 'YXZ')), one); chairs.setMatrixAt(i, at); }); chairs.instanceMatrix.needsUpdate = true; },
    dishes(l) { plates.count = l.length; l.forEach((s, i) => { at.compose(V(s.x, 0, s.z), q.setFromAxisAngle(Y, s.yaw), one); plates.setMatrixAt(i, at); }); plates.instanceMatrix.needsUpdate = true; },
    candles(l) { sticks.count = l.length; l.forEach((s, i) => { at.makeTranslation(s.x, s.y || 0, s.z); sticks.setMatrixAt(i, at); R.lights[i].set(s.x, TOP + .40 + (s.y || 0), s.z, s.k * .42); spot.setXYZW(i + 1, s.x, TOP + .39 + (s.y || 0), s.z, s.k); }); for (let i = l.length; i < 4; i++) { R.lights[i].w = 0; spot.setW(i + 1, 0); } sticks.instanceMatrix.needsUpdate = true; },
    shade(r) { // once before the picture
      P.U.lampAt.value.copy(lamp.at); P.U.lampCol.value.copy(lamp.col); P.U.lampK.value = lamp.k; lampO.position.set(lamp.at.x, 0, lamp.at.z); spot.setXYZW(0, lamp.at.x, TOP + .35, lamp.at.z, lampO.visible ? min(1.3, lamp.k) : 0); spot.needsUpdate = true;
      eye.position.copy(lamp.at); eye.lookAt(goal); eye.updateProjectionMatrix(); eye.updateMatrixWorld(true); P.U.shadowM.value.multiplyMatrices(B, at.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)); if (!P.U.shadowK.value) return;
      const rt = r.getRenderTarget(), a = r.getClearAlpha(), bg = scene.background; r.getClearColor(was); scene.background = null; scene.overrideMaterial = null; const l = []; scene.traverse(o => { if (o.isMesh && o.layers.isEnabled(CAST) && o.visible) { l.push([o, o.material]); if (!o.material.isShaderMaterial || !o.userData.ownShadow) o.material = o.userData.dark || black; } });
      r.setClearColor(white, 1); r.setRenderTarget(sun); r.clear(); try { r.render(scene, eye); } finally { for (const [o, m] of l) o.material = m; r.setRenderTarget(rt); r.setClearColor(was, a); scene.background = bg; } },
    dispose() { for (const o of own) o.dispose?.(); mat.dispose(); glass.dispose(); } };
  return R;
}
