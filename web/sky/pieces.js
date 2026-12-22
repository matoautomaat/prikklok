// CLOUD GARDEN: everything somebody built: slabs, bridges, gates, lanterns and machines. The models come out of
// Blender (art/sky/garden.py) with one hand-painted sheet (art/sky/garden_tex.py) and get their light from look.js.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
const url = p => new URL(p, import.meta.url).href;

// The size of what you stand on or bump into, in metres.
// kind box / cyl / ramp: ONE solid; the top is y = 0 of the model and the origin is the middle of that top. Give the solid look: 'name'.
// kind none: scenery; the origin is the foot, in the middle, on the ground (or where it says), and nothing can be touched unless
//   there is a `solids` list: solids to add yourself, with look 'none', next to one decor of this name. x, y, z are from the origin (y = top).
// A ramp is highest at y = 0 (the far end, -z) and starts `rise` lower at the near end (+z).
// Everything looks right from all sides; the face of a thing (door, gong, banner, sign) looks towards +z, where the runner comes from.
const box = (hx, hz, h, note = '', o = {}) => ({ kind: 'box', hx, hz, h, note, ...o });
const cyl = (r, h, note = '', o = {}) => ({ kind: 'cyl', r, h, note, ...o });
const none = (note = '', o = {}) => ({ kind: 'none', note, ...o });
// the curved bridge as six slopes: heights every 2 m, both ends at y = 0 of the model
const ARC = [0, 0.67, 1.07, 1.2, 1.07, 0.67, 0];
export const PIECES = {
  // ---- to stand on
  slab: box(1.2, 1.2, 0.5, 'carved stone slab, cloud medal on top'),
  slab_l: box(2.2, 2.2, 0.6, 'large carved stone slab'),
  plinth: cyl(1.4, 1.1, 'round stone with cloud carving'),
  drum: cyl(2.2, 0.8, 'wide round stone with a ring of clouds'),
  pillar: cyl(0.8, 5, 'stone column with a capital; the shaft is 0.68 thick'),
  deck: box(2.5, 2, 0.35, 'wooden pier deck, four stubs reach 0.9 below'),
  walk: box(1.3, 3, 0.4, 'flat bridge, low side beams; chain them every 6 m'),
  bridge: none('curved bridge, 12 m along z, 2.6 m wide; both ends at y = 0, the middle at y = 1.2; put the decor bridge and these six ramps (y0, y1 from its y), look none', {
    solids: [0, 1, 2, 3, 4, 5].map(i => ({ kind: 'ramp', x: 0, z: 5 - i * 2, hx: 1.3, hz: 1, y0: ARC[i], y1: ARC[i + 1], h: 0.4 })) }),
  stairs: { kind: 'ramp', hx: 2, hz: 3, h: 0.8, rise: 2, note: '20 stone steps; top end y = 0 at z = -3, foot y = -2 at z = +3' },
  roof: box(3, 2, 0.6, 'jade roof you can run over: flat top of tiles, curved eaves stick out 0.45 and drop'),
  gear: cyl(2.6, 0.6, 'jade and bronze gear, r is the tip of the teeth; meshes with itself at 4.75 m, spin +w and -w'),
  gear_l: cyl(4.2, 0.7, 'large gear; meshes with gear at 6.33 m: spin w here and -w * 20 / 12 there (20 and 12 teeth)'),
  lily: cyl(1.5, 0.35, 'giant lotus leaf, let it dip'),
  drumskin: cyl(1.5, 0.9, 'festival drum that bounces you up (bounce)'),
  ledge: box(1.6, 0.9, 0.5, 'stone shelf on two brackets; its back (-z) goes against a wall, or put it free'),
  raft: box(1.6, 1.6, 0.5, 'wooden platform, floats on a teal light stone; raft_chain hangs it from above'),
  boat: box(1.1, 2.4, 0.6, 'small wooden boat, bow and stern stick out 0.9 at -z and +z'),
  bucket: box(0.9, 0.7, 0.35, 'the platform that hangs in the millwheel and stays level'),
  hub: cyl(0.8, 2, 'the stone post a sweeper turns round (kit.js hub: h 2)'),
  // ---- walls and what breaks
  wall: box(0.5, 3, 7, 'garden wall along z with a jade coping; both x sides are for wall jumps; put them in a row every 6 m'),
  tower: box(1, 1, 9, 'carved stone tower, glowing teal inlay'),
  door: box(1.5, 0.3, 2.6, 'paper and wood door you break through (crack); door_bits are its parts'),
  jar: cyl(0.8, 1.5, 'big painted jar that breaks (crack); jar_bits are its shards'),
  piston: box(1.4, 1.4, 1.8, 'stone block with teal inlay that pushes or stamps; piston_rod fits on top (or turned, behind it)'),
  // ---- rails, ropes, steam
  rail: none('bamboo rail, 1 m along z, top at y = 0, 0.3 wide: repeat or stretch it in z'),
  rail_post: none('fork that carries a rail: top at y = 0 under the bamboo, 2 m long: stretch it in y'),
  rope: none('rope from y = 0 down to -6 with a knot and a tassel: scale y by L / 6', { L: 6 }),
  vent: cyl(1.6, 0.3, 'round bronze steam vent'),
  // ---- dangers
  sweeper: none('one arm: origin in the middle of the post at the height of the pole; the pole goes along +x from 0.6 to 5: scale x by len / 5', { L: 5 }),
  ladle: none('origin where the chain hangs; the bowl (r 0.9) has its middle at y = -7', { L: 7 }),
  millwheel: none('origin in the middle; r 3, 1.7 wide, turns about x (yaw 90 degrees: about z); eight pins at r 2.75 for buckets', { r: 3 }),
  millstand: none('the two wooden legs of the millwheel, axle at y = 0, feet at y = -3.6'),
  piston_rod: none('bronze rod from y = 0 up to 4'),
  raft_chain: none('four chains to one hook: from the corners of a raft (y = 0) up to the hook at y = 3, then one chain to 9'),
  // ---- scenery
  moongate: none('round stone gate: 4.0 wide at the ground, 5.8 at the widest, 5 high; 9.2 wide and 6.7 high outside', {
    solids: [-1, 1].flatMap(q => [{ kind: 'box', x: q * 3.4, y: 2.5, z: 0, hx: 1.1, hz: 0.6, h: 2.5 }, { kind: 'box', x: q * 2.9, y: 4.3, z: 0, hx: 0.75, hz: 0.45, h: 1.8 }]).concat({ kind: 'box', x: 0, y: 5.85, z: 0, hx: 2.3, hz: 0.45, h: 0.95 }) }),
  pavilion: none('open pavilion 6 x 6 m, floor at 0.4, roof from 3.5 to 6.6', {
    solids: [{ kind: 'box', x: 0, y: 0.4, z: 0, hx: 3, hz: 3, h: 0.4 }, ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ kind: 'cyl', x: a * 2.35, y: 3.5, z: b * 2.35, r: 0.22, h: 3.1 }))] }),
  pagoda: none('far tower with five roofs, 20 m high, 10 m wide'),
  lantern_post: none('red post 2.7 m with one paper lantern (material glow) at x 0.62, y 1.95', { lamp: [0.62, 1.95, 0] }),
  lantern_stone: none('stone garden lantern 1.9 m, light (material glow) at y 1.2', { lamp: [0, 1.2, 0] }),
  lantern_string: none('five lanterns on a cord from x = -3 to 3, ends at y = 0, middle 0.7 lower'),
  signpost: none('wooden arrow sign, 1.9 m; the arrow points to -x (turn it)'),
  fence: none('2 m of low wooden fence along x, 1 m high'),
  arch_small: none('wooden gate, opening 4.2 wide and 3.4 high, 5.2 high with its roof', {
    solids: [{ kind: 'cyl', x: -2.4, y: 4, z: 0, r: 0.28, h: 4 }, { kind: 'cyl', x: 2.4, y: 4, z: 0, r: 0.28, h: 4 }] }),
  gong: none('frame, 3.4 wide, 3.6 high'),
  gong_disc: none('the disc, r 1.05; origin at its two cords: hang it at [0, 2.95, 0] of the gong, swing it about x', { at: [0, 2.95, 0], r: 1.05 }),
  coin: none('gold coin, r 0.36, origin in its middle, face to +z: spin it about y'),
  dumpling: none('golden dumpling, 0.8 wide, origin in its middle'),
  banner: none('pole 4.4 m with a hanging cloth (material cloth) at the +z side'),
  crate: box(0.5, 0.5, 1, 'wooden crate with bronze corners'),
  teapot_giant: none('5.4 m high teapot, spout to +x', { solids: [{ kind: 'cyl', x: 0, y: 3.9, z: 0, r: 2.3, h: 3.9 }] }),
  checkpoint: none('bronze bell in a red frame on a round foot, 2.6 m high; the bell is material metal'),
  // ---- loose parts to throw around (parts() gives one entry for each, with `at`: where it was)
  jar_bits: none('9 shards; at is measured from the middle of the jar\'s top'),
  door_bits: none('9 planks and pieces of paper; at is measured from the middle of the door\'s top'),
};

