// WOK WARS: the rules. No graphics in here, so it runs just as well in a test
// or (later) on a server. Runners are upright cylinders; every step is 1/60 s.
import { makeCourse, poseCourse, popping, solidAt, there, rng, STREAM, BANK, PACE } from './course.js';

export const DT = 1 / 60;
export const P = {
  R: 0.42, FOOT: 0.34, H: 1.35, H_SLIDE: 0.7, G: 27, JUMP: 10.3, JUMP2: 9.4, RUN: PACE, CHILI: 10, SLIDE: 10.8, DASH: 15, STEP: 0.42,
  STUN: 0.8, SAFE: 1.1, MAXFALL: 28, WIND: 0.22, // WIND: how much of a gust you feel, s
};
export const POWERS = ['soy', 'shield', 'chili', 'bounce', 'rice', 'whirl', 'dash', 'cookie'];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export function newRunner(id, opt = {}) {
  return {
    id, name: opt.name || '', bot: opt.bot || null, look: opt.look || null,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI, ground: null, air: 0, jumps: 0, buffer: 0, held: false, sprung: null,
    stun: 0, safe: 0, slide: 0, slideCd: 0, climb: 0, dead: 0,
    power: null, chili: 0, shield: 0, spring: 0, sticky: 0, whirl: 0, slip: 0,
    cp: 0, falls: 0, fallsHere: 0, coins: 0, done: 0, place: 0, node: 0, stuck: 0, best: 0, emote: null, emoteT: 0, hits: 0,
  };
}

// Where a hazard is at time t (once per step, and only when somebody is near).
const off = (d, half) => (half ? Math.sign(d) * Math.max(0, Math.abs(d) - half) : d);
function pose(h, t) {
  if (h.when === t) return; h.when = t;
  if (h.kind === 'bar') { h.a = h.ang(t); h.w = h.ang(t + 0.02) - h.a; }
  else if (h.kind === 'ball') { h.pos(t, h.o); h.wx = h.o.x; h.wy = h.o.y; h.wz = h.o.z; h.on = h.o.on; }
  else { const a = h.ang(t); h.wv = h.ang(t + 0.02) - a; h.a = a; h.wx = h.x + Math.sin(a) * h.L; h.wy = h.y - Math.cos(a) * h.L; h.wz = h.z; }
}

