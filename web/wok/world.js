// WOK WARS: everything you see. Builds the mountain around a course and
// draws the race; it never decides anything about the race itself.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { loadAssets } from './assets.js';
import { createFx } from './fx.js';
import { createChefs } from './chefs.js';
import { buildMountain } from './mountain.js';
import { loadNature, SUN } from './nature.js';
import { SURF, dressGeo, createKit, buildRoute, bake } from './route.js';
import { buildDangers, sunk } from './dangers.js';
import { STREAM } from './course.js';
import { DT } from './sim.js';

const TAU = Math.PI * 2;
// lite: simple shading that every phone and laptop keeps up with
export const QUALITY = {
  high: { dpr: 1.6, shadow: 2048, msaa: 4, bloom: true, decor: 1, fx: 1, tiny: 0.008, lo: 0.05 },
  medium: { dpr: 1.4, shadow: 1024, msaa: 0, bloom: false, decor: 0.85, fx: 0.7, tiny: 0.012, lo: 0.09, lite: true },
  low: { dpr: 1.15, shadow: 0, msaa: 0, bloom: false, decor: 0.6, fx: 0.4, tiny: 0.018, lo: 0.14, lite: true },
};
const SPLASH = [['#4FC3D9', '#FFFFFF'], ['#36B0B4', '#FFFFFF'], ['#7CDCC0', '#FFFFFF'], ['#E03A18', '#FFB067'], ['#A8E4FF', '#FFFFFF'], ['#FFD56B', '#FFFFFF']];
// real size of the models: [radius or half width, height, half depth]
const BASE = { board: [3.3, 0.7], dumpling: [1.55, 1.1], steamer: [1.65, 1.3], mill: [0.75, 3], popcorn: [1.35, 0.4], jar: [0.88, 2.7], jar2: [0.88, 2.7], plate: [2.1, 0.5], tofu: [0.7, 1.1, 0.7], tofuraft: [1.8, 0.8, 1.4], tray: [2.1, 0.35, 1.7], sugar: [1.2, 1.6, 1.2], icecube: [1, 1.5, 1],
  plank: [1.9, 0.3, 1.1], lotus: [1.7, 0.5], post: [0.75, 6], icicle: [0.9, 3], piston: [1.2, 1.8, 1.1] };
const MODEL = { tofuround: 'dumpling' };
const STEP = { beam: 'bamboo', bridge: 'bamboo', plank: 'bamboo', post: 'bamboo', rock: 'tile', lotus: 'tile', counter: 'tile', stairs: 'tile', tiles: 'tile', plate: 'porcelain', hub: 'porcelain', cloth: 'cloth', ice: 'ice', icecube: 'ice', belt: 'rubber', beltback: 'rubber', pan: 'steel', wok: 'steel', slide: 'steel', popcorn: 'steel', pin: 'bamboo', steamer: 'bamboo', noodle: 'soft', dumpling: 'soft', tofu: 'soft', tofuraft: 'soft', sugar: 'soft' };
export const stepSound = look => STEP[look] || 'wood';

