// WOK WARS: everything you see. Builds the giant kitchen around a course and
// draws the race; it never decides anything about the race itself.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { loadAssets } from './assets.js';
import { createFx } from './fx.js';
import { createChefs } from './chefs.js';
import { rng, SAUCE_Y, WORKTOP_Y } from './course.js';
import { DT } from './sim.js';

const TAU = Math.PI * 2;
export const QUALITY = {
  high: { dpr: 1.75, shadow: 2048, msaa: 4, bloom: true, swarm: 1, decor: 1, fx: 1, tiny: 0.007, lo: 0.032 },
  medium: { dpr: 1.4, shadow: 1024, msaa: 2, bloom: true, swarm: 0.6, decor: 0.8, fx: 0.7, tiny: 0.011, lo: 0.055 },
  low: { dpr: 1, shadow: 0, msaa: 0, bloom: false, swarm: 0.3, decor: 0.5, fx: 0.4, tiny: 0.018, lo: 0.09 },
};
// The mood of each zone: air, light and the liquid in its basin.
const ZONE = [
  { fog: '#E3A35E', sun: '#FFE3B4', amb: '#FFE9CF', liquid: '#5A2412', floor: 'walnut', steam: 0.2 },
  { fog: '#A9CBD6', sun: '#FFF4E0', amb: '#E8F4FF', liquid: '#2F9FC0', floor: 'steel', steam: 0.2 },
  { fog: '#A5D3B8', sun: '#FFF0CC', amb: '#E2FFF0', liquid: '#53B99A', floor: 'jade', steam: 1 },
  { fog: '#E2814E', sun: '#FFD09A', amb: '#FFD9C4', liquid: '#D8290F', floor: 'walnut', steam: 0.7 },
  { fog: '#9CCDEC', sun: '#F2FBFF', amb: '#D8F0FF', liquid: '#6CC6EA', floor: 'tile', steam: 0.4 },
  { fog: '#EDB04F', sun: '#FFDC9A', amb: '#FFE6BE', liquid: '#F0A21C', floor: 'lacquer', steam: 0.3 },
];
const SPLASH = [['#5A2412', '#A85A34'], ['#58C8E8', '#FFFFFF'], ['#7CDCC0', '#FFFFFF'], ['#E03A18', '#FFB067'], ['#A8E4FF', '#FFFFFF'], ['#F0A21C', '#FFE9A6']];
// real size of the models: [radius or half width, height, half depth]
const BASE = { board: [3.3, 0.7], dumpling: [1.55, 1.1], wok: [9.5, 1], hub: [1.5, 1.7], steamer: [1.65, 1.3], mill: [0.75, 3], popcorn: [1.35, 0.4], jar: [0.88, 2.7], jar2: [0.88, 2.7], plate: [2.1, 0.5], tofu: [0.7, 1.1, 0.7], tofuraft: [1.8, 0.8, 1.4], tray: [2.1, 0.35, 1.7], sugar: [1.2, 1.6, 1.2], icecube: [1, 1.5, 1] };
const MODEL = { tofuround: 'dumpling' };
// what the large surfaces are made of, and their edge
const SURF = {
  counter: ['tile', '#FFFFFF', 'red'], start: ['walnut', '#FFFFFF', 'red'], cloth: ['cloth', '#FFFFFF', 'gold'], tiles: ['jade', '#FFFFFF', 'gold'],
  pin: ['bamboo', '#FFFFFF', null], chop: ['lacquer', '#FFFFFF', null], pan: ['steel', '#FFFFFF', 'dark'], shelf: ['lacquer', '#FFFFFF', 'gold'], shelfwall: ['weave', '#FFFFFF', null],
  ice: ['ice', '#FFFFFF', 'frost'], noodle: ['noodle', '#FFFFFF', null], floured: ['flour', '#FFFFFF', 'gold'], slide: ['steel', '#BFE9FF', 'gold'], finish: ['lacquer', '#B08E8A', 'gold'], wood: ['walnut', '#FFFFFF', null],
  belt: ['belt', '#FFFFFF', 'dark'], beltback: ['belt', '#FF9A86', 'dark'],
};
const EDGE = { red: ['#B3202A', 0.35, 0], gold: ['#E0A63A', 0.3, 1], dark: ['#33363C', 0.45, 0.8], frost: ['#E9F8FF', 0.25, 0.1] };
const STEP = { counter: 'tile', tiles: 'tile', plate: 'porcelain', hub: 'porcelain', cloth: 'cloth', ice: 'ice', icecube: 'ice', belt: 'rubber', beltback: 'rubber', pan: 'steel', wok: 'steel', slide: 'steel', popcorn: 'steel', pin: 'bamboo', steamer: 'bamboo', noodle: 'soft', dumpling: 'soft', tofu: 'soft', tofuraft: 'soft', sugar: 'soft' };
export const stepSound = look => STEP[look] || 'wood';

