// CLOUD GARDEN: your back against a bank or a hill. camera.js brings the lens closer until something is out of the way, but never
// closer than an arm; with the land itself right behind you that ended inside it, and the glass was flat green for as long as you
// stood there (worst upright on a phone). Here the view first goes up, until it looks over the edge at you, and when you stand still
// with your thumb off the glass it eases round to the nearest side with room.
// Fetched after the first picture (world.js), so the start does not wait for it. Around camera.js and not in it: that file is copied to the server (tests/echo/replay-copy.mjs), and this is only for the eye.
import { clear, createCamera, inside, SHAPE, turn } from '../camera.js';
import { hit } from '../lens.js';
import { floorAt } from '../sim.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k);
// is this point in the land, with the room the lens needs / with no room around it: does it hide you? Everything else opens around you, the land never does
const buried = (C, x, y, z) => { for (const s of C.near(x, z)) if (!s.gone && s.kind === 'land' && inside(s, x, y, z)) return true; return false; };
const within = (C, x, y, z) => { for (const s of C.near(x, z)) if (!s.gone && s.kind === 'land') { const t = s.top(x, z); if (y < t + 0.05 && y > t - s.h && (s.face ? s.sd(x, z, y) : s.sd(x, z)) < 0.05) return true; } return false; };
const MOST = 1.4, ARM = 5; // so steep at most; so long the arm may be again when it looks down

// Outside along the rock of the Peak (cam.walls with a face). lens.js was made for rooms: rock obliquely behind you already brought it so close
// that it climbed over your head, with metres of free air straight behind you. Here it keeps the angle you hold it at: it comes closer
// as far as the rock straight behind asks (what is aside counts less and less), and it climbs only when even that is too near to see you.
const NEAR = 1.05, ASIDE = [.07, .15, .25, .37, .5, .65, .82], WEIGH = 5;
export function alongRock(cam, camera) {
  let on = 0, w = 0, vw = 0, q = 0, vq = 0, u = 0, vu = 0, ahead = 1, va = 0;
  const spring = (x, v, to, k, dt) => { const e = Math.exp(-k * dt), d = x - to, t = (v + k * d) * dt; return [to + (d + t) * e, (v - k * t) * e]; }; // the spring of camera.js
  return (p, dt, o) => {
    const n = cam.now, C = o.C, W = cam.walls, use = !!C && !!W && !C.fall && !C.park && !(cam.indoors > 0) && !cam.view && !cam.gliding && W.some(s => s.face);
    on = use ? (o.snap ? 1 : Math.min(1, on + dt * 3)) : Math.max(0, on - dt * 3); if (!on || !W || cam.view || cam.gliding) { on = w = 0; return; }
    const F = SHAPE[camera.aspect < 0.85 ? 'tall' : 'wide'], lead = clamp(((w || n.dist) - 1.2) / 2.5, 0, 1) * (o.snap || !w ? 1 : clamp(ahead, 0, 1)), hx = p.x + (n.x - p.x) * lead, hz = p.z + (n.z - p.z) * lead, lag = Math.max(0, p.y - n.y) * (1 - lead); if (o.snap || !w) { u = lag; vu = 0; } else [u, vu] = spring(u, vu, lag, 9, dt); const y = n.y + u * smooth(on), hy = y + n.up; // running up a slope the lens is a step behind: near you that is in your back. The nearer the lens, the less it looks ahead of you: or it stands in your neck
    const own = Math.max(0.03, cam.pitch), full = Math.max(n.dist, F.dist * cam.zoom), back = Math.cos(own) * full, rise = Math.sin(own) * full;
    const free = (a, x, z) => { const dx = -Math.sin(n.yaw + a), dz = -Math.cos(n.yaw + a); let d = back; for (const s of W) if (!s.gone && s.cy > hy + 0.12 && s.cy - s.h < hy + rise + 0.25) d = Math.min(d, hit(s, x, z, dx, dz, d, undefined, hy, hy + rise)); return d; };
    const fan = (x, z) => { let d = free(0, x, z); for (const a of ASIDE) { if (a * WEIGH >= d) break; d = Math.min(d, free(a, x, z) + a * WEIGH, free(-a, x, z) + a * WEIGH); } return d; };
    // what it looks at runs ahead of you, and can be close to the rock while there is room behind you yourself: then that counts, and it comes back to you
    const there = free(0, hx, hz), here = there < back && lead > 0.02 ? free(0, p.x, p.z) : there, tight = here > there + 0.3, hard = Math.max(there, here); if (o.snap || !w) { ahead = 1; va = 0; } else [ahead, va] = spring(ahead, va, tight ? 0 : 1, tight ? 12 : 3, dt); const v = Math.hypot(p.vx || 0, p.vz || 0), t = v > 0.5 && !o.snap ? Math.min(0.25, 1.2 / v) : 0, x2 = hx + p.vx * t, z2 = hz + p.vz * t; let d = tight ? fan(p.x, p.z) : fan(hx, hz); if (t && !tight && !W.some(s => s.face && s.sd(x2, z2, hy) < 0.3)) d = Math.min(d, fan(x2, z2)); // also where you will be in a moment: a spring comes late
    const at = a => Math.max(Math.min(full, d / Math.max(0.05, Math.cos(a))), Math.min(NEAR, full)); let to = d < NEAR ? Math.max(own, Math.acos(d / NEAR)) : own;
    const low = a => { const l = at(a), c = Math.cos(a) * l, h = Math.sin(a) * l; for (const u of [0.5, 0.75, 1]) { const g = floorAt(C, hx - Math.sin(n.yaw) * c * u, hz - Math.cos(n.yaw) * c * u, hy); if (g > -1e8 && hy + h * u < g + 0.7 * u) return true; } return false; };
    while (to < n.pitch && low(to)) to += 0.06; // the path climbs behind you: over it
    let far = at(to); if (cam.asked.cap < 90) far = Math.min(far, Math.max(NEAR, cam.asked.cap / Math.max(0.05, Math.sin(to)))); // under a ledge
    if (o.snap || !w) { w = far; q = to; vw = vq = 0; } else { [w, vw] = spring(w, vw, far, far < w ? 14 : 4, dt); [q, vq] = spring(q, vq, to, to > q ? 11 : 6, dt); }
    const most = Math.max(NEAR, hard / Math.max(0.05, Math.cos(q))); if (w > most) { w = most; vw = 0; }
    const k = smooth(on); cam.cut({ ...n, x: mix(n.x, hx, k), y, z: mix(n.z, hz, k), pitch: mix(n.pitch, q, k), dist: mix(n.dist, w, k), gaze: mix(n.gaze || 0, Math.atan2(Math.sin(q) * w + 0.16, Math.cos(q) * w + 1), k) });
  };
}

