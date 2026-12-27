// The Daughter's Back: broken rock. Every face its own grey; what looks up carries snow or moss, a crack is dark. No round balls: a stone is cut with a handful of planes, as it breaks.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
const { PI, sin, cos, max, min, abs, floor, hypot, round } = Math, TAU = PI * 2, some = n => { const q = sin(n * 91.7 + 5.1) * 43758.5453; return q - floor(q); };
export const SNOW = 0xf1f6ff, SNOWS = 0xb9cbf0, MOSS = 0x8ba060, GREY = [0x85858d, 0x74757f, 0x97969b, 0x686973, 0x8b8681];
// triangles, each with a normal of its own
export function facets() { const P = [], K = [], c = new T.Color(); return { tri(a, b, d, ...cs) { P.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) { c.set(cs[i] ?? cs[0]); K.push(c.r, c.g, c.b); } }, get n() { return P.length / 9; }, done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g; } }; }
const mix = (a, b, k) => new T.Color(a).lerp(new T.Color(b), max(0, min(1, k)));
const up = (a, b, d) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], X = d[0] - a[0], Y = d[1] - a[1], Z = d[2] - a[2], nx = y * Z - z * Y, ny = z * X - x * Z, nz = x * Y - y * X; return ny / (hypot(nx, ny, nz) || 1); };

