// WOLKENTUIN: how the figures of the new lands are drawn (folk.js leads them). Everybody of one kind is one stroke for the graphics card, near and
// far apart: the shape is there once, and where its bones are now stands in one picture with a row for everybody (41 bones and 4 for colours).
//   const D = await createDrawing({ w, look, kinds })      D.slot() = a free row    D.rows = Float32Array    D.frame(list, eye, seen) once a picture
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { smiles, closed } from './tales/smile.js'; import { loosen } from './tales/loose.js';
import { bytes, picture, once, sheet } from '../fetch.js';
import { spoken } from './tales/mouth.js';
import { coarse, DOT } from '../herd.js';
import { breather } from './crowd_pack.js';

const here = p => new URL(p, import.meta.url).href, { min, max, hypot } = Math;
export const NB = 41, ROW = 180, DATA = NB * 16; // numbers of one row: 180 x 4; from DATA on the colours

// ------------------------------------------------------------------ the pack (art/sky/folk.py): rows of small steps, low and high bytes apart
export function read(b) { const w = steps(b); let r = w.next(); while (!r.done) r = w.next(); return r.value; }
function* steps(b) { // a piece of the work at a time
  const text = (i, n) => new TextDecoder().decode(b.subarray(i, i + n)); if (text(0, 4) !== 'FLK1') throw new Error('folk: another kind of file');
  const n = new DataView(b.buffer, b.byteOffset).getUint32(4, true), { extras, parts: list } = JSON.parse(text(8, n)), nv = list.reduce((a, p) => a + p[1], 0), nf = list.reduce((a, p) => a + p[2], 0), parts = {}; let at = 8 + n;
  const row = k => { const lo = b.subarray(at, at + k), hi = b.subarray(at + k, at + 2 * k); let i = 0; at += 2 * k; return () => { const z = lo[i] | hi[i++] << 8; return z & 1 ? -(z + 1) / 2 : z / 2; }; };
  const index = row(nf * 3), rows = Array.from({ length: 11 }, () => row(nv)), joint = row(nv * 4), weight = row(nv * 4), sum = new Int32Array(11);
  for (const [name, v, f, scale] of list) { yield;
    const I = new Uint16Array(f * 3), P = new Float32Array(v * 3), N = new Int8Array(v * 4), U = new Uint16Array(v * 2), C = new Uint8Array(v * 4), J = new Uint8Array(v * 4), W = new Uint8Array(v * 4); let k = 0; sum.fill(0);
    for (let i = 0; i < f * 3; i++) I[i] = k += index();
    for (let i = 0; i < v; i++) {
      for (let j = 0; j < 11; j++) sum[j] += rows[j]();
      for (let j = 0; j < 3; j++) P[i * 3 + j] = sum[j] / scale; for (let j = 0; j < 2; j++) U[i * 2 + j] = min(65535, sum[5 + j] * 16); for (let j = 0; j < 4; j++) C[i * 4 + j] = sum[7 + j] * 2.55 + 0.5;
      let x = sum[3] / 63, y = sum[4] / 63; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; } const l = 127 / (hypot(x, y, z) || 1); N[i * 4] = Math.round(x * l); N[i * 4 + 1] = Math.round(y * l); N[i * 4 + 2] = Math.round(z * l);
    }
    for (const [o, r, most] of [[J, joint, 0], [W, weight, 63]]) for (let j = 0; j < 4; j++) { let s = 0; for (let i = 0; i < v; i++) { s += r(); o[i * 4 + j] = most ? Math.round(s * 255 / most) : s; } }
    for (let i = 0; i < v; i++) { let s = 0, m = 0; for (let j = 0; j < 4; j++) { s += W[i * 4 + j]; if (W[i * 4 + j] > W[i * 4 + m]) m = j; } W[i * 4 + m] += 255 - s; } // together always exactly 1
    parts[name] = { P, N, U, C, J, W, I, v, f };
  }
  return { extras, parts };
}
async function load(url) {
  let b = new Uint8Array(await bytes(url));
  if (b[0] === 0x1f && b[1] === 0x8b) b = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(b);
  const breath = breather(), w = steps(b); let r = w.next(); while (!r.done) { await breath(); r = w.next(); } return r.value;
}
function even(q) { // one direction per place, for the line round it
  const m = new Map(), k = i => `${Math.round(q.P[i * 3] * 4096)},${Math.round(q.P[i * 3 + 1] * 4096)},${Math.round(q.P[i * 3 + 2] * 4096)}`, o = new Int8Array(q.v * 4), id = []; for (let i = 0; i < q.v; i++) { const s = k(i); let a = m.get(s); if (!a) m.set(s, a = [0, 0, 0]); id.push(a); for (let j = 0; j < 3; j++) a[j] += q.N[i * 4 + j]; }
  for (let i = 0; i < q.v; i++) { const a = id[i], l = 127 / (hypot(...a) || 1); for (let j = 0; j < 3; j++) o[i * 4 + j] = a[j] * l; } return o;
}

