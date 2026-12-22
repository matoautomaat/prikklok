// WOK WARS: particles. One ring buffer of sprites that the graphics card moves
// by itself; the game only says where and how each one starts. Dust, snow and
// steam are little clouds that the sun lights from its own side; droplets,
// sparks and wind are drawn out along the way they fly.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';

const N = 1800;
const SHAPE = { soft: 0, dot: 1, star: 2, ring: 3, petal: 4, puff: 5, paper: 6, streak: 7, chip: 8, splinter: 9, drop: 10, flake: 11, spark: 12, ripple: 13 };
const WOOD = ['#8A6B48', '#B08F64', '#5F4731'], STONE = ['#8C8273', '#6E665A', '#A69C8B'], ICE = ['#DDF2FB', '#A9D3E8', '#FFFFFF'], SNOW = ['#FFFFFF', '#EAF2FA'], DUST = ['#CDBB9C', '#B9A482'], LEAF = ['#7C8B3A', '#A8752E', '#5E7A35'];

// Four small clouds in one picture: which way each point looks (red, green) and how thick it is (blue).
function clouds() {
  const n = 64, S = n * 2, d = new Uint8Array(S * S * 4), h = new Float32Array(n * n); let a = 7;
  const R = () => { a = Math.imul(a ^ (a >>> 15), 0x2C1B3C6D) + 0x6D2B79F5 | 0; return ((a ^ (a >>> 13)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) {
    const l = [[0, 0, 0.5]]; for (let i = 0; i < 30; i++) { const q = i / 26 * 6.283 * 3.2 + R(), r = 0.66 * Math.sqrt(R()); l.push([Math.cos(q) * r, Math.sin(q) * r, (0.36 - r * 0.26) * (0.65 + R() * 0.6)]); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * 2 - 1, y = (j + 0.5) / n * 2 - 1; let v = 0; for (const [p, q, r] of l) { const e = 1 - ((x - p) ** 2 + (y - q) ** 2) / (r * r); if (e > 0) v += e * e * r * 1.1; } h[j * n + i] = 1 - Math.exp(-v * 1.5); }
    const at = (i, j) => h[Math.max(0, Math.min(n - 1, j)) * n + Math.max(0, Math.min(n - 1, i))];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = (((c >> 1) * n + j) * S + (c & 1) * n + i) * 4, gx = (at(i - 1, j) - at(i + 1, j)) * n / 4, gy = (at(i, j - 1) - at(i, j + 1)) * n / 4, m = Math.hypot(gx, gy, 0.55);
      d[k] = 128 + gx / m * 127; d[k + 1] = 128 + gy / m * 127; d[k + 2] = Math.min(255, at(i, j) * 300); d[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(d, S, S); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export function createFx(scene, { max = N } = {}) {
  const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
  g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
  const mk = name => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  const all = [mk('aP'), mk('aV'), mk('aC'), mk('aS')], [aP, aV, aC, aS] = all; // pos+birth, vel+life, colour+alpha, size0,size1,gravity,shape+spin
  for (let i = 0; i < max; i++) aP.array[i * 4 + 3] = -99;
  g.instanceCount = max;
  const puffs = clouds();
  const material = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, puffs: { value: puffs }, sun: { value: new THREE.Vector3(0.52, 1, 0.38).normalize() }, fogColor: { value: new THREE.Color() }, fogNear: { value: 40 }, fogFar: { value: 200 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, // sparks add their light, the rest covers
    vertexShader: `
      uniform float t; uniform vec3 sun; attribute vec4 aP, aV, aC, aS; varying vec2 vUv, vT; flat varying vec4 vC; flat varying vec3 vL; flat varying float vK, vShape, vR; varying float vD;
      void main() {
        float age = t - aP.w, k = age / aV.w, s = floor(aS.w), r = fract(aS.w); vK = k; vUv = uv; vC = aC; vShape = s; vR = r; vL = vec3(0.0); vT = (uv * 0.94 + 0.03 + floor(fract(vec2(r * 97.0, r * 61.0)) * 2.0)) * 0.5;
        if (k < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float drag = s == 5.0 || s == 0.0 ? 1.8 : s == 11.0 ? 1.2 : s == 7.0 ? 0.05 : 0.6, slow = exp(-drag * age);
        vec3 p = aP.xyz + aV.xyz * (1.0 - slow) / drag + vec3(0.0, -0.5 * aS.z * age * age, 0.0);
        if (s == 4.0 || s == 6.0 || s == 11.0) p.xz += vec2(sin(age * 3.0 + aP.x * 7.0), cos(age * 2.6 + aP.z * 5.0)) * 0.35 * min(1.0, age);
        float size = mix(aS.x, aS.y, 1.0 - (1.0 - k) * (1.0 - k));
        if (s == 13.0) { vec4 m = modelViewMatrix * vec4(p + vec3(position.x, 0.0, -position.y) * size, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; return; } // flat on the water
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vD = -mv.z;
        vec2 q = position.xy;
        if (s == 7.0 || s == 10.0 || s == 12.0) { // along its way
          vec2 v = (viewMatrix * vec4(aV.xyz * slow + vec3(0.0, -aS.z * age, 0.0), 0.0)).xy; float l = length(v); v = l > 0.01 ? v / l : vec2(0.0, 1.0);
          float w = s == 7.0 ? aS.x : size, len = s == 7.0 ? aS.y * min(1.0, k * 5.0) : size * (1.0 + min(l, 16.0) * (s == 12.0 ? 0.28 : 0.17));
          mv.xy += v * q.y * len + vec2(v.y, -v.x) * q.x * w;
        } else {
          float a = r * 6.283 + age * (s == 6.0 ? 5.0 : s == 4.0 ? 2.0 : s == 8.0 || s == 9.0 ? 6.0 : 0.6) * (r > 0.5 ? 1.0 : -1.0);
          if (s == 6.0) q.x *= cos(age * 9.0 + aP.y);
          if (s == 8.0 || s == 9.0 || s == 4.0) { float c = cos(age * (7.0 + 5.0 * r) + r * 40.0); q.x *= mix(0.35, 1.0, abs(c)); vL.x = c; }
          mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); q = m * q;
          if (s == 5.0 || s == 0.0) { vL = (viewMatrix * vec4(sun, 0.0)).xyz; vL.xy = vL.xy * m; }
          mv.xy += q * size;
        }
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D puffs; uniform vec3 fogColor; uniform float fogNear, fogFar; varying vec2 vUv, vT; flat varying vec4 vC; flat varying vec3 vL; flat varying float vK, vShape, vR; varying float vD;
      void main() {
        vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = 0.0, add = 0.0; vec3 c = vC.rgb;
        if (vShape == 5.0 || vShape == 0.0) { // a little cloud: lit from the sun's side, and it falls apart into wisps
          vec4 q = texture2D(puffs, vT);
          vec3 n = vec3(q.xy * 2.0 - 1.0, 0.0); n.z = sqrt(max(0.05, 1.0 - dot(n.xy, n.xy)));
          float cut = 0.04 + vK * vK * 0.6, l = dot(n, vL); a = smoothstep(cut, cut + 0.45, q.z) * smoothstep(1.0, 0.75, r);
          c *= mix(vec3(0.66, 0.70, 0.80), vec3(1.10, 1.07, 1.0), smoothstep(-0.55, 0.85, l)); if (vShape == 0.0) { a *= 0.9; c = mix(c, vC.rgb, 0.5); }
        }
        else if (vShape == 1.0) a = smoothstep(1.0, 0.8, r);
        else if (vShape == 2.0) { float s = 1.0 - (abs(p.x) + abs(p.y)) - abs(p.x * p.y) * 5.0; a = smoothstep(0.0, 0.25, s + 0.12); }
        else if (vShape == 3.0) a = smoothstep(1.0, 0.9, r) * smoothstep(0.62, 0.9, r);
        else if (vShape == 4.0) { vec2 q = vec2(p.x * (1.5 + 0.5 * p.y), p.y); a = smoothstep(1.0, 0.86, length(q)); c *= (0.78 + 0.34 * vUv.y) * (0.75 + 0.35 * abs(vL.x)) * (1.0 - 0.22 * smoothstep(0.12, 0.0, abs(p.x))); }
        else if (vShape == 6.0) a = step(max(abs(p.x), abs(p.y) * 1.4), 0.9);
        else if (vShape == 7.0) a = smoothstep(1.0, 0.0, abs(p.x)) * smoothstep(1.0, 0.1, abs(p.y));
        else if (vShape == 8.0) { float w = atan(p.y, p.x); a = smoothstep(0.03, -0.05, r - 0.62 - 0.2 * abs(sin(w * 1.5 + vR * 20.0)) - 0.12 * sin(w * 4.0 + vR * 50.0)); c *= 0.55 + 0.5 * abs(vL.x) + 0.35 * step(0.1, p.x + p.y * 0.6 - 0.3 * vR); }
        else if (vShape == 9.0) { a = step(abs(p.x) * 5.0, (1.0 - abs(p.y)) * 1.7 + 0.25 * sin(p.y * 30.0 + vR * 40.0)) * step(abs(p.x), 0.3) ; c *= 0.6 + 0.5 * abs(vL.x) + 0.25 * step(0.0, p.x); }
        else if (vShape == 10.0) { a = smoothstep(1.0, 0.72, r) * 0.9; c = mix(c, vec3(1.0), 0.75 * smoothstep(0.5, 0.0, length(p - vec2(0.2, 0.3))) + 0.25 * smoothstep(0.5, 1.0, r)); }
        else if (vShape == 11.0) a = smoothstep(1.0, 0.25, r);
        else if (vShape == 12.0) { a = smoothstep(1.0, 0.0, abs(p.x)) * smoothstep(1.0, 0.2, abs(p.y)); add = 1.0; }
        else { float w = 1.0 - 0.35 * vK, e = 0.05 * sin(atan(p.y, p.x) * 7.0 + vR * 30.0); a = (smoothstep(1.0, 0.9, r + e) * smoothstep(w - 0.3, 0.92, r + e) + 0.6 * smoothstep(0.62, 0.54, r - e) * smoothstep(0.36, 0.54, r - e)); }
        bool whole = vShape == 6.0 || vShape == 2.0 || vShape == 8.0 || vShape == 9.0 || vShape == 4.0 || vShape == 10.0;
        a *= vC.a * (whole ? smoothstep(1.0, 0.8, vK) : vShape == 5.0 ? smoothstep(0.0, 0.06, vK) * smoothstep(1.0, 0.35, vK) : smoothstep(0.0, 0.08, vK) * (1.0 - vK));
        a *= smoothstep(0.4, 2.0, vD);
        if (a < 0.01) discard;
        float fog = smoothstep(fogNear, fogFar, vD); c = mix(c, fogColor * (1.0 - add), fog);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - add));
      }`,
  });
  const mesh = new THREE.Mesh(g, material); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
  let head = 0, from = 0, fresh = 0, time = 0; const col = new THREE.Color();
  function emit(x, y, z, vx, vy, vz, o) {
    const i = head; head = (head + 1) % max; fresh++;
    aP.setXYZW(i, x, y, z, time); aV.setXYZW(i, vx, vy, vz, o.life);
    col.set(o.color); const b = o.glow || 1; aC.setXYZW(i, col.r * b, col.g * b, col.b * b, o.alpha ?? 1);
    aS.setXYZW(i, o.size, o.size1 ?? o.size, o.g ?? 0, SHAPE[o.shape || 'soft'] + Math.random() * 0.99);
  }
  // only what is new goes to the graphics card
  function send() {
    const n = Math.min(fresh, max), a = n < max ? from : 0, k = Math.min(n, max - a);
    for (const b of all) { if (b.updateRanges.length > 8) { b.clearUpdateRanges(); b.addUpdateRange(0, max * 4); } else { b.addUpdateRange(a * 4, k * 4); if (n > k) b.addUpdateRange(0, (n - k) * 4); } b.needsUpdate = true; } // three.js forgets the ranges once they are sent
    from = head; fresh = 0;
  }
  const R = (a = 1) => (Math.random() * 2 - 1) * a, pick = a => a[(Math.random() * a.length) | 0];
  // a burst of n sprites going outwards
  function burst(x, y, z, n, { speed = 3, up = 2, spread = 0.2, colors = ['#fff'], life = 0.6, ...o }) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = speed * (0.4 + Math.random() * 0.6); emit(x + R(spread), y + R(spread * 0.5), z + R(spread), Math.cos(a) * s, up * (0.4 + Math.random() * 0.8), Math.sin(a) * s, { ...o, life: life * (0.7 + Math.random() * 0.5), color: pick(colors) }); }
  }
  const dust = (x, y, z, n = 6, c = ['#F1E7D2', '#DCCBAA']) => burst(x, y + 0.1, z, n, { speed: 2.4, up: 0.8, colors: c, life: 0.62, size: 0.26, size1: 0.85, shape: 'puff', alpha: 0.6 });
  const ripple = (x, y, z, size, color = '#FFFFFF', life = 0.9) => emit(x, y, z, 0, 0, 0, { color, life, size: size * 0.2, size1: size, shape: 'ripple', alpha: 0.75 });
  const chips = (x, y, z, n, colors = STONE, o = {}) => burst(x, y, z, n, { speed: 3.4, up: 5, spread: 0.4, colors, life: 0.95, size: 0.2, shape: 'chip', g: 15, ...o });
  return {
    emit, burst, dust, ripple, chips, colors: { WOOD, STONE, ICE, SNOW, DUST, LEAF },
    // broken wood
    splinters(x, y, z, n = 10, colors = WOOD) { burst(x, y, z, n, { speed: 3.4, up: 5, spread: 0.7, colors, life: 0.95, size: 0.5, shape: 'splinter', g: 14 }); burst(x, y, z, Math.ceil(n / 3), { speed: 1.6, up: 0.9, spread: 0.6, colors: DUST, life: 0.7, size: 0.4, size1: 1.2, shape: 'puff', alpha: 0.5 }); },
    // a cloud of powder snow with flakes in it
    snow(x, y, z, n = 8, speed = 2.6) { burst(x, y, z, n, { speed, up: 1.8, spread: 0.4, colors: SNOW, life: 0.85, size: 0.4, size1: 1.3, shape: 'puff', alpha: 0.75, g: 1 }); burst(x, y, z, n, { speed: speed * 1.4, up: 3.6, spread: 0.4, colors: SNOW, life: 1, size: 0.1, shape: 'flake', g: 6 }); },
    leaves(x, y, z, n = 6, colors = LEAF) { burst(x, y, z, n, { speed: 2.2, up: 2.6, spread: 0.6, colors, life: 1.8, size: 0.26, shape: 'petal', g: 2.6 }); },
    sparks(x, y, z, n = 10) { burst(x, y, z, n, { speed: 5, up: 4.5, spread: 0.1, colors: ['#FFD27A', '#FF9A3D'], life: 0.45, size: 0.07, size1: 0.02, shape: 'spark', g: 13, glow: 2.4 }); },
    hit(x, y, z) {
      emit(x, y, z, 0, 0, 0, { color: '#FFF6DE', life: 0.24, size: 0.5, size1: 2.8, shape: 'ring', alpha: 0.9 });
      burst(x, y, z, 7, { speed: 3.4, up: 1.6, colors: ['#F6EBD4', '#E2D2B2'], life: 0.6, size: 0.45, size1: 1.2, shape: 'puff', alpha: 0.7 });
      burst(x, y, z, 6, { speed: 5.5, up: 4.5, colors: ['#FFE27A', '#FFFFFF'], life: 0.5, size: 0.42, size1: 0.12, shape: 'star', g: 9, glow: 1.5 });
      burst(x, y, z, 9, { speed: 8, up: 5, spread: 0.1, colors: ['#FFD27A', '#FF9A3D'], life: 0.4, size: 0.08, size1: 0.02, shape: 'spark', g: 12, glow: 2.2 });
    },
    splash(x, y, z, colors) {
      burst(x, y + 0.2, z, 26, { speed: 3.2, up: 9.5, colors: [colors[1], colors[1], colors[0]], life: 1, size: 0.095, size1: 0.05, shape: 'drop', g: 19, alpha: 0.85 });
      burst(x, y + 0.2, z, 14, { speed: 5.6, up: 4.6, spread: 0.4, colors: [colors[1], colors[1], colors[0]], life: 0.7, size: 0.075, size1: 0.04, shape: 'drop', g: 17, alpha: 0.85 });
      burst(x, y + 0.2, z, 5, { speed: 2.4, up: 2.4, spread: 0.6, colors: [colors[1]], life: 0.7, size: 0.5, size1: 1.6, shape: 'puff', alpha: 0.42, g: 4 });
      burst(x, y + 0.4, z, 4, { speed: 0.7, up: 5.2, spread: 0.35, colors: [colors[1]], life: 0.6, size: 0.35, size1: 0.95, shape: 'puff', alpha: 0.5, g: 7 });
      ripple(x, y + 0.12, z, 4.4, colors[1], 0.9); ripple(x, y + 0.1, z, 2.6, colors[1], 0.6);
    },
    bounce(x, y, z) { emit(x, y + 0.1, z, 0, 1.5, 0, { color: '#FFFFFF', life: 0.35, size: 0.8, size1: 3, shape: 'ring', alpha: 0.7 }); dust(x, y, z, 8); },
    sparkle(x, y, z, colors = ['#FFE27A', '#FFF6D0'], n = 9) { burst(x, y, z, n, { speed: 2.6, up: 3, colors, life: 0.6, size: 0.36, size1: 0.05, shape: 'star', g: 4, glow: 1.8 }); },
    confetti(x, y, z, n = 60) { burst(x, y, z, n, { speed: 6, up: 11, spread: 1.5, colors: ['#D9303A', '#F2B632', '#2FA37A', '#4FA3E0', '#F28AB2', '#FFF6E2'], life: 3.4, size: 0.26, shape: 'paper', g: 6 }); },
    steam(x, y, z, o = {}) { emit(x + R(0.6), y, z + R(0.6), R(0.3), 1.6 + Math.random(), R(0.3), { color: '#FFFFFF', life: 2.6, size: 1.1, size1: 4, shape: 'soft', alpha: 0.42, ...o }); },
    update(t, fog) { time = t; material.uniforms.t.value = t; if (fog) { material.uniforms.fogColor.value.copy(fog.color); material.uniforms.fogNear.value = fog.near; material.uniforms.fogFar.value = fog.far; } if (fresh) send(); },
    dispose() { scene.remove(mesh); g.dispose(); quad.dispose(); puffs.dispose(); material.dispose(); },
  };
}
