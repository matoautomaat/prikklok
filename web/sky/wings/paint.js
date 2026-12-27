// PRINCESS WINGS: the paint. The picture of a pair (art/sky/wings.py: above the colour, below it how much it glows, how solid it is, how much it glitters) in the light of the
// whole game (look.toon), as a thin bright film: the sun goes through it, its edge has light of its own, colours slide over it as you turn, and the gems wink. One for everybody who wears that pair.
//   aGlow: how much they light up at this place, while they open (0..1.5)
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
const MARKS = ['br = 0.0;', 'vec3 outgoingLight = skFog( col, skW );'], LOADER = new THREE.TextureLoader();
const HEAD = `uniform sampler2D wgPic; uniform float wgIn; varying vec2 vWgU; varying float vWgG; float wgH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }\n`;
const BEFORE = `
  if ( distance( cameraPosition, skW ) < .50 + .5 * wgH( gl_FragCoord.xy ) ) discard; // never a wall before the lens
  vec3 wgM = texture2D( wgPic, vWgU - vec2( 0., .5 ) ).rgb; if ( wgM.g * wgIn < .012 ) discard; vec3 wgC = texture2D( wgPic, vWgU ).rgb; wgC *= wgC * ( .28 * wgC + .72 ); alb = wgC;`;
const AFTER = `
  { float day = dot( skSunCol, vec3( .3, .5, .2 ) ), night = skNight, turn = dot( N, E ) * 2.6 + vWgU.y * 5. + vWgU.x * 3.; if ( ! gl_FrontFacing ) turn = - turn;
    col = mix( col, wgC * ( .22 + .60 * day ), .70 ); // light goes through it: no dark side
    col += wgC * ( wgM.r * mix( .16, .62, night ) + .35 * night ); // at night the sheet gives light of its own
    vec3 slide = .5 + .5 * cos( 6.2832 * ( turn * .42 + vec3( .0, .33, .67 ) ) ); float band = pow( .5 + .5 * sin( turn * 2.2 ), 3. ); col += ( slide * .07 + band * vec3( .10, .09, .11 ) ) * ( 1. - .6 * wgM.r ) * ( .30 + .70 * day ); // mother of pearl, it moves as you turn
    vec2 cq = vWgU * 300., cell = floor( cq ); wgM.b *= mix( 1.7 * smoothstep( .5, .12, length( cq - cell - .5 ) ), 1., smoothstep( .25, .8, max( fwidth( cq.x ), fwidth( cq.y ) ) ) ); /* round when you are near, as it was further off */ float seed = wgH( cell ), wink = pow( max( 0., sin( skTime * ( 1.2 + 1.8 * seed ) + seed * 60. + turn * 2. ) ), 14. ); col += vec3( 1.0, .98, .94 ) * wgM.b * ( .10 + 1.5 * wink );
    float run = pow( .5 + .5 * sin( skTime * 1.3 - ( vWgU.x + vWgU.y ) * 9. ), 10. ); col += wgC * run * wgM.r * .35; // a light walks along the edge
    col += ( wgC * 1.2 + .25 ) * vWgG * ( .25 + wgM.r );
    diffuseColor.a = clamp( ( 1. - pow( 1. - min( wgM.g, 1. ), 1.32 ) ) * wgIn * ( 1. + .5 * vWgG ), 0., 1. ); }`;
const put = (s, k, from, to) => { if (!s[k].includes(from)) throw new Error('wings: look.js changed at ' + from); s[k] = s[k].replace(from, to); };
export function createPaint(look, id, bare = false) { // bare: in a test, without a page
  const base = look.toon({ kind: 'plain', gloss: 1.2, rim: .5, side: THREE.DoubleSide, transparent: true }), m = base.clone(), U = { wgPic: { value: null }, wgIn: { value: 0 } }; m.name = 'wings ' + id; m.depthWrite = false; let gone = false;
  m.onBeforeCompile = function (s, r) {
    base.onBeforeCompile.call(this, s, r); Object.assign(s.uniforms, U); put(s, 'vertexShader', '#include <common>', '#include <common>\nattribute float aGlow; varying vec2 vWgU; varying float vWgG;'); put(s, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\n vWgU = uv; vWgG = aGlow;');
    put(s, 'fragmentShader', '#include <common>', '#include <common>\n' + HEAD); put(s, 'fragmentShader', MARKS[0], MARKS[0] + BEFORE); put(s, 'fragmentShader', MARKS[1], AFTER + '\n' + MARKS[1]);
  };
  m.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + 'fairy'; };
  const shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); shade.onBeforeCompile = s => { Object.assign(s.uniforms, U); put(s, 'vertexShader', '#include <common>', '#include <common>\nvarying vec2 vWgU;'); put(s, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\n vWgU = uv;'); put(s, 'fragmentShader', '#include <common>', '#include <common>\nuniform sampler2D wgPic; varying vec2 vWgU;'); put(s, 'fragmentShader', '#include <alphatest_fragment>', '#include <alphatest_fragment>\n if ( texture2D( wgPic, vWgU - vec2( 0., .5 ) ).g < .6 ) discard;'); }; shade.customProgramCacheKey = () => 'fairyshade';
  const ready = bare ? Promise.resolve() : LOADER.loadAsync(new URL(`../assets/wings/${id}.webp`, import.meta.url).href).then(t => { if (gone) { t.dispose(); return; } t.anisotropy = look.tier === 'low' ? 2 : 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; U.wgPic.value = t; U.wgIn.value = 1; });
  return { m, shade, ready, dispose() { gone = true; U.wgPic.value?.dispose(); m.dispose(); shade.dispose(); } };
}
