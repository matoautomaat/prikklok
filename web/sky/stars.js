// WOLKENTUIN: the night sky. Thousands of stars, the river of stars, the moon as it really is tonight, and three figures
// of our own that shine up while you look at them: only to see, nothing to find or to keep. No picture is loaded: the stars are points (one call, sharp on every screen), the river and
// the moon are worked out in the air itself (look.js puts RIVER and MOON in its sky).
//   catalogue(n)      { pos, a } : where they stand, and [size, turn to appear 0..1, chance, warmth]
//   FIGURES           turtle, wok, dragon: { key, az, el, deg, p: [[x, y, size]], l: [[from, to]] }
//   moonAge(ms)       0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter: of the real moon
//   createStars(U)    { group, update(dt, camera, height), figures }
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
  const S = FIGURES.map(f => ({ key: f.key, mid: new THREE.Vector3(...dirOf(f.az, f.el)), hold: 0, k: 0 })), ahead = new THREE.Vector3(), m = new THREE.Vector3();
  const out = { group, points, lines, figures: S, uni,
    set few(v) { g.setDrawRange(0, v ? 1900 : Infinity); },
    // height: of the picture in dots; hour 0..1: the sky turns a little in a night
    update(dt, camera, height, hour = 0.87) {
      const st = U.stars.value; points.visible = st > 0.01; uni.spin.value = (hour - 0.87) * 1.1; uni.px.value = Math.max(1, height / 844) * 0.92; if (!points.visible) { lines.visible = false; for (const s of S) s.hold = s.k = 0; return; }
      camera.getWorldDirection(ahead); let any = false; const c = Math.cos(uni.spin.value), n = Math.sin(uni.spin.value);
      S.forEach((s, i) => { m.set(s.mid.x * c - s.mid.z * n, s.mid.y, s.mid.x * n + s.mid.z * c); const near = st > 0.75 && ahead.dot(m) > 0.962; s.hold = near ? Math.min(4.5, s.hold + dt) : Math.max(0, Math.min(s.hold, 3) - dt); const want = s.hold > 0.9 ? 1 : 0; s.k += clamp(want - s.k, -dt * 0.7, dt * 0.55); uni.show.value[i] = s.k; any ||= s.k > 0.01; });
      lines.visible = any;
    },
    dispose() { for (const o of [points, lines]) { o.geometry.dispose(); o.material.dispose(); } } };
  out.few = few; return out;
}

// ------------------------------------------------------------------ the colours of a day
// They live here and not in a file of their own: this one is there from the first picture on, and that one may not ask for more files (files.test.mjs).
// Colours only, no picture: look.js lays them over its own hours (HOURS) and blends them as it always did, so nothing more is drawn.
// The owner, 29-12: "i want the day to be more variety, like morning, dawn, sunrise, sunset, dusk dawn, all beautiful colours". A day goes dawn, sunrise, golden morning, morning,
// noon, golden afternoon, sunset, dusk, blue hour, night. Not every day has the same colours: the day of the isles (rules/clock.js: day, the same for everybody) says which row it is.
//   paletteOf(day)            which row, 0..5        lit(hour)  how much the hour wins from the colours of a place: most at sunrise and sunset
//   DAYS[row][hour]           what is other than in HOURS, by the hour of the light
//   lightHour(clock)          the hour of the light at an hour of the clock: all of them get their minutes, and the night stays a night
// A day begins while it is still dark: after TURN the sky belongs to the next day, and a night is nearly the same in every row, so the change is never seen.
export const TURN = 0.868, ROWS = 6;
const ORDER = [0, 3, 1, 4, 2, 5]; // two that look alike never follow each other
export const paletteOf = day => ORDER[((Math.floor(day) % ROWS) + ROWS) % ROWS];

