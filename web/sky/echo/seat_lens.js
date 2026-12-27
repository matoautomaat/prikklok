// CHEN'S GARDEN: the lens while you sit at a table. Where there is room it looks at you from across the table: your face and your plate. Else, or with somebody in between, over one of your shoulders at your plate; it stays in the room,
// and once you are there it is yours: your finger turns it round the point between your head and your plate. Pure numbers, no three.js: tests/sky/seat_lens.test.mjs sits on every chair.
//   const L = createSeatLens({ cam, aspect(), walls(), folk() })      cam: camera.js; walls: solids of the course round you (cam.walls); folk: [{ x, y, z, h, r }] in metres of the world
//   L.start({ x, y, z, yaw, h, top, far, server })  server: [x, z] where who serves you will stand; tray: [x, z] what stands on the table (trayOf); the chair, in metres of the world (h: how high you sit, top: of the table, far: to the middle of the plate)      L.update(dt)      L.stop()
//   L.view  for cam.view, or null: { orbit, ease, turn(look) }   turn: what the finger did (main.js)
import { hit, clearOf } from './../lens.js';
import { spring, follow1, turn as wrap } from './../camera.js';
const { sin, cos, max, min, abs, hypot, atan2, PI, exp } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const EYE = 0.78, SHAPES = { wide: { dist: 2.5, fov: 50, pitch: 0.50 }, tall: { dist: 2.75, fov: 62, pitch: 0.52 } }, PAD = 0.24, NEAR = 0.9, SHOULDER = 0.95, FACE = 2.55, LIKES = 0.6; // FACE: across the table, a bit aside: your face and your plate; LIKES: how much rather that, when nothing is in the way
const FREE = [0.10, 1.12], TILTS = [0.36, 0.44, 0.50, 0.66, 0.84], SLOPE = 2.2, ASIDE = Array.from({ length: 32 }, (_, i) => (i / 32) * PI * 2 - PI).sort((a, b) => abs(abs(a) - FACE) - abs(abs(b) - FACE));

// from (x, y, z) backwards along yaw, pitch: how far until the lens is PAD from a wall, or under a ceiling
export function room(walls, x, y, z, yaw, pitch, far) {
  const c = cos(pitch), s = sin(pitch), dx = -sin(yaw), dz = -cos(yaw); let d = far;
  for (const w of walls) {
    if (w.gone && !w.lens || w.kind === 'ramp' || w.kind === 'land') continue; const r = w.r || 0, low = w.cy - w.h - PAD, high = w.cy + PAD; if (hypot(max(0, abs(x - w.cx) - (r || w.hx)), max(0, abs(z - w.cz) - (r || w.hz))) > far + PAD) continue;
    const over = abs(x - w.cx) < (r || w.hx) && abs(z - w.cz) < (r || w.hz); if (low > y && over) { d = min(d, (low - y) / max(s, 0.01)); continue; } // a ceiling
    const h = hit(w, x, z, dx, dz, d * c + 0.01, PAD) / c; if (h >= d) continue; const at = y + s * h; if (at > high) continue; if (at < low) { const up = (low - y) / max(s, 0.01); if (up < d && hit(w, x, z, dx, dz, up * c, PAD) < up * c) d = min(d, up); continue; } d = max(0.05, h);
  }
  return d;
}
// round a corner it does not leap: what is a bit aside already brings it closer
export function soft(walls, x, y, z, yaw, pitch, far) { let d = far; for (let i = -10; i <= 10; i++) { const q = abs(i) * 0.075 * SLOPE; if (q < d) d = min(d, max(room(walls, x, y, z, yaw + i * 0.075, pitch, far), room(walls, x, y, z, yaw + i * 0.075, pitch + 0.06, far) - 0.1) + q); } return d; }

