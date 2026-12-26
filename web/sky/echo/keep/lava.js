// THE DEMON CASTLE: the lava. One flat sheet, one stroke, two looks into one small picture that is made here: a black crust, and bright veins that
// creep. No light, no reflection, nothing drawn twice. It melts into the same air as everything else (skFog in look.js).
//   const L = createLava(look, [{ x, y, z, hx, hz }])   L.mesh   L.update(t)   L.dispose()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
function crust(n = 128) { // two soft noises that go on at the edges
  const d = new Uint8Array(n * n * 4); let s = 11; const R = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, net = q => { const g = Array.from({ length: q * q }, R); return (u, v) => { const x = u * q, y = v * q, i = Math.floor(x), j = Math.floor(y), f = (x - i) ** 2 * (3 - 2 * (x - i)), h = (y - j) ** 2 * (3 - 2 * (y - j)), p = (a, b) => g[(b % q) * q + a % q]; return (p(i, j) * (1 - f) + p(i + 1, j) * f) * (1 - h) + (p(i, j + 1) * (1 - f) + p(i + 1, j + 1) * f) * h; }; };
  const A = [net(5), net(11), net(23)], B = [net(6), net(13), net(27)], sum = (l, u, v) => l[0](u, v) * .58 + l[1](u, v) * .28 + l[2](u, v) * .14;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4; d[k] = sum(A, i / n, j / n) * 255; d[k + 1] = sum(B, i / n, j / n) * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function createLava(look, areas) {
  const P = [], I = []; areas.forEach(({ x, y, z, hx, hz }, i) => { P.push(x - hx, y, z + hz, x + hx, y, z + hz, x + hx, y, z - hz, x - hx, y, z - hz); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeBoundingSphere();
  const U = look.U, pic = { value: crust() }, time = { value: 0 }, m = new THREE.ShaderMaterial({
    uniforms: { pic, time, fogN: U.fogN, fogCol: U.fogCol, glow: U.glow, sun: U.sunDir },
    vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4( position, 1.0 ); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D pic; uniform float time; uniform vec4 fogN; uniform vec3 fogCol, glow, sun; varying vec3 w;
void main() {
  vec2 u = w.xz * 0.031; float a = texture2D( pic, u + vec2( time * 0.0016, time * 0.0011 ) ).r, b = texture2D( pic, u * 1.7 + vec2( - time * 0.0021, time * 0.0013 ) + a * 0.10 ).g;
  vec3 d = w - cameraPosition; float l = length( d ); d /= l; float d1 = abs( a - b ), wide = 0.018 + min( 0.05, l * 0.0004 ), vein = smoothstep( wide, wide * 0.2, d1 ), warm = smoothstep( 0.13, 0.0, d1 ), beat = 0.82 + 0.18 * sin( time * 0.7 + a * 19.0 );
  float e = texture2D( pic, w.xz * 0.19 + b * 0.3 ).r; vec3 c = mix( vec3( 0.012, 0.004, 0.008 ), vec3( 0.075, 0.012, 0.010 ), smoothstep( 0.35, 0.65, b ) ) * ( 0.55 + 0.9 * e ); c += vec3( 0.36, 0.030, 0.006 ) * warm * warm * beat * ( 0.5 + e ) + vec3( 0.95, 0.24, 0.035 ) * vein * beat;
  float f = clamp( ( l - fogN.x ) / ( fogN.y - fogN.x ), 0.0, 1.0 ); f = ( 1.0 - ( 1.0 - f ) * ( 1.0 - f ) ) * 0.94; float s = max( dot( d, sun ), 0.0 ); s *= s; s *= s;
  gl_FragColor = vec4( mix( c, mix( fogCol, glow, s * 0.6 ), f ), 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'lava'; mesh.renderOrder = 2; mesh.matrixAutoUpdate = false; // after the stone: what lies under a slab is not painted twice
  return { mesh, update(t) { time.value = t % 6000; }, dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); pic.value.dispose(); } };
}
