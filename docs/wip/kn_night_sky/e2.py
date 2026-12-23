import re
p='/home/user/prikklok-kin/web/sky/stars.js'; s=open(p).read()
s=s.replace("  return { pos: new Float32Array(pos), a: new Float32Array(a) };","  const n1 = a.length / 4, by = Array.from({ length: n1 }, (_, i) => i).sort((i, j) => a[j * 4] - a[i * 4]); by.forEach((i, k) => { a[i * 4 + 1] = (k / n1) ** 0.42; }); // the brightest comes first, then more and more\n  return { pos: new Float32Array(pos), a: new Float32Array(a) };")
open(p,'w').write(s)

p='/home/user/prikklok-kin/web/sky/look.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1, a[:90]
    assert n==0 or s.count(a)==n, (s.count(a), a[:90])
    s=s.replace(a,b)
# header
rep("//   Own shaders: put `glsl.pars`","//   Dark: U.dark 0..1 = how dark it is here and now (the hour, the isle of the moon), U.eve 0..1 = the lamps count. lamps(list) and glows(list) = what gives\n//   light: { x, y, z, power, lit, r, color }; torch(x, y, z, power) = the lantern in your hand. All of it is one small map and one lamp in the shader, no real lights.\n//   Own shaders: put `glsl.pars`")
rep("import { bytes, picture as fetchPicture, once, sheet, squeeze } from './fetch.js';","import { bytes, picture as fetchPicture, once, sheet, squeeze } from './fetch.js';\nimport { createStars, moonSun, RIVER } from './stars.js';")
# moon isle
i=s.index("  moon: { sun: '#D2E0FF', pow: 0.90"); j=s.index("\n",i)
s=s[:i]+"  moon: { sun: '#A6BDF2', pow: 0.40, shade: '#222F60', deep: 0.66, up: '#2F4380', down: '#1C2A38', rim: '#A9C2FA', top: '#03071A', mid: '#0B1838', low: '#243C6C', fog: '#14224A', glow: '#4C6498', near: 24, far: 430, cl: '#4A5C8A', cm: '#22305A', cs: '#0D1532', ce: '#8CA4D8', sl: '#46609A', ss: '#14224A', rays: 0.4, stars: 1, moon: 1, lamp: 1.2, disc: 0, wind: 0.6, dark: 1 },"+s[j:]
rep("rays: 1.35, stars: 0.35, lamp: 1.15, disc: 0.2 },","rays: 1.35, stars: 0, lamp: 1.15, disc: 0.2, dark: 0.22 },")
# hours
i=s.index("// ... of the hours of a day, 0..1"); j=s.index("HOURS[HOURS.length - 2][1] = "); j=s.index("\n",j)+1
hours='''// ... of the hours of a day, 0..1 (rules/clock.js): morning till 0.29, noon till 0.54, dusk till 0.75, then night. In the morning the light is long and
// fresh, at noon it stands high. At dusk the colours go: first gold, then red, then the blue hour with the first star, and then it is really dark ...
const NIGHT = { sun: '#93AAEA', pow: 0.36, shade: '#1D2857', deep: 0.66, up: '#28386F', down: '#151E2E', rim: '#9AB2F2', top: '#02040C', mid: '#071028', low: '#1A2A54', fog: '#0D1734', glow: '#3E538A', near: 26, far: 470, cl: '#3A4972', cm: '#1A2546', cs: '#0A1026', ce: '#7C92C8', sl: '#3D5180', ss: '#101B3A', rays: 0.25, stars: 1, moon: 1, lamp: 1.25, disc: 0, dark: 1 };
const HOURS = [
  [0.00, { sun: '#FFC9A2', pow: 0.98, shade: '#7F82CC', deep: 0.70, up: '#98A0E6', down: '#B8938A', rim: '#FFDCB8', top: '#355CB4', mid: '#A698D2', low: '#FFC79C', fog: '#C9B2CC', glow: '#FFC592', near: 32, far: 540, cl: '#FFD8BC', cm: '#CFA8C6', cs: '#6C6CB0', ce: '#FFE2B4', sl: '#F6D0C0', ss: '#9A90C4', rays: 1.0, stars: 0, lamp: 0.6, dark: 0.10 }],
  [0.05, { sun: '#FFDDA8', pow: 1.17, shade: '#8890DC', deep: 0.70, up: '#A6BEFA', down: '#C4BC88', rim: '#FFEFCB', top: '#2F79D2', mid: '#7FBDEE', low: '#FFE4BE', fog: '#D8E0EA', glow: '#FFDDA2', near: 42, far: 640, cl: '#FFF6E2', cm: '#DCDDF2', cs: '#95A2DA', ce: '#FFE4B4', sl: '#FFF2DE', ss: '#B4C0E6', rays: 1.15 }],
  [0.15, { sun: '#FFECC8', pow: 1.19, shade: '#8A9BE2', deep: 0.70, up: '#A8CAFF', down: '#B7CB8E', rim: '#FFF5DC', top: '#2275D6', mid: '#69B6F0', low: '#EFEBDA', fog: '#CBE2F4', glow: '#FFE9C0', near: 46, far: 680, cl: '#FFFCF2', cm: '#D3E3F8', cs: '#8FA6DE', ce: '#FFEDCA', sl: '#FFFAF2', ss: '#A9C0EA', rays: 0.85 }],
  [0.28, MOODS[1]], [0.41, MOODS[2]], [0.53, MOODS[1]], [0.605, { ...MOODS[5], stars: 0, lamp: 0.5 }],
  [0.665, { ...MOODS[3], pow: 0.92, top: '#262F70', mid: '#7560A6', stars: 0, lamp: 0.85, dark: 0.12 }],
  [0.712, { sun: '#D68C86', pow: 0.56, shade: '#474A92', deep: 0.66, up: '#4E569C', down: '#4E3A52', rim: '#FFA88C', top: '#10184A', mid: '#3C3C7C', low: '#D97E66', fog: '#52487C', glow: '#F4936A', near: 30, far: 500, cl: '#C98284', cm: '#5E4E88', cs: '#262B60', ce: '#FFC096', sl: '#98708E', ss: '#383B74', rays: 0.45, stars: 0.16, moon: 0.12, lamp: 1.0, disc: 0.4, dark: 0.42 }],
  [0.755, { sun: '#8292DC', pow: 0.42, shade: '#28367A', deep: 0.66, up: '#35468C', down: '#1F273E', rim: '#A4B6F0', top: '#060C28', mid: '#142352', low: '#46508A', fog: '#1C2856', glow: '#645E94', near: 28, far: 480, cl: '#525E90', cm: '#2A3564', cs: '#11193C', ce: '#949ED0', sl: '#4E5F94', ss: '#1A2650', rays: 0.3, stars: 0.62, moon: 0.66, lamp: 1.2, disc: 0, dark: 0.78 }],
  [0.81, NIGHT], [0.925, NIGHT],
  [0.968, { sun: '#A8A2DC', pow: 0.52, shade: '#3E4A8C', deep: 0.68, up: '#5866AC', down: '#443E58', rim: '#D0C0F0', top: '#0E1A4C', mid: '#434C90', low: '#CC98A6', fog: '#565A90', glow: '#E2A8A2', near: 30, far: 500, cl: '#A890AE', cm: '#5C5C98', cs: '#232C62', ce: '#EAC4C0', sl: '#8C82B0', ss: '#39447C', rays: 0.4, stars: 0.22, moon: 0.4, lamp: 1.0, disc: 0, dark: 0.46 }],
  [1.00, null]];
HOURS[HOURS.length - 1][1] = HOURS[0][1];
'''
s=s[:i]+hours+s[j:]
rep("const PLUS = { stars: 0, expo: 1, moon: 0, disc: 1, wind: 1 };","const PLUS = { stars: 0, expo: 1, moon: 0, disc: 1, wind: 1, dark: 0 };")
rep("m.lamp ??= 0.26 + 0.9 * (m.stars || 0); }","m.lamp ??= 0.26 + 0.9 * (m.stars || 0); }\n// What the night does with a light of the day: every colour goes down as much as that of a clear day does. So a golden isle has a golden night, a dark one\nconst DIM = Object.fromEntries(HUES.map(q => { const a = NIGHT[q], b = AREA.clear[q]; return [q, new Color(a.r / b.r, a.g / b.g, a.b / b.b)]; })), DIMPOW = NIGHT.pow / AREA.clear.pow;\nfunction nightly(m, k) { if (k <= 0) return m; for (const q of HUES) { const d = DIM[q]; m[q].r *= mix(1, d.r, k); m[q].g *= mix(1, d.g, k); m[q].b *= mix(1, d.b, k); } m.pow *= mix(1, DIMPOW, k); return m; }")
# PARS
rep("uniform vec4 skFogN; uniform float skTime;\n","uniform vec4 skFogN; uniform float skTime, skNight;\n")
rep("uniform sampler2D skBrush; uniform vec4 skLamps[ 3 ];\n","uniform sampler2D skBrush, skGlows; uniform vec4 skLamps[ 3 ], skMine, skGlowBox; uniform float skEve;\n")
rep("dot( shade, vec3( 0.3, 0.5, 0.2 ) ), 0.60 ) * 1.34 + vec3( 0.05, 0.02, 0.02 );","dot( shade, vec3( 0.3, 0.5, 0.2 ) ), 0.60 ) * 1.34 + vec3( 0.05, 0.02, 0.02 ) * ( 1.0 - 0.85 * skNight );")
a=s.index("  #ifndef SK_LOW // the warm light of the nearest lanterns"); b=s.index("  col += alb * skP.w + totalEmissiveRadiance;",a); e=b+len("  col += alb * skP.w + totalEmissiveRadiance;")
s=s[:a]+'''  if ( skNight > 0.004 ) { float l = dot( col, vec3( 0.24, 0.58, 0.18 ) ); col = mix( col, l * vec3( 0.74, 0.94, 1.36 ), skNight * 0.58 ); } // in the dark the colours go
  #ifndef SK_LOW // the warm light of the nearest lanterns
  for ( int i = 0; i < 3; i ++ ) { vec3 d = skLamps[ i ].xyz - skW; float q = dot( d, d ), a = skLamps[ i ].w / ( 1.0 + q * 0.55 ) * smoothstep( 90.0, 20.0, q ); col += alb * vec3( 1.0, 0.56, 0.22 ) * a * ( 0.45 + 0.55 * max( dot( N, d * inversesqrt( q + 0.01 ) ), 0.0 ) ); }
  #endif
  if ( skEve > 0.004 ) { // every other light in the world, from one small map (look.js, glows): round, soft, only near its own height
    vec4 g = texture2D( skGlows, ( skW.xz - skGlowBox.xy ) * skGlowBox.zw ); float up2 = skW.y - g.a * 96.0 + 40.0; col += alb * g.rgb * g.rgb * 2.4 * skEve * smoothstep( 7.0, 2.2, abs( up2 - 0.8 ) ) * ( 0.72 + 0.28 * N.y );
    vec3 d = skMine.xyz - skW; float q = length( d ), a = smoothstep( 6.6, 0.0, q ); a *= a * skMine.w; col += alb * vec3( 1.0, 0.60, 0.27 ) * a * ( 0.42 + 0.58 * max( dot( N, d / max( q, 0.05 ) ), 0.0 ) ); } // and the lantern in your hand: a round of six metres
  col += alb * skP.w * mix( 1.0, smoothstep( 0.06, 0.55, skP.w ) * 1.2, skNight ) + totalEmissiveRadiance; // what only shines a little to be seen by day is dark at night; paper with a flame behind it is not'''+s[e:]
