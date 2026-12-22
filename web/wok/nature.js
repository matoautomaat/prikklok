// WOK WARS: sky, light, ground and water. The pictures come from photos (see
// art/wok/nature.py and art/wok/sources-nature.md); the shaders here lay them
// over the mountain. mountain.js makes the shapes.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { rng } from './course.js';

// where the sun is in the photo of the sky: behind the right shoulder, 48 degrees up
export const SUN = new THREE.Vector3(0.591, 0.743, 0.314).normalize();
const HERE = new URL('./assets/nature/', import.meta.url).href;
const SKYMAX = 2.15, LOW = -9, HIGH = 21; // as in nature.py: the light that white stands for, the degrees peaks.webp covers

// Air and light of the six zones.
const FOG = ['#C9DBE6', '#C2D8D6', '#D3E0E2', '#E3D2C0', '#D5E2F0', '#EBD8B8'];
const SUNS = ['#FFEBCB', '#FFEFD0', '#FFF0DA', '#FFE0B4', '#FFF6EA', '#FFDDA0'];
const AMB = ['#DCEBFA', '#D8EEE0', '#E2F0F2', '#F6E4D4', '#DCEBFF', '#FAEBD2'];
const TINT = [[1, 1, 1], [0.97, 1.02, 1], [1, 1.01, 1.01], [1.08, 0.99, 0.90], [0.98, 1.01, 1.06], [1.13, 1.0, 0.82]];

// The zones along the route, for every shader: 0..5, with a soft border of 16 m.
const ZONES = `uniform float zb[5];
  float zoneOf(float z) { float v = 0.0; for (int i = 0; i < 5; i++) v += 1.0 - smoothstep(zb[i] - 8.0, zb[i] + 8.0, z); return v; }`;
// The colour of the sky in a direction, for what shines.
const SKYAT = `uniform sampler2D sky; uniform vec3 haze, tint;
  vec3 skyAt(vec3 d) { float e = asin(clamp(d.y, 0.0, 1.0)); vec3 c = textureLod(sky, vec2(atan(d.x, -d.z) * 0.159155 + 0.5, e * 0.63662), 0.0).rgb * ${SKYMAX.toFixed(2)}; return mix(c, haze, 0.72 * exp(-e * 7.0)) * tint; }`;

