// CLOUD GARDEN: the camera. It stands behind you and looks where the way goes.
// It swings along by itself: half to where the way goes a little further on, half
// to where you are running, so you never have to turn it. It does not bob with a
// jump and never leans. Turn it with your thumb and it waits, then comes back.
// In the open world (C.open) there is no such way: it comes round behind you, the
// more you run sideways the sooner. Right towards it only with cam.round (main.js
// sets it when you keep pulling the stick down, and holds your direction meanwhile).
// cam.near = { x, z }: somebody is close to you. Then it comes nearer and steps
// aside a little, so you see the two of you next to each other.
// cam.sky: a land with something high in the air asks the lens to look up so much (radians; below 0: down), it goes there softly.
// cam.indoors = 0..1: between walls (ROOM), softly from one to the other. cam.walls = [solids]: a house is near; the lens never goes through these and never
// comes closer to them than a hand (lens.js): indoors it stays in the room with you, outside it stays outside. cam.view = { dist, up }: what you play there wants its own distance.
// cam.view.calm (a fight): what comes between only goes thin at first (world.js). Still there after so many seconds: then the lens steps aside, and only behind the land or a wall, or where it would stand in something, it comes closer.
//
// Everything it does is a handful of numbers (a point, a turn, a distance, a
// width) and each of them follows its goal like a well-damped spring. No
// three.js in here, so the whole thing can be tested without a picture.
import { Math } from './combat/rt_exact.js'; // SPEED: the same last digit on every phone
import { floorAt } from './sim.js';
import { lensAt, hit } from './lens.js';

export const AHEAD = Math.PI; // the way goes towards -z
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k;
export const turn = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const smooth = k => k * k * k * (k * (k * 6 - 15) + 10);

// The stick, seen from the camera, to a direction in the world: up is away from you.
export function heading(yaw, x, z, o) { const fx = Math.sin(yaw), fz = Math.cos(yaw); o.x = -fx * z - fz * x; o.z = -fz * z + fx * x; return o; }

// A spring that never overshoots, exact for any length of step. w: how quick.
export const spring = x => ({ x, v: 0 });
const slip = (v, most) => Math.max(-most, Math.min(most, v));
export function follow1(s, to, w, dt) { const d = s.x - to, b = s.v + w * d, e = Math.exp(-w * dt); s.x = to + (d + b * dt) * e; s.v = (s.v - b * w * dt) * e; return s.x; }