// Closest point of a solid's footprint to (x, z). Fills q: distance d, the way
// out (nx, nz), and the height of the top there.
const q = { d: 0, nx: 0, nz: 0, top: 0, inside: false };
function probe(s, x, z) {
  const dx = x - s.cx, dz = z - s.cz;
  if (s.kind === 'cyl') {
    const l = Math.hypot(dx, dz);
    q.inside = l < s.r; q.d = Math.max(0, l - s.r); q.nx = l > 1e-4 ? dx / l : 1; q.nz = l > 1e-4 ? dz / l : 0; q.pen = l - s.r; q.top = s.cy;
    return q;
  }
  const ex = Math.abs(dx) - s.hx, ez = Math.abs(dz) - s.hz;
  q.inside = ex < 0 && ez < 0;
  if (q.inside) {
    q.d = 0;
    if (ex > ez) { q.nx = Math.sign(dx) || 1; q.nz = 0; q.pen = ex; } else { q.nx = 0; q.nz = Math.sign(dz) || 1; q.pen = ez; }
  } else {
    const ox = Math.max(0, ex) * Math.sign(dx), oz = Math.max(0, ez) * Math.sign(dz), l = Math.hypot(ox, oz);
    q.d = q.pen = l; q.nx = l ? ox / l : 1; q.nz = l ? oz / l : 0;
  }
  q.top = s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * clamp((dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5, 0, 1) : s.cy;
  return q;
}

// The height of the floor under a point, or -Infinity.
export function floorAt(C, x, z, y, foot = 0) {
  let top = -Infinity;
  for (const s of C.near(x, z)) { if (s.gone) continue; probe(s, x, z); if (q.d <= foot && q.top <= y + P.STEP && q.top > top) top = q.top; }
  return top;
}

export function createRace({ seed = 1, level = 1, runners = [], only = null, countdown = 3.2 } = {}) {
  const C = makeCourse({ seed, level, only });
  const W = { C, seed, level, t: 0, clock: -countdown, runners, puddles: [], ev: [], finished: 0, R: rng(seed ^ 0x5bd1e995) };
  runners.forEach((p, i) => { const s = spot(i); p.x = s.x; p.y = 0; p.z = s.z; p.yaw = Math.PI; });
  function spot(i) { return { x: ((i % 4) - 1.5) * 2.6 + (Math.floor(i / 4) % 2 ? 0.6 : 0), z: Math.floor(i / 4) * 2.4 - 1.6 }; }
  const emit = (type, p, o = {}) => W.ev.push({ type, id: p ? p.id : null, x: p ? p.x : 0, y: p ? p.y : 0, z: p ? p.z : 0, ...o });
  W.emit = emit; W.knock = knock;
  W.stick = (p, from) => { if (p.shield > 0) { p.shield = 0; emit('shieldbreak', p); } else p.sticky = 2.6; emit('rice', p, { from }); };
  W.drop = p => { if (!p.lastDrop || Math.hypot(p.x - p.lastDrop.x, p.z - p.lastDrop.z) > 1.3) { p.lastDrop = { x: p.x, z: p.z }; W.puddles.push({ x: p.x, y: p.y, z: p.z, owner: p.id, until: W.t + 9 }); } };

  function knock(p, vx, vy, vz, by, from) {
    if (p.safe > 0 || p.dead > 0 || p.done) return false;
    if (p.remote) { p.safe = 0.5; emit('shove', p, { vx, vy, vz, by, from }); return true; } // their own phone decides what happens
    if (p.shield > 0) { p.shield = 0; p.safe = 0.9; emit('shieldbreak', p); return false; }
    p.vx = vx; p.vy = vy; p.vz = vz; p.stun = P.STUN; p.safe = P.STUN + P.SAFE; p.ground = null; p.slide = 0; p.climb = 0; p.hits++;
    emit('hit', p, { by });
    return true;
  }

  const kind = p => level === 1 && !W.online && !p.bot; // a person alone in Mild
  function respawn(p) {
    p.fallsHere++; p.falls++;
    // After some falls in one place the mountain gives you a hand.
    let help = false;
    if (p.fallsHere >= (p.bot ? 3 : 3 + level) && p.cp < C.checkpoints.length - 1) { p.cp++; p.fallsHere = 0; help = true; if (!p.bot && (W.online || W.timed)) p.penalty = (p.penalty || 0) + 10; } // time only where times are compared (and the referee online wants to see it)
    const k = C.checkpoints[p.cp], b = !help && kind(p) && p.last; // mild: back to where you last stood
    p.x = b ? b.x : k.x + (W.R() - 0.5) * 3; p.y = (b || k).y + 1.2; p.z = (b || k).z; p.vx = p.vy = p.vz = 0; p.yaw = Math.atan2(k.fx, k.fz);
    if (!p.bot && !p.remote) p.back = 0.6; // the thumb is still pushing: first land
    p.stun = 0; p.safe = b ? 2.4 : 1.6; p.calm = b ? 5 : 0; p.slide = 0; p.ground = null; p.node = k.node; p.nodeFor = -1; p.stuck = 0; p.jumps = 0; p.sticky = 0; p.slip = 0; p.dead = 0;
    emit('respawn', p, { help });
  }

  function usePower(p) {
    let k = p.power;
    if (!k || p.stun > 0) return;
    p.power = null;
    if (k === 'cookie') k = ['shield', 'chili', 'bounce', 'whirl', 'dash'][Math.floor(W.R() * 5)];
    emit('power', p, { k });
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    if (k === 'shield') p.shield = 12;
    if (k === 'chili') p.chili = 4;
    if (k === 'bounce') { p.vy = 16; p.ground = null; p.jumps = 1; p.cut = false; }
    if (k === 'dash') { p.vx = fx * P.DASH; p.vz = fz * P.DASH; p.vy = Math.max(p.vy, 2.8); p.ground = null; p.slip = 0.35; p.safe = Math.max(p.safe, 0.45); }
    if (k === 'soy') p.trail = 2.2;
    if (k === 'whirl') {
      p.whirl = 0.7;
      if (!W.online) for (const o of runners) if (o !== p) { const dx = o.x - p.x, dz = o.z - p.z, l = Math.hypot(dx, dz) || 1; if (l < 4.5 && Math.abs(o.y - p.y) < 3) knock(o, dx / l * 8, 6, dz / l * 8, 'whirl'); }
    }
    if (k === 'rice' && !W.online) {
      let best = null, bd = 30;
      for (const o of runners) if (o !== p && !o.done && !o.dead) { const l = Math.hypot(o.x - p.x, o.z - p.z) + (o.s < p.s ? 8 : 0); if (l < bd) { bd = l; best = o; } }
      if (best) W.stick(best, p.id);
    }
  }

  // ------------------------------------------------------------ one runner
  const idle = { x: 0, z: 0, jump: false, slide: false, use: false };
  const less = v => (v > DT ? v - DT : 0);
  function move(p, inp) {
    const dt = DT;
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) respawn(p); return; }
    p.calm = p.calm > 0 && !(p.back <= 0 && (inp.jump || Math.hypot(inp.x, inp.z) > 0.1)) ? less(p.calm) : 0; // back in the middle of it: look round first, nothing hits you until you go
    p.stun = less(p.stun); if (!p.calm) p.safe = less(p.safe); p.slide = less(p.slide); p.slideCd = less(p.slideCd); p.chili = less(p.chili); p.shield = less(p.shield);
    p.sticky = less(p.sticky); p.whirl = less(p.whirl); p.slip = less(p.slip); p.climb = less(p.climb); p.buffer = less(p.buffer); p.emoteT = less(p.emoteT); p.back = less(p.back);
    if (W.clock < 0 || p.back > 0) inp = idle;
    if (p.stun > 0) inp = idle;
    let mx = inp.x, mz = inp.z;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) { mx /= ml; mz /= ml; }
    const mag = Math.min(1, ml);
    if (mag > 0.1 || inp.jump) p.emoteT = 0;

    if (inp.use && !p.useHeld) usePower(p);
    p.useHeld = inp.use;
    if (inp.jump && !p.held) p.buffer = 0.18;
    const release = !inp.jump && p.held; p.held = inp.jump;

    if (p.ground?.gone) p.ground = null; // it fell away under you
    const g = p.ground, surf = g ? g.surf : null;
    // carried by what you stand on
    if (g) {
      let nx = p.x + (g.cx - g.px), nz = p.z + (g.cz - g.pz);
      const a = g.cyaw - g.pyaw;
      if (a) { const rx = nx - g.cx, rz = nz - g.cz, co = Math.cos(a), si = Math.sin(a); nx = g.cx + rx * co + rz * si; nz = g.cz - rx * si + rz * co; p.yaw += a; }
      if (g.conv) { nx += g.conv[0] * dt; nz += g.conv[1] * dt; }
      p.x = nx; p.z = nz; p.y += g.cy - g.py;
    }

    // one speed for everybody, a little less up a stair
    let top = p.chili > 0 ? P.CHILI : P.RUN;
    if (g && g.kind === 'ramp') top *= 1 - 0.3 * clamp((mx * g.ux + mz * g.uz) * (g.y1 - g.y0) / (2 * g.lhz), 0, 1);
    if (p.sticky > 0) top *= 0.45;

    // slide: a burst forward, low enough for the high bars
    if (inp.slide && !p.slideHeld && p.slideCd <= 0 && p.stun <= 0) {
      const fx = mag > 0.2 ? mx / mag : Math.sin(p.yaw), fz = mag > 0.2 ? mz / mag : Math.cos(p.yaw);
      p.slide = 0.62; p.slideCd = 1.05; p.vx = fx * P.SLIDE; p.vz = fz * P.SLIDE; if (!g) p.vy = Math.max(p.vy, 1.5);
      emit('slide', p);
    }
    p.slideHeld = inp.slide;

    // steering
    const oil = g && p.slipOn;
    let acc = g ? (surf === 'ice' ? 11 : surf === 'slide' ? 10 : oil ? 7 : 84) : 31;
    if (p.slide > 0 || p.slip > 0) acc = 9;
    if (p.stun > 0) acc = g ? 14 : 1.5;
    let tx = mx * top; const tz = mz * top;
    for (const w of C.winds) if (p.z < w.z1 && p.z > w.z0 && p.x > w.x0 && p.x < w.x1) tx += w.push(W.t) * P.WIND;
    let dvx = tx - p.vx, dvz = tz - p.vz;
    const dl = Math.hypot(dvx, dvz), lim = acc * dt;
    if (dl > lim) { dvx *= lim / dl; dvz *= lim / dl; }
    // keep the speed you got from a dash or a slide a little longer
    p.vx += dvx; p.vz += dvz;
    if (g && g.kind === 'ramp') {
      const sl = (g.y1 - g.y0) / (2 * g.lhz);
      if (surf === 'slide') { p.vx = clamp(p.vx - g.ux * sl * 26 * dt, -17, 17); p.vz = clamp(p.vz - g.uz * sl * 26 * dt, -17, 17); }
    }
    if (mag > 0.15 && p.stun <= 0) p.yaw += wrap(Math.atan2(mx, mz) - p.yaw) * Math.min(1, dt * 14);

    // jump, double jump
    const jf = p.sticky > 0 ? 0.75 : 1;
    if (p.buffer > 0 && p.stun <= 0) {
      if (g || p.air < 0.14) { p.vy = P.JUMP * jf; p.ground = null; p.air = 1; p.jumps = 1; p.buffer = 0; p.slide = 0; p.cut = true; emit('jump', p); }
      else if (p.climb > 0) { p.vy = P.JUMP; p.jumps = 1; p.buffer = 0; p.climb = 0; emit('jump', p); }
      else if (p.jumps < 2) { p.vy = P.JUMP2 * jf; p.jumps = 2; p.buffer = 0; p.flip = 0.5; emit('jump2', p); }
    }
    if (release && p.cut && p.vy > 5) p.vy = 5; // a short press is a short hop
    if (p.vy <= 0) p.cut = false;
    p.flip = Math.max(0, (p.flip || 0) - dt);

    // fall and go
    const wasGround = !!p.ground, oy = p.y;
    p.vy = Math.max(-P.MAXFALL, p.vy - P.G * dt);
    p.x += p.vx * dt; p.z += p.vz * dt;
    let ny = p.y + p.vy * dt;

    const near = C.near(p.x, p.z);
    // still under something low: stay down
    if (p.low && p.slide <= 0) for (const s of near) if (!s.gone && s !== p.ground && !s.crush) { probe(s, p.x, p.z); if (q.d < P.R && q.top - s.h > p.y + P.H_SLIDE - 0.25 && q.top - s.h < p.y + P.H) { p.slide = 0.05; break; } }
    p.low = p.slide > 0;
    const H = p.low ? P.H_SLIDE : P.H;
    // the floor
    let floor = null, ft = -Infinity;
    if (p.vy <= 0.01) for (const s of near) {
      if (s.gone) continue;
      probe(s, p.x, p.z);
      if (q.d > P.FOOT) continue;
      const rise = s.cy - s.py;
      const reach = wasGround ? P.STEP : 0.16;
      if (oy >= q.top - rise - reach && ny <= q.top + (wasGround ? 0.3 : 0) && q.top > ft) { ft = q.top; floor = s; }
    }
    p.ground = null;
    if (floor) {
      const v = p.vy;
      ny = ft; p.vy = 0;
      if (floor.bounce && p.stun <= 0) { p.vy = floor.bounce; p.jumps = 1; p.air = 1; p.cut = false; p.sprung = floor.id; floor.hitT = W.t; emit('bounce', p, { s: floor.id }); }
      else if (floor.pop && popping(floor, W.t)) { p.vy = floor.pop; p.jumps = 1; p.air = 1; p.cut = false; p.sprung = floor.id; emit('pop', p, { s: floor.id }); }
      else {
        p.ground = floor; p.jumps = 0; p.sprung = null; if (floor.crumble) tread(floor);
        if (!wasGround && p.air > 0.25) { emit('land', p, { v }); }
        p.air = 0;
      }
    } else p.air += dt;
    p.y = ny;

    // walls, ceilings, things that push
    for (const s of near) {
      if (s === p.ground || s.gone) continue;
      probe(s, p.x, p.z);
      const bottom = q.top - s.h;
      if (q.d >= P.R || p.y >= q.top - (p.ground ? P.STEP : 0.05) || p.y + H <= bottom) continue;
      if (s.crush && s.cy < s.py - 1e-4) { // coming down on your head
        const a = Math.atan2(p.x - s.cx, p.z - s.cz);
        if (!knock(p, Math.sin(a) * 6, 3, Math.cos(a) * 6, 'steamer')) { p.x = s.cx + Math.sin(a) * (s.r + P.R); p.z = s.cz + Math.cos(a) * (s.r + P.R); }
        continue;
      }
      if (s.kind === 'ramp' && q.d === 0 && q.top - p.y < 0.6) { p.y = q.top; if (p.vy < 0) p.vy = 0; continue; } // a slope that rises faster than you do
      if (oy + H <= bottom + 0.15 && p.vy > 0) { p.y = bottom - H; p.vy = 0; continue; }
      const nx = q.nx, nz = q.nz, out = q.inside ? P.R - q.pen : P.R - q.d, t = q.top;
      if (q.inside && s.crush) { p.x += nx * Math.min(out, 0.3); p.z += nz * Math.min(out, 0.3); } else { p.x += nx * out; p.z += nz * out; }
      const into = p.vx * nx + p.vz * nz;
      if (into < 0) { p.vx -= nx * into; p.vz -= nz * into; }
      if (s.push) { const sv = (s.cx - s.px) / dt * nx + (s.cz - s.pz) / dt * nz; if (sv > 1.6) knock(p, nx * 7.5, 5.5, nz * 7.5, s.look === 'piston' ? 'piston' : 'ice'); }
      const want = mx * nx + mz * nz < -0.35;
      if (want && p.stun <= 0 && !p.ground) {
        if (s.climb) { p.vy = 5.4; p.climb = 0.15; p.jumps = 1; if (t - p.y < 0.5) p.vy = 6.8; }
        else if (t - p.y < 1.05 && p.vy < 4 && p.climb <= 0 && s.name !== 'high') { p.vy = Math.sqrt(2 * P.G * (t - p.y + 0.3)); p.climb = 0.35; emit('mantle', p); }
      } else if (want && s.climb && p.stun <= 0 && p.ground) { p.vy = 5.4; p.ground = null; p.climb = 0.15; p.y += 0.06; p.air = 1; p.jumps = 1; }
    }

    // soy sauce on the floor
    p.slipOn = false;
    for (const u of W.puddles) if (u.owner !== p.id && p.ground && Math.hypot(p.x - u.x, p.z - u.z) < 0.95 && Math.abs(p.y - u.y) < 0.6) {
      p.slipOn = true;
      if (p.safe <= 0 && !u.used?.[p.id]) { (u.used ||= {})[p.id] = 1; knock(p, p.vx * 0.9, 3.5, p.vz * 0.9, 'soy'); }
    }
    if (p.trail > 0) { p.trail -= dt; if (p.ground && !p.ground.move) W.drop(p); }

    // dangers
    if (p.safe <= 0) for (const h of C.hazardsAt(p.z)) {
      if (p.z < h.far || p.z > h.near) continue;
      pose(h, W.t);
      if (h.kind === 'bar') {
        if (p.y > h.y + h.rad || p.y + H < h.y - h.rad) continue;
        const rx = p.x - h.x, rz = p.z - h.z;
        for (let k = 0; k < h.arms; k++) {
          const a = h.a + k * Math.PI * 2 / h.arms, ax = Math.cos(a), az = Math.sin(a);
          const u = clamp(rx * ax + rz * az, h.r0, h.len), dx = rx - ax * u, dz = rz - az * u;
          if (Math.hypot(dx, dz) < h.rad + 0.32) { const w = Math.sign(h.w); knock(p, -az * w * h.force, 6, ax * w * h.force, 'bar'); break; }
        }
      } else if (h.on !== false) {
        const my = clamp(h.wy, p.y + 0.3, p.y + H - 0.25), dx = off(p.x - h.wx, h.half), dy = my - h.wy, dz = p.z - h.wz, l = Math.hypot(dx, dy, dz);
        if (l < h.r + 0.34) {
          const hl = Math.hypot(dx, dz) || 1, roll = h.kind === 'ball' ? h.o.vz / h.v : 0;
          if (h.kind === 'swing') knock(p, Math.sign(h.wv) * h.force, 6, dz / hl, 'swing'); else knock(p, dx / hl * 4, 6, dz / hl * 2 + roll * h.force * 0.8, 'ball');
        }
      }
    }

    // things to pick up
    if (!p.power && !p.done) for (const it of C.items) if (Math.abs(it.z - p.z) < 1.1 && it.until <= W.t && !p.power && Math.abs(it.x - p.x) < 1.1 && Math.abs(it.y - p.y - 0.7) < 1.3) {
      it.until = W.t + 5;
      if (W.online) { emit('claim', p, { i: it.id }); continue; } // two may want it: the host says who has it
      p.power = POWERS[Math.floor(W.R() * POWERS.length)]; emit('pick', p, { k: p.power });
    }
    if (!p.bot) for (const k of C.coins) if (!k.got && Math.abs(k.z - p.z) < 1 && Math.abs(k.x - p.x) < 0.95 && Math.abs(k.y - p.y - 0.65) < 1.2) { k.got = true; p.coins++; emit('coin', p, { c: k.id }); }

    // checkpoints, the finish, the sauce
    if (p.ground) for (let i = p.cp + 1; i < C.checkpoints.length; i++) {
      const k = C.checkpoints[i];
      if (Math.abs(p.x - k.x) < k.hx + 0.3 && Math.abs(p.z - k.z) < k.hz + 0.3 && Math.abs(p.y - k.y) < 0.5) {
        const cut = i > p.cp + 2; p.cp = i; p.fallsHere = 0; emit('check', p, { cp: i, cut, zone: k.zone }); break;
      }
    }
    const fin = C.finish;
    if (!p.done && p.y > fin.y - 0.5 && p.cp === C.checkpoints.length - 1 && (p.x - fin.x) * fin.fx + (p.z - fin.z) * fin.fz > 0) { p.done = W.clock + (p.penalty || 0); p.place = ++W.finished; emit('finish', p, { place: p.place }); }
    if (kind(p) && p.ground && p.stun <= 0) stood(p, p.ground);
    { const wet = C.wet(p.x); if (p.y < C.level(p.z) + (wet ? STREAM + 0.2 : BANK)) { p.dead = 0.75; p.ground = null; p.vx = p.vz = 0; emit(wet ? 'splash' : 'swept', p, { zone: C.zoneAt(p.x, p.z) }); } }
    p.s = C.progress(p);
  }

  // the last firm place somebody stood on, a step away from the edge
  function stood(p, s) {
    if (s.move || s.push || s.crumble || s.blink) return;
    let x, z; const l = p.last ||= { x: 0, y: 0, z: 0 };
    if (s.kind === 'cyl') { const dx = p.x - s.x, dz = p.z - s.z, k = Math.min(1, Math.max(0, s.r - 1.2) / (Math.hypot(dx, dz) || 1)); x = s.x + dx * k; z = s.z + dz * k; }
    else { const ex = Math.max(0, s.hx - 1.2), ez = Math.max(0, s.hz - 1.2); x = clamp(p.x, s.x - ex, s.x + ex); z = clamp(p.z, s.z - ez, s.z + ez); }
    if (s.conv) z = s.z - Math.sign(s.conv[1]) * (s.hz - 1.2); // a belt: where it begins, or it carries you off before you have looked round
    l.x = x; l.z = z; l.y = probe(s, x, z).top;
  }

  // Old planks: they shake from the first step on them, fall, and come back later.
  // Every phone does this for itself, for the runners it sees.
  function tread(s) { if (s.trod == null) { s.trod = W.t; emit('creak', null, { x: s.x, y: s.y, z: s.z, s: s.id }); } }
  function planks() {
    for (const s of C.crumbles) {
      if (s.trod == null) continue;
      const k = W.t - s.trod, { hold, back } = s.crumble;
      if (k < hold) { s.warn = Math.min(1, 0.35 + k / hold); s.show = 1; }
      else if (k < hold + back) { if (!s.gone) { s.gone = true; s.warn = 0; emit('crack', null, { x: s.x, y: s.y, z: s.z, s: s.id }); } s.show = Math.max(1 - (k - hold) / 0.6, 1 - (hold + back - k) / 0.5, 0); }
      else { s.trod = null; s.gone = false; s.show = 1; }
    }
  }

  // ------------------------------------------------------------ all of them
  for (const s of C.crumbles) { s.show = 1; s.warn = 0; s.gone = false; s.trod = null; }
  poseCourse(C, 0); poseCourse(C, 0);

  W.step = inputs => {
    W.t += DT; W.clock += DT;
    if (W.clock >= 0 && W.clock < DT) emit('go');
    poseCourse(C, W.t); if (C.crumbles.length) planks();
    if (W.puddles.length) W.puddles = W.puddles.filter(u => u.until > W.t);
    for (const p of runners) {
      if (p.remote) { // moved by the network
        p.safe = Math.max(0, p.safe - DT); p.s = C.progress(p);
        if (p.ground && C.crumbles.length) for (const s of C.near(p.x, p.z)) if (s.crumble && !s.gone && probe(s, p.x, p.z).d < 0.2 && Math.abs(q.top - p.y) < 0.5) tread(s);
        continue;
      }
      const inp = p.done ? idle : p.bot ? think(W, p) : inputs[p.id] || idle;
      move(p, inp);
    }
    // runners shoulder each other aside
    for (let i = 0; i < runners.length; i++) for (let j = i + 1; j < runners.length; j++) {
      const a = runners[i], b = runners[j];
      if (a.dead > 0 || b.dead > 0 || Math.abs(a.y - b.y) > 1.1) continue;
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
      if (l < 0.8 && l > 1e-3) {
        const push = (0.8 - l) * 0.25;
        if (!a.remote) { a.x -= dx / l * push; a.z -= dz / l * push; } if (!b.remote) { b.x += dx / l * push; b.z += dz / l * push; }
        for (const [s, o, w] of [[a, b, 1], [b, a, -1]]) if (s.slide > 0 && !s.remote && o.slide <= 0 && o.safe <= 0) knock(o, dx / l * w * 6, 4, dz / l * w * 6, 'tackle', s.id);
      }
    }
  };
  // who is where in the race
  W.order = () => runners.slice().sort((a, b) => (a.done && b.done ? a.done - b.done || a.place - b.place : a.done ? -1 : b.done ? 1 : C.progress(b) - C.progress(a)));
  W.emote = (p, k) => { p.emote = k; p.emoteT = 2.6; emit('emote', p, { k }); };
  return W;
}

