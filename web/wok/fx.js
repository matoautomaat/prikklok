// WOK WARS: particles. One ring buffer of sprites that the graphics card moves
// by itself; the game only says where and how each one starts.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';

const N = 1800;
const SHAPE = { soft: 0, dot: 1, star: 2, ring: 3, petal: 4, puff: 5, paper: 6 };

export function createFx(scene, { max = N } = {}) {
  const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
  g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
  const mk = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  const aP = mk('aP', 4), aV = mk('aV', 4), aC = mk('aC', 4), aS = mk('aS', 4); // pos+birth, vel+life, colour+alpha, size0,size1,gravity,shape+spin
  for (let i = 0; i < max; i++) aP.array[i * 4 + 3] = -99;
  g.instanceCount = max;
  const material = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, fogColor: { value: new THREE.Color() }, fogNear: { value: 40 }, fogFar: { value: 200 } },
    transparent: true, depthWrite: false,
    vertexShader: `
      uniform float t; attribute vec4 aP, aV, aC, aS; varying vec2 vUv; varying vec4 vC; varying float vK, vShape, vD;
      void main() {
        float age = t - aP.w, k = age / aV.w; vK = k; vUv = uv; vC = aC; vShape = floor(aS.w);
        if (k < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float drag = vShape == 5.0 || vShape == 0.0 ? 1.8 : 0.6;
        vec3 p = aP.xyz + aV.xyz * (1.0 - exp(-drag * age)) / drag + vec3(0.0, -0.5 * aS.z * age * age, 0.0);
        if (vShape == 4.0 || vShape == 6.0) p.xz += vec2(sin(age * 3.0 + aP.x * 7.0), cos(age * 2.6 + aP.z * 5.0)) * 0.35 * min(1.0, age);
        float size = mix(aS.x, aS.y, 1.0 - (1.0 - k) * (1.0 - k));
        float a = fract(aS.w) * 6.283 + age * (vShape == 6.0 ? 5.0 : vShape == 4.0 ? 2.0 : 0.6) * (fract(aS.w) > 0.5 ? 1.0 : -1.0);
        vec2 q = position.xy; if (vShape == 6.0) q.x *= cos(age * 9.0 + aP.y);
        q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vD = -mv.z;
        mv.xy += q * size; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 fogColor; uniform float fogNear, fogFar; varying vec2 vUv; varying vec4 vC; varying float vK, vShape, vD;
      void main() {
        vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = 0.0; vec3 c = vC.rgb;
        if (vShape == 0.0) a = pow(max(0.0, 1.0 - r), 1.6);
        else if (vShape == 1.0) a = smoothstep(1.0, 0.8, r);
        else if (vShape == 2.0) { float s = 1.0 - (abs(p.x) + abs(p.y)) - abs(p.x * p.y) * 5.0; a = smoothstep(0.0, 0.25, s + 0.12); }
        else if (vShape == 3.0) a = smoothstep(1.0, 0.92, r) * smoothstep(0.7, 0.86, r);
        else if (vShape == 4.0) { vec2 q = p * vec2(1.7, 1.0); a = smoothstep(1.0, 0.85, length(q)); c *= 0.8 + 0.3 * vUv.y; }
        else if (vShape == 5.0) { float w = r + 0.09 * sin(atan(p.y, p.x) * 5.0 + vC.a * 9.0); a = smoothstep(1.0, 0.55, w); c *= 0.86 + 0.2 * smoothstep(-0.8, 0.8, p.y); }
        else a = step(max(abs(p.x), abs(p.y) * 1.4), 0.9);
        a *= vC.a * (vShape == 6.0 || vShape == 2.0 ? smoothstep(1.0, 0.8, vK) : smoothstep(0.0, 0.08, vK) * (1.0 - vK));
        a *= smoothstep(0.4, 2.0, vD);
        if (a < 0.01) discard;
        c = mix(c, fogColor, smoothstep(fogNear, fogFar, vD));
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, material); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
  let head = 0, time = 0, dirty = false; const col = new THREE.Color();
  function emit(x, y, z, vx, vy, vz, o) {
    const i = head; head = (head + 1) % max; dirty = true;
    aP.setXYZW(i, x, y, z, time); aV.setXYZW(i, vx, vy, vz, o.life);
    col.set(o.color); const b = o.glow || 1; aC.setXYZW(i, col.r * b, col.g * b, col.b * b, o.alpha ?? 1);
    aS.setXYZW(i, o.size, o.size1 ?? o.size, o.g ?? 0, SHAPE[o.shape || 'soft'] + Math.random() * 0.99);
  }
  const R = (a = 1) => (Math.random() * 2 - 1) * a, pick = a => a[(Math.random() * a.length) | 0];
  // a burst of n sprites going outwards
  function burst(x, y, z, n, { speed = 3, up = 2, spread = 0.2, colors = ['#fff'], life = 0.6, ...o }) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = speed * (0.4 + Math.random() * 0.6); emit(x + R(spread), y + R(spread * 0.5), z + R(spread), Math.cos(a) * s, up * (0.4 + Math.random() * 0.8), Math.sin(a) * s, { ...o, life: life * (0.7 + Math.random() * 0.5), color: pick(colors) }); }
  }
  const dust = (x, y, z, n = 6, c = ['#FFF7E6', '#F3E2C4']) => burst(x, y + 0.1, z, n, { speed: 2.2, up: 0.9, colors: c, life: 0.5, size: 0.25, size1: 0.6, shape: 'puff', alpha: 0.75 });
  return {
    emit, burst, dust,
    hit(x, y, z) { emit(x, y, z, 0, 0, 0, { color: '#FFFFFF', life: 0.28, size: 0.6, size1: 3, shape: 'ring', alpha: 1 }); burst(x, y, z, 10, { speed: 6, up: 4, colors: ['#FFE27A', '#FFFFFF', '#FF9A3D'], life: 0.5, size: 0.5, size1: 0.15, shape: 'star', g: 8, glow: 1.6 }); },
    splash(x, y, z, colors) { burst(x, y + 0.3, z, 26, { speed: 4.5, up: 9, colors, life: 0.9, size: 0.42, size1: 0.14, shape: 'dot', g: 20 }); emit(x, y + 0.25, z, 0, 0, 0, { color: colors[1], life: 0.6, size: 0.6, size1: 4, shape: 'ring', alpha: 0.7 }); },
    bounce(x, y, z) { emit(x, y + 0.1, z, 0, 1.5, 0, { color: '#FFFFFF', life: 0.35, size: 0.8, size1: 3, shape: 'ring', alpha: 0.9 }); dust(x, y, z, 8); },
    sparkle(x, y, z, colors = ['#FFE27A', '#FFF6D0'], n = 9) { burst(x, y, z, n, { speed: 2.6, up: 3, colors, life: 0.6, size: 0.42, size1: 0.05, shape: 'star', g: 4, glow: 2 }); },
    confetti(x, y, z, n = 60) { burst(x, y, z, n, { speed: 6, up: 11, spread: 1.5, colors: ['#D9303A', '#F2B632', '#2FA37A', '#4FA3E0', '#F28AB2', '#FFF6E2'], life: 3.4, size: 0.26, shape: 'paper', g: 6 }); },
    steam(x, y, z, o = {}) { emit(x + R(0.6), y, z + R(0.6), R(0.3), 1.6 + Math.random(), R(0.3), { color: '#FFFFFF', life: 2.4, size: 0.9, size1: 3.4, shape: 'soft', alpha: 0.32, ...o }); },
    update(t, fog) { time = t; material.uniforms.t.value = t; if (fog) { material.uniforms.fogColor.value.copy(fog.color); material.uniforms.fogNear.value = fog.near; material.uniforms.fogFar.value = fog.far; } if (dirty) { aP.needsUpdate = aV.needsUpdate = aC.needsUpdate = aS.needsUpdate = true; dirty = false; } },
    dispose() { scene.remove(mesh); g.dispose(); material.dispose(); },
  };
}
