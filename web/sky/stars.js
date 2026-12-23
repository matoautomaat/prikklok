// WOLKENTUIN: the night sky. Thousands of stars, the river of stars, the moon as it really is tonight, and three figures
// of our own that you can find. No picture is loaded: the stars are points (one call, sharp on every screen), the river and
// the moon are worked out in the air itself (look.js puts RIVER and MOON in its sky).
//   catalogue(n)      { pos, a } : where they stand, and [size, turn to appear 0..1, chance, warmth]
//   FIGURES           turtle, wok, dragon: { key, az, el, deg, p: [[x, y, size]], l: [[from, to]] }
//   moonAge(ms)       0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter: of the real moon
//   createStars(U)    { group, update(dt, camera, height), figures, on } on = (key, first) => {}: you have found one
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';

const D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), dice = a => () => (a = (a * 16807) % 2147483647) / 2147483647;
const dirOf = (az, el) => [Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D)]; // az from the way (-z) to the right

// ------------------------------------------------------------------ the moon
const NEW = Date.UTC(2000, 0, 6, 18, 14), MONTH = 29.530588853 * 864e5; // a new moon, and how long it takes until the next
export const moonAge = ms => ((((ms - NEW) / MONTH) % 1) + 1) % 1;
export const moonLit = age => (1 - Math.cos(age * 2 * Math.PI)) / 2; // how much of the disc is light, 0..1
// where the light on the moon comes from, seen from here: [to the right, how much is lit, towards you]. A new moon stays a thin sickle: you must be able to find it
export function moonSun(ms) { let a = moonAge(ms); a = clamp(a, 0.075, 0.925); return [Math.sin(a * 2 * Math.PI), moonLit(a), -Math.cos(a * 2 * Math.PI)]; }

// ------------------------------------------------------------------ the figures: x to the right, y up, the size of the star
export const FIGURES = [
  { key: 'turtle', az: -24, el: 33, deg: 5.6, p: [[-1.15, 0, 1], [-0.72, 0.72, 0.8], [0.05, 1.02, 1.1], [0.78, 0.68, 0.8], [1.12, 0, 1], [1.62, 0.5, 0.9], [2.0, 0.22, 1.25], [-0.72, -0.6, 0.8], [0.78, -0.6, 0.8], [-1.62, -0.2, 0.6], [0.05, 0.32, 0.7]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [4, 5], [5, 6], [6, 4], [0, 7], [4, 8], [0, 9], [2, 10], [10, 0], [10, 4]] },
  { key: 'wok', az: -108, el: 31, deg: 5.8, p: [[-1.2, 0.25, 1.15], [-0.82, -0.42, 0.8], [0, -0.72, 1], [0.82, -0.42, 0.8], [1.2, 0.25, 1.15], [2.05, 0.66, 0.9], [-0.42, 0.62, 0.55], [-0.2, 0.98, 0.55], [-0.42, 1.36, 0.65], [0.36, 0.62, 0.55], [0.58, 0.98, 0.55], [0.36, 1.36, 0.65]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11]] },
  { key: 'dragon', az: 146, el: 34, deg: 4.5, p: [[-2.6, -0.62, 0.7], [-2.05, 0.02, 0.8], [-1.4, 0.32, 0.9], [-0.75, 0.0, 1], [-0.2, -0.48, 0.9], [0.45, -0.42, 1], [0.88, 0.08, 0.9], [1.3, 0.62, 1], [1.86, 0.82, 1.25], [2.4, 0.5, 0.9], [1.8, 0.36, 0.7], [1.55, 1.32, 0.7], [-1.0, -0.5, 0.6], [0.7, -0.98, 0.6], [3.1, 1.0, 1.5]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 7], [8, 11], [3, 12], [5, 13]] }, // the last star is his pearl
];
const spot = (f, x, y) => { const c = dirOf(f.az, f.el), a = f.az * D, r = [Math.cos(a), 0, Math.sin(a)], u = [r[1] * c[2] - r[2] * c[1], r[2] * c[0] - r[0] * c[2], r[0] * c[1] - r[1] * c[0]], k = Math.tan(f.deg * D), v = [0, 1, 2].map(i => c[i] + r[i] * x * k + u[i] * y * k), l = Math.hypot(...v); return v.map(q => q / l); };

