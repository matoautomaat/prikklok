// Ebbstone Coast, the Hush Pines and their snow. Two shapes: a slim spruce with short boughs, and a broad old one with heavy boughs. A tree is many small boughs, each only two
// triangles folded along its back, with a painted cloth (boughCloth, drawn here): needles that stick out at the edge, and white snow on top with an edge of its own. Who looks up from
// below sees the dark needles. What comes between the lens and the player goes away in fine dots. Where the trunks stand is PINES (places/skerry.js); the drifts are for the eye.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { PINES } from '../../places/skerry.js';
import { MOVE } from '../../places/skerry_plan.js';
import { toneAt } from '../../places/skerry_ground.js';
const { PI, sin, cos, min, max, hypot, floor } = Math, TAU = PI * 2, SNOW = new T.Color(0xf4f8ff), SHADE = new T.Color(0x8fabe6), RIM = new T.Color(0xc3cfe9) /* as the ground beside it */;
const some = n => { const q = sin(n * 91.7 + 5.1) * 43758.5453; return q - floor(q); };

function shape(cloth) { const P = [], N = [], K = [], Q = [], I = []; return {
  v(x, y, z, nx, ny, nz, c, u = 0, v = 0) { const l = hypot(nx, ny, nz) || 1; P.push(x, y, z); N.push(nx / l, ny / l, nz / l); K.push(c.r, c.g, c.b); Q.push(u, v); return P.length / 3 - 1; }, t(...a) { I.push(...a); },
  done() { const g = new T.BufferGeometry(); g.setIndex(I); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['color', K, 3], ...(cloth ? [['uv', Q, 2]] : [])]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); return g; } }; }
// how tall, how wide and how crooked tree i is, and where its boughs begin: nothing hangs lower than HEM over the ground, the lens stands under it
const HEM = 3.5, kind = (i, s) => { const broad = some(i + 200) < .42, H = (broad ? 7.6 + 2 * some(i + 40) : 8.8 + 3.2 * some(i + 40)) * s; return { broad, H, wide: (broad ? 2.7 + .5 * some(i + 77) : 1.95 + .35 * some(i + 77)) * s, lx: .5 * (some(i) - .5) * s, lz: .5 * (some(i + 3) - .5) * s, bend: y => (max(0, y) / H) ** 2 }; };

