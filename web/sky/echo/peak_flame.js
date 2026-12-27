// The fires on the stone posts of the Peak: a flame that licks, where a flat orange drop stood. One quad for each fire, all in one draw;
// it turns to you round its own height. The glow round it was there already (world.js). Page only.
//   const F = createFlames(look, [[x, y, z], ...], size)   y: the foot of the flame, size: how high it stands (m)     F.mesh   F.update(seconds)   F.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

const VERT = `attribute vec4 aAt; uniform float uHigh; varying vec2 vP; varying float vS; varying vec3 vW;
void main() { vP = position.xy; vS = aAt.w; vec3 to = cameraPosition - aAt.xyz; vec2 r = normalize(vec2(to.z, -to.x) + vec2(1e-5, 0.0)); vec3 p = aAt.xyz + vec3(r.x * vP.x, vP.y, r.y * vP.x) * uHigh + vec3(-r.y, 0.0, r.x) * 0.3; /* before the stone in the bowl */ vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FRAG = pars => `${pars}
uniform float uT; varying vec2 vP; varying float vS; varying vec3 vW;
float h1(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + 1.0), f.x), f.y); }
void main() {
  float y = vP.y, t = uT * 1.5 + vS * 9.0, up = clamp(y, 0.0, 1.0); // up: 0 at the foot, 1 at the tip
  float x = vP.x + (n1(vec2(vS * 7.0, y * 2.2 - t * 1.6)) - 0.5) * 0.42 * up, lick = n1(vec2(x * 5.0 + vS * 5.0, y * 3.2 - t * 2.4));
  float wide = 0.27 * pow(max(0.0, 1.0 - up), 0.85) * smoothstep(-0.10, 0.16, y) * (0.72 + 0.62 * lick), body = 1.0 - smoothstep(wide * 0.78, wide + 0.015, abs(x)); body *= step(-0.09, y) * (1.0 - smoothstep(0.78, 1.0, up + (1.0 - lick) * 0.22));
  float core = body * (1.0 - smoothstep(0.0, wide * 0.8 + 0.01, abs(x))) * (1.0 - smoothstep(0.1, 0.62, up));
  vec3 c = mix(vec3(0.80, 0.09, 0.012), vec3(0.95, 0.27, 0.03), smoothstep(1.0, 0.25, up)); c = mix(c, vec3(1.0, 0.66, 0.20), core);
  float a = body; if (a < 0.004) discard;
  vec3 lit = skFog(c, vW); gl_FragColor = vec4(lit, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= a;
}`;
export function createFlames(look, list, size = 1.2) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.6, -0.1, 0, 0.6, -0.1, 0, 0.6, 1.05, 0, -0.6, 1.05, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(([x, y, z], i) => [x, y, z, (i * 0.618) % 1])), 4)); g.instanceCount = list.length;
  const uT = { value: 0 }, m = new THREE.ShaderMaterial({ uniforms: { ...look.glsl.uniforms, uT, uHigh: { value: size } }, vertexShader: VERT, fragmentShader: FRAG(look.glsl.pars), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'flame'; mesh.frustumCulled = false; mesh.renderOrder = 12; /* after the glow round it */ mesh.visible = list.length > 0;
  return { mesh, update(t) { uT.value = t % 600; }, dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); } };
}