// ------------------------------------------------------------------ what the card has to know more: which row, and what stands there
const BONES = `#ifdef USE_SKINNING
uniform mat4 bindMatrix; uniform mat4 bindMatrixInverse; uniform highp sampler2D boneTexture; attribute float aSlot;
mat4 getBoneMatrix( const in float i ) { int x = int( i ) * 4, y = int( aSlot + 0.5 ); return mat4( texelFetch( boneTexture, ivec2( x, y ), 0 ), texelFetch( boneTexture, ivec2( x + 1, y ), 0 ), texelFetch( boneTexture, ivec2( x + 2, y ), 0 ), texelFetch( boneTexture, ivec2( x + 3, y ), 0 ) ); }
vec4 flk( const in int i ) { return texelFetch( boneTexture, ivec2( ${NB * 4} + i, int( aSlot + 0.5 ) ), 0 ); }
#endif`;
const TONE = `vec4 fc = color; vec4 f0 = flk( 0 ), f1 = flk( 1 ), f2 = flk( 2 ), f3 = flk( 3 ); vTone = flk( int( fc.g * 10.0 + 0.5 ) ).rgb;
  { float a = fc.r, d = a * a; vColor = vec4( a * 0.55 + d * 0.45, d, d, 1.0 ); } vMade = fc.a; vIn = clamp( 1.0 - abs( fc.b - 0.5 ) * 4.0, 0.0, 1.0 ); vFade = f0.w; vGlow = f1.w; vRoom = flk( 8 ); vSoul = flk( 9 );
  #ifdef USE_MAP
    vMapUv += step( 0.9, fc.b ) * vec2( f2.w, f3.w );
  #endif`;
const VARY = 'varying vec3 vTone; varying float vMade, vIn, vFade, vGlow; varying vec4 vRoom, vSoul;\n';
const PICT = `#ifdef USE_MAP
  { vec4 t = texture2D( map, vMapUv ); diffuseColor.rgb *= mix( t.rgb, t.rgb * vTone, clamp( t.a * 2.0 - 1.0, 0.0, 1.0 ) ); }
  #endif`;
const CUT = `#ifdef USE_MAP
  if ( texture2D( map, vMapUv ).a < 0.5 ) discard;
  #endif\n`; // a pack with extras.cut: hair and filigree are cut out of the picture (art/sky/men_parts)