// [hour of the clock, hour of the light]: minutes of 24:   sunrise 0-1, golden morning 1-3, morning 3-7, noon 7-12, golden 13-14.5, sunset 15-16.5, dusk 16.5-18, blue hour 18-19, night 19-22.6, dawn 22.6-24
const WAY = [[0, 0], [0.05, 0.04], [0.13, 0.13], [0.29, 0.28], [0.40, 0.41], [0.52, 0.53], [0.585, 0.605], [0.645, 0.662], [0.70, 0.712], [0.752, 0.755], [0.795, 0.81], [0.938, 0.925], [0.972, 0.968], [1, 1]];
export const lightHour = h => { h -= Math.floor(h); let i = 1; while (h > WAY[i][0]) i++; const [a, x] = WAY[i - 1], [b, y] = WAY[i]; const v = x + (y - x) * (h - a) / (b - a); return v - Math.floor(v); };

// how much an area gives way to the sky: at noon a garden has its own light, a sunset belongs to everybody
const FREE = [[0, 0.62], [0.05, 0.42], [0.15, 0.10], [0.28, 0], [0.53, 0], [0.605, 0.45], [0.665, 0.68], [0.712, 0.62], [0.755, 0.40], [0.81, 0], [0.925, 0], [0.968, 0.45], [1, 0.62]];
export const lit = h => { let i = 1; while (i < FREE.length - 1 && h > FREE[i][0]) i++; const [a, x] = FREE[i - 1], [b, y] = FREE[i], k = Math.max(0, Math.min(1, (h - a) / (b - a))); return x + (y - x) * k * k * (3 - 2 * k); };

