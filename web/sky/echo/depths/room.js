// WOLKENTUIN, the Lantern Deep: how a room looks. A handful of flat pieces melted into two shapes (stone and light), so a whole room is about
// five strokes and there is nothing to load. The walls have only an inside: the lens stands behind you, outside the room, and looks through them.
// The rooms have a layer of their own, as in cards/stage.js: while you are here the world outside is not drawn at all.
//   const R = createRoom(X)   enter() build(C, look) gate(open) add(obj) scene layers(dt) leave()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { fuse } from '../cards/door.js';
import { AT, DOOR, LAYOUTS } from '../../combat/profile_depths.js';
import { rng } from '../rules/rand.js';

const { sin, cos, PI } = Math, LAYER = 3, MASK = 1 << LAYER, TALL = 4.4, HIGH = 2.9; // walls, doors
// every five floors other stone and other light
export const THEMES = [
  { floor: ['#a88f78', '#9c8370', '#b39a80'], low: '#6b4a40', wall: '#c9a27e', top: '#7a3a30', post: '#a83f34', trim: '#e0b45c', rug: '#8f3a38', light: '#ffd590', sun: '#ffe9cc', pow: 0.82, shade: '#8a78a8', up: '#c3a9c0', down: '#8a6458', rim: '#ffdca0', back: '#1d1318' },
  { floor: ['#6f9490', '#658984', '#7ba09a'], low: '#33565a', wall: '#7fb0a8', top: '#28484e', post: '#2f7d74', trim: '#d8c07a', rug: '#2f6470', light: '#c8ffe8', sun: '#e8fff4', pow: 0.8, shade: '#5f86a0', up: '#a0c8c4', down: '#486e6c', rim: '#c8fff0', back: '#0d191c' },
  { floor: ['#857fa8', '#7a749c', '#918bb4'], low: '#3f3866', wall: '#9a92c4', top: '#322c56', post: '#5a4a9a', trim: '#e8c8f0', rug: '#4c3f86', light: '#e4d2ff', sun: '#f2eaff', pow: 0.8, shade: '#6a68b0', up: '#b4acdc', down: '#584e80', rim: '#e8dcff', back: '#110f20' },
  { floor: ['#a87f6c', '#9b7362', '#b58a74'], low: '#5a2c28', wall: '#c4826a', top: '#4a1f20', post: '#d0542e', trim: '#ffcf6a', rug: '#7a2620', light: '#ffb060', sun: '#ffdcb8', pow: 0.84, shade: '#93607c', up: '#d49a8c', down: '#944c38', rim: '#ffc080', back: '#1c0c0c' },
];
export const themeOf = floor => THEMES[Math.floor((floor - 1) / 5) % THEMES.length];