const NET = `if ( vFade < 0.995 ) { float n = fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ); if ( n > vFade ) discard; }\n`; // who goes away becomes a fine net
// one material for cloth, metal, skin and hair: the fourth channel says which (as people.js does for Lan and Bo)
const SWAP = [
  ['float h = dot( N, L ) * 0.5 + 0.5 + br', 'sh *= 1.0 - 0.72 * vRoom.a; float skK = smoothstep( 0.72, 0.64, vMade ), skG = clamp( ( 1.0 - vMade ) * 5.0, 0.0, 1.0 ) * ( 1.0 - skK );\n  float h = dot( N, L ) * 0.5 + 0.5 + br'],
  ['  vec3 sun = skSunCol', '  { vec3 k = skShade * vec3( 1.36, 1.02, 0.90 ) * mix( vec3( 1.0 ), amb * 1.55, 0.55 ) * mix( skQ.z, 1.0, half1 * 0.75 + 0.25 * sh ); k = mix( k, vec3( 1.07, 0.91, 0.88 ) * dot( k, vec3( 0.3, 0.5, 0.2 ) ), 0.60 ) * 1.34 + vec3( 0.05, 0.02, 0.02 ); shade = mix( shade, k, skK ); shade = mix( shade, vec3( 1.06, 1.0, 0.96 ) * dot( shade, vec3( 0.3, 0.5, 0.2 ) ), 0.5 * skG ); shade = mix( shade, vRoom.rgb * ( 0.66 + 0.36 * up ) * ( 0.84 + 0.16 * half1 ), 0.85 * vRoom.a ); }\n  vec3 sun = skSunCol'],
  ['skQ.w * sat )', 'skQ.w * sat * ( 1.0 - skK ) * ( 1.0 - 0.8 * vRoom.a ) )'], ['* skSunCol * p * lit * skP.x', '* skSunCol * p * lit * ( skP.x + skG * 0.5 )'], ['skP.y * ( pow( nh, 5.0 )', '( skP.y + skG * 0.35 ) * ( pow( nh, 5.0 )'],
];
const SOFT = ['sh *= 1.0 - 0.72 * vRoom.a;', 'sh = mix( 0.80, 1.0, sh ) * ( 1.0 - 0.72 * vRoom.a );']; // what falls on them from outside is a breath of shade, not a hard edge over a chest
const INNER = '  if ( ! gl_FrontFacing && abs( vMade - 0.965 ) > 0.012 ) col *= mix( 0.36, 1.0, skK );\n'; // inside a wide sleeve it is dark: as light as outside, cloth looks like glass (skin stays, and hair has its own: LOCKS)
const PALE = [SOFT, ['e = skQ.x;', 'e = max( skQ.x, 0.42 );'], ['shade = mix( shade, k, skK );', 'k = mix( k, mix( vec3( 1.05, 0.95, 1.02 ), vec3( 1.98, 1.70, 1.80 ), smoothstep( 0.6, 0.35, skFogCol.g / max( skFogCol.r, 0.01 ) ) ) * dot( k, vec3( 0.3, 0.5, 0.2 ) ) * 1.24, 0.88 ); shade = mix( shade, k, skK ); shade = mix( shade, vec3( 1.06, 1.0, 1.05 ) * dot( shade, vec3( 0.3, 0.5, 0.2 ) ) * ( 1.32 + 0.75 * smoothstep( 0.25, 0.55, alb.g ) * smoothstep( 0.6, 0.35, skFogCol.g / max( skFogCol.r, 0.01 ) ) ), 0.80 * step( abs( vMade - 0.965 ), 0.012 ) );'], ['0.5 * skG )', '0.88 * min( 1.0, skG * 2.4 ) )']]; // and there: pale, cool skin with a soft border of light; under a red sky (the castle) it stays pale with a cool rose shade, not brown; hair keeps its own colour in the shade, not blue
const LOCKS = ['#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  if ( abs( vMade - 0.965 ) < 0.012 ) { vec3 e = normalize( ( viewMatrix * vec4( cameraPosition - skW, 0.0 ) ).xyz ); if ( gl_FrontFacing ) normal = normalize( normal + 0.55 * e ); else { normal = e; diffuseColor.rgb *= 0.58; } }']; // a lock of hair is one thin sheet: its inner side lies in its own shadow, without the light border that turned it grey (men_parts/who.py: 0.965)
const GLOW = '  col = mix( col, vTone * vGlow * 1.5 + 0.10 * vGlow, vIn );\n';
// a ghost: his own soft light, brighter at the border, thinner where the mist is thin
const EDGE = '  { float r = pow( 1.0 - nv, 3.0 ); col += vec3( 0.14, 0.18, 0.30 ) * r * ( 0.35 + 0.65 * up ); }\n'; // a faint edge of light, so that dark clothes stand out in a dark hall
const GHOST = `  { float rim = pow( 1.0 - nv, 1.6 ), a = clamp( vMade, 0.0, 1.0 ); vec3 own = alb * mix( vec3( 0.80 ), vSoul.rgb, 0.45 ) * ( 0.62 + 0.38 * up ); col = mix( col, own, 0.66 ) + vSoul.rgb * ( rim * 0.62 + ( 1.0 - a ) * 0.22 ) * vGlow; col = mix( col, vTone * vGlow * 1.35, vIn );
    diffuseColor.a = a * vFade * mix( vSoul.a, 1.0, clamp( rim * 0.8 + vIn, 0.0, 1.0 ) ); }\n`;