// of each: sun and shade on everything that stands, the sky from above to the horizon (top mid low), the air far off (fog glow), clouds (light cl, middle cm, shade cs, edge ce), the sea of clouds (sl ss)
export const DAYS = [
  { // 0  peach: warm and friendly, the one that was always there
    0.605: { sun: '#FFD694', top: '#5E74C4', mid: '#C7A4C8', low: '#FFD998', fog: '#E8C2B0', glow: '#FFDE94', cl: '#FFE6A6', cm: '#EBB4B8', cs: '#9A84C0' },
    0.665: { sun: '#FFB48E', top: '#2A3A86', mid: '#9A68A8', low: '#FF9A62', fog: '#B5829E', glow: '#FFA464', cl: '#FFB288', cm: '#C67C9C', cs: '#54509A', ce: '#FFDC9C', sl: '#F4A294', ss: '#7C62A2' },
  },
  { // 1  rose and mint: a pink morning over green air, an evening like the inside of a shell
    0.968: { top: '#123054', mid: '#4C6C98', low: '#E8A4B4', fog: '#64789E', glow: '#F4AEB8', cl: '#CC98B4', cm: '#6C76A6' },
    0: { sun: '#FFC6BC', shade: '#7E8ACC', up: '#96B0E2', rim: '#FFD8D2', top: '#3A86B4', mid: '#98C8C8', low: '#FFB4B4', fog: '#D2B8C8', glow: '#FFB2AA', cl: '#FFC8CC', cm: '#E2A4C4', cs: '#7C7CB8', ce: '#FFE4DC', sl: '#FBCBD0', ss: '#9AA2CA' },
    0.05: { sun: '#FFDCC4', top: '#3A96C6', mid: '#94D2D8', low: '#FFD6CC', fog: '#DEDFE2', glow: '#FFD2C2', cl: '#FFF0EE', cm: '#F0CEDC', cs: '#9AA6D4', sl: '#FFEAE8', ss: '#B6CCDE' },
    0.15: { top: '#2A86CC', mid: '#78C4E4', low: '#EAF0E2', fog: '#CCE8EC', cm: '#DCE8F0' },
    0.41: { top: '#1A72C4', mid: '#56B6E8', low: '#CFF0EC', fog: '#BEE4EE' },
    0.605: { sun: '#FFD2B0', shade: '#A48CCC', top: '#4C86BC', mid: '#AFC0CE', low: '#FFC8B4', fog: '#E4C2C4', glow: '#FFCCAE', cl: '#FFDCCA', cm: '#EEAEBE', cs: '#9488C0', sl: '#FFD4C4', ss: '#B498C2' },
    0.665: { sun: '#F8AAA8', shade: '#6C6ABC', top: '#1F4C80', mid: '#8A74A8', low: '#FF8E9A', fog: '#B2809E', glow: '#FF9C9C', cl: '#FFA4AC', cm: '#CC74A4', cs: '#4E5294', ce: '#FFD0BC', sl: '#F298AC', ss: '#7466A4' },
    0.712: { top: '#0C2448', mid: '#40507E', low: '#E07E94', fog: '#5C5480', glow: '#F48E9C', cl: '#CE829A', cm: '#68548C' },
    0.755: { top: '#04142A', mid: '#123050', low: '#4C6690', fog: '#1C3254', glow: '#6A6E96' },
  },
  { // 2  amber and deep blue: copper light, long and clear
    0.968: { top: '#0A1844', mid: '#3C4A8C', low: '#E8A070', fog: '#585A84', glow: '#F4AC74', cl: '#C09080', cm: '#645C8C' },
    0: { sun: '#FFC080', shade: '#7480C8', down: '#C29468', rim: '#FFD8A0', top: '#1E5CB0', mid: '#8AA2CC', low: '#FFBE70', fog: '#CCB09C', glow: '#FFB45C', cl: '#FFD494', cm: '#DCA084', cs: '#6470AC', ce: '#FFE8A8', sl: '#F8C898', ss: '#8C8EBA' },
    0.05: { sun: '#FFDA96', top: '#1C6CC8', mid: '#72B0E4', low: '#FFE0A0', fog: '#DCDCD0', glow: '#FFD688', cl: '#FFF2CC', cm: '#ECD4BC', cs: '#8C98CC' },
    0.15: { top: '#1668CC', mid: '#5CACEC', low: '#F6EACA', glow: '#FFE6AE' },
    0.41: { top: '#1058BC', mid: '#3C98E8', low: '#CCE4F0', fog: '#B8D4F0' },
    0.605: { sun: '#FFCE78', shade: '#987CBC', top: '#3C6CB4', mid: '#C4A48C', low: '#FFCC70', fog: '#E4B888', glow: '#FFD070', cl: '#FFDC84', cm: '#E89C74', cs: '#8C6C9C', ce: '#FFF0B0', sl: '#FFCC84', ss: '#B4869C' },
    0.665: { sun: '#FFA262', shade: '#6460AC', down: '#B4705C', top: '#142C70', mid: '#765C8C', low: '#FF8436', fog: '#AC7468', glow: '#FF9038', cl: '#FF9C58', cm: '#C4605C', cs: '#403C78', ce: '#FFD484', sl: '#EC8C64', ss: '#684E7C' },
    0.712: { top: '#08144A', mid: '#343070', low: '#E46C3C', fog: '#54406C', glow: '#F87C48', cl: '#CC7058', cm: '#5C3C70' },
    0.755: { top: '#030A26', mid: '#101E50', low: '#54487C', glow: '#7C5C80' },
  },
  { // 3  lilac: soft and quiet, everything a little like silk
    0.968: { top: '#1A1A54', mid: '#5A4E9C', low: '#DCA0CC', fog: '#6C609C', glow: '#E8ACC8', cl: '#BC90C0', cm: '#6C5CA4' },
    0: { sun: '#F6C4C8', shade: '#8480D0', up: '#A4A0EC', down: '#AC8EA0', rim: '#FFDCE4', top: '#4C5CC0', mid: '#B49CE0', low: '#FCC0CC', fog: '#CCB0DC', glow: '#FCC0C4', cl: '#FCD0DC', cm: '#CCA0DC', cs: '#706CBC', ce: '#FFE4E8', sl: '#F0CCE0', ss: '#9C90D4' },
    0.05: { sun: '#FFE0CC', shade: '#9292DE', top: '#4478D0', mid: '#A0B4F0', low: '#FCDCE0', fog: '#DCD8F0', glow: '#FFDCD0', cl: '#FFF4F4', cm: '#E4D0F0', cs: '#A09CDC', sl: '#FFECF2', ss: '#C0BCEA' },
    0.15: { top: '#3478D4', mid: '#84B4F4', low: '#F0E8F0', fog: '#D4DCF8', cm: '#DCDCF8', cs: '#989EE0' },
    0.41: { top: '#2464CC', mid: '#60A4F4', low: '#DCE4FA', fog: '#C4D4FA' },
    0.605: { sun: '#FCD0B8', shade: '#9C8CDC', top: '#6470CC', mid: '#C4A4E0', low: '#FFD0C4', fog: '#DCBCDC', glow: '#FFD0BC', cl: '#FFDCD4', cm: '#DCACDC', cs: '#8C7CCC', sl: '#FCD0DC', ss: '#AC94DC' },
    0.665: { sun: '#E8A8C0', shade: '#6862BC', top: '#2C2C80', mid: '#8460B8', low: '#F894BC', fog: '#9C74B4', glow: '#FC9CB8', cl: '#F0A4C8', cm: '#A870BC', cs: '#4C4494', ce: '#FFCCD0', sl: '#DC98CC', ss: '#6C5CB0' },
    0.712: { top: '#141450', mid: '#463888', low: '#C878AC', fog: '#58488C', glow: '#E08CB0', cl: '#B07CB0', cm: '#5C4894' },
    0.755: { top: '#090A2E', mid: '#1E1E5C', low: '#5C4C94', fog: '#26265C', glow: '#70589C' },
  },
  { // 4  fire: the big red evening, and a dawn with a green edge
    0.968: { top: '#0C2450', mid: '#3C6C8C', low: '#DCB88C', fog: '#587488', glow: '#ECC494', cl: '#B4A498', cm: '#5C7494' },
    0: { sun: '#FFCC94', shade: '#7888C4', top: '#2070B4', mid: '#8CC0BC', low: '#FFD08C', fog: '#C4C4B4', glow: '#FFC884', cl: '#FFDCAC', cm: '#D8B4A4', cs: '#6C84B0', ce: '#FFECB8', sl: '#F4D4AC', ss: '#8CA4BC' },
    0.05: { top: '#2484CC', mid: '#78C4DC', low: '#FCECB8', fog: '#D4E4DC' },
    0.605: { sun: '#FFC890', shade: '#A07CB8', top: '#6068B4', mid: '#CC8CA4', low: '#FFBC7C', fog: '#E0A89C', glow: '#FFC078', cl: '#FFCC90', cm: '#E88C88', cs: '#84689C', ce: '#FFE8AC', sl: '#FFBC94', ss: '#AC7CA4' },
    0.665: { sun: '#FF9474', shade: '#6858A8', down: '#AC6460', rim: '#FFB47C', top: '#281C5C', mid: '#8C3C78', low: '#FF6440', fog: '#9C5470', glow: '#FF7444', cl: '#FF8060', cm: '#B44068', cs: '#40286C', ce: '#FFC880', sl: '#E46C6C', ss: '#5C3C7C' },
    0.712: { sun: '#CC7474', top: '#140E3C', mid: '#4C2460', low: '#DC4C44', fog: '#502C5C', glow: '#F4644C', cl: '#C45458', cm: '#582C64', cs: '#1E1444' },
    0.755: { top: '#08081E', mid: '#1E1844', low: '#5C3460', fog: '#241C44', glow: '#7C4464' },
  },
  { // 5  clear glass: cool and bright, a lemon morning and an evening of turquoise
    0.968: { top: '#0A2448', mid: '#34648C', low: '#C8C4B0', fog: '#4C7090', glow: '#E0D0AC', cl: '#A4ACB4', cm: '#507498' },
    0: { sun: '#FFE0A4', shade: '#7C94CC', up: '#94C0E4', down: '#B4A884', top: '#1C7CB8', mid: '#84CCD4', low: '#FFE8AC', fog: '#C4D8D0', glow: '#FFE49C', cl: '#FFF0C8', cm: '#CCD0D0', cs: '#7494BC', ce: '#FFF8CC', sl: '#F8ECCC', ss: '#98B8CC' },
    0.05: { sun: '#FFECB8', top: '#1C84D0', mid: '#70C8EC', low: '#FCF4CC', fog: '#D0ECEC', cl: '#FFFFF0', cm: '#D4E8F0' },
    0.15: { top: '#1478D0', mid: '#58BCF0', low: '#E8F4E4', fog: '#C4E8F4' },
    0.41: { top: '#0C64C4', mid: '#3CACF0', low: '#C4F0F4', fog: '#B4E4F4' },
    0.605: { sun: '#FFE49C', shade: '#8C94CC', top: '#2C84B8', mid: '#9CCCC4', low: '#FFE494', fog: '#D8D4B4', glow: '#FFE48C', cl: '#FFF0B0', cm: '#E4C8A8', cs: '#8494B8', sl: '#FCE8B4', ss: '#A4B0C0' },
    0.665: { sun: '#FCC48C', shade: '#5C74B4', down: '#9C8480', top: '#0C4878', mid: '#4C9098', low: '#FFC070', fog: '#9CA09C', glow: '#FFBC68', cl: '#FFC88C', cm: '#B88C98', cs: '#3C5C8C', ce: '#FFE8A4', sl: '#E4B49C', ss: '#587CA0' },
    0.712: { sun: '#C89C8C', top: '#04204C', mid: '#1C5470', low: '#DC9468', fog: '#3C5878', glow: '#F0A470', cl: '#B88C88', cm: '#4C5C84', cs: '#183058' },
    0.755: { top: '#02102A', mid: '#0C2C4C', low: '#3C6080', fog: '#14304C', glow: '#5C7088' },
  },
];

