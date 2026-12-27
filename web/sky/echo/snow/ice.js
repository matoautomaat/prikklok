// WOLKENTUIN, the palace of ice: the ice itself. It is the painted light of the whole game (look.toon) with four things more: it grows, it has depth, it is lit from inside, it melts.
//   const I = createIce(look)   I.solid: the one material for everything of ice   await I.ready: the painted sheet is there
//   I.u: uT seconds of the song (999 = finished), uLit how high the lights are on (m), uMelt 0..1, uOpen the great lotus 0..1
// What a corner says about itself (shapes.js, m.fx(glow, deep, kind)): glow 0..1 honey light behind it; deep 0 a thin light edge .. 1 metres of blue ice;
// kind 'ice' clear with frost here and there, 'frost' white fern flowers, 'feather' rows of feathers (roofs), 'lattice' cracked ice and plum blossom before a lamp.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { picture } from '../../fetch.js';

export const GROWTH = `
  float gk = clamp( ( uT - aBirth.x ) / aBirth.y, 0., 1. );
  float gs = 1. - pow( 1. - gk, 3. ); gs += .06 * sin( gk * 3.14159 ) * ( 1. - gk );
  float gb = min( gk / .38, 1. ), gu = 1. - pow( 1. - gb, 4. ); gu += .09 * sin( clamp( ( gk - .38 ) / .62, 0., 1. ) * 9.4 ) * ( 1. - gk ); // up in half a second, over the top, settles
  transformed = mix( aAnchor, transformed, aBirth.z > .5 ? gu : gs );
  { vec2 o = position.xz - vec2( 0., -1.5 ); transformed.xz += o / max( .3, length( o ) ) * aFx.z * uOpen * 1.5 * gs; transformed.y -= aFx.z * uOpen * .35 * gs; } // the petals of the great lamp
  if ( uMelt > 0. ) { // from the top down: what is above the line runs down over what is still there, and at the end all of it goes into the ground
    float top = 64. - 65.5 * ( 1. - pow( 1. - uMelt, 1.9 ) ), over = max( 0., transformed.y - top ), soft_ = smoothstep( -6., .5, transformed.y - top ), low = clamp( ( top + 1. ) / 9., 0., 1. ); // the thin top goes fast, the wide foot slowly
    float run = .5 + .5 * sin( position.x * .55 + 1.3 * sin( position.z * .4 ) ) * cos( position.z * .47 ); // tongues of water, wide and round
    transformed.y = max( -.4, transformed.y - over * ( 1. - .10 * low ) - soft_ * ( .25 + run * 1.5 ) * low ); vec2 mid = abs( position.x ) > 11.2 && position.z > 2. && position.z < 10. ? vec2( sign( position.x ) * 13.5, 6. ) : vec2( 0., -2. );
    transformed.xz = mix( transformed.xz, mid, clamp( over / 26., 0., .55 ) ); vWet = max( soft_, smoothstep( 0., .06, uMelt ) * smoothstep( .35, .9, run ) * .55 ); } // wet all over from the first second
  else vWet = 0.;
  vEdge = smoothstep( .02, .15, gk ) * ( 1. - smoothstep( 0., .6, uT - aBirth.x - aBirth.y * .7 ) ); { float size = abs( aBirth.z ), r = length( position - aAnchor ) / max( .1, size ); vEdge *= mix( 1., smoothstep( .55, 1., r ), smoothstep( .8, 3., size ) ); } // a big piece shines only where it is moving on
  vFx = aFx; vY = position.y; vQ = uv;`;

