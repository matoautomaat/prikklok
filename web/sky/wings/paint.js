// PRINCESS WINGS: the paint. The light of the whole game (look.toon) with something of its own on it: deep clear ice with a white edge, barbs that lie slanting, light that
// runs from the quill to the tip, a glow while they grow and a little blue of their own at night. One material for everybody; what differs stands in the instances:
//   aWing [seed, kind 0 long .. 1 small, glow, where on the wing 0..1]    aTint [r, g, b] the cloth of who wears them, of which a little shows
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
const MARKS = ['br = 0.0;', 'vec3 outgoingLight = skFog( col, skW );'], NOISE = `float wgH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float wgN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( wgH( i ), wgH( i + vec2( 1., 0. ) ), f.x ), mix( wgH( i + vec2( 0., 1. ) ), wgH( i + 1. ), f.x ), f.y ); }`;
const INK = {
  ice: [`
  float wgA = abs( vWgU.x ), wgS = vWing.x * 7.; if ( distance( cameraPosition, skW ) < .55 + .5 * wgH( gl_FragCoord.xy ) ) discard; // never a wall of ice before the lens
  float wgBar = vWgU.y * 22. - wgA * 7. + wgS + 1.4 * wgN( vec2( vWgU.y * 6. + wgS, wgA * 2. ) ), wgF = fwidth( wgBar ), wgLine = abs( fract( wgBar ) - .5 ) * 2., wgOne = wgH( vec2( floor( wgBar ), sign( vWgU.x ) + wgS ) );
  float wgBarb = mix( smoothstep( .1, 1., wgLine ) * ( .25 + .9 * wgOne ), .42, smoothstep( .3, .9, wgF ) ), wgQuill = smoothstep( .13, .03, wgA ) * smoothstep( 1., .8, vWgU.y ), wgRim = smoothstep( .50, 1., wgA ), wgTip = smoothstep( .62, 1., vWgU.y );
  float wgDeep = wgN( vec2( vWgU.y * 3.2 + wgS, vWgU.x * 1.3 ) ); float wgRoot = smoothstep( .42, .0, vWgU.y ), wgEnd = smoothstep( .45, 1., vWgU.y );
  vec3 wgIn = mix( vec3( .05, .25, .52 ), vec3( .34, .70, .92 ), clamp( wgDeep * .75 + wgBarb * .45 + vWing.y * .35 - .1, 0., 1. ) );
  alb = mix( wgIn, vec3( .88, .96, 1. ), clamp( wgRim * .9 + wgQuill * .9 + wgEnd * .55 + wgRoot * .35 + vWing.y * .34 + wgBarb * .14, 0., 1. ) ); alb = mix( alb, alb * ( .45 + 1.1 * vTint ), .30 );`, `
  { float day = dot( skSunCol, vec3( .3, .5, .2 ) ), run = .5 + .5 * sin( vWgU.y * 3.6 + vWing.w * 7. - skTime * 1.8 + wgS ); run *= run; run *= run * run;
    col += vec3( .10, .28, .46 ) * day * ( 1. - lit ) * ( .55 + .6 * wgRim ); // the sun goes through it: its shade is blue light
    col += vec3( .55, .80, .95 ) * pow( 1. - nv, 3. ) * ( .30 + .4 * day ) + vec3( .30, .52, .70 ) * wgRim * .22;
    col += mix( vec3( .22, .58, .95 ), vec3( .75, .90, 1. ), wgQuill ) * run * ( .16 + .50 * wgBarb + .6 * wgQuill ) * mix( .42, .75, skNight ); // light runs up in it
    col += ( vec3( .04, .13, .25 ) + vec3( .16, .34, .48 ) * ( wgRim + wgQuill ) ) * skNight; // at night it has some of its own
    float spark = wgH( floor( vec2( vWgU.x * 5. + wgS * 13., vWgU.y * 26. ) ) ); col += vec3( .9, 1., 1.1 ) * step( .972, spark ) * pow( max( 0., sin( skTime * 2.3 + spark * 900. ) ), 8. ) * .8;
    col += vec3( .45, .85, 1.15 ) * vWing.z * ( .35 + .9 * wgQuill + .6 * wgRim );
    diffuseColor.a *= clamp( .64 + .5 * wgRim + .5 * wgQuill + .22 * wgBarb + .30 * wgRoot + .22 * vWing.y + .5 * vWing.z + .25 * pow( 1. - nv, 2. ), 0., 1. ); }`],
};
export function createPaint(look, kind) {
  const base = look.toon({ kind: 'plain', gloss: 2.2, rim: .8, side: THREE.DoubleSide, transparent: true }), m = base.clone(), [before, after] = INK[kind] || INK.ice; m.name = 'wings ' + kind;
  m.onBeforeCompile = function (s, r) {
    base.onBeforeCompile.call(this, s, r); const put = (k, from, to) => { if (!s[k].includes(from)) throw new Error('wings: look.js changed at ' + from); s[k] = s[k].replace(from, to); };
    put('vertexShader', '#include <common>', '#include <common>\nattribute vec4 aWing; attribute vec3 aTint; varying vec4 vWing; varying vec3 vTint; varying vec2 vWgU;'); put('vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\n vWing = aWing; vTint = aTint; vWgU = uv;');
    put('fragmentShader', '#include <common>', '#include <common>\nvarying vec4 vWing; varying vec3 vTint; varying vec2 vWgU;\n' + NOISE); put('fragmentShader', MARKS[0], MARKS[0] + before); put('fragmentShader', MARKS[1], after + '\n' + MARKS[1]);
  };
  m.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + 'wings' + kind; }; return m;
}