export async function loadNature(renderer, { url = HERE, onTick = () => {} } = {}) {
  const at = f => (typeof url === 'function' ? url(f) : url + f);
  const image = f => new Promise((res, rej) => { const i = new Image(); i.onload = () => { onTick(); res(i); }; i.onerror = () => rej(new Error('wok: ' + f)); i.src = at(f); });
  const [iSky, iFar, iWater, iC, iN, iPuff] = await Promise.all(['sky.webp', 'peaks.webp', 'water.webp', 'ground_c.webp', 'ground_n.webp', 'puffs.webp'].map(image));
  const photo = (i, srgb, mips) => { const t = new THREE.Texture(i); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = mips ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = mips ? 4 : 1; t.needsUpdate = true; return t; };
  const sky = photo(iSky, true, false), far = photo(iFar, true, false), rip = photo(iWater, false, true), puff = photo(iPuff, false, false);
  // eight grounds as layers of one picture: the colour with the height in alpha, and the slopes
  const layers = (() => {
    const n = iC.width, k = Math.round(iC.height / n), cv = document.createElement('canvas'); cv.width = n; cv.height = n * k; const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(iN, 0, 0); const b = g.getImageData(0, 0, n, n * k).data; g.drawImage(iC, 0, 0); const a = g.getImageData(0, 0, n, n * k).data;
    for (let i = 0; i < a.length; i += 4) a[i + 3] = b[i + 2];
    const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(new Uint8Array(d.buffer), n, n, k); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
    return [mk(a, true), mk(b, false)];
  })();
  const mac = spots();

  const zb = { value: [-100, -200, -300, -400, -500] }, wt = { value: 0 }, haze = new THREE.Color(FOG[0]), tint = new THREE.Vector3(1, 1, 1);
  const U = { zb, wt, sky: { value: sky }, haze: { value: haze }, tint: { value: tint }, gC: { value: layers[0] }, gN: { value: layers[1] }, mac: { value: mac }, rip: { value: rip }, sunD: { value: SUN } };
  const fogOf = FOG.map(c => new THREE.Color(c)), sunOf = SUNS.map(c => new THREE.Color(c)), ambOf = AMB.map(c => new THREE.Color(c)), tintOf = TINT.map(c => new THREE.Vector3(...c));

  // ------------------------------------------------------------ the sky
  // One ball round the camera: the photo, the far mountains and the haze over
  // both. The haze goes on last, just like the fog on everything else.
  const skyShader = env => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: !env, toneMapped: !env,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), sky: U.sky, far: { value: far }, tint: U.tint, haze: U.haze, sunD: U.sunD },
    vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D sky, far; uniform vec3 tint, haze, sunD; ${env ? '' : 'uniform vec3 fogColor;'} varying vec3 p;
      void main() {
        vec3 d = normalize(p); float e = asin(clamp(d.y, -1.0, 1.0)), u = atan(d.x, -d.z) * 0.159155 + 0.5;
        vec3 c = texture2D(sky, vec2(u, max(e, 0.002) * 0.63662)).rgb * ${SKYMAX.toFixed(2)} * tint; c = max(vec3(0.0), mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 1.22)) * 1.06;
        float air = mix(0.86 * exp(-max(e, 0.0) * 6.0), 1.0, 1.0 - smoothstep(-0.045, 0.0, e));
        ${env ? `c = mix(c, haze, air); c = mix(c, mix(vec3(0.30, 0.31, 0.26), vec3(0.62, 0.66, 0.70), smoothstep(-0.9, -0.1, e)), 1.0 - smoothstep(-0.06, 0.02, e)); // green land and clouds below
        c += vec3(9.0, 7.6, 5.6) * smoothstep(0.975, 0.997, dot(d, sunD)); gl_FragColor = vec4(c, 1.0);` : `
        vec4 m = texture2D(far, vec2(u, (e * 57.2958 - ${LOW.toFixed(1)}) / ${(HIGH - LOW).toFixed(1)}));
        float a = m.a * step(${LOW.toFixed(1)}, e * 57.2958) * step(e * 57.2958, ${(HIGH - 0.3).toFixed(1)});
        gl_FragColor = vec4(c, 1.0); vec4 rock = vec4(m.rgb * tint * 1.12, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 s = mix(gl_FragColor.rgb, fogColor, air); gl_FragColor = rock;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(mix(s, mix(fogColor, gl_FragColor.rgb, 0.82), a), 1.0);
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;`}
      }` });
  const ballGeo = new THREE.SphereGeometry(800, 48, 24), skyMat = skyShader(false), ball = new THREE.Mesh(ballGeo, skyMat);
  ball.renderOrder = 5; /* after everything solid: only where nothing stands before it */ ball.frustumCulled = false; ball.name = 'sky';

  // what shiny things reflect
  const bake = () => { const s = new THREE.Scene(), m = skyShader(true), b = new THREE.Mesh(ballGeo, m); b.scale.setScalar(0.05); s.add(b); const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(s, 0.012); g.dispose(); m.dispose(); return rt; }; let env = bake();

  // ------------------------------------------------------------ the ground
  // aG: [more of the second ground, steep, light, mist]   aH: [place in a terrace step 0..1, water on it, wet]
  // Two flat layers, and rock from the side where it is steep: 3 to 5 looks at a picture.
  // stone: the same for rocks that are placed many times, light and mist come from their own colours
  const groundOf = {};
  function ground(lite = false, plain = false, stone = 0) { // stone: 1 for rocks, 2 for whole peaks
    const key = (lite ? 'l' : 'h') + (plain ? 'p' : '') + (stone ? 's' + stone : ''); if (groundOf[key]) return groundOf[key];
    const m = lite ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, envMapIntensity: 0.8 }); m.name = stone ? 'stone' : 'ground';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); if (lite) return light(s, plain, stone);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${stone ? 'attribute vec4 color;' : 'attribute vec4 aG; attribute vec3 aH;'} varying vec4 vG; varying vec3 vH, gP, gW;`).replace('#include <begin_vertex>', stone ? `#include <begin_vertex>
        gP = (instanceMatrix * vec4(position, 1.0)).xyz; gW = normalize(mat3(instanceMatrix) * normal); vG = vec4(0.0, ${stone > 1 ? '1.0 - smoothstep(0.62, 0.90, gW.y)' : '1.0 - smoothstep(0.45, 0.80, gW.y)'}, color.r * 1.25, 1.0 - color.a); vH = vec3(0.0, 0.0, ${stone > 1 ? '0.0' : '0.75 * (1.0 - smoothstep(0.0, 0.7, position.y))'}); // dark and damp at the foot` : '#include <begin_vertex>\nvG = aG; vH = aH; gP = position; gW = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        precision highp sampler2DArray; uniform sampler2DArray gC${plain ? '' : ', gN'}; uniform sampler2D mac; uniform float wt; varying vec4 vG; varying vec3 vH, gP, gW; ${ZONES} ${SKYAT}
        const int LA[6] = int[6](0, 1, 0, 4, 5, 7), LB[6] = int[6](2, 0, 6, 1, 3, 0), LC[6] = int[6](${stone ? 3 : 2}, 3, 6, 3, 3, 3);
        const float SB[6] = float[6](0.06, 0.34, 0.22, 0.24, 0.02, 0.30);
        const vec3 POOL[6] = vec3[6](vec3(0.060, 0.075, 0.040), vec3(0.05, 0.10, 0.08), vec3(0.10, 0.40, 0.43), vec3(0.08, 0.07, 0.04), vec3(0.2, 0.4, 0.5), vec3(0.2, 0.16, 0.06));
        vec3 gNor; vec3 gGlow;`).replace('#include <color_fragment>', `
        { vec3 n = normalize(gW); vec2 uv = gP.xz * 0.3125, du = dFdx(uv), dv = dFdy(uv); vec4 q = texture2D(mac, gP.xz * 0.0113 + gP.y * 0.004);
          float zv = min(zoneOf(gP.z), 4.999), k = floor(zv), u = clamp((zv - k - 0.5) * 2.6 + 0.5 + (q.b - 0.5) * 1.5, 0.0, 1.0) * step(0.004, zv - k); int k0 = int(k), k1 = k0 + 1;
          float s0 = smoothstep(0.35, 0.65, SB[k0] + vG.x + (q.r - 0.5) * 0.9), s1 = smoothstep(0.35, 0.65, SB[k1] + vG.x + (q.r - 0.5) * 0.9);
          vec4 w = vec4((1.0 - u) * (1.0 - s0), (1.0 - u) * s0, u * (1.0 - s1), u * s1); ivec4 L = ivec4(LA[k0], LB[k0], LA[k1], LB[k1]);
          int a = 0; for (int i = 1; i < 4; i++) if (w[i] > w[a]) a = i; int b = a == 0 ? 1 : 0; for (int i = 0; i < 4; i++) if (i != a && w[i] > w[b]) b = i;
          vec4 c = textureGrad(gC, vec3(uv, float(L[a])), du, dv); int top = L[a];
          if (w[b] > 0.04) { vec4 c2 = textureGrad(gC, vec3(uv, float(L[b])), du, dv); float t = clamp((c2.a + w[b] * 2.0 - c.a - w[a] * 2.0) * 2.4 + 0.5, 0.0, 1.0); c = mix(c, c2, t); if (t > 0.5) top = L[b]; }
          float st = clamp((vG.y - 0.5) * 2.4 + 0.5 + (c.a - 0.5) * 0.9, 0.0, 1.0); vec3 bend = vec3(0.0);
          ${plain ? '' : 'if (st < 0.98) { vec2 t = textureGrad(gN, vec3(uv, float(top)), du, dv).xy * 2.0 - 1.0; bend = vec3(t.x, 0.0, -t.y) * (1.0 - st) * 0.95; }'}
          vec2 fine = vec2(${['0.21, 0.21', '0.30, 0.30', '0.080, 0.026'][stone]}), ux = vec2(gP.z, -gP.y) * fine, uz = vec2(gP.x, -gP.y) * fine, xa = dFdx(ux), xb = dFdy(ux), za = dFdx(uz), zb2 = dFdy(uz);
          if (st > 0.02) { // from the side
            float px = clamp((abs(n.x) / (abs(n.x) + abs(n.z) + 0.001) - 0.5) * 3.0 + 0.5, 0.0, 1.0), lc = ${stone > 1 ? '3.0' : 'float(u > 0.5 ? LC[k1] : LC[k0])'}; vec4 r = vec4(0.0); if (lc < 2.5) { if (vH.z + (q.b - 0.5) * 0.6 > 0.42) lc = 3.0; else if (q.b + (c.a - 0.5) * 0.5 > 0.40) lc = 0.0; } // rock by the water, grass on the sides of the terraces
            if (px > 0.02) r += textureGrad(gC, vec3(ux, lc), xa, xb) * px; if (px < 0.98) r += textureGrad(gC, vec3(uz, lc), za, zb2) * (1.0 - px);
            ${plain ? '' : 'if (px > 0.5) { vec2 t = textureGrad(gN, vec3(ux, lc), xa, xb).xy * 2.0 - 1.0; bend += vec3(0.0, t.y, t.x) * st * 1.1; } else { vec2 t = textureGrad(gN, vec3(uz, lc), za, zb2).xy * 2.0 - 1.0; bend += vec3(t.x, t.y, 0.0) * st * 1.1; }'}
            c = mix(c, r, st); }
          // spots as large as houses, so it never looks laid with tiles
          vec3 col = c.rgb * (0.70 + 0.60 * q.r) * mix(vec3(1.07, 1.0, 0.86), vec3(0.94, 1.0, 1.06), q.g);
          float wet = vH.z; col *= mix(1.0, 0.46, wet) * vG.z; gGlow = vec3(0.0);
          if (vH.y > 0.02) { // water in the terraces: it shows the sky
            float pw = smoothstep(0.42, 0.58, vH.y * smoothstep(0.02, 0.20, vH.x) * (1.0 - smoothstep(0.90, 1.0, vH.x)) + (q.b - 0.5) * 0.3 + (c.a - 0.5) * 0.3);
            if (pw > 0.0) { vec3 V = normalize(cameraPosition - gP); vec2 rr = texture2D(mac, gP.xz * 0.11 + wt * vec2(0.011, 0.017)).ba - 0.5; vec3 R = reflect(-V, normalize(vec3(rr.x * 0.05, 1.0, rr.y * 0.05))); float F = 0.08 + 0.62 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.8); R.y += 0.12;
              vec3 body = mix(POOL[k0], POOL[k1], u); col = mix(col, mix(body, c.rgb * 0.5, 0.25) * vG.z, pw); gGlow = skyAt(R) * F * pw * mix(0.65, 1.0, vG.z); bend *= 1.0 - pw; n = normalize(mix(n, vec3(0.0, 1.0, 0.0), pw)); } }
          diffuseColor.rgb = col; gNor = normalize(n + bend); }`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gNor, 0.0)).xyz);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gGlow;')
        .replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, vec3(1.0), 0.18), vG.w);\n#endif');
    };
    m.customProgramCacheKey = () => 'wokground' + key; return groundOf[key] = m;
  }

  // The same ground for phones and laptops. How sharp a picture has to be is worked out once
  // for all of them, a slope is seen from one side only, and the zone comes from the corners.
  const LN = Math.log2(iC.width), lg = Math.log2;
  function light(s, plain, stone) {
    const fine = [[0.21, 0.21], [0.30, 0.30], [0.080, 0.026]][stone], sharp = plain ? 0.5 : 0.9;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${ZONES} ${stone ? 'attribute vec4 color;' : 'attribute vec4 aG; attribute vec3 aH;'} varying vec4 vG; varying vec3 vH, gP, gW; varying float gZ;`).replace('#include <begin_vertex>', (stone ? `#include <begin_vertex>
      gP = (instanceMatrix * vec4(position, 1.0)).xyz; gW = normalize(mat3(instanceMatrix) * normal); vG = vec4(0.0, ${stone > 1 ? '1.0 - smoothstep(0.62, 0.90, gW.y)' : '1.0 - smoothstep(0.45, 0.80, gW.y)'}, color.r * 1.25, 1.0 - color.a); vH = vec3(0.0, 0.0, ${stone > 1 ? '0.0' : '0.75 * (1.0 - smoothstep(0.0, 0.7, position.y))'});` : '#include <begin_vertex>\nvG = aG; vH = aH; gP = position; gW = normal;') + '\ngZ = min(zoneOf(gP.z), 4.999);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray gC${plain ? '' : ', gN'}; uniform sampler2D mac; uniform float wt; varying vec4 vG; varying vec3 vH, gP, gW; varying float gZ; ${plain ? 'uniform vec3 haze;' : SKYAT}
      const int LA[6] = int[6](0, 1, 0, 4, 5, 7), LB[6] = int[6](2, 0, 6, 1, 3, 0), LC[6] = int[6](${stone ? 3 : 2}, 3, 6, 3, 3, 3);
      const float SB[6] = float[6](0.06, 0.34, 0.22, 0.24, 0.02, 0.30);
      const vec3 POOL[6] = vec3[6](vec3(0.060, 0.075, 0.040), vec3(0.05, 0.10, 0.08), vec3(0.10, 0.40, 0.43), vec3(0.08, 0.07, 0.04), vec3(0.2, 0.4, 0.5), vec3(0.2, 0.16, 0.06));
      vec3 gNor; vec3 gGlow;`).replace('#include <color_fragment>', `
      { vec3 n = normalize(gW), ex = dFdx(gP), ey = dFdy(gP); vec4 q = texture2D(mac, gP.xz * 0.0113 + gP.y * 0.004);
        float lod = 0.5 * log2(max(dot(ex, ex), dot(ey, ey)) + 1e-9) + ${(LN - sharp).toFixed(2)}, st = clamp((vG.y - 0.5) * 2.4 + 0.5 + (q.a - 0.5) * 0.7, 0.0, 1.0);
        float k = floor(gZ), u = clamp((gZ - k - 0.5) * 2.6 + 0.5 + (q.b - 0.5) * 1.5, 0.0, 1.0) * step(0.004, gZ - k); int k0 = int(k), k1 = k0 + 1, ku = u > 0.5 ? k1 : k0;
        vec2 uv = gP.xz * 0.3125; float lt = lod + ${lg(0.3125).toFixed(3)}; vec4 c = vec4(0.4, 0.4, 0.4, 0.5); vec3 bend = vec3(0.0); int top = 0;
        if (st < 0.98) { // from above: two grounds, one only where the other hardly shows
          float s1 = smoothstep(0.35, 0.65, SB[ku] + vG.x + (q.r - 0.5) * 0.9), s2 = min(s1, 1.0 - s1); int a = s1 > 0.5 ? LB[ku] : LA[ku], b = s1 > 0.5 ? LA[ku] : LB[ku]; top = a;
          float z2 = min(u, 1.0 - u); if (z2 > s2) { s2 = z2; b = u > 0.5 ? LA[k0] : LA[k1]; }
          c = textureLod(gC, vec3(uv, float(a)), lt);
          if (s2 > ${plain ? '0.12' : '0.05'}) { vec4 c2 = textureLod(gC, vec3(uv, float(b)), lt); float t = clamp((c2.a - c.a + s2 * 4.0 - 2.0) * 2.4 + 0.5, 0.0, 1.0); c = mix(c, c2, t); }
        }
        if (st > 0.02) { // from the side
          bool ax = abs(n.x) > abs(n.z); vec2 us = vec2(ax ? gP.z : gP.x, -gP.y) * vec2(${fine[0].toFixed(3)}, ${fine[1].toFixed(3)}); float ls = lod + ${lg(Math.max(...fine)).toFixed(3)}, lc = ${stone > 1 ? '3.0' : 'float(LC[ku])'};
          if (lc < 2.5) { if (vH.z + (q.b - 0.5) * 0.6 > 0.42) lc = 3.0; else if (q.b + (q.a - 0.5) * 0.5 > 0.40) lc = 0.0; } // rock by the water, grass on the sides of the terraces
          c = mix(c, textureLod(gC, vec3(us, lc), ls), st);
          ${plain ? '' : 'if (st > 0.5) { vec2 t = textureLod(gN, vec3(us, lc), ls).xy * 2.0 - 1.0; bend = (ax ? vec3(0.0, t.y, t.x) : vec3(t.x, t.y, 0.0)) * st * 1.1; }'}
        }
        ${plain ? '' : 'if (st <= 0.5) { vec2 t = textureLod(gN, vec3(uv, float(top)), lt).xy * 2.0 - 1.0; bend = vec3(t.x, 0.0, -t.y) * (1.0 - st) * 0.95; }'}
        vec3 col = c.rgb * (0.70 + 0.60 * q.r) * mix(vec3(1.07, 1.0, 0.86), vec3(0.94, 1.0, 1.06), q.g);
        float wet = vH.z; col *= mix(1.0, 0.46, wet) * vG.z; gGlow = vec3(0.0);
        ${stone ? '' : `if (vH.y > 0.02) { // water in the terraces: it shows the sky
          float pw = smoothstep(0.42, 0.58, vH.y * smoothstep(0.02, 0.20, vH.x) * (1.0 - smoothstep(0.90, 1.0, vH.x)) + (q.b - 0.5) * 0.3 + (c.a - 0.5) * 0.3);
          if (pw > 0.0) { vec3 V = normalize(cameraPosition - gP); float up = clamp(V.y, 0.0, 1.0), F = 0.08 + 0.62 * pow(1.0 - up, 2.8);
            vec3 body = mix(POOL[k0], POOL[k1], u), sees = ${plain ? 'mix(haze * 1.05, vec3(0.42, 0.60, 0.86), min(1.0, up * 2.2 + 0.15))' : 'skyAt(vec3(-V.x, V.y + 0.12, -V.z))'}; col = mix(col, mix(body, c.rgb * 0.5, 0.25) * vG.z, pw); gGlow = sees * F * pw * mix(0.65, 1.0, vG.z); bend *= 1.0 - pw; n = normalize(mix(n, vec3(0.0, 1.0, 0.0), pw)); } }`}
        diffuseColor.rgb = col; gNor = normalize(n + bend); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gNor, 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gGlow;')
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, vec3(1.0), 0.18), vG.w);\n#endif');
  }

  // ------------------------------------------------------------ leaves and grass
  // cards with a clear background. They are lit as one round crown, from both sides, and move a little.
  const leafOf = {};
  function leaf(lite, map) {
    const key = lite ? 'l' : 'h'; if (leafOf[key]) return leafOf[key];
    const o = { map, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true, alphaToCoverage: true }, m = lite ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial({ ...o, roughness: 0.92, metalness: 0, envMapIntensity: 0.9 }); m.name = 'leaf';
    m.onBeforeCompile = s => {
      s.uniforms.wt = wt;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wt; varying float vT;').replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 o = vec3(0.0);
          #ifdef USE_INSTANCING
            o = instanceMatrix[3].xyz;
          #endif
          vT = fract(sin(dot(o.xz, vec2(12.9898, 78.233))) * 43758.5453); float h = min(position.y, 6.0), a = wt * 1.15 + o.x * 0.23 + o.z * 0.17;
          transformed.x += (sin(a) + 0.5 * sin(a * 2.3 + position.z)) * 0.012 * h; transformed.z += sin(a * 0.8 + 2.0) * 0.010 * h; transformed.y += sin(wt * 3.1 + position.x * 2.6 + position.z * 3.3) * 0.02 * min(1.0, h); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          { vec2 q = vMapUv * 1024.0; float l = max(0.0, 0.5 * log2(max(dot(dFdx(q), dFdx(q)), dot(dFdy(q), dFdy(q))))); diffuseColor.a *= 1.0 + l * 0.24; } // small far away: keep the leaves closed`)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.25 * mix(vec3(0.84, 0.90, 0.98), vec3(1.16, 1.06, 0.88), vT);')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; float faceDirection = 1.0;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.09;');
    };
    m.customProgramCacheKey = () => 'wokleaf' + key; return leafOf[key] = m;
  }

  // ------------------------------------------------------------ running water
  // aW: [place along the current, foam, depth 0..1]. The place along the current grows slowly where the
  // water is fast, so the pattern is drawn out on the falls all by itself.
  const waterOf = {};
  function water(lite = false, plain = false) { // plain: for phones, half the looks at the pictures
    const key = (lite ? 'l' : 'h') + (plain ? 'p' : ''); if (waterOf[key]) return waterOf[key];
    const m = lite ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0, envMapIntensity: 0 }); m.name = 'water';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aW; varying vec3 vW, gP, gW; varying float gZ;\n' + ZONES).replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = aW; gP = position; gW = normal; gZ = min(zoneOf(gP.z), 4.999);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        precision highp sampler2DArray; uniform sampler2DArray gC; uniform sampler2D rip, mac; uniform float wt; uniform vec3 sunD; varying vec3 vW, gP, gW; varying float gZ; ${plain ? 'uniform vec3 haze;' : SKYAT}
        const vec3 DEEP[6] = vec3[6](vec3(0.030, 0.105, 0.085), vec3(0.012, 0.115, 0.085), vec3(0.045, 0.34, 0.37), vec3(0.030, 0.075, 0.062), vec3(0.045, 0.24, 0.36), vec3(0.040, 0.115, 0.105));
        const vec3 EDGE[6] = vec3[6](vec3(0.13, 0.20, 0.11), vec3(0.07, 0.27, 0.17), vec3(0.30, 0.62, 0.58), vec3(0.15, 0.15, 0.085), vec3(0.34, 0.58, 0.68), vec3(0.21, 0.22, 0.12));
        const float CLEAR[6] = float[6](0.55, 0.45, 0.12, 0.75, 0.30, 0.35); // how much of the bed you see
        vec3 gNor; vec3 gGlow;`).replace('#include <color_fragment>', `
        { float zv = gZ, k = floor(zv), u = zv - k; int k0 = int(k), k1 = k0 + 1;
          float s = vW.x - wt * 2.6; vec3 a = texture2D(rip, vec2(gP.x * 0.10, s * 0.085)).rgb, b = texture2D(rip, vec2(gP.x * 0.21 + 0.37, s * 0.19 - wt * 0.05)).rgb;
          vec2 sl = (a.xy + b.xy - 1.0); vec3 n = normalize(gW), N = normalize(n + vec3(sl.x, 0.0, -sl.y) * 0.62), V = normalize(cameraPosition - gP);
          float dep = vW.z, see = mix(CLEAR[k0], CLEAR[k1], u); vec3 body = mix(mix(EDGE[k0], EDGE[k1], u), mix(DEEP[k0], DEEP[k1], u), dep);
          ${plain ? 'body *= 1.0 + see * (1.0 - dep * 0.72) * (a.b * 0.9 - 0.5);' : 'vec3 bed = texture(gC, vec3((gP.xz + sl * 0.7) * 0.22, 3.0)).rgb; body = mix(body, body * (0.35 + bed * 3.2), see * (1.0 - dep * 0.72));'}
          float red = max(0.0, 1.0 - abs(zv - 3.0)); // maple leaves that float along
          if (red > 0.01) { vec3 l = texture(gC, vec3(vec2(gP.x, s * 0.92) * 0.20 + sl * 0.02, 4.0)).rgb; float q = texture2D(mac, vec2(gP.x, s * 0.92) * 0.031).b; float lf = smoothstep(0.16, 0.30, l.r - l.g * 1.2) * smoothstep(0.50, 0.66, q + (1.0 - dep) * 0.13) * red; body = mix(body, l * 1.15, lf); }
          float f = vW.y, fall = 1.0 - smoothstep(0.6, 0.92, n.y); ${plain ? 'vec3 st = b;' : 'vec3 st = texture2D(rip, vec2(gP.x * 0.33, s * 0.11)).rgb;'} float web = mix(a.b * 0.75 + b.b * 0.7, st.b * 1.1 + a.b * 0.35, fall), foam = smoothstep(0.0, 0.42, web * 0.9 - (1.0 - f) * 1.02) * min(1.0, 0.55 + 0.45 * f); foam = mix(foam, f * clamp(0.22 + web * 0.62, 0.0, 1.0), fall); foam = min(foam, 1.0);
          float ndv = clamp(dot(N, V), 0.0, 1.0), F = 0.04 + 0.62 * pow(1.0 - ndv, 3.4); vec3 R = reflect(-V, N); R.y = abs(R.y);
          float gold = max(0.0, zv - 4.0), g = pow(max(dot(R, sunD), 0.0), 90.0);
          gGlow = (${plain ? 'mix(haze * 1.05, vec3(0.42, 0.60, 0.86), min(1.0, R.y * 1.6 + 0.1))' : 'skyAt(R)'} * mix(vec3(1.0), vec3(1.25, 0.98, 0.62), gold) * F * (1.0 + gold * 0.7) + vec3(1.0, 0.9, 0.7) * g * 1.3) * (1.0 - foam);
          diffuseColor.rgb = mix(body, vec3(0.80, 0.86, 0.88), foam); gNor = normalize(mix(n, N, 0.75)); }`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gNor, 0.0)).xyz);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gGlow;');
    };
    m.customProgramCacheKey = () => 'wokwater' + key; return waterOf[key] = m;
  }

  // ------------------------------------------------------------ the sea of clouds below
  // A soft floor of mist (aC: light on the tops), and clouds out of the photo that float in it.
  const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
  const cloudMat = new THREE.ShaderMaterial({ fog: true, uniforms: { ...fogU(), mac: U.mac, wt: U.wt },
    vertexShader: 'attribute float aC; varying float vC, vD; varying vec2 gP; void main() { vC = aC; gP = position.xz; vec4 v = modelViewMatrix * vec4(position, 1.0); vD = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform sampler2D mac; uniform float wt; uniform vec3 fogColor; varying float vC, vD; varying vec2 gP;
      void main() { vec2 p = gP * 0.0042 + wt * vec2(0.0006, 0.0009); float a = texture2D(mac, p).a, b = texture2D(mac, p * 2.7 + 0.3 - wt * 0.0011).a, t = clamp(vC * 0.5 + a * 0.55 + b * 0.35 - 0.22, 0.0, 1.0);
        gl_FragColor = vec4(mix(mix(fogColor * vec3(0.80, 0.85, 0.92), mix(fogColor, vec3(1.0), 0.62), smoothstep(0.1, 0.9, t)), fogColor, smoothstep(60.0, 480.0, vD)), 1.0); }` });
  cloudMat.name = 'clouds';
  // one card for each cloud, always turned to you. aP: [x, y, z, width]   aQ: [picture 0..3, turned round, how thick, steam that rises]
  const puffMat = new THREE.ShaderMaterial({ fog: true, transparent: true, depthWrite: false, uniforms: { ...fogU(), puff: { value: puff }, wt: U.wt },
    vertexShader: `attribute vec4 aP, aQ; uniform float wt; varying vec2 vU; varying float vA, vD;
      void main() { vec3 c = aP.xyz; float w = aP.w, h = w * 0.46, life = fract(wt * 0.055 + aQ.x * 0.37 + aP.x * 0.113); c.x += sin(wt * 0.021 + aP.z) * 7.0 * (1.0 - aQ.w); c.y += life * 7.0 * aQ.w; w *= 1.0 + life * 0.9 * aQ.w; h *= 1.0 + life * 1.6 * aQ.w;
        vec3 to = cameraPosition - c; vec2 f = normalize(to.xz); c += vec3(f.y, 0.0, -f.x) * position.x * w; c.y += (position.y + 0.32) * h;
        float cell = floor(mod(aQ.x, 4.0)); vU = (vec2(mod(cell, 2.0), 1.0 - floor(cell * 0.5)) + vec2(aQ.y > 0.5 ? 0.5 - position.x : position.x + 0.5, position.y + 0.5) * 0.984 + 0.008) * 0.5;
        vec4 v = viewMatrix * vec4(c, 1.0); vD = -v.z; vA = aQ.z * smoothstep(w * 0.25, w * 0.9, length(to)) * mix(1.0, smoothstep(0.0, 0.25, life) * (1.0 - smoothstep(0.45, 1.0, life)), aQ.w); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform sampler2D puff; uniform vec3 fogColor; varying vec2 vU; varying float vA, vD;
      void main() { vec4 t = texture2D(puff, vU); float a = t.a * vA; if (a < 0.01) discard; gl_FragColor = vec4(mix(mix(fogColor * vec3(0.74, 0.79, 0.88), mix(fogColor, vec3(1.0), 0.85), t.r), fogColor, smoothstep(40.0, 480.0, vD) * 0.8), a); }` });
  puffMat.name = 'puffs';

  return {
    env: env.texture, rebake() { env = bake(); return env.texture; }, sky: ball, ground, water, leaf, stone: (lite, plain, big) => ground(lite, plain, big ? 2 : 1), clouds: cloudMat, puffs: puffMat, spots: mac, uniforms: U, haze, fogOf, sunOf, ambOf,
    // where the zones of this course begin and end
    land(C) { zb.value = [1, 2, 3, 4, 5].map(k => C.zones.find(z => z.k === k)?.z1 ?? -1e5); },
    setTime(t) { wt.value = t % 3600; },
    // zone 0..5: the air slowly takes its colour. amount: 0..1, how far to go now
    mood(k, amount = 1) { haze.lerp(fogOf[k], amount); tint.lerp(tintOf[k], amount); },
    dispose() { for (const m of [...Object.values(groundOf), ...Object.values(waterOf), ...Object.values(leafOf), skyMat, cloudMat, puffMat]) m.dispose(); for (const t of [sky, far, rip, puff, mac, ...layers]) t.dispose(); ballGeo.dispose(); env.dispose(); },
  };
}

