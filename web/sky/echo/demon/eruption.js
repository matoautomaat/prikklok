// WOLKENTUIN: the fountain of the volcano behind the demon castle: a few big glowing drops that are thrown out of the crater and fall back, and the glow over it.
// One draw call, no textures, no lights; everything moves in the shader, so a frame costs one number. Goes with dk_volcano (art/sky/demon2.py).
//   const e = createEruption({ T: THREE, x: -318, y: -7, z: -70, yaw, k: 5, low }); scene.add(e.points); every frame e.update(seconds, heightOfTheCanvasInPixels, cameraFov)
export const CRATER = { y: 5.8, r: 2.2, wall: 4.3 }; // in the measure of the model (times k)
export function drops(low = false) { // [angle, out, up, late, how long, big]: thrown from the crater, in the measure of the model
  const n = low ? 34 : 64, L = [], rnd = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < n; i++) { const far = rnd(i, 1), to = i % 5 === 0; L.push([to ? Math.PI / 2 + (rnd(i, 2) - .5) * .9 : rnd(i, 2) * Math.PI * 2, .35 + 1.0 * far * far + (to ? .5 : 0), 4.2 + 3.6 * rnd(i, 3), rnd(i, 4), 2.2 + 1.2 * rnd(i, 5), .28 + .34 * rnd(i, 6) ** 2]); } // every fifth one goes over the broken side, where you see it
  return L;
}
export const PULL = 3.6; // how fast it falls (model measure per second squared): slow, because it is big and far away
const VERT = `attribute vec4 a; attribute vec2 b; uniform float t, k, px; varying float h, glow;
void main() {
  glow = b.y; float life = a.w, s = mod( t + b.x * life, life ), q = s / life; vec3 p = position;
  if ( glow < 0.5 ) p += vec3( cos( a.x ) * a.y * s, a.z * s - ${(PULL / 2).toFixed(2)} * s * s, sin( a.x ) * a.y * s );
  if ( glow > 1.5 ) { p.y += q * 2.2; p.x += 0.35 * sin( b.x * 40.0 + q * 3.0 ); }
  h = glow > 1.5 ? smoothstep( 0.0, 0.25, q ) * ( 1.0 - q ) : glow < 0.5 ? 1.0 - q : 0.85 + 0.15 * sin( t * 2.3 ) * sin( t * 3.7 ); vec4 m = modelViewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * m;
  gl_PointSize = clamp( normal.x * k * px / -m.z, 1.5, glow < 0.5 ? 40.0 : 400.0 ) * ( glow < 0.5 ? 0.65 + 0.35 * h : glow > 1.5 ? 0.6 + 0.8 * q : 1.0 );
}`, FRAG = `varying float h, glow;
void main() {
  float d = length( gl_PointCoord - 0.5 ) * 2.0; if ( d > 1.0 ) discard;
  if ( glow > 1.5 ) { float g = 1.0 - d * d; gl_FragColor = vec4( vec3( 0.46, 0.17, 0.05 ) * g * g * h * 0.6, 1.0 ); return; }
  if ( glow > 0.5 ) { float g = ( 1.0 - d ) * ( 1.0 - d ); gl_FragColor = vec4( vec3( 1.0, 0.34, 0.08 ) * g * 0.8 * h, 1.0 ); return; }
  vec3 c = mix( vec3( 0.85, 0.10, 0.02 ), mix( vec3( 1.0, 0.42, 0.06 ), vec3( 1.0, 0.86, 0.42 ), smoothstep( 0.45, 1.0, h ) ), smoothstep( 0.0, 0.5, h ) );
  gl_FragColor = vec4( c * smoothstep( 1.0, 0.55, d ) * smoothstep( 0.0, 0.12, h ), 1.0 );
}`;
export function createEruption({ T, x = 0, y = 0, z = 0, yaw = 0, k = 5, low = false, land = [] }) {
  const L = drops(low), cy = Math.cos(yaw), sy = Math.sin(yaw), S = land.flatMap(([X, Y, Z], i) => { const u = (X - x) / k, v = (Z - z) / k, p = [u * cy - v * sy, (Y - y) / k, u * sy + v * cy]; return [[[p[0], p[1] + .1, p[2]], 2, 1, 0, 1], ...[0, 1, 2, 3].map(j => [[p[0], p[1] + .15, p[2]], 1.9, 2, i * 1.37 + j / 4, 5 + i * .6])]; }), n = L.length + 1 + S.length; // where the river lands (`land`, places in the world): a glow and slow warm smoke, in the same draw
  const pos = new Float32Array(n * 3), siz = new Float32Array(n * 3), a = new Float32Array(n * 4), b = new Float32Array(n * 2);
  L.forEach(([ang, out, up, late, life, big], i) => { pos.set([Math.cos(i * 2.4) * CRATER.r * .5, CRATER.y, Math.sin(i * 2.4) * CRATER.r * .5], i * 3); siz[i * 3] = big; a.set([ang, out, up, life], i * 4); b.set([late, 0], i * 2); });
  const g = L.length; S.forEach(([p, big, what, late, life], i) => { const j = g + 1 + i; pos.set(p, j * 3); siz[j * 3] = big; a.set([0, 0, 0, life], j * 4); b.set([late, what], j * 2); }); pos.set([0, CRATER.y + 2.4, 0], g * 3); siz[g * 3] = 15; a.set([0, 0, 0, 1], g * 4); b.set([0, 1], g * 2);
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(siz, 3)); G.setAttribute('a', new T.BufferAttribute(a, 4)); G.setAttribute('b', new T.BufferAttribute(b, 2)); G.boundingSphere = new T.Sphere(new T.Vector3(0, CRATER.y + 3, 0), 14);
  const M = new T.ShaderMaterial({ name: 'eruption', vertexShader: VERT, fragmentShader: FRAG, uniforms: { t: { value: 0 }, k: { value: k }, px: { value: 400 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const points = new T.Points(G, M); points.name = 'eruption'; points.position.set(x, y, z); points.rotation.y = yaw; points.scale.setScalar(k); points.renderOrder = 6;
  return { points, update(now, height, fov = 50) { M.uniforms.t.value = now % 3600; M.uniforms.px.value = height / 2 / Math.tan(fov * Math.PI / 360); }, dispose() { points.removeFromParent(); G.dispose(); M.dispose(); } };
}
