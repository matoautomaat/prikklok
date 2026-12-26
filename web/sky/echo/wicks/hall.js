// THE HUNDRED WICKS: a hall. Black stone, wax and candles; melted into a few shapes, so a whole hall is about seven strokes. The walls have
// only an inside: the lens stands outside and looks through them. A hall has a layer of its own: while you are here the world is not drawn.
//   const H = createHall({ w, faces, look? })
//   H.enter()  H.build({ half, pillars: [[x, z, r], ...], at: { x, y, z }, stage, seed, doors: [{ x, z, yaw, sign, i }] })  H.leave()
//   H.scene          put on this whatever the fight draws (it comes on the layer by itself); H.add(o) for what was already in the scene
//   H.won(k)         0..1: how much of the crowd has fallen: so many candles are out       H.gate(open, i)   one door, or all
//   H.shadow(on)     something huge passes behind the windows                              H.update(dt, t, you)  every picture
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { fuse, box, tube } from '../cards/door.js';
import { rng } from '../rules/rand.js';
import { FLAT, SPRITE, createFlats, createNight, createSprites, nightOf } from './light.js';
import { signOf } from './signs.js';

const { sin, cos, PI, max, min, floor, hypot } = Math, LAYER = 3, MASK = 1 << LAYER, TALL = 7.2, HIGH = 3.6, WIDE = 1.5, TAU = PI * 2; // walls; a door: how high, half as wide
const quad = (w, h, at, ry, color) => [new THREE.PlaneGeometry(w, h), color, at, ry], flat = (w, d, at, color) => [new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), color, at];
const candle = (out, fires, R, T, x, z, y, tall, r) => { out.push([new THREE.CylinderGeometry(r * .82, r * 1.12, tall, 6, 1), T.wax, [x, y + tall / 2, z], R() * 3]); if (R() < .6) out.push([new THREE.CylinderGeometry(r * 1.3, r * 1.75, tall * .18, 6, 1), T.wax, [x, y + tall * .09, z], R() * 3]); fires.push([x, y + tall, z, r]); };

// A saint of wax: hooded, no face, horns under the hood, a bowl of light before its chest. ry: which way it looks.
function saint(out, fires, R, T, x, z, ry, s = 1) {
  const n = [sin(ry), cos(ry)], at = (f, y, side = 0) => [x + (n[0] * f + n[1] * side) * s, y * s, z + (n[1] * f - n[0] * side) * s], put = (g, c, f, y, side) => { g.scale(s, s, s); out.push([g, c, at(f, y, side), ry]); };
  put(box(1.1, .4, 1), T.low, 0, .2); put(new THREE.CylinderGeometry(.3, .52, 1.9, 7, 1, true), T.beam, 0, 1.3); put(new THREE.CylinderGeometry(.42, .34, .5, 7, 1), T.wall, 0, 2.3); put(new THREE.ConeGeometry(.3, .74, 6), T.beam, -.04, 2.86);
  put(new THREE.SphereGeometry(.17, 6, 5), '#050408', .16, 2.68); for (const k of [-1, 1]) { const g = new THREE.ConeGeometry(.07, .62, 4); g.rotateZ(-k * .5); put(g, T.wax, .02, 3.14, k * .26); const a = new THREE.CylinderGeometry(.08, .11, .74, 5); a.rotateX(1.05); a.rotateY(-k * .5); put(a, T.beam, .3, 1.92, k * .2); }
  put(new THREE.CylinderGeometry(.24, .12, .16, 8), T.trim, .6, 1.76); fires.push([...at(.6, 1.86), .07 * s]);
}