// ---- the accent of a land. Three lands keep their own light all day, so there was no morning and no evening. There the sky now turns too, in a colour of their own:
// OWNSKY[area] = [clouds, edge of the sky, how much of the day itself comes through]. Only the hue counts, never how bright it is, so you see as much as before. Every other land has the sky of the day.
export const OWNSKY = { haunted: ['#8A5CE0', '#A25CD8', 0.05], evening: ['#FF8A5C', '#FF6FA0', 0.42], storm: ['#FF6A3C', '#FF7A30', 0.34] }; // the haunted garden violet, the fair peach and raspberry, the mountain embers
export const BORROWED = { peak: { haunted: 'storm' } }; // a land that borrows the light of another keeps its own accent: [land][area]. The foot of the mountain
const WASH = { cl: [0, 0.6], ce: [0, 0.3], cm: [0, 0.45], sl: [0, 0.5], rim: [0, 0.25], low: [1, 0.5], mid: [0, 0.3], glow: [1, 0.35], fog: [0, 0.28] }, hueOf = Object.fromEntries(Object.entries(OWNSKY).map(([k, l]) => [k, [new THREE.Color(l[0]), new THREE.Color(l[1])]])), bright = c => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
export function accent(o, area, k) { // lays it over a light, k 0..1
  const T = hueOf[area]; if (T && k > 0.004) for (const q in WASH) { const c = o[q], t = T[WASH[q][0]], l = bright(c) / bright(t), w = WASH[q][1] * k; c.r += (Math.min(1, t.r * l) - c.r) * w; c.g += (Math.min(1, t.g * l) - c.g) * w; c.b += (Math.min(1, t.b * l) - c.b) * w; }
}