// ------------------------------------------------------------------ the stars
export const BAND = (v => { const l = Math.hypot(...v); return v.map(q => q / l); })([0.89, 0.42, 0.153]), CORE = dirOf(196, 24); // the river of stars lies across this axis; there it is widest
export function catalogue(n = 3600) {
  const R = dice(20261), pos = [], a = [];
  for (const f of FIGURES) for (const [x, y, s] of f.p) { pos.push(...spot(f, x, y)); a.push(4.0 + s * 2.7, 0.20 - s * 0.08, R(), R() * 0.8); }
  const bell = () => (R() + R() + R() + R() - 2) / 2;
  for (let i = a.length / 4; i < n; i++) {
    let v; const milk = R() < 0.46;
    for (let t = 0; t < 60; t++) { const y = R() * 1.06 - 0.06, w = R() * Math.PI * 2, c = Math.sqrt(1 - y * y); v = [Math.sin(w) * c, y, Math.cos(w) * c]; if (!milk) break; const d = v[0] * BAND[0] + v[1] * BAND[1] + v[2] * BAND[2]; if (Math.abs(d) < Math.abs(bell()) * 0.34) break; }
    const m = R() ** 5.2, big = !milk && i % 97 === 0 ? 0.6 + R() * 0.4 : milk ? m * 0.45 : m; // very few are really bright
    pos.push(...v); a.push(1.75 + big * 6.0 + R() * 0.75, clamp(1 - big * 1.7 - R() * 0.22, 0.04, 1), R(), R() ** 1.6);
  }
  const n1 = a.length / 4, by = Array.from({ length: n1 }, (_, i) => i).sort((i, j) => a[j * 4] - a[i * 4]); by.forEach((i, k) => { a[i * 4 + 1] = (k / n1) ** 0.42; }); // the brightest comes first, then more and more
  return { pos: new Float32Array(pos), a: new Float32Array(a) };
}

// the river: in the shader of the air. n: where you look, already turned with the stars; b: a soft large noise. It needs sampler2D brush
const F = v => `vec3( ${v.map(q => q.toFixed(4)).join(', ')} )`, UP = (b => { const v = [-b[1] * b[0], 1 - b[1] * b[1], -b[1] * b[2]], l = Math.hypot(...v); return v.map(q => q / l); })(BAND), SIDE = [BAND[1] * UP[2] - BAND[2] * UP[1], BAND[2] * UP[0] - BAND[0] * UP[2], BAND[0] * UP[1] - BAND[1] * UP[0]];
export const RIVER = `
vec3 skRiver( vec3 n, float y ) {
  float d = dot( n, ${F(BAND)} ), core = max( dot( n, ${F(CORE)} ), 0.0 ); core *= core * core;
  vec2 p = vec2( atan( dot( n, ${F(SIDE)} ), dot( n, ${F(UP)} ) ), d * 1.25 ); float a = texture2D( brush, p * 0.55 + 0.13 ).g, e = texture2D( brush, p * 1.45 + 0.4 ).g, g = texture2D( brush, p * 3.7 + 0.7 ).g, h = texture2D( brush, p * 9.1 + 0.2 ).g;
  float s = a * 0.40 + e * 0.32 + g * 0.18 + h * 0.10, w = d + ( a - 0.5 ) * 0.09 + ( e - 0.5 ) * 0.05, wide = 0.085 + 0.10 * core; w = - w * w / ( wide * wide ); float milk = exp( w ), haze = exp( w / 4.5 ); // large and small clouds together
  float dust = smoothstep( 0.050, 0.004, abs( d * 0.95 - 0.012 + ( e - 0.5 ) * 0.13 + ( g - 0.5 ) * 0.055 + ( h - 0.5 ) * 0.022 ) ) * smoothstep( 0.30, 0.52, a * 0.6 + g * 0.4 + core * 0.35 ); // the dark lane of dust in the middle, frayed
  dust = max( dust, smoothstep( 0.075, 0.0, abs( e * 0.55 + g * 0.30 + h * 0.15 - 0.47 ) ) * 0.38 * milk * smoothstep( 0.35, 0.60, a ) ); // and thin ones that leave it
  vec3 c = vec3( 0.020, 0.040, 0.125 ) * haze * ( 0.5 + 0.9 * s ) + vec3( 0.105, 0.135, 0.300 ) * milk * smoothstep( 0.30, 0.72, s ) + vec3( 0.265, 0.165, 0.072 ) * milk * core * smoothstep( 0.25, 0.70, s );
  c += vec3( 0.105, 0.016, 0.060 ) * milk * smoothstep( 0.60, 0.80, e * 0.6 + h * 0.4 ) * ( 0.4 + 0.6 * core ); c *= 1.0 - dust * 0.86; // here and there a rosy cloud
  c += vec3( 0.62, 0.70, 0.92 ) * haze * smoothstep( 0.52, 0.80, texture2D( brush, p * 19.0 ).b * texture2D( brush, p * 31.0 + 0.3 ).b ) * 0.42 * ( 1.0 - dust * 0.8 ); // the finest stars, as grain
  return c * smoothstep( -0.02, 0.26, y );
}`;

