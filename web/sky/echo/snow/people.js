// ECHO ISLES, the winter tale: the poor clothes over Eira. A wool shawl with a hood, a sackcloth wrap, three patches and a rope with a cut link of chain.
// It is an own shape that hangs on her own bones; she herself is not touched (art/sky/snow/rags.py measures it on her and makes the pack).
//   const C = createCover(K, figure)       there at once, the cloth comes a moment later (`await C.ready` -> did it?)
//   C.update(dt) every picture, after figure.update(dt)
//   C.shown(k)   0 away .. 1 there (as a fine net in between)
//   C.hood(k)    1 over her crown .. 0 it has slid back into her neck
//   C.fray(k)    0 whole .. 1 every strip has left: it lifts, turns pale, is a feather and goes up in a slow left turn. Only k says where a feather is
// K: { w, look, tier }. figure: createFigure of tales/figure.js; its P.row() gives where her bones are now.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { bytes, once } from '../../fetch.js';
import { NB, DATA } from '../folk_draw.js';

const URL_ = new URL('../../assets/snow_rags.pack', import.meta.url).href, { min, max, sin, cos, abs, PI, hypot } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const WIDE = 16, HIGH = 32, FROM = 11 * WIDE * 4, HIPS = 0, CHEST = 2, LIFE = .40, BALLS = 6; // the picture of the bones; from row 11 on the strips, 4 x 4 numbers each

// ------------------------------------------------------------------ the pack: columns of steps, then the picture
export async function openRags(raw) {
  const b = new Uint8Array(raw), d = new DataView(b.buffer, b.byteOffset); if (String.fromCharCode(...b.subarray(0, 4)) !== 'RAG1') throw new Error('rags: another kind of file');
  const n = d.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))), z = b.subarray(8 + n, 8 + n + H.body), web = b.subarray(8 + n + H.body, 8 + n + H.body + H.picture);
  const q = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(z), out = {}; let at = 0;
  for (const [name, wide, size, signed] of H.parts) {
    const rows = name === 'index' ? H.f : H.v, o = new (size === 2 ? Uint16Array : signed ? Int8Array : Uint8Array)(rows * wide);
    for (let j = 0; j < wide; j++) { let s = 0; for (let i = 0; i < rows; i++) { s += size === 2 ? q[at] | q[at + 1] << 8 : q[at]; at += size; o[i * wide + j] = s; } } out[name] = o;
  }
  for (const k of ['position', 'down']) { const s = out[k], p = out[k] = new Float32Array(s.length); for (let i = 0; i < s.length; i++) p[i] = H.lo[i % 3] + s[i] / 65535 * (H.hi[i % 3] - H.lo[i % 3]); }
  return { ...H, at: out, web };
}

// ------------------------------------------------------------------ what the card has to know more
const VERT_IN = `attribute vec3 down, downN; attribute vec2 feather; attribute float strip; uniform float rgHood; uniform vec2 rgPart; uniform highp sampler2D rgPic; varying vec3 vRg; varying float vPale;
vec4 rgAt( const in int i ) { int j = ${11 * WIDE} + int( strip + 0.5 ) * 4 + i; return texelFetch( rgPic, ivec2( j % ${WIDE}, j / ${WIDE} ), 0 ); }`;
// the hood on its way back turns round her ears, over the crown, and then sinks into her neck
const HOOD = `float rgK = step( 0.01, dot( downN, downN ) ) * rgHood; if ( rgK > 0.0 ) { vec3 c = vec3( 0.0, 1.60, -0.04 ), a = transformed - c; float w = smoothstep( 1.60, 1.76, transformed.y ), g = - 2.0 * w * smoothstep( 0.0, 0.75, rgK ), cs = cos( g ), sn = sin( g );
    a = vec3( a.x, a.y * cs - a.z * sn, a.y * sn + a.z * cs ) * ( 1.0 + 0.10 * w * sin( 3.14159 * rgK ) ); transformed = mix( c + a, down, smoothstep( 0.42, 1.0, rgK ) ); }`;