export function shapes({ half: h, pillars = [], doors = [], seed = 1, stage = 1 }) {
  const T = nightOf(stage), R = rng(seed + 77), floor0 = [], sides = [[], [], [], []], shafts = [], fires = []; let stone = floor0; const N = Math.round(h * .8), t = h * 2 / N;
  // the floor: large slabs, some broken, some sunk
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = -h + (i + .5) * t, z = -h + (j + .5) * t, c = T.floor[floor(R() * 3)]; if (R() < .16) { const k = .3 + R() * .4; stone.push(flat(t * k - .05, t - .06, [x - t * (1 - k) / 2, 0, z], c), flat(t * (1 - k) - .05, t - .06, [x + t * k / 2, 0, z], T.floor[floor(R() * 3)])); } else stone.push(flat(t - .06, t - .06, [x, 0, z], c)); }
  stone.push(flat(h * 2, h * 2, [0, -.03, 0], T.joint));
  { const r = h * .36, ring = (a, b, c, y, n = 40) => stone.push([new THREE.RingGeometry(a, b, n).rotateX(-PI / 2), c, [0, y, 0]]); ring(r * .95, r, T.trim, .004); ring(r * .86, r * .885, T.trim, .004); ring(r * .3, r * .33, T.trim, .004, 24); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; stone.push([new THREE.PlaneGeometry(.07, i % 3 ? r * .1 : r * .5).rotateX(-PI / 2), T.trim, [sin(a) * r * (i % 3 ? .8 : .6), .004, cos(a) * r * (i % 3 ? .8 : .6)], a]); } } // a clock without hands
  // walls, with tall narrow windows; dir: which way the inside looks
  const BAY = 4.2, wall = (len, cx, cz, ry, holes = []) => {
    const n = [sin(ry), cos(ry)], at = (u, y, d) => [cx + n[1] * u + n[0] * d, y, cz - n[0] * u + n[1] * d], cut = holes.map(q => q.u).sort((a, b) => a - b), put = (u0, u1, y0, y1, d, c) => { if (u1 - u0 > .01) stone.push(quad(u1 - u0, y1 - y0, at((u0 + u1) / 2, (y0 + y1) / 2, d), ry, c)); };
    let from = -len / 2; for (const u of [...cut, null]) { const to = u === null ? len / 2 : u - WIDE; if (to > from) {
      const bays = max(1, Math.round((to - from) / BAY)), b = (to - from) / bays; for (let i = 0; i < bays; i++) { const a = from + i * b, m = a + b / 2, g = b > 2.6 ? .62 : 0, lo = 2.3, hi = 5.9;
        if (g) { put(a, m - g, .9, TALL, 0, T.wall); put(m + g, a + b, .9, TALL, 0, T.wall); put(m - g, m + g, .9, lo, 0, T.wall); put(m - g, m + g, hi, TALL, 0, T.wall); stone.push(quad(g * 2 + .3, .16, at(m, lo, .09), ry, T.low)); for (const k of [-.33, 0, .33]) put(m + k * g * 2 - .035, m + k * g * 2 + .035, lo, hi, .03, T.beam); for (const y of [3.2, 4.1, 5]) put(m - g, m + g, y - .035, y + .035, .03, T.beam); for (const k of [-1, 1]) stone.push([new THREE.PlaneGeometry(.95, .5).rotateZ(-k * .9), T.wall, at(m + k * g * .86, hi, .02), ry]); }
        else put(a, a + b, .9, TALL, 0, T.wall);
        if (i) { stone.push([box(.5, TALL, .5), T.low, at(a, TALL / 2, .1), ry], [box(.72, .5, .7), T.beam, at(a, .25, .16), ry]); } else if (R() < .5 && !g) stone.push(quad(1.1, 3, at(m, 3.6, .06), ry, T.cloth));
      }
      put(from, to, 0, .9, .1, T.low); put(from, to, .84, .92, .13, T.trim); } from = u === null ? from : u + WIDE; }
    for (const u of cut) { put(u - WIDE, u + WIDE, HIGH, TALL, 0, T.wall); for (const k of [-1, 1]) stone.push([box(.5, HIGH + .5, .6), T.beam, at(u + k * (WIDE + .2), HIGH / 2 + .2, .15), ry]); stone.push([box(WIDE * 2 + 1.5, .6, .8), T.beam, at(u, HIGH + .3, .2), ry], [box(WIDE * 2 + .7, .1, .84), T.trim, at(u, HIGH + .05, .22), ry]); for (const k of [-1, 1]) { const g = new THREE.ConeGeometry(.16, 1.3, 5); g.rotateZ(-k * .6); stone.push([g, T.wax, at(u + k * (WIDE + .55), HIGH + 1.05, .2), ry]); }
      for (const k of [-1, 1]) stone.push(quad(2.9, HIGH, at(u + k * WIDE, HIGH / 2, -1.45), ry - k * PI / 2, T.low)); const g = new THREE.PlaneGeometry(WIDE * 2, 2.9).rotateX(-PI / 2); stone.push([g, T.floor[1], at(u, 0, -1.45), ry], quad(WIDE * 2, HIGH, at(u, HIGH / 2, -2.85), ry, '#030204')); }
    put(-len / 2, len / 2, TALL - .5, TALL, .14, T.beam); for (const k of [-1, 1]) stone.push(quad(12, TALL, at(k * (len / 2 + 6), TALL / 2, 0), ry, '#040306')); // past the corner: seen from outside, the light behind the windows must not stand there on its own
  };
  const on = (x, z) => doors.filter(d => hypot(d.x - x * h, d.z - z * h) < h && Math.abs(x ? d.x - x * h : d.z - z * h) < .8);
  for (const [x, z, ry] of [[-1, 0, PI / 2], [1, 0, -PI / 2], [0, -1, 0], [0, 1, PI]]) { stone = sides[x ? (x < 0 ? 0 : 1) : z < 0 ? 2 : 3]; wall(h * 2, x * h, z * h, ry, on(x, z).map(d => ({ u: (d.x - x * h) * cos(ry) - (d.z - z * h) * sin(ry) }))); } stone = floor0;
  const free = (x, z, r) => doors.every(d => hypot(d.x - x, d.z - z) > WIDE + r + .6) && pillars.every(p => hypot(p[0] - x, p[1] - z) > p[2] + r);
  // pillars: eight sides, a chain of wax round them, candles at the foot
  for (const [x, z, r] of pillars) {
    const up = []; shafts.push({ x, z, r, up }); up.push([new THREE.CylinderGeometry(r * .78, r * .9, TALL + 1, 8, 1, true), T.wall, [0, TALL / 2 + .5, 0]]); stone.push([new THREE.CylinderGeometry(r * 1.12, r * 1.24, .5, 8), T.low, [x, .25, z]], [new THREE.CylinderGeometry(r, r, .1, 8), T.trim, [x, .56, z]]); up.push([new THREE.CylinderGeometry(r * .95, r * .95, .16, 8), T.trim, [0, 3.4, 0]]);
    for (let i = 0; i < 4; i++) { const a = R() * TAU; up.push([new THREE.ConeGeometry(.09, 1 + R(), 4).rotateX(PI), T.wax, [sin(a) * r * .88, 2.7 - R() * .4, cos(a) * r * .88]]); } for (let i = 0; i < 5; i++) { const a = i * 1.3 + R(); candle(stone, fires, R, T, x + sin(a) * (r * 1.12 + .12), z + cos(a) * (r * 1.12 + .12), 0, .22 + R() * .5, .07 + R() * .04); }
  }
  // along the walls: saints, and heaps of candles in the corners
  for (const [x, z, ry] of [[-1, -.5, PI / 2], [-1, .5, PI / 2], [1, -.5, -PI / 2], [1, .5, -PI / 2], [-.52, -1, 0], [.52, -1, 0]]) { const a = x * (h - (Math.abs(x) === 1 ? .7 : 0)), b = z * (h - (Math.abs(z) === 1 ? .7 : 0)); if (free(a, b, .5)) saint(sides[Math.abs(x) === 1 ? (x < 0 ? 0 : 1) : z < 0 ? 2 : 3], fires, R, T, a, b, ry, 1.12); }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const cx = x * (h - .5), cz = z * (h - .5); stone = sides[z < 0 ? 2 : 3]; stone.push([new THREE.CylinderGeometry(.7, 1.25, .16, 9), T.wax, [cx, .08, cz]]); for (let i = 0; i < 9; i++) { const a = R() * 1.6, q = .1 + R() * 1.25; candle(stone, fires, R, T, cx - x * cos(a) * q, cz - z * sin(a) * q, .05, .2 + R() * (1.3 - q * .7), .07 + R() * .05); } }
  stone = floor0;
  for (const d of doors) for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const u = k * (WIDE + .75 + i * .22), v = .35 + R() * .3; candle(stone, fires, R, T, d.x + cos(d.yaw) * u + sin(d.yaw) * v, d.z - sin(d.yaw) * u + cos(d.yaw) * v, 0, .3 + R() * .6, .07); }
  return { T, stone: fuse(floor0), sides: sides.map(l => fuse(l)), shafts: shafts.map(o => ({ ...o, up: fuse(o.up) })), fires };
}