// How each material of the models is painted. glow: paper with a flame behind it; inlay: teal light in stone and bronze.
const PAINT = {
  stone: { kind: 'stone' }, wood: { kind: 'wood' }, roof: { kind: 'roof' }, metal: { kind: 'metal' }, cloth: { kind: 'cloth', glow: 0.15 }, leaf: { kind: 'leaf', sway: 0 }, gold: { kind: 'metal', glow: 0.35 },
  glow: { kind: 'cloth', glow: 0.9, rim: 0.3 }, inlay: { kind: 'plain', glow: 0.7, rim: 0.2 },
};
const picture = (f, w) => new Promise((ok, no) => {
  const i = new Image(); i.onerror = () => no(new Error('sky: ' + f)); i.src = url(f);
  i.onload = () => {
    let p = i; if (w && i.width > w) { p = document.createElement('canvas'); p.width = w; p.height = Math.round(i.height * w / i.width); const c = p.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(i, 0, 0, p.width, p.height); }
    const t = new THREE.Texture(p); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = w ? 2 : 6; t.needsUpdate = true; ok(t);
  };
});
// The pack holds steps between points, low and high bytes apart (see glb() in garden.py): add them up again.
function unpack(info, bytes) {
  const [P, N, U, C, I] = bytes, at = [0, 0, 0, 0, 0], out = new Map(), zz = v => (v >>> 1) ^ -(v & 1), hue = Float32Array.from({ length: 256 }, (_, i) => Math.pow(Math.min(48, i) / 48, 2.2));
  const twos = (b, o, n, k, d) => { const a = new Float32Array(n * k); for (let c = 0; c < k; c++) { let v = 0; const lo = o + c * 2 * n, hi = lo + n; for (let i = 0; i < n; i++) a[i * k + c] = (v += zz(b[lo + i] | b[hi + i] << 8)) / d[c]; } return a; };
  for (const [name, l] of Object.entries(info)) out.set(name, l.map(([kind, n, m]) => {
    const g = new THREE.BufferGeometry(), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new Uint16Array(m); let hi = 0;
    for (let c = 0; c < 3; c++) { let v = 0; for (let i = 0, o = at[1] + c * n; i < n; i++) { v = (v + N[o + i]) << 24 >> 24; nor[i * 3 + c] = v / 127; } }
    for (let i = 0, o = at[3]; i < n * 3; i++) col[i] = hue[C[o + i]];
    for (let i = 0, o = at[4]; i < m; i++) { const q = I[o + i] | I[o + m + i] << 8; idx[i] = hi - q; if (!q) hi++; }
    g.setAttribute('position', new THREE.BufferAttribute(twos(P, at[0], n, 3, [1024, 1024, 1024]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(twos(U, at[2], n, 2, [2048, 4096]), 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.name = name;
    at[0] += n * 6; at[1] += n * 3; at[2] += n * 4; at[3] += n * 3; at[4] += m * 2; return { kind, geometry: g };
  }));
  return out;
}

export async function createPieces(look) {
  const low = look.tier === 'low' || look.tier?.name === 'low';
  const [g, map] = await Promise.all([import('./look.js').then(m => m.loadPack('garden')), picture('./assets/garden/garden.webp', low ? 1024 : 0)]);
  let root = null; g.scene.traverse(o => { if (o.userData?.pieces) root = o.userData; });
  const open = async (r, q) => unpack(r.pieces, await Promise.all([0, 1, 2, 3, 4].map(async i => new Uint8Array(await q.parser.getDependency('bufferView', i)))));
  const models = await open(root, g), mats = {}, sets = new Map(), from = new Map(), maps = { '': map }; // from: which sheet a piece is painted from
  const mat = (k, s = '') => mats[s + k] ||= look.toon({ map: maps[s], vertexColors: true, ...(PAINT[k] || PAINT.wood) });
  // the models of one place, next to those of the garden: assets/<pack>.pack and assets/<pack>.webp
  const added = new Map();
  const add = (pack, sizes = {}) => { if (!added.has(pack)) added.set(pack, (async () => {
    const [q, m] = await Promise.all([import('./look.js').then(l => l.loadPack(pack)), picture(`./assets/${pack}.webp`, low ? 1024 : 0).catch(() => null)]); let r = null; q.scene.traverse(o => { if (o.userData?.pieces) r = o.userData; });
    if (m) maps[pack] = m; for (const [n, l] of await open(r, q)) { models.set(n, l); if (m) from.set(n, pack); } Object.assign(root.at ||= {}, r.at); Object.assign(PIECES, sizes);
  })()); return added.get(pack); };
  // one entry for each material; loose parts (jar_bits, door_bits) one for each piece, with `at`: where it was
  function parts(name) {
    if (sets.has(name)) return sets.get(name);
    let l = models.get(name)?.map(p => ({ geometry: p.geometry, material: mat(p.kind, from.get(name)), name: p.kind }));
    if (!l) { l = []; for (let i = 0; models.has(`${name}_${i}`); i++) for (const p of models.get(`${name}_${i}`)) l.push({ geometry: p.geometry, material: mat(p.kind, from.get(`${name}_${i}`)), name: p.kind, at: root.at[`${name}_${i}`] || [0, 0, 0] }); }
    sets.set(name, l); return l;
  }
  const has = name => models.has(name) || models.has(name + '_0');
  function make(name) {
    const G = new THREE.Group(); G.name = name;
    for (const p of parts(name)) { const m = new THREE.Mesh(p.geometry, p.material); m.name = p.name; m.castShadow = p.name !== 'glow'; m.receiveShadow = true; if (p.at) m.position.set(...p.at); G.add(m); }
    return G;
  }
  return { parts, make, has, add, map, get names() { return [...models.keys()]; }, dispose() { for (const l of models.values()) for (const p of l) p.geometry.dispose(); for (const m of Object.values(maps)) m.dispose(); models.clear(); sets.clear(); } };
}