// ---------------------------------------------------------------- the bots
// They walk the course's nodes. The mountain is a function of the time, so a
// bot can look ahead: what if I run on, wait, jump or duck now? skill 0 (first
// time) .. 1 .. 1.15 (expert): how far and how sharp it looks, how often it
// makes a mistake, and whether it dares the short line.
const act = { x: 0, z: 0, jump: false, slide: false, use: false }, spotAt = { x: 0, y: 0, z: 0 }, ballAt = {};
const TICK = 0.075, MOST = 18, RUN = 0, JUMP = 1, DUCK = 2;
const threats = []; let nThreats = 0;
// the dangers near a bot, with their places at every moment ahead
function lookOut(C, p, t, n, deep) {
  nThreats = 0;
  for (const h of C.risks) { // from the foot up
    if (h.far > p.z + 2) continue; if (h.near < p.z - deep) { if (h.near < p.z - deep - 45) break; continue; }
    if ((h.kind === 'bar' || h.kind === 'swing') && Math.abs(h.x - p.x) > (h.len || 3) + 5) continue;
    const e = threats[nThreats++] ||= { h: null, x: new Float64Array(MOST), y: new Float64Array(MOST), z: new Float64Array(MOST) }; e.h = h;
    for (let k = 0; k < n; k++) {
      const tk = t + k * TICK;
      if (h.kind === 'bar') { const a = h.ang(tk); e.x[k] = Math.cos(a); e.z[k] = Math.sin(a); }
      else if (h.kind === 'swing') { const a = h.ang(tk); e.x[k] = h.x + Math.sin(a) * h.L; e.y[k] = h.y - Math.cos(a) * h.L; e.z[k] = h.z; }
      else if (h.kind === 'ball') { h.pos(tk, ballAt); e.x[k] = ballAt.x; e.y[k] = ballAt.on ? ballAt.y : -99; e.z[k] = ballAt.z; }
      else { solidAt(h, tk, spotAt); e.x[k] = spotAt.x; e.y[k] = there(h, tk) ? spotAt.y : -99; e.z[k] = spotAt.z; }
    }
  }
}
// When would this way of moving go wrong? In seconds; 9: not as far as I can see.
// till: stand still from then on.
let hitBy = null;
function foresee(p, vx, vz, how, n, slope, lo, hi, till = 9) {
  const from = Math.ceil(p.safe / TICK);
  for (let k = Math.max(1, from); k < n; k++) {
    const tt = k * TICK, go = Math.min(tt, till), x = clamp(p.x + vx * go, lo, hi), z = p.z + vz * go, y = p.y - vz * go * slope + (how === JUMP ? Math.max(0, P.JUMP * tt - P.G / 2 * tt * tt) : 0), H = how === DUCK && tt < 0.6 ? P.H_SLIDE : P.H;
    for (let i = 0; i < nThreats; i++) {
      const e = threats[i], h = e.h;
      if (z < h.far - 0.2 || z > h.near + 0.2) continue;
      let bad = false;
      if (h.kind === 'bar') {
        if (y < h.y + h.rad + 0.06 && y + H > h.y - h.rad - 0.04) for (let q = 0; q < h.arms && !bad; q++) {
          const s = q ? -1 : 1, ax = e.x[k] * s, az = e.z[k] * s, rx = x - h.x, rz = z - h.z, u = clamp(rx * ax + rz * az, h.r0, h.len); bad = Math.hypot(rx - ax * u, rz - az * u) < h.rad + 0.42;
        }
      } else if (h.kind === 'ball' || h.kind === 'swing') {
        const dy = clamp(e.y[k], y + 0.3, y + H - 0.25) - e.y[k]; bad = Math.hypot(off(x - e.x[k], h.half), dy, z - e.z[k]) < h.r + 0.46;
      } else if (y < e.y[k] - 0.05 && y + H > e.y[k] - h.h) {
        const dx = Math.abs(x - e.x[k]), dz = Math.abs(z - e.z[k]); bad = h.kind === 'cyl' ? Math.hypot(dx, dz) < h.r + P.R + 0.08 : dx < h.hx + P.R + 0.08 && dz < h.hz + P.R + 0.05;
      }
      if (bad) { hitBy = h; return tt; }
    }
  }
  return 9;
}
// How long am I in the air when I jump now and come down on s? And is it there
// by then, within reach? two: with a second jump.
function leap(W, p, s, two) {
  const j = P.JUMP, g = P.G; let T = 0;
  for (let i = 0; i < 2; i++) {
    solidAt(s, W.t + (T || 0.6), spotAt); const h = spotAt.y - p.y;
    if (two) { const u = P.JUMP2 ** 2 - 2 * g * (h - j * j / g / 2); if (u < 0) return 0; T = j / g + (P.JUMP2 + Math.sqrt(u)) / g; }
    else { const u = j * j - 2 * g * h; if (u < 0) return 0; T = (j + Math.sqrt(u)) / g; }
  }
  const rad = s.kind === 'cyl' ? s.r : Math.min(s.hx, s.hz);
  return Math.hypot(spotAt.x - p.x, spotAt.z - p.z) - rad + 0.25 < P.RUN * 0.97 * T && there(s, W.t + T) && there(s, W.t + T + 0.25) ? T : 0;
}
const gauss = W => (W.R() + W.R() + W.R() - 1.5) * 1.15; // about -1.7 .. 1.7