// where the oil and the salt stand on a table (as art/sky/resto_in.py sets them, on the terrace in the middle): they are not to be before your plate. -> [x, z] of the site, or null
export function trayOf(id, tables, kinds) {
  const T = tables.find(q => q[0] === id); if (!T) return null; const out = typeof T[1] === 'number', [x, z, t, kind] = T.slice(out ? 1 : 2), K = kinds[kind]; if (out || K.r || kind === 'small') return [x, z];
  const e = (K.hx - 0.12) * (abs(sin(t)) < 0.5 ? (x > -2 || id === 'b4' ? 1 : -1) : z > 8 ? -1 : id === 'v3' || id === 'v5' ? 1 : 0); return [x + e * cos(t), z - e * sin(t)];
}
// where a point is in the picture: 0..1 from the left and from the top
export function shown(L, aspect, x, y, z) {
  const c = cos(L.pitch), s = sin(L.pitch), f = [sin(L.yaw) * c, -s, cos(L.yaw) * c], q = [x - (L.x - f[0] * L.dist), y - (L.y - f[1] * L.dist), z - (L.z - f[2] * L.dist)], r = [-cos(L.yaw), 0, sin(L.yaw)], u = [sin(L.yaw) * s, c, cos(L.yaw) * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], t = Math.tan(L.fov * PI / 360), deep = dot(q, f);
  return deep < 0.05 ? [9, 9] : [0.5 + dot(q, r) / deep / t / aspect / 2, 0.5 - dot(q, u) / deep / t / 2];
}
// does somebody stand or sit on the line from a to the lens
const blocks = (o, a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = dx * dx + dz * dz || 1, k = clamp(((o.x - a[0]) * dx + (o.z - a[2]) * dz) / l, 0, 1); return hypot(a[0] + dx * k - o.x, a[2] + dz * k - o.z) < (o.r || 0.24) && a[1] + (b[1] - a[1]) * k < o.y + o.h; };

// the way it glides there from what you saw (camera.js, take): how near it comes to a wall
const smooth = k => k * k * k * (k * (k * 6 - 15) + 10), mix = (a, b, k) => a + (b - a) * k;
export function passes(L, n, walls) { let m = 9; for (let i = 3; i < 15; i++) { const k = smooth(i / 15), p = max(0.03, mix(n.pitch, L.pitch, k)), w = n.yaw + wrap(L.yaw - n.yaw) * k, d = mix(n.dist, L.dist, k), c = cos(p) * d, q = mix(n.side || 0, 0, k); m = min(m, clearOf(walls, mix(n.x, L.x, k) - cos(w) * q - sin(w) * c, mix(n.y + (n.up || 0), L.y, k) + sin(p) * d, mix(n.z, L.z, k) + sin(w) * q - cos(w) * c, 0)); } return m; }
// the chair -> the best place for the lens
export function choose(s, aspect, walls, folk = [], now = null) {
  const F = SHAPES[aspect < 0.85 ? 'tall' : 'wide'], fx = sin(s.yaw), fz = cos(s.yaw), head = [s.x, s.y + s.h + EYE, s.z], plate = [s.x + fx * s.far, s.y + s.top + 0.02, s.z + fz * s.far], x = s.x + fx * s.far * 0.45, z = s.z + fz * s.far * 0.45, y = (head[1] + plate[1]) / 2 + 0.02, me = { x: s.x, z: s.z, y: s.y, h: s.h + 0.6, r: 0.23 };
  const near = folk.filter(o => hypot(o.x - s.x, o.z - s.z) < 3.2 && hypot(o.x - s.x, o.z - s.z) > 0.3); let best = null; const boy = s.server && { x: s.server[0], z: s.server[1], y: s.y, h: 1.65, r: 0.30 };
  for (const off of ASIDE) for (const pitch of TILTS) { // the likely ones first: most of the others then cost nothing
    const yaw = wrap(s.yaw + off), taste = min(0.45 * (abs(off) - SHOULDER) ** 2 + 1.6 * (pitch - F.pitch) ** 2, 0.9 * (abs(off) - FACE) ** 2 + 8 * (pitch - 0.44) ** 2 /* from above there is only hair */ - LIKES + (off > 0 ? 0.12 : 0) /* there the hand with the sticks is before your mouth */) + (now ? 0.05 * abs(wrap(yaw - now.yaw)) : 0); if (best && taste >= best.bad) continue; const want = abs(off) > 1.6 ? F.dist * 0.88 : F.dist, dist = min(want, soft(walls, x, y, z, yaw, pitch, want)), L = { x, y, z, yaw, pitch, dist, fov: F.fov }, c = cos(pitch) * dist, eye = [x - sin(yaw) * c, y + sin(pitch) * dist, z - cos(yaw) * c], a = shown(L, aspect, ...head), b = shown(L, aspect, ...plate);
    let bad = (want - dist) ** 2 * 1.1 + max(0, 1.25 - dist) * 6 + taste;
    if (blocks(me, plate, eye)) bad += 4; if (s.tray && blocks({ x: s.tray[0], z: s.tray[1], y: s.y, h: s.top + 0.13, r: 0.22 }, plate, eye)) bad += 1; for (const p of near) { if (blocks(p, plate, eye)) bad += 0.8; if (blocks(p, head, eye)) bad += 0.5; } for (const p of near) bad += 2.5 * max(0, 1.4 - hypot(p.x - eye[0], p.z - eye[2])); /* the back of a head fills the picture */ if (boy) { if (blocks(boy, plate, eye)) bad += 1.6; if (blocks(boy, head, eye)) bad += 1.6; }
    bad += 14 * (max(0, 0.47 - b[1]) + max(0, b[1] - 0.72) + max(0, 0.10 - a[1]) + max(0, 0.18 - b[0]) + max(0, b[0] - 0.80) + max(0, 0.15 - a[0]) + max(0, a[0] - 0.85));
    if (best && bad >= best.bad) continue; if (now && passes(L, now, walls) < 0.12) bad += 2.5; // last: this one is slow
    if (!best || bad < best.bad) best = { ...L, bad, off, want, head: a, plate: b };
  }
  return best;
}