// Soft spots of every size, going round: r and g large, b middle, a like a cloud.
function spots(n = 128) {
  const d = new Uint8Array(n * n * 4), R = rng(5), grid = q => Array.from({ length: q * q }, R);
  const L = [[[3, 0.6], [6, 0.3], [13, 0.2]], [[2, 0.6], [5, 0.4]], [[8, 0.45], [16, 0.35], [32, 0.2]], [[4, 0.42], [8, 0.27], [16, 0.17], [32, 0.09], [64, 0.05]]].map(l => l.map(([q, w]) => [q, w, grid(q)]));
  L.forEach((l, c) => {
    const f = new Float32Array(n * n); let lo = 9, hi = -9;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0;
      for (const [q, w, g] of l) { const x = i / n * q, y = j / n * q, a = Math.floor(x), b = Math.floor(y), u = x - a, t = y - b, su = u * u * (3 - 2 * u), st = t * t * (3 - 2 * t), at = (p, r) => g[(r % q) * q + p % q]; v += w * ((at(a, b) * (1 - su) + at(a + 1, b) * su) * (1 - st) + (at(a, b + 1) * (1 - su) + at(a + 1, b + 1) * su) * st); }
      f[j * n + i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < n * n; i++) d[i * 4 + c] = (f[i] - lo) / (hi - lo) * 255;
  });
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
