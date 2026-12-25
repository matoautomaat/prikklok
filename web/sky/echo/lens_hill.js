// CLOUD GARDEN: your back against a bank or a hill. camera.js brings the lens closer until something is out of the way, but never
// closer than an arm; with the land itself right behind you that ended inside it, and the glass was flat green for as long as you
// stood there (worst upright on a phone). Here the view first goes up, until it looks over the edge at you, and when you stand still
// with your thumb off the glass it eases round to the nearest side with room.
// Fetched after the first picture (world.js), so the start does not wait for it. Around camera.js and not in it: that file is copied to the server (tests/echo/replay-copy.mjs), and this is only for the eye.
import { clear, createCamera, inside, SHAPE, turn } from '../camera.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k);
// is this point in the land, with the room the lens needs / with no room around it: does it hide you? Everything else opens around you, the land never does
const buried = (C, x, y, z) => { for (const s of C.near(x, z)) if (!s.gone && s.kind === 'land' && inside(s, x, y, z)) return true; return false; };
const within = (C, x, y, z) => { for (const s of C.near(x, z)) if (!s.gone && s.kind === 'land') { const t = s.top(x, z); if (y < t + 0.05 && y > t - s.h && (s.face ? s.sd(x, z, y) : s.sd(x, z)) < 0.05) return true; } return false; };
const MOST = 1.4, ARM = 5; // so steep at most; so long the arm may be again when it looks down

// the way to follow you that knows hills; plain: the one of camera.js
export function overHills(cam, camera, plain = cam.follow) {
  let up = 0, v = 0, side = 0;
  return (p, dt, o = {}) => {
    plain(p, dt, o); const C = o.C, n = cam.now; if (!C || C.fall || C.park || cam.walls || cam.view || cam.gliding) { up = v = side = 0; return; }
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