export async function createWorld(canvas, { quality = 'high', onProgress } = {}) {
  let Q = QUALITY[quality];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.15, 420);
  scene.fog = new THREE.Fog('#E9AE6C', 60, 330); scene.background = new THREE.Color('#E3A35E');
  const A = await loadAssets(onProgress);
  const fx = createFx(scene), chefs = createChefs(scene, A);

  // ------------------------------------------------------------ light
  const sun = new THREE.DirectionalLight('#FFE3B4', 2.35), hemi = new THREE.HemisphereLight('#FFF1DC', '#7A4A30', 0.42);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 120; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 });
  scene.add(sun, sun.target, hemi);
  const SUN = new THREE.Vector3(0.52, 1, 0.38).normalize();
  { // what shiny things reflect: a warm kitchen with bright windows
    const s = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 p; void main(){ vec3 c = mix(vec3(0.34,0.17,0.10), vec3(0.95,0.74,0.52), smoothstep(-0.5, 0.35, p.y)); c = mix(c, vec3(1.0,0.93,0.82), smoothstep(0.35, 1.0, p.y));
        float a = atan(p.z, p.x); float w = smoothstep(0.12, 0.2, abs(fract(a * 1.273) - 0.5)) * smoothstep(0.12, 0.17, p.y) * smoothstep(0.62, 0.55, p.y); c += w * vec3(3.2, 2.7, 2.0) * step(0.0, sin(a * 1.0 + 0.6) + 0.35); gl_FragColor = vec4(c, 1.0); }` }));
    s.add(ball); const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(s, 0.015);
    scene.environment = rt.texture; scene.environmentIntensity = 0.42; g.dispose(); ball.geometry.dispose(); ball.material.dispose();
  }

  // ------------------------------------------------------------ picture
  let composer = null, bloom = null, W0 = 1, H0 = 1;
  const grade = { uniforms: { tDiffuse: { value: null }, hurt: { value: 0 }, speed: { value: 0 }, asp: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float hurt, speed; varying vec2 vUv; void main(){ vec2 d = vUv - 0.5; float r = dot(d, d);
      vec3 c = texture2D(tDiffuse, vUv).rgb; if (speed > 0.01) { vec3 b = c; for (int i = 1; i < 5; i++) b += texture2D(tDiffuse, vUv - d * float(i) * 0.014 * speed * smoothstep(0.06, 0.45, r)).rgb; c = b / 5.0; }
      float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 1.2); c = mix(c, c * c * (3.0 - 2.0 * c), 0.16); c += vec3(0.012, 0.004, -0.008);
      c *= 1.0 - r * 0.55; c = mix(c, c * vec3(1.15, 0.55, 0.5), hurt * smoothstep(0.08, 0.5, r)); gl_FragColor = vec4(c, 1.0); }` };
  let gradePass = null;
  function setup() {
    composer?.dispose(); composer = null; bloom?.dispose(); bloom = null;
    const dpr = Math.min(window.devicePixelRatio || 1, Q.dpr);
    renderer.setPixelRatio(dpr); renderer.setSize(W0, H0, false);
    renderer.shadowMap.enabled = Q.shadow > 0; sun.castShadow = Q.shadow > 0;
    if (Q.shadow && sun.shadow.mapSize.x !== Q.shadow) { sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    if (Q.bloom) {
      const rt = new THREE.WebGLRenderTarget(W0 * dpr, H0 * dpr, { type: THREE.HalfFloatType, samples: Q.msaa });
      composer = new THREE.EffectComposer(renderer, rt); composer.setPixelRatio(dpr); composer.setSize(W0, H0);
      composer.addPass(new THREE.RenderPass(scene, camera));
      bloom = new THREE.UnrealBloomPass(new THREE.Vector2(W0 / 2, H0 / 2), 0.2, 0.5, 1.5); composer.addPass(bloom);
      composer.addPass(new THREE.OutputPass()); gradePass = new THREE.ShaderPass(grade); composer.addPass(gradePass);
    } else gradePass = null;
    scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
  }
  function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (w === W0 && h === H0) return; W0 = w; H0 = h; camera.aspect = w / h; camera.updateProjectionMatrix(); setup(); }

  // ------------------------------------------------------------ helpers
  let G = null, C = null, S = null; // the group of this course, the course, and its moving parts
  const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), SC = new THREE.Vector3(), QT = new THREE.Quaternion(), QX = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0), ZA = new THREE.Vector3(0, 0, 1);
  const matrix = (x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx) => M4.compose(V.set(x, y, z), QT.setFromAxisAngle(UP, yaw), SC.set(sx, sy, sz));
  // The same model many times: one draw call per material, and only the ones
  // that are in view and large enough to notice (see cull).
  let packs = [];
  function pack(meshes, n, own = false) {
    const box = new THREE.Box3(); for (const m of meshes) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); m.instanceMatrix = meshes[0].instanceMatrix; m.userData.own = own; G.add(m); }
    const c = box.getCenter(new THREE.Vector3()), r = box.getSize(V).length() / 2, src = new Float32Array(n * 16), sph = new Float32Array(n * 4), P = { meshes, n, src, sph, dirty: true, hash: -1, cast: meshes[0].castShadow };
    meshes[0].instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    P.set = (i, m) => {
      const e = m.elements, k = i * 4; src.set(e, i * 16);
      sph[k] = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12]; sph[k + 1] = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13]; sph[k + 2] = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14];
      sph[k + 3] = r * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])); P.dirty = true;
    };
    P.done = () => {};
    packs.push(P); return P;
  }
  function many(name, n, { cast = true, receive = true } = {}) {
    const mk = k => A.parts(k).map(p => { const m = new THREE.InstancedMesh(p.geometry, p.material, Math.max(1, n)); m.castShadow = cast; m.receiveShadow = receive; m.frustumCulled = false; return m; });
    const P = pack(mk(name), n);
    if (A.has(name + '_lo')) { const l = mk(name + '_lo'); for (const m of l) { m.instanceMatrix = l[0].instanceMatrix; G.add(m); } l[0].instanceMatrix.setUsage(THREE.DynamicDrawUsage); P.lo = l; } // a lighter one for far away
    return P;
  }
  function manyGeo(geometry, material, n, { cast = false, receive = true, free = false, order = 0 } = {}) {
    const m = new THREE.InstancedMesh(geometry, material, Math.max(1, n)); m.count = n; m.castShadow = cast; m.receiveShadow = receive; m.frustumCulled = false; m.renderOrder = order;
    if (free) { m.userData.own = geometry !== disc; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(m); return m; }
    const P = pack([m], n, geometry !== disc); m.setMatrixAt = P.set; return m;
  }
  const FR = new THREE.Frustum(), PV = new THREE.Matrix4();
  const seen = (x, y, z, r) => { for (const p of FR.planes) if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) return false; return true; };
  function fill(meshes, list, k, src) {
    const out = meshes[0].instanceMatrix;
    for (let j = 0; j < k; j++) { const i = list[j] * 16; out.array.set(src.subarray(i, i + 16), j * 16); }
    if (k) { out.clearUpdateRanges(); out.addUpdateRange(0, k * 16); out.needsUpdate = true; }
    for (const m of meshes) { m.count = k; m.visible = k > 0; }
  }
  function cull() {
    camera.updateMatrixWorld(); FR.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const e = camera.position, tiny = Q.tiny;
    for (const P of packs) {
      const { sph, src, n } = P, near = P.cast && Q.shadow ? 26 : 0, L = P.list ||= new Uint16Array(n), F = P.far ||= new Uint16Array(n); let k = 0, f = 0, hash = 7;
      for (let i = 0; i < n; i++) {
        const q = i * 4, x = sph[q], y = sph[q + 1], z = sph[q + 2], r = sph[q + 3], d = Math.hypot(x - e.x, y - e.y, z - e.z);
        if (r < tiny * d || (!seen(x, y, z, r) && !(near && Math.hypot(x - now.x, z - now.z) < near + r))) continue;
        if (P.lo && r < Q.lo * d) { F[f++] = i; hash = (hash * 31 - i - 1) | 0; } else { L[k++] = i; hash = (hash * 31 + i + 1) | 0; }
      }
      if (!P.dirty && hash === P.hash) continue;
      P.dirty = false; P.hash = hash; fill(P.meshes, L, k, src); if (P.lo) fill(P.lo, F, f, src);
    }
    for (const c of chefs.list.values()) { const p = c.root.position, d = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z); if (c.root.visible && !seen(p.x, p.y + 1, p.z, 1.8) && !(Q.shadow && d < 20)) c.root.visible = false; }
  }
  // box-projected texture coordinates in metres, and a little shade downwards
  function dressGeo(g, size, { flip = false, shade = 0.5, h = 1 } = {}) {
    if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), c = new Float32Array(p.count * 3), f = flip ? -1 : 1;
    for (let i = 0; i < p.count; i += 3) {
      const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ny = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
      for (let k = i; k < i + 3; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k), top = ny >= nx && ny >= nz;
        uv[k * 2] = (top ? x * f : nz >= nx ? x : z) / size; uv[k * 2 + 1] = (top ? -z * f : y) / size;
        const v = 1 - shade * Math.min(1, Math.max(0, -y / h)); c[k * 3] = c[k * 3 + 1] = c[k * 3 + 2] = v;
      }
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  }
  const slab = (hx, h, hz, r = 0.16) => new THREE.RoundedBoxGeometry(hx * 2, h, hz * 2, 2, Math.min(r, h * 0.45, hx * 0.9, hz * 0.9)).translate(0, -h / 2, 0);

  const decal = draw => { const k = document.createElement('canvas'); k.width = k.height = 256; draw(k.getContext('2d')); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });
  const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const D = {
    blob: flat(decal(g => { const q = g.createRadialGradient(128, 128, 8, 128, 128, 124); q.addColorStop(0, 'rgba(40,14,8,.62)'); q.addColorStop(0.6, 'rgba(40,14,8,.36)'); q.addColorStop(1, 'rgba(40,14,8,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); })),
    ring: flat(decal(g => { g.strokeStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 88, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 4); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -62, 7, 0, 7); g.fill(); g.restore(); } })),
    mat: flat(decal(g => { g.fillStyle = '#C4212B'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#F2C35A'; g.lineWidth = 7; for (const r of [116, 74]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.lineWidth = 6; for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 6); g.beginPath(); g.arc(0, -95, 9, 0, 7); g.stroke(); g.restore(); } g.fillStyle = '#F2C35A'; for (let i = 0; i < 4; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0, -56); g.quadraticCurveTo(26, -30, 0, -8); g.quadraticCurveTo(-26, -30, 0, -56); g.fill(); g.restore(); } })),
    warn: flat(decal(g => { g.strokeStyle = 'rgba(214,40,40,.85)'; g.lineWidth = 14; g.setLineDash([42, 24]); g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = 'rgba(214,40,40,.16)'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill(); })),
    arrow: flat(decal(g => { g.strokeStyle = '#fff'; g.lineWidth = 30; g.lineJoin = g.lineCap = 'round'; for (const y of [64, 128, 192]) { g.globalAlpha = 1 - (y - 64) / 200; g.beginPath(); g.moveTo(66, y + 26); g.lineTo(128, y - 26); g.lineTo(190, y + 26); g.stroke(); } }), { color: '#F6B93B' }),
    soy: new THREE.MeshStandardMaterial({ color: '#2A0F08', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: null, alphaMap: decal(g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 96 + 16 * Math.sin(a * 3 + 1) + 9 * Math.sin(a * 7); g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); }) }),
  };

  // The liquid: waves and foam worked out in the shader.
  const clock = { value: 0 };
  const liquid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0, envMapIntensity: 0.9 });
  liquid.onBeforeCompile = s => {
    s.uniforms.wt = clock;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float wt; varying vec3 wp;
      vec3 wave(vec2 p) { vec2 g = vec2(0.0); float h = 0.0; float a = 0.5, f = 0.42; vec2 d = vec2(0.8, 0.6);
        for (int i = 0; i < 5; i++) { float q = dot(p, d) * f + wt * (0.7 + 0.3 * float(i)) + h * 1.4; h += a * sin(q); g += d * f * a * cos(q); a *= 0.62; f *= 1.75; d = mat2(-0.6, 0.8, -0.8, -0.6) * d; } return vec3(g, h); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 wv = wave(wp.xz); float foam = smoothstep(0.62, 0.95, wv.z) * 0.55 + smoothstep(0.93, 1.0, sin(wp.x * 1.7 + wv.z * 3.0) * sin(wp.z * 1.9 - wt * 0.4 + wv.z * 2.0)) * 0.6;
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.82 + 0.3 * wv.z), vec3(1.0, 0.96, 0.88), foam * 0.3);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(normalize(vec3(-wv.x * 0.42, 1.0, -wv.y * 0.42)), 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.22;');
  };
  const shaft = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { wt: clock, tint: { value: new THREE.Color('#FFDFA8') } },
    vertexShader: 'varying vec2 vUv; varying vec3 w; void main(){ vUv = uv; vec4 q = modelMatrix * vec4(position, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: 'uniform float wt; uniform vec3 tint; varying vec2 vUv; varying vec3 w; void main(){ float e = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x); float s = 0.6 + 0.4 * sin(vUv.x * 21.0 + wt * 0.23) * sin(vUv.x * 9.0 - wt * 0.17); float n = smoothstep(4.0, 26.0, distance(w, cameraPosition)); gl_FragColor = vec4(tint, e * s * n * vUv.y * smoothstep(1.0, 0.8, vUv.y) * 0.075); }' });

  // ------------------------------------------------------------ building
  function clear() {
    if (!G) return;
    scene.remove(G);
    G.traverse(o => { if (o.userData.own) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); packs = [];
    G = S = C = null;
  }

  function build(course) {
    clear(); C = course; G = new THREE.Group(); scene.add(G);
    S = { models: [], bars: [], balls: [], swings: [], ropes: null, poles: [], belts: [], flocks: [] };
    const R = rng(C.seed * 31 + 7);
    const rand = (a, b) => a + (b - a) * R(), pick = a => a[Math.floor(R() * a.length)];

    // --- the large surfaces, one mesh per material
    const groups = new Map(), put = (key, material, g) => { if (!groups.has(key)) groups.set(key, { material, list: [] }); groups.get(key).list.push(g); };
    const steel = A.mat('steel', { vertexColors: true });
    const bar = new THREE.CylinderGeometry(1, 1, 1, 14, 1).translate(0, 0.5, 0);
    const pole = (key, material, size, x, y0, y1, z, r) => put(key, material, dressGeo(bar.clone().scale(r, y1 - y0, r).translate(0, y0 - y1, 0), size, { shade: 0.35, h: y1 - y0 }).translate(x, y1, z));
    const edge = k => A.plain(EDGE[k][0], { roughness: EDGE[k][1], metalness: EDGE[k][2], vertexColors: true });
    for (const s of C.solids) {
      const sf = SURF[s.look];
      if (!sf) continue;
      const m = A.mat(sf[0], { color: sf[1], vertexColors: true, ...(s.look === 'slide' ? { rough: 0.35 } : {}), ...(s.look === 'belt' || s.look === 'beltback' ? { name: s.look } : {}) });
      const long = Math.max(s.lhx, s.lhz);
      let g = slab(s.lhx, s.h, s.lhz, s.look === 'pin' ? 0.42 : s.look === 'noodle' ? 0.5 : 0.18);
      if (s.kind === 'ramp') g = tilt(g, s);
      g = dressGeo(g, m.userData.size, { flip: s.look === 'beltback', h: s.h });
      put(s.look, m, turn(g, s));
      if (sf[2]) { let e = slab(s.lhx + 0.13, 0.42, s.lhz + 0.13, 0.14).translate(0, -0.2, 0); if (s.kind === 'ramp') e = tilt(e, s); put('edge' + sf[2], edge(sf[2]), turn(dressGeo(e, 4, { shade: 0.2, h: 0.6 }), s)); }
      // what holds it up
      const base = C.inBasin(s.x, s.z) ? SAUCE_Y - 1 : WORKTOP_Y, by = (s.kind === 'ramp' ? Math.min(s.y0, s.y1) : s.y) - s.h;
      if (long > 1.5 && !['chop', 'shelfwall'].includes(s.look)) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const lx = i * Math.max(0, s.lhx - 0.9), lz = j * Math.max(0, s.lhz - 0.9), ca = Math.cos(s.yaw), sa = Math.sin(s.yaw);
        const topY = s.kind === 'ramp' ? (j > 0 ? s.y0 : s.y1) - s.h : by;
        pole('leg', A.mat('lacquer', { vertexColors: true }), 5, s.x + lx * ca + lz * sa, base, topY + 0.2, s.z - lx * sa + lz * ca, Math.min(0.55, s.lhx * 0.6));
      }
    }
    function turn(g, s) { return g.rotateY(s.yaw).translate(s.x, s.kind === 'ramp' ? 0 : s.y, s.z); }
    function tilt(g, s) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + s.y0 + (s.y1 - s.y0) * (0.5 - p.getZ(i) / (2 * s.lhz))); g.computeVertexNormals(); return g; }

    // --- the worktop with its basins
    const B = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
    for (const r of C.zones) { B.x0 = Math.min(B.x0, r.x0); B.x1 = Math.max(B.x1, r.x1); B.z0 = Math.min(B.z0, r.z0); B.z1 = Math.max(B.z1, r.z1); }
    const room = S.room = { x0: B.x0 - 46, x1: B.x1 + 46, z0: B.z0 - 46, z1: B.z1 + 46 };
    const cuts = (a, b, ks) => [...new Set([a, ...ks, b])].sort((p, q) => p - q);
    const xs = cuts(room.x0, room.x1, C.zones.flatMap(r => [r.x0, r.x1])), zs = cuts(room.z0, room.z1, C.zones.flatMap(r => [r.z0, r.z1]));
    const wet = (i, j) => i >= 0 && j >= 0 && i < xs.length - 1 && j < zs.length - 1 && C.inBasin((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
    const colors = ZONE.map(z => new THREE.Color(z.liquid)), tmp = new THREE.Color();
    const colorAt = (x, z) => { let w = 0; tmp.setRGB(0, 0, 0); for (const r of C.zones) { const l = Math.max(0, r.x0 - x, x - r.x1, r.z0 - z, z - r.z1), k = Math.exp(-l / 2.6); w += k; tmp.r += colors[r.k].r * k; tmp.g += colors[r.k].g * k; tmp.b += colors[r.k].b * k; } return tmp.multiplyScalar(1 / w); };
    const lq = [], big = { walnut: 18, steel: 16, jade: 14, tile: 13, lacquer: 16 };
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1], w = x1 - x0, l = z1 - z0;
      if (w < 0.01 || l < 0.01) continue;
      if (wet(i, j)) {
        const g = new THREE.PlaneGeometry(w, l, Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(l / 3))).rotateX(-Math.PI / 2).translate(x0 + w / 2, SAUCE_Y, z0 + l / 2), p = g.attributes.position, c = new Float32Array(p.count * 3);
        for (let k = 0; k < p.count; k++) colorAt(p.getX(k), p.getZ(k)).toArray(c, k * 3);
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); lq.push(g);
        for (const [di, dj, x, z, len, yaw] of [[-1, 0, x0, z0 + l / 2, l, Math.PI / 2], [1, 0, x1, z0 + l / 2, l, -Math.PI / 2], [0, -1, x0 + w / 2, z0, w, 0], [0, 1, x0 + w / 2, z1, w, Math.PI]]) if (!wet(i + di, j + dj)) {
          const h = WORKTOP_Y - SAUCE_Y + 0.6;
          put('wall', steel, dressGeo(new THREE.PlaneGeometry(len, h).translate(0, -h / 2, 0), 6, { shade: 0.45, h }).rotateY(yaw).translate(x, WORKTOP_Y, z));
          put('rim', edge('gold'), dressGeo(new THREE.CylinderGeometry(0.34, 0.34, len + 0.5, 10).rotateZ(Math.PI / 2), 4, { shade: 0 }).rotateY(yaw).translate(x, WORKTOP_Y + 0.02, z));
        }
      } else {
        const f = ZONE[C.zoneAt(x0 + w / 2, z0 + l / 2)].floor;
        const g = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(x0 + w / 2, WORKTOP_Y, z0 + l / 2);
        put('top' + f, A.mat(f, { vertexColors: true, normal: 0.7, color: f === 'lacquer' ? '#A88884' : '#FFFFFF' }), dressGeo(g, big[f], { shade: 0 }));
      }
    }
    { const m = new THREE.Mesh(THREE.mergeGeometries(lq), liquid); m.receiveShadow = true; m.userData.own = true; G.add(m); }

    // --- the room around it
    const cx = (room.x0 + room.x1) / 2, cz = (room.z0 + room.z1) / 2, rw = room.x1 - room.x0, rl = room.z1 - room.z0, WALL = 74;
    for (const [x, z, w, yaw] of [[cx, room.z0, rw, 0], [cx, room.z1, rw, Math.PI], [room.x0, cz, rl, Math.PI / 2], [room.x1, cz, rl, -Math.PI / 2]]) {
      put('room1', A.mat('tile', { vertexColors: true }), dressGeo(new THREE.PlaneGeometry(w, 40).translate(0, -20, 0), 20, { shade: 0.25, h: 40 }).rotateY(yaw).translate(x, WORKTOP_Y + 40, z));
      put('room2', A.mat('lacquer', { vertexColors: true }), dressGeo(new THREE.PlaneGeometry(w, WALL - 40).translate(0, -(WALL - 40) / 2, 0), 24, { shade: 0 }).rotateY(yaw).translate(x, WORKTOP_Y + WALL, z));
      put('band', edge('gold'), dressGeo(new THREE.BoxGeometry(w, 1.6, 1.2), 6, { shade: 0 }).rotateY(yaw).translate(x, WORKTOP_Y + 40, z));
    }
    put('ceil', A.mat('walnut', { vertexColors: true }), dressGeo(new THREE.PlaneGeometry(rw, rl).rotateX(Math.PI / 2), 26, { shade: 0 }).translate(cx, WORKTOP_Y + WALL, cz));
    for (let x = room.x0 + 14; x < room.x1; x += 28) put('beam', A.mat('lacquer', { vertexColors: true }), dressGeo(new THREE.BoxGeometry(2.4, 3.4, rl), 9, { shade: 0 }).translate(x, WORKTOP_Y + WALL - 1.7, cz));

    // things along the walls
    const along = [];
    for (let x = room.x0 + 16; x < room.x1 - 12; x += 27) along.push([x, room.z0, 0], [x, room.z1, Math.PI]);
    for (let z = room.z0 + 22; z < room.z1 - 12; z += 27) along.push([room.x0, z, Math.PI / 2], [room.x1, z, -Math.PI / 2]);
    const wallThings = { window: [], cabinet: [], fridge: [], panrail: [], spicerack: [] };
    along.forEach(([x, z, yaw], i) => {
      const nx = Math.sin(yaw), nz = Math.cos(yaw), k = C.zoneAt(x, z);
      const w = i % 3 === 0 ? 'cabinet' : 'window';
      wallThings[w].push([x + nx * (w === 'window' ? 0.4 : 5), w === 'window' ? 14 : 33, z + nz * (w === 'window' ? 0.4 : 5), yaw, w === 'window' ? 1.25 : 1]);
      if (k === 4 && i % 2) wallThings.fridge.push([x + nx * 7, WORKTOP_Y, z + nz * 7, yaw, 1.15]);
      else if (i % 3 === 0) wallThings.panrail.push([x + nx * 4, 31, z + nz * 4, yaw, 1.15]);
      else if (i % 5 === 1) wallThings.spicerack.push([x + nx * 4, WORKTOP_Y, z + nz * 4, yaw, 0.95]);
    });
    for (const [k, l] of Object.entries(wallThings)) if (l.length) { const m = many(k, l.length, { cast: false, receive: false }); l.forEach((q, i) => m.set(i, matrix(q[0], q[1], q[2], q[3], q[4]))); m.done(); }

    // --- decoration on the worktop, never on the route or the shortcut
    const LIKE = [['chilijar', 'soybottle', 'vinegar', 'garlic', 'springonion', 'mushroom'], ['bowlstack', 'ricecooker', 'teapot', 'bokchoy'], ['steamerstack', 'teapot', 'burner', 'bambooplant'], ['chili', 'soybottle', 'burner', 'garlic', 'chilijar'], ['lemon', 'bokchoy', 'mushroom', 'vinegar'], ['catstatue', 'bambooplant', 'steamerstack', 'teapot', 'bowlstack']];
    const RAD = { soybottle: 3.2, chilijar: 3.6, teapot: 5.6, bowlstack: 4.4, steamerstack: 5, ricecooker: 5, vinegar: 3, garlic: 3, chili: 4.4, mushroom: 3.2, springonion: 7, lemon: 2.8, bokchoy: 4, burner: 6.4, catstatue: 4.6, bambooplant: 5 };
    const placed = [], by = {}, line = C.shortcutFrom ? [C.shortcutFrom, C.shortcutTo] : null;
    const lineDist = (x, z) => { if (!line) return 99; const [a, b] = line, dx = b.x - a.x, dz = b.z - a.z, u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a.x - dx * u, z - a.z - dz * u); };
    const free = (x, z, r) => x > room.x0 + 14 + r && x < room.x1 - 14 - r && z > room.z0 + 14 + r && z < room.z1 - 14 - r && lineDist(x, z) > r + 4.5 && C.zones.every(q => Math.max(q.x0 - x, x - q.x1, q.z0 - z, z - q.z1) > r + 1) && placed.every(p => Math.hypot(p.x - x, p.z - z) > p.r + r + 0.6);
    const near = Math.round(92 * Q.decor);
    for (let i = 0, tries = 0; i < near && tries < 5000; tries++) {
      const q = pick(C.zones), side = Math.floor(R() * 4), off = rand(1.5, 24);
      const x = side < 2 ? rand(q.x0 - 10, q.x1 + 10) : side === 2 ? q.x0 - off : q.x1 + off, z = side > 1 ? rand(q.z0 - 10, q.z1 + 10) : side ? q.z0 - off : q.z1 + off;
      const n = pick(LIKE[C.zoneAt(x, z)]), sc = rand(0.75, 1.25), r = RAD[n] * sc;
      if (!free(x, z, r)) continue;
      placed.push({ x, z, r }); (by[n] ||= []).push([x, z, rand(0, TAU), sc]); i++;
    }
    for (const [n, l] of Object.entries(by)) { const m = many(n, l.length, { cast: Q.shadow > 1024 }); l.forEach((q, i) => m.set(i, matrix(q[0], WORKTOP_Y, q[1], q[2], q[3]))); m.done(); if (n === 'burner' && A.has('flame')) { const f = many('flame', l.length, { cast: false, receive: false }); S.flames = { m: f, l }; } }
    S.blobs = placed;

    // --- lanterns over the route, light through the windows
    const lan = [];
    for (let i = 0; i < C.checkpoints.length; i++) { const k = C.checkpoints[i]; for (const s of [-1, 1]) lan.push([k.x - k.fz * s * rand(9, 13), k.y + rand(13, 19), k.z + k.fx * s * rand(9, 13), rand(0.85, 1.3)]); }
    { const m = many('lantern', lan.length, { cast: false, receive: false }); S.lanterns = { m, l: lan }; const w = manyGeo(new THREE.CylinderGeometry(0.05, 0.05, 1, 5).translate(0, 0.5, 0), A.plain('#3A1512'), lan.length); lan.forEach((q, i) => w.setMatrixAt(i, matrix(q[0], q[1], q[2], 0, 1, WALL - q[1], 1))); }
    if (Q.bloom) for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(rand(7, 13), 92), shaft); m.position.set(rand(B.x0, B.x1), 34, rand(B.z0, B.z1)); m.rotation.order = 'YXZ'; m.rotation.set(0, Math.atan2(SUN.x, SUN.z) + Math.PI / 2 + rand(-0.2, 0.2), -0.52); m.userData.own = true; m.renderOrder = 4; G.add(m); }

    // --- the props of the course
    const byModel = {};
    for (const s of C.solids) { const n = MODEL[s.look] || s.look; if (!SURF[s.look] && BASE[n]) (byModel[n] ||= []).push(s); }
    for (const [n, l] of Object.entries(byModel)) {
      const b = BASE[n], m = many(n, l.length, {});
      l.forEach((s, i) => { s.sx = (s.kind === 'cyl' ? s.r : s.lhx) / b[0]; s.sy = s.h / b[1]; s.sz = b[2] ? s.lhz / b[2] : s.sx; m.set(i, matrix(s.x, s.y, s.z, s.yaw, s.sx, s.sy, s.sz)); }); m.done();
      const live = l.map((s, i) => [s, i]).filter(([s]) => s.move || s.spin || s.bounce || s.pop);
      if (live.length) S.models.push({ m, live });
    }
    // poles under what would otherwise float, ropes above what hangs
    const stands = C.solids.filter(s => ['board', 'dumpling', 'tofuraft', 'tray', 'plate', 'sugar', 'icecube'].includes(MODEL[s.look] || s.look) && !SURF[s.look] || (s.look === 'tofu' && s.move)).filter(s => !(s.look === 'icecube' && s.move) && s.look !== 'tofuround');
    { const m = manyGeo(dressGeo(new THREE.CylinderGeometry(0.3, 0.42, 1, 12).translate(0, -0.5, 0), 3, { shade: 0.5 }), A.mat('lacquer', { vertexColors: true }), stands.length, { cast: true });
      const setPole = (s, i, x, y, z) => { const b = (C.inBasin(x, z) ? SAUCE_Y : WORKTOP_Y) - 0.5, top = y - s.h * 0.8; m.setMatrixAt(i, matrix(x, top, z, 0, 1, Math.max(0.1, top - b), 1)); };
      stands.forEach((s, i) => setPole(s, i, s.x, s.y, s.z)); S.poles = { m, live: stands.map((s, i) => [s, i]).filter(([s]) => s.move), setPole }; }
    const crush = C.solids.filter(s => s.crush);
    if (crush.length) {
      const m = manyGeo(new THREE.CylinderGeometry(0.09, 0.09, 1, 6).translate(0, 0.5, 0), A.plain('#C9A45C'), crush.length, {}), w = manyGeo(disc, D.warn, crush.length, { order: 1 });
      crush.forEach((s, i) => w.setMatrixAt(i, matrix(s.x, s.floor + 0.03, s.z, 0, s.r * 2.3)));
      S.ropes = { m, l: crush };
    }

    // --- dangers
    for (const h of C.hazards) {
      if (h.kind === 'bar') { const o = A.make(h.look); o.scale.set(h.len / 9.1, 1, 1); const arms = [o]; for (let k = 1; k < h.arms; k++) { const q = o.clone(); arms.push(q); } arms.forEach(q => { q.position.set(h.x, h.y, h.z); G.add(q); }); S.bars.push({ h, arms }); }
      else if (h.kind === 'swing') { const o = A.make(h.look); o.position.set(h.x, h.y, h.z); G.add(o); S.swings.push({ h, o, yaw: Math.atan2(-h.sa, h.ca) }); }
    }
    for (const look of ['onion', 'onionred']) { const l = C.hazards.filter(h => h.kind === 'ball' && h.look === look); if (l.length) S.balls.push({ m: many(look, l.length, {}), l }); }
    if (S.swings.length) { // the rail the ladles hang from
      const a = S.swings[0].h, b = S.swings.at(-1).h, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, x0 = a.x - ux * 3.5, z0 = a.z - uz * 3.5, len = l + 7;
      put('rail', steel, dressGeo(new THREE.CylinderGeometry(0.24, 0.24, len, 12).rotateX(Math.PI / 2), 4, { shade: 0 }).rotateY(Math.atan2(ux, uz)).translate(x0 + ux * len / 2, a.y, z0 + uz * len / 2));
      for (const u of [0, len]) for (const s of [-1, 1]) { const px = x0 + ux * u, pz = z0 + uz * u, w = 7; pole('railpost', steel, 4, px - uz * w * s, SAUCE_Y - 1, a.y, pz + ux * w * s, 0.32); if (s > 0) put('rail', steel, dressGeo(new THREE.CylinderGeometry(0.24, 0.24, w * 2, 12).rotateZ(Math.PI / 2), 4, { shade: 0 }).rotateY(Math.atan2(ux, uz)).translate(px, a.y, pz)); }
    }

    // --- checkpoints, arrows, things to pick up
    const K = C.checkpoints, n = K.length;
    { const m = manyGeo(disc, D.mat, n - 1, { order: 1 }); K.slice(1).forEach((k, i) => m.setMatrixAt(i, matrix(k.x, k.y + 0.022, k.z, 0, 3.7))); }
    { const m = manyGeo(disc, D.ring, n, { order: 2, free: true }); K.forEach((k, i) => { m.setMatrixAt(i, matrix(k.x, k.y + 0.028, k.z, 0, i ? 4.9 : 0.01)); m.setColorAt(i, new THREE.Color('#FFF1CF')); }); S.rings = m; }
    { const l = K.map(k => [k.x + k.fx * (Math.abs(k.fx) > 0.5 ? k.hx : k.hz) * 0.62, k.y, k.z + k.fz * (Math.abs(k.fz) > 0.5 ? k.hz : k.hx) * 0.62, Math.atan2(-k.fx, -k.fz)]); const m = manyGeo(disc, D.arrow, l.length, { order: 1 }); l.forEach((q, i) => m.setMatrixAt(i, matrix(q[0], q[1] + 0.03, q[2], q[3], 2.3))); }
    { // two lanterns on bamboo at every checkpoint
      const l = []; for (const k of K.slice(1)) for (const s of [-1, 1]) { const w = (Math.abs(k.fx) > 0.5 ? k.hz : k.hx) - 0.35; l.push([k.x - k.fz * s * w, k.y, k.z + k.fx * s * w]); }
      const m = many('lantern', l.length, { cast: true, receive: false }); l.forEach((q, i) => { m.set(i, matrix(q[0], q[1] + 4.35, q[2], 0, 0.42)); pole('cpole', A.mat('bamboo', { vertexColors: true }), 3, q[0], q[1] - 0.1, q[1] + 4.4, q[2], 0.13); }); m.done(); }
    S.coins = C.coins.length ? many('coin', C.coins.length, { cast: false }) : null;
    S.items = C.items.length ? many('powerbox', C.items.length, {}) : null;
    S.puddles = manyGeo(disc, D.soy, 48, { free: true, order: 2 }); S.puddles.count = 0;
    S.shadows = manyGeo(disc, D.blob, 14, { free: true, order: 1, receive: false }); S.shadows.count = 0;

    // --- the finish
    const f = C.finish, fy = Math.atan2(-f.fx, -f.fz);
    { const a = A.make('arch'); a.position.set(f.x, f.y, f.z); a.rotation.y = fy; G.add(a);
      const g = A.make('gong'); g.position.set(f.x + f.fx * 8, f.y, f.z + f.fz * 8); g.rotation.y = fy; G.add(g); S.gong = g;
      const d0 = A.has('gongdisc') ? A.make('gongdisc') : null; if (d0) { d0.position.y = 4.8; g.add(d0); S.gongdisc = d0; }
      const p = A.make('podium'); p.position.set(f.x + f.fx * 3.4, f.y, f.z + f.fz * 3.4); p.rotation.y = fy; p.visible = false; G.add(p); S.podium = p; }

    for (const [k, { material, list }] of groups) {
      const m = new THREE.Mesh(THREE.mergeGeometries(list), material);
      m.castShadow = !/^(room|band|ceil|beam|top|wall)/.test(k); m.receiveShadow = true; m.userData.own = true; G.add(m);
      if (k === 'belt' || k === 'beltback') { // each belt runs at its own speed, so it needs its own copy of the pictures
        if (!material.userData.ownMaps) { for (const q of ['map', 'normalMap', 'roughnessMap']) if (material[q]) material[q] = material[q].clone(); material.metalnessMap = material.roughnessMap; material.userData.ownMaps = true; }
        S.belts.push({ m: material, speed: Math.hypot(...C.solids.find(s => s.look === k).conv) / material.userData.size });
      }
    }
    swarms(R);
  }

  // ------------------------------------------------------------ swarms
  // Cleaning robots and rolling peas on the worktop, fortune cookies in the
  // air. Each looks only at the neighbours in its own square of a grid.
  function swarms(R) {
    const room = S.room, rand = (a, b) => a + (b - a) * R();
    const dry = (x, z, m = 1.5) => x > room.x0 + 12 && x < room.x1 - 12 && z > room.z0 + 12 && z < room.z1 - 12 && C.zones.every(q => Math.max(q.x0 - x, x - q.x1, q.z0 - z, z - q.z1) > m);
    const spot = () => { for (let i = 0; i < 200; i++) { const q = C.zones[Math.floor(R() * C.zones.length)], x = rand(q.x0 - 24, q.x1 + 24), z = rand(q.z0 - 24, q.z1 + 24); if (dry(x, z, 2) && S.blobs.every(b => Math.hypot(b.x - x, b.z - z) > b.r + 0.8)) return { x, z }; } return { x: room.x0 + 16, z: room.z0 + 16 }; };
    const flock = (name, n, o) => { n = Math.max(4, Math.round(n * Q.swarm)); const l = []; const lead = Array.from({ length: Math.ceil(n / o.group) }, spot); for (let i = 0; i < n; i++) { const c = lead[Math.floor(i / o.group)], a = rand(0, TAU); l.push({ x: c.x + rand(-2, 2), z: c.z + rand(-2, 2), y: o.y || 0, vx: Math.cos(a) * o.v, vz: Math.sin(a) * o.v, g: Math.floor(i / o.group), ph: rand(0, TAU), roll: 0, sc: rand(0.8, 1.25) }); } S.flocks.push({ name, l, o, dry, m: many(name, n, { cast: name !== 'cookie' }), grid: new Map() }); };
    flock('bot', 60, { v: 3.2, group: 10, sep: 1.5, turn: 2.4 });
    flock('pea', 110, { v: 2.6, group: 18, sep: 0.8, turn: 1.6, roll: true });
    flock('cookie', 90, { v: 6.5, group: 15, sep: 1.6, turn: 2.2, air: true });
  }
  function flockStep(f, dt, t, focus) {
    const { l, o, grid } = f; grid.clear();
    const cell = p => (Math.floor(p.x / 4) * 73856093) ^ (Math.floor(p.z / 4) * 19349663);
    for (const p of l) { const k = cell(p); (grid.get(k) || grid.set(k, []).get(k)).push(p); }
    l.forEach((p, i) => {
      let ax = 0, az = 0, mx = 0, mz = 0, cx = 0, cz = 0, n = 0;
      for (const q of grid.get(cell(p))) if (q !== p && q.g === p.g) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 0.01; if (d < o.sep) { ax += dx / d * (o.sep - d) * 9; az += dz / d * (o.sep - d) * 9; } mx += q.vx; mz += q.vz; cx += q.x; cz += q.z; n++; }
      if (n) { ax += (mx / n - p.vx) * 0.9 + (cx / n - p.x) * 0.5; az += (mz / n - p.vz) * 0.9 + (cz / n - p.z) * 0.5; }
      const w = Math.sin(t * 0.5 + p.g * 1.7) + Math.sin(t * 0.23 + p.g); ax += -p.vz * w * 0.35; az += p.vx * w * 0.35;
      if (o.air) { // round the leader of the race
        const a = p.g * 1.9 + t * 0.16, tx = focus.x + Math.cos(a) * (20 + p.g * 5), tz = focus.z + Math.sin(a) * (20 + p.g * 5); ax += (tx - p.x) * 0.16; az += (tz - p.z) * 0.16;
      } else {
        const nx = p.x + p.vx * 0.9, nz = p.z + p.vz * 0.9;
        if (!f.dry(nx, nz)) { p.vx = -p.vx * 0.6 + p.vz * 0.6; p.vz = -p.vz * 0.6 - p.vx * 0.6; }
        for (const b of S.blobs) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d < b.r + 1.2) { ax += dx / d * 16; az += dz / d * 16; } }
      }
      p.vx += ax * dt * o.turn; p.vz += az * dt * o.turn;
      const v = Math.hypot(p.vx, p.vz) || 1, s = o.v * (o.air ? Math.min(2.4, Math.max(0.8, v / o.v)) : 1); p.vx *= s / v; p.vz *= s / v;
      const ox = p.x, oz = p.z; p.x += p.vx * dt; p.z += p.vz * dt;
      if (!o.air && !f.dry(p.x, p.z, 0.6)) { p.x = ox; p.z = oz; p.vx = -p.vx; p.vz = -p.vz; }
      const yaw = Math.atan2(p.vx, p.vz);
      if (o.air) { const y = 9 + p.g * 1.6 + Math.sin(t * 0.7 + p.ph) * 1.6, fl = Math.sin(t * 13 + p.ph); QT.setFromAxisAngle(UP, yaw); QX.setFromAxisAngle(XA, -0.2 + fl * 0.16); QT.multiply(QX); M4.compose(V.set(p.x, focus.y + y, p.z), QT, SC.set(p.sc * (1 + fl * 0.28), p.sc * (1 - fl * 0.18), p.sc)); }
      else if (o.roll) { p.roll += s * dt / 0.35; QT.setFromAxisAngle(UP, yaw); QX.setFromAxisAngle(XA, p.roll); QT.multiply(QX); M4.compose(V.set(p.x, WORKTOP_Y + 0.35 * p.sc, p.z), QT, SC.setScalar(p.sc)); }
      else matrix(p.x, WORKTOP_Y, p.z, yaw, p.sc * 1.15);
      f.m.set(i, M4);
    });
    f.m.done();
  }

  // ------------------------------------------------------------ every frame
  const cam = { yaw: Math.PI / 2, pitch: 0.36, dist: 8.2, x: 0, y: 2, z: 0, shake: 0, fov: 58, manual: 0, mode: 'follow' };
  const now = { x: 0, y: 0, z: 0 }, fogC = new THREE.Color(), sunC = new THREE.Color(), ambC = new THREE.Color(), ball = {};
  let frame = 0, realT = 0, hurt = 0, rush = 0;

  // a: how far we are between the last two steps of the race
  function update(W, a, dt, { focus, me } = {}) {
    if (!S) return;
    frame++; realT += dt; clock.value = realT;
    const t = W.t - DT * (1 - a), lerp = (p, c) => p + (c - p) * a;
    for (const g of S.models) {
      for (const [s, i] of g.live) {
        let y = lerp(s.py, s.cy), sx = 1, sy = 1;
        if (s.bounce) { const k = t - (s.hitT ?? -9); sy = 1 + (k < 1 ? -Math.cos(k * 22) * Math.exp(-k * 6) * 0.42 : 0) + Math.sin(realT * 2 + s.id) * 0.025; sx = 1 / Math.sqrt(sy); y -= s.h * (1 - sy); }
        if (s.pop) { const k = (((t + s.phase) % s.period) + s.period) % s.period, left = s.period - k; if (left < 0.6) { y += Math.sin(realT * 70) * 0.05 * (1 - left / 0.6); } if (k < 0.25) y += Math.sin(k / 0.25 * Math.PI) * 0.7; if (k < dt * 1.5) fx.burst(s.cx, s.cy + 0.3, s.cz, 12, { speed: 3, up: 11, spread: 0.8, colors: ['#FFF6D8', '#FFE08A'], life: 0.9, size: 0.45, size1: 0.35, shape: 'puff', g: 18 }); }
        g.m.set(i, matrix(lerp(s.px, s.cx), y, lerp(s.pz, s.cz), lerp(s.pyaw, s.cyaw), s.sx * sx, s.sy * sy, s.sz * sx));
      }
      g.m.done();
    }
    for (const [s, i] of S.poles.live) S.poles.setPole(s, i, lerp(s.px, s.cx), lerp(s.py, s.cy), lerp(s.pz, s.cz)); S.poles.m.instanceMatrix.needsUpdate = true;
    if (S.ropes) { S.ropes.l.forEach((s, i) => S.ropes.m.setMatrixAt(i, matrix(s.cx, lerp(s.py, s.cy), s.cz, 0, 1, 40, 1))); S.ropes.m.instanceMatrix.needsUpdate = true; }
    for (const b of S.bars) { const w = b.h.ang(t); b.arms.forEach((o, k) => { o.rotation.y = -(w + k * TAU / b.h.arms); }); }
    for (const s of S.swings) s.o.quaternion.setFromAxisAngle(UP, s.yaw).multiply(QX.setFromAxisAngle(ZA, s.h.ang(t)));
    for (const b of S.balls) { b.l.forEach((h, i) => { h.pos(t, ball); if (!ball.on) { b.m.set(i, matrix(0, -60, 0, 0, 0.001)); return; } QT.setFromAxisAngle(UP, Math.atan2(-h.sa, h.ca)).multiply(QX.setFromAxisAngle(XA, ball.roll)); M4.compose(V.set(ball.x, ball.y, ball.z), QT, SC.setScalar(h.r)); b.m.set(i, M4); }); b.m.done(); }
    if (S.coins) { C.coins.forEach((k, i) => S.coins.set(i, k.got ? matrix(0, -60, 0, 0, 0.001) : matrix(k.x, k.y + Math.sin(realT * 2.4 + k.id) * 0.1, k.z, realT * 2.6 + k.id * 0.5, 1))); S.coins.done(); }
    if (S.items) { C.items.forEach((k, i) => { const u = t - k.until, s = u < 0 ? 0.001 : Math.min(1, u * 3); S.items.set(i, matrix(k.x, k.y + Math.sin(realT * 2 + k.id) * 0.14, k.z, realT * 1.1 + k.id, s * 1.05)); }); S.items.done(); }
    { let n = 0; for (const u of W.puddles) if (n < 48) S.puddles.setMatrixAt(n++, matrix(u.x, u.y + 0.035, u.z, u.x * 3, 1.9 * Math.min(1, (u.until - t) * 1.5))); S.puddles.count = n; S.puddles.instanceMatrix.needsUpdate = true; }
    if (S.flames) { S.flames.l.forEach((q, i) => S.flames.m.set(i, matrix(q[0], WORKTOP_Y + 2.5 * q[3], q[1], q[2], q[3], q[3] * (1 + Math.sin(realT * 17 + i) * 0.12 + Math.sin(realT * 29) * 0.08), q[3]))); S.flames.m.done(); }
    if (frame % 2 === 0) { S.lanterns.l.forEach((q, i) => { QT.setFromAxisAngle(ZA, Math.sin(realT * 0.8 + i) * 0.05); S.lanterns.m.set(i, M4.compose(V.set(q[0], q[1], q[2]), QT, SC.setScalar(q[3]))); }); S.lanterns.m.done(); }
    for (const b of S.belts) for (const q of ['map', 'normalMap', 'roughnessMap']) if (b.m[q]) b.m[q].offset.y = -(t * b.speed) % 1;
    const F = focus || now;
    for (const f of S.flocks) flockStep(f, Math.min(dt, 0.05), realT, F);
    if (S.gongT != null && S.gongdisc) { S.gongT += dt; S.gongdisc.rotation.x = Math.sin(S.gongT * 9) * Math.exp(-S.gongT * 0.8) * 0.3; }

    // the air of the zone we are in
    const z = C.zoneAt(F.x, F.z), k = Math.min(1, dt * 1.6), Z = ZONE[z];
    scene.fog.color.lerp(fogC.set(Z.fog), k); scene.background.copy(scene.fog.color); sun.color.lerp(sunC.set(Z.sun), k); hemi.color.lerp(ambC.set(Z.amb), k);
    // steam, snow, flour
    if (Math.random() < Z.steam * Q.fx * dt * 26) { const x = F.x + (Math.random() - 0.5) * 34, q = F.z + (Math.random() - 0.5) * 34; if (C.inBasin(x, q)) fx.steam(x, SAUCE_Y + 0.4, q, z === 4 ? { color: '#E4F6FF', alpha: 0.22 } : {}); }
    if (z === 4 && Math.random() < dt * 40 * Q.fx) fx.emit(F.x + (Math.random() - 0.5) * 24, F.y + 9, F.z + (Math.random() - 0.5) * 24, 0.4, -2.2, 0.3, { color: '#FFFFFF', life: 5, size: 0.14, shape: 'dot', alpha: 0.9 });
    if (z === 5 && Math.random() < dt * 9 * Q.fx) fx.emit(F.x + (Math.random() - 0.5) * 24, F.y + 9, F.z + (Math.random() - 0.5) * 24, 0.3, -1.3, 0.3, { color: ['#F7A8C0', '#FFD0DC', '#F2B632'][frame % 3], life: 6, size: 0.3, shape: 'petal', alpha: 0.95 });
    for (const q of C.clouds) if (Math.abs(q.x - F.x) < 26 && Math.abs(q.z - F.z) < 26 && Math.random() < dt * 9 * Q.fx) fx.emit(q.x + (Math.random() - 0.5) * 9, q.y + (Math.random() - 0.3) * 1.6, q.z + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 0.5, 0.15, 0, { color: '#FFF7E8', life: 2.6, size: 1.6, size1: 3.2, shape: 'puff', alpha: 0.4 });
    fx.update(realT, scene.fog);
  }

  // round shadows straight below the runners: they tell you where you land
  function shadows(list) {
    let n = 0;
    for (const p of list) if (n < 14 && p.floor > -50) { const h = Math.max(0, p.y - p.floor); S.shadows.setMatrixAt(n++, matrix(p.x, p.floor + 0.04, p.z, 0, Math.max(0.5, 1.35 - h * 0.09))); }
    S.shadows.count = n; S.shadows.instanceMatrix.needsUpdate = true;
  }
  const inSolid = (x, y, z) => { for (const s of C.near(x, z)) { if (s.look === 'chop' || s.crush) continue; const top = s.kind === 'ramp' ? Math.min(s.y0, s.y1) : s.cy; if (y > top + 0.25 || y < top - s.h) continue; if (s.kind === 'cyl' ? Math.hypot(x - s.cx, z - s.cz) < s.r + 0.25 : Math.abs(x - s.cx) < s.hx + 0.25 && Math.abs(z - s.cz) < s.hz + 0.25) return true; } return false; };

  // the camera behind a runner. lookX, lookY: how far the player turned it.
  function follow(p, dt, { lookX = 0, lookY = 0, dir = null, speed = 0, snap = false } = {}) {
    const portrait = camera.aspect < 0.85;
    if (lookX || lookY) { cam.yaw -= lookX * 0.0042; cam.pitch = Math.max(0.02, Math.min(1.05, cam.pitch + lookY * 0.0034)); cam.manual = 1.6; }
    cam.manual = Math.max(0, cam.manual - dt);
    if (dir != null && (cam.manual <= 0 || snap)) { let d = dir - cam.yaw; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; cam.yaw += d * (snap ? 1 : Math.min(1, dt * (speed > 1 ? 2.1 : 0.7))); cam.pitch += ((portrait ? 0.42 : 0.36) - cam.pitch) * (snap ? 1 : Math.min(1, dt * 0.8)); }
    const kx = snap ? 1 : Math.min(1, dt * 14), ky = snap ? 1 : Math.min(1, dt * (p.y < cam.y - 2 ? 12 : 6));
    cam.x += (p.x - cam.x) * kx; cam.z += (p.z - cam.z) * kx; cam.y += (p.y - cam.y) * ky;
    now.x = cam.x; now.y = cam.y; now.z = cam.z;
    const want = portrait ? 9.8 : 8.4, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), hx = cam.x, hy = cam.y + 1.5, hz = cam.z;
    let dist = want; const bx = -Math.sin(cam.yaw) * cp, bz = -Math.cos(cam.yaw) * cp;
    for (let d = 1.2; d <= want; d += 0.4) if (inSolid(hx + bx * d, hy + sp * d, hz + bz * d)) { dist = Math.max(2.2, d - 0.5); break; }
    cam.dist += (dist - cam.dist) * (snap ? 1 : Math.min(1, dt * (dist < cam.dist ? 16 : 3)));
    cam.shake = Math.max(0, cam.shake - dt * 2.6); const s = cam.shake * cam.shake * 0.35;
    camera.position.set(hx + bx * cam.dist + Math.sin(realT * 61) * s, hy + sp * cam.dist + Math.sin(realT * 53) * s, hz + bz * cam.dist + Math.cos(realT * 57) * s);
    camera.lookAt(hx - bx * 2.4, hy + 0.35, hz - bz * 2.4);
    const fov = (portrait ? 66 : 57) + Math.max(0, speed - 7) * 1.5; cam.fov += (fov - cam.fov) * Math.min(1, dt * 5); if (Math.abs(camera.fov - cam.fov) > 0.05) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    rush += ((speed > 9 ? Math.min(1, (speed - 9) / 4) : 0) - rush) * Math.min(1, dt * 5);
  }
  // or a fixed view: the menu, the podium
  function view(px, py, pz, tx, ty, tz, fov = 45, k = 1) { camera.position.lerp(V.set(px, py, pz), k); V2.set(tx, ty, tz); camera.lookAt(V2); if (camera.fov !== fov) { camera.fov = cam.fov = fov; camera.updateProjectionMatrix(); } now.x = tx; now.y = ty; now.z = tz; rush = 0; }

  function render(dt) {
    // the shadow follows, in steps of a texel so it does not swim
    const st = 60 / (Q.shadow || 1024), fx0 = -Math.sin(cam.yaw), fz0 = -Math.cos(cam.yaw), cx = Math.round((now.x - fx0 * 12) / st) * st, cz = Math.round((now.z - fz0 * 12) / st) * st, cy = Math.round(now.y);
    sun.target.position.set(cx, cy, cz); sun.position.set(cx + SUN.x * 62, cy + SUN.y * 62, cz + SUN.z * 62); sun.target.updateMatrixWorld();
    hurt = Math.max(0, hurt - dt * 2); cull();
    if (composer) { gradePass.uniforms.hurt.value = hurt; gradePass.uniforms.speed.value = rush; composer.render(dt); } else renderer.render(scene, camera);
  }

  resize();
  return {
    scene, camera, renderer, assets: A, fx, chefs, cam, build, clear, update, follow, view, shadows, render, resize, splashColors: SPLASH,
    get course() { return C; }, get parts() { return S; },
    setQuality(q) { if (QUALITY[q] && QUALITY[q] !== Q) { Q = QUALITY[q]; setup(); } },
    hurt() { hurt = 1; cam.shake = 1; }, shake(v = 0.6) { cam.shake = Math.max(cam.shake, v); },
    passed(i) { if (S?.rings) { S.rings.setColorAt(i, sunC.set('#3BE0A0')); S.rings.instanceColor.needsUpdate = true; } },
    gong() { if (S) S.gongT = 0; }, podium(v) { if (S?.podium) S.podium.visible = v; },
    dispose() { clear(); chefs.clear(); fx.dispose(); A.dispose(); composer?.dispose(); for (const m of Object.values(D)) { m.map?.dispose(); m.dispose(); } liquid.dispose(); shaft.dispose(); scene.environment?.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
