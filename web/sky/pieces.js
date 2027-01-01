// CLOUD GARDEN: everything somebody built: slabs, bridges, gates, lanterns and machines. The models come out of
// Blender (art/sky/garden.py) with one hand-painted sheet (art/sky/garden_tex.py) and get their light from look.js.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { picture as fetchPicture, once, sheet, squeeze } from './fetch.js';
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

// ---- ECHO ISLES (assets/isles.pack, art/sky/isles.py). moves: loose parts that turn or swing, models of their own; thing(name) puts them together and moves them.
//   at: where its origin hangs, axis: what it turns about, w: radians a second (turns), amp + w: swings, bob: metres up and down
const post = (x, z, r, y, h = y) => ({ kind: 'cyl', x, y, z, r, h }), block = (x, z, hx, hz, y, h = y) => ({ kind: 'box', x, y, z, hx, hz, h });
Object.assign(PIECES, {
  echostone: cyl(0.9, 2.6, 'old standing stone; the ring on both faces and the band of signs round it are material glow: clone it and set .glow 0..1.4'),
  notice: box(0.9, 0.25, 1.6, 'notice stone with a little roof; the slate looks to +z'),
  bridge_w: box(2, 4, 0.5, 'wide wooden bridge, 8 m along z, low rails; chain them every 8 m'),
  steps: { kind: 'ramp', hx: 2, hz: 3, h: 0.8, rise: 2, note: 'worn stone steps with moss; top end y = 0 at z = -3, foot y = -2 at z = +3' },
  steps_clay: { kind: 'ramp', hx: 2, hz: 3, h: 0.8, rise: 2, note: 'the same in terracotta' },
  kiln: none('brick kiln, r 2.2, 3.6 high, glowing mouth to +z; smoke comes from [0.95, 3.6, -1.15]', { solids: [post(0, 0, 2.15, 1.35), post(0, 0, 1.55, 2.35, 1), block(0.95, -1.15, 0.36, 0.36, 3.6, 2)], smoke: [0.95, 3.6, -1.15], lamp: [0, 0.9, 2.1] }),
  kiln_s: none('small kiln, r 1.2, 2 high, mouth to +z', { solids: [post(0, 0, 1.12, 0.9), post(0, 0, 0.7, 1.4, 0.5)], smoke: [0, 2, 0], lamp: [0, 0.55, 1.15] }),
  jars: none('a stack of blue and white jars, r 1.1, 1.8 high', { solids: [post(0, 0, 0.95, 1), post(0, 0, 0.45, 1.75, 0.75)] }),
  jar_big: cyl(0.9, 1.9, 'large blue and white jar with a lid you can stand on'),
  chest: none('lacquer chest 1 x 0.7 x 0.7 without its lid, front to +z; chest_lid hangs at `lid`', { solids: [block(0, 0, 0.5, 0.35, 0.7)], lid: [0, 0.44, -0.33] }),
  chest_lid: none('the lid; origin at its hinge: put it at `lid` of the chest and turn it about x, 0 closed, -1.9 open', { at: [0, 0.44, -0.33] }),
  f_crystal: none('resonance crystal, 0.5 m, origin in the middle: let it float and turn about y'),
  f_dumpling: none('steamed dumpling, 0.5 m, origin in the middle'),
  f_shard: none('shard of a star, 0.5 m, origin in the middle'),
  elder_a: none('ancient tree, 16 m high, trunk r 1.6, crown from 8 m, r 7; roots reach 4 m', { solids: [post(0, 0, 1.55, 8)] }),
  elder_b: none('ancient leaning tree, 12 m high, trunk r 1.2, crown from 6 m, r 5.5', { solids: [post(0, 0, 1.15, 6)] }),
  root_arch: none('root you walk under along z, opening 4 wide, 3.4 high; 6.6 wide outside', { solids: [post(-2.75, 0, 0.7, 2.6), post(2.75, 0, 0.75, 2.6)] }),
  shroom_s: none('three small glowing mushrooms, 0.45 high'), shroom_m: none('glowing mushroom with two small ones, 1.3 high, r 0.7'),
  shroom_l: cyl(1.5, 1.6, 'large glowing mushroom that bounces you up (bounce)'),
  gem_s: none('small cluster of crystals, r 0.5, 0.9 high'), gem_m: none('cluster of crystals, r 1, 2.2 high', { solids: [post(0, 0, 0.55, 1.6)] }),
  gem_l: none('large cluster, r 1.6, 5 high', { solids: [post(0, 0, 1.1, 3.6)] }),
  gem_step: cyl(1.3, 1, 'cut crystal you stand on'),
  spire: none('thin needle of rock, 14 m high, r 1.6 at the foot', { solids: [post(0, 0, 1.35, 6), post(0, 0, 0.8, 11, 5)] }),
  windvane: none('wind vane on a post, 2.9 high; the vane is windvane_top', { moves: [{ name: 'windvane_top', at: [0, 2.3, 0], axis: 'y', amp: 0.7, w: 0.5 }] }), windvane_top: none('the vane, points to +z'),
  inkgate: none('broken round gate, 7 high, opening 4.4 wide', { solids: [block(-3, 0, 0.9, 0.65, 3.6), block(3, 0, 0.9, 0.65, 2.4)] }),
  inkstone: cyl(1.4, 0.6, 'round ink stone with a hollow of ink'),
  campfire: none('ring of stones with burning logs, r 0.8; the flames are material fire', { lamp: [0, 0.5, 0], solids: [post(0, 0, 0.7, 0.3)] }),
  nest: none('soft nest of twigs and down, r 0.8, the hollow at y = 0.12'), cushion: none('round silk cushion, r 0.55, 0.22 high'),
  logseat: box(1.2, 0.35, 0.45, 'half a log on two feet, 2.4 along x'),
  lantern_float: none('paper lantern that floats, 0.7 high, origin in its middle: let it bob', { lamp: [0, 0, 0] }),
  // things for the sanctuary; size: s r 0.6, m r 1.1, l r 1.8
  t_swing: none('swing between two posts', { size: 'm', moves: [{ name: 't_swing_seat', at: [0, 2.05, 0], axis: 'x', amp: 0.22, w: 2.1 }] }), t_swing_seat: none('two ropes and a seat, origin at the beam'),
  t_fountain: none('stone fountain with three bowls', { size: 'l', solids: [post(0, 0, 1.7, 0.5), post(0, 0, 0.5, 1.9)] }),
  t_lanterntree: none('small gnarled tree full of lanterns', { size: 'l', solids: [post(0, 0, 0.35, 2)], lamp: [0, 2.2, 0] }),
  t_mill: none('little mill with four sails to +z', { size: 'l', solids: [post(0, 0, 1.15, 2.6)], moves: [{ name: 't_mill_sails', at: [0, 2.65, 1.12], axis: 'z', w: 0.7 }] }), t_mill_sails: none('the sails, origin at the axle'),
  t_teatable: none('low table with a tea set and two cushions', { size: 'm', solids: [post(0, 0, 0.5, 0.42)] }),
  t_drum: none('festival drum on a frame, skins to +z and -z', { size: 'm', solids: [block(0, 0, 0.75, 0.5, 1.6)] }),
  t_crystallamp: none('crystal in a bronze claw', { size: 's', solids: [post(0, 0, 0.3, 1.2)], lamp: [0, 1.15, 0] }),
  t_tent: none('silk tent, open to +z', { size: 'l' }),
  t_pinwheels: none('five pinwheels on sticks', { size: 'm', moves: [[-0.7, 1.15, 0.1], [-0.3, 1.6, -0.3], [0.1, 1.25, 0.35], [0.45, 1.75, -0.1], [0.8, 1.05, 0.25]].map((at, i) => ({ name: i % 2 ? 'pinwheel_b' : 'pinwheel_a', at: [at[0], at[1], at[2] + 0.07], axis: 'z', w: [2.3, 1.7, 2.9, 1.5, 2.6][i] })) }), pinwheel_a: none('paper pinwheel, r 0.32, face to +z'), pinwheel_b: none('the same in other colours'),
  t_koi: none('round pond with two koi', { size: 'l', solids: [post(0, 0, 1.75, 0.34)], moves: [{ name: 't_koi_fish', at: [0, 0.27, 0], axis: 'y', w: -0.35 }] }), t_koi_fish: none('two koi that swim round'),
  t_moonlamp: none('paper moon on a bamboo bow', { size: 's', lamp: [0, 1.25, 0], moves: [{ name: 't_moonlamp_moon', at: [0.22, 1.62, 0], axis: 'z', amp: 0.09, w: 1.3 }] }), t_moonlamp_moon: none('the moon, origin where its cord hangs'),
  t_kite: none('kite on a reel', { size: 's', moves: [{ name: 't_kite_kite', at: [0, 0.55, 0], axis: 'z', amp: 0.12, w: 0.9 }] }), t_kite_kite: none('the kite in the air with its line, origin at the reel, 4.5 high'),
});