// the colour of the ice before the light falls on it: q metres on its face, see: how much you look into it instead of along it
const BEFORE = `
  vec3 iT = abs( N.y ) > .75 ? vec3( 1., 0., 0. ) : normalize( vec3( N.z, 0., - N.x ) ), iB = cross( N, iT ); vec2 iS = vec2( dot( E, iT ), dot( E, iB ) ) / max( nv, .4 );
  vec4 i1 = texture2D( uIce, vQ * .125 ), i2 = texture2D( uIce, ( vQ - iS * .8 ) * .085 + .37 ); float iK = vFx.w * 3.;
  float kFrost = clamp( 1. - abs( iK - 1. ), 0., 1. ), kFeather = clamp( 1. - abs( iK - 2. ), 0., 1. ), kLattice = clamp( iK - 2., 0., 1. ), iDeep = 1. - pow( 1. - vFx.y, 3.4 ), iSee = iDeep * smoothstep( .1, .7, nv ), iRim = pow( 1. - nv, 2.5 );
  vec3 iIn = mix( vec3( .002, .040, .190 ), vec3( .012, .200, .540 ), smoothstep( .2, .8, i2.g ) * ( .55 + .45 * smoothstep( -2., 24., vY ) ) ); // the dark inside, with clouds in it
  alb *= mix( vec3( .60, .74, .98 ), vec3( 1.06, 1., 1.04 ), smoothstep( .1, .75, i2.g ) * .7 + .3 * ( 1. - nv ) + .1 );
  alb = mix( alb, vec3( .86, .94, 1. ), ( .62 * ( 1. - smoothstep( 0., .25, vFx.y ) ) + .55 * iRim ) * ( 1. - .7 * kFeather ) * ( 1. - kLattice ) ); // thin ice and the edges of thick ice are nearly white
  alb = mix( alb, iIn, iSee * .84 * ( 1. - .55 * kFeather ) );
  alb += vec3( .22, .42, .58 ) * i2.r * ( .06 + .55 * iSee ) * ( 1. - kLattice ); // cracks and bubbles that lie deeper
  alb = mix( alb, vec3( .62, .84, .95 ), clamp( i1.r * ( .08 + .20 * iDeep ) * ( 1. - kFeather ) + smoothstep( .3, .95, i1.g ) * ( .16 + .5 * kFrost ), 0., .85 ) * ( 1. - kLattice ) );
  if ( kFeather > .01 ) { float f = texture2D( uIce, vQ * .32 ).b; alb = mix( alb, mix( vec3( .035, .200, .400 ), vec3( .640, .860, .960 ), smoothstep( .08, .92, f ) ), .80 * kFeather ); }
  float iWarm = clamp( ( 1. - skSunCol.b / max( .01, skSunCol.r ) ) * 1.5 - .25, 0., 1. ) * ( 1. - skNight ), iDusk = clamp( max( max( skEve, skNight ), iWarm ), 0., 1. ); alb = mix( alb, vec3( 1., .66, .72 ) * ( .35 + dot( alb, vec3( .3, .5, .2 ) ) ), iWarm * ( .05 + .50 * ( 1. - iDeep ) ) ); // the evening lies on it
  float iBar = 0.; if ( kLattice > .01 ) { iBar = texture2D( uIce, vQ * .42 ).a; float under = texture2D( uIce, ( vQ - iS * .16 ) * .42 ).a; alb = mix( alb, mix( vec3( .030, .150, .300 ) * ( 1. - .6 * under ), vec3( .560, .800, .920 ), iBar ), kLattice ); }`;
const AFTER = `
  { float day = dot( skSunCol, vec3( .3, .5, .2 ) ), thin = 1. - iDeep; col += mix( vec3( .0, .008, .055 ), vec3( .0, .115, .240 ), smoothstep( .15, .85, i2.g ) ) * day * iSee * ( 1. - kLattice ) * ( 1. - .5 * iWarm ); // the light that went into thick ice comes out blue
    // light goes through ice: the shade is never grey, the thin edges shine
    col += vec3( .040, .110, .210 ) * day * ( 1. - lit ) * max( 1.1 * kFeather, .22 + .78 * thin ) + vec3( .62, .78, .88 ) * day * iRim * .42 * ( 1. - .5 * kFeather );
    col += vec3( 1., .36, .34 ) * day * iWarm * ( pow( 1. - nv, 2. ) * .42 + .10 * thin * lit ); col += vec3( .02, .12, .26 ) * iWarm * iSee * .5; // a pink sky along the edges, blue where you look into it
    col += ( vec3( .012, .060, .150 ) + vec3( .020, .150, .270 ) * i2.g * ( .35 + iDeep ) + vec3( .05, .17, .27 ) * i2.r * iDeep + vec3( .05, .13, .20 ) * pow( 1. - nv, 2. ) ) * skNight; // at night it keeps a little blue of its own
    float on = smoothstep( 0., 2.5, uLit - vY ), dim = mix( .72, 1.12, iDusk ), hole = mix( 1., 1. - iBar, kLattice ), a = vFx.x * on * hole, own = smoothstep( .4, .7, vFx.x );
    vec3 honey = mix( vec3( 1.05, .36, .05 ), vec3( 1.28, .70, .20 ), smoothstep( .2, 1., vFx.x ) * ( .55 + .45 * i2.g ) ); col = mix( col, honey * dim, clamp( a, 0., 1. ) * .92 * own ); // a lamp behind it
    col += honey * a * ( 1. - own ) * mix( .10, .62, iDusk ) * ( .45 + .75 * i2.g ); // or only the light of one near by
    col += honey * iBar * kLattice * on * vFx.x * .12;
    col += vec3( .16, .62, .95 ) * vEdge * .55; // where it is growing it shines
    col = mix( col, vec3( .10, .34, .50 ) * ( day + .15 ), vWet * .6 ); }`;

