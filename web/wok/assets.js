// WOK WARS: the models made in Blender (art/wok) and the materials of the
// large surfaces, which are built here from photo-scanned pictures that tile
// (art/wok/materials.py).
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { rng } from './course.js';
const { gunzipSync } = THREE;

const url = p => new URL(p, import.meta.url).href;
// metres that one repeat of a texture covers
const SETS = { granite: 3.4, flag: 4.8, timber: 6.6, cloth: 4.6, jade: 4.6, ice: 7, flour: 5, steel: 4, belt: 2.6, noodle: 3, pin: 2.6, chop: 2, temple: 4.4, carpet: 4.4, lacquer: 2.6, bamboo: 1.9, weave: 1.6, walnut: 3, oldwood: 2.2, rock: 4 };
const BIG = ['granite', 'flag', 'timber']; // these fill the screen
// which pictures a quality needs: colour, normal map, roughness
const WANT = { low: () => 'c', medium: k => BIG.includes(k) ? 'cn' : 'c', high: () => 'cnr' };
const ANISO = { low: 2, medium: 4 }; // sharp at flat angles, as far as the device can pay for it
// what the weather does to a set: [uneven colour, moss, snow]
const WEATHER = { granite: [0.7, 0.7, 0.75], flag: [0.7, 0.5, 0.65], rock: [0.8, 0.9, 0.8], timber: [0.8, 0.3, 0.6], oldwood: [0.8, 0.5, 0.75], walnut: [0.6, 0.2, 0.5], lacquer: [0.6, 0, 0.6], temple: [0.7, 0, 0.12],
  bamboo: [0.5, 0.2, 0.4], jade: [0.4, 0.35, 0.3], cloth: [0.55, 0, 0], carpet: [0.5, 0, 0.15], flour: [0.5, 0, 0], steel: [0.35, 0, 0], pin: [0.45, 0, 0], chop: [0.4, 0, 0], ice: [0.6, 0, 0.45], noodle: [0.35, 0, 0], weave: [0.5, 0, 0], belt: [0, 0, 0] };

