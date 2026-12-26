// THE DEMON CASTLE: the lava. One flat sheet, one stroke, two looks into one small picture that is made here: a black crust, and bright veins that
// creep. No light, no reflection, nothing drawn twice. It melts into the same air as everything else (skFog in look.js).
//   const L = createLava(look, [{ x, y, z, hx, hz }])   L.mesh   L.update(t)   L.dispose()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
function crust(n = 256) { // red: how far from the nearest joint between two plates; green, blue: soft noise. All goes on at the edges
  const d = new Uint8Array(n * n * 4); let s = 11; const R = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, net = q => { const g = Array.from({ length: q * q }, R); return (u, v) => { const x = u * q, y = v * q, i = Math.floor(x), j = Math.floor(y), f = (x - i) ** 2 * (3 - 2 * (x - i)), h = (y - j) ** 2 * (3 - 2 * (y - j)), p = (a, b) => g[(b % q) * q + a % q]; return (p(i, j) * (1 - f) + p(i + 1, j) * f) * (1 - h) + (p(i, j + 1) * (1 - f) + p(i + 1, j + 1) * f) * h; }; };
  const A = [net(4), net(9), net(23)], B = [net(5), net(17), net(41)], sum = (l, u, v) => l[0](u, v) * .5 + l[1](u, v) * .3 + l[2](u, v) * .2, Q = 11, cx = new Float32Array(Q * Q), cy = new Float32Array(Q * Q); for (let i = 0; i < Q * Q; i++) { cx[i] = .12 + R() * .76; cy[i] = .12 + R() * .76; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = (j * n + i) * 4, a = sum(A, i / n, j / n), b = sum(B, i / n, j / n), x = i / n * Q + (a - .5) * .7, y = j / n * Q + (b - .5) * .7, X = Math.floor(x), Y = Math.floor(y); let one = 9, two = 9;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = ((Y + q + Q) % Q) * Q + (X + p + Q) % Q, l = Math.hypot(X + p + cx[c] - x, Y + q + cy[c] - y); if (l < one) { two = one; one = l; } else if (l < two) two = l; }
    d[k] = Math.min(1, (two - one) * 1.3) * 255; d[k + 1] = a * 255; d[k + 2] = b * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// falls: [{ x, y, z, foot, a, wide }]: lava that runs out of a spout; a: the way it looks (0 is +x, on to +z)
export function createLava(look, areas, falls = []) {
  const P = [], I = [], F = []; areas.forEach(({ x, y, z, hx, hz }, i) => { P.push(x - hx, y, z + hz, x + hx, y, z + hz, x + hx, y, z - hz, x - hx, y, z - hz); F.push(0, 0, 0, 0, 0, 0, 0, 0); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  for (const q of falls) { const n = 7, c = Math.cos(q.a), s = Math.sin(q.a), h = q.y - q.foot; for (let i = 0; i <= n; i++) { const u = i / n, out = .1 + 1.5 * Math.sqrt(u), y = q.y - h * u * u * .6 - h * u * .4, w = q.wide * (.5 + .22 * u + (u > .9 ? .5 : 0)); for (const [side, bulge] of [[-1, 0], [0, .3], [1, 0]]) { P.push(q.x + c * (out + bulge) - s * side * w, y, q.z + s * (out + bulge) + c * side * w); F.push(side || .001, 1 + u); if (i < n && side < 1) { const k = P.length / 3 - 1; I.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('fall', new THREE.Float32BufferAttribute(F, 2)); g.setIndex(I); g.computeBoundingSphere();
  const U = look.U, pic = { value: crust() }, time = { value: 0 }, m = new THREE.ShaderMaterial({ side: falls.length ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: { pic, time, fogN: U.fogN, fogCol: U.fogCol, glow: U.glow, sun: U.sunDir },
    vertexShader: 'attribute vec2 fall; varying vec2 fl; varying vec3 w; void main() { fl = fall; vec4 p = modelMatrix * vec4( position, 1.0 ); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D pic; uniform float time; uniform vec4 fogN; uniform vec3 fogCol, glow, sun; varying vec2 fl; varying vec3 w;
void main() {
  vec3 d = w - cameraPosition; float l = length( d ); d /= l; vec3 c;
  if ( fl.y > 0.5 ) { float e = texture2D( pic, vec2( fl.x * 0.09, w.y * 0.05 + time * 0.16 ) ).b, k = texture2D( pic, vec2( fl.x * 0.13 + 0.4, w.y * 0.021 + time * 0.09 ) ).g; c = mix( vec3( 0.62, 0.07, 0.01 ), vec3( 1.0, 0.52, 0.12 ), smoothstep( 0.35, 0.62, e * 0.6 + k * 0.4 ) ) * ( 1.25 - 0.55 * fl.x * fl.x ); }
  else {
    vec2 u = w.xz * 0.028, q = vec2( time * 0.0013, time * 0.0009 ); vec3 far_ = texture2D( pic, u * 0.31 - q * 0.6 ).rgb, a = texture2D( pic, u + q + ( far_.gb - 0.5 ) * 0.09 ).rgb; float beat = 0.86 + 0.14 * sin( time * 0.7 + far_.g * 21.0 );
    float open = smoothstep( 0.50, 0.66, far_.b ), wide = 0.055 + min( 0.10, l * 0.0011 ) + open * 0.26, vein = smoothstep( wide, wide * 0.25, a.r ), warm = smoothstep( wide + 0.42, 0.0, a.r );
    c = mix( vec3( 0.020, 0.012, 0.022 ), vec3( 0.070, 0.036, 0.046 ), smoothstep( 0.38, 0.64, a.b ) ) * ( 0.65 + 0.8 * a.r ); // plates of cooled crust, and between them it still runs
    c += vec3( 0.42, 0.040, 0.006 ) * warm * warm * beat + mix( vec3( 0.70, 0.11, 0.012 ), vec3( 1.0, 0.36, 0.05 ), smoothstep( 0.45, 1.0, vein ) ) * vein * beat;
  }
  float f = clamp( ( l - fogN.x ) / ( fogN.y - fogN.x ), 0.0, 1.0 ); f = ( 1.0 - ( 1.0 - f ) * ( 1.0 - f ) ) * 0.94; float s = max( dot( d, sun ), 0.0 ); s *= s; s *= s;
  gl_FragColor = vec4( mix( c, mix( fogCol, glow, s * 0.6 ), f ), 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'lava'; mesh.renderOrder = 2; mesh.matrixAutoUpdate = false; // after the stone: what lies under a slab is not painted twice
  return { mesh, update(t) { time.value = t % 6000; }, dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); pic.value.dispose(); } };
}