// o.far: the palace from far away. No sheet; it can stand there half (uShow, a fine sieve), and its lamps shine through the haze
export function createIce(look, o = {}) {
  const blank = new THREE.DataTexture(new Uint8Array(o.far ? [40, 135, 150, 128] : [40, 90, 130, 128]), 1, 1), u = { uT: { value: 999 }, uLit: { value: 0 }, uMelt: { value: 0 }, uOpen: { value: 0 }, uIce: { value: blank }, uShow: { value: 1 }, uVista: { value: 0 } }; let gone = false, tex = null; blank.needsUpdate = true;
  const base = look.toon({ vertexColors: true, kind: 'plain', gloss: 2.6 }), solid = base.clone(); solid.name = 'snow ice'; // a clone of its own: nobody else's plain things grow
  solid.onBeforeCompile = function (s, r) {
    base.onBeforeCompile.call(this, s, r); Object.assign(s.uniforms, u); const put = (from, to) => { if (!s.fragmentShader.includes(from)) throw new Error('snow ice: look.js changed at ' + from); s.fragmentShader = s.fragmentShader.replace(from, to); };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aAnchor, aBirth; attribute vec4 aFx; uniform float uT, uMelt, uOpen; varying float vEdge, vY, vWet; varying vec4 vFx; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + GROWTH);
    put('#include <common>', '#include <common>\nuniform float uLit; uniform sampler2D uIce; varying float vEdge, vY, vWet; varying vec4 vFx; varying vec2 vQ;'); put(MARKS[0], MARKS[0] + BEFORE); put(MARKS[1], AFTER + '\n' + MARKS[1] + (o.far ? FAR : ''));
    if (o.far) { put('#include <common>', '#include <common>\nuniform float uShow, uVista;'); }
  };
  solid.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + (o.far ? '|ice far' : '|ice'); };
  // four grey squares on one sheet become the four channels of one texture that repeats: one read gives everything
  const ready = (async () => { if (o.far || typeof document === 'undefined') return; const i = await picture(new URL('../../assets/snow_ice.webp', import.meta.url).href), n = 256, c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, 512, 512); const d = x.getImageData(0, 0, 512, 512).data, px = new Uint8Array(n * n * 4);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const to = ((n - 1 - a) * n + b) * 4; px[to] = d[(a * 512 + b) * 4]; px[to + 1] = d[(a * 512 + b + n) * 4]; px[to + 2] = d[((a + n) * 512 + b) * 4]; px[to + 3] = d[((a + n) * 512 + b + n) * 4]; } i.close?.(); c.width = c.height = 0; if (gone) return;
    tex = new THREE.DataTexture(px, n, n); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true; u.uIce.value = tex; blank.dispose(); })().catch(() => {}); // without the sheet it is plain ice
  return { u, solid, ready, dispose() { gone = true; solid.dispose(); tex?.dispose(); blank.dispose(); } };
}
const FAR = `
  if ( uShow < .995 && fract( 52.98 * fract( dot( floor( gl_FragCoord.xy ), vec2( .0671, .00584 ) ) ) ) > uShow ) discard;
  outgoingLight = mix( outgoingLight, col * vec3( .50, .74, 1.02 ), uVista * .62 ); // from the other end of the land it stands clear of the haze (far.js, vista)
  { float f = smoothstep( .6, .9, vFx.x ) * smoothstep( 0., 2.5, uLit - vY ); outgoingLight = mix( outgoingLight, vec3( 1.15, .66, .26 ), f * .55 ); }`;
export const meltTop = k => 64 - 65.5 * (1 - (1 - k) ** 1.9); // how high it still stands: the same as in GROWTH
export const MARKS = ['br = 0.0;', 'vec3 outgoingLight = skFog( col, skW );'];
