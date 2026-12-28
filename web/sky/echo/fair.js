// WOLKENTUIN, the lands: what turns, rides and plays at the fair. The numbers of the rides are in places/fair_rides.js (pure, the same for everybody);
// here they get their models, and you get a seat: walk up to a ride, press the one quiet button, and the lens sits where you sit. The thumb looks round,
// a small button with a word (or the jump key) goes from your own eyes to a look at yourself from further off, that follows you, to one from close by, and
// back to your eyes; the quiet button is the way out, at any moment.
//   const L = createFair(X)     X: see need_ in main.js. Called like echo/resto.js: update, near, busy, hands, pose, view, stop, first, where, dispose
import { createMates } from './fair_mates.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import * as R from '../places/fair_rides.js';
import { createScene } from './fair_scene.js';
import { createStalls } from './fair_stalls.js';
import { createFolks } from './fair_folk.js';
import { floorAt } from '../sim.js';
import { freeGround } from './fair_mates.js';
import { icon } from '../icons.js';

const { sin, cos, min, max, abs, PI, hypot, atan2, exp, floor, asin } = Math, TAU = PI * 2, V = THREE.Vector3;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, soft = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, wrap = a => a - TAU * Math.round(a / TAU);

// The train runs along the north edge, where the turtle's tall plates jut
// through the rails. Ease that rim in, and lower it at the turn into the loop.
// Travel gives this island its own shell geometry when it cuts out the dock.
function clearTrack(turtle) {
  const rim = turtle.getObjectByName('lt_shell');
  if (!rim) return;
  const unit = rim.scale.x;
  for (const mesh of rim.children) {
    const g = mesh.geometry, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      // The Fair faces west, so local +z is north and -x is east.
      const x = p.getX(i) * unit, z = p.getZ(i) * unit;
      if (z <= 24) continue;
      const r = hypot(x / 75, z / 55);
      if (r <= 1) continue;
      const shrink = 1 - 0.78 * (1 - 1 / r) * soft((z - 24) / 19);
      const dip = 4.2 * soft((z - 20) / 12) * soft((52 - z) / 10) * soft((-x - 35) / 15);
      p.setXYZ(i, x * shrink / unit, p.getY(i) - dip / unit, z * shrink / unit);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }
}

