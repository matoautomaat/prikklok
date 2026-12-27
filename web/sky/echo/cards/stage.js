// WOLKENTUIN, the card castle: what you see. A room of the castle that nobody else uses, with you and your creature on one side and the others across.
// It leads nothing: table.js says what happened and this file shows it, and says when the next thing may begin.
//
//   const S = createStage(X)      await S.enter()      S.leave()     (at any moment, also while somebody strikes)
//   S.room(kind)                  'class' 'map' 'battle' 'elite' 'boss' 'fire' 'library' 'event' 'shop' 'smith' 'treasure'
//   S.friend({ species, stage, hue } | null)    S.foes([{ id }, ..])
//   S.show(ev) -> Promise         one thing that happens (the list is in ACT below)
//   S.at(who, 'head' | 'mid' | 'foot') -> { x, y, on } in css pixels      S.pick(x, y) -> which foe      S.aim(i | null)
//   S.free({ top, bottom, left, right })   what your cards cover: everybody stands in what is left      S.fast(on)   S.busy
//
// How it works: the rooms are the ones of the castle (the same shapes, once more, far away from everything), on a layer of their own, so nothing of the world is
// drawn while you are in here and nothing of the world has to be put away. The light is laid over the look for the length of one picture (before/after).
// You yourself stay at the door: who stands here is a second figure of you. So leaving changes nothing: it only gives the camera back.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { newRunner } from '../../sim.js';
import { createFolk } from '../folk.js';
import { paintOf } from '../paint.js';
import { whole } from '../lighter.js';
import { fuse, box, tube } from './door.js';

const { sin, cos, PI, min, max, abs, hypot, atan2, exp, sqrt } = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k, R = (a = 1) => (Math.random() * 2 - 1) * a;
const smooth = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3, into = k => k * k, calm = (a, b, dt, s) => a + (b - a) * (1 - exp(-dt * s));
const LAYER = 3, MASK = 1 << LAYER, O = { x: 0, y: 78, z: 420 }, FAST = 2.4; // where the room stands: far from the castle, as high as the castle

// p: the room of the castle (ci_..); c: which spot of it is the middle; ry: how it is turned, so that the lens always looks to -z; l: its light; lamps: [x, y, z, power] from the middle
const WARM = { sun: '#fff0dc', pow: 0.9, shade: '#8f86bc', up: '#c9b9d8', down: '#a88a80', rim: '#ffe4b4', dark: 0, dir: [-0.5, 0.95, 0.75] }, DUSK = { ...WARM, sun: '#ffe6cc', pow: 0.74, shade: '#7f79b6', up: '#b3a6da', down: '#8a6a72' }, RED = { ...WARM, sun: '#ffdcb8', pow: 0.78, shade: '#8f6b98', up: '#d29aa6', down: '#a8604c' };
const SPEARS = e => e[5] > 2.2 && e[4] < 3; // loose spear heads above a rack
const ROOMS = { // gate: the open door you see, [x, z, which way it looks]; me, pal, host: who does not stand where everybody stands
  battle: { p: 'ci_arms', c: [10.7, -9.7], l: WARM, gate: [-3.4, 2.7, PI / 2], no: SPEARS, lamps: [[-3.2, 2.6, -1.6, 1.1], [0, 3.6, -3.6, 0.9], [2.6, 2.4, 1.4, 0.7]] },
  elite: { p: 'ci_landing', c: [-11.3, 0.9], l: DUSK, gate: [3, 0.1, -PI / 2], lamps: [[-2.8, 2.6, -1.6, 1.0], [2.4, 2.6, -3, 1.0], [0, 4.4, 0.6, 0.8]] },
  boss: { p: 'ci_throne', c: [0, -7.2], l: RED, lamps: [[-4.8, 2.9, -3.4, 1.3], [4.8, 2.9, -3.4, 1.3], [0, 4.6, 0, 0.9]] },
  fire: { p: 'ci_kitchen', c: [-10.8, -11.7], l: { ...RED, pow: 0.55 }, lamps: [[0, 0.8, -2.5, 2.0], [0, 1.6, -2.2, 0.8], [3.2, 2.6, 1.2, 0.5]], hearth: [0, 0.5, -2.75], no: (e, n) => n === 'glow' && e[4] < 1.9 /* painted flames: here they are real ones */ },
  shop: { p: 'ci_kitchen', c: [-9.9, -8], ry: -PI / 2, host: [0.95, -2.0], l: WARM, lamps: [[-1.8, 2.4, -1.2, 1.0], [1.8, 2.4, -1.2, 1.0], [0, 2.8, 1.8, 0.6]] },
  library: { p: 'ci_library', c: [-0.6, 10.9], ry: PI, l: DUSK, lamps: [[-2.2, 1.3, -1, 0.8], [1.8, 3.4, -2, 1.0], [0, 4.6, 1, 0.8]] },
  smith: { p: 'ci_arms', c: [9.7, -11.7], l: RED, lamps: [[-1.7, 1.2, -1.5, 1.5], [-1.8, 2.6, 2.1, 0.8], [1.8, 2.8, -2, 0.7]], anvil: [-1.7, 1.08, -1.7], me: [1.0, 0.2], pal: [2.0, 0.9], host: [-0.55, -1.75], tall: { me: [0.95, 1.3], pal: [-0.5, 1.6], host: [-0.55, -1.6] }, gate: [-2.4, 4.7, PI / 2], no: SPEARS },
  event: { p: 'ci_landing', c: [-11.9, 1.5], ry: -PI / 2, l: DUSK, gate: [-4.2, 1.1, PI / 2], lamps: [[-2.6, 2.6, -2, 0.9], [2.8, 2.6, -2, 0.9], [0, 4, 0.8, 0.7]] },
};
const SAME = { class: 'library', map: 'event', treasure: 'elite' }, FIGHT = { battle: 1, elite: 1, boss: 1 };
const HOST = { shop: ['butler', { move: 'serve' }], smith: ['knight', { variant: 2, move: 'base' }], library: null, event: ['imp', { variant: 1, move: 'peek' }] }; // who waits for you there

// who they are: the figures of the castle, the haunted house and one flag of our own. far: strikes from where it stands, with something that flies. up: how high it floats (folk_moves.js, times its size)
const FOES = {
  armour: { kind: 'armour', size: 0.92, c: '#8fd0ff', c2: '#eef8ff', r: 0.45 }, squire: { kind: 'armour', variant: 1, size: 1.14, c: '#7ae0d8', c2: '#e8fffb', r: 0.55 }, commander: { kind: 'armour', variant: 1, size: 1.34, c: '#ff8a5c', c2: '#ffe2b0', r: 0.65, crown: true },
  regular: { kind: 'knight', variant: 1, size: 1, c: '#cfe0f4', c2: '#ffffff', r: 0.4 }, banner: { kind: 'banner', c: '#ff7a4a', c2: '#ffe08a', r: 0.55, h: 2.05, fire: true },
  shade: { kind: 'imp', size: 1.25, far: true, c: '#8af0d6', c2: '#efffff', r: 0.42, up: 0.36 }, sprite: { kind: 'lantern', size: 0.92, far: true, c: '#ffb84a', c2: '#fff0c0', r: 0.4, up: 0.4, fire: true, lit: 1.3 }, cook: { kind: 'butler', size: 0.94, far: true, c: '#ffd8a0', c2: '#fffbe8', r: 0.46, up: 0.1, lit: 1.5 },
  drake: { kind: 'dragon', variant: 2, size: 0.42, far: true, c: '#ffb03a', c2: '#fff0a8', r: 0.6, h: 1.45, fire: true },
};
// how a blow of yours looks
const LOOK = { slash: ['#d6ecff', '#ffffff', 'spark'], moon: ['#9cc4ff', '#f4faff', 'twinkle'], petals: ['#ffb0c8', '#fff2f6', 'petal'], heart: ['#ff7a8c', '#ffe6d0', 'petal'], fire: ['#ff8a38', '#ffe28a', 'flame'], beast: ['#8fe08a', '#f4ffe0', 'leaf'], bolt: ['#a6b4ff', '#eef0ff', 'twinkle'] };

