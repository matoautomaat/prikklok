// The Daughter's Back: real ice. Milky where air froze in it, clear and deep blue where it did not; layers that show how it grew, icicles under every edge.
import { crag } from './rock.js';
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
const { PI, sin, cos, max, min, floor, hypot } = Math, TAU = PI * 2, some = n => { const q = sin(n * 91.7 + 5.1) * 43758.5453; return q - floor(q); };
const MILK = new T.Color(0xf2f8ff), PALE = new T.Color(0xc6e0f2), CLEAR = new T.Color(0x6fa9cb), DEEP = new T.Color(0x3f7da8);
export function iceMat(look) {
  const m = look.toon({ kind: 'plain', vertexColors: true, gloss: .9, rim: .8 }), first = m.onBeforeCompile, key = m.customProgramCacheKey; m.name = 'ice'; m.customProgramCacheKey = function () { return key.call(this) + '|ice'; };
  m.onBeforeCompile = function (p, r) { first.call(this, p, r);
    p.vertexShader = 'varying vec3 iceP;\n' + p.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n iceP = position;');
    p.fragmentShader = 'varying vec3 iceP;\nfloat iceH( vec3 q ) { return fract( sin( dot( floor( q ), vec3( 12.9, 78.2, 37.7 ) ) ) * 43758.5 ); }\n' + p.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 v = normalize( vViewPosition ); float face = abs( dot( normalize( vNormal ), v ) ), clear = 1.0 - smoothstep( 0.45, 0.80, diffuseColor.r ); // clear ice: the more you look straight in, the deeper
      float w = iceP.y * 1.7 + 0.9 * sin( iceP.x * 1.3 + iceP.z * 0.7 ) + 0.5 * sin( iceP.x * 3.1 ), band = 0.5 + 0.5 * sin( w * 2.2 ), fine = 0.5 + 0.5 * sin( w * 9.0 + iceP.x * 2.0 );
      diffuseColor.rgb *= mix( 1.0, 0.90 + 0.10 * band + 0.05 * fine, 0.8 ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.55, 0.78, 0.92 ), clear * face * 0.7 );
      float bub = step( 0.93, iceH( iceP * 5.0 ) ) * clear * smoothstep( 24.0, 6.0, length( vViewPosition ) ); diffuseColor.rgb += 0.35 * bub; // little bubbles, near by
      totalEmissiveRadiance += vec3( 0.10, 0.20, 0.27 ) * pow( 1.0 - face, 2.0 ) * ( 1.0 - 0.8 * skNight ); }`); }; // light that comes through its edges
  return m;
}
// pillars and icicles are round: soft normals
function round() { const P = [], N = [], K = [], I = []; return {
  tube(rows, m, seed) { const o = P.length / 3; for (const [k, [x, y, z, r, c]] of rows.entries()) for (let j = 0; j < m; j++) { const a = j / m * TAU, q = r * (.86 + .28 * some(seed + j)); P.push(x + sin(a) * q, y, z + cos(a) * q); N.push(sin(a), k === rows.length - 1 ? -.1 : .12, cos(a)); K.push(c.r, c.g, c.b); } for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j < m; j++) { const a = o + k * m + j, b = o + k * m + (j + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } },
  net(nu, nv, at) { const o = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, c] = at(i, j), a = at(i + .5, j), b = at(i - .5, j), d = at(i, j + .5), e = at(i, j - .5), n = new T.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).cross(new T.Vector3(d[0] - e[0], d[1] - e[1], d[2] - e[2])).normalize(); if (n.z < 0) n.negate(); P.push(x, y, z); N.push(n.x, n.y, n.z); K.push(c.r, c.g, c.b); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, d = a + nu + 1; I.push(a, d, b, b, d, d + 1); } },
  done() { const g = new T.BufferGeometry(); g.setIndex(I); for (const [k, a] of [['position', P], ['normal', N], ['color', K]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3)); return g; } }; }
const blend = (a, b, k) => a.clone().lerp(b, max(0, min(1, k)));
export function frozenFall({ E, g, low, part, ice, stone }) {
  const { x0, x1, z0, z1, y0, y1 } = E.FALL, W = x1 - x0 - 2, X0 = x0 + 1, R = round(), H = y0 - y1;
  // where the ice hangs: from the lip a little out over the wall, in three steps
  const STEPS = [[0, 0], [.36, 2.6], [.68, 5.2], [1, 8.8]], front = v => { let q = 0; for (let i = 1; i < STEPS.length; i++) { const [a, d] = STEPS[i - 1], [b, e] = STEPS[i], t = (v - a) / (b - a); if (t > 1) continue; q = d + (e - d) * max(0, min(1, t)) ** 3; break; } return q; }; // each step falls straight and ends in a bulge
  const wide = v => .3 + .7 * min(1, max(0, v)) ** .8, line = (u, v) => X0 + W * (.44 + .1 * sin(v * 4.2 + .6) * (1 - v) + (u - .5) * wide(v)); // narrow at the lip, wide below, and not quite straight
  const at = (u, v) => { const x = line(u, v), y = y0 + .3 - H * v, z = z0 + 2 + front(v); return [x, max(y, g(x, z) + .15), z]; };
  const nu = low ? 26 : 44, nv = low ? 12 : 20; // the sheet at the back, with folds
  R.net(nu, nv, (i, j) => { const u = max(0, min(1, i / nu)), v = max(0, min(1, j / nv)), [x, y, z] = at(u, v), fold = .5 * sin(u * 31) + .35 * sin(u * 71 + v * 3) + .3 * sin(u * 13 + v * 5), side = min(1, min(u, 1 - u) * 9), milk = .5 + .5 * sin(u * 19 + 2 * sin(v * 4)) - .25 * v; return [x, y, z - .6 + side * (.9 + fold * .55), blend(blend(CLEAR, PALE, .35 + milk * .6), MILK, (milk - .55) * 2 + (v < .06 ? 1 : 0))]; });
  for (let s = 0; s < 3; s++) { const [a, d] = STEPS[s], [b] = STEPS[s + 1], n = low ? 11 : 17; // organ pipes, that grew together
    for (let i = 0; i < n; i++) { const u = (i + .5 + .5 * (some(i + s * 40) - .5)) / n, x = line(u, a + (b - a) * .5), r = (.38 + .55 * some(i * 3 + s * 9)) * (1 + .15 * s), clear = some(i * 7 + s * 5) < .38, z = z0 + 2.1 + d + .35 * some(i + 5), top = y0 + .4 - H * a, foot = max(y0 - H * b, g(x, z + 1) - .3), c = (clear ? CLEAR : PALE), hang = some(i * 11 + s) < .3, end = hang ? top - (top - foot) * (.45 + .3 * some(i)) : foot;
      R.tube([[x, top, z - .3, r * .8, MILK], [x, top - .5, z + .1, r * 1.1, blend(c, MILK, .6)], [x, top - (top - end) * .45, z + .15, r * .72, c], ...(hang ? [[x, end, z + .1, .03, blend(c, DEEP, .3)]] : [[x, end + .7, z + .3, r * .95, blend(c, MILK, .3)], [x, end, z + .5, r * 1.7, MILK]])], low ? 5 : 7, i * 13 + s); }
    for (let i = 0; i < (low ? 16 : 30); i++) { const u = some(i * 5 + s * 21), x = line(u, a), l = .9 + 3.4 * some(i + s * 17) ** 2, z = z0 + 2.75 + d + .35 * some(i * 3), y = y0 + .1 - H * a; R.tube([[x, y, z, .13 + .05 * l, blend(PALE, MILK, .4)], [x, y - l * .55, z, .07 + .03 * l, PALE], [x, y - l, z, .012, CLEAR]], 4, i); } } // icicles under the lip of every step
  { const n = low ? 9 : 14; for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = line(u, 1) + (some(i) - .5), z = z0 + 11.6 + 1.6 * some(i + 4), r = 1.1 + 1.3 * some(i + 9), y = g(x, z); R.tube([[x, y + r * .55, z, .15, MILK], [x, y + r * .5, z, r * .5, MILK], [x, y + r * .28, z, r * .9, PALE], [x, y - .2, z, r * 1.15, blend(PALE, CLEAR, .5)]].reverse().map(q => q).reverse(), low ? 7 : 9, i * 3); } } // the hump at its foot
  part(ice, low ? 170 : 240, M => M.put(R.done(), 0xffffff, 0, 0, 0, { own: true }), false);
  part(ice, low ? 110 : 170, M => { const n = 14, L = [[165, -44.5, 5.5], [161, -38, 4.2], [156, -32.5, 4.6], [150, -27.5, 6.5], [147, -23.5, 8]]; M.sheet(low ? 4 : 6, n, (u, v) => { const q = v * (L.length - 1), i = min(L.length - 2, floor(q)), t = q - i, [a, b] = [L[i], L[i + 1]], w = (a[2] + (b[2] - a[2]) * t) * (.86 + .26 * some(floor(v * n + .5) * 3 + (u > .5 ? 7 : 0))), e = Math.abs(u - .5) * 2; return [a[0] + (b[0] - a[0]) * t + (u - .5) * w * 1.5, a[1] + (b[1] - a[1]) * t + (u - .5) * w, blend(blend(CLEAR, PALE, .35 + .5 * some(floor(v * n) * 5 + floor(u * 6))), MILK, e > .9 ? .9 : 0), .1]; }, (x, z) => max(g(x, z), E.LAKE.y + .02)); }, false); // the brook froze too, down into the lake
  part(stone, low ? 170 : 240, M => { for (const [u, v, h, r, k] of [[.63, .74, 8.6, 2.3, 61], [.2, .9, 5.2, 1.7, 77]]) { const [x, , z] = at(u, v); M.put(crag(k, h, r, { low, from: .8 }), 0xffffff, x, g(x, z + 1) - .6, z + .6, { own: true }); } }); // dark rock that parts the ice
  void hypot;
}