function trunk(i, s, snow, low) {
  const S = shape(), c = new T.Color(), { H, lx, lz, bend } = kind(i, s);
  { const m = 5, bark = new T.Color(0x6d4c3b), grey = new T.Color(0x57463f), r = [], y1 = H * .88; for (const [y, w, k] of [[-.5, .32, 0], [y1, .06, 1]]) for (let j = 0; j < m; j++) { const a = j / m * TAU + i, x = sin(a), z = cos(a); r.push(S.v(x * w * s + lx * bend(y), y, z * w * s + lz * bend(y), x, .1, z, c.copy(j % 2 ? bark : grey).lerp(SNOW, snow * .75 * max(0, x * .4 - z * .9) * (1 - k * .5)))); } for (let j = 0; j < m; j++) { const a = j, b = (j + 1) % m; S.t(r[a], r[b], r[b + m], r[a], r[b + m], r[a + m]); } } // snow is blown against one side of it
  if (snow > .15) { const r = (.95 + .5 * some(i + 61)) * s, m = low ? 7 : 10, y = .24 + .2 * snow, o = S.v(0, y, 0, 0, 1, 0, SNOW), l = []; for (let j = 0; j < m; j++) { const a = j / m * TAU, q = r * (.88 + .2 * some(i * 13 + j)), lee = max(0, cos(a - .7)); l.push(S.v(sin(a) * q, -.14, cos(a) * q, sin(a), 1.3, cos(a), c.copy(RIM).lerp(SHADE, .6 * lee))); } for (let j = 0; j < m; j++) S.t(o, l[j], l[(j + 1) % m]); } // snow heaped against the foot
  return S.done();
}
// the boughs of tree i, in the metres of the land. In the cloth: left half with snow, right half without; root at v 0, tip at v 1
function boughs(S, X, G, Z, i, s, snow, low) {
  const { broad, H, wide, lx, lz, bend } = kind(i, s), n = low ? 7 : 10, rows = (broad ? 5 : 6) + (low ? 0 : 1), c = new T.Color(), green = new T.Color(0xffffff).lerp(new T.Color(0xe2f0a8), some(i + 19) * .7), cool = new T.Color(0xd3e0f8);
  const drop = u => H * (broad ? .085 : .1) * (1 - .45 * u), from = min(H * .62, max(H * (broad ? .44 : .4), HEM + drop(0) * 1.25));
  const bough = (x, y, z, a, r, up, down, w, white, tint) => { const sx = sin(a), sz = cos(a), p = r * .6, U = white ? 0 : .5, h = y + up * .42 - down * .1, low_ = h - r * .2 - down * .25; // root, left, tip, right: folded along the back
    const A = S.v(x, y + up, z, sx * .4, 1, sz * .4, tint, U + .25, .01), L = S.v(x + sx * p - sz * w, low_, z + sz * p + sx * w, sx - sz * .8, .9, sz + sx * .8, tint, U + .006, .6), B = S.v(x + sx * r, y - down, z + sz * r, sx, .7, sz, tint, U + .25, .99), R = S.v(x + sx * p + sz * w, low_, z + sz * p - sx * w, sx + sz * .8, .9, sz - sx * .8, tint, U + .494, .6); S.t(A, L, B, A, B, R); };
  for (let k = 0; k < rows; k++) { const u = k / (rows - .35), Y = from + (H * .97 - from) * u ** .95, r = wide * (1 - .86 * u) * (.94 + .12 * some(i * 7 + k)), turn = i + k * 2.4, m = k > rows - 2 ? n - 2 : n, x = X + lx * bend(Y), z = Z + lz * bend(Y);
    for (let j = 0; j < m; j++) { const e = some(i * 11 + k * 5 + j), a = turn + j / m * TAU + .3 * (e - .5), q = r * (.84 + .3 * some(i * 3 + k * 17 + j)), white = some(i * 5 + k * 3 + j * 7) < (snow - .06) * 1.9; bough(x, G + Y, z, a, q, H * .085, drop(u) * (.8 + .45 * e), q * (.66 + .1 * e), white, c.copy(white ? SNOW : green).lerp(cool, white ? .35 * (1 - u) * e : snow * .5)); } }
  { const y = H * .93, x = X + lx, z = Z + lz; for (let j = 0; j < 3; j++) bough(x, G + y, z, i + j * TAU / 3, wide * .2, H * .13, H * .02, wide * .17, snow > .4, c.copy(snow > .4 ? SNOW : green)); } // the top
}
// one bough from above, twice: with snow and without. Twigs run forward from the back, needles from every twig; snow lies on the back and the twigs and leaves their ends free
function boughCloth() {
  const W = 256, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = W; const g = cv.getContext('2d'); g.lineCap = 'round'; const R = n => some(n * 1.37 + 3), line = (x, y, X, Y, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
  const DARK = ['#16382f', '#1d4538', '#235041'], LIGHT = ['#2f6847', '#3b7850', '#4a8857'], half = v => W * .5 * (v < .6 ? v / .6 : (1 - v) / .4); // half: how wide the kite is there
  for (const o of [0, 1]) { const x0 = W * (o + .5), at = v => W * (1 - v), twigs = []; g.save(); g.beginPath(); g.rect(o * W, 0, W, W); g.clip();
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const v = .02 + i * .088 + .03 * R(i + s), l = min(half(min(.97, v + .2)) * .9, W * .4) * (.68 + .26 * R(i * 3 + s)); twigs.push([x0, at(v), x0 + s * l, at(min(.95, v + .07 + l / W * .5)), s]); } twigs.push([x0, at(.55), x0, at(.93), 0]);
    for (const [pal, len, w] of [[DARK, 23, 3.6], [LIGHT, 17, 2.4]]) twigs.forEach(([x, y, X, Y], t) => { const d = hypot(X - x, Y - y) || 1, ux = (X - x) / d, uy = (Y - y) / d; for (let k = 0; k < d; k += w * 1.15) for (const s of [-1, 1]) { const q = len * (.7 + .5 * R(t * 31 + k + s)) * (1 - .35 * k / d), px = x + ux * k, py = y + uy * k; line(px, py, px + (ux * .75 - uy * s * .7) * q, py + (uy * .75 + ux * s * .7) * q, w * .8, pal[floor(R(t * 7 + k * 3 + s) * 3)]); } });
    line(x0, W, x0, at(.8), 5, '#4b3a30');
    if (!o) for (const [c, grow, dy] of [['#8fb0e4', 1.16, 5], ['#dbe7fb', 1.04, 2], ['#ffffff', .86, -2]]) { g.fillStyle = c; twigs.forEach(([x, y, X, Y, s], t) => { const d = hypot(X - x, Y - y); for (let k = 0; k < .74; k += .07) { const e = R(t * 13 + floor(k * 14.5)); if (k > .5 && e < .2) continue; const r = (12.5 - 6.5 * k) * (.72 + .5 * e) * grow * min(1, d / 40 + .35); g.beginPath(); g.ellipse(x + (X - x) * k, y + (Y - y) * k + dy, r, r * .82, s * .6, 0, TAU); g.fill(); } }); } // blue under the edge of the snow, white on top
    g.restore(); }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.name = 'bough'; return t;
}
export function layBoughs({ C, w, all, low }) {
  const map = boughCloth(), S = shape(true), mine = { pbMe: { value: new T.Vector3(0, 0, -1) } }, m = w.look.toon({ kind: 'plain', map, vertexColors: true, side: T.DoubleSide, alphaTest: .4, rim: 0 }), first = m.onBeforeCompile, key = m.customProgramCacheKey, me = new T.Vector3();
  m.name = 'bough'; m.customProgramCacheKey = function () { return key.call(this) + '|bough'; };
  m.onBeforeCompile = function (p, r) { first.call(this, p, r); Object.assign(p.uniforms, mine);
    p.fragmentShader = 'uniform vec3 pbMe;\n' + p.fragmentShader.replace('#include <map_fragment>', `{ vec2 q = vMapUv; bool under = ! gl_FrontFacing; if ( under && q.x < 0.5 ) q.x += 0.5; vec4 t = texture2D( map, q );
      vec2 a = dFdx( vMapUv ) * vec2( 512.0, 256.0 ), b = dFdy( vMapUv ) * vec2( 512.0, 256.0 ); t.a *= 1.0 + 0.28 * max( 0.0, 0.5 * log2( max( dot( a, a ), dot( b, b ) ) ) ); // far away the needles stay as full as near by
      if ( under ) t.rgb *= 1.2; diffuseColor *= t; totalEmissiveRadiance += t.rgb * vec3( 0.34, 0.27, 0.10 ) * smoothstep( 0.55, 0.85, t.r ) * ( 1.0 - skNight ) * min( 1.0, dot( skSunCol, vec3( 0.34 ) ) ); // snow in the shade stays snow, not blue paint; at night it has no light of its own
      vec3 e = - vViewPosition; float k = clamp( dot( e, pbMe ) / dot( pbMe, pbMe ), 0.0, 1.0 ), see = smoothstep( mix( 2.3, 0.5, k ), mix( 4.0, 1.3, k ), length( e - pbMe * k ) ); // how far from the line between lens and player
      if ( see < 0.99 ) { vec2 c = floor( mod( gl_FragCoord.xy, 4.0 ) ); if ( see <= fract( dot( c, vec2( 0.25, 0.5 ) ) + 0.5 * mod( c.x * floor( c.y * 0.5 ) + c.y * floor( c.x * 0.5 ), 2.0 ) + 0.03125 + fract( c.x * 0.5 ) * 0.375 ) ) discard; } }`); };
  PINES.forEach(([x, z, s, snow], i) => boughs(S, x, C.ground(x, z), z, i, s, snow, low)); all.add(S.done(), { far: low ? 130 : 175 }); const o = all.done(m, 'bough').lit.o;
  o.onBeforeRender = (r, s, c) => { mine.pbMe.value.copy(me).applyMatrix4(c.matrixWorldInverse); };
  return { update(p) { me.set(p.x, p.y + 1.1, p.z); }, dispose() { map.dispose(); m.dispose(); } };
}