export async function createWorld(canvas, { quality = 'high', onProgress } = {}) {
  let Q = QUALITY[quality];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.3, 900);
  scene.fog = new THREE.Fog('#C9DBE6', 70, 900); scene.background = new THREE.Color('#C9DBE6');
  let got = 0, pics = 0; const bar = () => onProgress?.(got * 0.82 + Math.min(1, pics / 6) * 0.14);
  const [A, N] = await Promise.all([loadAssets(v => { got = v; bar(); }, quality), loadNature(renderer, { onTick: () => { pics++; bar(); } })]);
  A.setLite(!!Q.lite); scene.fog.color = N.haze; // sky, ground and water; the fog and the sky share one colour
  const fx = createFx(scene), chefs = createChefs(scene, A); await chefs.ready;

  // ------------------------------------------------------------ light
  const sun = new THREE.DirectionalLight('#FFE3B4', 2.35), hemi = new THREE.HemisphereLight('#FFF1DC', '#8A9A78', 0.42);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 120; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 });
  scene.add(sun, sun.target, hemi);
  scene.environment = N.env; canvas.addEventListener('webglcontextrestored', () => { scene.environment = N.rebake(); }); // the phone took the graphics away for a while: that picture is gone
  scene.environmentIntensity = 0.9;
  const sky = N.sky; scene.add(sky);
  function lamps() { sun.intensity = Q.lite ? 3.0 : 3.1; hemi.intensity = Q.lite ? 1.45 : 0.35; } // simple shading has no sky to reflect

  // ------------------------------------------------------------ picture
  let composer = null, bloom = null, W0 = 1, H0 = 1;
  const grade = { uniforms: { tDiffuse: { value: null }, hurt: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float hurt; varying vec2 vUv; void main(){ vec2 d = vUv - 0.5; float r = dot(d, d);
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 1.2); c = mix(c, c * c * (3.0 - 2.0 * c), 0.16); c += vec3(0.012, 0.004, -0.008);
      c *= 1.0 - r * 0.55; c = mix(c, c * vec3(1.15, 0.55, 0.5), hurt * smoothstep(0.08, 0.5, r)); gl_FragColor = vec4(c, 1.0); }` };
  let gradePass = null, sharp = 1; // sharp: how much of the full resolution this device keeps up with
  function setup() {
    composer?.dispose(); composer = null; bloom?.dispose(); bloom = null;
    const dpr = Math.min(window.devicePixelRatio || 1, Q.dpr) * sharp; lamps();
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

  // draw at this part of the full resolution (device.js decides); wipes the picture, so only just before drawing
  function sharpness(v) { if (v === sharp) return; sharp = v; const dpr = Math.min(window.devicePixelRatio || 1, Q.dpr) * sharp; renderer.setPixelRatio(dpr); composer?.setPixelRatio(dpr); }

  // ------------------------------------------------------------ helpers
  let G = null, C = null, S = null; // the group of this course, the course, and its moving parts
  const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), SC = new THREE.Vector3(), QT = new THREE.Quaternion(), QX = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0), ZA = new THREE.Vector3(0, 0, 1);
  const matrix = (x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx) => M4.compose(V.set(x, y, z), QT.setFromAxisAngle(UP, yaw), SC.set(sx, sy, sz));
  // The same model many times: one draw call per material, and only the ones
  // that are in view and large enough to notice (see cull).
  let packs = [];
  function pack(meshes, n, own = false) {
    const box = new THREE.Box3(); for (const m of meshes) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); m.instanceMatrix = meshes[0].instanceMatrix; m.userData.own = own; G.add(m); }
    const c = box.getCenter(new THREE.Vector3()), r = box.getSize(V).length() / 2, src = new Float32Array(n * 16), sph = new Float32Array(n * 4), P = { meshes, n, src, sph, half: box.getSize(new THREE.Vector3()).multiplyScalar(0.5), dirty: true, hash: -1, cast: meshes[0].castShadow };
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
    const P = pack([m], n, geometry !== disc); m.setMatrixAt = P.set; m.pack = P; return m;
  }
  const FR = new THREE.Frustum(), PV = new THREE.Matrix4(); let behind = false; // the camera is following somebody
  const seen = (x, y, z, r) => { for (const p of FR.planes) if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) return false; return true; };
  function fill(meshes, list, k, src) {
    const out = meshes[0].instanceMatrix;
    for (let j = 0; j < k; j++) { const i = list[j] * 16; out.array.set(src.subarray(i, i + 16), j * 16); }
    if (k) { out.clearUpdateRanges(); out.addUpdateRange(0, k * 16); out.needsUpdate = true; }
    for (const m of meshes) { m.count = k; m.visible = k > 0; }
  }
  // how far a point (from the middle of thing i) is from the box round it
  function near0({ src, half }, i, x, y, z) {
    let q = 0; for (let k = 0; k < 3; k++) { const o = i * 16 + k * 4, a = src[o], b = src[o + 1], c = src[o + 2], l = Math.sqrt(a * a + b * b + c * c) || 1, v = Math.max(0, Math.abs(a * x + b * y + c * z) / l - (k ? k === 1 ? half.y : half.z : half.x) * l); q += v * v; }
    return Math.sqrt(q);
  }
  function cull() {
    camera.updateMatrixWorld(); FR.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const e = camera.position, tiny = Q.tiny, lx = now.x - e.x, ly = now.y + 0.9 - e.y, lz = now.z - e.z, ll = lx * lx + ly * ly + lz * lz || 1;
    for (const P of packs) {
      const { sph, src, n } = P, near = P.cast && Q.shadow ? 26 : 0, L = P.list ||= new Uint16Array(n), F = P.far ||= new Uint16Array(n); let k = 0, f = 0, hash = 7;
      for (let i = 0; i < n; i++) {
        const q = i * 4, x = sph[q], y = sph[q + 1], z = sph[q + 2], r = sph[q + 3], d = Math.hypot(x - e.x, y - e.y, z - e.z);
        if (r < tiny * d || (!seen(x, y, z, r) && !(near && Math.hypot(x - now.x, z - now.z) < near + r))) continue;
        if (behind && d < r + 1.4 && near0(P, i, e.x - x, e.y - y, e.z - z) < 1.4) continue; // right at the lens
        if (P.roll && behind && z > now.z + 2 && d < r * 2.2 + 1) continue; // it rolled past you
        if (behind && r < 5 && y > now.y + 0.7 && d < 16 && !(P.hits && Math.hypot(x - now.x, z - now.z) < r + 0.5)) { // but never what can still hit you
          // hangs or stands right between you and the camera: leave it out
          const u = ((x - e.x) * lx + (y - e.y) * ly + (z - e.z) * lz) / ll; if (d < r * 1.3 + 0.6 || u > -0.1 && u < 0.9 && Math.hypot(e.x + lx * u - x, e.y + ly * u - y, e.z + lz * u - z) < r * 0.75 + 0.2) continue;
        }
        if (P.lo && r < Q.lo * d) { F[f++] = i; hash = (hash * 31 - i - 1) | 0; } else { L[k++] = i; hash = (hash * 31 + i + 1) | 0; }
      }
      if (!P.dirty && hash === P.hash) continue;
      P.dirty = false; P.hash = hash; fill(P.meshes, L, k, src); if (P.lo) fill(P.lo, F, f, src);
    }
    for (const c of chefs.list.values()) { const p = c.root.position, d = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z); if (c.root.visible && !seen(p.x, p.y + 1, p.z, 1.8) && !(Q.shadow && d < 20)) c.root.visible = false; chefs.detail(c, d > (Q.lite ? 11 : 24)); }
  }
  const decal = draw => { const k = document.createElement('canvas'); k.width = k.height = 256; draw(k.getContext('2d')); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });
  const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const D = {
    blob: flat(decal(g => { const q = g.createRadialGradient(128, 128, 8, 128, 128, 124); q.addColorStop(0, 'rgba(40,14,8,.62)'); q.addColorStop(0.6, 'rgba(40,14,8,.36)'); q.addColorStop(1, 'rgba(40,14,8,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); })),
    ring: flat(decal(g => { g.strokeStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 88, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 4); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -62, 7, 0, 7); g.fill(); g.restore(); } })),
    mine: flat(decal(g => { g.strokeStyle = 'rgba(70,30,0,.45)'; g.lineWidth = 26; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); g.strokeStyle = '#FFD24A'; g.lineWidth = 15; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); })),
    mat: flat(decal(g => { g.fillStyle = '#C4212B'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#F2C35A'; g.lineWidth = 7; for (const r of [116, 74]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.lineWidth = 6; for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 6); g.beginPath(); g.arc(0, -95, 9, 0, 7); g.stroke(); g.restore(); } g.fillStyle = '#F2C35A'; for (let i = 0; i < 4; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0, -56); g.quadraticCurveTo(26, -30, 0, -8); g.quadraticCurveTo(-26, -30, 0, -56); g.fill(); g.restore(); } })),
    warn: flat(decal(g => { g.strokeStyle = 'rgba(214,40,40,.85)'; g.lineWidth = 14; g.setLineDash([42, 24]); g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = 'rgba(214,40,40,.16)'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill(); })),
    arrow: flat(decal(g => { g.strokeStyle = '#fff'; g.lineWidth = 30; g.lineJoin = g.lineCap = 'round'; for (const y of [64, 128, 192]) { g.globalAlpha = 1 - (y - 64) / 200; g.beginPath(); g.moveTo(66, y + 26); g.lineTo(128, y - 26); g.lineTo(190, y + 26); g.stroke(); } }), { color: '#F6B93B' }),
    soy: new THREE.MeshStandardMaterial({ color: '#2A0F08', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: null, alphaMap: decal(g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 96 + 16 * Math.sin(a * 3 + 1) + 9 * Math.sin(a * 7); g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); }) }),
  };

  // ------------------------------------------------------------ building
  function clear() {
    if (!G) return;
    scene.remove(G);
    G.traverse(o => { if (o.userData.own) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); packs = [];
    G = S = C = null;
  }

  function build(course) {
    clear(); C = course; G = new THREE.Group(); scene.add(G); A.setLite(!!Q.lite);
    S = { models: [], poles: [], belts: [] };

    // --- the large surfaces, one mesh per material
    const kit = createKit({ A, C, STREAM }), { groups, put, pole, below } = kit;
    const legs = [], leg = kit.pole; kit.pole = (...a) => { if (a[0] === 'leg') legs.push([a[3], a[6], a[7]]); return leg(...a); }; // where the route stands in the water: mountain.js puts foam there
    buildRoute({ C, Q, A, kit });

    // --- the mountain itself
    buildMountain({ C, Q, A, G, N, many, matrix, legs });
    N.mood(0, 1);

    // --- the props of the course
    const byModel = {};
    for (const s of C.solids) { const n = MODEL[s.look] || s.look; if (!SURF[s.look] && BASE[n]) (byModel[n] ||= []).push(s); }
    for (const [n, l] of Object.entries(byModel)) {
      const b = BASE[n], m = many(n, l.length, {});
      l.forEach((s, i) => { s.sx = (s.kind === 'cyl' ? s.r : s.lhx) / b[0]; s.sy = s.h / b[1]; s.sz = b[2] ? s.lhz / b[2] : s.sx; m.set(i, matrix(s.x, s.y, s.z, s.yaw, s.sx, s.sy, s.sz)); }); m.done();
      const live = l.map((s, i) => [s, i]).filter(([s]) => s.move || s.spin || s.bounce || s.pop || s.crumble || s.blink);
      if (live.length) S.models.push({ m, live }); m.hits = live.some(s => s.crush || s.push);
    }
    // poles under what would otherwise float, ropes above what hangs
    const stands = C.solids.filter(s => ['board', 'dumpling', 'tofuraft', 'tray', 'plate', 'sugar', 'icecube'].includes(MODEL[s.look] || s.look) && !SURF[s.look] || (s.look === 'tofu' && s.move)).filter(s => !(s.look === 'icecube' && s.move) && s.look !== 'tofuround');
    { const m = manyGeo(dressGeo(new THREE.CylinderGeometry(0.3, 0.42, 1, 8).translate(0, -0.5, 0), 3, { shade: 0.5 }), A.mat('lacquer', { vertexColors: true }), stands.length, { cast: true });
      const setPole = (s, i, x, y, z) => { const b = below(x, z), top = y - s.h * 0.8; m.setMatrixAt(i, matrix(x, top, z, 0, 1, Math.max(0.1, top - b), 1)); };
      stands.forEach((s, i) => setPole(s, i, s.x, s.y, s.z)); S.poles = { m, live: stands.map((s, i) => [s, i]).filter(([s]) => s.move), setPole }; }
    S.dangers = buildDangers({ C, Q, A, G, D, fx, disc, many, manyGeo, matrix, kit });

    // --- checkpoints, arrows, things to pick up
    const K = C.checkpoints, n = K.length;
    { const m = manyGeo(disc, D.mat, n - 1, { order: 1 }); K.slice(1).forEach((k, i) => m.setMatrixAt(i, matrix(k.x, k.y + 0.022, k.z, 0, 3.7))); }
    { const m = manyGeo(disc, D.ring, n, { order: 2, free: true }); K.forEach((k, i) => { m.setMatrixAt(i, matrix(k.x, k.y + 0.028, k.z, 0, i ? 4.9 : 0.01)); m.setColorAt(i, new THREE.Color('#FFF1CF')); }); S.rings = m; }
    { const l = K.map(k => [k.x + k.fx * (Math.abs(k.fx) > 0.5 ? k.hx : k.hz) * 0.62, k.y, k.z + k.fz * (Math.abs(k.fz) > 0.5 ? k.hz : k.hx) * 0.62, Math.atan2(-k.fx, -k.fz)]); const m = manyGeo(disc, D.arrow, l.length, { order: 1 }); l.forEach((q, i) => m.setMatrixAt(i, matrix(q[0], q[1] + 0.03, q[2], q[3], 2.3))); }
    { // two lanterns on bamboo at every checkpoint
      const l = []; for (const k of K.slice(1)) for (const s of [-1, 1]) { const w = (Math.abs(k.fx) > 0.5 ? k.hz : k.hx) - 0.35; l.push([k.x - k.fz * s * w, k.y, k.z + k.fx * s * w]); }
      const m = many('lantern', l.length, { cast: true, receive: false }), stick = manyGeo(new THREE.CylinderGeometry(0.13, 0.135, 4.5, 8).translate(0, 2.15, 0), A.mat('bamboo'), l.length, { cast: true }); l.forEach((q, i) => { m.set(i, matrix(q[0], q[1] + 4.35, q[2], 0, 0.42)); stick.setMatrixAt(i, matrix(q[0], q[1], q[2])); }); m.done(); }
    S.coins = C.coins.length ? many('coin', C.coins.length, { cast: false }) : null;
    S.items = C.items.length ? many('powerbox', C.items.length, {}) : null;
    S.puddles = manyGeo(disc, D.soy, 48, { free: true, order: 2 }); S.puddles.count = 0;
    S.shadows = manyGeo(disc, D.blob, 14, { free: true, order: 1, receive: false }); S.shadows.count = 0;
    S.mine = new THREE.Mesh(disc, D.mine); S.mine.renderOrder = 2; S.mine.visible = false; S.mine.matrixAutoUpdate = false; G.add(S.mine); // the gold ring under your own chef

    // --- the finish
    const f = C.finish, fy = Math.atan2(-f.fx, -f.fz);
    { const a = A.make('arch'); a.position.set(f.x, f.y, f.z); a.rotation.y = fy; G.add(a);
      const g = A.make('gong'); g.position.set(f.x + f.fx * 8, f.y, f.z + f.fz * 8); g.rotation.y = fy; G.add(g); S.gong = g;
      const d0 = A.has('gongdisc') ? A.make('gongdisc') : null; if (d0) { d0.position.y = 4.8; g.add(d0); S.gongdisc = d0; }
      const p = A.make('podium'); p.position.set(f.x + f.fx * 3.4, f.y, f.z + f.fz * 3.4); p.rotation.y = fy; p.visible = false; G.add(p); S.podium = p; }

    for (const [k, group] of groups) {
      const { material } = group; G.add(bake(group));
      if (k === 'belt' || k === 'beltback') { // each belt runs at its own speed, so it needs its own copy of the pictures
        if (!material.userData.ownMaps) { for (const q of ['map', 'normalMap', 'roughnessMap']) if (material[q]) material[q] = material[q].clone(); material.metalnessMap = material.roughnessMap; material.userData.ownMaps = true; }
        S.belts.push({ m: material, speed: Math.hypot(...C.solids.find(s => s.look === k).conv) / material.userData.size });
      }
    }
    warm();
  }

  // Prepare every material and picture now, so the first look at something new never stutters.
  function warm() {
    renderer.compile(scene, camera);
    const seen = new Set(); scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap']) if (m[k] && !seen.has(m[k])) { seen.add(m[k]); renderer.initTexture(m[k]); } });
  }

  // ------------------------------------------------------------ every frame
  const cam = { yaw: Math.PI, pitch: 0.3, x: 0, y: 2, z: 0, floor: 0, stood: 0, manual: 0 };
  const now = { x: 0, y: 0, z: 0 }, sunC = new THREE.Color(), ball = {};
  let frame = 0, realT = 0, hurt = 0;

  // a: how far we are between the last two steps of the race
  function update(W, a, dt, { focus, me } = {}) {
    if (!S) return;
    frame++; realT += dt; N.setTime(realT);
    const t = W.t - DT * (1 - a), lerp = (p, c) => p + (c - p) * a;
    for (const g of S.models) {
      for (const [s, i] of g.live) {
        let y = lerp(s.py, s.cy), sx = 1, sy = 1;
        if (s.bounce) { const k = t - (s.hitT ?? -9); sy = 1 + (k < 1 ? -Math.cos(k * 22) * Math.exp(-k * 6) * 0.42 : 0) + Math.sin(realT * 2 + s.id) * 0.025; sx = 1 / Math.sqrt(sy); y -= s.h * (1 - sy); }
        if (s.pop) { const k = (((t + s.phase) % s.period) + s.period) % s.period, left = s.period - k; if (left < 0.6) { y += Math.sin(realT * 70) * 0.05 * (1 - left / 0.6); } if (k < 0.25) y += Math.sin(k / 0.25 * Math.PI) * 0.7; if (k < dt * 1.5) fx.burst(s.cx, s.cy + 0.3, s.cz, 12, { speed: 3, up: 11, spread: 0.8, colors: ['#FFF6D8', '#FFE08A'], life: 0.9, size: 0.45, size1: 0.35, shape: 'puff', g: 18 }); }
        if (s.warn > 0) y += Math.sin(realT * 60 + s.id) * 0.04 * s.warn; // it is about to go
        if (s.show != null && s.show < 1) { y -= s.crumble ? (1 - s.show) ** 2 * 7 : s.blink ? sunk(s, C.level(s.z) + STREAM) : 0; if (!s.crumble && !s.blink) sx = sy = Math.max(0.001, s.show); else if (s.show <= 0) sx = sy = 0.001; }
        g.m.set(i, matrix(lerp(s.px, s.cx), y, lerp(s.pz, s.cz), lerp(s.pyaw, s.cyaw), s.sx * sx, s.sy * sy, s.sz * sx));
      }
      g.m.done();
    }
    for (const [s, i] of S.poles.live) S.poles.setPole(s, i, lerp(s.px, s.cx), lerp(s.py, s.cy), lerp(s.pz, s.cz)); S.poles.m.instanceMatrix.needsUpdate = true;
    S.dangers.update({ t, lerp, realT, dt, focus: focus || now });
    if (S.coins) { C.coins.forEach((k, i) => S.coins.set(i, k.got ? matrix(0, -60, 0, 0, 0.001) : matrix(k.x, k.y + Math.sin(realT * 2.4 + k.id) * 0.1, k.z, realT * 2.6 + k.id * 0.5, 1))); S.coins.done(); }
    if (S.items) { C.items.forEach((k, i) => { const u = t - k.until, s = u < 0 ? 0.001 : Math.min(1, u * 3); S.items.set(i, matrix(k.x, k.y + Math.sin(realT * 2 + k.id) * 0.14, k.z, realT * 1.1 + k.id, s * 1.05)); }); S.items.done(); }
    { let n = 0; for (const u of W.puddles) if (n < 48) S.puddles.setMatrixAt(n++, matrix(u.x, u.y + 0.035, u.z, u.x * 3, 1.9 * Math.min(1, (u.until - t) * 1.5))); S.puddles.count = n; S.puddles.instanceMatrix.needsUpdate = true; }
    for (const b of S.belts) for (const q of ['map', 'normalMap', 'roughnessMap']) if (b.m[q]) b.m[q].offset.y = -(t * b.speed) % 1;
    const F = focus || now;
    if (S.gongT != null && S.gongdisc) { S.gongT += dt; S.gongdisc.rotation.x = Math.sin(S.gongT * 9) * Math.exp(-S.gongT * 0.8) * 0.3; }

    // the air of the zone we are in
    const z = C.zoneAt(F.x, F.z), k = Math.min(1, dt * 1.6);
    N.mood(z, k); sun.color.lerp(N.sunOf[z], k); hemi.color.lerp(N.ambOf[z], k);
    // steam over the hot springs, snow, blossom, flour
    if (z === 2 && Math.random() < Q.fx * dt * 14) { const q = F.z - 4 - Math.random() * 26; fx.steam((Math.random() - 0.5) * 24, C.level(q) + STREAM + 0.4, q); }
    if (z === 4 && Math.random() < dt * 40 * Q.fx) fx.emit(F.x + (Math.random() - 0.5) * 24, F.y + 9, F.z + (Math.random() - 0.5) * 24 - 6, 0.4, -2.2, 0.3, { color: '#FFFFFF', life: 5, size: 0.14, shape: 'dot', alpha: 0.9 });
    if ((z === 5 || z === 3) && Math.random() < dt * 9 * Q.fx) fx.emit(F.x + (Math.random() - 0.5) * 24, F.y + 9, F.z + (Math.random() - 0.5) * 24, 0.3, -1.3, 0.3, { color: z === 3 ? ['#E2752E', '#C9402A', '#F2B04A'][frame % 3] : ['#F7A8C0', '#FFD0DC', '#F2B632'][frame % 3], life: 6, size: 0.3, shape: 'petal', alpha: 0.95 });
    for (const q of C.clouds) if (Math.abs(q.x - F.x) < 26 && Math.abs(q.z - F.z) < 26 && Math.random() < dt * 9 * Q.fx) fx.emit(q.x + (Math.random() - 0.5) * 9, q.y + (Math.random() - 0.3) * 1.6, q.z + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 0.5, 0.15, 0, { color: '#FFF7E8', life: 2.6, size: 1.6, size1: 3.2, shape: 'puff', alpha: 0.4 });
    fx.update(realT, scene.fog);
  }

  // round shadows straight below the runners: they tell you where you land
  function shadows(list) {
    let n = 0; S.mine.visible = false;
    for (const p of list) if (n < 14 && p.floor > p.y - 40) { const h = Math.max(0, p.y - p.floor); S.shadows.setMatrixAt(n++, matrix(p.x, p.floor + 0.04, p.z, 0, Math.max(0.5, 1.35 - h * 0.09))); if (p.me) { S.mine.visible = true; S.mine.matrix.copy(matrix(p.x, p.floor + 0.05, p.z, 0, 1.55)); S.mine.updateMatrixWorld(true); } }
    S.shadows.count = n; S.shadows.instanceMatrix.needsUpdate = true;
  }
  // The camera behind a runner. The route always goes the same way, so the
  // camera does too: it never swings by itself, does not bob with a jump, and
  // nothing can push it about. lookX, lookY: how far the player turned it.
  const ease = (rate, dt) => 1 - Math.exp(-rate * dt), PITCH = 0.27;
  function follow(p, dt, { lookX = 0, lookY = 0, still = false, snap = false, up = 0 } = {}) {
    const portrait = camera.aspect < 0.85;
    if (lookX || lookY) { cam.yaw = Math.max(Math.PI - 1.35, Math.min(Math.PI + 1.35, cam.yaw - lookX * 0.0034)); cam.pitch = Math.max(0.05, Math.min(0.85, cam.pitch + lookY * 0.0026)); cam.manual = 2.2; }
    cam.manual = Math.max(0, cam.manual - dt);
    if (snap) { cam.yaw = Math.PI; cam.pitch = PITCH; cam.manual = 0; }
    else if (cam.manual <= 0 && !still) { cam.yaw += (Math.PI - cam.yaw) * ease(1.3, dt); cam.pitch += (PITCH - cam.pitch) * ease(1.3, dt); }
    // the height of the floor, not of the feet: a jump leaves the picture still
    // Nor does it dive after somebody who falls: under the route there is only wood in front of the lens.
    if (p.ground || snap) cam.stood = p.y;
    if (p.ground) cam.floor = p.y; else if (p.y < cam.floor) cam.floor = Math.max(p.y, cam.stood - 1); else cam.floor = Math.max(cam.floor, p.y - 2.4);
    if (snap) { cam.x = p.x; cam.y = p.y; cam.z = p.z; cam.floor = p.y; }
    cam.x += (p.x - cam.x) * ease(7, dt); cam.z += (p.z - cam.z) * ease(10, dt); cam.y += (cam.floor - cam.y) * ease(cam.y - cam.floor > 3 ? 7 : 4.5, dt);
    now.x = cam.x; now.y = cam.y; now.z = cam.z; behind = true;
    const dist = portrait ? 10.5 : 9, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), bx = -Math.sin(cam.yaw), bz = -Math.cos(cam.yaw), hy = cam.y + 1.5;
    camera.position.set(cam.x + bx * cp * dist, hy + sp * dist, cam.z + bz * cp * dist);
    camera.lookAt(cam.x - bx * 5, hy + 0.9 + up * 2.6, cam.z - bz * 5); // a little ahead: there you have to go
    const fov = portrait ? 66 : 56; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
  // or a fixed view: the menu, the podium
  function view(px, py, pz, tx, ty, tz, fov = 45, k = 1) { behind = false; camera.position.lerp(V.set(px, py, pz), k); V2.set(tx, ty, tz); camera.lookAt(V2); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } now.x = tx; now.y = ty; now.z = tz; }

  function render(dt) {
    // the shadow follows, in steps of a texel so it does not swim
    const st = 60 / (Q.shadow || 1024), fx0 = -Math.sin(cam.yaw), fz0 = -Math.cos(cam.yaw), cx = Math.round((now.x - fx0 * 12) / st) * st, cz = Math.round((now.z - fz0 * 12) / st) * st, cy = Math.round(now.y);
    sun.target.position.set(cx, cy, cz); sun.position.set(cx + SUN.x * 62, cy + SUN.y * 62, cz + SUN.z * 62); sun.target.updateMatrixWorld();
    hurt = Math.max(0, hurt - dt * 2); sky.position.copy(camera.position); cull();
    if (composer) { gradePass.uniforms.hurt.value = hurt; composer.render(dt); } else renderer.render(scene, camera);
  }

  resize();
  return {
    scene, camera, renderer, assets: A, fx, chefs, cam, build, clear, update, follow, view, shadows, render, resize, splashColors: SPLASH,
    get course() { return C; }, get parts() { return S; },
    setQuality(q) { if (!QUALITY[q] || QUALITY[q] === Q) return false; Q = QUALITY[q]; A.need(q); setup(); return true; },
    hurt() { hurt = 0.6; }, sharpness,
    passed(i) { if (S?.rings) { S.rings.setColorAt(i, sunC.set('#3BE0A0')); S.rings.instanceColor.needsUpdate = true; } },
    gong() { if (S) S.gongT = 0; }, podium(v) { if (S?.podium) S.podium.visible = v; },
    dispose() { clear(); chefs.clear(); fx.dispose(); A.dispose(); composer?.dispose(); for (const m of Object.values(D)) { m.map?.dispose(); m.dispose(); } N.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
