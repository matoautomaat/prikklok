// WOLKENTUIN, the lands: pines, as many as you like in one drawing. A tree is many small boughs, each only two triangles folded along its back, with a painted cloth (drawn here):
// needles that stick out at the edge, and white snow on top with an edge of its own. Who looks up from below sees the dark needles. What comes between the lens and the player goes
// away in fine dots. Far away a tree has fewer, wider boughs. Used by echo/skerry/pines.js and echo/peak_east/.
//   const P = createPinery({ w, all, low, near })     all: createCells(); near: from how many metres a tree takes its far form
//   P.tree(x, y, z, { i, s, snow, broad, slim, dwarf })     i: its number, so that no two are the same;  P.done();  P.update(me) once a picture;  P.dispose()
//   trunkOf(i, s, snow, low, how)     its trunk, for the paint of the wood round it
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
const { PI, sin, cos, min, max, hypot, floor } = Math, TAU = PI * 2, SNOW = new T.Color(0xf4f8ff), SHADE = new T.Color(0x8fabe6), RIM = new T.Color(0xc3cfe9);
const some = n => { const q = sin(n * 91.7 + 5.1) * 43758.5453; return q - floor(q); };

function shape(cloth) { const P = [], N = [], K = [], Q = [], I = []; return {
  v(x, y, z, nx, ny, nz, c, u = 0, v = 0) { const l = hypot(nx, ny, nz) || 1; P.push(x, y, z); N.push(nx / l, ny / l, nz / l); K.push(c.r, c.g, c.b); Q.push(u, v); return P.length / 3 - 1; }, t(...a) { I.push(...a); },
  done() { const g = new T.BufferGeometry(); g.setIndex(I); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['color', K, 3], ...(cloth ? [['uv', Q, 2]] : [])]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); return g; } }; }
// how tall, how wide and how crooked tree i is, and where its boughs begin: nothing hangs lower than HEM over the ground, the lens stands under it
const HEM = 3.5, kind = (i, s, how) => { if (how === 'dwarf') { const H = (3.1 + 1.3 * some(i + 40)) * s, a = some(i + 3) * TAU, l = (.7 + .7 * some(i)) * s; return { dwarf: true, H, wide: (1.55 + .5 * some(i + 77)) * s, lx: sin(a) * l, lz: cos(a) * l, bend: y => sin(min(1, max(0, y) / H) * PI / 2) }; } const broad = some(i + 200) < .42, H = (broad ? 7.6 + 2 * some(i + 40) : 8.8 + 3.2 * some(i + 40)) * s; return { broad, H, wide: (broad ? 2.7 + .5 * some(i + 77) : 1.95 + .35 * some(i + 77)) * s, lx: .5 * (some(i) - .5) * s, lz: .5 * (some(i + 3) - .5) * s, bend: y => (max(0, y) / H) ** 2 }; };