// Large soft spots over everything, by the place in the world, so a long stair
// never looks stamped; moss in the wet zones and snow high up. One extra look
// at a tiny picture.
const spots = () => {
  const n = 64, d = new Uint8Array(n * n * 4), R = rng(5), grid = q => Array.from({ length: q * q }, R);
  const layers = [[[4, 0.6], [9, 0.4]], [[3, 0.6], [7, 0.4]], [[8, 0.4], [16, 0.35], [32, 0.25]], [[4, 1]]].map(l => l.map(([q, w]) => [q, w, grid(q)]));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) layers.forEach((l, c) => {
    let v = 0; for (const [q, w, g] of l) { const x = i / n * q, y = j / n * q, a = Math.floor(x), b = Math.floor(y), u = x - a, t = y - b, su = u * u * (3 - 2 * u), st = t * t * (3 - 2 * t), at = (p, r) => g[(r % q) * q + p % q]; v += w * ((at(a, b) * (1 - su) + at(a + 1, b) * su) * (1 - st) + (at(a, b + 1) * (1 - su) + at(a + 1, b + 1) * su) * st); }
    d[(j * n + i) * 4 + c] = Math.max(0, Math.min(255, (v - 0.5) * 1.7 * 255 + 128));
  });
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
// the zones along -z: moss from x to y, snow from z on (route.js sets it for each course)
const land = { value: new THREE.Vector4(-1e5, -1e5, -1e5, 0) };
function weather(m, amount, mac) {
  const how = { value: new THREE.Vector3(...amount) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { wkMac: { value: mac }, wkHow: how, wkLand: land });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 wkP;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wkQ = vec4(transformed, 1.0); vec3 wkN = normal;
      #ifdef USE_INSTANCING
        wkQ = instanceMatrix * wkQ; wkN = mat3(instanceMatrix) * wkN;
      #endif
      wkP = vec4((modelMatrix * wkQ).xyz, normalize(mat3(modelMatrix) * wkN).y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D wkMac; uniform vec3 wkHow; uniform vec4 wkLand; varying vec4 wkP;').replace('#include <color_fragment>', `
      vec3 wkC = diffuseColor.rgb;
      #include <color_fragment>
      { vec4 q = texture2D(wkMac, wkP.xz * 0.059 + wkP.y * vec2(0.037, 0.051)); float l = dot(wkC, vec3(0.34));
        diffuseColor.rgb *= mix(vec3(1.0), (0.74 + 0.56 * q.r) * mix(vec3(1.06, 1.0, 0.91), vec3(0.95, 1.0, 1.05), q.g), wkHow.x);
        float shade = dot(diffuseColor.rgb, vec3(0.34)) / max(l, 0.02);
        float wet = smoothstep(wkLand.x + 14.0, wkLand.x - 6.0, wkP.z) * smoothstep(wkLand.y - 14.0, wkLand.y + 6.0, wkP.z) * 0.75 + 0.25;
        float ms = wkHow.y * wet * smoothstep(0.58, 0.90, q.b * 0.7 + (1.0 - wkP.w) * 0.16 + (0.5 - l) * 0.55);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.17, 0.045) * (0.55 + 1.6 * l) * shade, ms * smoothstep(wkLand.z - 4.0, wkLand.z + 14.0, wkP.z));
        float sn = wkHow.z * wkLand.w * smoothstep(wkLand.z + 5.0, wkLand.z - 16.0, wkP.z) * smoothstep(0.34, 0.62, wkP.w * 0.46 + q.b * 0.52 + (l - 0.3) * 0.35 - 0.17);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.86, 0.95) * min(1.0, 0.35 + shade * 0.65), sn); }`);
  };
  m.customProgramCacheKey = () => 'wokweather';
}

// tier: the quality to load for ('high', 'medium', 'low'); need() fetches the rest later
export async function loadAssets(onProgress = () => {}, tier = 'high') {
  if (typeof onProgress !== 'function') { tier = onProgress?.tier; onProgress = () => {}; }
  if (!WANT[tier]) tier = 'high';
  const loader = new THREE.GLTFLoader(), tl = new THREE.TextureLoader();
  const names = Object.keys(SETS), tex = {}, mac = spots(), total = names.reduce((n, k) => n + WANT[tier](k).length, 0) + 12;
  let n = 0, ready = false; const tick = (k = 1) => { n += k; if (!ready) onProgress(Math.min(1, n / total)); }; // what comes later is not worth a loading screen
  const busy = new Map(); // every picture is fetched once
  const one = (name, kind) => {
    const key = name + kind; if (busy.has(key)) return busy.get(key);
    const p = new Promise(res => tl.load(url(`./assets/tex/${name}_${kind}.webp`), t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO[tier] || 8;
      if (kind === 'c') t.colorSpace = THREE.SRGBColorSpace;
      (tex[name] ||= {})[kind] = t; tick(); res(t);
    }, undefined, () => { tick(); busy.delete(key); res(null); }));
    busy.set(key, p); return p;
  };
  // the models are gzipped GLB files (art/wok/pack.py)
  const model = async name => {
    const r = await fetch(url(`./assets/${name}.pack`)); if (!r.ok) throw new Error(`wok: ${name} ${r.status}`);
    let b = new Uint8Array(await r.arrayBuffer()); tick(3);
    if (b[0] === 0x1f && b[1] === 0x8b) b = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : gunzipSync(b);
    const g = await loader.parseAsync(b.buffer, ''); tick(); return g;
  };
  const [kitchen, chef, mountain, dangers] = await Promise.all([
    model('kitchen'), model('chef'), model('mountain'), model('dangers').catch(() => null),
    ...names.flatMap(k => [...WANT[tier](k)].map(q => one(k, q))),
  ]);
  const items = {};
  kitchen.scene.updateMatrixWorld(true);
  for (const o of kitchen.scene.children) items[o.name] = o;
  mountain.scene.updateMatrixWorld(true); // trees, rocks, the far peaks and the pagoda (art/wok/mountain.py)
  for (const o of mountain.scene.children) items[o.name] = o;
  if (dangers) { dangers.scene.updateMatrixWorld(true); for (const o of dangers.scene.children) items[o.name] = o; } // boulders, rams, sweepers, posts (art/wok/dangers.py)
  // flame and gongdisc may hang under their parents
  kitchen.scene.traverse(o => { if (!items[o.name]) items[o.name] = o; });

  // ------------------------------------------------------------ materials
  // lite: Lambert shading with only the colour picture; for every device that is not a gaming computer
  ready = true;
  let lite = false, level = tier; const mats = new Map();
  const soft = ({ roughness, metalness, envMapIntensity, name, ...o }) => o;
  const thin = m => { // the same material with simple shading
    if (!m.isMeshStandardMaterial) return m;
    const key = 'thin' + m.uuid; if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ name: m.name, map: m.map, color: m.color, vertexColors: m.vertexColors, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, transparent: m.transparent, opacity: m.opacity, side: m.side, alphaTest: m.alphaTest }));
    return mats.get(key);
  };
  // hang the pictures that are there on a material; a belt has its own copies, because it moves them (world.js)
  function hang(m) {
    const t = tex[m.name] || {}, u = m.userData, own = x => x && u.ownMaps ? x.clone() : x;
    const set = (q, x) => { if (x && !m[q]) { m[q] = own(x); m.needsUpdate = true; } };
    set('map', t.c); if (u.bumpy) set('normalMap', t.n);
    if (m.isMeshStandardMaterial && t.r && !m.roughnessMap) { set('roughnessMap', t.r); m.metalnessMap = m.roughnessMap; m.metalness = u.metal; }
  }
  function mat(set, o = {}) {
    const bumpy = !lite || (level !== 'low' && BIG.includes(set)), key = (lite ? bumpy ? 'm' : 'l' : '') + set + JSON.stringify(o);
    if (mats.has(key)) return mats.get(key);
    const { color = '#ffffff', rough = 1, metal = 1, normal = 1, env = 1, ...rest } = o;
    const m = lite ? new THREE.MeshLambertMaterial({ color, ...soft(rest) }) : new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, envMapIntensity: env, ...rest });
    m.normalScale?.set(normal, normal);
    m.name = set; Object.assign(m.userData, { size: SETS[set] || 4, bumpy, metal });
    if (WEATHER[set]) weather(m, WEATHER[set], mac);
    hang(m); mats.set(key, m);
    return m;
  }
  // The pictures a better quality needs; they appear on what is already there as they come in.
  async function need(t = 'high') {
    level = t; const l = names.flatMap(k => [...WANT[t](k)].filter(q => !tex[k]?.[q]).map(q => [k, q])); if (!l.length) return;
    await Promise.all(l.map(async ([k, q]) => { if (await one(k, q)) for (const m of mats.values()) if (m.name === k) hang(m); }));
  }
  const plain = (color, o = {}) => {
    const key = (lite ? 'l' : '') + 'plain' + color + JSON.stringify(o);
    if (!mats.has(key)) mats.set(key, lite ? new THREE.MeshLambertMaterial({ color, ...soft(o) }) : new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0, ...o }));
    return mats.get(key);
  };

  // The parts of a model with its own place baked in, ready for instancing.
  const partsOf = new Map();
  const parts = name => { const l = whole(name); return lite ? l.map(p => ({ geometry: p.geometry, material: thin(p.material) })) : l; };
  function whole(name) {
    if (partsOf.has(name)) return partsOf.get(name);
    const root = items[name], out = [];
    if (!root) { console.warn('wok: no model', name); out.push({ geometry: new THREE.RoundedBoxGeometry(1, 1, 1, 2, 0.15).translate(0, -0.5, 0), material: new THREE.MeshStandardMaterial({ color: '#E08A3C' }) }); }
    else {
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      root.traverse(o => { if (o.isMesh && (o === root || !['flame', 'gongdisc'].includes(o.name) || name === o.name)) {
        const g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); out.push({ geometry: g, material: o.material });
      } });
    }
    partsOf.set(name, out);
    return out;
  }
  const has = name => !!items[name];
  function make(name, { cast = true, receive = true } = {}) {
    const g = new THREE.Group();
    for (const p of parts(name)) { const m = new THREE.Mesh(p.geometry, p.material); m.castShadow = cast; m.receiveShadow = receive; g.add(m); }
    return g;
  }
  function dispose() {
    for (const m of mats.values()) m.dispose();
    for (const t of Object.values(tex)) for (const x of Object.values(t)) x.dispose();
    mac.dispose();
    for (const l of partsOf.values()) for (const p of l) { p.geometry.dispose(); p.material.map?.dispose(); p.material.dispose(); }
  }
  return { mat, plain, parts, make, has, chef, dispose, need, land: land.value, setLite(v) { lite = v; }, get lite() { return lite; } };
}