export function createSeatLens({ cam, aspect = () => 1.8, walls = () => cam.walls || [], folk = () => [] }) {
  const orbit = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0.5, dist: 2, fov: 50, side: 0, up: 0, look: 0, shift: 0, gaze: 0, room: 0 }, S = { yaw: spring(0), pitch: spring(0), dist: spring(0), fov: spring(50) }; let on = null, zoom = 1, reach = 2, tall = false;
  const put = (k, v) => { S[k].x = v; S[k].v = 0; }, view = { orbit, ease: 400, turn(l) { // the finger, as in camera.js
    if (l.zoom) zoom = clamp(zoom * exp(l.zoom * 0.13), 0.6, 1.3); if (l.lookX || l.lookY) { cam.yaw = wrap(cam.yaw - l.lookX * 0.0046); cam.pitch = clamp(cam.pitch + l.lookY * 0.0036, ...FREE); cam.hands = 1.1; cam.swing = 0; } } };
  function aim(sec) { const b = choose(on, aspect(), walls(), folk(), cam.now); tall = aspect() < 0.85; reach = b.want; cam.yaw = b.yaw; cam.pitch = b.pitch; cam.swing = 0; Object.assign(orbit, { x: b.x, y: b.y, z: b.z, yaw: b.yaw, pitch: b.pitch, dist: b.dist, fov: b.fov }); put('yaw', b.yaw); put('pitch', b.pitch); put('dist', b.dist); put('fov', b.fov); cam.glide?.(sec * (abs(b.off) > 1.6 ? 1.6 : 1)); /* further round: calmer */ return b; }
  return {
    get view() { return on ? view : null; }, get on() { return on; }, orbit, get plate() { return on && [on.x + sin(on.yaw) * on.far, on.y + on.top + 0.05, on.z + cos(on.yaw) * on.far]; },
    start(s) { on = s; zoom = 1; return aim(1.25); },
    stop() { if (!on) return; on = null; cam.glide?.(0.7); },
    update(dt) {
      if (!on) return; if (aspect() < 0.85 !== tall) { aim(0.6); return; } // the phone is turned
      const F = SHAPES[tall ? 'tall' : 'wide']; follow1(S.yaw, S.yaw.x + wrap(cam.yaw - S.yaw.x), 22, dt); follow1(S.pitch, clamp(cam.pitch, ...FREE), 20, dt); follow1(S.fov, F.fov, 4, dt);
      const w = walls(), far = reach * zoom, goal = soft(w, orbit.x, orbit.y, orbit.z, S.yaw.x, S.pitch.x, far), hard = room(w, orbit.x, orbit.y, orbit.z, S.yaw.x, S.pitch.x, 9); follow1(S.dist, max(NEAR * 0.5, goal), goal < S.dist.x ? 24 : 3.5, dt); if (S.dist.x > hard) put('dist', hard);
      orbit.yaw = wrap(S.yaw.x); orbit.pitch = S.pitch.x; orbit.dist = S.dist.x; orbit.fov = S.fov.x;
    },
  };
}