const VERT = `attribute vec4 a; uniform float stars, skTime, spin, px, moon; uniform vec3 moonAt, moonSun; varying vec4 c; varying float big;
void main() { float s = sin( spin ), k = cos( spin ); vec3 p = vec3( position.x * k - position.z * s, position.y, position.x * s + position.z * k ); float y = p.y;
  float on = smoothstep( a.y * 0.84, a.y * 0.84 + 0.14, stars ), slow = 1.1 + fract( a.z * 7.31 ) * 2.6, t = sin( skTime * slow + a.z * 91.0 ) * 0.6 + sin( skTime * slow * 1.73 + a.z * 37.0 ) * 0.4;
  float twinkle = 1.0 + t * ( 0.10 + 0.26 * ( 1.0 - y ) * ( 1.0 - y ) ), low = smoothstep( -0.05, 0.17, y ), m = acos( clamp( dot( p, moonAt ), -1.0, 1.0 ) ); m = mix( 1.0, smoothstep( 0.150, 0.158, m ) * ( 1.0 - 0.62 * moonSun.y * exp( - ( m - 0.15 ) * 5.5 ) ), moon ); // by the moon you see fewer
  float z = clamp( ( a.x - 1.4 ) / 5.5, 0.0, 1.0 ), v = on * twinkle * low * m * ( 0.62 + 0.55 * z );
  c = vec4( mix( mix( vec3( 0.70, 0.82, 1.0 ), vec3( 1.0, 0.98, 0.94 ), smoothstep( 0.0, 0.45, a.w ) ), vec3( 1.0, 0.72, 0.46 ), smoothstep( 0.55, 1.0, a.w ) ) * v, 1.0 ); big = z;
  gl_Position = projectionMatrix * vec4( mat3( viewMatrix ) * p, 1.0 ); gl_Position.z = gl_Position.w * 0.99999; gl_PointSize = v < 0.004 ? 0.0 : max( 1.6, a.x * px * ( 1.0 + 0.9 * z ) ); }`;
const FRAG = `varying vec4 c; varying float big; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length( q ); if ( r > 1.0 ) discard;
  float dot_ = smoothstep( 0.62 - 0.36 * big, 0.10, r ), halo = pow( 1.0 - r, 3.0 ) * 0.34 * big, ray = big > 0.55 ? ( smoothstep( 0.09, 0.0, abs( q.x ) ) + smoothstep( 0.09, 0.0, abs( q.y ) ) ) * pow( 1.0 - r, 2.2 ) * 0.45 : 0.0; // only the brightest have rays
  gl_FragColor = vec4( c.rgb * ( dot_ + halo + ray ), 1.0 );\n#include <colorspace_fragment>\n}`;
const LINE_V = `attribute vec3 to; attribute vec4 k; uniform float skTime, spin, show[ ${FIGURES.length} ], wide, stars; varying vec2 q; varying float al;
void main() { float s = sin( spin ), c = cos( spin ); mat3 T = mat3( c, 0.0, s, 0.0, 1.0, 0.0, - s, 0.0, c ); mat3 V = mat3( viewMatrix ); vec4 A = projectionMatrix * vec4( V * ( T * position ), 1.0 ), B = projectionMatrix * vec4( V * ( T * to ), 1.0 );
  float v = show[ int( k.z + 0.5 ) ], grow = clamp( v * 1.6 - k.w * 0.6, 0.0, 1.0 ); al = v * stars; vec4 P = mix( A, B, 0.07 + k.x * 0.86 * grow ); vec2 asp = vec2( projectionMatrix[ 1 ][ 1 ] / projectionMatrix[ 0 ][ 0 ], 1.0 ), d = normalize( ( B.xy / B.w - A.xy / A.w ) * asp + 0.00001 );
  if ( A.w < 0.02 || B.w < 0.02 ) al = 0.0; q = vec2( k.x, k.y ); P.xy += vec2( - d.y, d.x ) / asp * k.y * wide * P.w; gl_Position = P; gl_Position.z = P.w * 0.99998; }`;