// What passes behind the windows: only a shape. Horns, a neck that bends, shoulders, one long arm.
const HUGE = [[-3.2, 0], [-3, 2.6], [-2.4, 3.7], [-1.5, 4.2], [-1, 4.1], [-.8, 4.6], [-1.15, 5.2], [-1.05, 6.1], [-.55, 5.3], [-.1, 5.2], [.35, 5.35], [1, 6.1], [.95, 5.1], [.62, 4.6], [.8, 4.1], [1.7, 4.1], [2.7, 3.5], [3.3, 2.3], [3.5, .6], [3.9, 0]];
export function createHall(X) {
  const { w } = X, scene = w.scene, look = w.look, camera = w.camera, root = new THREE.Group(), mark = new Set([root]), kept = [], night = createNight(w, LAYER); root.name = 'wick_hall'; root.userData.first = true; /* what you stand in is no scenery (look.js QUIET) */
  const hot = new THREE.Color('#ff5a1c'), warm = new THREE.Color('#ffb894');
  const plain = o => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, ...o }), M = { stone: look.toon({ kind: 'stone', vertexColors: true }), leaf: look.toon({ kind: 'stone', vertexColors: true }), window: plain({ color: '#40547e' }), huge: plain({ color: '#04040a', side: THREE.DoubleSide }) };
  const back = new THREE.Mesh(new THREE.SphereGeometry(70, 12, 8), plain({ color: '#08070c', side: THREE.BackSide })); back.frustumCulled = false; root.add(back);
  const huge = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(HUGE.map(p => new THREE.Vector2(...p)))), M.huge); huge.visible = false; root.add(huge); const own = Object.create(scene, { add: { value: (...l) => { for (const o of l) mark.add(o); scene.add(...l); return own; } }, remove: { value: (...l) => { for (const o of l) mark.delete(o); scene.remove(...l); return own; } } });
  const sprites = createSprites(own, 480), flats = createFlats(own, 150); let made = null, on = false, gone = false, fallen = 0, shown = 0, gloom = 0, dusk = 0, pass = null, at = { x: 0, y: 0, z: 0 };
  const mine = o => { if (o.layers.mask === 1) o.layers.mask = MASK; }, yours = o => { if (o.layers.mask === MASK) o.layers.mask = 1; }; // look.js hides what is new until its paint is ready and then gives back what it found: so ask again in every picture
  // The bell of the roof: it comes down in half a second, cracked, and melts.
  let bell = null, swung = null, held = 0; function roofBell(T) {
    const pts = [[.05, 2.75], [.5, 2.7], [.86, 2.3], [1.02, 1.5], [1.2, .7], [1.62, .12], [1.7, 0], [1.5, 0], [1.02, .7], [.86, 1.5]].map(q => new THREE.Vector2(...q)), l = [[new THREE.LatheGeometry(pts, 14), '#4c5038', [0, 0, 0]], [new THREE.TorusGeometry(.34, .1, 5, 10), T.trim, [0, 2.95, 0]]];
    for (const y of [.55, 1.35, 2.1]) l.push([new THREE.TorusGeometry(y < 1 ? 1.3 : y < 2 ? 1.08 : .96, .05, 4, 14).rotateX(PI / 2), T.trim, [0, y, 0]]); for (let i = 0; i < 4; i++) { const g = box(.07, .5, .06); g.rotateZ(i % 2 ? .5 : -.5); l.push([g, '#ffb050', [.1 * (i % 2), 2.2 - i * .45, .92 + i * .085]]); }
    return fuse(l);
  }
  // The chest: black iron and dark wood, a lid that swings open, light in it. chest(o, dt): o = { x, y, z, yaw, open } or null
  let box0 = null; function chest(o, dt = 0) {
    if (!o || !made) { if (box0) { box0.g.removeFromParent(); box0.a.geometry.dispose(); box0.b.geometry.dispose(); box0 = null; } return; }
    if (!box0) {
      const T = made.T, l = [[box(1.3, .56, .8), '#3a2622', [0, .3, 0]]], c = [[box(1.34, .1, .84), T.trim, [0, .05, .42]]]; for (const x of [-.5, 0, .5]) { l.push([box(.12, .62, .86), T.trim, [x, .31, 0]]); const q = new THREE.CylinderGeometry(.455, .455, .13, 8, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2 + PI / 2); c.push([q, T.trim, [x, .06, .42]]); }
      c.push([new THREE.CylinderGeometry(.42, .42, 1.3, 8, 1, false, 0, PI).rotateZ(PI / 2), '#3a2622', [0, .06, .42]]); l.push([box(.26, .3, .06), '#c8983a', [0, .5, .44]]); for (const x of [-.72, .72]) { const s = new THREE.ConeGeometry(.09, .4, 4); s.rotateZ(x < 0 ? .5 : -.5); l.push([s, T.trim, [x, .7, .3]]); }
      const g = new THREE.Group(), a = new THREE.Mesh(fuse(l), M.stone), b = new THREE.Mesh(fuse(c), M.leaf); b.position.set(0, .58, -.42); g.add(a, b); g.name = 'chest'; root.add(g); box0 = { g, a, b, k: 0 };
    }
    const q = box0; q.k += ((o.open ? 1 : 0) - q.k) * min(1, dt * 7); q.g.position.set(o.x - at.x, (o.y || 0) - (at.y || 0), o.z - at.z); q.g.rotation.y = o.yaw || 0; q.b.rotation.x = -1.9 * q.k; if (q.k > .1) sprites.put(SPRITE.soft, o.x, (o.y || 0) + .7, o.z, 1.3 * q.k, '#ffcf7a', .8 * q.k);
  }
  function drop() { chest(null); if (bell) { bell.removeFromParent(); bell.geometry.dispose(); bell = null; } if (swung) { swung.removeFromParent(); swung.geometry.dispose(); swung = null; } if (!made) return; for (const m of made.list) { m.removeFromParent(); m.geometry.dispose(); } for (const d of made.doors) { d.sign?.material.map?.dispose(); d.sign?.material.dispose(); } made = null; }
  function leaf(T) { const l = [[box(WIDE, HIGH, .16), T.low, [0, HIGH / 2, 0]]]; for (const y of [.5, 1.8, 3.1]) l.push([box(WIDE - .06, .14, .2), T.trim, [0, y, 0]]); for (const x of [-.45, 0, .45]) l.push([box(.05, HIGH, .19), T.beam, [x, HIGH / 2, 0]]); return fuse(l); }
  // The lens stands behind you, often outside the hall: the wall it looks through is not drawn, and a pillar right between you and it sinks away.
  function open(dt, you) {
    if (!made) return; const h = made.half - .4, c = camera.position, x = c.x - at.x, z = c.z - at.z; for (const q of made.walls) { const i = q.userData.side; q.visible = !(i < 2 ? (i ? x > h : x < -h) : i > 2 ? z > h : z < -h); }
    const px = you ? you.x - at.x : 0, pz = you ? you.z - at.z : 0, dx = px - x, dz = pz - z, l = dx * dx + dz * dz || 1; for (const q of made.shafts) { const a = q.position.x - x, b = q.position.z - z, u = (a * dx + b * dz) / l, off = hypot(a - dx * u, b - dz * u), hide = you && u > -.2 && u < .97 && off < q.userData.r + .75; q.scale.y += ((hide ? .001 : 1) - q.scale.y) * min(1, dt * 12); q.visible = q.scale.y > .02; }
  }
  return {
    scene: own, root, sprites, flats, night, add: o => mark.add(o), get theme() { return made?.T; }, get doors() { return made?.doors || []; }, get at() { return at; },
    enter() {
      if (on) return; scene.add(root); kept.length = 0; kept.push(camera.layers.mask, look.sun.layers.mask, look.hemi.layers.mask); look.sun.layers.enable(LAYER); look.hemi.layers.enable(LAYER); on = true; night.on();
      const F = X.faces; if (F?.pump) { const f = F.pump; kept.push(() => { F.pump = f; }); F.pump = function (...a) { camera.layers.mask = kept[0]; try { return f.apply(this, a); } finally { if (on) camera.layers.mask = MASK; } }; } // the round portraits are painted in the world outside, with this same camera
    },
    build(o) {
      drop(); at = o.at || at; root.position.set(at.x, at.y || 0, at.z); const S = shapes(o), T = S.T, h = o.half, list = [], add = (g, m, n) => { const q = new THREE.Mesh(g, m); q.name = n; root.add(q); list.push(q); return q; }; add(S.stone, M.stone, 'stone').receiveShadow = true; const walls = S.sides.map((g, i) => { const q = add(g, M.stone, 'wall'); q.receiveShadow = true; q.userData.side = i; return q; }), shafts = S.shafts.map(o => { const q = add(o.up, M.stone, 'pillar'); q.position.set(o.x, 0, o.z); q.receiveShadow = true; q.userData.r = o.r; return q; });
      // the light behind the windows: one band all round, three metres outside
      M.window.color.set(T.window); back.material.color.set(T.back); M.window.vertexColors = true; for (const [x, z, ry] of [[-1, 0, PI / 2], [1, 0, -PI / 2], [0, -1, 0], [0, 1, PI]]) { const g = fuse([quad(h * 2 + 6, 4.4, [x * (h + 3), 4.2, z * (h + 3)], ry, '#ffffff')]), y = g.attributes.position, c = g.attributes.color; for (let i = 0; i < y.count; i++) { const k = y.getY(i) > 4 ? .22 : 1; c.setXYZ(i, k, k, k); } const q = add(g, M.window, 'window'); q.userData.side = x ? (x < 0 ? 0 : 1) : z < 0 ? 2 : 3; walls.push(q); }
      const doors = (o.doors || []).map((d, i) => { const g = leaf(T), l = [-1, 1].map(k => { const q = add(g, M.leaf, 'leaf'); q.rotation.y = d.yaw; q.userData.k = k; return q; }), s = signOf(d.sign, T), sign = s && add(new THREE.PlaneGeometry(1.7, 1.7), s, 'sign'); if (sign) { sign.position.set(d.x + sin(d.yaw) * .7, HIGH + 1.7, d.z + cos(d.yaw) * .7); sign.rotation.y = d.yaw; } return { ...d, i: d.i ?? i, l, sign, now: 0, want: 0 }; });
      made = { T, list, walls, shafts, doors, fires: S.fires, half: h, bright: o.bright ?? 1, last: 0 }; // the far candles go out first, those near the doors last
      const near = f => doors.length ? min(...doors.map(d => hypot(d.x - f[0], d.z - f[2]))) : -f[2]; made.fires.sort((a, b) => near(b) - near(a)); made.life = made.fires.map(() => 1); fallen = shown = gloom = dusk = 0; pass = null; huge.visible = false; night.set(T, o.bright ?? 1);
      const c = [[-h + 1, 1, -h + 1], [h - 1, 1, -h + 1], doors[0] ? [doors[0].x, 2, doors[0].z] : [0, 1, h - 1]]; c.forEach((q, i) => night.L.lamps[i].set(at.x + q[0], (at.y || 0) + q[1], at.z + q[2], 1.1));
    },
    dim(k) { gloom = max(0, min(1, k)); }, won(k) { fallen = max(0, min(1, k)); }, gate(open, i) { for (const d of made?.doors || []) if (i === undefined || d.i === i) d.want = open ? 1 : 0; },
    shadow(side = 1) { if (made && !pass) pass = { side, t: 0 }; },
    chest, fell(kind) { if (kind === 'last' && made) made.last ||= 1e-3; if (kind !== 'bell' || bell || !made) return; bell = new THREE.Mesh(roofBell(made.T), M.stone); bell.name = 'bell'; bell.userData.t = 0; root.add(bell); },
    // the bell of Old Knell on its chain: only in the pictures in which this is asked for
    flail(x, y, z, yaw) { if (!made) return; if (!swung) { swung = new THREE.Mesh(roofBell(made.T), M.stone); swung.name = 'flail'; swung.scale.setScalar(.62); root.add(swung); } swung.visible = true; swung.position.set(x - at.x, y - (at.y || 0), z - at.z); swung.rotation.set(0, yaw, 0); swung.rotateX(-1.15); held = 2; },
    // before what the fight puts on the floor and in the air: starts the two batches. finish() after it.
    update(dt, t, you) {
      open(dt, you); if (swung) { held--; if (held < 0) swung.visible = false; }
      if (!made) return; const { T, fires, life, doors, half: h } = made, y0 = at.y || 0; shown += (fallen - shown) * min(1, dt * 2.5); sprites.start(t); flats.start(t);
      if (Math.abs(gloom - dusk) > .01) { dusk += max(-dt * 2.2, min(dt * 1.1, gloom - dusk)); night.set(T, made.bright * (1 - .9 * dusk)); for (const k of ['shade', 'up', 'down']) night.L[k].multiplyScalar(1 - .82 * dusk); } const out = max(shown * .82, dusk) * fires.length; for (let i = 0; i < fires.length; i++) { const f = fires[i], want = i < out ? 0 : 1, was = life[i]; life[i] += (want - was) * min(1, dt * (want ? 2 : 5)); const x = at.x + f[0], y = y0 + f[1], z = at.z + f[2]; if (life[i] > .03) sprites.put(SPRITE.flame, x, y, z, .1 * (.5 + .5 * life[i]) + f[3] * .3, T.fire, .95 * life[i]); if (!want && life[i] > .03 && life[i] < .9) sprites.put(SPRITE.soft, x, y + .5 * (1 - life[i]) + .1, z, .22, '#8a8494', .25 * life[i]); }
      for (let i = 0; i < 4; i++) { const a = life[fires.length - 1 - i * 9] ?? 1; if (a) flats.put(FLAT.light, at.x + (i & 1 ? 1 : -1) * (h - 1.2), y0, at.z + (i & 2 ? 1 : -1) * (h - 1.2), 3.6, T.fire, .13 * (1 - shown * .7)); } night.L.lamps.forEach((l, i) => { l.w = (i === 2 && doors[0]?.want ? 1.7 : 1.1 * (1 - .65 * shown) * (1 - .8 * dusk)) * (1 + .06 * sin(t * 7 + i * 2) + .04 * sin(t * 17 + i)); });
      for (const d of doors) { d.now += max(-dt * 2, min(dt * .9, d.want - d.now)); const s = d.now * d.now * (3 - 2 * d.now); for (const q of d.l) q.position.set(d.x + cos(d.yaw) * q.userData.k * (WIDE / 2 + s * WIDE * .96) - sin(d.yaw) * .1, 0, d.z - sin(d.yaw) * q.userData.k * (WIDE / 2 + s * WIDE * .96) - cos(d.yaw) * .1);
        if (d.sign) { d.sign.visible = d.now > .05; d.sign.material.opacity = d.now; } if (d.now > .02) { flats.put(FLAT.light, at.x + d.x + sin(d.yaw) * .6, y0, at.z + d.z + cos(d.yaw) * .6, 3.2 * d.now, T.fire, .7 * d.now); sprites.put(SPRITE.soft, at.x + d.x - sin(d.yaw) * 2.4, y0 + 1.3, at.z + d.z - cos(d.yaw) * 2.4, 1.9, T.fire, .75 * d.now); } }
      if (pass) { pass.t += dt; const u = pass.t / 5.5; huge.visible = u < 1; if (u < 1) { const s = pass.side; huge.rotation.y = -s * PI / 2; huge.position.set(s * (h + 1.6), .4 + .16 * sin(pass.t * 3.4), (u * 2 - 1) * (h + 4)); huge.scale.set(s, 1, 1); } else pass = null; }
      if (bell) { // it strikes the floor, rocks, and melts into the bronze it has let loose: nothing stays standing where you walk
        const T = bell.userData.t += dt, u = min(1, T / .55), v = max(0, T - .55), m = min(1, max(0, v - .5) / 1.1), k = Math.exp(-v * 3);
        bell.position.y = (1 - u * u) * 9 - .25 * u - .3 * m; bell.rotation.set(.2 * u + .16 * sin(v * 13) * k, .6, -.16 * u + .1 * cos(v * 11) * k - .1); bell.scale.set(1 + .3 * m, 1 - .97 * m * m, 1 + .3 * m); bell.visible = m < 1;
        if (v > 0 && !made.last) sprites.put(SPRITE.soft, at.x, y0 + .7 - .4 * m, at.z, 2.6 + m, '#ff7a28', .3 + .06 * sin(t * 4) + Math.exp(-v * 2) + .5 * m * (1 - m)); }
      if (made.last && made.last < 1) { made.last = min(1, made.last + dt * .8); const k = made.last; M.window.color.set(T.window).lerp(hot, k); night.L.sunCol.set(T.sun).multiplyScalar(.92 * made.bright).lerp(warm, .45 * k); } // the last act: all windows burn
      if (you) night.torch(you.x, (you.y || 0) + 1.7, you.z, .95 + .05 * sin(t * 6.3) + .03 * sin(t * 15.1));
    },
    finish() { sprites.finish(); flats.finish(); for (const o of mark) o.traverse?.(mine); if (on) camera.layers.mask = MASK; },
    leave() {
      if (gone) return; gone = true; if (on) { on = false; night.off(); [camera.layers.mask, look.sun.layers.mask, look.hemi.layers.mask] = kept; for (const f of kept.slice(3)) f(); }
      for (const o of mark) o.traverse?.(yours); mark.clear(); drop(); sprites.dispose(); flats.dispose(); back.geometry.dispose(); back.material.dispose(); huge.geometry.dispose(); for (const k in M) M[k].dispose?.(); root.removeFromParent();
    },
  };
}