export async function createFair(X) {
  const { w, C, cam, ui, me, you, p, input, t } = X, group = new THREE.Group(), O = R.place(), Q = R.place(); group.name = 'fair'; w.scene.add(group); if (w.tier !== 'high') w.hush = 0.8; // so much stands here together: far grass and trees take their light form sooner
  let eye = null, T = X.W?.t || 0, shift = 0, night = 1, closed = false; // T: the clock of the world, but smooth
  const S = await createScene(X, group), say = (k, icon, ms = 2400) => ui.say(t('fair.' + k), { icon, ms }), told = new Set(), once = (k, icon, ms) => { if (!told.has(k)) { told.add(k); say(k, icon, ms); } };
  const sound = (n, o) => (X.sound?.play ? X.sound.play(n, o) : null), play = n => X.audio?.play?.(n);

  // ================================================================ the rides
  // wide: how you see yourself from further off: metres away, how high, how far round from right behind you, how fast it turns along (the ghost house has no room for it)
  // seat(r, o): where you sit now. eye: [up, ahead] from the seat, back: the same for the look at yourself. roll, pitch: how much of the leaning the lens takes along
  const P = R.POND, dockA = atan2(P.dock[0], P.dock[1]), dock = d => [P.x + sin(dockA) * d, P.z + cos(dockA) * d];
  const fast = R.coaster('fast'), calm = R.coaster('calm'), ghost = R.ghost(), CO = R.COASTER, G = R.GHOST;
  const standing = (track, n) => { let b = 0, q = 1e9; for (let i = 0; i < n; i++) { const u = (T + i * track.T / n) % track.T, d = u < track.stay - 0.7 ? 0 : track.T - u; if (d < q) { q = d; b = i; } } return { i: b, wait: q }; }; // which train you can get into, and in how many seconds
  const RIDES = {
    wheel: { wide: [8, 0.12, 2.35, 1], at: [R.WHEEL.x, 0.9, R.WHEEL.z + 3.6], r: 3.2, icon: 'sit', eye: [1.02, -0.3], back: [0.9, 4.7], face: true, fov: 66, roll: 0.4, down: 0.10, out: [R.WHEEL.x, 0.9, R.WHEEL.z + 4.2, 0], enter: r => { r.i = R.wheelNext(T + 1); }, seat: (r, o) => R.wheel(r.i, T, o) },
    carousel: { wide: [6.6, 0.12, 0.75, 4], at: [R.CAROUSEL.x, 0.45, R.CAROUSEL.z], r: 7.6, icon: 'sit', eye: [1.12, -0.05], back: [1.3, -2.95], side: 1.65, fov: 68, roll: 0.3, down: 0.12, enter: r => { let d = 1e9; for (let i = 0; i < R.CAROUSEL.n; i++) { R.mount(i, T + 0.5, O); const e = hypot(O.x - me.x, O.z - me.z); if (e < d) { d = e; r.i = i; } } }, seat: (r, o) => { R.mount(r.i, T, o); o.y += S.saddle(r.i); return o; }, leave: r => { const a = atan2(me.x - R.CAROUSEL.x, me.z - R.CAROUSEL.z); return [R.CAROUSEL.x + sin(a) * 8.2, 0, R.CAROUSEL.z + cos(a) * 8.2, a]; } },
    swing: { wide: [7, 0.16, 0.75, 4], at: [R.SWING.x, 0.5, R.SWING.z], r: 4.6, icon: 'swing', eye: [0.98, 0.05], back: [1.5, -2.7], fov: 70, roll: 0.55, down: 0.16, back_: 1, out: [R.SWING.x - 4.4, 0, R.SWING.z + 1.5, -PI / 2], enter: r => { let d = 1e9; for (let i = 0; i < R.SWING.n; i++) { R.chair(i, T + 1, O); const e = hypot(O.x - me.x, O.z - me.z); if (e < d) { d = e; r.i = i; } } }, rise: 1.1, seat: (r, o) => R.chair(r.i, T, o) },
    tower: { wide: [7.5, 0.14, 2.55, 1], at: [R.TOWER.x, 0.35, R.TOWER.z], r: 5.5, icon: 'jump', eye: [1.0, 0.1], back: [1.2, 3.4], face: true, fov: 72, roll: 0, down: 0.27, enter: r => { let q = 1e9; for (let i = 0; i < 4; i++) { const u = R.towerQ(i, T), d = u < R.TOWER.stay - 0.9 ? 0 : R.TOWER.T - u; if (d < q) { q = d; r.i = i; } } r.wait = q; }, seat: (r, o) => R.cabin(r.i, T, o), leave: r => { const a = r.i * PI / 2; return [R.TOWER.x + sin(a) * 4.4, 0, R.TOWER.z + cos(a) * 4.4, a]; } },
    fast: { wide: [7.5, 0.34, 0.62, 2.6], at: [CO.x + 2.6, 0.95, CO.z - 5], r: 2.4, name: 'coaster', icon: 'dive', label: 'fast', eye: [1.1, 0.2], back: [2.15, -3.1], side: 0.42, dip: 0.22, fov: 74, gust: 0.55, roll: 0.62, ahead: 5, down: 0.10, back_: 1, out: [CO.x + 2.8, 0.95, CO.z - 4.6, PI / 2], train: fast, n: CO.n, seat: (r, o) => { R.car(fast, r.i, CO.n, T, 0, o); return up(o, fast.seat); } },
    calm: { wide: [7, 0.34, 0.62, 2.2], at: [CO.x + 2.6, 0.95, CO.z + 2.6], r: 2.4, name: 'coaster', icon: 'sit', label: 'calm', eye: [1.1, 0.2], back: [2.15, -3.1], side: 0.42, dip: 0.22, fov: 68, gust: 0.3, roll: 0.22, flat: 0.62, ahead: 5, down: 0.10, back_: 1, out: [CO.x + 2.8, 0.95, CO.z + 2.6, PI / 2], enter: r => { r.t0 = T; S.calm = r; }, end: () => { S.calm = null; }, seat: (r, o) => { R.car(calm, 0, 1, T - r.t0, 0, o); return up(o, calm.seat); } },
    ghost: { at: [G.x - 0.6, 0, G.z + 14.4], r: 2.8, icon: 'sit', eye: [0.98, 0.12], back: [2.4, -2.0], side: 0.2, dip: 0.5, fov: 70, roll: 0, ahead: 1.6, down: 0.06, back_: 1, out: [G.x - 0.4, 0, G.z + 14.8, 0], train: ghost, n: G.n, seat: (r, o) => { R.car(ghost, r.i, G.n, T, 0, o); return up(o, ghost.seat); } },
    boats: { wide: [9, 0.5, 0, 2.6], at: [...dock(P.r + 0.6).slice(0, 1), 0.12, dock(P.r + 0.6)[1]], r: 2.6, icon: 'sit', eye: [1.14, 0.42], back: [2.5, -4.6], far: true, fov: 64, roll: 0.3, down: 0.12, out: [...dock(P.r + 0.9).slice(0, 1), 0.12, dock(P.r + 0.9)[1], dockA], enter: r => { const [x, z] = dock(P.r - 2.4); Object.assign(boat, { x, z, vx: 0, vz: 0, yaw: dockA + PI, w: 0, on: true, tip: 0, tipV: 0 }); once('steer', 'hand', 3000); }, end: () => { boat.on = false; }, seat: (r, o) => sail(o) },
  };
  const up = (o, k) => { o.x += o.u[0] * k; o.y += o.u[1] * k; o.z += o.u[2] * k; return o; };
  for (const k in RIDES) { const r = RIDES[k]; r.key = k; r.id = 'ride.' + k; r.words = [t('fair.in'), t('fair.' + (r.name || k)) + (r.label ? ': ' + t('fair.' + r.label).toLowerCase() : '')]; }

  // ---------------------------------------------------------------- your boat: the thumb says where to, the water does the rest
  const boat = { on: false, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, w: 0, tip: 0, tipV: 0, bumpT: 0 }, others = Array.from({ length: P.n }, () => ({ x: 0, z: 0, vx: 0, vz: 0, tip: 0, px: 0, pz: 0 })), stick = { x: 0, z: 0 };
  function sail(o) { o.x = boat.x; o.z = boat.z; o.y = P.y + 0.42 + 0.05 * sin(T * 1.6); const c = cos(boat.yaw), s = sin(boat.yaw); o.f[0] = s; o.f[1] = 0; o.f[2] = c; const a = boat.tip * 0.5; o.u[0] = -c * a; o.u[1] = 1; o.u[2] = s * a; o.v = hypot(boat.vx, boat.vz); return o; }
  function float(dt) {
    for (let i = 0; i < P.n; i++) { const b = others[i], k = exp(-dt * 0.9); R.sailor(i, T, O); b.vx *= exp(-dt * 1.6); b.vz *= exp(-dt * 1.6); b.x = (b.x + b.vx * dt) * k; b.z = (b.z + b.vz * dt) * k; b.px = O.x + b.x; b.pz = O.z + b.z; b.tip *= exp(-dt * 2); }
    for (let i = 0; i < P.n; i++) for (let j = i + 1; j < P.n; j++) { const a = others[i], b = others[j], dx = b.px - a.px, dz = b.pz - a.pz, d = hypot(dx, dz) || 1, k = 2.3 - d; if (k > 0) { a.vx -= dx / d * k * dt * 30; a.vz -= dz / d * k * dt * 30; b.vx += dx / d * k * dt * 30; b.vz += dz / d * k * dt * 30; } }
    if (!boat.on) return; const b = boat, m = hypot(stick.x, stick.z);
    // to the front is where the boat points: left and right turn it, forward and back sail
    b.w += (-stick.x * 1.9 - b.w) * (1 - exp(-dt * 4)); b.yaw = wrap(b.yaw + b.w * dt); const go = -stick.z > 0.15 ? 1 : stick.z > 0.4 ? -0.55 : abs(stick.x) > 0.3 ? 0.55 : 0, f = [sin(b.yaw), cos(b.yaw)], a = 5.2 * go * max(m, 0.4), along = b.vx * f[0] + b.vz * f[1], side = -b.vx * f[1] + b.vz * f[0], k1 = exp(-dt * 1.25), k2 = exp(-dt * 2.6);
    const l = along * k1 + a * dt, s = side * k2; b.vx = f[0] * l - f[1] * s; b.vz = f[1] * l + f[0] * s; b.x += b.vx * dt; b.z += b.vz * dt; b.bumpT -= dt; let hit = 0, dx = b.x - P.x, dz = b.z - P.z, d = hypot(dx, dz); const edge = P.r - 1.35;
    if (d > edge) { dx /= d; dz /= d; const v = b.vx * dx + b.vz * dz; b.x = P.x + dx * edge; b.z = P.z + dz * edge; if (v > 0) { b.vx -= dx * v * 1.55; b.vz -= dz * v * 1.55; hit = v; } }
    for (const o of others) { dx = o.px - b.x; dz = o.pz - b.z; d = hypot(dx, dz) || 1; if (d < 2.3) { dx /= d; dz /= d; const v = (b.vx - o.vx) * dx + (b.vz - o.vz) * dz, k = 2.3 - d; b.x -= dx * k * 0.5; b.z -= dz * k * 0.5; o.x += dx * k * 0.5; o.z += dz * k * 0.5; if (v > 0) { b.vx -= dx * v * 0.95; b.vz -= dz * v * 0.95; o.vx += dx * v * 1.1; o.vz += dz * v * 1.1; o.tip = 0.5; hit = max(hit, v); } } }
    for (const r of mates.boats) { dx = r.o.x - b.x; dz = r.o.z - b.z; d = hypot(dx, dz); if (d >= 2.3) continue; if (d < 0.05) { dx = Math.random() < 0.5 ? 1 : -1; dz = 0; d = 1; } dx /= d; dz /= d; const v = b.vx * dx + b.vz * dz, k = min(2.3 - d, 3 * dt); b.x -= dx * k; b.z -= dz * k; if (v > 0) { b.vx -= dx * v * 1.5; b.vz -= dz * v * 1.5; hit = max(hit, v); } } // a friend's boat: each phone moves its own
    b.tipV += (-b.tip * 60 - b.tipV * 6 + b.w * 6) * dt; b.tip += b.tipV * dt; if (hit > 0.5 && b.bumpT < 0) { b.bumpT = 0.25; b.tipV += clamp(hit, 0, 3) * 0.9; input.tick?.(14); sound('bump', { vol: clamp(hit / 3, 0.3, 1) }) || play('land'); w.fx?.burst?.('splash', b.x + b.vx * 0.1, P.y + 0.2, b.z, { n: 8 }); }
  }

  // ================================================================ sitting down, looking round, getting out
  const ride_ = { on: null, k: 0, look: { yaw: 0, pitch: 0, idle: 9 }, eyes: true, gone: 0, wait: 0 }, from = { x: 0, y: 0, z: 0 }; let near = null, lookT = 0, big = null;
  const lens = { shown: new THREE.Quaternion(), subject: null, progress: 0, k: 1, dur: 1, pos: new V(), q: new THREE.Quaternion(), fov: 50, was: new V(), wasQ: new THREE.Quaternion(), wasF: 50 }, M = new THREE.Matrix4(), E = new V(), D = new V(), U = new V(), Z = new V(), q1 = new THREE.Quaternion(), E3 = new V(), W3 = new V();
  const hold = dur => { lens.subject = null; lens.progress = 0; lens.k = 0; lens.dur = dur; lens.was.copy(w.camera.position); lens.wasQ.copy(w.camera.quaternion); lens.wasF = w.camera.fov; };
  // the three looks: 'eyes', 'wide' (further off, it follows you) and 'near'. taste: what you chose last, the next ride starts with it
  let taste = null, held = false; const NEXT = { eyes: 'wide', wide: 'near', near: 'eyes' }, WORD = { eyes: 'myeyes', wide: 'far', near: 'close' }, now = () => (ride_.wide ? 'wide' : ride_.eyes ? 'eyes' : 'near'), after = v => { const n = NEXT[v]; return n === 'wide' && !ride_.on?.def.wide ? 'near' : n; };
  const btn = typeof document === 'undefined' || !X.root?.append ? null : document.createElement('button'); let btnOn = null;
  if (btn) { btn.type = 'button'; btn.className = 'fr-see'; btn.addEventListener('click', e => { e.stopPropagation(); btn.blur(); turn(); }); btn.addEventListener('pointerdown', e => e.stopPropagation()); (ui.layer?.('fr-look') || X.root).append(btn); }
  function see(v) { if (v === 'wide' && !ride_.on.def.wide) v = 'near'; ride_.eyes = v === 'eyes'; ride_.wide = v === 'wide'; }
  function turn() { if (!ride_.on) return; const v = after(now()); see(v); taste = v; play('tap'); }
  function sign() { if (!btn) return; const k = ride_.on ? after(now()) : null; if (k === btnOn) return; btnOn = k; X.root.classList.toggle('is-ride', !!k); btn.classList.toggle('is-on', !!k); if (k) btn.innerHTML = `${icon('camera')}<b>${t('fair.' + WORD[k])}</b>`; }
  let camYaw = 0, whole = false; const CP = 0.25; // whole: at a stall nothing round you goes thin, else the counter under your bowl is gone
  function enter(def) {
    if (ride_.on || St.busy) return; const r = { def, i: 0, wait: 0, t: 0 }; if (def.train) { const s = standing(def.train, def.n); r.i = s.i; r.wait = s.wait; } def.enter?.(r);
    if (r.wait > 0.3) { pending = r; say('comes', 'sit', r.wait * 1000 + 400); return; }
    sit(r);
  }
  let pending = null;
  function sit(r) {
    pending = null; held = false; stick.x = stick.z = 0;
    input.surface?.(r.def.key === 'boats' ? 'steer' : 'look');
    Object.assign(from, { x: me.x, y: me.y, z: me.z, yaw: me.yaw }); Object.assign(ride_, { on: r, k: 0, wideK: 0, head: null, off: 0, lift: 0, down: 0 }); see(taste ?? (r.def.far ? 'near' : 'eyes')); ride_.eyesK = ride_.eyes ? 1 : 0; ride_.wideK = ride_.wide ? 1 : 0; Object.assign(ride_.look, { yaw: 0, pitch: 0, idle: 9 }); hold(1.15); cam.yaw = camYaw = me.yaw; cam.pitch = CP; play('tap'); if (r.def.train || r.def.key === 'calm') sound('whistle', { vol: 0.5 }); if (r.def.key !== 'boats') once('look', 'hand', 3000); }
  function leave() {
    const r = ride_.on; if (!r) return; const def = r.def, at = def.leave ? def.leave(r) : def.out, to = freeGround(C, at, crowd()); def.seat(r, O); const d = hypot(O.x - to[0], O.y - to[1], O.z - to[2]); def.end?.(r); D.set(0, 0, -1).applyQuaternion(w.camera.quaternion); cam.yaw = atan2(D.x, D.z); cam.pitch = CP; ride_.on = null; X.X.anim = null; near = null; lookT = 0.2; you.root.visible = true; input.surface?.();
    if (d > 6) { X.hop({ x: to[0], y: to[1], z: to[2], yaw: to[3] }); } else { p.x = to[0]; p.y = to[1] + 0.02; p.z = to[2]; p.yaw = to[3]; p.vx = p.vy = p.vz = 0; p.ground = null; hold(0.9); play('tap'); }
  }
  const crowd = () => { const l = []; for (const { a, go } of F.walkers || []) { l.push([a.x, a.z]); if (go) { go(T + 0.8, Q); l.push([Q.x, Q.z]); go(T + 1.6, Q); l.push([Q.x, Q.z]); } } for (const f of X.friends?.()?.figs?.values() || []) l.push([f.x, f.z]); return l; }; // who is there now, and where they walk to
  const OUT = { id: 'out', d: 0, x: 0, y: 0, z: 0, icon: 'back', label: t('fair.out'), use: () => leave() };
  const mates = createMates({ R, THREE, clock: () => T, mine: () => ride_.on, full: S.full, saddle: S.saddle });
  const F = createFolks(X, () => T), St = createStalls(X, { S, say, play, sound, clock: () => T }); St.env.hold = hold; St.env.back = yaw => { cam.yaw = yaw; cam.pitch = CP; hold(0.8); lookT = 0.3; near = null; };

  // the button: the nearest thing you can do
  function choose() {
    if (ride_.on || St.busy) return; let b = null, d = 1e9; for (const k in RIDES) { const r = RIDES[k], e = hypot(me.x - r.at[0], me.z - r.at[2]) / r.r; if (e < 1 && abs(me.y - r.at[1]) < 1.6 && e < d) { d = e; b = r; } }
    near = b ? { id: b.id, d: d * 1.2, x: b.at[0], y: b.at[1], z: b.at[2], icon: b.icon, label: b.words[0], name: b.words[1], use: () => enter(b) } : null; const s = St.near(me); if (s && (!near || s.d < near.d)) near = s;
  }
  function seatAt(o) { return ride_.on.def.seat(ride_.on, o); }

  // the lens, after everybody else had their say (ui.frames): from your seat
  function look(dt) {
    const c = w.camera, r = ride_.on; if (eye) { c.position.set(eye[0], eye[1], eye[2]); c.lookAt(eye[3], eye[4], eye[5]); c.fov = eye[6] || 50; c.updateProjectionMatrix(); c.updateMatrixWorld(); return; } if (lens.k < 1) lens.k = min(1, lens.k + dt / lens.dur); if (!r) { if (St.busy) { const f = St.lens(lens.pos, D); lens.q.setFromRotationMatrix(M.lookAt(lens.pos, D, U.set(0, 1, 0))); glide(c, lens.pos, lens.q, c.aspect < 0.85 ? f : f - 14); if (St.hides) you.root.visible = false; } else if (lens.k < 1) glide(c, E3.copy(c.position), q1.copy(c.quaternion), c.fov); return; }
    const L = ride_.look, dy = wrap(cam.yaw - camYaw), dp = cam.pitch - CP; cam.yaw = camYaw; cam.pitch = CP; if (abs(dy) + abs(dp) > 1e-5) { L.yaw = wrap(L.yaw + dy); L.pitch = clamp(L.pitch + dp, -1.25, 1.2); L.idle = 0; } else L.idle += dt;
    const def = r.def, turnBy = def.key === 'boats' ? 0 : 1; if (turnBy && hypot(stick.x, stick.z) > 0.2) { L.yaw = wrap(L.yaw - stick.x * 1.7 * dt); L.pitch = clamp(L.pitch + stick.z * 0.9 * dt, -1.25, 1.2); L.idle = 0; } if ((def.back_ || ride_.wide) && L.idle > 2.2) { const k = exp(-dt * 1.3 * soft((L.idle - 2.2) / 1.2)); L.yaw *= k; L.pitch *= k; } if (def.far && L.idle > 1.2) L.yaw *= exp(-dt * 2);
    seatAt(O); const s = def.back, lp = def.key === 'fast' ? O.loop : 0, flat = (def.flat ?? 1), f = D.set(O.f[0], O.f[1] * mix(flat, 1, lp), O.f[2]);
    if (def.ahead && lp < 1 && (def.train || def.key === 'calm')) { const T0 = def.key === 'calm' ? calm : def.train, q = def.key === 'calm' ? (T - r.t0) % calm.T : (T + r.i * T0.T / def.n) % T0.T, s0 = q < T0.stay ? 0 : R.along(T0, q - T0.stay); R.rail(T0, s0 + def.ahead, Q); E.set(Q.x - (O.x - O.u[0] * T0.seat), (Q.y - (O.y - O.u[1] * T0.seat)) * mix(flat, 1, lp), Q.z - (O.z - O.u[2] * T0.seat)).normalize(); f.lerp(E, 0.55 * soft(1 - lp) * soft(s0 / 6)); }
    f.normalize(); const rk = mix(def.roll ?? 1, 1, lp); U.set(O.u[0] * rk, mix(1, O.u[1], rk), O.u[2] * rk).normalize(); U.addScaledVector(f, -U.dot(f)).normalize(); Z.crossVectors(U, f); // Z: to your left
    // On the wheel and drop tower the close camera is in front of you.
    // Sweep it around the shoulder rather than flipping at the halfway point.
    ride_.eyesK = clamp(ride_.eyesK + (ride_.eyes ? dt : -dt) * (def.face ? 1 : 1.5), 0, 1);
    const e = soft(ride_.eyesK), upBy = mix(s[0], def.eye[0], e), arc = def.face ? PI * (1 - e) : 0;
    const a = L.yaw + arc + (def.side || 0) * (1 - e), b = L.pitch + def.down * (def.face ? 2 - e : 1) + (def.dip || 0) * (1 - e);
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    E.set(O.x, O.y, O.z).addScaledVector(U, upBy);
    if (def.face) {
      const on = def.eye[1] * e - s[1] * (1 - e) ** 1.5;
      E.addScaledVector(f, on * cos(arc)).addScaledVector(Z, on * sin(arc));
    } else {
      const on = mix(s[1], def.eye[1], e);
      E.addScaledVector(f, on * mix(ca, 1, e)).addScaledVector(Z, on * sa * (1 - e));
    }
    const d = D.copy(f).multiplyScalar(ca).addScaledVector(Z, sa).normalize(); lens.pos.copy(E); E.copy(d).multiplyScalar(cb).addScaledVector(U, -sb); U.multiplyScalar(cb).addScaledVector(d, sb); M.lookAt(Z.set(0, 0, 0), E, U); lens.q.setFromRotationMatrix(M);
    const tall = c.aspect < 0.85, v = O.v || 0; lens.fov = (tall ? def.fov : def.fov - 12) + (def.gust || 0) * clamp(v - 8, 0, 14) * soft(r.t / 2);
    ride_.wideK = clamp((ride_.wideK || 0) + (ride_.wide ? dt : -dt) * 1.3, 0, 1); if (def.wide && ride_.wideK > 0) wide(r, dt, tall, v, soft(ride_.wideK)); else ride_.head = null;
    glide(c, lens.pos, lens.q, lens.fov, dt);
    if (ride_.eyes && ride_.eyesK > 0.6 && ride_.wideK < 0.3 && lens.k > 0.75) you.root.visible = false; else if (ride_.k >= 1) { M.makeBasis(Z.set(O.u[1] * O.f[2] - O.u[2] * O.f[1], O.u[2] * O.f[0] - O.u[0] * O.f[2], O.u[0] * O.f[1] - O.u[1] * O.f[0]), U.set(...O.u), D.set(...O.f)); you.root.quaternion.setFromRotationMatrix(M); you.root.position.set(O.x - O.u[0] * 0.42, O.y - O.u[1] * 0.42, O.z - O.u[2] * 0.42); you.root.updateMatrixWorld(true); }
  }
  // from further off: behind you and a bit higher, always upright (also through the loop), and it turns along a little later than you do
  function wide(r, dt, tall, v, k) {
    const def = r.def, [far, high, round, quick] = def.wide, L = ride_.look, goal = atan2(O.f[0], O.f[2]), first = ride_.head == null, hall = r.def.name === 'coaster' ? soft((7 - abs(O.x - CO.x)) / 3) * soft(min((O.z - 2) * 1.6, 48 - O.z) / 8) : 0, near_ = 1 - 0.45 * hall; // in the station: closer, under the roof, until the lens is out of it as well
    const steep = r.def.name === 'coaster' ? asin(clamp(-O.f[1], 0, 1)) * 0.85 * soft((O.u[1] + 0.1) / 0.5) : 0; // downhill the track behind you is high: over it, not into it
    if (first) { ride_.head = goal; ride_.off = near_; ride_.down = steep; } else { ride_.head += wrap(goal - ride_.head) * (1 - exp(-dt * quick)) * soft((O.u[1] - 0.2) / 0.5) * soft((hypot(O.f[0], O.f[2]) - 0.2) / 0.5); /* upside down: it waits */ ride_.off += (near_ - ride_.off) * (1 - exp(-dt * 2)); ride_.down += (steep - ride_.down) * (1 - exp(-dt * 2.4)); }
    // On a round ride keep the wide view on the outside of its mast.
    // The full yaw range remains available from the seat.
    const orbit = def.key === 'tower' ? 0.85 : def.key === 'carousel' || def.key === 'swing' ? 1.2 : 0;
    // Both trains dip under the north cliff. Follow along its seaward face.
    const sea = def.name === 'coaster' ? soft((-O.z - 38) / 23) : 0;
    const ahead = ride_.head + round;
    const pan = def.name === 'coaster' ? mix(1.6, 0.13, sea) : orbit;
    const a = ahead + sea * wrap(1.43 - ahead) + (pan ? pan * sin(L.yaw) : L.yaw), b = clamp(high * (1 - hall * 0.35) + ride_.down + L.pitch, -0.15, 1.25), d = far * ride_.off * (tall ? 1.12 : 1), sx = sin(a), sz = cos(a), x = O.x - sx * cos(b) * d, z = O.z - sz * cos(b) * d; let y = O.y + 0.5 + sin(b) * d;
    const g = floorAt(C, x, z, 1.2, 0), need = g > -1e8 ? max(0, g + 0.8 - y) : 0; ride_.lift += (need - ride_.lift) * (first ? 1 : 1 - exp(-dt * (need > ride_.lift ? 10 : 2))); y += ride_.lift;
    W3.set(x, y, z); M.lookAt(W3, E3.set(O.x + sx * 1.2, O.y + 0.75, O.z + sz * 1.2), U.set(0, 1, 0)); q1.setFromRotationMatrix(M); lens.pos.lerp(W3, k); lens.q.slerp(q1, k); lens.fov = mix(lens.fov, (tall ? 64 : 52) + (def.gust || 0) * 0.5 * clamp(v - 8, 0, 14), k);
  }
  function glide(c, pos, q, fov, dt = 0) {
    const k = soft(lens.k), r = ride_.on;
    if (k < 1) {
      // Blend from the last orientation. A moving seat can turn past 180°
      // from the boarding point before the transition has finished.
      const step = (k - lens.progress) / (1 - lens.progress);
      c.quaternion.copy(lens.wasQ.slerp(q, step));
      lens.progress = k;
      c.position.copy(lens.was).lerp(pos, k);
      fov = mix(lens.wasF, fov, k);
    } else { c.position.copy(pos); c.quaternion.copy(q); }
    // A looping car or a drag can take the two views past opposite directions.
    // Cap angular speed across that seam, including on slow frames.
    if (r && lens.subject === r) {
      lens.shown.rotateTowards(c.quaternion, 4.8 * dt);
      c.quaternion.copy(lens.shown);
    } else { lens.subject = r; lens.shown.copy(c.quaternion); }
    if (abs(c.fov - fov) > 0.02) { c.fov = fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
  }
  let lantern = null; const AH = new V(); // night.js has just hung your lantern: out of sight it goes away with you, and in the ghost house the train has a lamp of its own
  function light() {
    if (!you.root.visible) { lantern ||= w.scene.getObjectByName?.('lantern') || null; if (lantern) lantern.visible = false; }
    if (ride_.on?.def.key !== 'ghost') return; const c = w.camera, p = c.position, k = clamp((10.4 - abs(p.x - G.x)) / 1.5, 0, 1) * clamp((8.6 - (p.z - G.z)) / 2, 0, 1); if (k > 0) { c.getWorldDirection(AH); w.look.torch?.(p.x + AH.x * 1.6, p.y + 0.5, p.z + AH.z * 1.6, 3.4 * k); }
  }
  const offFrame = ui.each(dt => { if (closed) return; dt = min(dt, 0.1); if (St.busy || whole) { whole = !!St.busy; w.playing = !whole; S.calmer = whole && w.tier !== 'high'; if (w.tier !== 'high') w.hush = whole ? 1.2 : 0.8; } look(dt); mates.lay(); light(); sign(); St.wear(dt, !you.root.visible); F.draw(dt); S.draw(dt); });

  // ---------------------------------------------------------------- what you hear and what happens on the way
  const noise = { whee: 0, wet: 0, boo: -1 }; const loop = (id, name, o) => X.sound?.loop?.(id, name, o);
  function way(r, dt) {
    const k = r?.def.key, train = k === 'fast' || k === 'calm'; if (!r) { if (noise.on) { noise.on = 0; loop('fr.chain', null); loop('fr.rush', null); loop('fr.engine', null); if (noise.song) X.sound?.song?.('fair'); noise.song = 0; } return; } if (!noise.on) { noise.on = 1; Object.assign(noise, { whee: 0, wet: 0, boo: -1 }); if (k === 'carousel') { X.sound?.song?.('carousel', { vol: 0.8 }); noise.song = 1; } }
    r.def.seat(r, O); const v = O.v || 0; if (train) { loop('fr.chain', O.f[1] > 0.22 && v < 8 && v > 0.4 ? 'chain' : null, { vol: 0.7 }); loop('fr.rush', v > 5 ? 'rush' : null, { vol: clamp((v - 4) / 16, 0, 1) }); if (O.f[1] < -0.45 && !noise.whee) { noise.whee = 1; sound('whee'); } if (O.f[1] > 0.3 && v < 6) noise.whee = 0; const wet = abs(O.x - 15.6) < 4 && abs(O.z + 68.2) < 2.4 && O.y < 10; if (wet && !noise.wet) { sound('splash'); input.tick?.(20); } noise.wet = wet; if (wet) w.fx?.burst?.('puff', O.x + O.f[0] * 2, O.y + 0.8, O.z + O.f[2] * 2, { n: 3 }); }
    else if (k === 'tower') { const fall = O.v > 6 && O.f; loop('fr.rush', O.v > 5 ? 'rush' : null, { vol: clamp(O.v / 16, 0, 1) }); if (fall && !noise.whee) { noise.whee = 1; sound('whee'); } if (O.v < 1) noise.whee = 0; } else if (k === 'swing') loop('fr.rush', 'rush', { vol: 0.3 }); else if (k === 'boats') loop('fr.engine', 'engine', { vol: 0.15 + 0.12 * v }); else if (k === 'ghost') { loop('fr.engine', v > 0.4 ? 'engine' : null, { vol: 0.35 }); const g = S.boo(r.i, T); if (g && g.i !== noise.boo) { noise.boo = g.i; sound('boo', { vol: 0.6 }); input.tick?.(14); if (g.i % 2 === 0) F.say(g, 'fair.boo', 1.5); } } void dt;
  }

  return {
    group, S, F, mates, mate: mates.mate, ride: ride_, turn, get look() { return now(); }, seek(d) { shift += d; T += d; if (ride_.on) ride_.on.t += d; }, settle() { lens.k = 1; ride_.k = 1; }, set eye(v) { eye = v; },
    probe(k, sec, dt = 1 / 60, how = null) { // how the lens itself moves on a ride, in numbers: nothing is drawn
      const c = w.camera, keep = T, r = { def: RIDES[k], i: 0, wait: 0, t: 5 }; if (r.def.train) r.i = standing(r.def.train, r.def.n).i; r.def.enter?.(r); ride_.on = r; ride_.k = 1; ride_.eyes = !r.def.far; ride_.eyesK = r.def.far ? 0 : 1; Object.assign(ride_.look, { yaw: 0, pitch: 0, idle: 9 }); Object.assign(ride_, { head: null, off: 0, lift: 0, down: 0, wide: false, wideK: 0 }); if (how) { see(how); ride_.eyesK = ride_.eyes ? 1 : 0; ride_.wideK = ride_.wide ? 1 : 0; } camYaw = cam.yaw = 0; cam.pitch = CP; lens.k = 1; const o = { v: 0, a: 0, turn: 0, jerk: 0, roll: 0, low: 1e9, high: -1e9 }, P0 = [], R3 = new V(); let q = null, d0 = 0;
      for (let i = 0; i < sec / dt; i++) { T += dt; r.t += dt; look(dt); const n = c.position.clone(); if (q) { const a = q.angleTo(c.quaternion) * 180 / PI; if (a > o.turn) { o.turn = a; o.turnAt = +(i * dt).toFixed(1); } o.jerk = max(o.jerk, abs(a - d0)); d0 = a; } q = c.quaternion.clone(); R3.set(1, 0, 0).applyQuaternion(q); o.roll = max(o.roll, abs(asin(clamp(R3.y, -1, 1))) * 180 / PI); o.low = min(o.low, n.y); o.high = max(o.high, n.y); P0.push(n); const l = P0.length; if (l > 2) { const v = P0[l - 1].distanceTo(P0[l - 2]) / dt; o.v = max(o.v, v); const e = P0[l - 1].clone().addScaledVector(P0[l - 2], -2).add(P0[l - 3]).length() / dt / dt; if (e > o.a) { o.a = e; o.aAt = +(i * dt).toFixed(1); } if (l > 4) P0.shift(); } }
      r.def.end?.(r); ride_.on = null; T = keep; for (const n in o) o[n] = +o[n].toFixed(2); return o;
    }, // for looking at the rides in pictures
    R, get T() { return T; }, enter: k => { const r = { def: RIDES[k], i: 0, wait: 0, t: 0 }; if (r.def.train) r.i = standing(r.def.train, r.def.n).i; r.def.enter?.(r); sit(r); }, rides: RIDES, stalls: St, boat,
    get busy() { return ride_.on ? ride_.on.def.key : St.busy; }, get near() { return ride_.on ? OUT : St.busy ? St.out : near; }, get view() { return ride_.on ? { dist: 4, up: 1 } : St.view; },
    update(dt, real, now) {
      // The rendered clock is already interpolated between physics ticks.
      // Step the boats at most 1/60 s at a time, keeping every slow frame.
      const goal = (now ?? X.W?.t ?? T + dt - shift) + shift, steps = max(1, Math.ceil(dt * 60 - 1e-8));
      const start = T;
      for (let i = 1; i <= steps; i++) { T = mix(start, goal, i / steps); float(dt / steps); }
      night = w.look.U?.night?.value ?? 1;
      const r = ride_.on; if (r) { r.t += dt; ride_.k = min(1, ride_.k + dt / (r.def.rise || 0.75)); }
      if (pending) { const q = pending.def, u = q.train ? standing(q.train, q.n) : null; if (hypot(me.x - q.at[0], me.z - q.at[2]) > q.r + 1.5) pending = null; else if (u ? u.wait < 0.2 : R.towerQ(pending.i, T) < R.TOWER.stay - 0.8) { if (u) pending.i = u.i; sit(pending); } }
      if ((lookT -= dt) < 0) {
        lookT = 0.12;
        choose();
        if (!big && (big = w.scene.getObjectByName?.('turtle'))) {
          clearTrack(big);
          if (w.tier !== 'high') big.traverse(o => { if (o.name === 'line') o.visible = false; });
        }
      }
      mates.update(dt); S.update(dt, T, { others, boat, ride: r, mates: mates.boats }); St.update(dt, T); F.update(dt, T, { busy: r ? r.def.key : St.busy }); way(r, dt);
    },
    pose(at, x) { const r = ride_.on; if (!r) { St.pose(at, x); return; } seatAt(O); const k = soft(ride_.k), yaw = atan2(O.f[0], O.f[2]), arc = sin(PI * k) * (0.35 + max(0, O.y - from.y) * 0.12); at.x = mix(from.x, O.x, k); at.y = mix(from.y, O.y - 0.42, k) + (k < 1 ? arc : 0); at.z = mix(from.z, O.z, k); at.yaw = wrap(from.yaw + wrap(yaw - from.yaw) * k); at.vx = at.vy = at.vz = 0; at.moving = false; x.x = at.x; x.y = at.y; x.z = at.z; x.yaw = at.yaw; x.anim = k > 0.35 ? 'sit' : 'rise'; },
    hands(r) { stick.x = r.x || 0; stick.z = r.z || 0; if (ride_.on) { if (r.jump && !held) turn(); held = !!r.jump; } else St.hands(r); },
    stop() { pending = null; if (ride_.on) leave(); St.stop(); }, async first() { await Promise.race([Promise.all([S.ready, F.ready]), new Promise(r => setTimeout(r, 6000))]); },
    where(n) {
      // The ride centre is a solid column. Start on its public approach.
      if (n === 'tower') return { x: R.TOWER.x - 3.8, y: 0, z: R.TOWER.z, yaw: PI / 2 };
      if (n === 'swing') return { x: R.SWING.x - 3.6, y: 0, z: R.SWING.z, yaw: PI / 2 };
      if (n === 'carousel') return { x: R.CAROUSEL.x + 6.7, y: 0.2, z: R.CAROUSEL.z, yaw: -PI / 2 };
      const r = RIDES[n]; if (r) { const a = r.out || [r.at[0] + r.r * 0.8, 0, r.at[2] + r.r * 0.3, 0]; return { x: r.at[0] * 0.7 + a[0] * 0.3, y: r.at[1], z: r.at[2] * 0.7 + a[2] * 0.3, yaw: PI }; } return St.where(n) || C.start; },
    dispose() { closed = true; if (ride_.on) input.surface?.(); btn?.remove(); X.root?.classList?.remove('is-ride'); w.hush = 0; offFrame(); mates.dispose(); way(null, 0); St.dispose(); F.dispose(); S.dispose(); group.removeFromParent(); },
  };
}
