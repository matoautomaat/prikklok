// WOLKENTUIN, the palace of ice: the ice itself. It is the painted light of the whole game (look.toon) with three things more: it grows, it is lit from inside, it melts.
//   const I = createIce(look)   I.solid (closed shapes)  I.sheet (seen from both sides)   I.u: uT seconds of the song (999 = finished), uLit how high the lights are on (m), uMelt 0..1, uOpen the great lotus 0..1
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';

export const GROWTH = `
  float gk = clamp( ( uT - aBirth.x ) / aBirth.y, 0., 1. );
  float gs = 1. - pow( 1. - gk, 3. ); gs += .06 * sin( gk * 3.14159 ) * ( 1. - gk );
  float gb = min( gk / .38, 1. ), gu = 1. - pow( 1. - gb, 4. ); gu += .09 * sin( clamp( ( gk - .38 ) / .62, 0., 1. ) * 9.4 ) * ( 1. - gk ); // up in half a second, over the top, settles
  transformed = mix( aAnchor, transformed, aBirth.z > .5 ? gu : gs );
  { vec2 o = position.xz - vec2( 0., -1.5 ); transformed.xz += o / max( .3, length( o ) ) * aFx.z * uOpen * 1.5 * gs; transformed.y -= aFx.z * uOpen * .35 * gs; } // the petals of the great lamp
  if ( uMelt > 0. ) { float top = 46. * ( 1. - uMelt ), over = max( 0., transformed.y - top ); transformed.y = min( transformed.y, top + over * .12 * ( 1. - uMelt ) ); transformed.y *= 1. - smoothstep( .8, 1., uMelt ); transformed.xz *= 1. + .02 * sin( position.y * 3. + position.x ) * smoothstep( 6., 0., top - position.y ); }
  vEdge = aBirth.x < -100. ? 0. : smoothstep( .1, .25, gk ) * ( 1. - smoothstep( 0., .6, uT - aBirth.x - aBirth.y * .7 ) ); vGlow = aFx.x; vY = position.y;`;

export function createIce(look) {
  const u = { uT: { value: 999 }, uLit: { value: 0 }, uMelt: { value: 0 }, uOpen: { value: 0 } };
  const make = (side, tag) => {
    const base = look.toon({ vertexColors: true, kind: 'plain', gloss: 1.4, side }), m = base.clone(); m.name = 'snow ice'; // a clone of its own: nobody else's plain things grow
    m.onBeforeCompile = function (s, r) {
      base.onBeforeCompile.call(this, s, r); Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aAnchor, aBirth; attribute vec4 aFx; uniform float uT, uMelt, uOpen; varying float vEdge, vGlow, vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + GROWTH);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit; varying float vEdge, vGlow, vY;').replace('#include <premultiplied_alpha_fragment>', `
        gl_FragColor.rgb += vec3( .30, .62, .85 ) * vEdge * .3; // where it is growing it shines
        gl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 1., .78, .42 ), vGlow * smoothstep( 0., 2.5, uLit - vY ) * .85 );
        #include <premultiplied_alpha_fragment>`);
    };
    m.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + '|ice' + tag; }; return m;
  };
  const solid = make(THREE.FrontSide, 's'), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  return { u, solid, depth, dispose() { solid.dispose(); depth.dispose(); } };
}