// Under a rock that hangs in the air (the treasure rocks of the home island): land above you is no hill. The view used to climb right through it, and you
// saw its top and not yourself. Here the lens stays underneath with you: lower, flatter, and closer when there is no other way.
const SPARE = 0.22, HEAD = 0.7, LOW = 3.6; // so far under the rock at least; what it looks at is never lower on you than this; so low it hangs, higher there is room enough
export function underRock(cam, camera) {
  let on = 0, d = 0, vd = 0, q = 0, vq = 0, h = 0, vh = 0; const spring = (x, v, to, k, dt) => { const e = Math.exp(-k * dt), a = x - to, t = (v + k * a) * dt; return [to + (a + t) * e, (v - k * t) * e]; };
  const over = (C, x, z, y) => { let l = 1e9; for (const s of C.near(x, z)) if (!s.gone && s.kind === 'land' && !s.face && s.sd(x, z) < 0.35) { const b = s.top(x, z) - s.h; if (b > y + 0.4 && b < l) l = b; } return l; };
  return (p, dt, o) => {
    const C = o.C, n = cam.now, sx = Math.sin(n.yaw), sz = Math.cos(n.yaw); if (!C || C.fall || C.park || cam.walls || cam.view || cam.gliding) { on = 0; return false; }
    let roof = 1e9; for (const u of [0, 0.7, 1.5, 2.4]) roof = Math.min(roof, over(C, p.x - sx * u, p.z - sz * u, p.y)); const use = roof < p.y + LOW;
    on = use ? (o.snap ? 1 : Math.min(1, on + dt * 4)) : Math.max(0, on - dt * 1.6); if (!on) return false;
    const F = SHAPE[camera.aspect < 0.85 ? 'tall' : 'wide'], full = F.dist * cam.zoom, own = Math.max(0.03, cam.pitch), up = Math.max(HEAD, Math.min(F.up, roof - p.y - SPARE - 0.25)), hy = p.y + up;
    const shut = (x, y, z) => { for (const s of C.near(x, z)) if (!s.gone && s.kind === 'land' && inside(s, x, y, z, SPARE)) return true; return false; };
    const room = a => { const c = Math.cos(a), r = Math.sin(a); let k = 0.4; while (k < full && !shut(p.x - sx * c * k, hy + r * k, p.z - sz * c * k)) k += 0.2; return Math.min(full, k - 0.2); };
    let to = own, far = room(own); for (let a = own - 0.05; far < full && a >= 0; a -= 0.05) { const r = room(Math.max(0.03, a)); if (r > far + 0.25) { far = r; to = Math.max(0.03, a); } } far = Math.max(0.9, far);
    if (o.snap || on <= dt * 4) { d = o.snap ? far : n.dist; q = o.snap ? to : n.pitch; h = o.snap ? hy : n.y + n.up; vd = vq = vh = 0; }
    [d, vd] = spring(d, vd, far, far < d ? 7 : 4, dt); [q, vq] = spring(q, vq, to, to < q ? 14 : 5, dt); [h, vh] = spring(h, vh, hy, 12, dt);
    const k = smooth(on); cam.cut({ ...n, x: mix(n.x, p.x, k), z: mix(n.z, p.z, k), up: mix(n.up, h - n.y, k), pitch: mix(n.pitch, q, k), dist: mix(n.dist, d, k), look: mix(n.look || 0, clamp((roof - p.y - 2) * 0.5, -0.35, 0.5), k) }); return on === 1;
  };
}