const LINE_F = `varying vec2 q; varying float al; void main() { float e = 1.0 - abs( q.y ); gl_FragColor = vec4( vec3( 0.62, 0.76, 1.0 ) * al * e * e * 0.60, 1.0 );\n#include <colorspace_fragment>\n}`;

export function createStars(U, { few = false } = {}) {
  const group = new THREE.Group(), { pos, a } = catalogue(), g = new THREE.BufferGeometry(), add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4));
  const uni = { stars: U.stars, skTime: U.time, spin: { value: 0 }, px: { value: 1 }, moon: U.moon, moonAt: U.moonAt, moonSun: U.moonSun, show: { value: FIGURES.map(() => 0) }, wide: { value: 0.0022 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({ ...add, name: 'stars', uniforms: uni, vertexShader: VERT, fragmentShader: FRAG })); points.renderOrder = -100; points.name = 'stars'; // first of all that is see-through: clouds and islands go before them
  const P = [], T = [], K = [], I = []; FIGURES.forEach((f, n) => f.l.forEach(([i, j], m) => { const A = spot(f, ...f.p[i]), B = spot(f, ...f.p[j]), o = P.length / 3; for (const [e, s] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { P.push(...A); T.push(...B); K.push(e, s, n, m / f.l.length); } I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lg.setAttribute('to', new THREE.Float32BufferAttribute(T, 3)); lg.setAttribute('k', new THREE.Float32BufferAttribute(K, 4)); lg.setIndex(I);
  const lines = new THREE.Mesh(lg, new THREE.ShaderMaterial({ ...add, name: 'figures', side: THREE.DoubleSide, uniforms: uni, vertexShader: LINE_V, fragmentShader: LINE_F })); lines.renderOrder = -99; lines.visible = false;
  for (const o of [points, lines]) { o.frustumCulled = false; o.matrixAutoUpdate = false; group.add(o); }
  const S = FIGURES.map(f => ({ key: f.key, mid: new THREE.Vector3(...dirOf(f.az, f.el)), hold: 0, k: 0, seen: false })), ahead = new THREE.Vector3(), m = new THREE.Vector3();
  const out = { group, points, lines, figures: S, on: null, uni,
    set few(v) { g.setDrawRange(0, v ? 1900 : Infinity); },
    // height: of the picture in dots; hour 0..1: the sky turns a little in a night
    update(dt, camera, height, hour = 0.87) {
      const st = U.stars.value; points.visible = st > 0.01; uni.spin.value = (hour - 0.87) * 1.1; uni.px.value = Math.max(1, height / 844) * 0.92; if (!points.visible) { lines.visible = false; for (const s of S) s.hold = s.k = 0; return; }
      camera.getWorldDirection(ahead); let any = false; const c = Math.cos(uni.spin.value), n = Math.sin(uni.spin.value);
      S.forEach((s, i) => { m.set(s.mid.x * c - s.mid.z * n, s.mid.y, s.mid.x * n + s.mid.z * c); const near = st > 0.75 && ahead.dot(m) > 0.962; s.hold = near ? Math.min(4.5, s.hold + dt) : Math.max(0, Math.min(s.hold, 3) - dt); const want = s.hold > 0.9 ? 1 : 0; if (want && s.k === 0) { out.on?.(s.key, !s.seen); s.seen = true; } s.k += clamp(want - s.k, -dt * 0.7, dt * 0.55); uni.show.value[i] = s.k; any ||= s.k > 0.01; });
      lines.visible = any;
    },
    dispose() { for (const o of [points, lines]) { o.geometry.dispose(); o.material.dispose(); } } };
  out.few = few; return out;
}