function think(W, p) {
  const C = W.C, b = p.bot, a = act, sk = Math.min(1, b.skill), dumb = 1 - sk, g = p.ground;
  a.x = a.z = 0; a.jump = a.slide = a.use = false;
  b.blind ??= -1;
  if (W.clock < (b.react ??= W.R() * (0.2 + 0.7 * dumb)) || p.stun > 0 || p.dead > 0) return a;

  // ---- which node, and what of it
  let n = C.nodes[p.node];
  for (let guard = 0; n && guard < 4; guard++) {
    if (p.nodeFor !== p.node) { // a new one
      p.nodeFor = p.node; b.t = W.t; b.off = (n.spread || 0) * (W.R() * 2 - 1); b.on = null; b.fromX = p.x; b.fromZ = p.z;
      b.ax = gauss(W) * dumb * 1.05; b.az = gauss(W) * dumb * 1.05; b.err = gauss(W) * dumb * 0.24; b.edge = 0.3 + W.R() * 0.45 * dumb;
      if (W.R() < 0.3 * dumb * dumb) b.blind = W.t + 0.6 + W.R(); // looking somewhere else
    }
    let done = false;
    if (n.any) {
      done = (g && n.any.includes(g.id) && !n.pad) || (p.sprung != null && n.any.includes(p.sprung) && p.vy > 4);
      if (!done && g && b.was !== g.id) { // on another one than I meant: go on from there
        b.was = g.id; for (let j = Math.max(0, p.node - 6); j < p.node + 3; j++) if (j !== p.node && C.nodes[j]?.any?.includes(g.id) && !C.nodes[j].pad) { p.node = C.nodes[j].next ?? j + 1; break; }
        if (p.nodeFor !== p.node) { n = C.nodes[p.node]; continue; }
      }
    } else {
      const dx = n.x - p.x, dz = n.z - p.z, near = Math.hypot(dx + b.off, dz) < n.r;
      done = g && Math.abs(p.y - n.y) < 1.6 && (near || (dz > 0.3 && !n.climb && (n.free || Math.abs(dx) < Math.max(2.5, n.r + (n.spread || 0)))));
    }
    if (!done) break;
    if (n.rest && W.R() < 0.45 * dumb) b.pause = W.t + 0.15 + W.R() * 0.95 * dumb;
    p.node = n.alt && p.fallsHere === 0 && b.skill + (W.R() - 0.5) * 0.5 > n.alt.skill ? n.alt.to : n.next ?? p.node + 1;
    n = C.nodes[p.node];
  }
  if (!n) { a.z = -1; return a; }
  if (W.t - b.t > 7) { b.t = W.t; p.y = -99; W.emit('lost', p); return a; } // lost: start again from the last landing

  // ---- where to
  let s = null, tx = n.x + b.off, tz = n.z, ty = n.y;
  if (n.any) {
    if (b.on == null || (g && (b.look ?? 0) < W.t)) { // the one that is there when I come, and near
      let bd = 1e9; b.look = W.t + 0.15; const keep = b.on;
      for (const id of n.any) {
        const q = C.solids[id], eta = Math.hypot(q.cx - p.x, q.cz - p.z) / P.RUN + 0.15;
        let v = Math.hypot(q.cx - p.x, q.cz - p.z) + (id === keep ? -0.8 : 0) + ((id * 7 + (b.lean ??= Math.floor(W.R() * 9))) % 9) * 0.12 * (1 + dumb);
        if (!there(q, W.t + eta) || !there(q, W.t + eta + 0.3)) v += 20;
        if (q.pop) v += mod(-(W.t + eta + q.phase), q.period) * 5;
        if (v < bd) { bd = v; b.on = id; }
      }
    }
    s = C.solids[b.on];
  }
  let go = 1, jump = false, duck = false;

  if (!g) {
    // ---- in the air: steer to the place where it will be when I come down
    solidAtNow(s, W.t); const top = s ? spotAt.y : ty;
    const left = (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * P.G * Math.max(0, p.y - top)))) / P.G; let tl = Math.max(0.05, left);
    if (b.two && p.jumps < 2) { if (p.vy < 0.6) { jump = true; b.two = false; } else tl += P.JUMP2 * 2 / P.G - 0.1; }
    if (s) {
      solidAt(s, W.t + tl, spotAt); const rad = s.kind === 'cyl' ? s.r : Math.min(s.hx, s.hz), k = Math.min(1, rad / 1.4);
      tx = spotAt.x + b.ax * k; tz = spotAt.z + b.az * k + (rad > 2 ? rad * 0.45 : 0);
      if (!jump && p.jumps < 2 && !b.two && p.vy < -1 && (Math.hypot(tx - p.x, tz - p.z) - rad > P.RUN * tl || p.y < top - 0.05)) jump = true;
      const dx = tx - p.x, dz = tz - p.z, v = Math.hypot(dx, dz) / tl; go = Math.min(1, v / P.RUN);
    } else if (!n.climb && !jump) { // run on in the air when there is floor where I come down
      const wx = tx - p.x, wz = Math.min(tz - p.z, -2), wl = Math.hypot(wx, wz), far = P.RUN * tl;
      if (Math.abs(floorAt(C, p.x + wx / wl * far, p.z + wz / wl * far, ty + 1.2, 0.05) - ty) < 1.2) { tz = p.z + wz; }
    }
    if (!s && p.jumps < 2 && p.vy < -1 && !jump && !n.climb) { if (floorAt(C, p.x + p.vx * tl, p.z + p.vz * tl, p.y + 0.4, 0.2) < ty - 1.2 || p.y < ty - 0.05) jump = true; }
  } else {
    b.two = false;
    if (s && !n.pad) { solidAt(s, W.t + 0.4, spotAt); const rad = s.kind === 'cyl' ? s.r : Math.min(s.hx, s.hz); tx = spotAt.x + b.ax * 0.3; tz = spotAt.z + (rad > 2 ? rad * 0.5 : 0); }
    if (!s && n.r < 1) { // narrow: stay on the line from the last node to this one
      const lx = n.x - b.fromX, lz = n.z - b.fromZ, l = Math.hypot(lx, lz); if (l > 1.6 && Math.abs(p.x - n.x) < 2.4) { const q = C.nodes[p.node - 1], sx = q && !q.any && Math.abs(q.x - n.x) < 0.3 ? n.x : p.x + (n.x - p.x) * Math.min(1, 1.5 / Math.max(0.1, p.z - n.z)); tx = sx; tz = Math.max(n.z, p.z - 1.3); }
    }
  }
  let dx = tx - p.x, dz = tz - p.z, dist = Math.hypot(dx, dz) || 1e-3, ux = dx / dist, uz = dz / dist;

  if (g) {
    const v = P.RUN * (0.73 + 0.27 * sk), shaky = (g.crumble && g.trod != null) || (g.blink && g.warn > 0.55);
    if (n.pad && s) { if (Math.hypot(s.cx - p.x, s.cz - p.z) < 0.45) go = 0; }
    else {
      // ---- is there floor where I'm about to step?
      const e = b.edge; let T = 0;
      if (!n.climb && floorAt(C, p.x + ux * e, p.z + uz * e, p.y + 0.25, 0.05) < p.y - 1) {
        if (!s) jump = true;
        else if ((T = leap(W, p, s, false))) jump = true; else if ((T = leap(W, p, s, true))) { jump = true; b.two = true; }
        else if (shaky && dist < 11) { jump = true; b.two = true; } else go = 0;
        if (T && !shaky && b.blind < W.t && inTheWay(W, p, b, T)) { jump = b.two = false; go = 0; }
      } else if (!n.climb && !n.air && ty > p.y + 0.5 && !s && dist < 1.6) jump = true;
      if (b.pause > W.t && !shaky) go = 0;
      // ---- things that stand in the way
      for (const o of C.near(p.x, p.z)) {
        if (o.climb || o === g || o.gone || o.kind === 'ramp' || o.crush || o.push) continue;
        const h = o.cy - p.y, low = h - o.h; if (h < 0.45 || (low > 1.4 && o.name !== 'high')) continue;
        const ox = o.cx - p.x, oz = o.cz - p.z;
        if (o.kind === 'box' && o.hx > 2.5) { // right across: over it or under it
          const f = -oz - o.hz; if (f < -0.2 || f > 1.7 || Math.abs(ox) > o.hx) continue;
          if (o.name === 'high') { if (p.slide > 0) continue; if (f < 1.1 && p.slideCd <= 0) duck = true; else if (f < 0.9) go = Math.min(go, 0.1); }
          else if (f < 1.25 && h < 1.9 && !n.climb) jump = true;
          continue;
        }
        const rr = (o.kind === 'cyl' ? o.r : Math.max(o.hx, o.hz)) + 0.6, f = ox * ux + oz * uz, l = ox * uz - oz * ux;
        if (f > 0 && f < rr + 1.1 && Math.abs(l) < rr) {
          if (o === s) { jump = true; continue; }
          if (h < 1.3 && o.look !== 'hub') jump = true;
          const side = l > 0 ? -1 : 1, x0 = ux; ux += uz * side * 1.1; uz -= x0 * side * 1.1;
        }
      }
      // ---- things that move: think a moment ahead
      if ((b.next ?? 0) <= W.t) { b.next = W.t + 0.05 + 0.05 * dumb; b.plan = b.blind > W.t ? 0 : plan(W, p, b, n, s, ux, uz, v, g); }
      const k = b.plan;
      if (k === JUMP) { jump = true; b.plan = 0; if (go < 0.2) go = 0.6; } else if (k === DUCK) { duck = true; b.plan = 0; if (go < 0.2) go = 0.6; }
      else if (k) { ux = k.x; uz = k.z; go = 1; jump = jump && k.jump !== false; if (floorAt(C, p.x + ux * 0.6, p.z + uz * 0.6, p.y + 0.3, 0.1) < p.y - 1) go = 0; }
    }
  }
  const ul = Math.hypot(ux, uz) || 1, sp = go * (g ? 0.73 + 0.27 * sk : 1);
  a.x = ux / ul * sp; a.z = uz / ul * sp;
  for (const w of C.winds) if (p.z < w.z1 && p.z > w.z0 && p.x > w.x0 && p.x < w.x1) a.x -= w.push(W.t - 0.14 * dumb) * P.WIND / P.RUN * (0.7 + 0.3 * sk);
  a.slide = duck && p.slideCd <= 0;
  a.jump = jump && !p.held;
  if (!g && p.vy > 0 && p.jumps === 1 && !a.jump && !(p.vy < 0.7 && b.two)) a.jump = p.held; // hold the button for a full jump
  if (p.power && g && (b.useAt ??= W.t + 1 + W.R() * 4) < W.t) {
    let clear = go > 0.9 && !s; if ((p.power === 'dash' || p.power === 'bounce') && (n.side || n.r < 1)) clear = false; else if (p.power === 'dash' || p.power === 'bounce') for (let k = 2; k < 9 && clear; k += 2) clear = floorAt(C, p.x + a.x * k, p.z + a.z * k, p.y + 1.2 + k * 0.6, 0.1) > p.y - 1; else clear = true;
    if (clear) { a.use = true; b.useAt = null; }
  }
  if (!p.power) b.useAt = null;
  return a;
}
const mod = (a, b) => ((a % b) + b) % b;
// Something that will hit me when I jump over to s now (and would not, here)?
function inTheWay(W, p, b, T) {
  const vx = (spotAt.x - p.x) / T, vz = (spotAt.z - p.z) / T, see = Math.min(MOST, Math.ceil((T + 0.15 + 0.2 * b.skill) / TICK));
  lookOut(W.C, p, W.t + b.err, see, Math.abs(spotAt.z - p.z) + 2);
  return nThreats > 0 && foresee(p, vx, vz, JUMP, see, 0, -99, 99, T) < 9 && foresee(p, 0, 0, RUN, 8, 0, -99, 99) > 8;
}
const solidAtNow = (s, t) => { if (s) solidAt(s, t, spotAt); };