// w, h: size; at: middle; ry: which way it looks (0: to +z)
const quad = (w, h, at, ry, color) => [new THREE.PlaneGeometry(w, h), color, at, ry], flat = (w, d, at, color) => [new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), color, at];
export function shapes(layout, T, seed) {
  const L = LAYOUTS[layout], h = L.half, R = rng(seed), stone = [], light = [], N = Math.round(h), t = h * 2 / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) stone.push(flat(t - .05, t - .05, [-h + (i + .5) * t, 0, -h + (j + .5) * t], T.floor[Math.floor(R() * 3)]));
  stone.push(flat(h * 2, h * 2, [0, -.02, 0], T.low));
  { const r = h * .42; stone.push([new THREE.RingGeometry(r * .82, r, 8).rotateX(-PI / 2).rotateY(PI / 8), T.trim, [0, .008, 0]], [new THREE.CircleGeometry(r * .82, 8).rotateX(-PI / 2).rotateY(PI / 8), T.rug, [0, .006, 0]], [new THREE.RingGeometry(r * .3, r * .36, 20).rotateX(-PI / 2), T.trim, [0, .01, 0]]); }
  // four walls: a dark foot, the wall, a dark beam. dir: which way the inside looks
  const wall = (w, x, z, ry, y0 = 0) => { const n = [sin(ry), cos(ry)], at = (y, d) => [x + n[0] * d, y, z + n[1] * d]; if (!y0) stone.push(quad(w, .7, at(.35, .04), ry, T.low)); stone.push(quad(w, TALL - y0, at((TALL + y0) / 2, 0), ry, T.wall), quad(w, .5, at(TALL - .25, .06), ry, T.top), quad(w, .07, at(TALL - .56, .07), ry, T.trim)); };
  const post = (x, z, ry) => stone.push(quad(.34, TALL, [x + sin(ry) * .1, TALL / 2, z + cos(ry) * .1], ry, T.post), quad(.46, .3, [x + sin(ry) * .11, .15, z + cos(ry) * .11], ry, T.low)); // only a front: from outside you must not see it
  const lamp = (x, y, z, r = .24) => { const g = new THREE.SphereGeometry(r, 10, 7); g.scale(1, .9, 1); light.push([g, T.light, [x, y, z]]); stone.push([new THREE.CylinderGeometry(r * .5, r * .5, .05, 8), T.top, [x, y + r * .9, z]], [new THREE.CylinderGeometry(.012, .012, TALL - y - r, 4), T.top, [x, (TALL + y + r) / 2, z]]); };
  wall(h * 2, -h, 0, PI / 2); wall(h * 2, h, 0, -PI / 2);
  const side = h - DOOR; for (const [z, ry] of [[-h, 0], [h, PI]]) { for (const k of [-1, 1]) wall(side, k * (DOOR + side / 2), z, ry); wall(DOOR * 2, 0, z, ry, HIGH); }
  for (const k of [-1, 1]) for (const z of [-h, h]) { const ry = z < 0 ? 0 : PI; post(k * (DOOR + .17), z, ry); post(k * (h - .2), z, ry); }
  for (let i = 1; i < 4; i++) for (const k of [-1, 1]) post(k * h, -h + i * h / 2, -k * PI / 2);
  for (const k of [-1, 1]) for (const z of [-h * .5, h * .5]) lamp(k * (h - .75), 2.7, z);
  for (const k of [-1, 1]) lamp(k * (DOOR + .75), 2.75, -h + .6, .28);
  // hangings on the side walls, one or two each time somewhere else
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) if (R() < .5) { const z = -h + (i + .5) * h / 2, ry = -k * PI / 2; stone.push(quad(1.1, 2, [k * (h - .05), 2.2, z], ry, T.rug), quad(.86, 1.76, [k * (h - .06), 2.2, z], ry, R() < .5 ? T.post : T.top), quad(.4, .4, [k * (h - .07), 2.35, z], ry, T.trim)); }
  // the passage behind the far door, with light at the end
  for (const k of [-1, 1]) stone.push(quad(5, HIGH, [k * (DOOR + .2), HIGH / 2, -h - 2.5], -k * PI / 2, T.low)); stone.push(flat(DOOR * 2 + .4, 5, [0, 0, -h - 2.5], T.floor[1])); light.push(quad(DOOR * 2 + .4, HIGH, [0, HIGH / 2, -h - 4.9], 0, T.light));
  for (const [x, z, r] of L.pillars) stone.push([new THREE.CylinderGeometry(r * .8, r * .84, TALL + .4, 12, 1, true), T.post, [x, TALL / 2 + .2, z]], [new THREE.CylinderGeometry(r, r * 1.06, .4, 12), T.low, [x, .2, z]], [new THREE.CylinderGeometry(r * .92, r * .92, .1, 12), T.trim, [x, .45, z]], [new THREE.CylinderGeometry(r, r * .8, .35, 12), T.trim, [x, TALL + .1, z]]);
  return { stone: fuse(stone), light: fuse(light) };
}
function leaf(T) { const l = [quad(DOOR, HIGH, [0, HIGH / 2, 0], 0, T.post), quad(DOOR - .24, HIGH - .3, [0, HIGH / 2, .01], 0, T.light)]; for (let i = 1; i < 4; i++) l.push(quad(.05, HIGH, [-DOOR / 2 + i * DOOR / 4, HIGH / 2, .02], 0, T.top)); for (let i = 1; i < 6; i++) l.push(quad(DOOR, .05, [0, i * HIGH / 6, .02], 0, T.top)); return fuse(l); }

