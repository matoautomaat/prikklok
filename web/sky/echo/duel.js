// ECHO ISLES: the turn-based fight as you see it, in the field where you met. No other screen and no hurry: the two creatures take
// their places on a round of about seven metres, you stand behind yours, and the camera looks over its shoulder. rules/field.js
// decides everything; this file shows what it says, one event after the other, and gives your choice back.
//
//   const duel = createDuel({ w, C, beasts, ui, audio, t, root, p, X, me, faces, pack, wild })
//   duel.meet({ wild } | { trainer, x, y, z } | { giant, x, y, z, yaw, B }) -> Promise<result | null>   from the button to the last line: asks the server, plays it, tells the server
//   duel.meet({ guard, ring: { x, y, z, a } })   somebody who stands guard in a land (rules/guards.js): between walls the place says where the round is
//       and which way you look (a, the direction from yours to his), because there is only one good place
//   duel.play({ seed, mine, theirs, kind, skill, foe, at, catching, bag }) -> Promise<{ choices, result, F } | null>
//       mine, theirs, kind, skill, catching: as createField wants them. foe: { id, B, x, y, z } the wild one that stands there already;
//       at: { x, y, z } the middle of the round at a trainer. bag: { paper: 3, ... } your lanterns; odds(kind, F): how good one would be, in words
//       again(kind) -> { ok, sways }: one lantern for a wild one that has had enough
//       says: { name, before, after, lost } what a trainer says
//       settle(choices, result) -> what the server made of it ({ xp, learned }), shown under the last picture
//   duel.update(dt, now, L)   once a picture, instead of cam.follow; L: { lookX, lookY } what your thumb turned
//   duel.steer(stick) -> { x, z }   you may walk round while they fight: where your feet go, in the world
//   duel.pace                 the time of the creatures goes this much faster or slower (a short stop at a blow)
//   duel.pick(choice)         what a button does; duel.stop() everything gone at once
//
// Who does what: paint.js draws light, drops, leaves and brush strokes, signs.js has the twelve signature moves, duel_ui.js is
// everything on the glass. Here: the places, the clock, the camera, the other moves by their `look`, blows, lanterns and the end.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { floorAt } from '../sim.js';
import { clear, heading } from '../camera.js';
import { lensAt } from '../lens.js';
import { BY_ID, FAMILIES } from './rules/species.js';
import { createField, STATUSES } from './rules/field.js';
import { MOVES } from './rules/moves.js';
import { ELDER, LANTERNS, catchChance, catchingOf, oddsIn } from './rules/catch.js';
import { LOST, TRAINER } from './rules/temples.js';
import { GIANT } from './rules/giants.js';
import { GUARD, GUARD_LOST } from './rules/guards.js';
import { paintOf } from './paint.js';
import { createSigns } from './signs.js';
import { createDuelUi } from './duel_ui.js';
import { WAITS, createGiantShow } from './giant_duel.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, R = (a = 1) => (Math.random() * 2 - 1) * a;
const wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const smooth = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3, into = k => k * k * k, back = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, EASE = { smooth, out, into, line: k => k };
const LAND = { quick: 0.66, normal: 0.92, strong: 1.24 }, FAST = 2.4; // seconds until a blow lands; how much faster after a tap
const BLOW = { hit: 1, miss: 1 }, NEXT = { move: 1, turn: 1, row: 1, end: 1, change: 1, lantern: 1, skip: 1 }; // what lands, and what no longer belongs to a move
// how a family looks: its small shapes, its brush, its colours
const FAM = {
  ember: { dot: 'flame', bit: 'spark', brush: 'fire', c: '#ff8a38', c2: '#ffe28a', dust: '#ffd9b0' },
  bloom: { dot: 'leaf', bit: 'petal', brush: 'slash', c: '#8fd45a', c2: '#f7ffdc', dust: '#e2efbe' },
  stone: { dot: 'shard', bit: 'twinkle', brush: 'slash', c: '#b592f2', c2: '#f3e6ff', dust: '#e2d8f2' },
  storm: { dot: 'twinkle', bit: 'spark', brush: 'wind', c: '#ffdf6b', c2: '#fffbe0', dust: '#fff3cc' },
  tide: { dot: 'drop', bit: 'drop', brush: 'silk', c: '#62bdf0', c2: '#f4fbff', dust: '#d6eefb' },
  dusk: { dot: 'blot', bit: 'twinkle', brush: 'ink', c: '#6a72e0', c2: '#c9ccff', dust: '#cfd0ee' },
};
// the four lanterns: paper (or glass), rim, and the light in it
const LAMPS = { paper: ['#ffe9bd', '#c4553c', '#ffcf7a'], jade: ['#bff0d2', '#2f7d6b', '#a6f5c9'], gold: ['#ffe08a', '#a8742c', '#ffe6a0'], sky: ['#cfe3ff', '#4a4fa8', '#c9dcff'] };

