// WOK WARS: the models made in Blender (art/wok) and the materials of the
// large surfaces, which are built here from tiling PBR texture sets.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
const { gunzipSync } = THREE;

const url = p => new URL(p, import.meta.url).href;
// metres that one repeat of a texture covers
const SETS = { steel: 5, walnut: 7, lacquer: 5, tile: 4, jade: 4, bamboo: 4, weave: 1.6, ice: 7, cloth: 4, flour: 8, noodle: 4, belt: 2.6 };

export async function loadAssets(onProgress = () => {}) {
  const loader = new THREE.GLTFLoader(), tl = new THREE.TextureLoader();
  const names = Object.keys(SETS), total = names.length * 3 + 12;
  let n = 0; const tick = (k = 1) => { n += k; onProgress(Math.min(1, n / total)); };
  const tex = {};
  const one = (name, kind) => new Promise(res => tl.load(url(`./assets/tex/${name}_${kind}.webp`), t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (kind === 'c') t.colorSpace = THREE.SRGBColorSpace;
    tick(); res(t);
  }, undefined, () => { tick(); res(null); }));
  // the models are gzipped GLB files (art/wok/pack.py)
  const model = async name => {
    const r = await fetch(url(`./assets/${name}.pack`)); if (!r.ok) throw new Error(`wok: ${name} ${r.status}`);
    let b = new Uint8Array(await r.arrayBuffer()); tick(3);
    if (b[0] === 0x1f && b[1] === 0x8b) b = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : gunzipSync(b);
    const g = await loader.parseAsync(b.buffer, ''); tick(); return g;
  };
  const [kitchen, chef, mountain, dangers] = await Promise.all([
    model('kitchen'), model('chef'), model('mountain'), model('dangers').catch(() => null),
    ...names.map(async k => { const [c, nn, r] = await Promise.all([one(k, 'c'), one(k, 'n'), one(k, 'r')]); tex[k] = { c, n: nn, r }; }),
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
  let lite = false; const mats = new Map();
  const soft = ({ roughness, metalness, envMapIntensity, name, ...o }) => o;
  const thin = m => { // the same material with simple shading
    if (!m.isMeshStandardMaterial) return m;
    const key = 'thin' + m.uuid; if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ name: m.name, map: m.map, color: m.color, vertexColors: m.vertexColors, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, transparent: m.transparent, opacity: m.opacity, side: m.side, alphaTest: m.alphaTest }));
    return mats.get(key);
  };
  function mat(set, o = {}) {
    const key = (lite ? 'l' : '') + set + JSON.stringify(o);
    if (mats.has(key)) return mats.get(key);
    const t = tex[set] || {}, { color = '#ffffff', rough = 1, metal = 1, normal = 1, env = 1, ...rest } = o;
    const m = lite ? new THREE.MeshLambertMaterial({ map: t.c || null, color, ...soft(rest) }) : new THREE.MeshStandardMaterial({ map: t.c || null, normalMap: t.n || null, roughnessMap: t.r || null, metalnessMap: t.r || null, color, roughness: rough, metalness: t.r ? metal : 0, envMapIntensity: env, ...rest });
    m.normalScale?.set(normal, normal);
    m.userData.size = SETS[set] || 4;
    m.name = set;
    mats.set(key, m);
    return m;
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
    for (const t of Object.values(tex)) for (const x of Object.values(t)) x && x.dispose();
    for (const l of partsOf.values()) for (const p of l) { p.geometry.dispose(); p.material.map?.dispose(); p.material.dispose(); }
  }
  return { mat, plain, parts, make, has, chef, dispose, setLite(v) { lite = v; }, get lite() { return lite; } };
}