// ------------------------------------------------------------ what is in the way
const AWAY = 0.32; // so far the lens stays away from a wall
export const big = s => s.kind === 'land' || s.lens || (s.kind === 'cyl' ? s.r > 1.1 : Math.max(s.hx, s.hz) > 1.3) && (s.h > 0.7 || !!s.through || !!s.turns); // posts and thin things fade instead (world.js)
export function inside(s, x, y, z, PAD = AWAY) { // is this point in something, or right at it?
  let top, d;
  if (s.kind === 'land') { if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return false; top = s.top(x, z); if (y >= top + PAD || y <= top - s.h - PAD) return false; d = s.face ? s.sd(x, z, y) : s.sd(x, z); } // the height first: the edge of a big land is the slow question
  else if (s.kind === 'cyl') { d = Math.hypot(x - s.cx, z - s.cz) - s.r; top = s.cy; }
  else {
    let dx = x - s.cx, dz = z - s.cz;
    if (s.turns && s.cyaw) { // the castle's rotating beam and the park rim use local axes, as in sim.probe
      const co = Math.cos(s.cyaw), si = Math.sin(s.cyaw), u = dx * co - dz * si;
      dz = dx * si + dz * co; dx = u;
    }
    d = Math.max(Math.abs(dx) - s.hx, Math.abs(dz) - s.hz);
    top = s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * clamp((dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5, 0, 1) : s.cy;
  }
  return d < PAD && y < top + PAD && y > top - s.h - PAD;
}
// How far you can go from a in the direction of b before you meet something: 0..1.
clear.skip = false; // the walls of the house near you are for lens.js
clear.tight = false; // CAMERA: you stand right against something: it still counts, only without the room around it (the lens in a fight; the rules never use it)
clear.firm = false; // only what never opens around you: the land and walls
// a wall with hollow: true lets the lens through and nothing else: you are inside a tower whose wall is not drawn from outside (echo/demon/way.js)
// a wall with lens: false stops bodies and blows, but the lens of a fight looks through it (its wood goes thin): the Horned Gate, where you fight with your back against it
export function clear(C, ax, ay, az, bx, by, bz) {
  clear.wall = 0; clear.by = null;
  const l = Math.hypot(bx - ax, by - ay, bz - az), n = Math.ceil(l / 0.3);
  for (let i = 1; i <= n; i++) {
    const u = i / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u, z = az + (bz - az) * u;
    for (const s of C.near(x, z)) if ((!s.gone || s.lens) && !s.rail && !s.hollow && !(s.through?.on && !s.wall) && !(clear.skip && s.wall) && !(clear.tight && s.lens === false) && !(clear.firm && s.kind !== 'land' && !s.wall && !s.lens && !s.through) && big(s) && (clear.tight && inside(s, ax, ay, az) ? inside(s, x, y, z, 0) && !inside(s, ax, ay, az, 0) : inside(s, x, y, z) && !inside(s, ax, ay, az))) { clear.by = s; clear.wall = !s.through ? 0 : s.through.on ? 2 : 1; return (i - 1) / n; }
  }
  return 1;
}
// Is the lens itself in something? Then there is nothing to wait for.
const stuck = (C, x, y, z) => { for (const s of C.near(x, z)) if (!s.gone && !s.rail && !s.hollow && !s.through?.on && !(clear.tight && s.lens === false) && big(s) && inside(s, x, y, z)) return true; return false; };
// How long the arm can be when a rock or a tree in the way goes thin: up to the land or a wall, and never with the lens in something. least: what it is anyway
function arm(C, ax, ay, az, bx, by, bz, least) {
  clear.firm = true; let u = clear(C, ax, ay, az, bx, by, bz); clear.firm = false;
  while (u > least && stuck(C, ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u)) u -= 0.04;
  return Math.max(u, least);
}
export const PATIENCE = 0.15, FREE = 0.25; // so long in the way before the lens moves; so long free before it goes back
// the ground right under a point, only where you could stand: how high the lens must stay
function groundUnder(C, x, z, y) { let t = -1e9; for (const s of C.near(x, z)) if (!s.gone && s.kind === 'land' && !s.face && s.sd(x, z) < 0.4) { const h = s.top(x, z); if (h > t && y > h - s.h * 0.5) t = h; } return t; }

// ------------------------------------------------------------ where the way goes
// From the main line of the garden (its nodes): the turn and the slope towards a point some metres further on.
const lines = new WeakMap(), OUT = { yaw: AHEAD, slope: 0 };
function lineOf(C) { let l = lines.get(C); if (l) return l; l = (C.nodes || []).filter(n => !n.side).map(n => ({ x: n.x, y: n.y, z: n.z })); if (C.finish && l.length) l.push({ x: C.finish.x, y: C.finish.y, z: C.finish.z }); lines.set(C, l); return l; }
export function wayAt(C, x, y, z, far = 13) {
  OUT.yaw = AHEAD; OUT.slope = 0; const l = C && lineOf(C); if (!l || l.length < 2) return OUT;
  let best = 1e9, k = 0, u = 0; for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz || 1, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / q, 0, 1), d = Math.hypot(a.x + dx * t - x, a.z + dz * t - z); if (d < best - 0.01) { best = d; k = i; u = t; } }
  const px = mix(l[k].x, l[k + 1].x, u), pz = mix(l[k].z, l[k + 1].z, u); let left = far, i = k, cx = px, cz = pz, cy = l[k].y;
  while (left > 0 && i + 1 < l.length) { const b = l[i + 1], d = Math.hypot(b.x - cx, b.z - cz); if (d > left) { cx += (b.x - cx) * left / d; cz += (b.z - cz) * left / d; cy = b.y; break; } left -= d; cx = b.x; cz = b.z; cy = b.y; i++; }
  const ax = (cx - px) * 0.6 + (cx - x) * 0.4, az = (cz - pz) * 0.6 + (cz - z) * 0.4, d = Math.hypot(ax, az); if (d < 4) return OUT; // at the end: straight on
  OUT.yaw = AHEAD + clamp(turn(Math.atan2(ax, az) - AHEAD), -1.1, 1.1); OUT.slope = clamp((cy - y) / far, -0.6, 0.6); return OUT;
}