export function trunkOf(i, s, snow, low, how) {
  const S = shape(), c = new T.Color(), { H, lx, lz, bend }  = kind(i, s, how), dw = how === 'dwarf';
  { const m = 5, bark = new T.Color(0x6d4c3b), grey = new T.Color(0x57463f), r = [], y1 = H * .88, cuts = dw ? [[-.4, .2, 0], [H * .3, .15, .3], [y1, .05, 1]] : [[-.5, .32, 0], [y1, .06, 1]]; for (const [y, w, k] of cuts) for (let j = 0; j < m; j++) { const a = j / m * TAU + i, x = sin(a), z = cos(a); r.push(S.v(x * w * s + lx * bend(y), y, z * w * s + lz * bend(y), x, .1, z, c.copy(j % 2 ? bark : grey).lerp(SNOW, snow * .75 * max(0, x * .4 - z * .9) * (1 - k * .5)))); } for (let e = 0; e + 1 < cuts.length; e++) for (let j = 0; j < m; j++) { const a = e * m + j, b = e * m + (j + 1) % m; S.t(r[a], r[b], r[b + m], r[a], r[b + m], r[a + m]); } } // snow is blown against one side of it
  if (snow > .15 && !dw) { const r = (.95 + .5 * some(i + 61)) * s, m = low ? 7 : 10, y = .24 + .2 * snow, o = S.v(0, y, 0, 0, 1, 0, SNOW), l = []; for (let j = 0; j < m; j++) { const a = j / m * TAU, q = r * (.88 + .2 * some(i * 13 + j)), lee = max(0, cos(a - .7)); l.push(S.v(sin(a) * q, -.14, cos(a) * q, sin(a), 1.3, cos(a), c.copy(RIM).lerp(SHADE, .6 * lee))); } for (let j = 0; j < m; j++) S.t(o, l[j], l[(j + 1) % m]); } // snow heaped against the foot
  return S.done();
}
// the boughs of tree i, in the metres of the land. In the cloth: left half with snow, right half without; root at v 0, tip at v 1
function boughs(S, X, G, Z, i, s, snow, low, how, far) {
  const { broad, H, wide, lx, lz, bend } = kind(i, s, how), dw = how === 'dwarf', n = far ? (broad || dw ? 5 : 4) : dw ? (low ? 6 : 8) : low ? 7 : 10, rows = dw ? (far ? 4 : 5) : far ? (broad ? 4 : 5) : (broad ? 5 : 6) + (low ? 0 : 1), fat = far ? (broad || dw ? 1.3 : 1.55) : 1, c = new T.Color(), green = new T.Color(0xffffff).lerp(new T.Color(0xe2f0a8), some(i + 19) * .7), cool = new T.Color(0xd3e0f8);
  const drop = u => H * (broad ? .085 : .1) * (1 - .45 * u), from = dw ? H * .24 : min(H * .62, max(H * (broad ? .44 : .4), HEM + drop(0) * 1.25));
  const bough = (x, y, z, a, r, up, down, w, white, tint) => { const sx = sin(a), sz = cos(a), p = r * .6, U = white ? 0 : .5, h = y + up * .42 - down * .1, low_ = h - r * .2 - down * .25; // root, left, tip, right: folded along the back
    const A = S.v(x, y + up, z, sx * .4, 1, sz * .4, tint, U + .25, .01), L = S.v(x + sx * p - sz * w, low_, z + sz * p + sx * w, sx - sz * .8, .9, sz + sx * .8, tint, U + .006, .6), B = S.v(x + sx * r, y - down, z + sz * r, sx, .7, sz, tint, U + .25, .99), R = S.v(x + sx * p + sz * w, low_, z + sz * p - sx * w, sx + sz * .8, .9, sz - sx * .8, tint, U + .494, .6); S.t(A, L, B, A, B, R); };
  for (let k = 0; k < rows; k++) { const u = k / (rows - .35), Y = from + (H * .97 - from) * u ** .95, r = wide * (1 - .86 * u) * (.94 + .12 * some(i * 7 + k)), turn = i + k * 2.4, m = far ? (k > 1 && !dw ? n - 1 : n) : k > rows - 2 ? n - 2 : n, x = X + lx * bend(Y), z = Z + lz * bend(Y);
    for (let j = 0; j < m; j++) { const e = some(i * 11 + k * 5 + j), a = turn + j / m * TAU + .3 * (e - .5), q = r * (.84 + .3 * some(i * 3 + k * 17 + j)), white = some(i * 5 + k * 3 + j * 7) < (snow - .06) * 1.9; bough(x, G + Y, z, a, q, H * .085, drop(u) * (.8 + .45 * e), q * (.66 + .1 * e) * fat, white, white ? c.copy(SNOW).lerp(cool, .35 * (1 - u) * e) : c.copy(green).lerp(cool, snow * .5).multiplyScalar(1 + .75 * snow)); } }
  if (!dw) { const y = H * .93, x = X + lx, z = Z + lz; for (let j = 0; j < (far ? 2 : 3); j++) bough(x, G + y, z, i + j * TAU / (far ? 2 : 3), wide * .2, H * .13, H * .02, wide * .17, snow > .4, c.copy(snow > .4 ? SNOW : green)); } // the top
}
// one bough from above, twice: with snow and without. Twigs run forward from the back, needles from every twig; snow lies on the back and the twigs and leaves their ends free
function boughCloth() {
  const W = 256, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = W; const g = cv.getContext?.('2d'); if (!g) return new T.Texture(); /* a test has no canvas */ g.lineCap = 'round'; const R = n => some(n * 1.37 + 3), line = (x, y, X, Y, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
  const DARK = ['#16382f', '#1d4538', '#235041'], LIGHT = ['#2f6847', '#3b7850', '#4a8857'], half = v => W * .5 * (v < .6 ? v / .6 : (1 - v) / .4); // half: how wide the kite is there
  for (const o of [0, 1]) { const x0 = W * (o + .5), at = v => W * (1 - v), twigs = []; g.save(); g.beginPath(); g.rect(o * W, 0, W, W); g.clip();
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const v = .02 + i * .088 + .03 * R(i + s), l = min(half(min(.97, v + .2)) * .9, W * .4) * (.68 + .26 * R(i * 3 + s)); twigs.push([x0, at(v), x0 + s * l, at(min(.95, v + .07 + l / W * .5)), s]); } twigs.push([x0, at(.55), x0, at(.93), 0]);
    for (const [pal, len, w] of [[DARK, 23, 3.6], [LIGHT, 17, 2.4]]) twigs.forEach(([x, y, X, Y], t) => { const d = hypot(X - x, Y - y) || 1, ux = (X - x) / d, uy = (Y - y) / d; for (let k = 0; k < d; k += w * 1.15) for (const s of [-1, 1]) { const q = len * (.7 + .5 * R(t * 31 + k + s)) * (1 - .35 * k / d), px = x + ux * k, py = y + uy * k; line(px, py, px + (ux * .75 - uy * s * .7) * q, py + (uy * .75 + ux * s * .7) * q, w * .8, pal[floor(R(t * 7 + k * 3 + s) * 3)]); } });
    line(x0, W, x0, at(.8), 5, '#4b3a30');
    if (!o) for (const [c, grow, dy] of [['#8fb0e4', 1.16, 5], ['#dbe7fb', 1.04, 2], ['#ffffff', .86, -2]]) { g.fillStyle = c; twigs.forEach(([x, y, X, Y, s], t) => { const d = hypot(X - x, Y - y); for (let k = 0; k < .74; k += .07) { const e = R(t * 13 + floor(k * 14.5)); if (k > .5 && e < .2) continue; const r = (12.5 - 6.5 * k) * (.72 + .5 * e) * grow * min(1, d / 40 + .35); g.beginPath(); g.ellipse(x + (X - x) * k, y + (Y - y) * k + dy, r, r * .82, s * .6, 0, TAU); g.fill(); } }); } // blue under the edge of the snow, white on top
    g.restore(); }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.name = 'bough'; return t;
}
export function createPinery({ w, all, low, near = low ? 32 : 60, far = low ? 130 : 175, soon = null }) { // soon(tree): does it stand so near to where you arrive that it has to be there at once? The others come while you play (cells.js: later)
  const map = boughCloth(), trees = [], mine = { pbMe: { value: new T.Vector3(0, 0, -1) } }, m = w.look.toon({ kind: 'plain', map, vertexColors: true, side: T.DoubleSide, alphaTest: .4, rim: 0 }), first = m.onBeforeCompile, key = m.customProgramCacheKey, me = new T.Vector3();
  m.name = 'bough'; m.customProgramCacheKey = function () { return key.call(this) + '|bough'; };
  m.onBeforeCompile = function (p, r) { first.call(this, p, r); Object.assign(p.uniforms, mine);
    p.fragmentShader = 'uniform vec3 pbMe;\n' + p.fragmentShader.replace('#include <map_fragment>', `{ vec2 q = vMapUv; bool under = ! gl_FrontFacing; if ( under && q.x < 0.5 ) q.x += 0.5; vec4 t = texture2D( map, q );
      vec2 a = dFdx( vMapUv ) * vec2( 512.0, 256.0 ), b = dFdy( vMapUv ) * vec2( 512.0, 256.0 ); float off = max( 0.0, 0.5 * log2( max( dot( a, a ), dot( b, b ) ) ) ); t.a *= 1.0 + 0.28 * off; // far away the needles stay as full as near by
      if ( q.x < 0.5 ) t.rgb = mix( t.rgb, vec3( 0.50, 0.60, 0.72 ), 0.62 * min( 1.0, 0.3 + off ) * ( 1.0 - smoothstep( 0.2, 0.8, t.r ) ) ); // and the edge of the snow is frost, not a cut from black to white
      if ( under ) t.rgb *= 1.2; diffuseColor *= t; totalEmissiveRadiance += t.rgb * vec3( 0.34, 0.27, 0.10 ) * smoothstep( 0.55, 0.85, t.r ) * ( 1.0 - skNight ) * min( 1.0, dot( skSunCol, vec3( 0.34 ) ) ); // snow in the shade stays snow, not blue paint; at night it has no light of its own
      vec3 e = - vViewPosition; float k = clamp( dot( e, pbMe ) / dot( pbMe, pbMe ), 0.0, 1.0 ), see = smoothstep( mix( 2.3, 0.5, k ), mix( 4.0, 1.3, k ), length( e - pbMe * k ) ); // how far from the line between lens and player
      see = min( see, mix( 0.10, 1.0, smoothstep( 4.0, 9.0, length( e ) + 6.0 * ( 1.0 - smoothstep( -0.5, 1.5, dot( e, viewMatrix[ 1 ].xyz ) ) ) ) ) ); // the lens stands under a tree: its whole crown goes thin
      if ( see < 0.99 && see <= fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard; }`); };
  // a tree is never cut in squares: near and far form have the same box, so there is always exactly one of them
  const rest = [], pair = ([a, b, box]) => [{ geometry: a, far: near, whole: box }, { geometry: b, from: near, far, whole: box, shade: false }], hang = q => { if (q?.lit.o) q.lit.o.onBeforeRender = (r, s, c) => { mine.pbMe.value.copy(me).applyMatrix4(c.matrixWorldInverse); }; };
  return { tree(...q) { if (soon && !soon({ x: q[0], z: q[2] })) rest.push(q); else trees.push(this.grow(...q)); }, grow(x, y, z, { i, s = 1, snow = 0, how = null }) { const S = shape(true), F = shape(true); boughs(S, x, y, z, i, s, snow, low, how); boughs(F, x, y, z, i, s, snow, low, how, true); const a = S.done(), b = F.done(); a.computeBoundingBox(); return [a, b, a.boundingBox]; },
    done() { for (const [a, b] of trees.map(pair)) for (const { geometry, ...q } of [a, b]) all.add(geometry, q); if (trees.length) hang(all.done(m, 'bough')); const G = this.grow.bind(this); all.later(rest.map(q => function* () { const t = G(...q); yield; return pair(t); }), m, trees.length ? 'bough2' : 'bough', hang); },
    update(p) { me.set(p.x, p.y + 1.1, p.z); }, dispose() { map.dispose(); m.dispose(); } };
}