export function layPines({ C, part, flat, low }) {
  const g = C.ground, WIND = .7;
  part('pines', M => PINES.forEach(([x, z, s, snow], i) => M.put(trunk(i, s, snow, low), 0xffffff, x, g(x, z), z, { own: true })), flat);
  // the blue shade of a pine on the snow, painted, so that the weakest phones (they draw no shadows) have it too: dark at the trunk, gone at its edge
  if (low) part('shades', M => { const deep = new T.Color(0x86a0dc), edge = new T.Color(0xaebfe8); for (const [i, [x, z, s, snow]] of PINES.entries()) { if (snow < .3 || toneAt(x, z) !== 'snow') continue; const a = 2.2, l = (2.6 + some(i)) * s, w = 1.15 * s; M.sheet(3, 2, (u, v) => { const p = u * l * 1.5 - .3, q = (v * 2 - 1) * w * (.35 + 1.1 * sin(PI * min(1, u * .8 + .12))); return [x + sin(a) * p + cos(a) * q, z + cos(a) * p - sin(a) * q, v === .5 && u < 1 ? deep : edge, .04]; }, g); } }, flat, false);
  // drifts: long low backs across the wind, white where it comes from, blue behind the crest
  const palace = [MOVE.snow?.[0] ?? 0, MOVE.snow?.[1] ?? 0], road = (x, z) => { let d = 99; for (const t of C.trails) for (let i = 1; i < t.pts.length; i++) { const a = t.pts[i - 1], b = t.pts[i], dx = b[0] - a[0], dz = b[2] - a[2], k = max(0, min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(x - a[0] - dx * k, z - a[2] - dz * k)); } return d; };
  part('drifts', M => { const most = low ? 44 : 90, col = new T.Color(); let n = 0;
    for (let i = 0; i < 900 && n < most; i++) { const x = -142 + 128 * some(i + 300), z = -112 - 112 * some(i + 1300), l = 2.4 + 3 * some(i + 2300), w = 1.1 + .9 * some(i + 3300), a = WIND + .5 * (some(i + 4300) - .5), ux = cos(a), uz = -sin(a), up = .36 + .3 * some(i + 5300);
      if (![[0, 0], [l, 0], [-l, 0], [0, w], [0, -w]].every(([p, q]) => { const X = x + ux * p + sin(a) * q, Z = z + uz * p + cos(a) * q, t = toneAt(X, Z); return (t === 'snow' || t === 'thin') && Math.abs(g(X, Z) - g(x, z)) < .9 && g(X, Z) > -.3; }) || road(x, z) < l * .6 + 2.4 || hypot(x - palace[0] + 54, z - palace[1] + 43) < 47 || C.homes.some(h => hypot(h.x - x, h.z - z) < h.r + 2) || C.finds.some(h => hypot(h.x - x, h.z - z) < l + 1.2)) continue; n++;
      M.sheet(low ? 5 : 8, low ? 2 : 4, (u, v) => { const t = u * 2 - 1, e = Math.sqrt(max(0, 1 - t * t)), q = (v * 2 - 1) * w * (.12 + .88 * e) + .5 * t * t * w, p = t * l, k = v < .5 ? v * 2 : 2 - v * 2; return [x + ux * p + sin(a) * q, z + uz * p + cos(a) * q, col.copy(SNOW).lerp(SHADE, v > .7 ? .9 : 0).lerp(RIM, k < .1 || e < .1 ? .9 : 0).clone(), up * e * k - (k < .1 ? .06 : 0)]; }, g); } }, flat, false);
}