// who is fair (Eira): her face has a soft light of its own from the front, cool, warm in the cheeks, the same by day, at night and on tier low; and no orange lamp on white hair and white cloth
const FAIR = [['col += alb * glim *', 'glim = mix( glim, dot( glim, vec3( 0.3, 0.5, 0.2 ) ) * vec3( 0.90, 0.96, 1.16 ), 0.85 ); col += alb * glim * ( 1.0 - 0.8 * skK ) *'],
  ['  vec3 outgoingLight = skFog( col, skW );', `  { float k = smoothstep( -0.05, 0.85, dot( N, normalize( E + vec3( 0.0, 0.30, 0.0 ) ) ) ); vec3 own = alb * mix( vec3( 0.80, 0.72, 0.84 ), vec3( 1.0, 0.985, 0.98 ), k ) * mix( vec3( 1.0 ), vec3( 0.80, 0.82, 0.92 ), skNight );
    vec3 sun = skSunCol / max( dot( skSunCol, vec3( 0.3, 0.59, 0.11 ) ), 0.02 ); own *= mix( vec3( 1.0 ), sun, 0.7 * smoothstep( 0.08, 0.30, sun.r - sun.b ) ); // a golden sun: she takes most of its colour
    col = mix( col, own * mix( 1.08, 1.0, skK ), 0.88 * skK + 0.55 * ( 1.0 - skK ) ); }
  vec3 outgoingLight = skFog( col, skW );`]];
const swap = (s, list) => { for (const [a, b] of list) { if (!s.includes(a)) { console.warn('folk: the light changed, not found: ' + a.slice(0, 40)); continue; } s = s.replace(a, b); } return s; };
function wrap(m, key, vert, frag) { // m: a clone of a material of look.js, with a little more in it
  const base = Object.getPrototypeOf(m); m.onBeforeCompile = function (p) { base.onBeforeCompile.call(this, p); p.vertexShader = VARY + swap(p.vertexShader, [['#include <skinning_pars_vertex>', BONES], ...vert]); p.fragmentShader = VARY + swap(p.fragmentShader, frag); };
  m.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + key; }; return m;
}
const END = '  vec3 outgoingLight = skFog( col, skW );';

