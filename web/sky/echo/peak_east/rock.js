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
      { float snow = smoothstep( 0.62, 0.80, diffuseColor.r ), a = cragN( cragP * vec3( 0.7, 1.5, 0.7 ) ), b = cragN( cragP * vec3( 2.6, 4.4, 2.6 ) + 7.0 ), layer = smoothstep( 0.35, 0.65, fract( cragP.y * 0.42 + a * 0.9 ) ), split = smoothstep( 0.035, 0.0, abs( a - 0.5 ) ) * step( 0.42, b );
      diffuseColor.rgb *= mix( ( 0.70 + 0.34 * a + 0.34 * b ) * ( 0.90 + 0.16 * layer ) * ( 1.0 - 0.45 * split ), 0.96 + 0.06 * b, snow ); }`); };
  return m;
}
export function stones({ E, g, low, part, stone }) {
  part(stone, low ? 90 : 140, M => { for (const [i, [x, z, s, a]] of E.STONES.entries()) { const y = g(x, z), cold = y > 14 ? SNOW : x > 100 ? MOSS : null; M.put(block(i, cold, s > (low ? 1.15 : .7) ? 1 : 0), 0xffffff, x, y + s * .12, z, { own: true, yaw: a, s: [s * 1.2, s * .85, s] }); if (s > 1) for (let k = 0; k < 3; k++) { const b = a + k * 2.1, q = s * (.22 + .16 * some(i + k)), X = x + sin(b) * s * 1.45, Z = z + cos(b) * s * 1.4; M.put(block(i + k * 50, cold, 0), 0xffffff, X, g(X, Z) + q * .2, Z, { own: true, yaw: b, s: q }); } } }); // small ones that lie round a large one
}

// ---- the Split Peak: one summit that broke in two. Layers of rock with ledges, deep cracks, snow on the ledges and in the cracks, and a wide foot of what came down
function half(side, H, R, seed, low, apart) {
  const F = facets(), n = low ? 16 : 22, L = 6, rows = [[-.14, R * 2.5, 0], [.03, R * 1.75, 0], [.1, R * 1.32, 0]]; // rows: [how high 0..1, how wide, is it the inner edge of a ledge]
  const wide = u => R * (1.16 - .82 * u ** 1.15 - .16 * u ** 6); for (let k = 0; k < L; k++) { const a = .1 + .9 * (k / L) ** .9, b = .1 + .9 * ((k + 1) / L) ** .9, e = .1 * R * (1 - .5 * a); rows.push([a + .012, wide(a) - (k ? e : 0), k ? 1 : 0], [a + (b - a) * .55, wide(a + (b - a) * .55) + e * .1, 0], [k === L - 1 ? .985 : b - .004, wide(b) + e * .55, 0]); } // a wall leans out a little before the next ledge
  const crack = Array.from({ length: 5 }, (_, i) => floor((i + .8 * some(seed * 5 + i)) * n / 5)), isCrack = j => crack.includes((j + n) % n), lay = k => floor((k + 1) / 3);
  const inner = (u, j, k) => apart - 1.5 - 1.3 * some(seed + j * 7 + lay(k) * 3) - 2.4 * max(0, u) ** 2 + (u < .06 ? 2 : 0); // where it broke: nearly straight, but not smooth
  const at = (k, j) => { j = (j + n) % n; const [u, r] = rows[k], a = (j + .5 * (some(seed + j * 9) - .5)) / n * TAU, l = lay(k), q = r * (.84 + .3 * some(seed * 17 + (j >> 1) * 5 + l * 31) + .1 * (some(seed + j + k * 5) - .5)) * (isCrack(j) ? .72 : 1); let x = sin(a) * q; const z = cos(a) * q * 1.1, y = H * (u + (u > .08 && u < .95 ? .05 * (some(seed + (j >> 1) * 3 + l * 11) - .5) : 0));
    const e = inner(u, j, k); if (side * x < -e) x = -side * e; return [x + side * 1.4 * max(0, u) ** 2, y, z + 1.8 * u * side]; };
  const ROCK = [0x73747e, 0x62636f, 0x85858c, 0x6b6a73, 0x7d7873], DARK = new T.Color(0x2f3246);
  for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j < n; j++) { const A = at(k, j), B = at(k, j + 1), D = at(k + 1, j), G = at(k + 1, j + 1), l = lay(k), base = new T.Color(ROCK[floor(some(seed + l * 5 + (j >> 1) * 3) * 5)]).lerp(new T.Color(ROCK[l % 5]), .55);
    const ink = (v, jj, kk) => { const c = base.clone(); if (isCrack(jj)) c.lerp(DARK, .6); if (rows[kk][2]) c.lerp(DARK, .3); return c; };
    for (const [p, js, ks] of [[[A, B, G], [j, j + 1, j + 1], [k, k, k + 1]], [[A, G, D], [j, j + 1, j], [k, k + 1, k + 1]]]) { const f = up(...p), cleft = isCrack(j) && some(seed + j + l * 7) < .6 && f > -.05, ledge = f > .42; F.tri(...p, ...p.map((v, i) => { const c = ink(v, js[i], ks[i]); return ledge ? mix(i % 2 ? SNOW : SNOWS, SNOW, .5) : cleft ? c.lerp(new T.Color(SNOWS), isCrack(js[i]) ? .85 : .25) : c; })); } }
  { const k = rows.length - 1, c = [0, H * 1.04, 0]; for (let j = 0; j < n; j++) { const a = at(k, j); c[0] += a[0] / n; c[2] += a[2] / n; } for (let j = 0; j < n; j++) F.tri(at(k, j), at(k, j + 1), c, SNOW, SNOWS, SNOW); }
  return F.done();
}
export function splitPeak({ E, g, low, part, stone }) {
  const { x, z, h, yaw, apart, foot } = E.HORN;
  part(stone, 1e9, M => { for (const m of [-1, 1]) { const X = x + cos(yaw) * m * apart, Z = z - sin(yaw) * m * apart, y = min(g(X + 5, Z), g(X - 5, Z), g(X, Z + 5), g(X, Z - 5)); M.put(half(m, m < 0 ? h : h * .74, foot, m < 0 ? 3 : 8, low, apart), 0xffffff, X, y - 1, Z, { own: true, yaw }); }
    for (let i = 0; i < (low ? 16 : 26); i++) { const a = i * 2.4, r = 15 + 8 * some(i + 3), X = x + sin(a) * r * 1.2, Z = z + cos(a) * r, s = .7 + 2 * some(i + 8) ** 2; if (E.road(X, Z) < 2.6 + s) continue; M.put(block(i + 700, SNOW, s > 1.4 ? 1 : 0), 0xffffff, X, g(X, Z) + s * .1, Z, { own: true, yaw: a, s: [s * 1.2, s, s] }); } }); // what fell when it split
}
