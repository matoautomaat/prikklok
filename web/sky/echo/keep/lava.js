// THE DEMON CASTLE: the lava. It really runs: flow.js works out a small map of the current round the stones, and the pattern is carried along that map in two
// turns that melt into each other, so it never jumps. Hot where it runs fast (yellow to white), dark skin with a net of light where it is slow. No light, no reflection.
//   const L = createLava(look, [{ x, y, z, hx, hz }], falls, { floors, springs, rivers, edge, rich })   L.mesh   L.work() a slice of the map   L.stones(P) what goes through it
//   L.update(t, me)   L.dispose()
// falls: [{ x, y, z, foot, a, wide, fade }]: lava that runs out of a spout; a: the way it looks (0 is +x, on to +z); fade: it thins out in the air.   edge: how deep it falls over the sides of the lake (0: not)
// Three things to draw: the lake with its falls is one, the plates and bubbles that drift near you the other. Three looks into a picture a point; rich: two more.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createFlow, lattice, cut, SPEED, REACH } from './flow.js';
import { rng } from '../rules/rand.js';
const { min, max, floor, hypot, sin, cos, sqrt, PI } = Math, TURN = 3.4, DRIFT = 34;

function pattern(n = 256) { // red: how far from the nearest tear in the skin; green: soft noise; blue: a finer net of tears; alpha: long strands (for the falls). All goes on at the edges
  const d = new Uint8Array(n * n * 4), R = rng(11), A = [4, 9, 23].map(q => [lattice(R, q), q]), B = [5, 17, 41].map(q => [lattice(R, q), q]), S = [[lattice(R, 24), 24, 3], [lattice(R, 48), 48, 6]], sum = (l, u, v) => l[0][0](u * l[0][1], v * l[0][1]) * .5 + l[1][0](u * l[1][1], v * l[1][1]) * .3 + l[2][0](u * l[2][1], v * l[2][1]) * .2;
  const cells = q => { const x = Float32Array.from({ length: q * q }, () => .1 + R() * .8), y = Float32Array.from({ length: q * q }, () => .1 + R() * .8); return (u, v) => { const X = floor(u), Y = floor(v); let one = 9, two = 9; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const c = ((Y + b + q) % q) * q + (X + a + q) % q, l = hypot(X + a + x[c] - u, Y + b + y[c] - v); if (l < one) { two = one; one = l; } else if (l < two) two = l; } return min(1, (two - one) * 1.3); }; }, big = cells(9), fine = cells(23);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4, u = i / n, v = j / n, a = sum(A, u, v), b = sum(B, u, v);
    d[k] = big((u * 9 + (a - .5) * 1.5 + 9) % 9, (v * 9 + (b - .5) * 1.5 + 9) % 9) * 255; d[k + 1] = max(0, min(1, (b - .5) * 1.7 + .5)) * 255; d[k + 2] = fine((u * 23 + (b - .5) * 2.6 + 23) % 23, (v * 23 + (a - .5) * 2.6 + 23) % 23) * 255;
    d[k + 3] = max(0, min(1, (S[0][0](u * 24 + (a - .5) * 2, v * 3) * .6 + S[1][0](u * 48 + (b - .5) * 3, v * 6) * .4 - .5) * 1.7 + .5)) * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const map = (d, w, h) => { const t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };

// from heat to colour: dark skin, deep red, orange, yellow, almost white. And the same air as everything else
const COLOUR = `vec3 heat( float g ) { return vec3( 0.022, 0.007, 0.010 ) + vec3( smoothstep( 0.06, 0.62, g ) * 1.04, pow( smoothstep( 0.26, 1.10, g ), 1.55 ) * 0.88, pow( smoothstep( 0.74, 1.36, g ), 1.6 ) * 0.52 ); }
vec4 air( vec3 c, vec3 d, float l ) { float f = clamp( ( l - fogN.x ) / ( fogN.y - fogN.x ), 0.0, 1.0 ); f = ( 1.0 - ( 1.0 - f ) * ( 1.0 - f ) ) * 0.94; float s = max( dot( d, sun ), 0.0 ); s *= s; s *= s; return vec4( mix( c, mix( fogCol, glow, s * 0.6 ) + vec3( 0.10, 0.018, 0.0 ) * ( 1.0 - f ), f ), 1.0 ); }`;
const LAKE = `uniform sampler2D pic, flow; uniform float time, dim; uniform vec4 fogN, area; uniform vec3 fogCol, glow, sun; varying vec3 fl; varying vec3 w;
${COLOUR}
void main() {
  vec3 d = w - cameraPosition; float l = length( d ); d /= l; vec3 c;
  if ( fl.y > 2.5 ) { // a river on a slope. fl.x: across, -1 to 1; fl.z: how many seconds this place lies behind the crater, so it runs faster where it is steep
    float e = abs( fl.x ), s = fl.z - time; vec4 p = texture2D( pic, vec2( s * 0.115, fl.x * 0.62 ) ), r = texture2D( pic, vec2( s * 0.075 + 0.3, fl.x * 0.33 + 0.4 ) );
    float n = p.g * 0.6 + r.g * 0.4, cool = 0.0, h = 0.92 - 0.62 * e * e + ( n - 0.5 ) * 0.7, run = smoothstep( 0.30, 0.55, h ), tear = 1.0 - smoothstep( 0.0, 0.24, p.r ), bank = smoothstep( 0.80, 0.93, e ) * ( 1.0 - smoothstep( 0.95, 1.0, e ) ), crust = 0.0;
    if ( fl.y < 2.99 ) { // on rock: the sides are uneven and have grown cold, and in a fall rock parts it in tongues that find each other again. This stands still while the lava runs
      float split = ( 2.95 - fl.y ) * 2.5, q = texture2D( pic, vec2( fl.z * 0.19, fl.x * 0.21 + 0.2 ) ).g, x = fl.x + 0.10 * sin( fl.z * 2.1 ) + ( q - 0.5 ) * 0.22;
      float gap = min( abs( x + 0.30 ) - 0.15 * split * ( 0.5 + q ), abs( x - 0.33 ) - 0.12 * split * ( 1.4 - q ) - 0.05 * split + 0.03 ); if ( split < 0.02 ) gap = 1.0;
      float side = max( max( e + ( q - 0.5 ) * 0.62, 0.92 - gap * 3.2 ), smoothstep( 0.62, 0.97, e ) ); if ( side > 0.94 ) discard;
      crust = smoothstep( 0.70, 0.86, side ); bank = smoothstep( 0.52, 0.70, side ) * ( 1.0 - crust ) * 0.5; h = 0.95 - 0.66 * side * side + ( n - 0.5 ) * 0.7; cool = smoothstep( 0.10, 0.62, split ); run = smoothstep( 0.30, 0.55, h ) * ( 1.0 - cool * smoothstep( 0.38, 0.62, r.r + ( n - 0.5 ) * 0.5 ) ); } // after the lip it cools: redder, with flecks of dark crust that ride along
    float torn = fl.y - 3.0; if ( torn > 0.02 && n + 0.25 * ( 1.0 - e ) < torn * 0.95 + e * torn * 0.5 ) discard; h -= torn * 0.35; // on a long way down it breaks into drops
    c = heat( mix( 0.10 + tear * 0.5, 0.36 + 0.44 * h + ( n - 0.5 ) * 0.7 + tear * 0.22 - smoothstep( 0.36, 0.75, r.r ) * 0.30 - cool * 0.22, run ) + bank * ( 0.5 - cool * 0.2 ) );
    c = mix( c, vec3( 0.030, 0.023, 0.030 ) * ( 0.6 + 0.8 * r.g ) + heat( tear * 0.42 ) * 0.5, crust );
  } else if ( fl.y > 0.5 ) { // a fall: long strands, torn into drops of light and dark on their way
    float s = texture2D( pic, vec2( fl.x * 0.16, w.y * 0.013 + time * 0.1 ) ).a, k = texture2D( pic, vec2( fl.x * 0.31 + 0.4, w.y * 0.030 + time * 0.2 ) ).a, side = fl.y < 1.5 ? 0.0 : 1.0;
    float t = s * 0.6 + k * 0.4; c = heat( fl.z * ( 0.40 + 0.50 * smoothstep( 0.32, 0.72, t ) ) + ( k - 0.5 ) * 0.25 - side * 0.20 );
  } else {
    vec4 m = texture2D( flow, ( w.xz - area.xy ) * area.zw ); vec2 v = ( m.rg - 0.5 ) * ${(SPEED * 2).toFixed(2)}; float near = m.a * ${REACH.toFixed(1)};
    float q = time * ${(1 / TURN).toFixed(4)} + sin( w.x * 0.071 + w.z * 0.043 ) * 0.35, a = fract( q ), b = fract( q + 0.5 ), k = abs( a * 2.0 - 1.0 ); vec2 st = vec2( 0.038, 0.092 ), u = w.xz * st, z = v * st * ${TURN.toFixed(1)}; // drawn out along the lake: that is how most of it runs, the current bends it further
    vec4 p = texture2D( pic, u - z * ( a - 0.5 ) ), r = texture2D( pic, u - z * ( b - 0.5 ) + vec2( 0.37, 0.61 ) ), mean = vec4( 0.36, 0.5, 0.36, 0.5 );
    p = mean + ( mix( p, r, k ) - mean ) / sqrt( k * k + ( 1.0 - k ) * ( 1.0 - k ) ); // halfway two pictures would make a grey one
#ifdef RICH
    vec4 p2 = texture2D( pic, u * 2.7 - z * 2.7 * ( a - 0.5 ) + 0.2 ), r2 = texture2D( pic, u * 2.7 - z * 2.7 * ( b - 0.5 ) + 0.7 ); p2 = mean + ( mix( p2, r2, k ) - mean ) * 1.25; p.g += ( p2.g - 0.5 ) * 0.42; p.b = min( p.b, p2.r + 0.10 );
#endif
    float far_ = min( 1.0, l * 0.010 ), h = m.b + ( p.g - 0.5 ) * 0.22, run = smoothstep( 0.36, 0.58, h ), tear = 1.0 - smoothstep( 0.0, 0.17 + far_ * 0.10, p.r ), fine = 1.0 - smoothstep( 0.0, 0.26 + far_ * 0.2, p.b );
    float bank = 1.0 - abs( h - 0.43 ) * 13.0; bank = max( bank, 0.0 );               // where a stream meets its bank it glows brightest after its middle
    float slow = 0.03 + 0.24 * smoothstep( 0.12, 0.45, h ) * p.g + tear * ( 0.16 + 0.85 * h ) * smoothstep( 0.24, 0.60, p.g + h * 0.5 ) + fine * 0.16 * p.g; // skin: dark, with a net of light
    float fast = 0.21 + 0.46 * h + ( p.g - 0.5 ) * 0.62 + tear * 0.24 + fine * 0.13 - smoothstep( 0.34, 0.75, p.r ) * 0.26; // a stream: yellow threads, and red skin that is torn apart
    float g = mix( slow, fast, run ) + bank * 0.24 * ( 0.4 + p.g );
    float rim = 1.0 - smoothstep( 0.2, 1.1 + 0.9 * p.g, near ); g += rim * rim * 0.42;   // round every stone it is torn open
    float rope = smoothstep( 0.02, 0.50, p.b ) * ( 0.55 + 0.45 * sin( p.g * 17.0 ) ); // small folded lumps, where it is cold
    c = heat( g ) + ( 1.0 - run ) * ( 1.0 - far_ * 0.7 ) * ( vec3( 0.046, 0.016, 0.014 ) * rope + vec3( 0.030, 0.006, 0.003 ) * p.g ); c *= ( 0.94 + 0.06 * sin( time * 0.6 + w.x * 0.05 ) );
  }
  gl_FragColor = air( c * dim, d, fl.y > 2.5 && fl.y < 3.001 ? min( l, fogN.x + ( l - fogN.x ) * 0.35 ) : l ); // the river shines through the haze, as the fire of its crater does
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function spout(q, P, F, I) { const n = 7, c = cos(q.a), s = sin(q.a), h = q.y - q.foot; for (let i = 0; i <= n; i++) { const u = i / n, out = .1 + 1.5 * sqrt(u), y = q.y - h * u * u * .6 - h * u * .4, w = q.wide * (q.fade ? .5 * (1 - u * u) + .03 : .5 + .22 * u + (u > .9 ? .5 : 0)); for (const [side, bulge] of [[-1, 0], [0, .3], [1, 0]]) { P.push(q.x + c * (out + bulge) - s * side * w, y, q.z + s * (out + bulge) + c * side * w); F.push(side * q.wide * 1.4 + q.x, side ? 2 : 1, q.fade ? 1.12 - .85 * u : u > .9 ? 1.25 : 1.12); if (i < n && side < 1) { const k = P.length / 3 - 1; I.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } } } }
// a river down a slope: [[x, y, z, half as wide, how far it is torn into drops, split, five heights across], ...] from high to low; `over`: how far above those points
// split (0 to 1: rock shows between its tongues) and the heights are for a river that lies on rock: it has crust along its sides (art/sky/lava_river.py). Its middle runs ahead of its sides, so no straight line goes over an edge
function river(l, P, F, I, over = 1) {
  const bed = l[0].length > 6, A = bed ? [-1, -.7, -.35, 0, .35, .7, 1] : [-1, -.62, 0, .62, 1], N = A.length, step = 3, last = l.length - 1;
  const at = q => { const i = max(0, min(last - 1, floor(q))), k = q - i, a = l[max(0, i - 1)], b = l[i], c = l[i + 1], d = l[min(last, i + 2)]; return b.map((v, j) => .5 * (2 * v + (c[j] - a[j]) * k + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * k * k + (3 * v - a[j] - 3 * c[j] + d[j]) * k * k * k)); };
  let late = 0, o = null; for (let i = 0; i <= last * step; i++) { const m = at(i / step); if (o) { const s = hypot(m[0] - o[0], m[1] - o[1], m[2] - o[2]); late += s / (3.6 + 13 * min(1, max(0, o[1] - m[1]) / s)); } o = m;
    A.forEach((e, j) => { const q = max(0, min(last, i / step + (bed ? min(1, i / 6) * (.35 - .8 * e * e + .3 * sin(e * 4 + 1)) : 0))), p = bed ? at(q) : m, a = at(max(0, q - .34)), b = at(min(last, q + .34)), dx = b[0] - a[0], dz = b[2] - a[2], w = hypot(dx, dz) || 1, u = (e + 1) * 2, k = min(3, floor(u)), h = bed ? p[6 + k] + (p[7 + k] - p[6 + k]) * (u - k) + .35 * (1 - e * e) : over * (1 - e * e * .9);
      P.push(p[0] - dz / w * p[3] * e, p[1] + (!bed && i > last * step - 2 ? .1 - .3 * (i - last * step + 2) : h), p[2] + dx / w * p[3] * e); F.push(e, bed ? 2.95 - .4 * max(0, p[5]) : 3 + (p[4] || 0), late);
      if (i && j) { const k = P.length / 3 - 1; I.push(k - N - 1, k, k - 1, k - N - 1, k - N, k); } }); }
}
const RUN = 'attribute vec3 fall; varying vec3 fl; varying vec3 w; void main() { fl = fall; vec4 p = modelMatrix * vec4( position, 1.0 ); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }';

export function createLava(look, areas, falls = [], { floors = [], springs = [], rivers = [], edge = 0, rich = false } = {}) {
  const P = [], I = [], F = [], lip = [], lake = areas[0], lines = []; areas.forEach(({ x, y, z, hx, hz }, i) => { P.push(x - hx, y, z + hz, x + hx, y, z + hz, x + hx, y, z - hz, x - hx, y, z - hz); for (let k = 0; k < 4; k++) F.push(0, 0, 0); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  for (const q of falls) spout(q, P, F, I); for (const q of rivers) river(q, P, F, I);
  if (edge) { const { x, y, z, hx, hz } = lake; for (const [ax, az, bx, bz] of [[x + hx, z + hz, x + hx, z - hz], [x + hx, z - hz, x - hx, z - hz], [x - hx, z + hz, x + hx, z + hz]]) { const l = hypot(bx - ax, bz - az), n = floor(l / 2.5), nx = (az - bz) / -l, nz = (bx - ax) / -l, s = nx * (ax - x) + nz * (az - z) < 0 ? -1 : 1; for (let i = 0; i <= n; i++) { const u = i / n, px = ax + (bx - ax) * u, pz = az + (bz - az) * u; for (const [o, dy, hot] of [[0, 0, 1], [1, 1.2, .9], [2.2, edge, .42]]) { P.push(px + nx * s * o, y - dy, pz + nz * s * o); F.push(l * u * .37, 1, .4 * hot); lip.push([P.length / 3 - 1, px - nx * s * 1.5, pz - nz * s * 1.5, hot]); if (i < n && dy < edge) { const k = P.length / 3 - 1; I.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } } } } } // over the sides of the lake it falls into the air
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('fall', new THREE.Float32BufferAttribute(F, 3)); g.setIndex(I); g.computeBoundingSphere();
  const U = look.U, pic = { value: pattern() }, flow = { value: map(new Uint8Array([200, 127, 90, 255]), 1, 1) }, time = { value: 0 }, air = { fogN: U.fogN, fogCol: U.fogCol, glow: U.glow, sun: U.sunDir }, m = new THREE.ShaderMaterial({ side: falls.length || rivers.length || edge ? THREE.DoubleSide : THREE.FrontSide, defines: rich ? { RICH: 1 } : {},
    uniforms: { pic, flow, time, dim: { value: 1 }, ...air, area: { value: new THREE.Vector4(lake.x - lake.hx, lake.z - lake.hz, 1 / (lake.hx * 2), 1 / (lake.hz * 2)) } },
    vertexShader: RUN, fragmentShader: LAKE });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'lava'; mesh.renderOrder = 2; mesh.matrixAutoUpdate = false; mesh.userData.run = (t, me) => update(t, me); /* for pictures and tests */ // after the stone: what lies under a slab is not painted twice

  // ---- what drifts on it, only near you: small plates of skin with a glowing rim, and now and then a bubble that rises, bursts and leaves a ring
  const N = rich ? 64 : 40, SIDES = 7, bits = new THREE.InstancedBufferGeometry(), bp = [0, 1, 0], bi = []; for (const r of [.62, 1]) for (let i = 0; i < SIDES; i++) { const a = i / SIDES * PI * 2; bp.push(cos(a) * r, sqrt(1 - r * r), sin(a) * r); } for (let i = 0; i < SIDES; i++) { const a = 1 + i, b = 1 + (i + 1) % SIDES, c = a + SIDES, d = b + SIDES; bi.push(0, b, a, a, b, c, b, d, c); }
  const at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), as = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); at.setUsage(THREE.DynamicDrawUsage); as.setUsage(THREE.DynamicDrawUsage); bits.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bits.setIndex(bi); bits.setAttribute('at', at); bits.setAttribute('as', as); bits.instanceCount = 0;
  const bm = new THREE.ShaderMaterial({ uniforms: air, side: THREE.DoubleSide, vertexShader: `attribute vec4 at, as; varying vec3 w; varying vec4 s; void main() { float a = atan( position.z, position.x ), c = cos( at.w ), n = sin( at.w ); s = vec4( length( position.xz ), as.zw, fract( as.x * 7.3 ) );
  vec3 q = position * vec3( as.x, as.y, as.x * ( as.z < 0.5 ? 0.72 : 1.0 ) ); if ( as.z < 0.5 ) q.xz *= 0.86 + 0.16 * sin( a * 3.0 + as.x * 40.0 ); vec4 p = modelMatrix * vec4( vec3( q.x * c - q.z * n, q.y, q.x * n + q.z * c ) + at.xyz, 1.0 ); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform vec4 fogN; uniform vec3 fogCol, glow, sun; varying vec3 w; varying vec4 s;
${COLOUR}
void main() { vec3 d = w - cameraPosition; float l = length( d ); d /= l; float r = s.x, g; // s.y: 0 a plate, 1 a bubble, 2 the ring it leaves; s.z: how hot
  if ( s.y < 0.5 ) g = 0.07 + 0.07 * sin( r * 13.0 + s.w * 6.0 ) + smoothstep( 0.45, 1.0, r ) * ( 0.42 + 0.26 * s.z ); else if ( s.y < 1.5 ) g = 0.26 + 0.55 * r * r + 0.22 * s.z; else { if ( r < 0.62 ) discard; g = ( 1.15 - abs( r - 0.82 ) * 4.0 ) * s.z; if ( g < 0.25 ) discard; }
  gl_FragColor = air( heat( g ), d, l );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const drift = new THREE.Mesh(bits, bm); drift.name = 'lava-bits'; drift.frustumCulled = false; drift.renderOrder = 3; drift.matrixAutoUpdate = false; drift.visible = false; mesh.add(drift);
  const R = rng(5), o = {}, list = Array.from({ length: N }, (_, i) => ({ kind: i % 5 === 4 ? 1 : 0, life: 0, age: 0, x: 0, z: 0, r: 1, a: 0, turn: 0, k: 0 }));
  let M = null, was = null, over = false; const spot = { x: lake.x, z: lake.z };
  function born(q, me, early) { q.k = 0; q.life = -R() * .8; for (let i = 0; i < 5; i++) { const a = R() * PI * 2, d = 3 + sqrt(R()) * DRIFT, x = me.x + cos(a) * d, z = me.z + sin(a) * d; M.at(x, z, o); if (o.near < 2.4 || (q.kind ? o.hot < .4 : o.hot < .3)) continue; q.x = x; q.z = z; q.r = q.kind ? .22 + R() * .3 : .28 + R() * .5; q.a = R() * 6.3; q.turn = (R() - .5) * .9; q.age = 0; q.life = q.kind ? 2.2 + R() * 1.6 : 6 + R() * 9; if (early) q.age = R() * q.life * .8; return; } }
  function float(dt, me) { const A = at.array, S = as.array; let n = 0; const first = !drift.visible; for (const q of list) {
    if (q.life <= 0) { q.life += dt; if (first || q.life >= 0) born(q, me, first); if (q.life <= 0) continue; }
    q.age += dt; M.at(q.x, q.z, o); q.x += o.x * dt; q.z += o.z * dt; q.a += q.turn * dt; if (o.near < 1.1 || hypot(q.x - me.x, q.z - me.z) > DRIFT + 6) q.age = max(q.age, q.life - .4); if (q.age >= q.life) { q.life = -.2 - R() * (q.kind ? 4 : .6); continue; }
    const u = q.age, e = q.life - u, k = min(1, u / .8) * min(1, e / .6); let kind = q.kind, r = q.r, h = .07, y = .02, heat_ = o.hot; if (kind) { if (e < .9) { kind = 2; const s = 1 - e / .9; r *= 1.1 + 1.1 * s; h = .02; heat_ = 1 - s * s; y = .03; } else { const s = min(1, u / (q.life - .9)); r *= .35 + .65 * s; h = r * .55 * s; } } else r *= k;
    A.set([q.x, lake.y + y - (kind ? 0 : .07 * (1 - k)), q.z, q.a], n * 4); S.set([r, h, kind, heat_], n * 4); n++; }
    bits.instanceCount = n; at.needsUpdate = as.needsUpdate = true; drift.visible = n > 0; }

  let making = null;
  function work() { // a slice of the map; true when it is there
    if (M || over) return true; making ||= createFlow(lake, { walls: lines, floors, springs: springs.concat(falls.map(q => ({ x: q.x + cos(q.a) * 2.2, z: q.z + sin(q.a) * 2.2, r: 2.4, q: .8 }))) }); if (!making.step()) return false;
    M = making; flow.value.dispose(); flow.value = map(M.pack(), M.W, M.H); for (const [i, x, z, hot] of lip) { M.at(x, z, o); g.attributes.fall.setZ(i, (.02 + min(1, o.hot * 1.5) * 1.1) * hot); } if (lip.length) g.attributes.fall.needsUpdate = true; return true;
  }
  function update(t, me = spot) { const dt = was === null ? 0 : max(0, min(.1, t - was)); was = t; time.value = t % 6120; if (M && (dt || !drift.visible)) float(dt, me); }
  return { mesh, get flow() { return M; }, stones(p, x = 0, z = 0) { if (!making) { const l = cut(p, lake.y); for (let i = 0; i < l.length; i += 2) lines.push(l[i] + x, l[i + 1] + z); } }, work,
    update,
    dispose() { over = true; mesh.removeFromParent(); g.dispose(); m.dispose(); bits.dispose(); bm.dispose(); pic.value.dispose(); flow.value.dispose(); } };
}

// A small round bed of the same lava, under a floor with joints (Ashyoke's yard): it wells up in the middle, runs out to the edge and falls from there. One thing to draw.
//   const B = createBed(look, { x, y, z, r, falls, rivers })   B.mesh   B.update(t, dim)   B.dispose()       everything in the measure of the world
export function createBed(look, { x, y, z, r, falls = [], rivers = [] }) {
  const n = 40, P = [x, y, z], F = [0, 0, 0], I = [], Q = 32, d = new Uint8Array(Q * Q * 4); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; P.push(x + sin(a) * r, y, z + cos(a) * r); F.push(0, 0, 0); I.push(0, 1 + i, 1 + (i + 1) % n); } for (const q of falls) spout(q, P, F, I); for (const q of rivers) river(q, P, F, I, .12);
  for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const u = (i + .5) / Q * 2 - 1, w = (j + .5) / Q * 2 - 1, l = hypot(u, w) || 1, k = (j * Q + i) * 4, s = 1.3 * min(1, l * 3) / SPEED; d[k] = 127.5 + (u / l - w / l * .55) * s * 127; d[k + 1] = 127.5 + (w / l + u / l * .55) * s * 127; d[k + 2] = (.86 - .22 * min(1, l)) * 255; d[k + 3] = 255; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('fall', new THREE.Float32BufferAttribute(F, 3)); g.setIndex(I); g.computeBoundingSphere(); const U = look.U, u = { pic: { value: pattern(128) }, flow: { value: map(d, Q, Q) }, time: { value: 0 }, dim: { value: 1 }, fogN: U.fogN, fogCol: U.fogCol, glow: U.glow, sun: U.sunDir, area: { value: new THREE.Vector4(x - r, z - r, .5 / r, .5 / r) } }, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: RUN, fragmentShader: LAKE }), mesh = new THREE.Mesh(g, m); mesh.name = 'lava-bed'; mesh.renderOrder = 2;
  return { mesh, update(t, dim = 1) { u.time.value = t % 6120; u.dim.value = dim; }, dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); u.pic.value.dispose(); u.flow.value.dispose(); } };
}