// the way to follow you that knows hills; plain: the one of camera.js
export function overHills(cam, camera, plain = cam.follow) {
  let up = 0, v = 0, side = 0; const rock = alongRock(cam, camera), roof = underRock(cam, camera);
  return (p, dt, o = {}) => {
    plain(p, dt, o); rock(p, dt, o); if (roof(p, dt, o)) { up = v = side = 0; return; } const C = o.C, n = cam.now; if (!C || C.fall || C.park || cam.walls || cam.view || cam.gliding) { up = v = side = 0; return; }
    const F = SHAPE[camera.aspect < 0.85 ? 'tall' : 'wide'], yw = n.yaw, sx = Math.sin(yw), sz = Math.cos(yw), hx = n.x - sz * n.side, hy = n.y + n.up, hz = n.z + sx * n.side;
    const q0 = Math.max(0.03, n.pitch), full = F.dist * cam.zoom, long = Math.max(n.dist, Math.min(full, ARM)), arm = k => mix(n.dist, long, smooth(clamp(k / 0.5, 0, 1)));
    const bad = q => { const w = arm(q - q0), h = Math.cos(q) * w, r = Math.sin(q) * w; if (buried(C, hx - sx * h, hy + r, hz - sz * h)) return true; for (const u of [0.15, 0.3, 0.5, 0.75]) if (within(C, hx - sx * h * u, hy + r * u, hz - sz * h * u)) return true; return false; };
    let q = q0; while (q < MOST && bad(q)) q += 0.05; if (q >= MOST) q = q0; // under a roof of rock higher is no better
    const out = q - q0;
    if (out > (side ? 0 : 0.2) && !o.still && !o.snap && Math.hypot(p.vx || 0, p.vz || 0) < 0.5 && !(cam.hands > 0)) {
      const h = Math.cos(F.pitch) * full, r = Math.sin(F.pitch) * full, room = a => clear(C, hx, hy, hz, hx - Math.sin(yw + a) * h, hy + r, hz - Math.cos(yw + a) * h) > 0.55, k = side || 1; let to = 0;
      for (let a = 0.3; a < 2.9 && !to; a += 0.3) to = room(a * k) ? a * k : room(-a * k) ? -a * k : 0;
      if (to) { side = Math.sign(to); cam.yaw = turn(cam.yaw + clamp((to + side * 0.25) * 1.6, -1.3, 1.3) * dt); }
    } else if (!out) side = 0;
    if (o.snap) { up = out; v = 0; } else { const w = out > up ? 11 : 3, e = Math.exp(-w * dt), d = up - out, t = (v + w * d) * dt; v = (v - w * t) * e; up = out + (d + t) * e; } // the spring of camera.js
    if (up > 0.005) cam.cut({ ...n, pitch: Math.min(MOST, q0 + up), dist: arm(up) }); else up = Math.max(0, up);
  };
}
export function createHillCamera(camera) { const cam = createCamera(camera); cam.follow = overHills(cam, camera); return cam; }