// A room without its front: what stands between the lens and the people goes (a door post, a table, the beams), the floor and the side walls go on towards the lens.
// The shapes stay the castle's own, only the list of triangles is new. b: { ry, c } as in ROOMS; gives back groups with meshes and what must be put away
let hall_ = null; const hallway = () => { // the next hall, with a light far away. Made once
  if (hall_) return hall_; const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = 128; k.height = 152; let q = g.createLinearGradient(0, 0, 0, 152); q.addColorStop(0, '#2c1d2c'); q.addColorStop(0.62, '#5b3a3c'); q.addColorStop(1, '#4a3034'); g.fillStyle = q; g.fillRect(0, 0, 128, 152); g.fillStyle = '#7a5648'; g.fillRect(38, 34, 52, 74); g.fillStyle = '#6a4238'; g.beginPath(); g.moveTo(38, 108); g.lineTo(90, 108); g.lineTo(128, 152); g.lineTo(0, 152); g.closePath(); g.fill(); g.fillStyle = '#a8453c'; g.beginPath(); g.moveTo(56, 108); g.lineTo(72, 108); g.lineTo(90, 152); g.lineTo(38, 152); g.closePath(); g.fill();
  for (const [x, y, r] of [[64, 58, 46], [18, 50, 30], [110, 50, 30]]) { q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, 'rgba(255,226,160,.95)'); q.addColorStop(0.18, 'rgba(255,184,96,.6)'); q.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 152); } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return hall_ = new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false });
};
let behind_ = null; const CUT = 2.25; function hollow(piece, r) {
  const G = new THREE.Group(), cs = cos(r.ry || 0), sn = sin(r.ry || 0), ms = piece.children.filter(o => o.isMesh), X_ = (x, z) => (x - r.c[0]) * cs + (z - r.c[1]) * sn, Z_ = (x, z) => -(x - r.c[0]) * sn + (z - r.c[1]) * cs, B = [9e9, -9e9, 9e9, -9e9];
  for (const m of ms) { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal; for (let i = 0; i < p.count; i++) if (p.getY(i) > 3.5) { const a = n.getX(i), b = n.getZ(i), u = a * cs + b * sn, v = b * cs - a * sn, x = X_(p.getX(i), p.getZ(i)), z = Z_(p.getX(i), p.getZ(i)); if (u > 0.99) B[0] = min(B[0], x); if (u < -0.99) B[1] = max(B[1], x); if (v > 0.99) B[2] = min(B[2], z); if (v < -0.99) B[3] = max(B[3], z); } } // the four walls, above the doors
  const deep = B[3] - B[2], side = x => x < B[0] + 0.55 || x > B[1] - 0.55;
  for (const m of ms) {
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, I = whole(g), up = new Int32Array(p.count).map((_, i) => i), at = new Map(), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, pos = i => `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
    for (let i = 0; i < p.count; i++) { const k = pos(i), q = at.get(k); if (q === undefined) at.set(k, i); else up[root(i)] = root(q); } for (let i = 0; i < I.length; i += 3) { const a = root(I[i]); up[root(I[i + 1])] = a; up[root(I[i + 2])] = a; }
    const E = new Map(); for (let i = 0; i < p.count; i++) { const k = root(i), x = X_(p.getX(i), p.getZ(i)), z = Z_(p.getX(i), p.getZ(i)), y = p.getY(i); let e = E.get(k); if (!e) E.set(k, e = [9e9, -9e9, 9e9, -9e9, -9e9, 9e9]); e[0] = min(e[0], x); e[1] = max(e[1], x); e[2] = min(e[2], z); e[3] = max(e[3], z); e[4] = max(e[4], y); e[5] = min(e[5], y); }
    const keep = [], more = []; for (let i = 0; i < I.length; i += 3) {
      const t = [I[i], I[i + 1], I[i + 2]], e = E.get(root(t[0])), x = t.map(j => X_(p.getX(j), p.getZ(j))), z = t.map(j => Z_(p.getX(j), p.getZ(j))), y = max(...t.map(j => p.getY(j))), xm = (x[0] + x[1] + x[2]) / 3, zm = (z[0] + z[1] + z[2]) / 3, nx = n.getX(t[0]) * cs + n.getZ(t[0]) * sn, big = e[3] - e[2] > 5 || e[1] - e[0] > 5;
      const floor = y < 0.012 && n.getY(t[0]) > 0.9, wall = abs(nx) > 0.9 && (abs(xm - B[0]) < 0.02 || abs(xm - B[1]) < 0.02); if (wall || (floor && zm > B[2])) more.push(...t);
      if (r.no?.(e, m.name) || (zm > B[3] && y < 0.07)) continue; if (floor || wall || e[4] < 0.07 || (big ? zm < CUT : e[3] < CUT) || (side(xm) && zm < B[3] - 0.6)) keep.push(...t);
    }
    const put = (l, dz) => { if (!l.length) return; const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(l); h.boundingSphere = g.boundingSphere?.clone() || null; const o = new THREE.Mesh(h, m.material); o.name = m.name; o.castShadow = false; o.receiveShadow = true; o.position.set(-r.c[0] - sn * dz, 0, -r.c[1] + cs * dz); G.add(o); }; put(keep, 0); put(more, deep - 0.01); if (deep < 9) put(more, 2 * (deep - 0.01)); // a short room goes on twice: on a wide screen you see far along its walls
  }
  for (const s of [0, 1]) { const g = new THREE.PlaneGeometry(deep * 3, 10), o = new THREE.Mesh(g, behind_ ||= new THREE.MeshBasicMaterial({ color: '#3d2a38', fog: false, toneMapped: false })), q = new THREE.Group(); o.name = 'behind'; o.position.set(B[s] + (s ? 0.32 : -0.32), 3.9, B[2] + deep * 1.5); o.rotation.y = s ? -PI / 2 : PI / 2; q.rotation.y = -(r.ry || 0); q.add(o); G.add(q); } // through a door or a window of those walls: dusk, never a black hole
  if (r.gate) { const g = new THREE.PlaneGeometry(2.7, 3.2), o = new THREE.Mesh(g, hallway()); o.name = 'hallway'; o.position.set((r.gate[0] < 0 ? B[0] - 0.29 : B[1] + 0.29), 1.6, r.gate[1]); o.rotation.y = r.gate[2]; const q = new THREE.Group(); q.rotation.y = -(r.ry || 0); q.add(o); G.add(q); }
  G.rotation.y = r.ry || 0; G.userData.walls = [B[0], B[1]]; G.userData.free = () => { for (const o of G.children) { if (!o.isMesh) { o.children[0].geometry.dispose(); continue; } for (const k in o.geometry.attributes) delete o.geometry.attributes[k]; o.geometry.dispose(); } }; return G; // the points belong to the castle: only the lists go
}

let flagMap = null; const flagPicture = () => { // red cloth with a cloud, two sleepy eyes and a worn hem. Made once
  if (flagMap) return flagMap; const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = 256; k.height = 384; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 330); for (let i = 0; i <= 8; i++) { g.lineTo(256 - i * 32 + (i < 8 ? -8 : 0), 372 - (i % 2) * 40 - (i === 5 ? 44 : 0)); } g.lineTo(0, 330); g.closePath(); g.clip();
  const q = g.createLinearGradient(0, 0, 0, 384); q.addColorStop(0, '#d0463a'); q.addColorStop(1, '#8f2b33'); g.fillStyle = q; g.fillRect(0, 0, 256, 384); g.strokeStyle = '#f0c36a'; g.lineWidth = 12; g.strokeRect(14, 14, 228, 420); g.lineWidth = 3; g.strokeRect(30, 30, 196, 420);
  g.fillStyle = '#f6d58c'; for (const [x, y, r] of [[96, 96, 24], [128, 80, 32], [162, 96, 24], [128, 104, 26]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.fillStyle = '#c23f36'; g.beginPath(); g.arc(128, 92, 13, 0, TAU); g.fill();
  for (const x of [84, 172]) { g.fillStyle = '#fff3d4'; g.beginPath(); g.ellipse(x, 190, 28, 24, 0, 0, TAU); g.fill(); g.fillStyle = '#3a2030'; g.beginPath(); g.arc(x + (x < 128 ? 6 : -6), 195, 12, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + (x < 128 ? 10 : -2), 190, 4, 0, TAU); g.fill(); g.strokeStyle = '#5e1c26'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 30, x < 128 ? 158 : 172); g.lineTo(x + 30, x < 128 ? 172 : 158); g.stroke(); }
  g.lineWidth = 9; g.beginPath(); g.moveTo(98, 252); g.quadraticCurveTo(128, 238, 158, 252); g.stroke(); g.strokeStyle = '#e8b48a'; g.lineWidth = 4; for (const [x, y] of [[52, 284], [196, 262]]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x - 9, y + i * 13); g.lineTo(x + 9, y + i * 13 + 5); g.stroke(); }
  flagMap = new THREE.CanvasTexture(k); flagMap.colorSpace = THREE.SRGBColorSpace; return flagMap;
};

export function createStage(X) {
  const { w, ui } = X, scene = w.scene, look = w.look, U = look.U, camera = w.camera, renderer = w.renderer, P = paintOf(scene, look), D = P.dots, K = P.strokes, say = (n, o) => X.audio?.play?.(n, o), snd = (n, o) => (X.sound?.has?.(n) ? X.sound.play(n, o) : say(n, o)), beasts = () => X.crowd?.() || X.beasts || null;
  let on = false, gone = false, F = null, me = null, pal = null, foes = [], host = null, kind = '', place = null, tall = false, T = 0, real = 0, quick = false, still = 0, bump = 0, bumpV = 0, veil = null, stop_ = null, asked = 0, chosen = null, snap = true;
  const rooms = new Map(), root = new THREE.Group(), made = [], V = new THREE.Vector3(), mark = new Set([root]); root.name = 'card_room'; root.position.set(O.x, O.y, O.z);

  // ---- the clock: one for all, so a blow can hold it for a moment, a tap can hurry it, and leaving ends everything that waits
  let jobs = [], tweens = []; const waits = new Set(), later = (sec, f) => { jobs.push({ at: T + sec, f }); }, wait = sec => new Promise(r => { if (!on) return r(); waits.add(r); later(sec, () => { waits.delete(r); r(); }); });
  const tween = (who, sec, f, end) => { tweens = tweens.filter(q => q.who !== who || !who); tweens.push({ who, at: T, sec: max(0.001, sec), f, end }); };
  function clock() { for (const q of jobs.filter(q => q.at <= T)) { jobs.splice(jobs.indexOf(q), 1); q.f(); if (!on) return; } for (const q of [...tweens]) { const k = min(1, (T - q.at) / q.sec); q.f(k); if (k >= 1) { tweens = tweens.filter(a => a !== q); q.end?.(); } } }

  // ---- the light of the room, only while the picture of this camera is drawn: everything else keeps the light of the world
  const KEYS = ['shade', 'up', 'down', 'rim', 'fogCol', 'glow'], L = { sunCol: new THREE.Color(), dir: new THREE.Vector3(), lamps: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()], dark: 0, flick: 0 }, G = { cols: KEYS.map(() => new THREE.Color()), sunCol: new THREE.Color(), sunDir: new THREE.Vector3(), me: new THREE.Vector3(), fogN: new THREE.Vector4(), lamps: L.lamps.map(() => new THREE.Vector4()), sun: new THREE.Vector3(), to: new THREE.Vector3() }; for (const k of KEYS) L[k] = new THREE.Color();
  function light(r, o = r.l) { for (const k of ['shade', 'up', 'down', 'rim']) L[k].set(o[k]); L.sunCol.set(o.sun).multiplyScalar(o.pow); L.fogCol.set('#20141a'); L.glow.set('#5a3226'); L.dir.set(...o.dir).normalize(); L.dark = o.dark; r.lamps.forEach((q, i) => L.lamps[i].set(O.x + q[0], O.y + q[1], O.z + q[2], q[3])); }
  let before = null, after = null, lit = false; const place_ = (o, v) => { o.position.copy(v); o.updateMatrixWorld(true); };
  function shine(r, s, c, t) {
    before?.call(scene, r, s, c, t); if (c !== camera || lit || c.layers.mask !== MASK) return; lit = true; KEYS.forEach((k, i) => { G.cols[i].copy(U[k].value); U[k].value.copy(L[k]); }); G.sunCol.copy(U.sunCol.value); U.sunCol.value.copy(L.sunCol); G.sunDir.copy(U.sunDir.value); U.sunDir.value.copy(L.dir); G.me.copy(U.me.value); U.me.value.set(O.x, O.y, O.z); G.fogN.copy(U.fogN.value); U.fogN.value.set(60, 300, -9999, -99999);
    G.dark = U.dark.value; U.dark.value = L.dark; G.eve = U.eve.value; U.eve.value = 0; G.expo = r.toneMappingExposure; r.toneMappingExposure = 1; const f = 1 + 0.05 * sin(real * 7.3) + 0.04 * sin(real * 12.7 + 1); L.lamps.forEach((v, i) => { G.lamps[i].copy(U.lamps.value[i]); U.lamps.value[i].copy(v); U.lamps.value[i].w *= f * (1 + L.flick); });
    G.sun.copy(look.sun.position); G.to.copy(look.sun.target.position); V.set(O.x, O.y + 1, O.z); place_(look.sun.target, V); V.addScaledVector(L.dir, 60); place_(look.sun, V);
  }
  function dim(r, s, c) {
    after?.call(scene, r, s, c); if (!lit || c !== camera) return; lit = false; KEYS.forEach((k, i) => U[k].value.copy(G.cols[i])); U.sunCol.value.copy(G.sunCol); U.sunDir.value.copy(G.sunDir); U.me.value.copy(G.me); U.fogN.value.copy(G.fogN); U.dark.value = G.dark; U.eve.value = G.eve; r.toneMappingExposure = G.expo; L.lamps.forEach((v, i) => U.lamps.value[i].copy(G.lamps[i])); place_(look.sun.target, G.to); place_(look.sun, G.sun);
  }
  // everything of this room is on its own layer. look.js hides what is new (mask 0) until its paint is ready and then gives back what it found: so ask again in every picture
  const mine = o => { if (o.layers.mask === 1) o.layers.mask = MASK; }, layers = () => { for (const r of mark) if (r) r.traverse(mine); };

  // ---- the round shadows under them and the ring round who you chose
  const soft = (() => { const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = 256; k.height = 128; let q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(30,14,24,.62)'); q.addColorStop(0.55, 'rgba(30,14,24,.34)'); q.addColorStop(1, 'rgba(30,14,24,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.translate(192, 64); g.strokeStyle = '#ffe9ae'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.stroke(); g.lineWidth = 2; g.setLineDash([9, 7]); g.beginPath(); g.arc(0, 0, 43, 0, TAU); g.stroke(); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const flat = (u, at) => { const g = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setX(i, u + a.getX(i) / 2); const m = new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), o = at ? new THREE.InstancedMesh(g, m, at) : new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = at ? 1 : 2; made.push(g, m, o); root.add(o); return o; };
  { const g = new THREE.BoxGeometry(70, 40, 70), m = new THREE.MeshBasicMaterial({ color: '#2b1a24', side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }), o = new THREE.Mesh(g, m); o.renderOrder = -9; o.frustumCulled = false; made.push(g, m); root.add(o); } // behind an open door it is dusk, not nothing
  const spots = flat(0, 6), ring = flat(0.5, 0), M4 = new THREE.Matrix4(); ring.visible = false; made.push(soft);

  // ---- somebody who stands here. x, z: the place; o: how far away from it just now; k: a push that swings back
  const actor = (who, o) => ({ who, x: 0, z: 0, yaw: 0, ox: 0, oy: 0, oz: 0, turn: 0, kx: 0, kz: 0, kvx: 0, kvz: 0, h: 1.6, r: 0.4, out: false, shown: 1, put() {}, act() {}, hit() {}, rest() {}, ...o });
  const at = a => ({ x: O.x + a.x + a.ox + a.kx, y: O.y + a.oy, z: O.z + a.z + a.oz + a.kz }), get = who => (who === 'me' ? me : who === 'friend' || who === 'pal' ? pal : who === 'host' ? host : typeof who === 'number' ? foes[who] : null), mid = (a, k = 0.55) => { const q = at(a); return [q.x, q.y + a.h * k + (a.up || 0), q.z]; };
  const pan = a => { V.set(...mid(a)).project(camera); return clamp(V.x * 0.6, -0.6, 0.6); };

  function self() { // a second figure of you, that does what this file says
    const c = w.people.make('cc_me', X.save?.look || X.you?.look || {}), p = Object.assign(newRunner('cc_me'), { x: O.x, y: O.y, z: O.z, ground: { look: 'wood', cx: O.x, cy: O.y, cz: O.z } }); mark.add(c.root); let n = 0;
    return actor('me', { c, h: 1.62, r: 0.36, put(x, y, z, yaw, dt) { p.x = x; p.y = y; p.z = z; p.yaw = yaw; w.people.pose(c, p, x, y, z, yaw, dt, real, {}); }, act(clip, sec, fade = 0.12) { const i = ++n; w.people.play(c, clip, fade); if (sec) later(sec, () => { if (i === n) w.people.play(c, null, 0.2); }); }, hit() { this.act('hit', 0.42, 0.05); }, rest() { n++; w.people.play(c, null, 0.2); }, free() { mark.delete(c.root); w.people.remove('cc_me'); } });
  }
  const wings = (B, k) => { let v = 0; B.root.traverse(o => { const g = o.isMesh && o.geometry; if (!g?.attributes?.position) return; if (!g.boundingBox) g.computeBoundingBox(); v = max(v, g.boundingBox.max.x, -g.boundingBox.min.x); }); return clamp(v * k, B.r * k, 1); }; // half as wide as it is with its wings open: upright you see it from behind
  async function friend(q) {
    const n = ++asked, B_ = beasts(); if (pal?.key && q && pal.key === q.species + q.stage + q.hue) { pal.rest(); return; } if (!q || !B_) { pal?.free(); pal = null; return; } try { await B_.load(q.species); } catch { return; } if (n !== asked || gone) return; pal?.free();
    const B = B_.make(q.species, q.stage || 0, { hue: q.hue || 'plain' }), big = max(B.h, B.r * 1.7), k = big > 1.35 ? 1.35 / big : 1; B.scale(k); B.root.userData.first = true; mark.add(B.root); layers(); scene.add(B.root);
    pal = actor('friend', { key: q.species + q.stage + q.hue, B, h: B.h * k, r: B.r * k, wide: wings(B, k), put(x, y, z, yaw) { B.place(x, y, z, yaw); const e = foes.find(f => !f.out) || host; if (e) B.lookAt(...mid(e, 0.7)); else B.lookAt(null); }, act(a, sec, o) { B.do(a, o); }, hit() { B.do('hit'); }, rest() { this.out = false; B.stop(); B.mood('calm'); }, free() { mark.delete(B.root); B_.free(B); } }); arrange();
  }
  function flag() { // the old flag: cloth on a gilded pole that hops about on its foot. The cloth never swings back through the pole
    const G_ = new THREE.Group(), pole = fuse([[tube(0.035, 0.035, 2.1, 8), '#d8a850', [0, 1.05, 0]], [box(1.12, 0.06, 0.06), '#d8a850', [0, 1.98, 0]], [new THREE.SphereGeometry(0.09, 10, 8), '#f4cf7a', [0, 2.16, 0]], [tube(0.2, 0.3, 0.12, 12), '#8d7f8f', [0, 0.06, 0]]]), g = new THREE.PlaneGeometry(1.04, 1.5, 8, 10), a = g.attributes.position, rest = Float32Array.from(a.array);
    const cloth = new THREE.Mesh(g, look.toon({ kind: 'cloth', map: flagPicture(), side: THREE.DoubleSide, alphaTest: 0.5, glow: 0.06 })), stick = new THREE.Mesh(pole, look.toon({ kind: 'metal', vertexColors: true })); for (const m of [cloth, stick]) { m.castShadow = true; m.receiveShadow = m === stick; G_.add(m); } root.add(G_); let blow = 0, t = 0, down = 0, want = 0;
    return { node: G_, put(x, y, z, yaw, dt) { t += dt; blow = calm(blow, 0, dt, 3); down = calm(down, want, dt, 3); G_.position.set(x - O.x, y - O.y, z - O.z); G_.rotation.set(-0.5 * down, yaw, 0.05 * sin(t * 1.3)); for (let i = 0; i < a.count; i++) { const u = rest[i * 3], v = 0.75 - rest[i * 3 + 1]; a.setXYZ(i, u * (1 - 0.12 * v * abs(u)), 1.97 - v * (1 - 0.1 * down), max(0.05 + 0.02 * v, 0.1 + sin(t * 2.3 + v * 2.6 + u * 1.7) * 0.055 * v + blow * v * v * 0.42 + sin(t * 9 + v * 5) * 0.05 * blow * v)); } a.needsUpdate = true; g.computeVertexNormals(); }, puff(v) { blow = v; }, droop(v) { want = v; }, free() { G_.removeFromParent(); g.dispose(); pole.dispose(); } };
  }
  function somebody(who, d, o = {}) { // a figure of folk.js, or the flag
    const flagged = d.kind === 'banner' ? flag() : null, a = flagged ? null : F.make(d.kind, { variant: d.variant || 0, size: d.size || 1 }), base = o.move || (d.kind === 'armour' ? 'guard' : d.kind === 'dragon' ? 'idle' : 'base'); a?.play(base); if (d.lit) a?.glow(d.lit); let hat = null;
    if (d.crown) { const g = fuse([[tube(0.19, 0.17, 0.09, 14), '#f4cf7a', [0, 0, 0]], ...Array.from({ length: 7 }, (_, i) => [new THREE.ConeGeometry(0.045, 0.16, 5), '#ffe09a', [sin(i / 7 * TAU) * 0.17, 0.11, cos(i / 7 * TAU) * 0.17]]), [new THREE.SphereGeometry(0.035, 8, 6), '#e0483e', [0, 0.02, 0.19]]]); hat = new THREE.Mesh(g, look.toon({ kind: 'metal', vertexColors: true })); hat.castShadow = true; root.add(hat); }
    return actor(who, {
      d, a, flag: flagged, h: d.h || (a?.height || 1.8), r: d.r || 0.4, up: d.up || 0,
      put(x, y, z, yaw, dt) { if (flagged) flagged.put(x, y, z, yaw, dt); else { a.set(x, y, z, yaw); a.fade(this.shown); const e = this.out ? null : me; if (e) a.look(...mid(e, 0.85)); else a.look(null); } if (hat) { const q = a.at('head'); hat.position.set(q.x - O.x, q.y - O.y - 0.15 * this.d.size, q.z - O.z); hat.rotation.set(0, yaw, 0); hat.scale.setScalar(0.86 * this.d.size * max(0.001, this.shown)); } },
      act(m, sec, q) { a?.play(m, { once: true, ...q }); }, hit() { if (flagged) flagged.puff(-1.1); else if (d.kind === 'lantern' || d.kind === 'imp') a.play('spin', { once: true, speed: 2 }); }, rest() { a?.play(base); }, free() { hat?.removeFromParent(); hat?.geometry.dispose(); flagged?.free(); a?.remove(); },
    });
  }

  // ---- where everybody stands: lying and on a screen from left to right, upright from below to above
  const all = () => [me, pal, ...foes, host].filter(Boolean);
  const WIDE = { me: [-2.25, 0.35], pal: [-1.0, 1.15], one: [[1.95, -0.45]], two: [[1.35, -0.8], [2.75, 0.2]], three: [[1.0, -0.9], [2.2, 0.35], [3.2, -0.8]], host: [1.45, -1.0] }, TALL = { me: [-0.72, 1.45], pal: [0.82, 1.55], one: [[0.05, -1.15]], two: [[-0.82, -1.1], [0.9, -1.4]], three: [[-1.15, -1.3], [0, -2], [1.15, -1.4]], host: [0.35, -1.5] };
  function arrange() {
    const H = tall ? TALL : WIDE, set = (a, q) => { if (a) { a.x = q[0]; a.z = q[1]; } }; const O_ = (tall && place?.tall) || place || H; set(me, O_.me || H.me); set(pal, O_.pal || H.pal); if (pal && tall) pal.x -= max(0, (pal.wide || pal.r) - 0.55) * 0.4; set(host, O_.host || H.host); foes.forEach((a, i) => set(a, H[['one', 'two', 'three'][min(3, foes.length) - 1]][i]));
    const c = foes.length ? { x: foes.reduce((s, a) => s + a.x, 0) / foes.length, z: foes.reduce((s, a) => s + a.z, 0) / foes.length } : host || (place?.hearth ? { x: place.hearth[0], z: place.hearth[2] } : { x: 0.6, z: -3 }), face = (a, b, k) => atan2((b.x - a.x) * 1, (b.z - a.z) + k); if (me) me.yaw = face(me, c, tall ? 0 : 1.5); if (pal) pal.yaw = face(pal, c, tall ? 0.2 : 1.9); for (const a of [...foes, host]) if (a) a.yaw = face(a, me, tall ? 1.2 : 2.6);
  }

  // ---- the camera: it stands still. From one side it looks for the place where everybody just fits in what the cards leave free
  const F_ = { top: 0, bottom: 0, left: 0, right: 0, own: false }, C = { p: new THREE.Vector3(), t: new THREE.Vector3(), d: 8, fov: 34, yaw: 0, pitch: 0.2 }, now = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 34 }, e3 = new THREE.Euler(0, 0, 0, 'YXZ'), q3 = new THREE.Quaternion();
  const size = () => { const e = renderer.domElement; return [e.clientWidth || innerWidth, e.clientHeight || innerHeight]; };
  function frameIt() {
    const [W, H] = size(), t = W < H * 0.85; if (t !== tall) { tall = t; arrange(); snap = true; } const own = F_.own, top = own ? F_.top : 52, bottom = own ? F_.bottom : tall ? 236 : H < 500 ? 112 : 230, x0 = (F_.left / W) * 2 - 1 + 0.05, x1 = 1 - (F_.right / W) * 2 - 0.05, y1 = 1 - ((top + 6) / H) * 2, y0 = min(y1 - 0.3, ((bottom + 4) / H) * 2 - 1);
    const fight = foes.length > 0, side = rooms.get(SAME[kind] || (ROOMS[kind] ? kind : 'battle'))?.userData.walls, pitch = C.pitch = tall ? 0.36 : 0.15, fov = C.fov = tall ? 42 : 32, tv = Math.tan(fov * PI / 360), th = tv * W / H, sp = sin(pitch), cp = cos(pitch), pts = []; // f: where it looks, r: right, u: up
    for (const a of all()) { const rr = (tall && a.wide || a.r) + 0.08, hi = a.h + (a.up || 0) + (typeof a.who === 'number' ? 0.62 : 0.2); for (const [dx, y] of [[-rr, 0], [rr, 0], [-rr, hi], [rr, hi]]) pts.push([a.x + dx, y, a.z]); } if (!fight && !tall) { const e = FIGHT[kind] ? 0.7 : 2.2; pts.push([place?.hearth ? 0.6 : e, 0, -1.2], [e, 2.2, -1.2]); } if (!fight && tall) pts.push([0, 2.3, -1.6]); if (place?.anvil) pts.push([place.anvil[0] - 0.6, 0, place.anvil[2]]); if (!pts.length) pts.push([0, 0, 0], [0, 2, 0]);
    for (let turn = 0; turn < 9; turn++) { // it never stands on the other side of a side wall: rather turned a little
      const yaw = C.yaw = (tall ? 0.16 : 0.05) - turn * 0.07, sy = sin(yaw), cy = cos(yaw), f = [-sy * cp, -sp, -cy * cp], r = [cy, 0, -sy], u = [-sy * sp, cp, -cy * sp];
      let tx = 0, ty = 1, tz = 0, d = 8; for (let n = 0; n < 24; n++) { let a0 = 9, a1 = -9, b0 = 9, b1 = -9; for (const q of pts) { const x = q[0] - tx, y = q[1] - ty, z = q[2] - tz, l = max(0.4, d + x * f[0] + y * f[1] + z * f[2]), a = (x * r[0] + y * r[1] + z * r[2]) / (l * th), b = (x * u[0] + y * u[1] + z * u[2]) / (l * tv); a0 = min(a0, a); a1 = max(a1, a); b0 = min(b0, b); b1 = max(b1, b); }
      const da = ((a0 + a1) - (x0 + x1)) / 2 * d * th, db = ((b0 + b1) - (y0 + y1)) / 2 * d * tv; tx += r[0] * da + u[0] * db; ty += r[1] * da + u[1] * db; tz += r[2] * da + u[2] * db; d = clamp(d * mix(1, max((a1 - a0) / (x1 - x0), (b1 - b0) / (y1 - y0)), 0.85), 2.6, 15); }
      C.p.set(O.x + tx - f[0] * d, max(O.y + 0.35, O.y + ty - f[1] * d), O.z + tz - f[2] * d); if (!side || !(tx - f[0] * d > side[1] - 0.45)) break;
    }
  }
  function lens(dt) {
    frameIt(); const k = snap ? 1 : 1 - exp(-dt * 5); snap = false; now.p.lerp(C.p, k); now.fov = mix(now.fov, C.fov, k); e3.set(-C.pitch, C.yaw, 0); q3.setFromEuler(e3); now.q.slerp(q3, k); bumpV += (-bump * 210 - bumpV * 17) * min(dt, 1 / 30); bump += bumpV * min(dt, 1 / 30);
    camera.position.copy(now.p); camera.position.y += bump + 0.012 * sin(real * 0.7); camera.quaternion.copy(now.q); if (abs(camera.fov - now.fov) > 1e-3) { camera.fov = now.fov; } camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); camera.layers.mask = MASK;
  }
  const px = (x, y, z) => { const [W, H] = size(); V.set(x, y, z).project(camera); return { x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, on: V.z < 1 && abs(V.x) < 1.1 && abs(V.y) < 1.1 }; };
  const nod = v => { if (w.cam?.shake !== false) bumpV -= v; };

  // ---- blows and other things that happen
  let flip = 1; const toward = (a, b, gap) => { const dx = b.x - a.x, dz = b.z - a.z, l = hypot(dx, dz) || 1, k = max(0, l - gap) / l; return [dx * k, dz * k, dx / l, dz / l]; };
  function cut(b, [c, c2, bit], big, dir) { // a brush stroke right through somebody
    const m = mid(b, 0.52), s = (0.75 + b.h * 0.28) * (big ? 1.3 : 1), f = flip = -flip, rx = cos(C.yaw), rz = -sin(C.yaw), zz = 0.5, pt = (x, y) => [m[0] + rx * x * s, m[1] + y * s, m[2] + rz * x * s + zz]; P.stroke(K.slash, pt(-0.95 * f, 0.72), pt(-0.2 * f, 0.62), pt(0.55 * f, 0.1), pt(0.95 * f, -0.72), { width: big ? 2.4 : 1.7, life: big ? 1.35 : 1.1, color: c, color2: c2 }); if (big) P.stroke(K.slash, pt(-0.8 * f, -0.5), pt(-0.1 * f, -0.1), pt(0.4 * f, 0.3), pt(0.85 * f, 0.8), { width: 1.7, life: 1.2, delay: 0.05, color: c2, color2: c });
    if (D[bit]) P.spray(D[bit], ...m, big ? 12 : 6, 1.7, 1.5, { spread: 0.25, scale: bit === 'flame' ? 0.8 : 1, color: bit === 'leaf' || bit === 'petal' ? null : c, vx: dir[0], vz: dir[1] });
  }
  function land(b, ev, l, dir, again = false) { // it arrives: light, a push, a nod of the lens, and the clock holds its breath
    const m = mid(b, 0.52), x = m[0] - dir[0] * b.r * 0.6, y = m[1], z = m[2] - dir[1] * b.r * 0.6 + 0.12, k = clamp(0.72 + b.h * 0.22, 0.7, 1.35), big = !!ev.big, none = !(ev.n > 0), q = { vol: big ? 0.95 : 0.7, pan: pan(b), pitch: big ? 0.85 : 0.96 + Math.random() * 0.12 };
    if (ev.blocked || none) { P.dot(D.ring, x, y, z, 0, 0, 0, 0.8 * k, 0, '#cfe9ff'); P.spray(D.shard, x, y, z, 7, 1.9, 2, { color: '#eef6ff', scale: 0.7 }); snd('sword', { ...q, vol: 0.55, pitch: 1.2 }); }
    if (none) { b.kvx += dir[0] * 1.4; b.kvz += dir[1] * 1.4; still = 0.03; nod(0.12); return; }
    P.dot(D.star, x, y, z, 0, 0, 0, (big ? 1.25 : 0.8) * k, 0, '#fffbe8'); P.dot(D.star, x, y, z, 0, 0, 0, (big ? 1.8 : 1.15) * k, 0.03, l[0]); P.dot(D.glow, x, y, z, 0, 0, 0, (big ? 1.7 : 1.05) * k, 0, l[0]); P.dot(D.ring, x, y, z, 0, 0, 0, (big ? 1.05 : 0.6) * k, 0, l[1]); P.spray(D.spark, x, y, z, big ? 18 : 10, big ? 3.6 : 2.5, 2.4, { color: l[1], vx: dir[0] * 2, vz: dir[1] * 2 }); { const g = at(b); P.spray(D.puff, g.x, g.y + 0.06, g.z, big ? 7 : 4, 1.1, 0.5, { scale: 0.6, color: '#efe0c8' }); if (big) P.dot(D.wave, g.x, g.y + 0.05, g.z, 0, 0, 0, 1.1, 0.02, l[1]); }
    b.kvx += dir[0] * (big ? 7 : 4.4); b.kvz += dir[1] * (big ? 7 : 4.4); b.hit(); still = big ? 0.1 : again ? 0.025 : 0.05; nod(big ? 0.75 : again ? 0.2 : 0.36); say('hit', q); if (b.d?.kind === 'armour') snd('armour_shake', { vol: 0.5, pan: q.pan, pitch: 1.1 }); X.input?.tick?.(big ? 24 : 12); if (b === me && X.audio?.grunt) X.audio.grunt('ouch', { vol: 0.5 });
  }
  function fly(a, b, l, sec, scale = 1) { // something that is thrown: a ball of light with a tail
    const p = mid(a, a === me ? 0.72 : 0.6), q = mid(b, 0.52), vx = (q[0] - p[0]) / sec, vy = (q[1] - p[1]) / sec, vz = (q[2] - p[2]) / sec; tween(null, sec, k => { const x = mix(p[0], q[0], k), y = mix(p[1], q[1], k) + sin(k * PI) * 0.35, z = mix(p[2], q[2], k); P.dot(D.glow, x, y, z, 0, 0, 0, 0.42 * scale, 0, l[0]); P.dot(D.glow, x, y, z, 0, 0, 0, 0.22 * scale, 0, l[1]); if (Math.random() < 0.6) P.dot(D[l[2]] || D.twinkle, x + R(0.08), y + R(0.08), z, vx * 0.1, vy * 0.1 + 0.3, vz * 0.1, 0.55 * scale, 0, l[2] === 'petal' ? null : l[0]); });
  }
  const home = (a, sec = 0.3) => { const x = a.ox, z = a.oz, y = a.oy; tween(a, sec, k => { const e = 1 - smooth(k); a.ox = x * e; a.oz = z * e; a.oy = y * e + sin(k * PI) * 0.12; }); };
  async function lunge(a, b, l, ev, look_) { // there, a stroke, and back; the next blow may already begin while it walks back
    const d = toward(a, b, a.r + b.r + 0.42), x = a.ox, z = a.oz, near_ = hypot(d[0] - x, d[1] - z) < 0.5, T1 = near_ ? 0.13 : 0.24; if (a === me) a.act('gong', 0.62, 0.06); else if (a === pal) a.act('attack'); else if (a.flag) a.flag.puff(1.2); else a.act('strike', 0, { speed: 1.9 }); say(a === pal ? 'jump' : 'brush', { vol: 0.45, pan: pan(a), pitch: 1.1 }); await wait(a === me || a === pal ? 0.05 : 0.2);
    tween(a, T1, k => { const e = out(k); a.ox = mix(x, d[0], e); a.oz = mix(z, d[1], e); a.oy = near_ ? 0 : sin(k * PI) * 0.3; }); await wait(T1 * 0.86); if (!on) return; ev.hit?.(); const n = min(5, ev.times || 1); for (let i = 0; i < n; i++) { if (i) { await wait(0.13); if (!on) return; } cut(b, l, ev.big, [d[2], d[3]]); land(b, ev, l, [d[2], d[3]], i > 0); } const id = a.go = (a.go || 0) + 1; later(0.2, () => { if (a.go === id) home(a); }); await wait(0.2);
  }
  async function shoot(a, b, l, ev) {
    const d = toward(a, b, 1); if (a === me) a.act('wave', 0.6, 0.06); else if (a === pal) a.act('special'); else a.act(a.d.kind === 'dragon' ? 'roar' : a.d.kind === 'butler' ? 'point' : 'boo', 0, { speed: 1.8 }); const m = mid(a, 0.7); P.spray(D.gather, ...m, 8, 0.6, 0.3, { spread: 0.5, color: l[0] }); if (a.d && a.d.kind !== 'dragon' && a.d.kind !== 'butler') snd('boo', { vol: 0.3, pan: pan(a), pitch: 1.3 }); say('power', { vol: 0.28, pan: pan(a), pitch: 1.2 }); a.kvx -= d[2] * 1.2; a.kvz -= d[3] * 1.2; await wait(0.16);
    say('glide', { vol: 0.35, pan: pan(b) }); fly(a, b, l, 0.26, ev.big ? 1.7 : 1.1); await wait(0.25); if (!on) return; if (l[2] === 'flame') { const q = mid(b, 0.3); P.spray(D.flame, ...q, ev.big ? 16 : 9, 0.9, 1.8, { spread: 0.25, scale: ev.big ? 1.3 : 0.9 }); say('swish', {}); } ev.hit?.(); land(b, ev, l, [d[2], d[3]]); for (let i = 1; i < min(5, ev.times || 1); i++) { fly(a, b, l, 0.13, 0.8); await wait(0.13); if (!on) return; land(b, ev, l, [d[2], d[3]], true); } await wait(0.2);
  }
  const ACT = { // { k: name, .. }
    hit(e) { const a = get(e.by), b = get(e.to); if (!b) return; if (!a || a === b) { e.hit?.(); land(b, e, LOOK[e.look] || LOOK.bolt, [0, 0.2]); return wait(0.2); } const l = a.d ? [a.d.c, a.d.c2, a.d.fire ? 'flame' : 'spark'] : LOOK[e.look] || (a === pal ? LOOK.beast : LOOK.slash), far = a.d ? a.d.far : e.look === 'fire' || e.look === 'bolt'; return far ? shoot(a, b, l, e) : lunge(a, b, l, e); },
    async block(e) { const a = get(e.who); if (!a) return; const m = mid(a, 0.5), g = at(a), s = 0.7 + a.h * 0.3; P.dot(D.ring, m[0], m[1], m[2] + 0.3, 0, 0, 0, 0.75 * s, 0, '#bfe4ff'); P.dot(D.glow, ...m, 0, 0, 0, 1.1 * s, 0, '#a8d4ff'); P.dot(D.wave, g.x, g.y + 0.05, g.z, 0, 0, 0, 0.7 * s, 0, '#dff2ff'); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; P.dot(D.shard, m[0] + cos(q) * 0.55 * s, m[1] + sin(q) * 0.6 * s, m[2] + 0.25, -cos(q) * 0.5, 0.9 - sin(q) * 0.5, 0, 0.75, 0, '#e4f3ff'); } if (a.a) a.act(a.d?.kind === 'armour' ? 'salute' : 'bow', 0, { speed: 1.6 }); else if (a === me) a.act('reach', 0.4); snd('sword', { vol: 0.35, pitch: 1.5, pan: pan(a) }); say('lantern', { vol: 0.35, pitch: 1.25, pan: pan(a) }); await wait(0.3); },
    async heal(e) { const a = get(e.who); if (!a) return; const m = mid(a, 0.3); P.spray(D.petal, m[0], m[1] + 0.9, m[2], 7, 0.7, 0.6, { spread: 0.3 }); for (let i = 0; i < 9; i++) P.dot(D.rise, m[0], m[1] - 0.2, m[2], 0.45, 0.7, 1.1, 1.2, i * 0.04, '#b8f2a0'); P.dot(D.glow, m[0], m[1] + 0.3, m[2], 0, 0, 0, 1.3, 0, '#c8f0a8'); if (a === pal) a.act('happy'); say('gem', { vol: 0.4, pan: pan(a) }); await wait(0.32); },
    async burn(e) { const a = get(e.who); if (!a) return; const m = mid(a, 0.25); P.spray(D.flame, ...m, 9, 0.6, 1.5, { spread: 0.3, scale: 0.9 }); P.dot(D.glow, m[0], m[1] + 0.3, m[2], 0, 0, 0, 1.1, 0, '#ff9a4a'); if (e.hurt) { a.hit(); a.kvz += 1.2; } say('power', { vol: 0.25, pitch: 1.4, pan: pan(a) }); await wait(0.26); },
    async power(e) { const a = get(e.who); if (!a) return; const m = mid(a, 0.35), g = at(a); P.dot(D.wave, g.x, g.y + 0.05, g.z, 0, 0, 0, 0.9, 0, '#ffcf6a'); for (let i = 0; i < 12; i++) P.dot(D.rise, m[0], m[1] - 0.4, m[2], 0.5, 0.9, 1.5, 1.4, i * 0.03, '#ffc04a'); P.dot(D.glow, m[0], m[1] + 0.2, m[2], 0, 0, 0, 1.4, 0, '#ffb84a'); if (a === me) a.act('cheer', 0.5); else if (a === pal) a.act('happy'); say('power', { vol: 0.5, pan: pan(a) }); await wait(0.34); },
    async mirror(e) { const a = get(e.who || 'me'); if (!a) return; const m = mid(a, 0.5); for (let i = 0; i < 3; i++) P.dot(D.ring, m[0], m[1], m[2] + 0.35, 0, 0, 0, 0.6 + i * 0.25, i * 0.07, ['#e6dcff', '#bfe4ff', '#ffffff'][i]); P.spray(D.twinkle, ...m, 10, 1, 1, { spread: 0.5, color: '#efe8ff' }); say('gem', { vol: 0.45, pitch: 1.3 }); await wait(0.34); },
    async echo(e) { const a = me; if (!a) return; const m = mid(a, 0.95); if (e.on) { P.spray(D.gather, ...m, 12, 0.7, 0.3, { spread: 0.7, color: '#a9d6fb' }); P.dot(D.glow, ...m, 0, 0, 0, 0.9, 0.1, '#a9d6fb'); say('ring', { vol: 0.3 }); say('lantern', { vol: 0.35, pitch: 0.9 }); } else { P.dot(D.ring, ...m, 0, 0, 0, 1.2, 0, '#cfe9ff'); P.dot(D.ring, ...m, 0, 0, 0, 0.8, 0.08, '#a9d6fb'); P.spray(D.twinkle, ...m, 12, 1.6, 1, { color: '#cfe9ff' }); say('gem', { vol: 0.5, pitch: 0.8 }); } await wait(0.28); },
    async draw() { say('rustle', { vol: 0.25 }); }, async evolve() { return ACT.power({ who: 'friend' }); },
    async phase(e) { const a = get(e.who); if (!a) return; a.out = false; a.shown = 1; a.oy = 0; a.act('wake', 0, { speed: 1.3 }); const m = mid(a, 0.5), g = at(a); L.flick = 0.7; tween('lamps', 1.4, k => { L.flick = 0.7 * (1 - k); }); snd('growl', { vol: 0.35, pitch: 1.2 }); say('gong', { vol: 0.4 }); for (let i = 0; i < 3; i++) P.dot(D.wave, g.x, g.y + 0.05, g.z, 0, 0, 0, 1 + i * 0.4, i * 0.12, '#ff9a5a'); for (let i = 0; i < 18; i++) P.dot(D.rise, m[0], m[1] - 0.6, m[2], 0.7, 1, 1.6, 1.6, i * 0.04, '#ff9a4a'); nod(0.6); await wait(1.0); a.a?.glow(1.6); },
    async out(e) { // tired: nobody dies here
      const a = get(e.who); if (!a || a.out) return; a.out = true; const g = at(a); if (chosen === e.who) aim(null);
      if (a === me) { a.act('sit', 0, 0.3); return wait(0.6); } if (a === pal) { a.act('faint'); return wait(0.6); }
      const go = (after_, sec) => tween('fade' + e.who, after_ + sec, k => { a.shown = 1 - smooth(clamp((k * (after_ + sec) - after_) / sec)); }); P.spray(D.puff, g.x, g.y + 0.5, g.z, 8, 1.2, 0.8, { scale: 0.9, color: '#f4ead8' });
      if (a.flag) { a.flag.droop(1); snd('flag', { vol: 0.4 }); say('rustle', { vol: 0.6 }); tween('fade' + e.who, 0.9, k => { a.flag.node.scale.setScalar(max(0.001, 1 - into(clamp(k * 1.6 - 0.6)))); }); } else if (a.d.kind === 'armour') { a.act('fall'); snd('armour', { vol: 0.8, pan: pan(a) }); later(0.6, () => { P.spray(D.puff, g.x, g.y + 0.1, g.z, 10, 1.5, 0.5, { color: '#efe0c8' }); nod(0.4); }); if (!a.d.crown || e.last) go(1.1, 0.7); } else if (a.d.kind === 'dragon') { a.a.play('sleep'); a.a.mood?.('shut'); P.spray(D.twinkle, g.x, g.y + 0.8, g.z, 8, 0.6, 0.6); } else { a.act('spin', 0, { speed: 1.6 }); snd('ghost', { vol: 0.4, pitch: 1.3 }); P.spray(D.twinkle, ...mid(a), 12, 1.3, 1.2, { color: a.d.c2 }); go(0.25, 0.45); }
      await wait(a.d.kind === 'armour' ? 0.8 : 0.5);
    },
    async win() { me?.act('cheer', 1.6); if (pal && !pal.out) { pal.B.mood('happy'); pal.act('happy'); } for (const a of [me, pal]) if (a) { const m = mid(a, 1.1); P.spray(D.petal, ...m, 12, 1.1, 1.6, { spread: 0.4 }); P.spray(D.twinkle, ...m, 8, 1.3, 1.2, { spread: 0.4 }); } say('perfect', { vol: 0.6 }); await wait(0.9); },
    async lose() { if (me && !me.out) me.act('sit', 0, 0.35); if (pal) { pal.act('sit'); pal.B.mood('worried'); } say('ui_back', { vol: 0.4 }); await wait(0.9); },
    async bow(e) { const a = get(e.who ?? 0); a?.act(a.d?.kind === 'armour' ? 'salute' : 'bow'); await wait(0.7); }, async cheer() { me?.act('cheer', 1.2); pal?.act('happy'); await wait(0.5); }, async sit() { me?.act('sit', 0, 0.3); pal?.act('sit'); await wait(0.3); }, async stand() { me?.rest(); pal?.rest(); },
    async forge() { host?.act(host.a?.kind === 'knight' ? 'stumble' : 'point', 0, { speed: 1.6 }); await wait(0.15); for (let i = 0; i < 3; i++) { const q = place?.anvil || [0, 1.2, -1]; P.spray(D.spark, O.x + q[0], O.y + q[1], O.z + q[2], 14, 2.2, 3, { color: '#ffd27a' }); P.dot(D.star, O.x + q[0], O.y + q[1], O.z + q[2], 0, 0, 0, 0.7, 0, '#fff0b8'); snd('sword', { vol: 0.5, pitch: 1.3 + i * 0.12 }); nod(0.2); await wait(0.22); } },
  };
  async function show(e) { if (!on || !e || !ACT[e.k]) return; busy++; try { await ACT[e.k](e); } catch (q) { console.warn('cards: stage', e.k, q); } finally { busy--; } } let busy = 0;

  // ---- the rooms, and who is in them
  function room(k) {
    const id = SAME[k] || (ROOMS[k] ? k : 'battle'), r = ROOMS[id]; kind = k; if (place === r) { if (!FIGHT[id]) foes_([]); hosts(id); arrange(); music(id); return; } place = r; for (const g of rooms.values()) g.visible = false; let g = rooms.get(id);
    if (!g) { g = X.pieces.has(r.p) ? hollow(X.pieces.make(r.p), r) : new THREE.Group(); rooms.set(id, g); root.add(g); } g.visible = true; light(r); foes_([]); hosts(id); me?.rest(); pal?.rest(); for (const a of [me, pal]) if (a) { a.ox = a.oy = a.oz = a.kx = a.kz = a.kvx = a.kvz = 0; } layers(); arrange(); snap = true; music(id);
  }
  function hosts(id) { const h = HOST[id], key = h ? id : ''; if ((host?.key || '') === key) return; host?.free(); host = null; if (h && F) { host = somebody('host', { kind: h[0], variant: h[1].variant, size: 1, c: '#ffe0a0', c2: '#ffffff', up: { imp: 0.3, butler: 0.1 }[h[0]] }, h[1]); host.key = id; layers(); } }
  const music = id => X.audio?.music?.(FIGHT[id] ? 'battle' : null);
  function foes_(l) { for (const a of foes) a.free(); aim(null); if (F?.group) (F.group.userData ||= {}).first = !!l?.length; root.userData.first = !l?.length; /* in a fight their paint is made ready before that of the room */ foes = (l || []).slice(0, 3).map((q, i) => { const d = FOES[q.id] || FOES.armour, a = somebody(i, d); a.shown = 0; a.id = q.id; if (q.out || q.hp === 0) a.out = true; else { tween('fade' + i, 0.45, k => { a.shown = k; a.oy = (1 - out(k)) * (d.far ? 0.5 : 0); }); if (d.kind === 'armour') a.act('wake', 0, { speed: 2.2 }); } if (q.risen) a.a?.glow(1.6); return a; }); if (foes.length) { host?.free(); host = null; } layers(); arrange(); }
  function aim(i) { chosen = i === undefined ? null : i; ring.visible = chosen !== null && !!foes[chosen] && !foes[chosen].out; }

  // ---- every picture
  let puffT = 0; function update(dt) {
    if (!on) return; real += dt; const step = still > 0 ? dt * 0.06 : dt * (quick ? FAST : 1); still = max(0, still - dt); T += step; clock(); if (!on) return; let n = 0; const h = min(step, 1 / 30);
    for (const a of all()) { a.kvx += (-a.kx * 95 - a.kvx * 13) * h; a.kvz += (-a.kz * 95 - a.kvz * 13) * h; a.kx += a.kvx * h; a.kz += a.kvz * h; const q = at(a); a.put(q.x, q.y, q.z, a.yaw + a.turn, step); if (n < 6 && !(a.B && look.isWaiting?.(a.B.root))) { const s = a.r * 2.9 * max(0.001, a.shown) * (1 - 0.3 * clamp(a.oy)); spots.setMatrixAt(n++, M4.makeScale(s, 1, s).setPosition(q.x - O.x, 0.02 + n * 0.001, q.z - O.z)); } }
    spots.count = n; spots.instanceMatrix.needsUpdate = true; if (ring.visible) { const a = foes[chosen]; if (!a || a.out) ring.visible = false; else { const s = a.r * 3.1 * (1 + 0.04 * sin(real * 4)); ring.position.set(a.x, 0.035, a.z); ring.scale.set(s, 1, s); ring.rotation.y = real * 0.5; } }
    if (place?.hearth) { const q = place.hearth; puffT -= dt; for (let n = 0; puffT < 0 && n < 6; n++) { puffT += 0.045; const u = R(0.62), front = Math.random() < 0.4; P.dot(D.flame, O.x + q[0] + u, O.y + q[1] - (front ? 0.36 : 0.12), O.z + q[2] + (front ? 0.45 : -0.3) + R(0.08), -u * 0.5, (front ? 0.55 : 1.5) - abs(u) * 0.6, 0, front ? 1 : 1.9, n * 0.045); // before the pot low, behind it high. More at once when the pictures come slowly
      if (Math.random() < 0.16) P.dot(D.mote, O.x + q[0] + R(0.5), O.y + q[1] + 0.4, O.z + q[2] + 0.3, R(0.3), 0.9, 0.3, 1); if (Math.random() < 0.1) P.dot(D.glow, O.x + q[0], O.y + q[1] - 0.1, O.z + q[2] + 0.5, 0, 0, 0, 1.5, 0, '#ff9a4a'); } }
    F?.update(step); layers(); lens(dt); P.update(still > 0 ? dt * 0.35 : step);
  }

  // ---- in and out
  const S0 = {}, fadeTo = (v, ms) => { if (!veil) { veil = ui.layer('cc-veil'); veil.style.cssText = 'position:absolute;inset:0;background:#1d1216;opacity:0;pointer-events:none;z-index:1'; veil.getBoundingClientRect(); } veil.style.transition = `opacity ${ms}ms`; veil.style.opacity = v; };
  async function enter() { // everything is got ready while you still look at the door; then one short blink
    const t0 = performance.now(); scene.add(root); layers(); me = self(); const q = await createFolk({ w, kinds: ['armour', 'knight', 'lantern', 'imp', 'butler', 'dragon'] }); if (gone) return q.dispose(); F = q; mark.add(F.group); for (const o of P.group || []) mark.add(o); layers(); light(ROOMS.library);
    for (const o of [root, me.c.root]) o.updateMatrixWorld(true); const seen = () => { let ok = me.c.model?.children?.length || me.c.near?.length; me.c.root.traverse(o => { if (o.isMesh && o.visible && o.layers.mask === 0) ok = false; }); return ok; }; while (!gone && !seen() && performance.now() - t0 < 1800) { layers(); await new Promise(r => setTimeout(r, 30)); } if (gone) return;
    fadeTo(1, 130); await new Promise(r => setTimeout(r, 140)); if (gone) return; begin(); fadeTo(0, 320); setTimeout(() => { veil?.remove(); veil = null; }, 420);
  }
  function begin() {
    S0.p = camera.position.clone(); S0.q = camera.quaternion.clone(); S0.fov = camera.fov; S0.near = camera.near; S0.mask = camera.layers.mask; S0.sun = look.sun.layers.mask; S0.hemi = look.hemi.layers.mask; before = scene.onBeforeRender; after = scene.onAfterRender; scene.onBeforeRender = shine; scene.onAfterRender = dim; look.sun.layers.enable(LAYER); look.hemi.layers.enable(LAYER); on = true; { const f = flag(); f.node.visible = false; made.push({ dispose: f.free }); } /* unseen: so its paint is ready when it comes */ room('class'); X.sound?.quiet?.(true); stop_ = ui.each(update);
    S0.faces = X.faces; if (S0.faces?.pump) { const f = S0.pump = S0.faces.pump; S0.faces.pump = function (...a) { camera.layers.mask = S0.mask; try { return f.apply(this, a); } finally { if (on) camera.layers.mask = MASK; } }; } // the round portraits are painted in the world outside, with this same camera
  }
  function leave() {
    if (gone) return; gone = true; const was = on; on = false; asked++; stop_?.(); veil?.remove(); veil = null; for (const r of [...waits]) r(); waits.clear(); jobs = []; tweens = [];
    if (was) { if (S0.pump) S0.faces.pump = S0.pump; if (lit) dim(renderer, scene, camera); scene.onBeforeRender = before; scene.onAfterRender = after; look.sun.layers.mask = S0.sun; look.hemi.layers.mask = S0.hemi; camera.layers.mask = S0.mask; camera.position.copy(S0.p); camera.quaternion.copy(S0.q); camera.fov = S0.fov; camera.near = S0.near; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); X.sound?.quiet?.(false); X.audio?.music?.(null); }
    for (const a of all()) a.free?.(); me = pal = host = null; foes = []; F?.dispose(); F = null; P.clear(); for (const o of P.group || []) o.layers.mask = 1; P.dispose(); root.removeFromParent(); for (const o of made) o.dispose?.(); for (const g of rooms.values()) g.userData.free?.(); rooms.clear(); mark.clear(); for (const m of [hall_?.map, hall_, flagMap]) m?.dispose();
  }
  return {
    enter, leave, room, friend, foes: foes_, show, aim, layers: MASK, fast(v = true) { quick = !!v; }, get busy() { return busy > 0; }, get kind() { return kind; }, get tall() { return tall; }, get actors() { return { me, pal, foes, host }; }, get lens() { return C; },
    free(o = {}) { Object.assign(F_, { top: 0, bottom: 0, left: 0, right: 0 }, o, { own: true }); },
    at(who, part = 'head') { const a = get(who); if (!a) return { x: 0, y: 0, on: false }; const q = at(a), y = q.y + (part === 'foot' ? 0 : (part === 'mid' ? 0.55 : 1.04) * a.h + (a.up || 0)); return px(q.x, y, q.z); },
    pick(x, y) { let best = null, far = 1e9; foes.forEach((a, i) => { if (a.out) return; const f = px(O.x + a.x, O.y, O.z + a.z), h = px(O.x + a.x, O.y + a.h + (a.up || 0), O.z + a.z), hw = max(34, (f.y - h.y) * a.r / a.h * 1.25 + 14); if (x > f.x - hw && x < f.x + hw && y > h.y - 40 && y < f.y + 22) { const d = abs(x - f.x); if (d < far) { far = d; best = i; } } }); return best; },
  };
}