# lines
rep("clamp( l * 1.6, 0.0, 1.0 ) ), skW ); }","clamp( l * 1.6, 0.0, 1.0 ) ) * ( 1.0 - 0.86 * skNight ), skW ); }")
# sky air
rep("moonPic: { value: moon }, moon: U.moon, moonAt: U.moonAt, sunny: U.sunny },","moonPic: { value: moon }, moon: U.moon, moonAt: U.moonAt, moonSun: U.moonSun, sunny: U.sunny, spin: U.spin },")
rep("uniform sampler2D wisps, brush, moonPic; uniform vec3 moonAt; uniform float stars, skTime, open, moon, sunny; varying vec3 d;","uniform sampler2D wisps, brush, moonPic; uniform vec3 moonAt, moonSun; uniform float stars, skTime, open, moon, sunny, spin; varying vec3 d;")
rep("return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }\n","return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }${RIVER}\n")
rep("c = mix( c, mix( cLit, vec3( 1.0 ), 0.2 ), w * 0.46 );","c = mix( c, mix( cLit, vec3( 1.0 ), 0.2 * ( 1.0 - stars ) ), w * 0.46 * ( 1.0 - 0.72 * stars ) );")
a=s.index("        if ( stars > 0.01 ) { vec3 q = n * 95.0"); b=s.index("          float turn = floor( skTime / 13.0 )",a)
s=s[:a]+'''        if ( stars > 0.01 ) { float cs = cos( spin ), sn = sin( spin ), hush = 1.0 - moon * moonSun.y * 0.55 * smoothstep( 0.35, 1.0, dot( n, moonAt ) ); // the stars themselves are points (stars.js); here is the river they lie in
          c += skRiver( vec3( n.x * cs + n.z * sn, n.y, n.z * cs - n.x * sn ), n.y ) * smoothstep( 0.45, 1.0, stars ) * hush;
'''+s[b:]
rep("float turn = floor( skTime / 13.0 ), q1 = fract( skTime / 13.0 ) * 13.0; if ( stars > 0.6 && q1 < 1.1 )","float turn = floor( skTime / 19.0 ), q1 = fract( skTime / 19.0 ) * 19.0; if ( stars > 0.6 && q1 < 1.1 )")
rep("p0 = normalize( vec3( sin( a ), 0.75 + 0.4 * hash( vec3( turn, 5.0, 1.0 ) ), cos( a ) ) )","p0 = normalize( vec3( sin( a ), 0.42 + 0.4 * hash( vec3( turn, 5.0, 1.0 ) ), cos( a ) ) )")
a=s.index("          c += vec3( 0.55, 0.66, 0.95 ) * moon * ("); b=s.index("smoothstep( 1.0, 0.985, l ) * moon ); }",a)+len("smoothstep( 1.0, 0.985, l ) * moon ); }")
s=s[:a]+'''          float full = 0.25 + 0.75 * moonSun.y; c += vec3( 0.55, 0.66, 0.95 ) * moon * full * ( exp( - max( l - 1.0, 0.0 ) * 2.2 ) * 0.30 + exp( - max( l - 1.0, 0.0 ) * 0.55 ) * 0.10 );
          float lit = l < 1.0 ? smoothstep( -0.06, 0.16, dot( vec3( - q.x, 0.0, sqrt( max( 0.0, 1.0 - l * l ) ) ), vec3( moonSun.x, 0.0, moonSun.z ) ) ) : 0.0; // the moon as it is tonight, and a little earthlight on the rest
          c = mix( c, textureLod( moonPic, clamp( q * 0.485 + 0.5, 0.0, 1.0 ), 0.0 ).rgb * vec3( 1.04, 1.03, 0.98 ) * ( 0.80 + 0.26 * sqrt( max( 0.0, 1.0 - l * l * 0.9 ) ) ) * mix( vec3( 0.030, 0.040, 0.070 ), vec3( 1.0 ), lit ), smoothstep( 1.0, 0.985, l ) * moon ); }'''+s[b:]