// What to do about the things that come: nothing (0), JUMP, DUCK, or go this way.
const WAIT = { x: 0, z: 0, jump: false }, way = { x: 0, z: 0, jump: false };
const LANES = [[-0.62, -0.78], [0.62, -0.78], [-0.95, -0.3], [0.95, -0.3], [-0.9, 0.4], [0.9, 0.4]];
function plan(W, p, b, n, s, ux, uz, v, g) {
  const sk = Math.min(1, b.skill), see = Math.min(MOST, Math.round((0.5 + 0.62 * b.skill) / TICK));
  lookOut(W.C, p, W.t + b.err, see, see * TICK * v + 1); if (!nThreats) return 0;
  const l = Math.hypot(ux, uz) || 1, vx = ux / l * v, vz = uz / l * v, slope = g.kind === 'ramp' ? (g.y1 - g.y0) / (2 * g.lhz) : 0;
  const run = foresee(p, vx, vz, RUN, see, slope, -99, 99), by = hitBy;
  if (run > 8) return 0;
  if (by.kind === 'bar') { // jump it or duck it, at the last moment
    const soon = by.high ? 0.17 : 0.24;
    if (run > soon + 0.05 * (1 - sk)) return 0;
    if (by.high && p.slideCd <= 0 && foresee(p, vx * 1.25, vz * 1.25, DUCK, see, slope, -99, 99) > run + 0.3) return DUCK;
    if (!by.high && foresee(p, vx, vz, JUMP, see, slope, -99, 99) > run + 0.3) return JUMP;
  }
  // a place where nothing comes
  const stay = foresee(p, 0, 0, RUN, see, slope, -99, 99); let best = stay, out = WAIT;
  const lo = n.free ? n.x - n.free : -99, hi = n.free ? n.x + n.free : 99;
  if (n.free) for (const q of LANES) { const e = foresee(p, q[0] * v, q[1] * v, RUN, see, slope, lo, hi) - (q[1] > 0 ? 0.35 : q[1] < -0.5 ? 0 : 0.1); if (e > best + 0.05 || (e > 8 && out === WAIT)) { best = e; way.x = q[0]; way.z = q[1]; out = way; } }
  if (best < 8) { const e = foresee(p, -vx * 0.8, -vz * 0.8, RUN, see, slope, -99, 99) - 0.1; if (e > best + 0.1) { best = e; way.x = -ux / l * 0.8; way.z = -uz / l * 0.8; out = way; } }
  if (run >= best) return 0;
  if (n.rest && !n.any) { // up to the next quiet place?
    const wx = n.x - p.x, wz = n.z - p.z, wl = Math.hypot(wx, wz); if (wl > 0.8 && wl < 7 && foresee(p, wx / wl * v, wz / wl * v, RUN, see, slope, -99, 99, wl / v) > 8) return 0;
  }
  if (out === WAIT) return WAIT;
  return { x: way.x, z: way.z, jump: false };
}