const TURN = `#include <skinbase_vertex>
#ifdef USE_SKINNING
  float rgT = step( 0.01, dot( downN, downN ) ) * rgHood; if ( rgT > 0.0 ) { mat4 q = getBoneMatrix( float( RG_CHEST ) ); boneMatX = boneMatX * ( 1.0 - rgT ) + q * rgT; boneMatY = boneMatY * ( 1.0 - rgT ) + q * rgT; boneMatZ = boneMatZ * ( 1.0 - rgT ) + q * rgT; boneMatW = boneMatW * ( 1.0 - rgT ) + q * rgT; }
#endif`;
// What is under the cloth lifts it: a knee the wrap, an arm the shawl. Six balls along every leg and arm, and a point goes out along its own direction (what her
// own dress lets through, such as a boot in a very big step, stays as it is)
const LIFT = `if ( strip < rgPart.y - 0.5 ) { int j = strip < rgPart.x - 0.5 ? ${HIGH - 1} : ${HIGH - 2}; vec3 n = normalize( mat3( skinMatrix ) * normal ); float up = 0.0; for ( int i = 0; i < ${2 * BALLS}; i ++ ) { vec4 k = texelFetch( rgPic, ivec2( i, j ), 0 ); vec3 d = k.xyz - transformed; float b = dot( d, n ), h = k.w * k.w - dot( d, d ) + b * b; if ( h > 0.0 ) up = max( up, b + sqrt( h ) ); } transformed += n * up * smoothstep( 0.26, 0.14, up ); }`;
const FLY = `#include <skinning_vertex>
  ${LIFT}
  { vec4 a = rgAt( 0 ), b = rgAt( 1 ), c = rgAt( 2 ); float s = a.w; vRg = vec3( feather, smoothstep( 0.12, 0.55, s ) ); vPale = smoothstep( 0.0, 0.42, s ); // from a strip of cloth to a feather
    if ( s > 0.0 ) { float y = feather.y - 0.5; vec3 f = a.xyz + b.xyz * feather.x * b.w - c.xyz * y * c.w + cross( b.xyz, c.xyz ) * ( 0.10 * y * y + 0.03 * feather.x * feather.x ) * c.w * 1.6; transformed = mix( transformed, f, smoothstep( 0.02, 0.50, s ) ); } }`;
const FRAG_IN = 'uniform float rgFade; varying vec3 vRg; varying float vPale;\n';
const CUT = `if ( rgFade < 0.995 ) { float n = fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ); if ( n > rgFade ) discard; }
  float rgX = abs( vRg.x ), rgY = vRg.y, rgW = 0.98 * pow( clamp( rgY / 0.42, 0.0, 1.0 ), 0.55 ) * pow( clamp( ( 1.0 - rgY ) / 0.50, 0.0, 1.0 ), 0.50 ) * ( 1.0 - 0.30 * step( 0.955, fract( rgY * 7.3 + rgX * 0.55 ) ) ) * step( rgY, 0.86 ) + 0.06; if ( rgX > mix( 1.6, rgW, vRg.z ) ) discard;`;
const PALE = `#include <map_fragment>
  if ( vPale > 0.0 ) { float q = smoothstep( 0.09, 0.03, rgX ), h = 0.5 + 0.5 * sin( ( rgY + rgX * 0.35 ) * 120.0 ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.80, 0.86, 0.94 ), vec3( 0.95, 0.97, 1.0 ), h * 0.5 + 0.3 ) * ( 1.0 - 0.14 * q ), vPale ); diffuseColor.a = mix( diffuseColor.a, 1.0, vRg.z ); }
  if ( ! gl_FrontFacing ) diffuseColor.rgb *= mix( vec3( 0.52, 0.47, 0.50 ), vec3( 1.0 ), vPale );`;