// a stone, about 1 m half across: a ball that nine planes have cut
export function block(seed, cap, det = 1) {
  const F = facets(), b = new T.IcosahedronGeometry(1, det).attributes.position, planes = Array.from({ length: 9 }, (_, i) => { const y = 1 - (i + .5) / 9 * 1.7, a = i * 2.4 + seed, r = Math.sqrt(max(0, 1 - y * y)); return [sin(a) * r, y, cos(a) * r, .66 + .3 * some(seed * 7 + i)]; });
  const at = i => { const v = [b.getX(i), b.getY(i), b.getZ(i)], l = hypot(...v), n = v.map(q => q / l); let k = 1.15; for (const [x, y, z, d] of planes) { const c = n[0] * x + n[1] * y + n[2] * z; if (c > .1) k = min(k, d / c); } return n.map(q => q * k); };
  for (let i = 0; i < b.count; i += 3) { const p = [at(i), at(i + 1), at(i + 2)]; if (p.every(v => v[1] < -.35)) continue; const n = up(...p), t = new T.Color(GREY[floor(some(seed * 3 + round((p[0][0] + p[1][0]) * 3) + round(p[2][2] * 3) * 5) * 5)]); if (cap && n > .5) t.lerp(new T.Color(cap), min(1, (n - .5) * 4)); F.tri(...p, ...p.map(v => mix(t, 0x3f404e, .45 * max(0, -v[1] * 1.6)))); } return F.done();
}
// its paint: layers, grain and thin cracks worked out in the picture itself, so a large face is never one plain colour. No cloth to fetch
export function rockMat(look) {
  const m = look.toon({ kind: 'stone', vertexColors: true, gloss: .2 }), first = m.onBeforeCompile, key = m.customProgramCacheKey; m.name = 'crag'; m.customProgramCacheKey = function () { return key.call(this) + '|crag'; };
  m.onBeforeCompile = function (p, r) { first.call(this, p, r); p.vertexShader = 'varying vec3 cragP;\n' + p.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n cragP = position;');
    p.fragmentShader = `varying vec3 cragP;
      float cragH( vec3 q ) { q = fract( q * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yxz + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      float cragN( vec3 q ) { vec3 i = floor( q ), f = q - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( cragH( i ), cragH( i + vec3( 1, 0, 0 ) ), f.x ), mix( cragH( i + vec3( 0, 1, 0 ) ), cragH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( cragH( i + vec3( 0, 0, 1 ) ), cragH( i + vec3( 1, 0, 1 ) ), f.x ), mix( cragH( i + vec3( 0, 1, 1 ) ), cragH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
      ` + p.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float cragS = smoothstep( 0.62, 0.80, diffuseColor.r ), cragF = smoothstep( 40.0, 130.0, length( vViewPosition ) ); vec3 cragU;
      { float a = cragN( cragP * 0.16 ), b = cragN( cragP * vec3( 0.9, 1.5, 0.9 ) + 7.0 ), c = cragN( cragP * vec3( 3.1, 5.0, 3.1 ) + 3.0 ); // layers that lie a little aslant, thick and thin, and long cracks that cut through them
      float y = cragP.y * 0.42 + 0.10 * cragP.x + 2.2 * a + 0.5 * b, l = floor( y ), t = y - l, th = 0.35 + 0.5 * cragH( vec3( l, 3.0, 5.0 ) ), lay = cragH( vec3( l, t > th ? 9.0 : 1.0, 2.0 ) ), edge = min( min( t, 1.0 - t ), abs( t - th ) );
      float ck = abs( cragN( vec3( cragP.x * 0.42, cragP.y * 0.07, cragP.z * 0.42 ) + 0.35 * b + 11.0 ) - 0.5 ), crack = smoothstep( 0.035, 0.0, ck ) * smoothstep( 0.3, 0.6, a );
      cragU = vec3( b - 0.5, 0.42 * sin( 6.2832 * ( t < th ? t / th : ( t - th ) / ( 1.0 - th ) ) ) + 0.5 * ( c - 0.5 ), cragN( cragP * vec3( 0.7, 1.1, 0.7 ) + 23.0 ) - 0.5 ) * ( 1.0 - cragS ) * ( 1.0 - cragF ); // the relief: worked out from the rock, not from the pixels, so it stays sharp
      diffuseColor.rgb *= mix( ( 0.76 + 0.34 * lay ) * ( 0.80 + 0.40 * b ) * ( 0.92 + 0.16 * c ) * ( 1.0 - 0.30 * smoothstep( 0.07, 0.0, edge ) * ( 1.0 - 0.6 * cragF ) ) * ( 1.0 - 0.5 * crack ), 0.95 + 0.08 * b, cragS ); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize( normal + 0.62 * ( viewMatrix * vec4( cragU, 0.0 ) ).xyz ); `); };
  return m;
}
export function stones({ E, g, low, part, stone }) {
  part(stone, low ? 90 : 140, M => { for (const [i, [x, z, s, a]] of E.STONES.entries()) { const y = g(x, z), cold = y > 14 ? SNOW : x > 100 ? MOSS : null; M.put(block(i, cold, s > (low ? 1.15 : .7) ? 1 : 0), 0xffffff, x, y + s * .12, z, { own: true, yaw: a, s: [s * 1.2, s * .85, s] }); if (s > 1) for (let k = 0; k < 3; k++) { const b = a + k * 2.1, q = s * (.22 + .16 * some(i + k)), X = x + sin(b) * s * 1.45, Z = z + cos(b) * s * 1.4; M.put(block(i + k * 50, cold, 0), 0xffffff, X, g(X, Z) + q * .2, Z, { own: true, yaw: b, s: q }); } } }); // small ones that lie round a large one
}

// ---- a tooth of the mountain: ribs that run from the foot to the top with gullies between, each a few large slanted faces; one side leans out. Snow lies where it can: on top, on what is not steep, in a gully
//   cut: the side (-1, 1) where it broke off its other half, apart: how far that is from its middle
export function crag(seed, H, R, { low = false, cut = 0, apart = 0, slim = 1.12, from = .3, free = null } = {}) { // free(x, z): may rock be there
  const F = facets(), n = cut ? (low ? 20 : 26) : H > 40 ? (low ? 14 : 20) : low ? 10 : 14, U = H > 40 ? [-.12, .01, .05, .1, .16, .25, .37, .5, .63, .76, .88, 1] : [-.35, 0, .2, .42, .64, .84, 1], last = U.length - 1, lean = [(some(seed) - .5) * R * .7, (some(seed + 3) - .5) * R * .7];
  const rib = Array.from({ length: n }, (_, j) => (j % 2 ? .66 + .14 * some(seed + j) : 1 + .3 * some(seed * 3 + j))), tall = Array.from({ length: n }, (_, j) => 1 - (cut ? .13 : .3) * some(seed * 5 + (j >> 1)));
  const at = (k, j) => { j = (j + n) % n; const u = U[k], w = some(seed * 13 + k * 7 + (j >> 1) * 11), v = max(0, k > 1 && k < last ? u - (u - U[k - 1]) * (H < 30 ? 0 : w < .42 ? .85 : w < .6 ? .45 : 0) : u) /* a wall that goes straight up, then a ledge */, a = (j + .55 * (some(seed + j * 7) - .5)) / n * TAU, step_ = 1 + .17 * (some(seed * 11 + k * 5 + (j >> 1)) - .5) * (k > 1 ? 2 : 1), r = R * (u < 0 ? 1.62 : 1.45 * (1 - v) ** slim + .07) * (rib[j] + (1 - rib[j]) * v * .4) * step_; let x = sin(a) * r + lean[0] * v * v; const z = cos(a) * r * (cut ? 1.15 : 1) + lean[1] * v * v, y = H * (u <= 0 ? u : u * tall[j] + (some(seed + j + k * 9) - .5) * .05 * (k < last ? 1 : 0));
    if (cut) { const e = apart - 1.6 - 1.7 * some(seed + (j >> 1) * 3 + k * 5) - 3.4 * v * v; x += cut * R * .16 * v; if (cut * x < -e) x = -cut * e; } if (!free) return [x, y, z]; let q = 1; while (q > .2 && !free(x * q, z * q)) q -= .06; return [x * q, y, z * q]; };
  const ROCK = [0x6f707b, 0x5d5f6c, 0x82828a, 0x676772, 0x787370], DARK = new T.Color(0x2b2e40);
  for (let k = 0; k < last; k++) for (let j = 0; j < n; j++) { const A = at(k, j), B = at(k, j + 1), D = at(k + 1, j), G = at(k + 1, j + 1), flip = some(seed + j * 3 + k) < .5, base = new T.Color(ROCK[floor(some(seed + j * 7 + (k >> 1) * 3) * 5)]).lerp(new T.Color(ROCK[(k >> 1) % 5]), .4), deep = (q, jj) => (((jj + n) % n) % 2 ? q.clone().lerp(DARK, .42) : q);
    for (const [p, js] of flip ? [[[A, B, D], [j, j + 1, j]], [[B, G, D], [j + 1, j + 1, j]]] : [[[A, B, G], [j, j + 1, j + 1]], [[A, G, D], [j, j + 1, j]]]) { const f = up(...p), u = (p[0][1] + p[1][1] + p[2][1]) / 3 / H, white = u > .93 || f > .66 - .2 * max(0, u - from) && u > from * .5 || u > from && f > .1 && some(seed + j * 5 + k * 13) < .22; F.tri(...p, ...p.map((v, i) => (white ? mix(js[i] % 2 ? SNOWS : SNOW, SNOW, .45) : deep(base, js[i])))); } }
  { const c = [0, 0, 0]; for (let j = 0; j < n; j++) { const a = at(last, j); for (let i = 0; i < 3; i++) c[i] += a[i] / n; } c[1] = max(c[1], H) + H * .02; for (let j = 0; j < n; j++) F.tri(at(last, j), at(last, j + 1), c, SNOW, SNOWS, SNOW); }
  return F.done();
}
const foot = (g, x, z, r) => min(g(x + r, z), g(x - r, z), g(x, z + r), g(x, z - r));
export function splitPeak({ E, g, low, part, stone }) {
  const { x, z, h, yaw, apart, foot: R } = E.HORN;
  const clear = (X, Z, w) => (a, b) => E.road(X + a * cos(w) + b * sin(w), Z + b * cos(w) - a * sin(w)) > 4.6; // the road stays open, and there is room for the lens
  part(stone, 1e9, M => { for (const m of [-1, 1]) { const X = x + cos(yaw) * m * apart, Z = z - sin(yaw) * m * apart; M.put(crag(m < 0 ? 3 : 8, m < 0 ? h : h * .77, R, { low, cut: m, apart, slim: .92, from: .2, free: clear(X, Z, yaw) }), 0xffffff, X, foot(g, X, Z, 5) - .5, Z, { yaw, own: true }); }
    E.CRAGS.forEach(([a, b, H, r], i) => M.put(crag(i * 7 + 20, H, r, { low, free: clear(a, b, some(i) * TAU), from: i < E.LEAN ? .3 : .75, slim: i < E.LEAN ? 1.05 : .62 }), 0xffffff, a, foot(g, a, b, r * .8) + 0, b, { own: true, yaw: some(i) * TAU })); });
  part(stone, low ? 90 : 140, M => { for (let i = 0; i < (low ? 16 : 26); i++) { const a = i * 2.4, r = 19 + 8 * some(i + 3), X = x + sin(a) * r * 1.2, Z = z + cos(a) * r, s = .7 + 2 * some(i + 8) ** 2; if (E.road(X, Z) < 9.5 + s /* the lens hangs up to 7 m beside the road */ || !E.inside(X, Z)) continue; M.put(block(i + 700, SNOW, s > 1.4 ? 1 : 0), 0xffffff, X, g(X, Z) + s * .1, Z, { own: true, yaw: a, s: [s * 1.2, s * .9, s] }); } });
}
// ---- one more ridge, far out over the clouds: only its shape, blue and pale. You see it from the new country alone
export function farRidge(look) {
  const P = [], H = [], I = [], n = 34; for (let l = 0; l < 2; l++) { const at = i => { const u = min(1, max(0, (i + (i > 0 && i < n ? .8 * (some(i * 7 + l * 31) - .5) : 0)) / n)), a = 1.5 + 1.75 * u, r = 400 - 60 * l, side = Math.sqrt(max(0, sin(u * PI))), t = side * ((l ? 80 : 165) * (.45 + .55 * abs(sin(u * 7.3 + 1.2 + l * 2))) + (l ? 46 : 74) * (i % 2 ? .25 + .75 * some(i * 3 + l * 50) : .25 * some(i * 5 + l))); return [160 + sin(a) * r, -52 + t + 30 * side, -12 + cos(a) * r]; };
    for (let i = 0; i < n; i++) { const A = at(i), B = at(i + 1), lit = A[1] < B[1] ? 1 : 0, o = P.length / 3; for (const q of [A, B]) for (const y of [-70, q[1]]) { P.push(q[0], y, q[2]); H.push((y + 70) / 330, l + lit * .5); } I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } } // each slope one face: one in the light, the next in the shade
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('at', new T.Float32BufferAttribute(H, 2)); G.setIndex(I);
  const m = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { ...look.glsl.uniforms, on: { value: 0 } }, vertexShader: 'attribute vec2 at; varying vec2 q; varying vec3 W; void main() { q = at; W = position; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `${look.glsl.pars}\nvarying vec2 q; varying vec3 W; uniform float on; void main() { float lay = floor( q.y + 0.01 ), lit = fract( q.y + 0.01 ) > 0.3 ? 1.0 : 0.0, rough = 0.5 + 0.25 * sin( W.x * 0.21 + W.z * 0.17 + 2.0 * sin( W.y * 0.11 ) ) + 0.25 * sin( W.y * 0.23 - W.x * 0.09 ), top = smoothstep( 0.52, 0.60, q.x + 0.10 * rough + 0.05 * lit ); vec3 c = mix( skFogCol, skShade, 0.50 - 0.16 * lit + 0.10 * lay + 0.05 * rough ); c = mix( c, mix( skFogCol, vec3( 1.0 ), 0.20 + 0.45 * lit ), top * ( 0.35 + 0.5 * lit ) );
      gl_FragColor = vec4( c, on * smoothstep( 0.02, 0.34, q.x ) ); ${look.glsl.end} }` }), o = new T.Mesh(G, m); o.name = 'pe-far'; o.frustumCulled = false; o.renderOrder = 1; return { o, update(x) { const k = max(0, min(1, (x - 48) / 36)); m.uniforms.on.value = k; o.visible = k > 0; }, dispose() { G.dispose(); m.dispose(); } };
}