// ------------------------------------------------------------ the camera
export const SHAPE = { // for a screen that lies down, and for one that stands up
  wide: { dist: 7.2, pitch: 0.22, fov: 50, up: 1.35, look: 0.7, room: 1.5 }, // room: so far above it your feet may go before it comes along
  tall: { dist: 8.4, pitch: 0.28, fov: 64, up: 1.3, look: 0.75, room: 2.0 },
};
export const ROOM = { wide: { dist: 3.0, pitch: 0.2, fov: 58, up: 1.3, look: 0.3, room: 1.5 }, tall: { dist: 2.95, pitch: 0.2, fov: 68, up: 1.3, look: 0.3, room: 1.5 } }; // between walls: right behind you at the height of your eyes and a bit, with a wide view
export const ZOOM = [0.42, 2]; // the wheel: from close behind your shoulder to twice as far as usual
const LOW = 0.34, HIGH = 1.15; // indoors: so much above your head at least and at most (over the tables, under the beam of a door)
export function createCamera(camera) {
  const S = { x: spring(0), y: spring(0), z: spring(0), ax: spring(0), az: spring(0), yaw: spring(AHEAD), pitch: spring(0.25), dist: spring(7), fov: spring(50), tilt: spring(0), lift: spring(0), sink: spring(0), side: spring(0), slide: spring(0), free: spring(9), up: spring(0), sky: spring(0), db: spring(0), dr: spring(0) };
  const O = { back: 0, hard: 0, rise: 0, cap: 0, lean: 0 }, now = { x: 0, y: 0, z: 0, yaw: AHEAD, pitch: 0.25, dist: 7, fov: 50, side: 0, up: 1.4, gaze: 0.2, room: 0 }, O2 = { ...O }, from = { ...now }; let part = 1, takes = 1, lead = 0; // lead: how far ahead of you it looks between rocks (past a corner that grows, it does not leap). part: gliding over from another view
  const cam = { yaw: AHEAD, pitch: 0.25, zoom: 1, indoors: 0, walls: null, near: null, round: false, base: 0, stood: 0, hands: 0, hold: 0, wait: 0, aside: 0, swing: 0, dip: 0, dipV: 0, shake: true, now, asked: O }; // yaw, pitch: how the player holds it
  const put = (s, v) => { s.x = v; s.v = 0; }, both = {}, shape = () => { const k = camera.aspect < 0.85 ? 'tall' : 'wide', a = SHAPE[k], b = ROOM[k], i = cam.indoors; if (!i) return a; for (const q in a) both[q] = mix(a[q], b[q], i); return both; };

  // place the real camera from the handful of numbers
  function shoot(avenue = 0) {
    const e = Math.max(0.03, now.pitch), cp = Math.cos(e), sp = Math.sin(e), fx = Math.sin(now.yaw), fz = Math.cos(now.yaw), rx = -fz, rz = fx; // (rx, rz): to the right
    const hx = now.x + rx * now.side, hy = now.y + now.up, hz = now.z + rz * now.side, up = Math.min(0, now.pitch - e); // below that it only looks up
    let eyeX = hx - fx * cp * now.dist;
    if (avenue) {
      // The striped awnings project nearly two metres past the walls.
      // Ease the eye toward the aisle without steering the player's heading.
      const over = Math.max(0, Math.abs(eyeX) - 4.5);
      eyeX -= Math.sign(eyeX) * avenue * (over - 1.65 * Math.tanh(over / 1.65));
    }
    camera.position.set(eyeX, hy + sp * now.dist + cam.dip, hz - fz * cp * now.dist);
    const far = now.dist * cp + 3, old = -sp / cp * 3 + (now.look || 0) - Math.tan(up) * far, fit = sp * now.dist - Math.tan(now.gaze || 0) * far; // between walls the lens may go up while it still looks ahead (gaze)
    camera.lookAt(hx + fx * 3, hy + mix(old, fit, now.room || 0) + cam.dip * 0.4, hz + fz * 3);
    // shift: the picture itself moves up (a part of its height), for when a card covers the lower half
    const s = Math.round((now.shift || 0) * 1000), v = camera.view; if (camera.setViewOffset && (s ? !v?.enabled || v.offsetY !== s || Math.abs(v.fullWidth - camera.aspect * 1000) > 1 : v?.enabled)) { camera.fov = now.fov; if (s) camera.setViewOffset(camera.aspect * 1000, 1000, 0, s, camera.aspect * 1000, 1000); else camera.clearViewOffset(); }
    if (Math.abs(camera.fov - now.fov) > 0.02) { camera.fov = now.fov; camera.updateProjectionMatrix(); }
  }
  // the numbers of this moment go to now, or halfway there from the view before
  function take(dt, x, y, z, yaw, pitch, dist, fov, side, up, look, shift = 0, gaze = 0, room = 0) {
    if (part < 1) part = Math.min(1, part + dt / takes);
    const k = smooth(part), m = (a, b) => (k >= 1 ? b : mix(a, b, k));
    now.x = m(from.x, x); now.y = m(from.y, y); now.z = m(from.z, z); now.yaw = k >= 1 ? yaw : from.yaw + turn(yaw - from.yaw) * k; now.pitch = m(from.pitch, pitch); now.dist = m(from.dist, dist); now.fov = m(from.fov, fov); now.side = m(from.side, side); now.up = m(from.up, up); now.look = m(from.look || 0, look); now.shift = m(from.shift || 0, shift); now.gaze = m(from.gaze || 0, gaze); now.room = m(from.room || 0, room);
  }
  const glide = (sec = 1.1) => { Object.assign(from, now); part = 0; takes = sec; };

  // p: where the runner is drawn, with vx vy vz ground glide lift vine rail of the rules.
  // lookX, lookY: how far the player turned it since the last picture, in px.
  function follow(p, dt, { lookX = 0, lookY = 0, zoom = 0, C = null, still = false, snap = false } = {}) {
    const F = shape(), speed = Math.hypot(p.vx || 0, p.vz || 0), air = !p.ground && !p.rail, open = !!C?.open, friend = open && speed < 2.5 && !air ? cam.near : null;
    if (snap) { if (!open) cam.yaw = wayAt(C, p.x, p.y, p.z).yaw; cam.pitch = F.pitch; cam.hands = cam.swing = 0; cam.base = cam.stood = p.y; }
    // ---- the hands
    if (zoom) cam.zoom = clamp(cam.zoom * Math.exp(zoom * 0.13), ZOOM[0], ZOOM[1]); // stays as you left it, until you turn the wheel again
    if (lookX || lookY) { cam.yaw = turn(cam.yaw - lookX * 0.0046); cam.pitch = clamp(cam.pitch + lookY * 0.0036, -0.5, 1.15); cam.hands = 1.1; cam.swing = 0; }
    else if (cam.hands > 0) cam.hands -= dt;
    else if (p.vine?.face && !still) { // a rope that swings to and fro: look at where it brings you (face), not after every swing
      const d = turn(Math.atan2(p.vine.face.x - p.x, p.vine.face.z - p.z) - cam.yaw); cam.swing += (clamp(d * 1.6, -0.9, 0.9) - cam.swing) * (1 - Math.exp(-4 * dt)); cam.yaw = turn(cam.yaw + cam.swing * dt); cam.pitch += clamp((F.pitch - cam.pitch) * 1.2, -0.35, 0.35) * dt;
    }
    else if (cam.push != null && !still) { // you push a rock (peak_road.js): hardly any speed, but it comes round behind you
      const d = turn(cam.push - cam.yaw); cam.swing += (clamp(d * 1.9, -1.6, 1.6) - cam.swing) * (1 - Math.exp(-4 * dt)); cam.yaw = turn(cam.yaw + cam.swing * dt); cam.pitch += clamp((F.pitch - cam.pitch) * 1.2, -0.35, 0.35) * dt;
    }
    else if (open && !still && speed > 1.5) { // round behind you: a quarter turn takes about two seconds
      const d = turn(Math.atan2(p.vx, p.vz) - cam.yaw), on = Math.min(1, speed / 6), l = 7 / speed, g = air ? p.y : floorAt(C, p.x + p.vx * l, p.z + p.vz * l, p.y + 2.5), e = F.pitch - (g < p.y - 9 ? 0 : clamp((g - p.y) * 0.05, -0.12, 0.12)) - cam.pitch;
      let q = cam.round ? clamp((Math.abs(d) > 2.8 && cam.swing * d < 0 ? -d : d) * 1.9, -1.75, 1.75) : clamp(Math.sin(d) * (Math.abs(d) > 1.571 ? 0.75 : 1) * 1.1, -0.92, 0.92);
      // Across the park, a sideways run should follow a straight line.
      // Fade the automatic turn as the stick moves sideways. Keep manual
      // look and the deliberate pull-back turnaround available.
      if (!cam.round) {
        if (C.park) q *= air ? 0 : smooth(clamp((Math.cos(d) - 0.12) / 0.65, 0, 1));
        else if (air && !p.glide && !p.breeze && !p.vine) q *= 0.25; // line up a landing without the camera steering the jump
      }
      cam.swing += (q * on * (1 + 0.6 * cam.indoors) - cam.swing) * (1 - Math.exp(-3.5 * dt)); cam.yaw = turn(cam.yaw + cam.swing * dt); cam.pitch += clamp(e * 1.2, -0.35, 0.35) * dt;
    } else if (friend && !still) { // not right behind you, where you would hide them, and never behind the lens
      const b = turn(Math.atan2(friend.x - p.x, friend.z - p.z) - cam.yaw), a = Math.abs(b), s = b < 0 ? -1 : 1, d = a < 0.75 ? (a - 0.75) * s : a > 1.5 ? (a - 1.5) * s : 0;
      cam.swing += (clamp(d * 1.9, -0.8, 0.8) - cam.swing) * (1 - Math.exp(-4 * dt)); cam.yaw = turn(cam.yaw + cam.swing * dt); cam.pitch += clamp((F.pitch - 0.03 - cam.pitch) * 1.2, -0.35, 0.35) * dt;
    }
    else if (!still && speed > 1.5) { // along with you: to where the way goes, and half as far to where you run. Who runs back keeps the view
      const way = wayAt(C, p.x, p.y, p.z), off = turn(Math.atan2(p.vx || 0, p.vz || 0) - way.yaw), on = clamp((Math.cos(off) + 0.35) / 0.6, 0, 1), d = turn(way.yaw + clamp(off, -1.25, 1.25) * 0.5 * on - cam.yaw), e = F.pitch - clamp(way.slope * 0.4, -0.12, 0.14) - cam.pitch;
      cam.swing += (clamp(d * 2.1, -1.5, 1.5) * on * Math.min(1, speed / 6) - cam.swing) * (1 - Math.exp(-6 * dt)); cam.yaw = turn(cam.yaw + cam.swing * dt); cam.pitch += clamp(e * 1.2, -0.35, 0.35) * dt * Math.max(0.3, on);
    } else cam.swing *= Math.exp(-8 * dt);
    // ---- the height: of the ground you stood on, not of your feet
    // Keep an ordinary park jump inside one frame, including on wide screens.
    const was = cam.base, tight = C?.fall && S.free.x < 4 && !cam.indoors, room = cam.view?.room ? cam.view.room /* a spell that carries you up: it comes along sooner */ : tight ? Math.min(F.room, 0.3 * S.free.x) : C?.park ? 2 : F.room; // the sky castle, a tower close behind the lens: then it goes up with you, or you would jump out of the picture
    if (!air) cam.base = cam.stood = p.y;
    else if (p.breeze) cam.base = p.y; // the wind of the sky castle's rim turns you round fast: the lens goes along
    else if (p.vine || p.lift || p.glide || p.climb > 0 || p.sinking && !C?.fall) { cam.base += (p.y - cam.base) * (1 - Math.exp(-3 * dt)); if (p.y - cam.base > room) cam.base = p.y - room; }
    else { if (p.y - cam.base > room) cam.base = p.y - room; if (p.y < cam.base) cam.base = p.y; } // a double jump takes it along for the last bit, a fall all the way
    // ---- high above the next ground: look down a little, so you see where you land
    let drop = 0;
    if (air && C) { const k = speed > 1 ? 1 / speed : 0; let g = -1e9; for (let i = 0; i < 4; i++) g = Math.max(g, floorAt(C, p.x + (p.vx || 0) * k * i * 2.6, p.z + (p.vz || 0) * k * i * 2.6, p.y)); drop = g < -1e8 ? 3 : p.y - g; if (g < -1e8 && p.y < cam.stood - 5 && !C.fall) cam.base = Math.max(cam.base, cam.stood - 5); }
    const tilt = clamp((drop - 2.4) * 0.05, 0, 0.36), fast = clamp((speed - 7) / 5, 0, 1), W = 1 - Math.exp(-dt * 60);
    if (snap) {
      put(S.x, p.x); put(S.y, p.y); put(S.z, p.z); put(S.ax, 0); put(S.az, 0); put(S.yaw, cam.yaw); put(S.pitch, cam.pitch); put(S.dist, F.dist * cam.zoom); put(S.fov, F.fov); put(S.tilt, 0); put(S.sky, cam.sky || 0); put(S.lift, 0); put(S.sink, 0); put(S.free, F.dist * cam.zoom + 0.6); put(S.side, 0); put(S.slide, 0); put(S.db, 0); put(S.dr, 0); cam.dip = cam.dipV = 0; if (snap !== 'soft') part = 1; // soft: at once, but still gliding over from the view before
    }
    // ---- the springs. A spring is always 2/w seconds behind: what you run is added, so you stay in the middle
    const lx = follow1(S.ax, (p.vx || 0) * 0.17, 3.2, dt), lz = follow1(S.az, (p.vz || 0) * 0.1, 3.2, dt), w = 13, lag = snap ? 0 : 2 / w * 0.75;
    const x = follow1(S.x, p.x + (p.vx || 0) * lag, w, dt), z = follow1(S.z, p.z + (p.vz || 0) * lag, w, dt), sink = follow1(S.sink, snap ? 0 : air ? clamp((cam.base - was) / dt, C?.fall ? -20 : -14, 12) * (cam.base < was ? 0.2 : 0.15) : Math.min(0, clamp((cam.base - was) / dt, -12, 0) * 0.13), 9, dt), y = follow1(S.y, cam.base + sink, p.breeze || tight ? 16 : cam.view?.room ? 14 : S.y.x > cam.base + 1.2 || S.y.x < cam.base - 1.2 ? 9 : 5.5, dt); // in a fall, in steam and off a drum it goes along sooner
    let yw = follow1(S.yaw, S.yaw.x + turn(cam.yaw - S.yaw.x), 26, dt); // the short way round
    const pi = follow1(S.pitch, cam.pitch, 22, dt), ti = follow1(S.tilt, tilt, 3.2, dt), fov = follow1(S.fov, Math.max(F.fov + fast * 4, cam.view?.fov || 0), cam.view?.fov ? cam.view.fov > S.fov.x ? 6.5 : 1.2 : 2.6, dt); /* view.fov: a giant beside you in an upright picture: wide soon, narrow again slowly, so it does not pump (combat/view_giant_cam.js) */ let want = follow1(S.dist, cam.view?.dist ?? F.dist * cam.zoom + fast * (1.1 - cam.indoors) - (friend ? 2 - cam.indoors * 1.4 : open ? 0.5 : 0) * Math.min(1, cam.zoom), friend ? 1.9 : 2.6, dt);
    let pitch = pi - (cam.sky || S.sky.x ? follow1(S.sky, cam.sky || 0, 2.4, dt) : 0) + ti * (1 - clamp((pi - 0.5) / 0.4, 0, 1)); const ahead = C?.fall || cam.view?.slim ? clamp((S.free.x - 1.8) / 4, 0, 1) : 1; /* also beside a giant in an upright picture */ let X = x + lx * ahead, Z = z + lz * ahead, gaze = 0; /* the sky castle: with a tower close behind the lens it does not look ahead of you, or you would be out of the picture */ const park = !cam.view && C?.park;
    const walls = cam.walls || park?.lens, indoors = cam.indoors;
    // Looking along the boulevard, leave room for the arch and the palace.
    // Fade back to the usual framing on side streets and near a wall.
    const vista = park ? smooth(clamp(Math.min((20-Math.abs(x))/10,(z-25)/27,(-Math.cos(yw)-.25)/.66),0,1)) : 0;
    pitch -= vista * .124;
    if (park?.maze) {
      // Rise gradually to see the next turn over the hedges. Dragging
      // the camera still changes both axes throughout the maze.
      const m = park.maze, edge = Math.max(Math.abs(p.x - m.x - 1) - 11, Math.abs(p.z - m.z + 11.5) - 11.5);
      const k = smooth(clamp(1 - edge / 13, 0, 1));
      pitch += k * (0.62 - (pitch - F.pitch) * 0.4);
    }
    if (walls) { let dx = X - p.x, dz = Z - p.z, l = Math.hypot(dx, dz), m = mix(l, Math.min(l, 0.14), indoors); if (l > 0.01) { dx /= l; dz /= l; for (const s of walls) if (s.cy > p.y + 0.8 && s.cy - s.h < p.y + 1) m = Math.min(m, hit(s, p.x, p.z, dx, dz, m, C?.slip && !s.face ? 0.4 : undefined, p.y + 0.9)); if (C?.slip) m = lead = snap ? m : Math.min(m, lead + 1.6 * dt); X = p.x + dx * m; Z = p.z + dz * m; } } // what it looks at never runs ahead of you into a wall; in the caves it keeps more room than the lens needs, or the smallest bulge of the wall behind it would throw the lens forward
    // ---- never in the ground, never through a wall
    if (C) {
      const fx = Math.sin(yw), fz = Math.cos(yw), e = Math.max(0.03, pitch), hy = y + F.up, cx = X - fx * Math.cos(e) * want, cz = Z - fz * Math.cos(e) * want, cy = hy + Math.sin(e) * want;
      let need = 0; const eye = snap ? hy : Math.max(hy, camera.position.y + 0.8); for (let i = 2; i <= 4; i++) { const u = i / 4, g = groundUnder(C, mix(X, cx, u), mix(Z, cz, u), i === 4 ? eye : hy); if (g > -1e8) need = Math.max(need, (g + 1.0 - mix(hy, cy, u)) / u); } // a hill behind you: over it, not into it
      const calm = !!cam.view?.calm && !walls && !snap, own = !!cam.view?.calm && !snap && cam.view.steep; /* also between walls: on the mountain cam.walls is always there, and that is where the giants live */ /* CAMERA: in a fight it never climbs so far that it looks straight down, and it takes its time: fight_lens.js already looks for a side where no hill is in the way, and what is left brings it closer */
      const lift = follow1(S.lift, clamp(need, 0, own ? Math.max(0, Math.sin(cam.view.steep) - Math.sin(e)) * want : 5), need > S.lift.x ? own ? 6 : 12 : 3, dt); if (lift > 0.01) pitch = Math.max(pitch, Math.asin(clamp((Math.sin(e) * want + lift) / Math.max(want, 1), -1, 0.95)));
      // Something between you and the lens: step aside a little when that is enough, otherwise come closer. Softly:
      // what is still in the way for a moment dissolves (world.js), so there is never a reason to jump.
      clear.tight = !!own; const q = Math.max(0.03, pitch), ce = Math.cos(q) * want, up = hy + Math.sin(q) * want, ray = a => clear(C, p.x, hy, p.z, X - Math.sin(yw + a) * ce, up, Z - Math.cos(yw + a) * ce), step = 1.15 / want; clear.skip = !!walls; let free = ray(0), side = 0; const wall = clear.wall, firm = !!clear.by?.wall && !clear.by.through; /* a solid house, the hedge round the land: it never opens */ // the wall of a house: 1: there is no going through it, however near you stand. 2: you are indoors, the lens stays in the room as far as that gives a view; what is still before it opens (world.js)
      if (free === 1) { if (cam.hold <= 0) cam.wait = 0; } else if (calm && (cam.wait += dt) < PATIENCE && !stuck(C, X - Math.sin(yw) * ce, up, Z - Math.cos(yw) * ce)) free = 1;
      if (free < 1) { const l = ray(-step), r = ray(step); if (l === 1 || r === 1) { side = l < 1 || r === 1 && S.side.x >= 0 ? step : -step; free = 1; } else free = Math.max(free, l, r); if (calm && free < 1) free = arm(C, p.x, hy, p.z, X - Math.sin(yw) * ce, up, Z - Math.cos(yw) * ce, free); }
      const soon = C.fall && !snap && !calm ? clamp(S.yaw.v * 0.3, -0.9, 0.9) : 0; if (Math.abs(soon) > 0.06) for (const k of [0.35, 0.7, 1]) free = Math.min(free, ray(soon * k)); // while it turns it already makes room for what comes next
      if (side) { cam.aside = side; if (calm) cam.hold = FREE; } else if (calm && free === 1 && cam.hold > 0) side = cam.aside; // free for a moment is not free
      else cam.aside = 0;
      follow1(S.side, side, side ? 6 : 1.8, dt); const close = Math.max(wall === 1 ? 0.9 : wall ? 3.1 : own ? 1.3 : 1.9, free * want); cam.hold = free < 1 ? FREE : cam.hold - dt;
      if (snap) { put(S.free, close); put(S.side, side); } else if (free < 1 && close < S.free.x || cam.hold > 0) follow1(S.free, clamp(close, S.free.x - (C.fall ? 2.2 : 1.2), S.free.x), C.fall ? 13 : 10, dt); /* the end of the spring is never far off: it cannot start with a jerk */ else if (cam.view?.slim && S.free.x > cam.back + 0.5) put(S.free, want + 0.6); /* GIANT, upright: nothing was in the way, so it can step back at once; want is soft already */ else follow1(S.free, want + 0.6, 2.2, dt); cam.back = want;
      if (S.free.x > want + 0.6) put(S.free, want + 0.6); const soft = Math.max(0, 0.6 - Math.abs(want - S.free.x)); want = Math.min(want, S.free.x) - soft * soft / 2.4; /* the smaller of the two, with a round corner */ yw = turn(yw + S.side.x); clear.skip = clear.tight = false;
      if (want < 2.4 && pitch < 0.6 && !walls) { const p2 = mix(pitch, 0.6, clamp((2.4 - want) / 1.3, 0, 1)); want *= Math.cos(pitch) / Math.cos(p2); pitch = p2; } // a wall right behind you: up along it, so you still see where you are
      // The great towers of the sky castle: you stand or slide with your back against them. The lens never goes into the stones: with less room behind you it climbs, up to nearly over your head.
      if (C.fall && !walls) { const back = Math.max(0.1, free * ce), up = free < 1 && back < 1.9 ? Math.min(1.42, Math.acos(back / 1.9)) : 0; if (snap) put(S.up, up); else follow1(S.up, up, up > S.up.x ? 11 : 4, dt); const over = S.up.x - pitch; pitch += over > 0.2 ? over : over > -0.2 ? (over + 0.2) ** 2 / 0.8 : 0; /* the higher of the two, with a round corner */ }
      else if (!walls && (firm && free < 1 && !calm || S.up.x > 0.001)) { const back = Math.max(0.1, free * ce), up = firm && free < 1 && !calm && back < 1.9 ? Math.min(1.42, Math.acos(back / 1.9)) : 0; if (snap) put(S.up, up); else follow1(S.up, up, up > S.up.x ? 11 : 4, dt); const over = S.up.x - pitch; pitch += (over > 0.2 ? over : over > -0.2 ? (over + 0.2) ** 2 / 0.8 : 0) * clamp(S.up.x / 0.3, 0, 1); } // the same with your back against a solid house or the hedge: over your head, not into the wall (you saw the black inside of the ghost house)
    }
    // ---- between the walls (lens.js): how far back, and how high
    if (walls) {
      const e = Math.max(0.03, pitch), hy = y + F.up, r0 = Math.sin(e) * want, rise = mix(r0, clamp(r0, LOW, HIGH), indoors), back = Math.cos(e) * want; lensAt(walls, X, hy, Z, yw, rise, back, O); if (cam.view?.through) { O.back = O.hard = back; O.rise = Math.min(O.cap, rise); } // GIANT: in a cave it stands in the rock behind you, which is not drawn from that side; it used to climb until it saw only your crown
      if (speed > 0.5 && !snap && !cam.view?.through) { const t = Math.min(0.22, 0.9 / speed), dx = p.vx / speed, dz = p.vz / speed; let m = speed * t; for (const s of walls) if (s.cy > p.y + 0.8 && s.cy - s.h < p.y + 1) m = Math.min(m, hit(s, X, Z, dx, dz, m, C?.slip && !s.face ? 0.4 : undefined, p.y + 0.9)); lensAt(walls, X + dx * m, hy, Z + dz * m, yw + turn(cam.yaw - S.yaw.x), rise, back, O2); O.back = Math.min(O.back, O2.back); O.rise = Math.min(O.cap, Math.max(O.rise, O2.rise)); } // where you will be in a moment: a spring comes late, and at a door there is no time for that
      const dr = O.rise - rise; if (snap || !S.on) { put(S.db, snap ? O.back : back); put(S.dr, snap ? dr : 0); S.on = true; } if (!snap) { follow1(S.db, O.back, O.back < S.db.x ? 14 + 4 * clamp((indoors - 0.96) * 25, 0, 1) : 4, dt); follow1(S.dr, dr, 9, dt); }
      const b = Math.max(0.02, Math.min(S.db.x, O.hard)), up = Math.min(rise + S.dr.x, O.cap); want = Math.hypot(b, up); pitch = Math.atan2(up, b); gaze = Math.atan2(up + 0.16, b + 1) + clamp(pi - Math.asin(clamp(rise / Math.max(back, 0.1), -1, 1)), -0.55, 0.3) * indoors;
      if (!still && speed > 1.2 && !(cam.hands > 0) && O.back < back * 0.85) cam.yaw = turn(cam.yaw + clamp(O.lean * 0.5, -0.9, 0.9) * dt * indoors); // on the side with more room you see more
    } else S.on = false;
    const thin = walls ? 0.1 : 0.2; if (camera.near !== undefined && camera.near !== thin) { camera.near = thin; camera.updateProjectionMatrix?.(); } // so close to a wall nothing is cut open
    // ---- a hard landing: a small dip, once
    if (cam.dip || cam.dipV) {
      // Exact damped spring. Euler integration kicked the lens upwards on
      // slow frames and could amplify the next few frames of a hard landing.
      const e = Math.exp(-13 * dt), w = Math.sqrt(91), s = Math.sin(w * dt) / w, c = Math.cos(w * dt), d = cam.dip;
      cam.dip = e * (d * c + (cam.dipV + 13 * d) * s);
      cam.dipV = e * (cam.dipV * c - (13 * cam.dipV + 260 * d) * s);
      if (Math.abs(cam.dip) + Math.abs(cam.dipV) < 1e-5) cam.dip = cam.dipV = 0;
    }
    const skyRoom = vista * smooth(clamp((want-3)/3,0,1));
    take(dt, X, y, Z, yw, pitch, want, fov + (park && camera.aspect >= .85 ? 9 : 0), slip(follow1(S.slide, cam.view?.slide || 0, 8, dt), want * (cam.view?.slim || 99)), /* never more than fits at this distance (combat/view_giant_cam.js) */ /* a group: a little aside (combat/fight_lens.js); softly back when you walk away */ F.up, F.look + skyRoom * .43 + (cam.view?.look || 0), /* GIANT: look up along something high (combat/view_giant_cam.js) */ 0, gaze, walls ? indoors : 0);
    const avenue = C?.park && !cam.view
      ? smooth(clamp(Math.min(p.z - 62, 211 - p.z, 14 - Math.abs(p.x)) / 4, 0, 1))
      : 0;
    shoot(avenue);
  }
  // A view of its own: the pier at the start, the choice of clothes, the gong.
  function orbit(o, dt, ease = 3) {
    cam.dip = cam.dipV = 0; const k = part < 1 ? 1 : 1 - Math.exp(-ease * dt), n = now, g = (a, b) => mix(a, b, k);
    if (part < 1) take(dt, o.x, o.y, o.z, o.yaw, o.pitch, o.dist, o.fov, o.side || 0, o.up ?? 1.2, o.look || 0, o.shift || 0, o.gaze || 0, o.room || 0);
    else { n.x = g(n.x, o.x); n.y = g(n.y, o.y); n.z = g(n.z, o.z); n.yaw = turn(n.yaw + turn(o.yaw - n.yaw) * k); n.pitch = g(n.pitch, o.pitch); n.dist = g(n.dist, o.dist); n.fov = g(n.fov, o.fov); n.side = g(n.side, o.side || 0); n.up = g(n.up, o.up ?? 1.2); n.look = g(n.look || 0, o.look || 0); n.shift = g(n.shift || 0, o.shift || 0); n.gaze = g(n.gaze || 0, o.gaze || 0); n.room = g(n.room || 0, o.room || 0); }
    shoot();
  }
  return Object.assign(cam, {
    follow, orbit, glide,
    cut(o) { part = 1; Object.assign(now, { side: 0, up: 1.2, look: 0, shift: 0, gaze: 0, room: 0 }, o); shoot(); },
    kick(v) { if (cam.shake && v > 13) cam.dipV -= Math.min(1, (v - 13) / 12) * 2.2; }, // v: how hard you came down, m/s
    get gliding() { return part < 1; },
  });
}