export function createDuel(o) {
  const { w, C = null, beasts, t, p = null, X = null, faces = null, root = null, me = p } = o, scene = w.scene, look = w.look, view = o.cam || w.cam || null;
  const P = paintOf(scene, look), D = P.dots, K = P.strokes, signs = createSigns({ w, P }), say = (n, q) => o.audio?.play?.(n, q), pack = () => o.pack?.() || null;
  let on = false, phase = '', F = null, T = 0, run = 0, queue = [], tweens = [], list = [], site = null, done = null, answer = null, hud = null, fast = false, still = 0, slow = 1, speed = 1, lamp = null, bag = null;

  // ------------------------------------------------------------ time: one clock, so it can stop at a blow, slow down and go faster
  const later = (sec, fn) => { queue.push({ at: T + sec, fn, run }); }, tween = (sec, fn, end) => { tweens.push({ at: T, sec: Math.max(0.001, sec), fn, end, run }); }, wait = sec => new Promise(r => later(sec, r));
  function clock() {
    for (let i = 0; i < queue.length; i++) if (queue[i].at <= T) { const q = queue[i]; queue.splice(i--, 1); if (q.run === run) q.fn(); if (!on) return; }
    for (let i = 0; i < tweens.length; i++) { const q = tweens[i], k = Math.min(1, (T - q.at) / q.sec); q.fn(k); if (k >= 1) { tweens.splice(tweens.indexOf(q), 1); i--; q.end?.(); } if (!on) return; }
  }

  // ------------------------------------------------------------ the place: flat, open, and rather the way you came
  const ground = (x, z, y) => { if (!C?.near) return y; const g = floorAt(C, x, z, y + 1.6, 0); return g > y - 3 ? g : y; };
  const BULK = { shroom_s: 0.5, shroom_m: 1.3, tree: 0.9, elder: 2.4, rock: 1.3, bush: 1.1, reeds: 0.8, spire: 1.6, gem_m: 0.8, gem_l: 1.3, moongate: 3, pavilion: 4, bamboo: 1.4, root: 3, kiln: 1.8, inkgate: 2.5, jars: 0.9, nest: 0.8, gem_s: 0.7, windvane: 0.8, campfire: 1 }, bulky = [];
  for (const d of C?.decor || []) { const n = d.name || '', b = BULK[n] ?? BULK[n.split('_')[0]]; if (b) bulky.push([d.x, d.z, b * (d.s || 1)]); }
  for (const q of C?.lanterns || []) bulky.push([q.x, q.z, 0.5]); // the lamp posts along the way
  for (const q of C?.temples || []) bulky.push([q.x, q.z, 2.7]); // the temples, with their roofs
  for (const q of C?.wonders || []) { // the sleeping giant, the singing stones, the bells along the way: not in the picture either
    if (q.kind === 'sleeper') bulky.push([q.x, q.z, q.r]); for (const c of q.stones || []) bulky.push([c[0], c[2], 1]); for (const l of q.routes || []) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.4); for (let j = 0; j <= n; j++) bulky.push([mix(a[0], b[0], j / n), mix(a[2], b[2], j / n), 0.35]); }
  }
  // how high the land lies in the way of the lens there (a terrace, the edge of a hill), -Infinity when the air is free
  const hill = (x, y, z) => { let t = -Infinity; for (const s of C?.near?.(x, z) || []) if (s.kind === 'land' && !s.storey && !s.gone && s.sd(x, z) < 0.4) { const h = s.top(x, z); if (h > y - 0.45 && h - s.h < y + 0.4) t = Math.max(t, h); } return t; };
  // S: the middle, u from yours to the other, v to the back. The eye stands behind yours, a little to the right
  async function findSite(q, from, gap, big, far = [0, 1.4, 2.8, 4.6]) { // at most 8 ms in one picture
    if (q.a !== undefined) { const ux = Math.sin(q.a), uz = Math.cos(q.a); return { x: q.x, y: ground(q.x, q.z, q.y), z: q.z, ux, uz, vx: -uz, vz: ux, k: 1, stone: null, gap, a: q.a, cost: 0, inside: true }; } // the place has said it already
    let t0 = performance.now(); const my = run;
    let best = null; const sun = look?.U?.sunDir?.value, way = Math.atan2(q.x - from.x, q.z - from.z);
    for (let i = 0; i < 20; i++) for (const go of far) {
      if (performance.now() - t0 > 8) { await new Promise(r => setTimeout(r)); t0 = performance.now(); if (my !== run) return best; }
      const a = way + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 20, ux = Math.sin(a), uz = Math.cos(a), k = q.mid ? go : gap / 2 + go, S = { x: q.x - ux * k, z: q.z - uz * k, y: q.y, ux, uz, vx: -uz, vz: ux, k: 1, stone: null, gap, a };
      let cost = Math.abs(wrap(a - way)) * 0.9 + go * 0.35; if (best && cost >= best.cost) continue; /* it only gets worse: saves nine tenths of the work */ S.y = ground(S.x, S.z, q.y); const eye = a + SKEW, ex = S.x - Math.sin(eye) * 7.5, ez = S.z - Math.cos(eye) * 7.5;
      if (C?.near) {
        for (let j = 0; j < 15; j++) { const r = j < 5 ? 0 : 1, l = j < 5 ? (j - 2) * gap / 4 : 0, b = r ? (j - 5) / 10 * TAU : 0, x = S.x + ux * l + Math.sin(b) * 3.4 * r, z = S.z + uz * l + Math.cos(b) * 3.4 * r, d = Math.abs(floorAt(C, x, z, S.y + 1.6, 0) - S.y); cost += d > 1.1 ? (r ? 2 : 14) : d * (r ? 0.5 : 2); for (const s of C.near(x, z)) if (s.kind !== 'land' && !s.gone && s.cy > S.y + 0.4 && s.cy - s.h < S.y + 1 && Math.hypot(s.cx - x, s.cz - z) < (s.r || Math.max(s.hx, s.hz)) + 0.5) cost += r ? 1.2 : 7; }
        const hx = S.x - ux * (gap / 2 + 0.25) + uz * 1.15 * SIDE, hz = S.z - uz * (gap / 2 + 0.25) - ux * 1.15 * SIDE; if (Math.abs(floorAt(C, hx, hz, S.y + 1.6, 0) - S.y) > 0.8 || clear(C, S.x, S.y + 1, S.z, hx, S.y + 1, hz) < 1) cost += 4; // room for yourself
        const bx = S.x + ux * gap / 2, bz = S.z + uz * gap / 2; cost += (1 - clear(C, S.x, S.y + 1, S.z, ex, S.y + 2.4, ez)) * 10 + (1 - clear(C, bx, S.y + 1, bz, ex, S.y + 2.4, ez)) * 8; if (C.deep?.(S.x, S.z, S.y) > 0) cost += 9; for (const f of [0.4, 0.6, 0.8, 1]) if (hill(mix(S.x, ex, f), S.y + 1 + f * 1.4, mix(S.z, ez, f)) > -1e8) cost += 5;
        for (const [x, z, b] of bulky) { const dx = x - S.x, dz = z - S.z; if (dx * dx + dz * dz > 120) continue; if (Math.hypot(dx, dz) < b + 2.6 + big) cost += 4; const u = clamp((dx * (ex - S.x) + dz * (ez - S.z)) / 56, 0, 1); if (Math.hypot(dx - (ex - S.x) * u, dz - (ez - S.z) * u) < b + 0.8) cost += 5; const w = clamp(((x - bx) * (ex - bx) + (z - bz) * (ez - bz)) / ((ex - bx) ** 2 + (ez - bz) ** 2), 0, 1); if (Math.hypot(x - bx - (ex - bx) * w, z - bz - (ez - bz) * w) < b + 0.5) cost += 4; }
      }
      if (sun) cost += Math.max(0, ux * sun.x + uz * sun.z) * 0.5; if (!best || cost < best.cost) best = { ...S, cost };
    }
    if (best.cost > 6 && far[0] === 0) { const b = await findSite(q, from, gap, big, [6.5, 8.5]); if (b.cost < best.cost) return b; } return best; // no good place here: a few steps further then
  }

  // ------------------------------------------------------------ who takes part
  // The rules have worked out a whole turn before anybody has seen it: who comes in looks as you last saw it
  const shown = new Map(), asShown = a => { const q = shown.get(a.side + ':' + a.f.i); if (q) { a.left = a.seen = q.left; a.status = q.status; a.u.shield = 0; } return a; };
  function actor(f, c, side) { // f: the fighter of the rules, c: the creature of the save
    const s = BY_ID[f.species], own = side ? null : pack()?.at?.(f.id), B = own || made(f), k = f.elder && !own ? ELDER.size : 1, fam = FAM[f.family];
    return { f, c, s, B, giant: GIANT[f.species] || null, open: false, own: !own, side, i: f.i, r: (B.r || 0.4) * k, h: (B.h || 0.7) * k, big: k, fam, color: FAMILIES[f.family].color, u: { shield: f.shield || 0, max: f.max }, x: 0, y: 0, z: 0, hx: 0, hy: 0, hz: 0, yaw: 0, want: 0, up: 0, kx: 0, kz: 0, kvx: 0, kvz: 0, tip: 0, spin: 0, mv: null, left: f.left ?? f.hp / f.max, seen: f.left ?? 1, out: false, status: f.status?.id || null, tick: 0, born: T };
  }
  function made(f) { let B = null; try { B = GIANT[f.species] ? show.body(f) : beasts.make(f.species, f.stage ? 1 : 0, { hue: f.hue || 'plain' }); } catch { /* a small light instead */ } B ||= ghost(f); scene.add(B.root); return B; }
  function ghost(f) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 12).translate(0, 0.35, 0), look.toon({ color: FAMILIES[f.family].color, glow: 0.4 })); g.add(m); return { root: g, r: 0.35, h: 0.7, ghost: true, place(x, y, z, a) { g.position.set(x, y, z); g.rotation.y = a; }, walk() {}, do(n, q) { q?.then && later(0.6, q.then); }, mood() {}, lookAt() {}, glow() {}, fade(k) { g.visible = k > 0.02; }, scale(k) { g.scale.setScalar(k); }, dispose() { m.geometry.dispose(); } }; }
  const call = (a, n, ...q) => { try { return a.B[n]?.(...q); } catch (e) { if (!call.told) { call.told = true; console.warn(e); } } }; // a creature that stumbles never stops the fight
  const act = (a, n, q) => call(a, 'do', n, q || {}), size = (a, k) => call(a, 'scale', k * a.big), by = (s, i) => list.find(a => a.side === s && a.i === i) || null, front = s => (F ? by(s, F.front[s]) : null);
  const whole = a => { a.B.root.visible = true; call(a, 'fade', 1); }; // it may have been half gone: just coming, or too near the camera
  const mid = (a, k = 0.55) => [a.x + a.kx, a.y + a.up + a.h * k, a.z + a.kz], pan = a => clamp(((a.x - site.x) * -Math.cos(V.yaw) + (a.z - site.z) * Math.sin(V.yaw)) / 4, -0.7, 0.7);
  function move(a, x, z, sec, { arc = 0, ease = 'smooth', run: feet = false, then = null, turn = true } = {}) {
    a.mv = { at: T, sec: Math.max(0.02, sec), x0: a.x, y0: a.y, z0: a.z, u0: a.up, x1: x, y1: a.sole ?? ground(x, z, a.hy || a.y), z1: z, arc, ease: EASE[ease] || smooth, feet, then }; if (turn && Math.hypot(x - a.x, z - a.z) > 0.2) a.want = Math.atan2(x - a.x, z - a.z);
  }
  const face = (a, x, z) => { if (Math.hypot(x - a.x, z - a.z) > 0.05) a.want = Math.atan2(x - a.x, z - a.z); }, ahead = a => { a.want = Math.atan2(site.ux * (a.side ? -1 : 1), site.uz * (a.side ? -1 : 1)); };
  const home = (a, sec = 0.42, arc = 0.35) => move(a, a.hx, a.hz, sec, { arc, turn: false, then: () => ahead(a) }), dust = (a, n = 4, k = 1) => P.spray(D.puff, a.x, a.y + 0.05, a.z, n, 0.8 * k, 0.45, { scale: (0.5 + a.r * 0.6) * k, color: a.fam.dust });
  function poseAll(dt, real) {
    for (const a of list) {
      const m = a.mv; let v = 0;
      if (m) { const k = Math.min(1, (T - m.at) / m.sec), e = m.ease(k), px = a.x, pz = a.z; a.x = mix(m.x0, m.x1, e); a.z = mix(m.z0, m.z1, e); a.y = m.feet ? a.sole ?? ground(a.x, a.z, a.y) : mix(m.y0, m.y1, e); a.up = mix(m.u0, 0, e) + m.arc * 4 * k * (1 - k); if (m.feet && dt > 0) v = Math.hypot(a.x - px, a.z - pz) / dt; if (k >= 1) { a.mv = null; a.up = 0; m.then?.(); } }
      if (dt > 0) { a.kvx += (-a.kx * 70 - a.kvx * 11) * dt; a.kvz += (-a.kz * 70 - a.kvz * 11) * dt; a.kx += a.kvx * dt; a.kz += a.kvz * dt; if (!(Math.abs(a.kx) < 2 && Math.abs(a.kz) < 2)) a.kx = a.kz = a.kvx = a.kvz = 0; a.yaw = wrap(a.yaw + wrap(a.want - a.yaw) * (1 - Math.exp(-9 * dt))); } // the push of a blow swings back
      if (!a.own && !a.hid && (!a.B.root.visible || a.B.veil < 1)) whole(a); call(a, 'place', a.x + a.kx, a.y + a.up, a.z + a.kz, a.yaw + a.spin, a.tip); call(a, 'walk', v); if (a.up < 0.5) look?.press?.(a.x, a.y, a.z, 0.15 + a.r * 0.75); a.seen += (a.left - a.seen) * (1 - Math.exp(-7 * real));
      if (a.status && !a.out && (a.tick -= dt) < 0) { a.tick = 0.55; ail(a); }
    }
  }
  function ail(a) { // what is the matter with it, always there but small
    const x = a.x + R(a.r * 0.7), z = a.z + R(a.r * 0.7), y = a.y + a.h * (0.3 + Math.random() * 0.6);
    switch (a.status) {
      case 'burn': P.dot(D.flame, x, y, z, 0, 0.5, 0, 0.55, 0); break;
      case 'soak': P.dot(D.drop, x, y, z, 0, -0.3, 0, 0.8, 0); P.dot(D.wave, a.x, a.y + 0.05, a.z, 0, 0, 0, 0.35 + a.r * 0.3, 0, '#bfe6fb'); break;
      case 'root': P.stroke(K.slash, [a.x - a.r, a.y + 0.05, a.z], [a.x - a.r * 0.4, a.y + 0.4, a.z + a.r * 1.4], [a.x + a.r * 0.4, a.y + 0.35, a.z + a.r * 1.4], [a.x + a.r, a.y + 0.05, a.z], { width: 0.5, life: 0.7, color: '#6fae3f', color2: '#cfe9a0' }); P.dot(D.leaf, x, y * 0.5 + a.y * 0.5, z, 0, 0.6, 0, 0.5, 0); break;
      case 'dazzle': for (let i = 0; i < 2; i++) P.dot(D.dizzy, a.x, a.y + a.h * 1.06, a.z, Math.max(0.16, a.r * 0.62), 3.4, 0.02, 0.8 + a.r * 0.3, i * 0.2); break;
      case 'stone': P.dot(D.shard, x, y, z, R(0.4), 0.4, R(0.4), 0.55, 0, '#d9d2e6'); break;
      case 'sleepy': P.dot(D.mote, a.x + 0.1, a.y + a.h, a.z, 0.12, 0.5, 0, 1.6, 0, '#c9ccff'); break;
      default:
    }
  }

  // ------------------------------------------------------------ the camera: low, over the shoulder of yours; it leans to who does something
  const V = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0.2, dist: 7, fov: 48, side: 0, up: 0, look: 0, shift: 0 }, L0 = { yaw: 0, pitch: 0, hands: 0, round: 0, near: 1, seeT: 0, sway: 0, open: 1, lift: 0, room: 1, first: true, wall: 99, fx: 0, fy: 0, fz: 0, fd: 7 }, SHOT = { on: null, k: 0, zoom: 1, yaw: 0, pitch: 0 }, now = { k: 0, zoom: 1, yaw: 0, pitch: 0, x: 0, y: 0, z: 0 };
  const shot = (on, k = 0, zoom = 1, yaw = 0, pitch = 0) => Object.assign(SHOT, { on, k, zoom, yaw, pitch });
  const IN = {}, hero = { hx: 0, hy: 0, hz: 0, r: 0.3, h: 1.55 }; let bump = 0, bumpV = 0; const nod = v => { if (view?.shake !== false) bumpV -= v; };
  function camera(real, L) {
    const tall = (w.camera.aspect || 1.7) < 0.9, asp = w.camera.aspect || 1.7, fov = tall ? 50 : 38, tv = Math.tan(fov * Math.PI / 360), th = tv * asp, e = k => 1 - Math.exp(-k * real), A = front(0), B = front(1), big = !!B?.giant, eye = [A, big ? { hx: B.hx, hy: B.hy, hz: B.hz, r: B.r * 0.55, big, h: B.h * (phase === 'ask' ? 0.96 : 1) } : B].filter(Boolean); if (!eye.length) return; // a giant: most of it, and you look up at it
    if (L && (L.lookX || L.lookY)) { L0.yaw = clamp(L0.yaw - L.lookX * 0.0046, -1.5, 1.5); L0.pitch = clamp(L0.pitch + L.lookY * 0.003, -0.12, 0.6); L0.hands = 2.5; } else if ((L0.hands -= real) < 0 && phase !== 'ask') { L0.yaw *= 1 - e(0.7); L0.pitch *= 1 - e(0.7); }
    if (me && phase !== 'intro') L0.round += (clamp(wrap(Math.atan2(site.x - me.x, site.z - me.z) - site.stand), -1.25, 1.25) * 0.85 - L0.round) * e(2.2); // walk round them and the picture turns with you
    for (const k of ['k', 'zoom', 'yaw', 'pitch']) now[k] += (SHOT[k] - now[k]) * e(3.6); L0.sway += real; L0.open += ((phase === 'ask' ? 0 : 1) - L0.open) * e(phase === 'ask' ? 3.2 : 1.6); /* without the buttons there is more room below */
    if (me && site.px !== undefined) eye.push(hero); const yaw = site.a + (big ? tall ? 0.36 : 0.62 : 1) * (tall ? SKEW : SKEW * 1.5) + L0.yaw + L0.round + now.yaw + Math.sin(L0.sway * 0.31) * 0.03 + (phase === 'intro' ? 0.4 * (1 - smooth(clamp(T / 2.4))) : 0), pitch = clamp((big ? (show.shape ? 0.2 : 0.09) : tall ? 0.24 : 0.17) + L0.pitch + now.pitch + Math.sin(L0.sway * 0.43) * 0.01 + (1 - L0.near) * (big ? 0.15 : 0.5), big ? 0.015 : 0.05, 1.1);
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), Lf = tall ? -0.8 : mix(-0.86, -0.62, L0.open), Rt = tall ? (big ? 0.72 : 0.84) : mix(0.04, 0.6, L0.open), /* on its side your moves lie at the right: everybody stands left of them */ U = big ? 0.66 : tall ? mix(0.5, 0.36, L0.open) : 0.52, Dn = tall ? mix(-0.34, -0.5, L0.open) : -0.5; let x = L0.fx, y = L0.fy, z = L0.fz, d = L0.fd;
    for (let n = 0; n < 5; n++) { // the smallest distance at which the two of them fit between the row of turns and your moves
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const a of eye) { const rad = a === hero ? (tall ? -mix(0.15, 0.03, clamp(((A?.h || 1) - 0.6) / 0.6)) * d * th : 0.35) : a.big ? a.r : Math.max(a.r, a.h * 0.42) + 0.08, ex = a.hx - x, ey = a.hy + a.h * 0.5 - y, ez = a.hz - z, h = -cy * ex + sy * ez, v = sy * sp * ex + cp * ey + cy * sp * ez, q = Math.max(0.6, d + sy * cp * ex - sp * ey + cy * cp * ez), m = a.h * 0.5 + 0.06; x0 = Math.min(x0, (h - rad) / (q * th)); if (a !== hero) x1 = Math.max(x1, (h + rad) / (q * th)); y0 = Math.min(y0, (v - m) / (q * tv)); y1 = Math.max(y1, (v + m + (a === B || big && a === eye[1] ? 0.3 : 0)) / (q * tv)); }
      const mx = (x0 + x1) / 2 - (Lf + Rt) / 2, my = (y0 + y1) / 2 - (U + Dn) / 2; x += -cy * mx * d * th + sy * sp * my * d * tv; y += cp * my * d * tv; z += sy * mx * d * th + cy * sp * my * d * tv; d = clamp(d * mix(1, Math.max((x1 - x0) / (Rt - Lf), (y1 - y0) / (U - Dn)), 0.85), tall ? (big ? 4.4 : 3.7) : big ? 4.2 : 3.6, big ? 21 : 15);
    }
    L0.fx = x; L0.fy = y; L0.fz = z; L0.fd = d; const s = SHOT.on; if (s) { const q = e(4); now.x += (s.x + s.kx - x - now.x) * q; now.y += (s.y + s.up * 0.7 + s.h * 0.55 - y - now.y) * q; now.z += (s.z + s.kz - z - now.z) * q; }
    if ((L0.seeT -= real) < 0 && C?.near) { L0.seeT = 0.3; const m = [x, site.y + 1, z], sk = clear.skip; clear.skip = !!view?.walls; const c = clear(C, m[0], m[1], m[2], x - sy * cp * d, y + sp * d, z - cy * cp * d); clear.skip = sk; L0.see = c; } L0.near += (clamp(L0.see ?? 1, 0.55, 1) - L0.near) * e(3);
    bumpV += (-bump * 420 - bumpV * 30) * real; bump += bumpV * real; if (!(Math.abs(bump) < 0.5)) bump = bumpV = 0;
    V.x = x + now.x * now.k; V.y = y + now.y * now.k + bump; V.z = z + now.z * now.k; V.yaw = yaw; V.pitch = pitch; V.dist = Math.max(2.6, d * now.zoom * L0.near); V.fov = fov;
    if (tall && phase !== 'end' && now.k > 0.01 && now.k < 0.6) { // leaning to one of them never pushes the other out of an upright picture (a close look at the lantern may)
      const lat = a => -cy * (a.hx - V.x) + sy * (a.hz - V.z), room = a => 0.74 * th * Math.max(1, V.dist + sy * cp * (a.hx - V.x) + cy * cp * (a.hz - V.z)) - a.r; let s1 = 0; const last = s === B || s?.side ? B : A; for (const a of last === A ? [B, A] : [A, B]) if (a && !a.hid) s1 = clamp(s1, lat(a) - room(a), lat(a) + room(a)); // who it is about counts most
      V.x -= cy * s1; V.z += sy * s1;
    }
    const top = hill(V.x - sy * Math.cos(V.pitch) * V.dist, V.y + Math.sin(V.pitch) * V.dist, V.z - cy * Math.cos(V.pitch) * V.dist), up = top > -1e8 ? Math.asin(clamp((top + 0.6 - V.y) / V.dist, -1, 0.95)) - pitch : 0; L0.lift += (Math.max(0, up) - L0.lift) * e(up > L0.lift ? 8 : 1); V.pitch += L0.lift; // never under the grass
    if (view?.walls) { // in a lair the lens stays in the room: nearer when it must, and then with a wider look, so that you see as much
      const c = Math.cos(V.pitch) * V.dist, q = lensAt(view.walls, V.x, V.y, V.z, yaw, Math.sin(V.pitch) * V.dist, c, IN), k = Math.min(1, q.back / c); L0.room += (k - L0.room) * (L0.first ? 1 : e(k < L0.room ? 12 : 2)); const b = Math.min(q.back, c * L0.room), up = Math.min(q.cap, Math.sin(V.pitch) * V.dist), dd = Math.max(1.6, Math.hypot(b, up)); V.fov = Math.min(74, Math.atan(tv * Math.max(1, V.dist / dd)) * 360 / Math.PI); V.dist = dd; V.pitch = Math.atan2(up, b);
    } else if (site.inside && C?.near) { const c = Math.cos(V.pitch), D = V.dist + 0.6, q = clear(C, V.x, V.y, V.z, V.x - sy * c * D, V.y + Math.sin(V.pitch) * D, V.z - cy * c * D), most = q < 1 ? Math.max(2.4, q * D - 0.45) : V.dist; L0.wall = Math.min(most, L0.first ? 99 : L0.wall + real * 2, V.dist); V.dist = L0.wall; } // in a room: whatever it leans to, the lens never goes into a wall
    if (![V.x, V.y, V.z, V.yaw, V.pitch, V.dist, V.fov].every(Number.isFinite)) { Object.assign(L0, { yaw: 0, pitch: 0, round: 0, near: 1, see: 1, lift: 0, room: 1, wall: 99, fx: site.x, fy: site.y + 0.6, fz: site.z, fd: 7 }); Object.assign(now, { k: 0, zoom: 1, yaw: 0, pitch: 0, x: 0, y: 0, z: 0 }); bump = bumpV = 0; return; } // never a lens that is nowhere (that is a black picture): it stays where it was and begins again
    if (view?.orbit) view.orbit(V, real, L0.first ? 60 : 9); else { const k = w.camera; k.position.set(V.x - sy * Math.cos(V.pitch) * V.dist, V.y + Math.sin(V.pitch) * V.dist, V.z - cy * Math.cos(V.pitch) * V.dist); k.lookAt(V.x, V.y, V.z); } w.camera.updateMatrixWorld(); /* the names hang on it now, not after the next picture (and a portrait may have borrowed the lens) */ L0.first = false;
  }

  // ------------------------------------------------------------ brush strokes from one to the other, and round somebody
  const line = (a, b) => { const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l, l }; };
  const bow = (k, p0, p1, h, side, q) => { const dx = p1[0] - p0[0], dz = p1[2] - p0[2], l = Math.hypot(dx, dz) || 1, sx = -dz / l * side, sz = dx / l * side; P.stroke(k, p0, [mix(p0[0], p1[0], 0.33) + sx, mix(p0[1], p1[1], 0.33) + h, mix(p0[2], p1[2], 0.33) + sz], [mix(p0[0], p1[0], 0.7) + sx, mix(p0[1], p1[1], 0.7) + h, mix(p0[2], p1[2], 0.7) + sz], p1, q); };
  const swirl = (k, a, r, h, turns, q = {}) => { const n = Math.max(1, Math.round(turns * 2)), a0 = q.from ?? R(3), y = a.y + 0.08; for (let i = 0; i < n; i++) { const b = a0 + i * Math.PI, c = b + Math.PI, y0 = y + h * i / n, y1 = y + h * (i + 1) / n; P.stroke(k, [a.x + Math.cos(b) * r, y0, a.z + Math.sin(b) * r], [a.x + (Math.cos(b) - Math.sin(b) * 1.33) * r, mix(y0, y1, 0.33), a.z + (Math.sin(b) + Math.cos(b) * 1.33) * r], [a.x + (Math.cos(c) + Math.sin(c) * 1.33) * r, mix(y0, y1, 0.66), a.z + (Math.sin(c) - Math.cos(c) * 1.33) * r], [a.x + Math.cos(c) * r, y1, a.z + Math.sin(c) * r], { ...q, delay: (q.delay || 0) + i * (q.step ?? 0.11) }); } };
  const brush = f => K[f.brush], tone = f => (f.brush === 'ink' ? { color: '#23244a', color2: '#7f88ec' } : { color: f.c, color2: f.c2 }), WIDE = { fire: 1, slash: 2.2, wind: 2.4, silk: 1.5, ink: 0.55 }, wide = (f, k = 1) => WIDE[f.brush] * k;
  const bits = (f, x, y, z, n, k = 1, q = {}) => { P.spray(D[f.dot], x, y, z, n, 1.7 * k, 2 * k, { scale: 0.85 * k, ...(f.dot === 'blot' ? { color: '#2a2b4a' } : f.dot === 'leaf' ? {} : { color: f.c }), ...q }); };

  // ------------------------------------------------------------ the moves by their look. Everybody first gathers itself, then goes; it lands W seconds from now
  //   a does it, b gets it (itself, when it helps itself), f: the family of the move, k: how heavy (0.7..1.6), n: how many blows, gap: seconds between them
  const LOOK = {
    strike(a, b, W, f, k, n, gap) { // a leap with the whole body behind it
      const d = line(a, b), reach = Math.max(0, d.l - a.r - b.r * 0.72 - 0.08), leap = 0.2 + 0.05 * k; move(a, a.hx - d.x * 0.28 * k, a.hz - d.z * 0.28 * k, W - leap, { ease: 'out', turn: false }); lean(a, W - leap, -0.16 * k); later(Math.max(0, W - 0.4), () => act(a, 'attack'));
      later(W - leap, () => { move(a, a.hx + d.x * reach, a.hz + d.z * reach, leap, { arc: 0.22 + Math.min(a.h, 3) * 0.22 * k, ease: 'into', turn: false }); dust(a, 5, k); say('dive', { vol: 0.24, pan: pan(a), pitch: 1.15 - a.h * 0.25 }); a.tip = 0.12; });
      for (let i = 0; i < n; i++) later(W + i * gap - 0.03, () => { const s = i % 2 ? -1 : 1, m = mid(b, 0.5), r = b.r + 0.45; if (i) { act(a, 'attack'); a.up = 0.12; } bow(brush(f), [m[0] - d.z * r * s, m[1] + 0.55 * k, m[2] + d.x * r * s], [m[0] + d.z * r * s, m[1] - 0.35, m[2] - d.x * r * s], 0.1, 0.5 * s, { width: wide(f, 0.8 + k * 0.4), life: 0.8, ...tone(f) }); });
      later(W + (n - 1) * gap + 0.2, () => { a.tip = 0; if (!a.out) home(a, a.giant ? 0.8 : 0.45, 0.4 + Math.min(a.h, 2) * 0.12); });
    },
    dash(a, b, W, f, k, n, gap) { // low and straight, a streak of its colour behind it
      const d = line(a, b), reach = Math.max(0, d.l - a.r - b.r * 0.7), rush = 0.2; move(a, a.hx - d.x * 0.5, a.hz - d.z * 0.5, W - rush, { ease: 'out', turn: false }); lean(a, W - rush, 0.14); for (let i = 0; i < 3; i++) later(W * (0.15 + i * 0.2), () => { P.spray(D.puff, a.x - d.x * a.r, a.y + 0.05, a.z - d.z * a.r, 2, 0.6, 0.6, { vx: -d.x * 1.5, vz: -d.z * 1.5, scale: 0.6, color: f.dust }); });
      swirl(brush(f), a, a.r + 0.25, a.h, 1, { width: wide(f, 0.6), ...tone(f) });
      later(W - rush, () => { const s = mid(a, 0.45); move(a, a.hx + d.x * reach, a.hz + d.z * reach, rush, { ease: 'line', turn: false }); act(a, 'attack'); say('dive', { vol: 0.4, pan: pan(a), pitch: 0.85 }); const e = mid(b, 0.45); for (let i = -1; i < 2; i++) bow(brush(f), [s[0], s[1] + i * a.h * 0.2, s[2]], [e[0], e[1] + i * a.h * 0.2, e[2]], 0.12, i * 0.25, { width: wide(f, i ? 0.6 : 1.1), life: 0.85, delay: Math.abs(i) * 0.03, ...tone(f) }); });
      later(W + (n - 1) * gap + 0.24, () => { if (a.out) return; if (a.giant) { home(a, 0.8, 0.15); return; } tween(0.5, q => { a.tip = -TAU * smooth(q); }, () => { a.tip = 0; }); home(a, 0.52, 0.85); });
    },
    throw(a, b, W, f, k, n, gap) { // something round in a high bow
      const fly = 0.42 + 0.04 * k, d = line(a, b); lean(a, W - fly, -0.2); P.spray(D.gather, ...mid(a, 0.8), 7, 0.6, 0.4, { color: f.c2 }); later(Math.max(0, W - fly - 0.3), () => act(a, 'attack')); move(a, a.hx - d.x * 0.15, a.hz - d.z * 0.15, W - fly, { ease: 'out', turn: false });
      for (let i = 0; i < n; i++) later(W - fly + i * gap, () => {
        const s = mid(a, 0.85), e = mid(b, 0.55), side = n > 1 ? (i % 2 ? 0.6 : -0.6) : 0, h = 0.5 + d.l * 0.1; say('pick', { vol: 0.3, pan: pan(a), pitch: 0.85 + i * 0.08 }); D.orb.life = fly; for (const q of [1, 0.55]) P.dot(D.orb, s[0], s[1], s[2], e[0] - s[0], e[1] - s[1], e[2] - s[2], (0.7 + 0.5 * k) * q * (n > 1 ? 0.7 : 1), 0, q === 1 ? f.c : '#fff8e6');
        for (let j = 0; j < 9; j++) { const u = j / 9; P.dot(D[j % 3 ? 'mote' : f.dot], mix(s[0], e[0], u), mix(s[1], e[1], u) + h * 4 * u * (1 - u) * 0.5, mix(s[2], e[2], u), R(0.2), 0.1, R(0.2), 0.8, u * fly, f.dot === 'leaf' ? undefined : f.c2); } if (!i) { a.tip = 0.14; dust(a, 2); }
      });
      later(W + 0.15, () => { a.tip = 0; home(a, 0.3, 0); });
    },
    beam(a, b, W, f, k, n, gap) { // a long breath: light runs together before it, then straight across
      lean(a, W - 0.18, -0.22); const m = mid(a, 0.7), d = line(a, b); act(a, W > 0.95 ? 'special' : 'attack'); P.spray(D.gather, m[0] + d.x * a.r, m[1], m[2] + d.z * a.r, 14, 0.9, 0.5, { color: f.c2 }); later(W * 0.35, () => P.spray(D.gather, m[0] + d.x * a.r, m[1], m[2] + d.z * a.r, 12, 0.7, 0.4, { color: f.c }));
      later(W - 0.18, () => { a.tip = 0.1; a.kvx -= d.x * 1.6; a.kvz -= d.z * 1.6; const s = mid(a, 0.66), e = mid(b, 0.52); s[0] += d.x * a.r * 0.9; s[2] += d.z * a.r * 0.9; e[0] += d.x * b.r * 0.4; e[2] += d.z * b.r * 0.4; say('power', { vol: 0.3, pan: pan(a), pitch: 1.1 });
        for (let i = 0; i < 4; i++) bow(i < 2 ? K.beam : brush(f), s, e, i < 2 ? 0 : 0.12, i < 2 ? 0 : (i - 2.5) * 0.7, { width: i < 2 ? (i ? 1.1 : 2.6) * k : wide(f, 0.6), life: i < 2 ? 1 : 1.2, delay: i * 0.03, color: i === 1 ? '#fffdf2' : f.c, color2: f.c2 }); for (let j = 0; j < 12; j++) { const u = Math.random(); P.dot(D[f.dot], mix(s[0], e[0], u), mix(s[1], e[1], u), mix(s[2], e[2], u), d.x * 2 + R(0.5), R(0.5), d.z * 2 + R(0.5), 0.7, u * 0.25, f.dot === 'leaf' ? undefined : f.dot === 'blot' ? '#2a2b4a' : f.c); } });
      later(W + 0.5, () => { a.tip = 0; });
    },
    rain(a, b, W, f, k, n, gap) { // it calls something down from the sky
      act(a, 'special'); const m = mid(a, 1), up = b.h + 2.4; bow(K.beam, m, [b.x, b.y + up, b.z], 1.6, 0, { width: 1, life: 1.1, delay: W * 0.2, color: f.c2 }); P.dot(D.pool, b.x, b.y + 0.06, b.z, 0, 0, 0, 1 + b.r, W * 0.35, f.c); P.dot(D.glow, b.x, b.y + up, b.z, 0, 0, 0, 1.2, W * 0.4, f.c);
      for (let i = 0; i < 12; i++) { const q = i / 12 * TAU + R(0.3), r = Math.sqrt(Math.random()) * (b.r + 0.6), x = b.x + Math.cos(q) * r, z = b.z + Math.sin(q) * r, at = W - 0.16 + (i / 12 - 0.35) * 0.5; if (i < 6) later(at, () => P.stroke(brush(f), [x + 0.5, b.y + up, z + 0.2], [x + 0.35, b.y + up * 0.7, z + 0.14], [x + 0.15, b.y + up * 0.3, z + 0.06], [x, b.y + 0.05, z], { width: wide(f, 0.55 * k), life: 0.7, ...tone(f) })); later(at + 0.14, () => { bits(f, x, b.y + 0.15, z, 2, 0.8); P.dot(D.wave, x, b.y + 0.05, z, 0, 0, 0, 0.35, 0, f.c2); }); }
      later(W, () => { P.dot(D.wave, b.x, b.y + 0.06, b.z, 0, 0, 0, 1.3 * k, 0, f.c2); });
    },
    wave(a, b, W, f, k, n, gap) { // it jumps, lands, and the ground carries it over
      const d = line(a, b), go = 0.34; act(a, 'hop'); tween(W - go, q => { a.up = (0.35 + Math.min(a.h, 2) * 0.35) * k * 4 * q * (1 - q); a.tip = -0.12 * Math.sin(q * Math.PI); }, () => { a.up = 0; dust(a, 8, 1.2); nod(0.4 * k); say('bounce', { vol: 0.4, pan: pan(a), pitch: 0.6 }); P.dot(D.wave, a.x, a.y + 0.06, a.z, 0, 0, 0, 1 + a.r, 0, f.c2); });
      for (let g = 0; g < n; g++) later(W - go + g * gap, () => { const m = Math.ceil(d.l / 0.42); for (let i = 1; i <= m; i++) { const u = i / m, x = mix(a.x, b.x, u), z = mix(a.z, b.z, u), y = a.y + 0.06, r = 0.4 + 0.5 * u; P.dot(D.wave, x, y, z, 0, 0, 0, r, u * go, f.c); for (const s of [-1, 1]) { P.dot(D[f.dot], x - d.z * r * s * 0.6, y + 0.05, z + d.x * r * s * 0.6, -d.z * s * 0.5, 1.6 + u, d.x * s * 0.5, 0.8 * k, u * go, f.dot === 'leaf' ? undefined : f.dot === 'blot' ? '#2a2b4a' : f.c); if (i % 2) P.dot(D.puff, x - d.z * r * s * 0.5, y, z + d.x * r * s * 0.5, 0, 0.5, 0, 0.7, u * go, f.dust); } }
        for (const s of [-1, 1]) bow(brush(f), [a.x, a.y + 0.2, a.z], [b.x, b.y + 0.3, b.z], 0.25 * k, 0.5 * s, { width: wide(f, 0.9 * k), life: 0.9, ...tone(f) }); });
    },
    guard(a, b, W, f, k) { // it plants its feet and its colour closes round it
      act(a, 'happy'); P.dot(D.pool, a.x, a.y + 0.06, a.z, 0, 0, 0, 1 + a.r, 0, f.c); swirl(brush(f), a, a.r + 0.32, a.h * 1.15, 2, { width: wide(f, 0.8), step: W / 5, life: 1.3, ...tone(f) }); later(W, () => { const m = mid(a, 0.5); P.dot(D.ring, m[0], m[1], m[2], 0, 0, 0, 0.8 + a.r * 0.7, 0, f.c2); P.dot(D.wave, a.x, a.y + 0.06, a.z, 0, 0, 0, 1 + a.r, 0, f.c); bits(f, m[0], m[1], m[2], 6); say('lantern', { vol: 0.35, pan: pan(a), pitch: 0.8 }); });
      if (b !== a) later(W - 0.35, () => LOOK.throw(a, b, 0.42, f, 0.6, 1, 0));
    },
    heal(a, b, W, f) { P.dot(D.pool, a.x, a.y + 0.06, a.z, 0, 0, 0, 1.1 + a.r, 0, f.c); act(a, 'happy'); P.spray(D.rise, a.x, a.y + 0.05, a.z, 14, 0, 0, { color: f.c2 }); swirl(K.curl, a, a.r + 0.3, a.h * 1.3, 1.5, { width: 1, step: 0.18, color: f.c2, color2: '#ffffff' }); for (let i = 0; i < 10; i++) P.dot(D[f.dot === 'shard' ? 'twinkle' : f.dot === 'blot' ? 'twinkle' : f.dot], a.x + R(a.r), a.y + a.h + 0.9, a.z + R(a.r), 0, -0.5, 0, 0.7, 0.2 + i * 0.06, f.dot === 'leaf' ? undefined : f.c2); later(W, () => P.spray(D.twinkle, ...mid(a), 9, 0.7, 0.8, { spread: a.r, color: '#d8ffd8' })); },
    lift(a, b, W, f) { P.spray(D.gather, ...mid(a), 14, 1 + a.r, 0.6, { color: f.c }); later(W * 0.4, () => { act(a, 'hop'); }); later(W, () => { P.dot(D.wave, a.x, a.y + 0.06, a.z, 0, 0, 0, 1.2, 0, f.c2); P.spray(D.rise, a.x, a.y + 0.05, a.z, 16, 0, 0, { color: f.c }); P.dot(D.glow, ...mid(a), 0, 0, 0, 1.3, 0, f.c); for (let i = 0; i < 5; i++) { const q = i / 5 * TAU, r = a.r + 0.2; P.stroke(brush(f), [a.x + Math.cos(q) * r, a.y + 0.05, a.z + Math.sin(q) * r], [a.x + Math.cos(q) * r, a.y + a.h * 0.6, a.z + Math.sin(q) * r], [a.x + Math.cos(q + 0.3) * r, a.y + a.h, a.z + Math.sin(q + 0.3) * r], [a.x + Math.cos(q + 0.6) * r * 0.8, a.y + a.h * 1.7, a.z + Math.sin(q + 0.6) * r * 0.8], { width: wide(f, 0.55), delay: i * 0.03, ...tone(f) }); } }); },
    song(a, b, W, f, k) { // rings that roll out of its mouth
      act(a, 'call'); const d = line(a, b), far = b !== a; say('chime', { vol: 0.4, pan: pan(a), pitch: 0.8 + a.h * 0.1 }); for (let i = 0; i < 5; i++) later(W * 0.2 + i * 0.15, () => { const s = mid(a, 0.8), u = (i + 1) / 5, e = far ? mid(b, 0.6) : [s[0], s[1] + 0.8, s[2]]; P.dot(D.ring, mix(s[0], e[0], u), mix(s[1], e[1], u) + 0.25 * Math.sin(u * 3), mix(s[2], e[2], u), 0, 0, 0, 0.45 + 0.35 * u * k, 0, i % 2 ? f.c : f.c2); P.dot(D.twinkle, mix(s[0], e[0], u) + R(0.3), mix(s[1], e[1], u) + 0.3, mix(s[2], e[2], u) + R(0.3), 0, 0.3, 0, 1.4, 0, f.c2); if (i === 2) say('chime', { vol: 0.35, pan: pan(b), pitch: 1.05 }); });
    },
  };
  const lean = (a, sec, to) => { const from = a.tip; tween(sec, k => { a.tip = mix(from, to, out(k)); }); };

  // ------------------------------------------------------------ a blow lands: a short stop, light and dust, back it goes, and it shakes itself
  function land(e, a, move1, heavy) {
    const b = by(e.s, e.i); if (!b) return; const d = line(a, b), m = mid(b, 0.52), f = move1 ? FAM[move1.family] || a.fam : a.fam, x = m[0] - d.x * b.r * 0.7, z = m[2] - d.z * b.r * 0.7;
    if (e.k === 'miss') { const s = b.i % 2 ? 1 : -1; if (e.why === 'dodge') { act(b, 'hop'); b.kvx += -d.z * 5 * s; b.kvz += d.x * 5 * s; P.spray(D.puff, b.x, b.y + 0.2, b.z, 6, 1, 0.5, { color: b.fam.dust }); } P.spray(D.puff, x, m[1], z, 3, 0.8, 0.4, { scale: 0.5 }); hud?.pop(b, t('duel.miss'), 'miss'); say('glide', { vol: 0.25, pan: pan(b) }); return; }
    b.left = e.left; const big = heavy || e.eff > 0 || e.lucky, last = e.left <= 0, k = clamp(0.75 + b.h * 0.3, 0.7, 1.6);
    if (e.blocked) { b.u.shield = Math.max(0, b.u.shield - e.blocked); P.dot(D.ring, x, m[1], z, 0, 0, 0, 0.7 * k, 0, '#cfe9ff'); P.spray(D.shard, x, m[1], z, 7, 1.7, 2, { color: '#eef6ff', scale: 0.7 }); say('lantern', { vol: 0.4, pan: pan(b), pitch: 1.25 }); if (b.u.shield <= 0) signs.crack(b); }
    if (e.back) { P.spray(D.spark, x, m[1], z, 6, 1.8, 1.4, { color: f.c }); P.dot(D.star, x, m[1], z, 0, 0, 0, 0.6, 0, f.c2); }
    else {
      P.dot(D.star, x, m[1], z, 0, 0, 0, (big ? 1.05 : 0.68) * k, 0, '#fffbe8'); P.dot(D.star, x, m[1], z, 0, 0, 0, (big ? 1.5 : 1) * k, 0.03, f.c); P.dot(D.glow, x, m[1], z, 0, 0, 0, (big ? 1.5 : 0.95) * k, 0, f.c); P.dot(D.ring, x, m[1], z, 0, 0, 0, (big ? 0.85 : 0.5) * k, 0, f.c2); P.spray(D.spark, x, m[1], z, big ? 16 : 10, big ? 3.4 : 2.4, 2.4, { color: f.c2, vx: d.x * 1.8, vz: d.z * 1.8 }); bits(f, x, m[1], z, big ? 8 : 4, big ? 1.15 : 0.9, { vx: d.x, vz: d.z });
      P.spray(D.puff, b.x, b.y + 0.05, b.z, big ? 7 : 4, big ? 1.3 : 0.9, 0.5, { scale: 0.55 + b.r * 0.6, color: f.dust, vx: d.x, vz: d.z }); if (big) P.dot(D.wave, b.x, b.y + 0.06, b.z, 0, 0, 0, 0.9 + b.r * 0.6, 0.02, f.c2);
      say('hit', { vol: big ? 0.6 : 0.42, pan: pan(b), pitch: (big ? 0.72 : 0.86) + (0.8 - b.h) * 0.16 }); if (big) say('bounce', { vol: 0.35, pan: pan(b), pitch: 0.5 });
    }
    const push = (e.blocked && !e.n ? 1.6 : big ? 7.5 : 4.6) * (b.giant ? 0.35 : a.giant ? 1.5 : 1) * clamp(1.3 - b.r * 0.55, 0.45, 1.2) * (e.back ? 0.4 : 1); b.kvx += d.x * push; b.kvz += d.z * push; still = Math.max(still, last ? 0.17 : big ? 0.12 : 0.07); nod(big ? 0.62 : 0.32); try { if (big) globalThis.navigator?.vibrate?.(12); } catch { /* not here */ }
    act(b, 'hit'); call(b, 'mood', b.left < 0.3 ? 'worried' : 'closed'); const h = b.giant ? 0 : (big ? 0.34 : 0.16) * clamp(1.2 - b.r * 0.4, 0.4, 1); tween(0.36, q => { b.up = h * 4 * q * (1 - q); b.tip = -0.34 * Math.sin(q * Math.PI) * (big ? 1 : 0.6) * (b.giant ? 0.12 : 1); }, () => { b.up = b.tip = 0; if (big) dust(b, 4); });
    if (last) { slow = 0.4; later(0.22, () => { slow = 1; }); } else later(0.62, () => { if (b.out) return; tween(0.5, q => { b.spin = Math.sin(q * Math.PI * 7) * (b.giant ? 0.03 : 0.2) * (1 - q); }, () => { b.spin = 0; }); call(b, 'mood', b.left < 0.3 ? 'worried' : 'keen'); });
    if (b.giant && !b.open && !e.back) { P.spray(D.shard, x, m[1], z, 6, 2, 1.6, { color: '#c9ccd8', scale: 0.8 }); say('lantern', { vol: 0.3, pan: pan(b), pitch: 0.6 }); } // it bounces off its hide
    hud?.pop(b, e.n, b.giant ? (b.open ? 'strong' : 'weak') : e.eff > 0 ? 'strong' : e.eff < 0 ? 'weak' : '', e.lucky);
  }

  // ------------------------------------------------------------ what the rules say, one by one
  async function perform(e, after) { // a move, and everything that comes of it
    const a = by(e.s, e.i), to = by(...e.to) || a, M = MOVES[e.move], f = FAM[M.family] || a.fam, blows = after.filter(q => BLOW[q.k] && !q.back && !(q.s === a.side && q.i === a.i)), rest = after.filter(q => !blows.includes(q)), sign = signs.names.includes(e.move), style = e.style || 'normal', k = clamp(0.7 + M.power / 110, 0.7, 1.5) * (style === 'strong' ? 1.2 : style === 'quick' ? 0.85 : 1);
    const W = sign ? 1.3 : LAND[style] + (M.power >= 84 ? 0.2 : 0), n = Math.max(1, blows.length), gap = e.move === 'bamboostorm' ? signs.delay(e.move, 1) : 0.2, first = blows[0]?.k === 'miss' && blows[0].why === 'dodge';
    if (M.great) { later(W * 0.35, () => show.clear()); a.tip = a.up = 0; if (a.B.body?.form.acts?.['great_' + M.great]) later(Math.max(0, W - 0.55), () => act(a, 'great_' + M.great)); later(W, () => { nod(1.1); dust(to, 16, 2); P.dot(D.wave, to.x, to.y + 0.07, to.z, 0, 0, 0, 4.5, 0, f.c2); say('gong', { vol: 0.5, pitch: 0.45 }); }); }
    signs.free(a); call(a, 'mood', 'keen'); if (to !== a) face(a, to.x, to.z); hud?.word(t.of(M.name), M.family ? FAMILIES[M.family].color : '#fff3d2', style); if (!a.side && X) cheer(sign ? 'cheer' : 'wave', 0.9);
    // the gathering: light runs together in it, its paws press the ground
    P.dot(D.pool, a.x, a.y + 0.06, a.z, 0, 0, 0, 0.8 + a.r, 0, f.c); P.spray(D.gather, ...mid(a, 0.5), style === 'strong' ? 18 : style === 'quick' ? 5 : 10, 0.7 + a.r, 0.4, { color: f.c2 });
    if (sign) { shot(a, 0.55, 0.74, a.side ? -0.12 : 0.3, -0.1); say(`sign_${e.move}`, { vol: 0.6, pan: pan(a) }); say('power', { vol: 0.34, pan: pan(a), pitch: 0.95 }); await wait(0.42); if (!on) return; act(a, 'special'); signs.cast(e.move, S, a, e.move === 'bamboostorm' ? Array(n).fill(to) : [to], W, 0.9, true); later(W * 0.6, () => shot(to, 0.3, 0.9, 0.1)); }
    else { shot(a, 0.3, 0.93, a.side ? -0.06 : 0.1); if (e.move === 'breathe') LOOK.heal(a, a, W, a.fam); else (LOOK[e.look || M.look] || LOOK.strike)(a, to, W, f, k, n, gap); later(W * 0.7, () => shot(to, to === a ? 0.35 : 0.42, 0.8, to.side ? 0.1 : -0.08)); }
    blows.forEach((q, i) => later(W + gap * i, () => { land(q, a, M, sign || M.power >= 80 || style === 'strong'); if (sign) signs.hit(e.move, S, a, by(q.s, q.i), i); }));
    let at = W + gap * (n - 1) + (blows.length ? 0.4 : 0.05); for (const q of rest) { later(at, () => effect(q, a)); at += WAITS[q.k] ?? (q.k === 'tired' ? 0.9 : q.k === 'breath' || q.k === 'push' ? 0.1 : 0.34); }
    await wait(Math.max(at + 0.25, W + gap * (n - 1) + (sign ? 1.25 : 0.95))); if (!on) return; shot(null); if (!first) for (const q of list) if (!q.out && !q.mv) ahead(q);
  }
  function effect(e, from) {
    const a = by(e.s, e.i); if (!a) return; const m = mid(a, 0.5);
    switch (e.k) {
      case 'hit': case 'miss': { const b = e.from ? by(...e.from) : from; land(e, b || from, null, false); break; } // thorns
      case 'heal': a.left = e.left; P.spray(D.twinkle, m[0], m[1], m[2], 9, 0.5, 0.8, { spread: a.r, color: '#c9ffd4' }); P.dot(D.pool, a.x, a.y + 0.06, a.z, 0, 0, 0, 0.9 + a.r, 0, '#a9f0b8'); call(a, 'mood', 'happy'); say('gem', { vol: 0.26, pan: pan(a) }); hud?.pop(a, '+' + e.n, 'heal'); break;
      case 'shield': a.u.shield += e.n || 0; signs.shield(a, S); say('lantern', { vol: 0.35, pan: pan(a), pitch: 1.1 }); break;
      case 'guard': P.dot(D.ring, m[0], m[1], m[2], 0, 0, 0, 0.8 + a.r * 0.6, 0, a.fam.c2); a.guard = true; break;
      case 'dodge': P.spray(D.puff, a.x, a.y + 0.1, a.z, 7, 1, 0.6, { color: a.fam.dust }); break;
      case 'lift': { const c = e.up > 0 ? '#ffe39a' : '#9fb4d8'; for (let i = 0; i < 6; i++) P.stroke(K.beam, [a.x + R(a.r), a.y + (e.up > 0 ? 0 : a.h * 1.4), a.z + R(a.r)], [a.x + R(a.r), a.y + a.h * 0.5, a.z], [a.x, a.y + a.h * 0.8, a.z + R(a.r)], [a.x + R(a.r), a.y + (e.up > 0 ? a.h * 1.5 : 0), a.z + R(a.r)], { width: 0.6, delay: i * 0.05, color: c }); hud?.pop(a, t('duel.' + e.stat) + (e.up > 0 ? ' ▲' : ' ▼'), e.up > 0 ? 'up' : 'down'); say(e.up > 0 ? 'check' : 'glide', { vol: 0.25, pan: pan(a) }); break; }
      case 'push': a.kvx += (a.side ? site.ux : -site.ux) * 3; a.kvz += (a.side ? site.uz : -site.uz) * 3; hud?.pop(a, t('duel.later'), 'down'); break;
      case 'status': a.status = e.status; a.tick = 0; hud?.pop(a, t.of(STATUSES[e.status].name), 'status'); if (e.status === 'sleepy') act(a, 'sit'); say('song_miss', { vol: 0.3, pan: pan(a) }); break;
      case 'hurt': a.left = e.left; act(a, 'hit'); P.spray(D.flame, m[0], a.y + a.h * 0.3, m[2], 6, 0.9, 0.8, { spread: a.r * 0.6, scale: 0.8 }); hud?.pop(a, e.n, 'burn'); say('steam', { vol: 0.3, pan: pan(a) }); still = Math.max(still, 0.04); break;
      case 'free': a.status = null; P.spray(D.twinkle, m[0], m[1], m[2], 6, 0.6, 0.7, { spread: a.r }); call(a, 'mood', 'calm'); break;
      case 'tired': tire(a); break;
      case 'sign': show.sign(a, e.shape); shot(a, 0.45, 1.12, 0, -0.05); later(1.5, () => shot(null)); break;
      case 'open': show.open(a, true); break;
      case 'shut': show.open(a, false); break;
      case 'broken': show.clear(); show.pose(a, 'broken'); hud?.pop(a, t('duel.broken'), 'open'); say('bounce', { vol: 0.6, pan: pan(a), pitch: 0.45 }); nod(0.6); dust(a, 14, 1.6); break;
      case 'part': show.clear(); if (a.open) show.open(a, false); a.status = null; a.fam = FAM[e.family]; a.left = Math.min(a.left, (3 - e.part) / 3); roar(a, FAMILIES[e.family].color); break;
      default:
    }
  }
  function roar(a, color) { // a part of it is done: the lens goes back until all of it is in the picture, it roars, and it is somebody else
    show.pose(a, 'roar'); shot(a, 0.5, 1.45, 0, -0.04); say('call', { vol: 0.7, pan: pan(a), species: a.f.species, stage: 1, pitch: 0.4 }); say('gong', { vol: 0.45, pitch: 0.5 }); const m = mid(a, 0.7);
    for (let i = 0; i < 4; i++) later(0.35 + i * 0.22, () => { P.dot(D.wave, a.x, a.y + 0.08, a.z, 0, 0, 0, 2 + i * 1.6, 0, color); P.dot(D.ring, m[0], m[1], m[2], 0, 0, 0, 1.4 + i, 0, color); nod(0.35); }); P.spray(D[a.fam.dot], m[0], m[1], m[2], 24, 3, 2.4, { spread: a.r, color, scale: 2 }); later(0.5, () => { for (const q of team0()) act(q, 'hit'); cheer('wave', 0.9); }); later(2.2, () => shot(null));
  }
  const team0 = () => list.filter(a => !a.side && !a.out);
  function tire(a) { // it has had enough: a small hop back, and it sits down with a sigh. Nobody is hurt
    if (a.out) return; a.out = true; a.left = 0; a.status = null; a.mv = null; signs.free(a);
    if (a.giant) { show.clear(); if (a.open) show.open(a, false); a.tip = 0; show.pose(a, 'bow'); shot(a, 0.45, 1.25); say('gong', { vol: 0.4, pitch: 0.7 }); later(0.7, () => { nod(0.7); dust(a, 18, 2); }); return; } // it bows
    const d = a.side ? 1 : -1; call(a, 'mood', 'worried'); shot(a, 0.45, 0.82); move(a, a.hx + site.ux * d * 0.4, a.hz + site.uz * d * 0.4, 0.42, { arc: 0.24, ease: 'out', turn: false, then: () => { act(a, 'sit'); call(a, 'mood', 'sad'); dust(a, 6); nod(0.25); say('bounce', { vol: 0.3, pan: pan(a), pitch: 0.7 }); P.dot(D.steam, a.x, a.y + a.h, a.z, 0, 0.4, 0, 0.5, 0.35); P.dot(D.steam, a.x + 0.1, a.y + a.h, a.z, 0.1, 0.4, 0, 0.4, 0.7); } });
  }
  async function single(e) {
    const a = e.i === undefined ? null : by(e.s, e.i);
    switch (e.k) {
      case 'start': break;
      case 'turn': if (a) { if (a.guard) { a.guard = false; signs.free(a); } act(a, 'hop'); hud?.turn(e.s, e.i); await wait(0.28); } break;
      case 'row': hud?.row(e.order, true); await wait(0.18); break;
      case 'skip': if (a) { act(a, 'sleep'); hud?.pop(a, t('duel.skips'), 'status'); say('song_miss', { vol: 0.25, pan: pan(a), pitch: 0.7 }); await wait(1.5); act(a, 'wake'); await wait(0.35); } break;
      case 'change': await swap(e); break;
      case 'lantern': await toss(e); break;
      case 'end': break;
      default: if (a) { effect(e, a); await wait(WAITS[e.k] ?? (e.k === 'tired' ? (a.giant ? 2.4 : 1.1) : 0.42)); }
    }
  }
  async function tell(l) {
    const mine = run; for (let i = 0; i < l.length; i++) { const e = l[i]; if (e.k === 'move') { let j = i + 1; while (j < l.length && !NEXT[l[j].k]) j++; await perform(e, l.slice(i + 1, j)); i = j - 1; } else await single(e); if (!on || mine !== run) return false; }
    for (const a of list) { a.left = a.f.hp / a.f.max; a.u.shield = a.f.shield || 0; a.status = a.out ? null : a.f.status?.id || null; } return true; // what we show is what is true
  }

  // ------------------------------------------------------------ another one comes in
  const place = (a, side) => { const d = side ? 1 : -1, k = site.gap / 2; a.hx = site.x + site.ux * d * k; a.hz = site.z + site.uz * d * k; a.hy = a.sole ?? ground(a.hx, a.hz, site.y); };
  const bench = (s, n = 0) => { const d = s ? 1 : -1, k = site.gap / 2 + 1.5 + n * 0.5; return [site.x + site.ux * d * k - site.vx * (0.9 + n * 0.4) * d, site.z + site.uz * d * k - site.vz * (0.9 + n * 0.4) * d]; };
  async function swap(e) {
    const a = by(e.s, e.out), c = F.sides[e.s][e.i]; if (a) { const d = e.s ? 1 : -1, l = (a.r + 0.75) * d, q = [a.hx + site.ux * d * 1.9 + site.vx * l, a.hz + site.uz * d * 1.9 + site.vz * l]; /* the one that goes leaves behind you, the other one comes from the free side: they never stand in each other */ hud?.dropLife(a); if (a.out) act(a, 'wake'); move(a, q[0], q[1], 0.62, { run: true, then: () => { if (a.own) tween(0.35, k => call(a, 'fade', 1 - k), () => gone(a)); else gone(a); } }); }
    hud?.word(null); await Promise.race([Promise.resolve(beasts.ready?.(c.species) ? null : beasts.load?.(c.species)).catch(() => {}), new Promise(r => setTimeout(r, 5000))]); if (!on) return; if (a) await wait(0.34); if (!on) return;
    const b = asShown(actor(c, null, e.s)), q = bench(e.s, 0); list.push(b); place(b, e.s); hud?.life(b); if (b.own) { b.x = q[0]; b.z = q[1]; b.y = ground(b.x, b.z, site.y); call(b, 'fade', 0); size(b, 1); tween(0.3, k => call(b, 'fade', k)); P.spray(D.rise, b.x, b.y + 0.1, b.z, 10, 0, 0, { color: b.fam.c2 }); P.dot(D.pool, b.x, b.y + 0.06, b.z, 0, 0, 0, 1 + b.r, 0, b.fam.c); } else { const z = b.B.root.position; b.x = z.x; b.y = z.y; b.z = z.z; }
    b.yaw = b.want = Math.atan2(b.hx - b.x, b.hz - b.z); if (!e.s) cheer('cheer', 0.8); say('go', { vol: 0.3 }); shot(b, 0.4, 0.86); move(b, b.hx, b.hz, 0.7, { run: true, ease: 'out', then: () => { ahead(b); act(b, 'call'); dust(b, 5); say('call', { vol: 0.45, pan: pan(b), species: c.species, stage: c.stage }); call(b, 'mood', 'keen'); } }); await wait(1.3); shot(null);
  }
  function gone(a) { shown.set(a.side + ':' + a.f.i, { left: a.left, status: a.status }); list = list.filter(q => q !== a); hud?.dropLife(a); if (a.giant) show.undress(a.B); if (a.own) { scene.remove(a.B.root); if (a.B.ghost) a.B.dispose(); else try { beasts.free?.(a.B); } catch { /* gone already */ } } else { call(a, 'mood', 'calm'); call(a, 'walk', 0); } }

  // ------------------------------------------------------------ the lantern: a bow through the air, it opens, the animal goes in as light, and then it sways
  function lampOf(kind) { // two halves of paper with ribs and a rim, a tassel, 0.5 m
    const [skin, rim, light] = LAMPS[kind] || LAMPS.paper, tint = (g, f) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position, c = new Float32Array(n.count * 3), q = new THREE.Color(); for (let i = 0; i < n.count; i++) { q.set(typeof f === 'function' ? f(n.getX(i), n.getY(i), n.getZ(i)) : f); c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
    const half = s => { const l = [[0.09, 0.2], [0.17, 0.155], [0.225, 0.08], [0.24, 0]].map(([x, y]) => new THREE.Vector2(x, y * s)); if (s < 0) l.reverse(); else l.reverse(); const g = new THREE.LatheGeometry(l, 20); if (s < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } g.computeVertexNormals(); }
      const ribs = tint(g, (x, y, z) => (Math.abs(Math.sin(Math.atan2(z, x) * 5)) < 0.16 ? rim : skin)); return THREE.mergeGeometries([ribs, tint(new THREE.CylinderGeometry(0.095, 0.095, 0.035, 16).translate(0, 0.205 * s, 0), rim), tint(new THREE.TorusGeometry(0.238, 0.011, 6, 28).rotateX(Math.PI / 2), rim), ...(s > 0 ? [tint(new THREE.TorusGeometry(0.045, 0.011, 6, 14).translate(0, 0.262, 0), rim)] : [tint(new THREE.CylinderGeometry(0.012, 0.028, 0.1, 7).translate(0, -0.26, 0), rim)])]); };
    const mat = look.toon({ kind: 'plain', vertexColors: true, glow: 0.42, side: THREE.DoubleSide }), g = new THREE.Group(), low = new THREE.Mesh(half(-1), mat), top = new THREE.Group(), lid = new THREE.Mesh(half(1), mat); low.castShadow = lid.castShadow = true; top.position.z = -0.23; lid.position.z = 0.23; top.add(lid); g.add(low, top); g.name = 'duel_lantern'; scene.add(g);
    return { g, top, light, open(k) { top.rotation.x = -1.9 * k; }, gone() { scene.remove(g); low.geometry.dispose(); lid.geometry.dispose(); } };
  }
  async function toss(e) {
    const b = front(1), a = front(0), mine = run; if (!b) return; if (bag && bag[e.lantern] > 0) bag[e.lantern]--; hud?.word(t.of(LANTERNS[e.lantern]?.name), LAMPS[e.lantern]?.[2]); lamp?.gone(); const L = lamp = lampOf(e.lantern), h = me || a, hand = [h.x, h.y + 1.5, h.z], top = [b.x, b.y + b.h + 0.75, b.z], S1 = 1.15 + b.h * 0.12; L.g.scale.setScalar(0.001); L.g.position.set(...hand);
    if (p) p.yaw = Math.atan2(b.x - h.x, b.z - h.z); cheer('wave', 1.1); shot(b, 0.2, 0.96); later(0.12, () => say('pick', { vol: 0.4 })); tween(0.3, k => L.g.scale.setScalar(Math.max(0.001, 0.8 * back(k)))); await wait(0.42); if (mine !== run) return;
    say('dive', { vol: 0.35, pitch: 1.2 }); const n = 16; for (let i = 0; i < n; i++) { const k = i / n; P.dot(D.mote, mix(hand[0], top[0], k), mix(hand[1], top[1], k) + 1.5 * 4 * k * (1 - k), mix(hand[2], top[2], k), R(0.1), -0.1, R(0.1), 1.2, k * 0.8, L.light); }
    tween(0.8, k => { L.g.position.set(mix(hand[0], top[0], k), mix(hand[1], top[1], k) + 1.5 * 4 * k * (1 - k), mix(hand[2], top[2], k)); L.g.rotation.set(k * TAU, k * 5, 0); L.g.scale.setScalar(mix(0.8, S1, k)); }, () => L.g.rotation.set(0, V.yaw + Math.PI, 0)); call(b, 'mood', 'worried'); call(b, 'lookAt', ...top); await wait(0.84); if (mine !== run) return;
    // it opens, and the animal becomes light
    say('lantern', { vol: 0.5, pan: pan(b) }); shot(b, 0.45, 0.8); tween(0.22, k => L.open(back(k))); P.dot(D.glow, ...top, 0, 0, 0, 1.6, 0, L.light); P.dot(D.star, ...top, 0, 0, 0, 1, 0, '#fffdf0'); for (let i = 0; i < 4; i++) bow(K.beam, top, [b.x + R(b.r), b.y + 0.1, b.z + R(b.r)], 0, R(0.4), { width: 1.4, delay: i * 0.05, color: L.light }); P.dot(D.pool, b.x, b.y + 0.06, b.z, 0, 0, 0, 1.4 + b.r, 0.05, L.light);
    tween(0.45, k => call(b, 'glow', 1.6 * k)); await wait(0.4); if (mine !== run) return; swirl(K.silk, b, b.r + 0.3, b.h + 0.6, 2, { width: 0.8, color: L.light, color2: '#ffffff', step: 0.08 }); say('crystal_in', { vol: 0.5 }); P.spray(D.gather, ...top, 22, 1.2 + b.r, 0.8, { color: L.light });
    tween(0.55, k => { const q = into(k); size(b, Math.max(0.03, 1 - q)); b.up = (b.h + 0.6) * q; b.spin = q * 5; }, () => { b.hid = true; call(b, 'fade', 0); L.open(0); P.dot(D.star, ...top, 0, 0, 0, 0.9, 0, L.light); say('pop', { vol: 0.35, pitch: 0.8 }); }); await wait(0.6); if (mine !== run) return; hud?.hide(b, true);
    const y0 = b.y + 0.27 * S1; tween(0.5, k => { const q = k < 0.55 ? 1 - into(k / 0.55) : 0.16 * 4 * ((k - 0.55) / 0.45) * (1 - (k - 0.55) / 0.45); L.g.position.y = mix(y0, top[1], q); }, () => { P.spray(D.puff, b.x, b.y + 0.05, b.z, 6, 0.9, 0.4, { scale: 0.6 }); say('bounce', { vol: 0.35, pitch: 0.8 }); }); shot({ ...b, h: 0.5, up: 0, kx: 0, kz: 0 }, 0.85, 0.6, 0.05, 0.02); await wait(0.75); if (mine !== run) return;
    for (let i = 0; i < e.sways; i++) { const s = i % 2 ? -1 : 1; say('chime', { vol: 0.3, pitch: 0.75 + i * 0.16 }); P.dot(D.glow, b.x, y0, b.z, 0, 0, 0, 0.8 + i * 0.25, 0, L.light); P.dot(D.wave, b.x, b.y + 0.05, b.z, 0, 0, 0, 0.4 + i * 0.1, 0.05, L.light); tween(0.85, k => { const q = Math.sin(k * TAU) * (1 - k * 0.45) * 0.5 * s; L.g.rotation.z = q; L.g.position.x = b.x - Math.cos(L.g.rotation.y) * q * 0.25; L.g.position.z = b.z + Math.sin(L.g.rotation.y) * q * 0.25; }); if (me && X) X.face = 'wow'; await wait(1.05); if (mine !== run) return; }
    if (e.caught) { // it stays: the light goes on
      b.out = true; b.caught = true; say('friend', { vol: 0.6 }); say('gong', { vol: 0.3 }); P.dot(D.star, b.x, y0, b.z, 0, 0, 0, 1.6, 0, '#fffdf0'); P.dot(D.pool, b.x, b.y + 0.06, b.z, 0, 0, 0, 2.6, 0, L.light); for (let i = 0; i < 3; i++) { P.dot(D.glow, b.x, y0, b.z, 0, 0, 0, 1.8, i * 0.4, L.light); P.dot(D.wave, b.x, b.y + 0.06, b.z, 0, 0, 0, 0.9 + i * 0.5, i * 0.12, L.light); } P.spray(D.rise, b.x, b.y + 0.05, b.z, 26, 0, 0, { color: L.light }); P.spray(D.twinkle, b.x, y0, b.z, 16, 1.6, 2, { color: '#fff3c4' }); P.spray(D.petal, b.x, y0 + 0.3, b.z, 16, 1.6, 3.2, { color: ['#ffc9d6', '#fff0d8', '#ffdf9a'] }); tween(1.4, k => { L.g.position.y = y0 + 0.5 * smooth(k); L.g.rotation.z = 0; }); cheer('cheer', 2.4, 'happy'); if (a) { act(a, 'happy'); call(a, 'mood', 'happy'); } await wait(1.5); }
    else { say('pop', { vol: 0.5, pitch: 1.1 }); tween(0.14, k => L.open(1.2 * k)); P.dot(D.star, b.x, y0, b.z, 0, 0, 0, 1.2, 0, L.light); P.spray(D.puff, b.x, b.y + 0.2, b.z, 10, 1.4, 0.8, { scale: 0.8 }); P.spray(D.twinkle, b.x, y0, b.z, 8, 1.4, 1.4, { color: L.light }); b.hid = false; call(b, 'fade', 1); call(b, 'lookAt', null); hud?.hide(b, false); tween(0.4, k => { size(b, Math.max(0.05, back(k))); b.up = 0.7 * 4 * k * (1 - k); b.spin = 0; call(b, 'glow', 1.6 * (1 - k)); }, () => { b.up = 0; size(b, 1); dust(b, 6); nod(0.3); tween(0.5, q => { b.spin = Math.sin(q * Math.PI * 7) * 0.22 * (1 - q); }, () => { b.spin = 0; }); call(b, 'mood', 'keen'); }); later(0.15, () => { const g = L; tween(0.35, k => { g.g.position.y = y0 + k * 1.2; g.g.scale.setScalar(Math.max(0.001, S1 * (1 - k))); g.g.rotation.z = k * 4; }, () => { g.gone(); if (lamp === g) lamp = null; }); }); cheer('sad', 1, 'wow'); await wait(1.15); }
    shot(null);
  }

  // ------------------------------------------------------------ you: at your place behind yours, and glad or worried with it
  const cheer = (clip, sec, f = null) => { if (!X || !(Math.hypot(p?.vx || 0, p?.vz || 0) < 0.6)) return; X.anim = clip; X.fade = 0.18; X.face = f || undefined; const n = cheer.n = (cheer.n || 0) + 1; later(sec, () => { if (cheer.n === n) { X.anim = null; delete X.face; } }); };
  const go = { x: 0, z: 0 };
  function steer(r) {
    go.x = go.z = 0; if (!on || !p || !site) return go; let k = 1;
    if (phase === 'intro') { const dx = site.px - p.x, dz = site.pz - p.z, d = Math.hypot(dx, dz); if (d > 0.3 && T < 3.2) { k = clamp(d / 1.6, 0.25, 0.8); go.x = dx / d * k; go.z = dz / d * k; } } else if (Math.hypot(r.x, r.z) > 0.05) { heading(view?.now?.yaw ?? V.yaw, r.x, r.z, go); if (X?.anim) { X.anim = null; delete X.face; } }
    for (const a of list) { const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1, room = a.r + 0.6, v = (go.x * dx + go.z * dz) / d; if (d < room && v > 0) { go.x -= dx / d * v; go.z -= dz / d * v; } } // round them, not through them
    const dx = p.x - site.x, dz = p.z - site.z, d = Math.hypot(dx, dz), v = (go.x * dx + go.z * dz) / (d || 1); if (d > (site.gap > 6 ? 9 : 7) && v > 0) { go.x -= dx / d * v; go.z -= dz / d * v; } return go;
  }

  // ------------------------------------------------------------ coming together, and the end
  const greet = a => { act(a, 'call'); call(a, 'mood', 'keen'); const m = mid(a, 1.05); P.dot(D.ring, m[0], m[1], m[2], 0, 0, 0, 0.45, 0.05, a.fam.c2); say('call', { vol: 0.5, pan: pan(a), species: a.f.species, stage: a.f.stage }); };
  async function intro(told1) { // told1: { name, before, after, lost } of a trainer
    phase = 'intro'; say('gong', { vol: 0.3 }); o.audio?.music?.('battle'); view?.glide?.(1.5);
    for (const a of list) { ahead(a); const far = Math.hypot(a.hx - a.x, a.hz - a.z); if (a.fresh) { call(a, 'fade', 0); tween(0.35, k => call(a, 'fade', k)); P.spray(D.rise, a.x, a.y + 0.1, a.z, 10, 0, 0, { color: a.fam.c2 }); } if (far > 0.25) move(a, a.hx, a.hz, clamp(far / 3.6, 0.45, 1.5), { run: true, then: () => { ahead(a); dust(a, 3); } }); }
    P.dot(D.wave, site.x, site.y + 0.06, site.z, 0, 0, 0, 3, 0.7, '#fff3d2'); await wait(0.6); if (!on) return; const [a, b] = [front(0), front(1)]; if (b) greet(b); await wait(0.25); if (a && on) greet(a); await wait(0.25); if (!on) return; if (me) site.stand = Math.atan2(site.x - me.x, site.z - me.z); /* from here on the picture turns with you, also when a wall kept you from your place */ hud?.start(F); if (b?.giant) { roar(b, FAMILIES[b.f.family].color); await wait(1.4); if (!on) return; } if (told1?.before) { hud?.talk(told1.name, told1.before); await wait(1.5); if (!on) return; } phase = 'show';
  }
  async function stow() { await wait(1.1); const L = lamp; if (L) { say('crystal_fly', { vol: 0.4 }); const q = L.g.position.clone(), h = me || a; tween(0.7, k => { L.g.position.set(mix(q.x, h.x, smooth(k)), mix(q.y, h.y + 1.2, k) + 1.2 * 4 * k * (1 - k), mix(q.z, h.z, smooth(k))); L.g.scale.setScalar(mix(1.15, 0.1, into(k))); }); } await wait(0.75); } // the lantern with your new friend flies to you
  async function ending(told, says) {
    const r = F.result, a = front(0), b = front(1), win = r.how === 'beaten' || r.how === 'caught'; phase = 'end'; hud?.end(); const learnt = async () => { const q = await told; if (on) hud?.learnt({ ...r, ...(q?.xp ? { xp: q.xp, learned: q.learned } : {}) }, F); if (on && says && r.how !== 'left') hud?.talk(says.name, q?.hint ? t.of(q.hint) : win ? says.after : says.lost); }; // what the server says about it is better, when it is there in time
    signs.end(); o.audio?.music?.(win ? 'win' : null);
    if (r.how === 'beaten' && b?.giant) { // it bowed: all of it in the picture, and yours beside it
      shot(b, 0.35, 1.3, 0.25); cheer('cheer', 2.6, 'happy'); if (a) { act(a, 'happy'); call(a, 'mood', 'happy'); P.spray(D.rise, a.x, a.y + 0.05, a.z, 12, 0, 0, { color: a.fam.c2 }); } P.spray(D.twinkle, b.x, b.y + b.h * 0.5, b.z, 26, b.r, 2.4, { color: b.giant.glow, scale: 1.6 }); learnt(); await wait(3);
    } else if (r.how === 'beaten' && a) { // proud
      shot(a, 0.8, 0.72, 0.5, -0.06); cheer('cheer', 2.6, 'happy'); ahead(a); await wait(0.35); if (!on) return; act(a, 'happy'); call(a, 'mood', 'happy'); say('confetti', { vol: 0.3 }); P.spray(D.petal, a.x, a.y + a.h, a.z, 16, 1.4, 3, { color: ['#ffc9d6', '#fff0d8', '#ffdf9a'] }); P.spray(D.rise, a.x, a.y + 0.05, a.z, 12, 0, 0, { color: a.fam.c2 }); learnt(); await wait(0.7); if (!on) return; greet(a); await wait(says ? 2 : 0.9);
    } else if (r.how === 'caught') { shot(a, 0.4, 0.86); if (a) act(a, 'happy'); learnt(); await stow(); }
    else if (r.how === 'lost') { // no shame: you sit down together, and the other one comes to look
      const s = a || b; shot(me ? { ...s, x: (s.x + me.x) / 2, z: (s.z + me.z) / 2 } : s, 0.6, b?.giant ? 1.15 : 0.84); cheer('sit', 3.4, 'half'); if (b?.giant) { show.clear(); show.pose(b, 'shut'); call(b, 'mood', 'calm'); } else if (b) { call(b, 'mood', 'calm'); const d = line(b, a || b); later(0.5, () => move(b, b.hx + d.x * Math.max(0, d.l - b.r - (a?.r || 0) - 0.45), b.hz + d.z * Math.max(0, d.l - b.r - (a?.r || 0) - 0.45), 1.3, { run: true, then: () => { act(b, 'happy'); if (a) { act(a, 'wake'); call(a, 'mood', 'calm'); P.spray(D.twinkle, ...mid(a), 8, 0.5, 0.8, { spread: a.r, color: '#d8ffd8' }); } } })); } learnt(); await wait(2.2);
    } else { if (b) act(b, 'hop'); await wait(0.5); }
  }

  // a wild one that has had enough stays with you for a moment: one lantern, with a better chance. throwing(kind) -> { ok, sways } of the server
  async function once(throwing) {
    const b = front(1); if (!b) return false; if ((w.camera.aspect || 1.7) < 0.9) shot(b, 0.5, 0.82); else shot(null); call(b, 'mood', 'calm'); call(b, 'lookAt', p?.x ?? 0, (p?.y ?? 0) + 1.2, p?.z ?? 0); await wait(0.5); if (!on) return false;
    phase = 'ask'; speed = 1; fast = false; hud?.offer(F, bag); const c = await new Promise(r => { answer = r; }); if (!on) return false; phase = 'show'; hud?.rest(); call(b, 'lookAt', null);
    const r = c.lantern ? await throwing(c.lantern).catch(() => null) : null; if (!on) return false;
    if (r) { act(b, 'wake'); b.out = false; await toss({ lantern: c.lantern, sways: r.sways, caught: r.ok }); if (!on) return false; }
    if (r?.ok) { hud?.learnt({ how: 'caught', xp: [] }, F); await stow(); return true; }
    b.out = false; act(b, 'wake'); call(b, 'mood', 'happy'); await wait(0.35); if (!on) return false; greet(b); act(b, 'hop'); await wait(1.1); return false; // it says goodbye and goes home
  }

  // ------------------------------------------------------------ the whole fight
  const S = { P, D, K, later, tween, move, home, front: ahead, face, mid, team: s => list.filter(a => a.side === s), ground, act, call, push: () => {}, nod, say, pan, get T() { return T; }, get site() { return site; }, get list() { return list; }, freeze: s => { still = Math.max(still, s); } }; // what the signature moves may use
  const show = createGiantShow({ scene, beasts, S, hud: () => hud, t });
  async function play({ seed = 1, mine, theirs, kind = 'wild', skill, foe = null, at = null, catching = null, bag: lamps = null, odds = null, settle = null, says = null, again = null }) {
    if (on) stop(); const my = ++run; on = true; phase = 'load'; T = 0; queue = []; tweens = []; still = 0; slow = speed = 1; fast = false; list = []; bag = lamps ? { ...lamps } : null; bump = bumpV = 0; const end = new Promise(r => { done = r; });
    F = createField({ seed, mine, theirs, kind, skill, catching }); const f = [0, 1].map(s => F.sides[s][F.front[s]]);
    await Promise.race([Promise.all(f.map(q => Promise.resolve(GIANT[q.species] ? show.load(q) : beasts.ready?.(q.species) ? null : beasts.load?.(q.species)).catch(() => {}))), new Promise(r => setTimeout(r, 7000))]); if (!on || my !== run) return end;
    (async () => {
      const A = actor(f[0], null, 0), h = me || { x: 0, y: 0, z: 0 }; let B; if (foe?.B) { B = actor.call(null, f[1], null, 1); if (B.own) { scene.remove(B.B.root); beasts.free?.(B.B); } B.B = foe.B; B.own = false; B.r = (foe.B.r || 0.4) * B.big; B.h = (foe.B.h || 0.7) * B.big; } else B = actor(f[1], null, 1); list = [A, B]; shown.clear(); [mine, theirs].forEach((l, s) => l.forEach((q, i) => shown.set(s + ':' + i, { left: q.left ?? 1, status: null }))); for (const a of list) asShown(a); for (const a of list) { if (a.big > 1 && a.own) size(a, 1); whole(a); }
      const gap = B.giant ? clamp(3 + A.r + B.r, 5, 9) : clamp(2.3 + (A.r + B.r) * 1.2, 2.8, 6), q = at && [at.x, at.y, at.z].every(Number.isFinite) ? { ...at, mid: true } : foe && [foe.x, foe.y, foe.z].every(Number.isFinite) ? foe : { x: h.x, y: h.y, z: h.z + 3 }; let S1; if (B.giant && Number.isFinite(at?.yaw)) { const ux = -Math.sin(at.yaw), uz = -Math.cos(at.yaw), k = at.stands ? gap / 2 : 0, x = at.x - ux * k, z = at.z - uz * k; S1 = { x, z, y: ground(x, z, at.y), ux, uz, vx: -uz, vz: ux, k: 1, stone: null, gap, a: Math.atan2(ux, uz), cost: 0 }; if (at.stands) B.sole = at.y; } // it looks along at.yaw, you stand across from it. stands: at is its own feet, else the middle
      else S1 = await findSite(q, h, gap, B.r); if (!on || my !== run) return; site = S1;
      place(A, 0); place(B, 1); site.yaw = site.a + SKEW;
      const pr = A.r + 0.62; site.px = hero.hx = A.hx - site.ux * 0.25 - site.vx * pr * SIDE; site.pz = hero.hz = A.hz - site.uz * 0.25 - site.vz * pr * SIDE; hero.hy = A.hy; /* beside yours, at the edge of the picture */ site.stand = Math.atan2(site.x - site.px, site.z - site.pz);
      for (const a of list) { const z = a.B.root.position; if (a.own || !a.side && (Math.abs(z.y - site.y) > 1.6 || Math.hypot(z.x - site.x, z.z - site.z) > 16)) { /* a friend still on another floor comes at once */ const b = bench(a.side); a.x = a.side ? a.hx : b[0]; a.z = a.side ? a.hz : b[1]; a.y = ground(a.x, a.z, site.y); a.yaw = Math.atan2(a.hx - a.x, a.hz - a.z) || 0; a.fresh = true; } else { a.x = z.x; a.y = z.y; a.z = z.z; a.yaw = a.B.root.rotation?.y || 0; } a.want = a.yaw; }
      const nav = pack()?.nav; if (nav) nav.song = { x: site.x, y: site.y, z: site.z, r: site.gap / 2 + 3.6, good: (x, z) => ((x - A.hx) * site.vx + (z - A.hz) * site.vz) * SIDE < -pr - 0.45 && Math.hypot(x - site.x, z - site.z) > 2 }; /* your other friends watch from beside you, not in front of the lens */ if (X) X.look = [site.x, site.y + 0.6, site.z]; signs.ready(list.flatMap(a => a.f.moves.map(m => m.id))); Object.assign(L0, { yaw: 0, pitch: 0, hands: 0, round: 0, near: 1, see: 1, seeT: 0, open: 1, lift: 0, room: 1, first: true, fx: site.x, fy: site.y + 0.6, fz: site.z, fd: 7 }); Object.assign(now, { k: 0, zoom: 1, yaw: 0, pitch: 0, x: 0, y: 0, z: 0 }); shot(null);
      hud = globalThis.document && root ? createDuelUi({ root, t, faces, camera: w.camera, say, pick, odds: odds && (k => odds(k, F)) }) : null; for (const a of list) hud?.life(a); ears(true);
      await intro(says); if (!on || my !== run) return; if (!await tell(F.opening || [])) return;
      while (!F.done) {
        phase = 'ask'; speed = 1; fast = false; shot(null); if (F.need === 'change' && front(0) && !front(0).out) tire(front(0)); hud?.ask(F, bag); const c = await new Promise(r => { answer = r; }); if (!on || my !== run) return; phase = 'show'; const l = F.act(c); if (!l) { hud?.no(); continue; } hud?.rest(); if (!await tell(l)) return;
      }
      speed = 1; const told = settle ? Promise.race([Promise.resolve(settle(F.log, F.result)).catch(() => null), new Promise(r => setTimeout(r, 2500))]) : null; await ending(told, says); if (!on || my !== run) return; const heard = await told, got = again && F.result.how === 'beaten' && Object.values(bag || {}).some(n => n > 0) && await told ? await once(again) : false; if (!on || my !== run) return; finish({ choices: F.log, result: got ? { ...F.result, how: 'caught' } : F.result, F, told: heard });
    })().catch(e => { console.error(e); if (on && my === run) finish(null); });
    return end;
  }
  // from the button to the last line. n: { wild: the animal as wilds.js knows it } or { trainer: 'meadow.easy', x, y, z }
  async function meet(n) {
    const { store } = o, q = n.wild, all = o.wild?.(), f = await store.do('fight', q ? { wild: q.id } : n.giant ? { giant: n.giant } : n.guard ? { guard: n.guard } : { trainer: n.trainer }), B = q ? all?.at?.(q.id) : null, z = B?.root.position, luck = q ? f.luck || {} : null, lamps = null; let a = null; // a fight is only a fight: lanterns are thrown outside it (echo/throw.js)
    if (q) all?.hold?.(q.id, true);
    try {
      const T = GUARD[n.guard] || TRAINER[n.trainer], g = GIANT[n.giant]; a = await play({ ...f, says: T ? { name: t.of(T.name), before: t.of(T.before), after: t.of(T.after), lost: t.of(n.guard ? GUARD_LOST : LOST) } : g ? { name: t.of(g.name), after: t.of(g.note), lost: t('duel.carried') } : null, foe: n.giant && n.B ? { id: n.giant, B: n.B, x: n.x, y: n.y, z: n.z } : q ? { /* a wild one: wild.near also gives its body B, but not where it stands */ id: q.id, B, x: z?.x ?? q.x, y: z?.y ?? q.y, z: z?.z ?? q.z } : null, at: q ? null : n.ring || { x: n.x, y: n.y, z: n.z, yaw: n.yaw, stands: n.stands }, catching: lamps ? catchingOf(luck) : null, bag: lamps, odds: (k, F) => catchChance({ ...oddsIn(luck, { foe: F.done ? { ...F.foe, left: 0 } : F.foe, best: Math.max(...F.sides[0].map(u => u.level)), lantern: k }), ...(F.done ? { beaten: true } : {}) }), again: lamps ? lantern => store.do('catch', { wild: q.id, lantern }) : null, settle: choices => store.do('fightEnd', { fight: f.fight, choices }) });
    } finally { if (q) { const w1 = all?.list?.get?.(q.id); if (a?.result.how === 'caught') all?.take?.(q.id); else if (w1?.b && B) all.nav?.put?.(w1.b, B.root.position.x, B.root.position.y, B.root.position.z, B.root.rotation?.y || 0); all?.hold?.(q.id, false); } }
    return a ? (n.giant ? { ...a.result, first: !!a.told?.first, hint: a.told?.hint || null, people: a.told?.people || null } : a.result) : null;
  }
  function pick(c) { if (!on || phase !== 'ask' || !answer) return false; const f = answer; answer = null; f(c); return true; }
  // a tap beside the buttons while they fight: go on a bit faster, until it is your turn again
  let tap = null; const down = e => { tap = e.target?.closest?.('button') ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp }; }, up = e => { if (tap && phase === 'show' && e.timeStamp - tap.t < 260 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 9) { fast = true; speed = FAST; } tap = null; };
  const ears = v => { const n = v ? 'addEventListener' : 'removeEventListener'; root?.[n]?.('pointerdown', down, true); root?.[n]?.('pointerup', up, true); };
  function update(dt, t0, L) {
    if (!on || phase === 'load' || !site) return; dt = Math.min(0.25, dt); let d = dt * speed * slow; if (still > 0) { const s = Math.min(still, dt); still -= s; d *= 1 - 0.95 * s / dt; } duel.pace = dt > 0 ? d / dt : 1;
    const n = Math.max(1, Math.ceil(d / 0.05)); for (let i = 0; i < n && on; i++) { const q = d / n; T += q; clock(); if (!on) return; poseAll(q, dt / n); signs.update(T, q); }
    if (p && phase !== 'intro' && Math.hypot(p.vx || 0, p.vz || 0) < 0.4) p.yaw = wrap(p.yaw + wrap(Math.atan2(site.x - p.x, site.z - p.z) - p.yaw) * (1 - Math.exp(-5 * dt)));
    show.update(d, front(0), list); P.update(d); camera(dt, L); if (on) hud?.update(dt, list);
  }
  function clean() {
    run++; on = false; phase = ''; queue = []; tweens = []; duel.pace = 1; answer = null; signs.end(true); show.drop(); P.clear(); hud?.close(); hud = null; lamp?.gone(); lamp = null; ears(false); if (X) { X.anim = null; delete X.look; delete X.face; } const nav = pack()?.nav; if (nav) nav.song = null;
    for (const a of list) { a.tip = a.spin = 0; call(a, 'place', a.x, a.y, a.z, a.yaw, 0); if (!a.caught) { call(a, 'fade', 1); size(a, 1); call(a, 'glow', 0); } call(a, 'lookAt', null); if (a.out && !a.own && !(a.giant && !a.B.standIn)) act(a, 'wake'); /* a giant that bowed stays down */ gone(a); } list = []; site = null;
  }
  function finish(r) { const f = done; done = null; clean(); o.audio?.music?.(null); f?.(r); }

  const duel = {
    play, meet, update, steer, pick, pace: 1, stop() { if (on) finish(null); }, get on() { return on; }, get phase() { return phase; }, get waits() { return phase === 'ask'; }, get field() { return F; }, get actors() { return list; }, get site() { return site; }, get hud() { return hud; }, get fast() { return fast; },
    dispose() { duel.stop(); signs.dispose(); show.dispose(); P.dispose(); },
  };
  return duel;
}
const SKEW = 0.38, SIDE = 1; // how far the eye stands beside yours; on which side you stand