# high clouds thin out for the stars
rep("cC: HIGH.flatMap(([k]) => rect(CLOUD[k])) }, { uniforms: { map: { value: clouds } },","cC: HIGH.flatMap(([k]) => rect(CLOUD[k])) }, { uniforms: { map: { value: clouds }, stars: U.stars },")
rep("k.x, pow( max( dot( normalize( d ), disc ), 0.0 ), 6.0 ), k.y ); gl_FragColor = vec4( c, t.a * pic );","k.x, pow( max( dot( normalize( d ), disc ), 0.0 ), 6.0 ), k.y ); gl_FragColor = vec4( c, t.a * pic * ( 1.0 - 0.80 * stars ) );")
rep("fragmentShader: `${CLOUDLIGHT} uniform sampler2D map; uniform vec3 disc; varying vec2 v; varying vec3 s, d; varying vec2 k;","fragmentShader: `${CLOUDLIGHT} uniform sampler2D map; uniform vec3 disc; uniform float stars; varying vec2 v; varying vec3 s, d; varying vec2 k;")
# far things
rep("vec3 day = mix( skShade * 1.5 + 0.10,","vec3 day = mix( skShade * 1.5 + 0.10 * ( 1.0 - 0.94 * skNight ),")
rep("smoothstep( 0.45, 0.75, t.r - t.b * 0.6 ) * k.z * 0.35;","smoothstep( 0.45, 0.75, t.r - t.b * 0.6 ) * k.z * 0.55;")
open(p,'w').write(s)