export async function createDrawing({ w, look = w.look, kinds, pack = 'folk' }) { // pack: another box of people with the same bones (tales: the hidden princesses)
  const pic = sheet(here(`../assets/${pack}.webp`), look.tier), [{ extras, parts }, img] = await Promise.all([load(here(`../assets/${pack}.pack`)), picture(pic.url)]), group = new THREE.Group(); group.name = 'folk'; group.userData.world = true; group.matrixAutoUpdate = false; smiles(extras, parts); loosen(extras, parts);
  const map = new THREE.Texture(await closed(await spoken(img, extras), extras, parts, here)); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; map.needsUpdate = true; once(map);
  // the picture with all bones
  // Only who is drawn goes to the card: their rows lie packed together at the top of `out`, aSlot says which of those is theirs, and only that part is sent.
  let room = 16, rows = new Float32Array(room * ROW * 4), out = new Float32Array(rows.length), dirty = true, made = false; const free = [], sent = [], at_ = []; let used = 0;
  const skeleton = new THREE.Skeleton([]), picOf = () => { made = false; const t = new THREE.DataTexture(out, ROW, room, THREE.RGBAFormat, THREE.FloatType); t.onUpdate = () => { made = true; }; t.addEventListener('dispose', () => { if (skeleton.boneTexture === t) { made = false; dirty = true; t.image.height = room; } }); t.needsUpdate = true; return t; }; skeleton.boneTexture = picOf();
  skeleton.update = () => { // (the first time the whole picture, for the card makes its room by that)
    if (!dirty) return; dirty = false; const W = ROW * 4, t = skeleton.boneTexture; if (made && !sent.length) return; for (let i = 0; i < sent.length; i++) { const o = sent[i] * W, q = i * W; for (let j = 0; j < W; j++) out[q + j] = rows[o + j]; } t.image.height = made ? sent.length : room; t.needsUpdate = true;
  };
  const packed = i => { const k = at_[i]; if (k !== undefined && sent[k] === i) return k; at_[i] = sent.length; return sent.push(i) - 1; };
  function slot() { if (free.length) return free.pop(); if (used === room) { room *= 2; const r = new Float32Array(room * ROW * 4); r.set(rows); rows = r; out = new Float32Array(rows.length); skeleton.boneTexture.dispose(); skeleton.boneTexture = picOf(); dirty = true; } return used++; }

  // ---------------------------------------------------------------- materials
  const fair_ = Object.values(extras.folk).some(f => f.fair), cut = extras.cut ? CUT : '', ck = fair_ ? 'folkfair' : cut ? 'folkcut' : 'folk', solid = wrap(look.toon({ kind: 'cloth', map, vertexColors: true }).clone(), ck, [['#include <color_vertex>', TONE], ['#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += skSun * ' + (cut ? '0.30' : '0.10') + ';\n#endif\n#include <shadowmap_vertex>']], [['#include <map_fragment>', NET + cut + PICT], ...(cut ? [LOCKS] : []), ...SWAP, ...(cut ? PALE : []), [END, GLOW + (cut ? EDGE + INNER : '') + END], ...(fair_ ? FAIR : [])]); solid.side = THREE.DoubleSide; solid.shadowSide = THREE.BackSide; // a skirt over somebody's arm (carry_pose.js) is seen from below too
  const soul = o => { const m = wrap(look.toon({ kind: 'cloth', map, vertexColors: true, transparent: true, opacity: 0.999 }).clone(), 'folkghost', [['#include <color_vertex>', TONE]], [['#include <map_fragment>', PICT], ...SWAP, [END, GHOST + (o.veil ? '' : '') + '  if ( diffuseColor.a < 0.012 ) discard;\n' + END]]); Object.assign(m, o.set); return m; };
  const veil = soul({ veil: true, set: { colorWrite: false, depthWrite: true, alphaTest: 0 } }), mist = soul({ set: { depthWrite: false } });
  const dark = new THREE.MeshDepthMaterial(); dark.onBeforeCompile = p => { p.vertexShader = p.vertexShader.replace('#include <skinning_pars_vertex>', BONES); }; dark.customProgramCacheKey = () => 'folkdark';
  let pen = null;

  // ---------------------------------------------------------------- one kind: its shape near, light, and for the shadow
  const lots = new Map(), one = new THREE.Matrix4(), trash = [], far_ = new THREE.Sphere(new THREE.Vector3(), 1e5); // (never measured: it only counts for who is drawn first)
  function geometry(name) {
    const q = parts[name], g = new THREE.InstancedBufferGeometry(), put = (a, d, s, norm) => g.setAttribute(a, new THREE.BufferAttribute(d, s, norm)); put('position', q.P, 3); put('normal', q.N, 4, true); put('uv', q.U, 2, true); put('color', q.C, 4, true); put('skinIndex', q.J, 4); put('skinWeight', q.W, 4, true); put('skN', even(q), 4, true); g.setIndex(new THREE.BufferAttribute(q.I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); trash.push(g); return g;
  }
  const share = (g, n) => { const o = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) if (k !== 'aSlot') o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); o.boundingSphere = g.boundingSphere; list(o, n); trash.push(o); return o; }; // the same shape with a list of its own
  const list = (g, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aSlot', a); g.instanceCount = 0; return g; };
  // Forty metres off somebody is fifteen points tall: the light form once more, with every corner less than a point from its neighbour joined to it
  const DOTS = 42, small = g => { const f = coarse(g, [.12], false, 300).pop(); if (!f) return null; const o = share(g, 8), I = g.index.array; o.setIndex(new THREE.BufferAttribute(new I.constructor(f.list), 1)); return o; };
  // In between, from four metres to forty: the same light shape with fewer corners (thin.js), behind its own list. One kind is one drawing, so the nearest of them says which form it may be.
  const STEPS = [.02, .035, .06, .1, .16], CARE = 2; // metres; CARE: so many times more careful than with a tent or a rock, for it is people you look at
  function simpler(L) {
    if (L.asked || !look.thinner?.request) return; L.asked = true; const g = L.meshes.find(q => q[1] === 'far')[2], I = g.index.array; if (L.own || I.length < 900) return; // a princess keeps her face
    look.thinner.ask(look.thinner.request(g, STEPS, { painted: true })).then(l => { if (gone || !l.length) return; const all = new I.constructor(l.reduce((a, f) => a + f.idx.length, I.length)); all.set(I); let at = I.length; L.forms = l.map(f => { all.set(f.idx, at); const o = { cell: f.cell * CARE, from: at, count: f.idx.length }; at += o.count; return o; }); g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(0, I.length); L.whole = I.length; }).catch(() => {});
  }
  function formOf(L, g, all) { let d = 1e9; for (const a of all) if (a.seen && !a.close && a.kindKey === L.kind && a.d < d) d = a.d; const most = d * (DOT[look.tier] ?? DOT.medium) * (1 + .6 * (look.thrift?.() || 0)) * 2 * Math.tan(w.camera.fov * Math.PI / 360) / (globalThis.innerHeight || 390); let f = null; for (const o of L.forms) if (o.cell <= most) f = o; g.setDrawRange(f ? f.from : 0, f ? f.count : L.whole); }
  let gone = false;
  function put(g, m, name, order = 0) { const o = new THREE.SkinnedMesh(g, m); o.bind(skeleton, one); o.bindMode = THREE.DetachedBindMode; o.frustumCulled = false; o.boundingSphere = far_; o.matrixAutoUpdate = false; o.name = name; o.renderOrder = order; o.visible = false; o.raycast = () => {}; group.add(o); return o; }
  function lot(kind) {
    let L = lots.get(kind); if (L) return L; const shape = look.tier === 'low' && parts[kind + '-'] ? kind + '-' : kind, ghost = !!extras.folk[kind].ghost, near = list(geometry(shape), 8) /* a weak phone: a lighter near form, if the pack has one */, far = list(geometry(kind + '~'), 8), M = [], dots = ghost ? null : small(far); L = { kind, shape /* which near form was built */, ghost, own: kind === 'princess' || !!extras.folk[kind].lids, near: [], far: [], dots: [], shade: [], pen: [], room: 8, fine: parts[kind + '~'].f > 3000, tris: [parts[kind].f, parts[kind + '~'].f] };
    for (const [g, k] of [[near, 'near'], [far, 'far']]) if (ghost) M.push([put(g, veil, 'folk veil', 3), k, g], [put(g, mist, 'folk ghost', 4), k, g]); else { const o = put(g, solid, 'folk'); o.receiveShadow = true; M.push([o, k, g]); }
    if (dots) { const o = put(dots, solid, 'folk'); o.receiveShadow = true; M.push([o, 'dots', dots]); }
    if (!ghost) {
      const g = share(far, 8), o = put(g, solid, 'folk shade'); o.castShadow = true; o.receiveShadow = true; o.customDepthMaterial = dark; o.count = 0; look.shades?.add(o); M.push([o, 'shade', g]);
      if (look.outline) { const g2 = share(near, 8), h = new THREE.SkinnedMesh(g2, solid); h.bind(skeleton, one); h.bindMode = THREE.DetachedBindMode; h.boundingSphere = far_; const l = look.outline(h, 0.8); if (!pen) { pen = wrap(l.material.clone(), ck, [['#include <color_vertex>', TONE], ...(fair_ ? [['w = skWide * 0.00235', 'w = skWide * mix( 0.62, 0.42, step( color.a, 0.7 ) ) * 0.00235']] : [])], [['#include <map_fragment>', NET + cut + PICT], ...(fair_ ? [['( 1.0 - 0.86 * skNight )', '( 1.0 - 0.45 * skNight )'], ['vec3( 0.42, 0.27, 0.32 )', 'mix( vec3( 0.46, 0.42, 0.56 ), vec3( 0.66, 0.38, 0.40 ), step( vMade, 0.7 ) )']] : [])]); } l.removeFromParent(); const o2 = put(g2, pen, 'folk line'); M.push([o2, 'pen', g2]); }
    }
    L.meshes = M; lots.set(kind, L); return L;
  }
  { const breath = breather(); for (const k of kinds) { await breath(); lot(k); } }

  // ---------------------------------------------------------------- once a picture: who is drawn how
  const HER = { any: 5, samira: 6.5, una: 6.5 }; // metres, on a light phone: from here on the light form of who has a good one (fine: 3900 of 12500 triangles, made from the same shape and picture) is the same picture, her face too. Curls and a wide hood a little further
  const LOD = { high: [11, 7, 9], medium: [6.5, 4.5, 6], low: [4, 0, 0] };
  const stat = { tris: 0, calls: 0, near: 0, far: 0 };
  function frame(all, eye) {
    const [d0, d1, d2] = LOD[look.tier] || LOD.medium; for (const L of lots.values()) { L.near.length = L.far.length = L.dots.length = L.shade.length = L.pen.length = 0; } stat.tris = stat.calls = stat.near = stat.far = 0;
    for (const a of all) {
      const L = lots.get(a.kindKey); if (!L || !a.on || a.shown < 0.015) continue; const k = a.reach || 1;
      if (a.seen) { a.close = !a.far /* asked by who made it: always the light form */ && a.d < (L.own ? (look.tier === 'low' ? min(L.fine ? HER[L.kind] || HER.any : 8, look.film ? look.film.face(w.camera) : 99) : 11) : d0) * k /* a princess: one or two at a time, her face stays */ + (a.close ? look.film && look.tier === 'low' ? .3 : 0.7 : 0) + (a.cradle ? (look.tier === 'low' && L.fine && !HER[L.kind] ? 0 : 6) : 0) /* in your arms: the lens stands just at the border, and only the near form can blink */; a.tiny = a.d > DOTS * k - (a.tiny ? 2 : 0); (a.close ? L.near : a.tiny ? L.dots : L.far).push(a.slot); if (a.close && a.d < d1 * k && a.shown > 0.99) L.pen.push(a.slot); }
      if (!L.ghost && a.d < d2 * 2 * k && a.shown > 0.5 && !a.indoors) L.shade.push(a.slot);
    }
    for (const L of lots.values()) if (L.far.length && L.dots.length < 3 || L.meshes.every(q => q[1] !== 'dots')) { for (const i of L.dots) L.far.push(i); L.dots.length = 0; } // a drawing more for two people is no gain
    sent.length = 0; for (const L of lots.values()) for (const [o, k, g] of L.meshes) {
      const n = k === 'pen' && (look.tier === 'low' || look.inked === false) ? 0 : L[k].length; let at = g.attributes.aSlot; if (n > at.count) { list(g, max(n, at.count * 2)); at = g.attributes.aSlot; }
      if (n) { let same = g.instanceCount === n; for (let i = 0; i < n; i++) { const s = packed(L[k][i]); if (at.array[i] !== s) { at.array[i] = s; same = false; } } if (!same) at.needsUpdate = true; } g.instanceCount = n;
      if (k === 'far' && n) { if (L.forms) formOf(L, g, all); else simpler(L); }
      if (k === 'shade') { o.count = n; continue; } o.visible = n > 0 && (k !== 'pen' || look.tier !== 'low'); if (o.visible) { stat.calls++; stat.tris += n * min(g.index.count, g.drawRange.count) / 3; if (k === 'near' && o.name !== 'folk veil') stat.near += n; if ((k === 'far' || k === 'dots') && o.name !== 'folk veil') stat.far += n; }
    }
    dirty = true;
  }
  function dispose() { gone = true; for (const L of lots.values()) for (const [o] of L.meshes) look.shades?.delete(o); group.removeFromParent(); for (const g of trash) g.dispose(); for (const m of [solid, veil, mist, dark, pen]) m?.dispose(); map.dispose(); skeleton.boneTexture?.dispose(); lots.clear(); }
  return { group, extras, parts, lot, frame, slot, drop(i) { free.push(i); }, get rows() { return rows; }, stat, solid, map, put, geometry, trash, touch() { dirty = true; }, dispose };
}