// How each material of the models is painted. glow: paper with a flame behind it; inlay: teal light in stone and bronze.
const PAINT = {
  stone: { kind: 'stone' }, wood: { kind: 'wood' }, roof: { kind: 'roof' }, metal: { kind: 'metal' }, cloth: { kind: 'cloth', glow: 0.15 }, leaf: { kind: 'leaf', sway: 0 }, gold: { kind: 'metal', glow: 0.35 },
  glow: { kind: 'cloth', glow: 0.9, rim: 0.3 }, inlay: { kind: 'plain', glow: 0.7, rim: 0.2 },
  // what the isles add, with a sheet of their own: everything else in their pack is painted from the garden's sheet, so both share one stroke
  earth: { kind: 'wood', gloss: 0.4, sheet: 'isles' }, silk: { kind: 'cloth', glow: 0.06, sheet: 'isles' }, crystal: { kind: 'roof', glow: 0.34, gloss: 1.6, rim: 1.7, sheet: 'isles' },
  shine: { kind: 'cloth', glow: 0.8, rim: 0.3, sheet: 'isles' }, glaze: { kind: 'roof', gloss: 1.5, sheet: 'isles' }, leaves: { kind: 'leaf', side: THREE.DoubleSide, alphaTest: 0.42, sheet: 'isles' },
};
// Leaves: every tuft is a card that always faces you. Its four corners lie in one point; which corner it is and how big (whole numbers of u, 0.25 m each)
// tells its place in the sheet: the pictures are 1/8 wide and 1/11 high. Tufts hang loose in the wind; the fourth picture hangs straight down. u below 1: no card.
const CARD = `{ float big = floor(uv.x) * 0.25; mat3 I = mat3(modelMatrix); vec3 o = modelMatrix[3].xyz;
  #ifdef USE_BATCHING
    I = I * mat3(batchingMatrix); o += batchingMatrix[3].xyz;
  #endif
  float sz = length(I[0]), ph = dot(position, vec3(1.7, 2.3, 1.1)) + dot(o, vec3(0.7, 0.3, 0.9)), g = sin(dot(o.xz + position.xz, skWind.xy) * -0.22 + skTime * 1.3) * 0.5 + 0.5;
  if (big > 0.0) {
    float cell = floor(fract(uv.x) * 8.0), hang = step(2.5, cell), a = (fract(sin(ph) * 437.5) - 0.5) * 2.2 * (1.0 - hang) + sin(skTime * 1.7 + ph) * (0.04 + 0.07 * g); vec2 k = vec2(fract(uv.x * 8.0) > 0.5 ? 1.0 : -1.0, uv.y * 11.0 > 0.5 ? -1.0 : 1.0) * 0.5; k.y -= hang * 0.5; k *= big * sz;
    vec2 c = vec2(k.x * cos(a) - k.y * sin(a), k.x * sin(a) + k.y * cos(a)); vec3 w = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * c.x + (hang > 0.5 ? vec3(0.0, 1.0, 0.0) : vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])) * c.y;
    w += vec3(skWind.x, -0.1, skWind.y) * (0.03 + 0.12 * g) * skWind.z; transformed += transpose(I) * w / (sz * sz); } }`;