export function createRoom(X) {
  const { w } = X, scene = w.scene, look = w.look, U = look.U, camera = w.camera, root = new THREE.Group(), mark = new Set([root]), kept = []; root.name = 'deep_room'; root.userData.first = true; /* no scenery (look.js QUIET) */ root.position.set(AT.x, AT.y, AT.z);
  const M = { stone: look.toon({ kind: 'stone', vertexColors: true }), light: look.toon({ kind: 'plain', vertexColors: true, glow: .9 }) }, back = new THREE.Mesh(new THREE.SphereGeometry(70, 12, 8), new THREE.MeshBasicMaterial({ color: '#1d1318', side: THREE.BackSide, fog: false, toneMapped: false }));
  back.frustumCulled = false; root.add(back); let made = null, doors = [], want = 0, now = 0, on = false, gone = false;
  // the light of the room, only while its picture is drawn (as in cards/stage.js)
  const KEYS = ['shade', 'up', 'down', 'rim', 'fogCol', 'glow'], C = () => new THREE.Color(), L = { sunCol: C(), dir: new THREE.Vector3(-.45, .95, .7).normalize(), lamps: [0, 1, 2].map(() => new THREE.Vector4()) }, G = { cols: KEYS.map(C), sunCol: C(), dir: new THREE.Vector3(), fogN: new THREE.Vector4(), lamps: L.lamps.map(() => new THREE.Vector4()) }; for (const k of KEYS) L[k] = C();
  let before, after, lit = false;
  function shine(r, s, c, t) {
    before?.call(scene, r, s, c, t); if (c !== camera || lit || c.layers.mask !== MASK) return; lit = true;
    KEYS.forEach((k, i) => { G.cols[i].copy(U[k].value); U[k].value.copy(L[k]); }); G.sunCol.copy(U.sunCol.value); U.sunCol.value.copy(L.sunCol); G.dir.copy(U.sunDir.value); U.sunDir.value.copy(L.dir); G.fogN.copy(U.fogN.value); U.fogN.value.set(60, 300, -9999, -99999);
    G.dark = U.dark.value; U.dark.value = 0; G.eve = U.eve.value; U.eve.value = 0; G.expo = r.toneMappingExposure; r.toneMappingExposure = 1; L.lamps.forEach((v, i) => { G.lamps[i].copy(U.lamps.value[i]); U.lamps.value[i].copy(v); });
  }
  function dim(r, s, c) {
    after?.call(scene, r, s, c); if (!lit || c !== camera) return; lit = false; KEYS.forEach((k, i) => U[k].value.copy(G.cols[i])); U.sunCol.value.copy(G.sunCol); U.sunDir.value.copy(G.dir); U.fogN.value.copy(G.fogN); U.dark.value = G.dark; U.eve.value = G.eve; r.toneMappingExposure = G.expo; L.lamps.forEach((v, i) => U.lamps.value[i].copy(G.lamps[i]));
  }
  // look.js hides what is new (mask 0) until its paint is ready and then gives back what it found: so ask again in every picture
  const mine = o => { if (o.layers.mask === 1) o.layers.mask = MASK; }, yours = o => { if (o.layers.mask === MASK) o.layers.mask = 1; };
  // what the fight puts in the world comes on this layer by itself
  const own = Object.create(scene, { add: { value: (...l) => { for (const o of l) mark.add(o); scene.add(...l); return own; } }, remove: { value: (...l) => { for (const o of l) mark.delete(o); scene.remove(...l); return own; } } });
  function drop() { for (const o of doors) o.removeFromParent(); doors = []; if (made) { for (const k in made.S) { made.m[k].removeFromParent(); made.S[k].dispose(); } made.leaf.dispose(); } made = null; }
  return {
    scene: own, root, add: o => mark.add(o),
    enter() {
      scene.add(root); kept.push(camera.layers.mask, look.sun.layers.mask, look.hemi.layers.mask); before = scene.onBeforeRender; after = scene.onAfterRender; scene.onBeforeRender = shine; scene.onAfterRender = dim; look.sun.layers.enable(LAYER); look.hemi.layers.enable(LAYER); on = true;
      const F = X.faces; if (F?.pump) { const f = F.pump; kept.push(() => { F.pump = f; }); F.pump = function (...a) { camera.layers.mask = kept[0]; try { return f.apply(this, a); } finally { if (on) camera.layers.mask = MASK; } }; } // the round portraits are painted in the world outside, with this same camera
    },
    build(layout, floor, seed) {
      drop(); const T = themeOf(floor), S = shapes(layout, T, seed), m = {}, h = LAYOUTS[layout].half; for (const k in S) { m[k] = new THREE.Mesh(S[k], M[k]); m[k].name = k; m[k].receiveShadow = k === 'stone'; root.add(m[k]); }
      const g = leaf(T); made = { S, m, leaf: g, h }; for (const [k, z, ry] of [[-1, -h - .1, 0], [1, -h - .1, 0], [-1, h + .1, PI], [1, h + .1, PI]]) { const o = new THREE.Mesh(g, M.light); o.position.set(k * DOOR / 2, 0, z); o.rotation.y = ry; o.userData.k = k; o.name = 'leaf'; root.add(o); doors.push(o); } now = want = 0;
      for (const k of ['shade', 'up', 'down', 'rim']) L[k].set(T[k]); L.sunCol.set(T.sun).multiplyScalar(T.pow); L.fogCol.set(T.back); L.glow.set(T.low); back.material.color.set(T.back); [[-h + .75, 2.5, 0, 1], [h - .75, 2.5, 0, 1], [0, 2.7, -h + .8, 1.2]].forEach((q, i) => L.lamps[i].set(AT.x + q[0], AT.y + q[1], AT.z + q[2], q[3]));
    },
    gate(v) { want = v ? 1 : 0; }, get open() { return now > .6; },
    update(dt) { if (now !== want) { now = want > now ? Math.min(1, now + dt * 1.8) : Math.max(0, now - dt * 3); for (const o of doors.slice(0, 2)) o.position.x = o.userData.k * (DOOR / 2 + now * DOOR * .94); } for (const o of mark) o.traverse?.(mine); if (on) camera.layers.mask = MASK; },
    leave() {
      if (gone) return; gone = true; if (on) { on = false; if (lit) dim(w.renderer, scene, camera); scene.onBeforeRender = before; scene.onAfterRender = after; [camera.layers.mask, look.sun.layers.mask, look.hemi.layers.mask] = kept; for (const f of kept.slice(3)) f(); }
      for (const o of mark) o.traverse?.(yours); mark.clear(); drop(); back.geometry.dispose(); back.material.dispose(); for (const k in M) M[k].dispose?.(); root.removeFromParent();
    },
  };
}