function wrap(m, key, chest, uniforms, frag) { // m: a clone of a material of look.js, with the cloth in it
  const base = Object.getPrototypeOf(m), set = (s, l) => { for (const [a, b] of l) { if (!s.includes(a)) console.warn('rags: not found: ' + a); s = s.replace(a, b); } return s; };
  m.onBeforeCompile = function (p) {
    base.onBeforeCompile.call(this, p); Object.assign(p.uniforms, uniforms);
    p.vertexShader = `#define RG_CHEST ${chest}\n` + set(p.vertexShader, [['#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + VERT_IN], ['#include <begin_vertex>', '#include <begin_vertex>\n' + HOOD], ['#include <skinbase_vertex>', TURN], ['#include <skinning_vertex>', FLY]]); if (p.vertexShader.includes('#include <beginnormal_vertex>')) p.vertexShader = p.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  if ( dot( downN, downN ) > 0.01 ) objectNormal = normalize( mix( objectNormal, downN, rgHood ) + 0.0001 );');
    if (p.vertexShader.includes('#include <shadowmap_vertex>')) p.vertexShader = p.vertexShader.replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += skSun * 0.12; // her own body gives no ragged shade on what lies on it\n#endif\n#include <shadowmap_vertex>');
    p.fragmentShader = FRAG_IN + set(p.fragmentShader, [['#include <map_fragment>', CUT + '\n' + frag]]);
  };
  m.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + key; }; return m;
}

export function createCover(K, figure, { get = bytes } = {}) {
  const w = K.w, look = K.look || w.look, P = figure.P, own = new Float32Array(WIDE * HIGH * 4), pic = new THREE.DataTexture(own, WIDE, HIGH, THREE.RGBAFormat, THREE.FloatType); pic.needsUpdate = true;
  const U = { rgHood: { value: 0 }, rgFade: { value: 1 }, rgPart: { value: new THREE.Vector2() }, rgPic: { value: pic } }, skeleton = new THREE.Skeleton([]); skeleton.boneTexture = pic; skeleton.update = () => {};
  let on = 1, hood = 1, fray = 0, mesh = null, pen = null, map = null, mat = null, geo = null, strips = [], dead = false, still = !!K.still, time = 0;

  async function load() {
    const D = await openRags(await get(URL_)), A = D.at; if (dead) return false; geo = new THREE.BufferGeometry(); const put = (n, k, unit = false) => geo.setAttribute(n, new THREE.BufferAttribute(A[n], k, unit));
    put('position', 3); put('down', 3); put('uv', 2, true); put('normal', 3, true); put('downN', 3, true); put('skinIndex', 4); put('skinWeight', 4, true); put('strip', 1); put('feather', 2, true); geo.setIndex(new THREE.BufferAttribute(A.index, 1)); geo.userData.lite = { full: A.index.length, forms: [] };
    if (typeof createImageBitmap === 'function' && D.web.length) { const b = await createImageBitmap(new Blob([D.web], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (dead) { b.close?.(); return false; } map = new THREE.Texture(b); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true; once(map); }
    // where every strip is: its middle point, and what carries it
    strips = Array.from({ length: D.strips }, () => ({ n: 0, x: 0, y: 0, z: 0, w: new Float32Array(NB), birth: 0, turn: 0 }));
    for (let i = 0; i < D.v; i++) { const s = strips[A.strip[i]]; s.n++; s.x += A.position[i * 3]; s.y += A.position[i * 3 + 1]; s.z += A.position[i * 3 + 2]; for (let j = 0; j < 4; j++) s.w[A.skinIndex[i * 4 + j]] += A.skinWeight[i * 4 + j]; }
    strips.forEach((s, i) => { s.x /= s.n; s.y /= s.n; s.z /= s.n; let a = 0; for (const x of s.w) a += x; const l = []; s.w.forEach((x, j) => { if (x / a > .02) l.push([j, x / a]); }); const b = l.reduce((q, x) => q + x[1], 0); s.on = l.map(([j, x]) => [j * 16, x / b]); s.odd = (i * .6180339 + .13) % 1; s.birth = .6 * s.odd + .4 * clamp(1.15 - s.y / 1.5); });
    [...strips].sort((a, b) => a.birth - b.birth).forEach((s, i, l) => { s.birth = (1 - LIFE) * i / (l.length - 1); }); // one after the other, from the shoulders down, not in a row
    U.rgPart.value.set(...[D.kinds[0], D.kinds[0] + D.kinds[1]]); // which strips are the wrap, and which the shawl
    mat = wrap(look.toon({ kind: 'cloth', map, side: THREE.DoubleSide, alphaTest: .5 }).clone(), 'rags', CHEST, U, PALE);
    mat.sk?.u.skTint.value.set(1.34, 1.02, .80); // warm in the shade too: poor, not cold
    const make = m => { const o = new THREE.SkinnedMesh(geo, m); o.bind(skeleton, new THREE.Matrix4()); o.bindMode = THREE.DetachedBindMode; o.frustumCulled = false; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); o.matrixAutoUpdate = false; o.raycast = () => {}; o.userData.always = true; o.visible = false; return o; };
    mesh = make(mat); mesh.name = 'poor clothes'; mesh.receiveShadow = true;
    if (look.outline && look.tier !== 'low') { const l = look.outline(mesh, .8); l.removeFromParent(); pen = make(wrap(l.material.clone(), 'rags', CHEST, U, '#include <map_fragment>\n if ( vPale > 0.0 ) diffuseColor.a = mix( diffuseColor.a, 1.0, vRg.z );')); pen.name = 'poor clothes line'; w.scene.add(pen); }
    w.scene.add(mesh); return true;
  }
  const ready = load().catch(e => { console.warn('rags', e); return false; });

  const at = [0, 0, 0], X = [0, 0, 0], Y = [0, 0, 0];
  const LEG = [12, 15], ARM = [4, 8], rest = [[.058, 1.082, -.017], [.082, .577, -.02], [.096, .108, -.024]], armR = [[.120, 1.419, -.067], [.236, 1.255, -.068], [.414, 1.111, -.035]]; // the joints of her legs and arms in the pack
  const lie = (m, b, r, side) => { const o = b * 16, x = side ? -r[0] : r[0]; return [0, 1, 2].map(a => m[o + a] * x + m[o + 4 + a] * r[1] + m[o + 8 + a] * r[2] + m[o + 12 + a]); }, mid = (a, b, k = .5) => a.map((x, i) => x + (b[i] - x) * k);
  const ball = (row, side, i, q, r) => { const o = ((HIGH - 1 - row) * WIDE + side * BALLS + i) * 4; own[o] = q[0]; own[o + 1] = q[1]; own[o + 2] = q[2]; own[o + 3] = r; };
  function limbs(m) {
    for (const side of [0, 1]) {
      const [h, k, f] = rest.map((r, j) => lie(m, LEG[side] + j, r, side)); [mid(h, k), mid(h, k, .75), k, mid(k, f)].forEach((q, i) => ball(0, side, i, q, .088)); ball(0, side, 4, h, 0); ball(0, side, 5, h, 0);
      const [s, e, w_] = armR.map((r, j) => lie(m, ARM[side] + j, r, side)); [mid(s, e, .12), mid(s, e, .55), e, mid(e, w_, .3), mid(e, w_, .6), mid(e, w_, .85)].forEach((q, i) => ball(1, side, i, q, [.108, .092, .078, .075, .082, .082][i]));
    }
  }
  // What would stick out of the wool lies under it as long as it is there: a few locks at the sides, and a boot in a big step (that one goes through her own
  // dress too). It is her own row of numbers for this picture only; her hair and her legs stay what they are.
  const TUCK = [[24, .76], [25, .68], [26, .72]], AHEAD = -.05, BEHIND = -.12; let mine = NaN;
  function tuck(row, k) {
    if (row[24 * 16] === mine) return; for (const [b, s] of TUCK) { const o = b * 16, q = 1 - (1 - s) * k; row[o] *= q; row[o + 1] *= q; row[o + 2] *= q; } mine = row[24 * 16];
    const fx = row[8], fz = row[10], l = hypot(fx, fz) || 1, at = (o, r, x, a) => row[o + a] * x + row[o + 4 + a] * r[1] + row[o + 8 + a] * r[2] + row[o + 12 + a], hx = at(0, rest[0], 0, 0), hy = at(0, rest[0], 0, 1), hz = at(0, rest[0], 0, 2);
    LEG.forEach((b, side) => { const f = (b + 2) * 16, x = (side ? -1 : 1) * rest[2][0], r = rest[2], y = at(f, r, x, 1); if (hy - y < .5) return; // who sits keeps her feet
      const d = ((at(f, r, x, 0) - hx) * fx + (at(f, r, x, 2) - hz) * fz) / l, over = (d - clamp(d, BEHIND, AHEAD)) * k; for (const [o, q] of [[f, 1], [f - 16, .8], [f - 32, .3]]) { row[o + 12] -= fx / l * over * q; row[o + 14] -= fz / l * over * q; } });
  }
  function carry(s, m) { at[0] = at[1] = at[2] = 0; for (const [o, k] of s.on) for (let j = 0; j < 3; j++) at[j] += (m[o + j] * s.x + m[o + 4 + j] * s.y + m[o + 8 + j] * s.z + m[o + 12 + j]) * k; }
  function feathers(m) { // all of it follows from k alone, so a film can go back and forth
    const hx = m[HIPS * 16 + 12] + m[HIPS * 16 + 4] * 1.13, hz = m[HIPS * 16 + 14] + m[HIPS * 16 + 6] * 1.13;
    strips.forEach((s, i) => {
      const o = FROM + i * 16, a = clamp((fray - s.birth) / LIFE); own[o + 3] = a; if (a <= 0) return; carry(s, m);
      const dx = at[0] - hx, dz = at[2] - hz, r0 = max(.12, hypot(dx, dz)), g = Math.atan2(dx, dz), up = a * a, turn = g + up * (1.9 + .8 * s.odd), r = r0 + .10 * soft(a * 4) + up * (.75 + .5 * s.odd), sway = still ? 0 : sin(a * 9 + s.odd * 6.3) * .06 * a;
      own[o] = hx + sin(turn) * r + sway; own[o + 1] = at[1] + .05 * soft(a * 3) + up * (1.5 + 1.5 * s.odd) + .10 * sin(a * 7 + s.odd * 9) * a; own[o + 2] = hz + cos(turn) * r;
      const tip = .35 + sin(a * 8 + s.odd * 20) * .55, spin = turn + PI / 2 + a * 2.2 * (s.odd - .3), c = cos(tip); Y[0] = sin(spin) * c; Y[1] = sin(tip); Y[2] = cos(spin) * c; // along the feather
      const q = s.odd * 6 + a * 3; X[0] = cos(spin); X[1] = 0; X[2] = -sin(spin); const nx = Y[1] * X[2], ny = Y[2] * X[0] - Y[0] * X[2], nz = -Y[1] * X[0], cq = cos(q * .5), sq = sin(q * .5); // across
      const small = 1 - soft((a - .72) / .28), long = (.30 + .10 * s.odd) * small + 1e-4; own[o + 4] = X[0] * cq + nx * sq; own[o + 5] = X[1] * cq + ny * sq; own[o + 6] = X[2] * cq + nz * sq; own[o + 7] = long * .17; own[o + 8] = Y[0]; own[o + 9] = Y[1]; own[o + 10] = Y[2]; own[o + 11] = long;
    });
  }
  return {
    ready, get calls() { return (mesh?.visible ? 1 : 0) + (pen?.visible ? 1 : 0); }, get tris() { return this.calls * (geo ? geo.index.count / 3 : 0); }, get mesh() { return mesh; }, get strips() { return strips.length; },
    shown(k) { on = clamp(+k || 0); return this; }, hood(k) { hood = clamp(+k || 0); return this; }, fray(k) { fray = clamp(+k || 0); return this; },
    update(dt = 0) {
      if (!mesh || dead) return; time += dt; const row = P.row?.(), f = row ? on * row[DATA + 3] : 0, see = f > .015 && fray < 1 && (P.on ?? true) && P.seen !== false; mesh.visible = see; if (pen) pen.visible = see && f > .99 && fray < .6 && (P.d ?? 0) < 7; if (!see) return;
      tuck(row, f * (1 - soft(fray * 3))); own.set(row.subarray(0, NB * 16)); U.rgHood.value = soft(1 - hood); U.rgFade.value = f; limbs(own); feathers(own); pic.needsUpdate = true;
    },
    dispose() { if (dead) return; dead = true; for (const o of [mesh, pen]) o?.removeFromParent(); geo?.dispose(); mat?.dispose(); pen?.material.dispose(); map?.dispose(); pic.dispose(); mesh = pen = null; },
  };
}