const cards = m0 => {
  const m = m0.clone(), first = m0.onBeforeCompile, key = m0.customProgramCacheKey; m.color.setScalar(1.55); m.name = 'leaves';
  m.onBeforeCompile = function (s, r) {
    first.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${CARD}`);
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nnormal = normalize(vNormal); // a card has the light of the crown it belongs to, on both sides');
  };
  m.customProgramCacheKey = () => key.call(m) + '|cards'; return m;
};
async function picture(f, look) { // on a phone the small one; if that is not there (a place that has none yet) the large one, made small here
  const tier = look.tier?.name || look.tier || 'medium', s = sheet(url(f), tier, look.lean); let i, most = s.most; try { i = await fetchPicture(s.url); } catch (e) { if (s.url === url(f)) throw e; i = await fetchPicture(url(f)); most ||= 1024; }
  const t = new THREE.Texture(squeeze(i, most)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = tier === 'low' ? 2 : 6; once(t).needsUpdate = true; return t;
}
// The pack holds steps between points, low and high bytes apart (see glb() in garden.py): add them up again.
// most: after so many ms something else has its turn (what comes while you walk must not be felt)
export async function unpack(info, bytes, most) { let t0 = performance.now();
  const [P, N, U, C, I] = bytes, at = [0, 0, 0, 0, 0], out = new Map(), zz = v => (v >>> 1) ^ -(v & 1), hue = Float32Array.from({ length: 256 }, (_, i) => Math.pow(Math.min(48, i) / 48, 2.2));
  const twos = (b, o, n, k, d) => { const a = new Float32Array(n * k); for (let c = 0; c < k; c++) { let v = 0; const lo = o + c * 2 * n, hi = lo + n; for (let i = 0; i < n; i++) a[i * k + c] = (v += zz(b[lo + i] | b[hi + i] << 8)) / d[c]; } return a; };
  for (const [name, l] of Object.entries(info)) { if (performance.now() - t0 > most) { await new Promise(ok => setTimeout(ok, 0)); t0 = performance.now(); } out.set(name, l.map(([kind, n, m]) => {
    const g = new THREE.BufferGeometry(), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new Uint16Array(m); let hi = 0;
    for (let c = 0; c < 3; c++) { let v = 0; for (let i = 0, o = at[1] + c * n; i < n; i++) { v = (v + N[o + i]) << 24 >> 24; nor[i * 3 + c] = v / 127; } }
    for (let i = 0, o = at[3]; i < n * 3; i++) col[i] = hue[C[o + i]];
    for (let i = 0, o = at[4]; i < m; i++) { const q = I[o + i] | I[o + m + i] << 8; idx[i] = hi - q; if (!q) hi++; }
    g.setAttribute('position', new THREE.BufferAttribute(twos(P, at[0], n, 3, [1024, 1024, 1024]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(twos(U, at[2], n, 2, [2048, 4096]), 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.name = name;
    at[0] += n * 6; at[1] += n * 3; at[2] += n * 4; at[3] += n * 3; at[4] += m * 2; return { kind, geometry: g };
  })); }
  return out;
}

// The models come in three packs, made by art/sky/split.mjs out of garden.pack and isles.pack: base (what every land needs), home (what stands on the isles)
// and more (toys, and what only the older gardens use), which comes after the first picture. LISTS in base.pack says what is in the other two.
export const stem = n => n.replace(/_\d+$/, '').replace(/_lo$/, ''); // a model, its light form and its loose bits belong together
export function needs(C) { // which models this course cannot do without
  const l = new Set([...C.solids.map(s => s.look), ...C.decor.map(d => d.name)].filter(Boolean)); const also = (on, ...n) => { if (on) for (const k of n) l.add(k); };
  also(C.lanterns.length, 'lantern_post'); also(l.has('rail'), 'rail_post'); also(C.vines.length, 'rope'); also(C.coins.length, 'coin'); also(C.gems.length, 'dumpling'); also(C.hazards.some(h => h.kind === 'bar'), 'sweeper'); also(C.hazards.some(h => h.kind === 'swing' && !h.own), 'ladle'); also(!C.open, 'checkpoint', 'gong', 'gong_disc');
  for (const s of C.cracks) also(true, s.look + '_bits'); for (const k of [...l]) for (const m of PIECES[k]?.moves || []) l.add(m.name); return l;
}
export async function createPieces(look, { preloadIsles = true } = {}) { // preloadIsles false (the park): nothing of the isles comes by itself, only what is asked for
  const [g, map] = await Promise.all([import('./look.js').then(m => m.loadPack('base')), picture('./assets/garden/garden.webp', look)]);
  let root = null; g.scene.traverse(o => { if (o.userData?.pieces) root = o.userData; }); const LISTS = Object.fromEntries(Object.entries(root.rest).map(([k, l]) => [k, new Set(l)]));
  const open = async (r, q, most = 30) => unpack(r.pieces, await Promise.all([0, 1, 2, 3, 4].map(async i => new Uint8Array(await q.parser.getDependency('bufferView', i)))), most);
  const models = await open(root, g), mats = {}, sets = new Map(), from = new Map(), maps = { '': map }; // from: which sheet a piece is painted from
  const mat = (k, s = '') => { const { sheet, ...o } = PAINT[k] || PAINT.wood, q = sheet && maps[sheet] ? sheet : s; return mats[q + k] ||= (m => k === 'leaves' ? cards(m) : m)(look.toon({ map: maps[q], vertexColors: true, ...o })); };
  // the models of one place, next to those of the garden: assets/<pack>.pack and assets/<pack>.webp (sheeted false: it has no picture, all is painted from the garden's sheet)
  const added = new Map(); let sheet_ = null; const isles = () => (sheet_ ||= picture('./assets/isles.webp', look).then(m => { maps.isles = m; }).catch(e => { sheet_ = null; console.warn('sky: isles', e.message); }));
  const fetchOne = (k, most) => { if (!added.has(k)) added.set(k, (async () => { const [q] = await Promise.all([import('./look.js').then(l => l.loadPack(k)), root.sheet[k] && isles()]); let r = null; q.scene.traverse(o => { if (o.userData?.pieces) r = o.userData; }); for (const [n, l] of await open(r, q, most)) models.set(n, l); Object.assign(root.at ||= {}, r.at); })().catch(e => { added.delete(k); throw e; })); return added.get(k); };
  const need = async names => { const l = new Set(root.sheet.base && preloadIsles ? [isles()] : []); for (const n of names) for (const k in LISTS) if (LISTS[k].has(stem(n))) l.add(fetchOne(k)); await Promise.all(l); }, rest = () => Promise.all((preloadIsles ? Object.keys(LISTS) : []).map(k => fetchOne(k, 4).catch(e => console.warn('sky: ' + k, e.message))));
  const add = (pack, sizes = {}, sheeted = true) => { if (!added.has(pack)) added.set(pack, (async () => {
    const [q, m] = await Promise.all([import('./look.js').then(l => l.loadPack(pack)), sheeted ? picture(`./assets/${pack}.webp`, look).catch(() => null) : null]); let r = null; q.scene.traverse(o => { if (o.userData?.pieces) r = o.userData; });
    const own = !Object.values(PAINT).some(p => p.sheet === pack); if (m) maps[pack] = m; for (const [n, l] of await open(r, q)) { models.set(n, l); if (m && own) from.set(n, pack); } // own: nothing of it comes from the garden's sheet
     Object.assign(root.at ||= {}, r.at); Object.assign(PIECES, sizes);
  })().catch(e => { added.delete(pack); throw e; })); return added.get(pack); }; // a line that failed once may be tried again
  // one entry for each material; loose parts (jar_bits, door_bits) one for each piece, with `at`: where it was
  function parts(name) {
    if (sets.has(name)) return sets.get(name);
    let l = models.get(name)?.map(p => ({ geometry: p.geometry, material: mat(p.kind, from.get(name)), name: p.kind }));
    if (!l) { l = []; for (let i = 0; models.has(`${name}_${i}`); i++) for (const p of models.get(`${name}_${i}`)) l.push({ geometry: p.geometry, material: mat(p.kind, from.get(`${name}_${i}`)), name: p.kind, at: root.at[`${name}_${i}`] || [0, 0, 0] }); }
    if (l.length) sets.set(name, l); else for (const k in LISTS) if (LISTS[k].has(stem(name))) console.warn(`sky: ${name} is still in ${k}.pack`); return l;
  }
  const has = name => models.has(name) || models.has(name + '_0');
  function make(name) {
    const G = new THREE.Group(); G.name = name;
    for (const p of parts(name)) { const m = new THREE.Mesh(p.geometry, p.material); m.name = p.name; m.castShadow = p.name !== 'glow' && p.name !== 'shine'; m.receiveShadow = true; if (p.at) m.position.set(...p.at); G.add(m); }
    return G;
  }
  // a thing with its loose parts on it (the vane, the sails, the seat of the swing): { group, update(t), dispose }. t in seconds; nothing is made while it moves.
  function thing(name) {
    const G = make(name), l = (PIECES[name]?.moves || []).filter(m => has(m.name)).map(m => { const o = make(m.name); o.position.set(...m.at); G.add(o); return { o, m, y: m.at[1] }; });
    return { group: G, moves: l.length > 0, update(t) { for (const { o, m, y } of l) { o.rotation[m.axis || 'y'] = m.amp ? Math.sin(t * m.w) * m.amp : (t * (m.w || 0)) % (Math.PI * 2); if (m.bob) o.position.y = y + Math.sin(t * 1.4) * m.bob; } }, dispose() { G.removeFromParent(); } }; // shapes and materials are shared: they stay
  }
  try { const { gifts, SIZES } = await import('./echo/giant_gifts.js'); for (const [n, l] of gifts(look)) { models.set(n, l); sets.set(n, l); const [size, r, h] = SIZES[n]; PIECES[n] ||= none('from a giant', { size, solids: [post(0, 0, r, h)] }); } } catch (e) { console.warn('sky: gifts', e.message); }
  // need(names): the packs these models are in; rest(): all that is left
  return { parts, make, thing, has, add, need, rest, isles, map, get names() { return [...models.keys()]; }, dispose() { for (const l of models.values()) for (const p of l) p.geometry.dispose(); for (const m of Object.values(maps)) m.dispose(); models.clear(); sets.clear(); } };
}
