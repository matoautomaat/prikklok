// WOLKENTUIN, life on the isles: where a creature may stand, how it finds its way and how its body moves.
// No map and no search: it looks where it goes, like an animal does. One world (C) has one nav: the wild ones, your
// companions and the sanctuary share it, so everybody knows where the others are and nobody walks through anybody.
//
//   nav.floor(x, z, y)            height of the ground there (a step up counts), -Infinity when there is none
//   nav.free(x, y, z, r, b)       may a body of this size stand there? Not in a wall, in water, on something that moves or over an edge
//   nav.next(from, to, r, o)      which way to go now: o.x, o.z (length 1), o.ok, o.far (metres it can see)
//   nav.join({...}) -> b          a body in the world; go(b, x, z, pace) stop(b) turn(b, x, z) leap(b, x, y, z) move(b, dt, me) leave(b)
// Nothing here knows three.js, so it runs in the tests as it is.
export const STEP = 0.42, TAU = Math.PI * 2;
const DOWN = 0.55; // how far it dares to step down
export const wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ease = u => u * u * (3 - 2 * u);
export function dice(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const SHADE = /tree|pavilion|elder|root_arch|tent|pine|willow|shroom_l/; // where you stay dry
const FAN = [0, 0.4, 0.8, 1.2, 1.65, 2.2]; // how far it looks aside, in radians

const all = new WeakMap();
export function createNav(C) { let n = all.get(C); if (!n) all.set(C, n = build(C)); return n; }

function build(C) {
  const bodies = [], bad = new Set(), q = { d: 0, pen: 0, top: 0 }; let F = -Infinity, ids = 1;
  // things you may walk past but not over: what moves, bounces or breaks, and small bodies that belong to scenery (a pond's rim, a fire)
  const watch = s => { const w = s.kind === 'cyl' ? s.r : Math.min(s.hx, s.hz); if (s.move || s.spin || s.bounce || s.crack || s.crumble || s.blink || s.vis || s.crush || s.push || s.climb || (s.surf && s.surf !== 'normal') || (s.look === 'none' && !s.tread /* a small sill or bridge of a road */ && s.kind !== 'ramp' && s.kind !== 'land' && w < 2)) bad.add(s); };
  C.solids.forEach(watch);

  function probe(s, x, z, y) { // how far it is to this solid (pen < 0: inside) and how high it is there
    const dx = x - s.cx, dz = z - s.cz;
    if (s.kind === 'land') { if (dx > s.hx + 1 || dx < -s.hx - 1 || dz > s.hz + 1 || dz < -s.hz - 1) { q.d = q.pen = 9; q.top = s.y; return; } q.pen = s.face ? s.sd(x, z, y) : s.sd(x, z); q.d = q.pen > 0 ? q.pen : 0; q.top = s.top(x, z); return; }
    if (s.kind === 'cyl') { q.pen = Math.sqrt(dx * dx + dz * dz) - s.r; q.d = q.pen > 0 ? q.pen : 0; q.top = s.cy; return; }
    const co = s.turns ? Math.cos(s.cyaw) : 1, si = s.turns ? Math.sin(s.cyaw) : 0, ex = Math.abs(dx * co - dz * si) - s.hx, ez = Math.abs(dx * si + dz * co) - s.hz; // a wall that stands at an angle (s.turns): from its own side, as in sim.js
    if (ex < 0 && ez < 0) { q.d = 0; q.pen = ex > ez ? ex : ez; } else { const a = ex > 0 ? ex : 0, b = ez > 0 ? ez : 0; q.d = q.pen = Math.sqrt(a * a + b * b); }
    q.top = s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * clamp((dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5) : s.cy;
  }
  function floor(x, z, y) { let top = -Infinity; const l = C.near(x, z); for (let i = 0; i < l.length; i++) { const s = l[i]; if (s.gone) continue; probe(s, x, z, y); if (q.pen <= 0 && q.top <= y + STEP && q.top > top) top = q.top; } return top; }
  // does something stand in this very spot that you cannot step onto or go under? For what is thinner than a step: a rail, a fence (quest_road.js)
  function stands(x, z, y) { const l = C.near(x, z); for (let i = 0; i < l.length; i++) { const s = l[i]; if (s.gone) continue; probe(s, x, z, y); if (q.pen <= 0 && q.top > y + STEP + 0.08 && q.top - s.h < y + 1.6) return true; } return false; }
  // how deep the water is there (0: dry)
  function deep(x, z, y) {
    const l = C.water; if (l) for (let i = 0; i < l.length; i++) { const w = l[i]; if (w.y < y - 0.05 || w.y > y + 2) continue; for (let j = 0; j < w.blobs.length; j++) { const b = w.blobs[j], dx = x - w.x - b[0], dz = z - w.z - b[1]; if (dx * dx + dz * dz < b[2] * b[2]) return w.y - y; } }
    return 0;
  }
  // F becomes the height of the ground. b: { wing, wet, h } what this body can do
  function free(x, y, z, r, b = null) {
    const l = C.near(x, z), wing = !!b && b.wing, h = b ? b.h * 1.2 : 0.8; let top = -Infinity, on = null, pen = 0;
    for (let i = 0; i < l.length; i++) { const s = l[i]; if (s.gone) continue; probe(s, x, z, y); if (q.pen <= 0 && q.top <= y + STEP && q.top > top) { top = q.top; on = s; pen = q.pen; } }
    F = top; if (!on && !wing) return false; if (on && bad.has(on) && !(wing && y > top + 0.3)) return false;
    const foot = wing ? Math.max(y, on ? top : y) : top;
    for (let i = 0; i < l.length; i++) { const s = l[i]; if (s === on || s.gone) continue; probe(s, x, z, y); if (q.d < r && q.top > foot + (bad.has(s) ? 0.1 : STEP) && q.top - s.h < foot + h) return false; }
    if (!wing && !(b && b.wet) && deep(x, z, top) > 0.14) return false;
    if (wing) return true;
    if (pen > -(r + 0.18)) for (let k = 0; k < 8; k++) if (!(floor(x + RIM[k * 2] * (r + 0.12), z + RIM[k * 2 + 1] * (r + 0.12), top) > top - DOWN)) return false; // the ground goes on all round it
    return true;
  }
  // how far it can walk from here in this direction, up to `far` metres
  function reach(x, y, z, ux, uz, far, r, b) {
    let d = 0; const n = Math.max(1, Math.ceil(far / 0.55)), st = far / n;
    for (let i = 1; i <= n; i++) { const a = x + ux * st * i, c = z + uz * st * i; if (!free(a, y, c, r, b)) return d; if (!(b && b.wing)) { if (F < y - (b && b.wet ? 1.3 : DOWN)) return d; y = F; } d = st * i; if (b && near(a, c, y, r, b, d)) return d - st; }
    F = y; return d;
  }
  function near(x, z, y, r, b, d) { if (d > 2) return false; for (let i = 0; i < bodies.length; i++) { const o = bodies[i]; if (o === b || o.off || o === b.pal) continue; const dx = x - o.x, dz = z - o.z, m = r + o.r + 0.05; if (dx * dx + dz * dz < m * m && Math.abs(o.y - y) < 1.4) return true; } return false; }
  const straight = (b, x, z, max = 12) => { const dx = x - b.x, dz = z - b.z, d = Math.sqrt(dx * dx + dz * dz); return d < 0.1 || (d <= max && reach(b.x, b.y, b.z, dx / d, dz / d, d, b.r, b) > d - 0.05); };

  function next(from, to, r, o) {
    const dx = to.x - from.x, dz = to.z - from.z, d = Math.sqrt(dx * dx + dz * dz), b = o.b || null, look = Math.min(o.look || 2.2, d); o.ok = true; o.far = d; if (d < 0.05) { o.x = 0; o.z = 0; return o; }
    const a0 = Math.atan2(dx, dz); let best = -1, bx = dx / d, bz = dz / d; o.side ||= 1;
    for (let i = 0; i < FAN.length; i++) for (let k = 0; k < (i ? 2 : 1); k++) {
      const s = k ? -o.side : o.side, a = a0 + FAN[i] * s, ux = Math.sin(a), uz = Math.cos(a), f = reach(from.x, from.y, from.z, ux, uz, look, r, b);
      if (f > look - 0.05) { o.x = ux; o.z = uz; o.far = f; if (i) o.side = s; o.ok = i < 5; return o; } // the first way that is open; it keeps to the side it chose
      const v = f - FAN[i] * 0.35; if (v > best) { best = v; bx = ux; bz = uz; o.far = f; }
    }
    o.x = bx; o.z = bz; o.ok = best > 0.5; return o;
  }

  // ------------------------------------------------------------ bodies
  // r, h size; walk, run m/s; wing: it can fly; up: how high it wants to be above the ground; wet: it likes water
  function join(o) {
    const b = { id: ids++, tag: '', x: 0.1, y: 0.1, z: 0.1, yaw: 0.1, pitch: 0.1, r: 0.3, h: 0.5, walk: 1.2, run: 5, wing: false, up: 0, lift: 0.1, wet: false, v: 0.1, w: 0.1, vx: 0.1, vz: 0.1, gx: 0.1, gz: 0.1, pace: 0.1, going: false, face: false, fx: 0.1, fz: 0.1, at: 0.1,
      off: false, pal: null, stuck: 0.1, wait: 0.1, base: 0.1, here: false, way: { x: 0.1, z: 0.1, ok: true, far: 0.1, side: 1, look: 2.2, b: null }, J: { on: false, t: 0.1, T: 0.1, x0: 0.1, y0: 0.1, z0: 0.1, x1: 0.1, y1: 0.1, z1: 0.1, h: 0.1 }, landed: false };
    for (const k of ['pitch', 'lift', 'v', 'w', 'vx', 'vz', 'stuck', 'wait', 'at', 'pace']) b[k] = 0; Object.assign(b, o); b.way.b = b; b.base = b.y; b.way.side = b.id % 2 ? 1 : -1; b.wait = (b.id % 10) * 0.016; bodies.push(b); return b;
  }
  const leave = b => { const i = bodies.indexOf(b); if (i >= 0) bodies.splice(i, 1); };
  function put(b, x, y, z, yaw = b.yaw) { b.x = x; b.z = z; const f = soak(b, floor(x, z, y + 0.3)); b.y = b.base = f > -1e9 ? f : y; b.yaw = yaw; b.v = b.w = b.vx = b.vz = 0; b.J.on = b.going = b.face = false; b.stuck = 0; }
  function go(b, x, z, pace) { b.gx = x; b.gz = z; b.pace = pace; b.here = false; if (!b.going) { b.going = true; b.wait = 0; b.stuck = 0; } b.face = false; }
  function stop(b) { b.going = false; }
  function turn(b, x, z) { b.face = true; b.fx = x; b.fz = z; }
  function leap(b, x, y, z, h = 0, T = 0) { const J = b.J, d = Math.hypot(x - b.x, z - b.z); J.on = true; J.t = 0; J.x0 = b.x; J.y0 = b.y; J.z0 = b.z; J.x1 = x; J.y1 = y; J.z1 = z; J.h = h || 0.35 + d * 0.16; J.T = T || 0.34 + d * 0.085 + Math.max(0, y - b.y) * 0.05; b.going = false; b.face = false; }
  // is the way through the air open?
  function open(b, x, y, z, h) { for (let i = 1; i < 8; i++) { const u = i / 8, a = b.x + (x - b.x) * u, c = b.z + (z - b.z) * u, e = b.y + (y - b.y) * u + 4 * h * u * (1 - u) + 0.15, l = C.near(a, c); for (let j = 0; j < l.length; j++) { const s = l[j]; if (s.gone) continue; probe(s, a, c, e); if (q.d < b.r * 0.8 && q.top > e && q.top - s.h < e + b.h) return false; } } return true; }

  const fly = b => b.wing && b.up > 0.05;
  function fits(b, x, z) { // the next place of its feet
    if (fly(b)) return free(x, b.y, z, b.r, b);
    const w = b.wing; b.wing = false; const ok = free(x, b.y, z, b.r, b) && F > b.y - (b.wet ? 1.3 : DOWN); b.wing = w; return ok;
  }
  function move(b, dt, me) {
    b.landed = false; b.at += dt; if (b.J.on) return jump(b, dt);
    // where to
    let want = 0, dir = b.yaw; const dx = b.gx - b.x, dz = b.gz - b.z, d = Math.sqrt(dx * dx + dz * dz); b.here = !b.going || d < 0.16 + b.v * 0.06;
    if (b.going && b.here) b.going = false;
    if (b.going) {
      if ((b.wait -= dt) <= 0) { b.wait = 0.13 + (b.id % 5) * 0.012; const w = b.way, was = b.wing; b.wing = fly(b); w.look = 1.4 + b.v * 0.42; next(b, { x: b.gx, z: b.gz }, b.r, w); b.wing = was; }
      dir = Math.atan2(b.way.x, b.way.z); want = Math.min(b.pace, Math.sqrt(2 * 3.4 * d) + 0.12); if (!b.way.ok) want = Math.min(want, 0.5);
    } else if (b.face) dir = Math.atan2(b.fx - b.x, b.fz - b.z);
    // it turns before it walks, and in an arc when it runs
    const off = wrap(dir - b.yaw), sharp = Math.abs(off), rate = b.going ? 3.1 + b.v * 0.35 : 2.7, tw = sharp < 0.02 ? 0 : clamp(off * 5, -rate, rate); b.w += clamp(tw - b.w, -16 * dt, 16 * dt); if (Math.abs(b.w * dt) > sharp && sharp < 0.1) b.w = off / dt * 0.5; b.yaw = wrap(b.yaw + b.w * dt);
    want *= clamp(1.25 - sharp * 0.85, 0.06, 1); b.v += clamp(want - b.v, -(6 + b.v) * dt, (3.2 + b.pace * 0.5) * dt); if (b.v < 0.004 && !want) b.v = 0;
    // the others, and you: a step aside in time
    let sx = 0, sz = 0;
    for (let i = 0; i < bodies.length; i++) { const o = bodies[i]; if (o === b || o.off || Math.abs(o.y - b.y) > 1.3) continue; const ax = b.x - o.x, az = b.z - o.z, m = b.r + o.r + 0.12, d2 = ax * ax + az * az; if (d2 < m * m) { const l = Math.sqrt(d2) || 0.01, k = (m - l) / m * 5; sx += (d2 ? ax / l : 1) * k; sz += az / l * k; } }
    const others = Math.hypot(sx, sz); if (others > 2.2) { sx *= 2.2 / others; sz *= 2.2 / others; }
    if (me && Math.abs(me.y - b.y) < 1.5) {
      const mvx = me.vx || 0, mvz = me.vz || 0, rx = b.x - me.x, rz = b.z - me.z, mv = mvx * mvx + mvz * mvz, u = mv > 0.5 ? clamp((rx * mvx + rz * mvz) / mv, 0, 0.5) : 0, ax = rx - mvx * u, az = rz - mvz * u, l = Math.sqrt(ax * ax + az * az), m = b.r + 0.42 + 0.22;
      if (l < m) { let nx = l > 0.05 ? ax / l : (b.id % 2 ? 1 : -1) * mvz / Math.sqrt(mv || 1), nz = l > 0.05 ? az / l : (b.id % 2 ? -1 : 1) * mvx / Math.sqrt(mv || 1); const k = Math.min(7, (m - l) * 7 / Math.max(0.35, 1 - u)); sx += nx * k; sz += nz * k; b.shoved = 0.3; }
    }
    const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw); let mx = fx * b.v + sx, mz = fz * b.v + sz, ok = !(mx || mz);
    if (!ok) {
      ok = fits(b, b.x + mx * dt, b.z + mz * dt);
      if (!ok && (sx || sz)) { ok = fits(b, b.x + sx * dt, b.z + sz * dt); if (ok) { mx = sx; mz = sz; b.v *= 0.8; } else for (let k = -1; k < 2 && !ok; k += 2) { const a = -sz * k, c = sx * k; if ((ok = fits(b, b.x + a * dt, b.z + c * dt))) { mx = a; mz = c; b.v *= 0.8; } } } // against a wall: along it
      if (!ok && b.v) for (let k = -1; k < 2 && !ok; k += 2) { const a = b.yaw + 0.9 * k, s = b.v * 0.55, c = Math.sin(a) * s, e = Math.cos(a) * s; if ((ok = fits(b, b.x + c * dt, b.z + e * dt))) { mx = c; mz = e; b.v *= 0.92; } }
      if (!ok) { b.v *= 0.7; mx = mz = 0; F = floor(b.x, b.z, b.y); }
    } else F = floor(b.x, b.z, b.y);
    const got = Math.hypot(mx, mz); b.stuck = b.going && got < Math.min(0.25, b.pace * 0.3) && sharp < 1.2 ? b.stuck + dt : Math.max(0, b.stuck - dt * 2);
    b.x += mx * dt; b.z += mz * dt; b.vx = mx; b.vz = mz;
    height(b, dt, F, got); return b;
  }
  // who likes water swims in it, the others never go in
  const soak = (b, f) => { if (!b.wet || !(f > -1e9)) return f; const d = deep(b.x, b.z, f); return d > (b.draft || 0) ? f + d - (b.draft || 0) : f; };
  function height(b, dt, f, v) {
    f = soak(b, f); if (f > -1e9) b.base += clamp(f - b.base, -Math.max(2.4, v * 1.6 + 1) * dt, Math.max(2.4, v * 1.6 + 1) * dt); // over a step it lifts its feet, it does not snap
    b.lift += clamp((b.wing ? b.up : 0) - b.lift, -1.6 * dt, 1.6 * dt); if (!b.wing || !b.up) b.lift = Math.max(0, b.lift); b.y = b.base + b.lift;
    if ((b.pt = (b.pt || 0) - dt) <= 0) { b.pt = 0.1; const s = Math.sin(b.yaw) * b.r, c = Math.cos(b.yaw) * b.r, a = floor(b.x + s, b.z + c, b.base + 0.2), e = floor(b.x - s, b.z - c, b.base + 0.2); b.lean = b.lift > 0.1 || !(a > b.base - 0.6) || !(e > b.base - 0.6) ? 0 : clamp(Math.atan2(a - e, 2 * b.r), -0.6, 0.6); }
    b.pitch += ((b.lean || 0) - b.pitch) * Math.min(1, dt * 7);
  }
  function jump(b, dt) {
    const J = b.J; J.t = Math.min(J.T, J.t + dt); const u = J.t / J.T, x = J.x0 + (J.x1 - J.x0) * u, z = J.z0 + (J.z1 - J.z0) * u; b.vx = (x - b.x) / (dt || 1); b.vz = (z - b.z) / (dt || 1); b.x = x; b.z = z; b.y = J.y0 + (J.y1 - J.y0) * u + 4 * J.h * u * (1 - u);
    const l = Math.hypot(J.x1 - J.x0, J.z1 - J.z0); if (l > 0.1) { const off = wrap(Math.atan2(J.x1 - J.x0, J.z1 - J.z0) - b.yaw); b.yaw = wrap(b.yaw + clamp(off, -7 * dt, 7 * dt)); } b.pitch += ((l > 1 ? (0.5 - u) * 0.6 : 0) - b.pitch) * Math.min(1, dt * 9);
    if (u >= 1) { J.on = false; b.landed = true; b.base = b.y; b.lift = 0; b.v = Math.min(b.run, l / J.T) * 0.55; b.stuck = 0; } return b;
  }

  // ------------------------------------------------------------ places
  // a free place round here, or null; the answer is one object, copy what you need
  const P = { x: 0, y: 0, z: 0 };
  function find(x, y, z, r, from, to, R = Math.random, b = null, tries = 14) {
    for (let i = 0; i < tries; i++) { const a = R() * TAU, d = from + (to - from) * Math.sqrt(R()), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if (!free(px, y + 0.6, pz, r, b) || F < y - 2.2) continue; const f = F; let full = false; for (const o of bodies) if (o !== b && !o.off && Math.hypot(o.x - px, o.z - pz) < o.r + r + 0.15) { full = true; break; } if (full) continue; P.x = px; P.y = f; P.z = pz; return P; }
    return null;
  }
  const shade = (C.decor || []).filter(d => SHADE.test(d.name) && !/far/.test(d.name));
  const cover = (x, z, far) => { let best = null, d = far; for (const o of shade) { const l = Math.hypot(o.x - x, o.z - z); if (l < d) { d = l; best = o; } } return best; };
  // a thing you put down gets a body of its own; the grid of C is made once, so the cells it stands in get a list of their own
  const cells = new Map(), base = C.near; let own = null;
  function solid(s, on = true) {
    own ||= (C.near = (x, z) => { if (!cells.size) return base(x, z); return cells.get(Math.floor(x / 6) * 4096 + Math.floor(z / 6)) || base(x, z); });
    const w = (s.kind === 'cyl' ? s.r : Math.max(s.hx, s.hz)) + 2; if (on) watch(s);
    for (let i = Math.floor((s.x - w) / 6); i <= Math.floor((s.x + w) / 6); i++) for (let j = Math.floor((s.z - w) / 6); j <= Math.floor((s.z + w) / 6); j++) { const k = i * 4096 + j, l = cells.get(k) || base(i * 6 + 3, j * 6 + 3).slice(); const at = l.indexOf(s); if (on && at < 0) l.push(s); if (!on && at >= 0) l.splice(at, 1); cells.set(k, l); }
  }
  return { C, bodies, floor, stands, free, next, reach, straight, deep, join, leave, put, go, stop, turn, leap, open, move, find, cover, solid, get F() { return F; }, born: null };
}
const RIM = Array.from({ length: 16 }, (_, i) => (i % 2 ? Math.cos : Math.sin)((i >> 1) / 8 * TAU));

// ------------------------------------------------------------ what a creature does, one thing after the other
// An actor o has a figure (B, see beasts.js) and a body (b). Its plan is a short row of steps; whoever has a better idea
// drops the plan and makes a new one. So nothing ever stops halfway without a next thing to do.
export function actor(o) { return Object.assign(o, { q: [], s: null, st: 0, pose: '', hold: 0, ex: 0, ey: 0, ez: 0, et: 0, fade: 1, want: 1, shown: -1, shy: 0, mood: '' }); }
export const plan = (o, k, x = 0, y = 0, z = 0, n = 0) => { o.q.push({ k, x, y, z, n }); return o; };
export const drop = o => { o.q.length = 0; o.s = null; if (o.b) o.b.going = false; return o; };
export const idle = o => !o.s && !o.q.length;
export function gaze(o, x, y, z, s = 0.4) { o.ex = x; o.ey = y; o.ez = z; o.et = s; }
export function feel(o, m) { if (o.mood !== m) { o.mood = m; o.B.mood?.(m); } }
export function act(o, name, more) { // one thing with its whole body
  if ((name === 'sit' || name === 'sleep') && o.pose === name) return; o.pose = name === 'sit' || name === 'sleep' ? name : ''; o.B.do(name, more); if (name === 'sleep') feel(o, 'closed'); else if (o.mood === 'closed') feel(o, 'calm');
}
function rise(o) { if (!o.pose) return; const was = o.pose; o.pose = ''; o.hold = was === 'sleep' ? 0.95 : 0.3; o.B.do(was === 'sleep' ? 'wake' : 'idle'); if (o.mood === 'closed') feel(o, 'calm'); }
export function live(nav, o, dt, me) { // the plan, a step further
  const b = o.b; if (o.hold > 0) { o.hold -= dt; return; }
  if (!o.s) { o.s = o.q.shift() || null; o.st = 0; if (!o.s) return; const s = o.s;
    if (s.k === 'go' || s.k === 'leap' || s.k === 'turn') { if (o.pose) { rise(o); } }
    if (s.k === 'go') nav.go(b, s.x, s.z, s.y); else if (s.k === 'do') act(o, s.x); else if (s.k === 'leap') { nav.leap(b, s.x, s.y, s.z); o.B.do('hop'); } else if (s.k === 'turn') nav.turn(b, s.x, s.z); else if (s.k === 'look') { gaze(o, s.x, s.y, s.z, s.n); const a = Math.abs(wrap(Math.atan2(s.x - b.x, s.z - b.z) - b.yaw)); if (a > 0.9 && !o.pose) nav.turn(b, s.x, s.z); } else if (s.k === 'run') s.x(o); }
  const s = o.s; if (!s) return; o.st += dt; let end = false; // (a step may have dropped the whole plan)
  if (s.k === 'go') { end = b.here || !b.going || (s.n && Math.hypot(s.x - b.x, s.z - b.z) < s.n); if (b.stuck > 0.9) { end = true; o.q.length = 0; } if (end) b.going = false; }
  else if (s.k === 'do') end = s.y ? o.st > s.y : o.st > 0.25 && !o.B.busy || o.st > 4; else if (s.k === 'leap') end = !b.J.on; else if (s.k === 'turn') end = o.st > (s.n || 1.2) || Math.abs(wrap(Math.atan2(s.x - b.x, s.z - b.z) - b.yaw)) < 0.15; else if (s.k === 'look') end = o.st > s.n; else if (s.k === 'wait') end = o.st > s.x; else end = true;
  if (end) { b.face = false; o.s = null; }
}
// A demon comes into sight: up out of the lava over the edge of its yard, or down from the wall (home.enter). Only the picture: where it stands is where it stands.
export const COMING = 1.4; const _c = { x: 0, y: 0, z: 0 };
export function comes(o) { const h = o.home, b = o.b; if (!h?.enter) return; const dx = b.x - h.x, dz = b.z - h.z, l = Math.hypot(dx, dz), far = h.half + 1.2; o.come = COMING + (o.wild.slot || 0) * .12; o.cd = h.y - (h.lava ?? h.y - 6) + .4; o.cx = l < .2 ? far : h.x + dx / l * far - b.x; o.cz = l < .2 ? 0 : h.z + dz / l * far - b.z; }
function coming(o, dt) { o.come = Math.max(0, o.come - dt); const u = 1 - Math.min(1, o.come / COMING), v = 1 - u; if (o.home.enter === 'wall') { _c.x = _c.z = 0; _c.y = 8 * (1 - u * u); } else { _c.x = o.cx * v; _c.z = o.cz * v; _c.y = o.cd * v * (1.3 * u - v); } return _c; }
export function show(o, dt) { // and that is how it looks
  const b = o.b, B = o.B, slow = Math.hypot(b.vx, b.vz); const c = o.come > 0 ? coming(o, dt) : null; B.place(b.x + (c ? c.x : 0), b.y + (c ? c.y : 0), b.z + (c ? c.z : 0), b.yaw, b.pitch); B.walk(b.J.on ? Math.min(b.run, slow) : Math.max(b.v, slow * 0.8), b.w);
  if (o.et > 0) { o.et -= dt; if (o.et > 0) { B.lookAt(o.ex, o.ey, o.ez); o.eyes = true; } else if (o.eyes) { B.lookAt(null); o.eyes = false; } }
  if (o.fade !== o.want) o.fade = o.want > o.fade ? Math.min(o.want, o.fade + dt * 1.6) : Math.max(o.want, o.fade - dt * 1.9); const f = o.fade * (1 - o.shy) * (o.thin ?? 1); if (f !== o.shown) { o.shown = f; B.fade(f); B.root.visible = f > 0.01; }
}
