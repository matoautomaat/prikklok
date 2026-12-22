// WOK WARS: the rules. No graphics in here, so it runs just as well in a test
// or (later) on a server. Runners are upright cylinders; every step is 1/60 s.
import { makeCourse, poseCourse, popping, rng, STREAM, BANK } from './course.js';

export const DT = 1 / 60;
export const P = {
  R: 0.42, FOOT: 0.34, H: 1.35, H_SLIDE: 0.7, G: 22, JUMP: 8.8, JUMP2: 8.2, RUN: 5.8, STEP: 0.42,
  STUN: 0.85, SAFE: 1.1, MAXFALL: 26,
};
export const POWERS = ['soy', 'shield', 'chili', 'bounce', 'rice', 'whirl', 'dash', 'cookie'];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export function newRunner(id, opt = {}) {
  return {
    id, name: opt.name || '', bot: opt.bot || null, look: opt.look || null,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI, ground: null, air: 0, jumps: 0, buffer: 0, held: false,
    stun: 0, safe: 0, slide: 0, slideCd: 0, climb: 0, dead: 0,
    power: null, chili: 0, shield: 0, spring: 0, sticky: 0, whirl: 0, slip: 0,
    cp: 0, falls: 0, fallsHere: 0, coins: 0, done: 0, place: 0, node: 0, stuck: 0, best: 0, emote: null, emoteT: 0, hits: 0,
  };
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
  for (const s of C.near(x, z)) { probe(s, x, z); if (q.d <= foot && q.top <= y + P.STEP && q.top > top) top = q.top; }
  return top;
}

export function createRace({ seed = 1, level = 1, runners = [], only = null, countdown = 3.2 } = {}) {
  const C = makeCourse({ seed, level, only });
  const W = { C, seed, level, t: 0, clock: -countdown, runners, puddles: [], ev: [], finished: 0, R: rng(seed ^ 0x5bd1e995), hz: [] };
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

  function respawn(p) {
    p.fallsHere++; p.falls++;
    // After some falls in one place the mountain gives you a hand.
    let help = false;
    if (p.fallsHere >= (p.bot ? 3 : 4) && p.cp < C.checkpoints.length - 1) { p.cp++; p.fallsHere = 0; help = true; if (!p.bot) p.penalty = (p.penalty || 0) + 10; }
    const k = C.checkpoints[p.cp], b = !help && !W.online && level === 1 && p.last; // mild: back to where you last stood
    p.x = b ? b.x : k.x + (W.R() - 0.5) * 3; p.y = (b || k).y + 1.2; p.z = (b || k).z; p.vx = p.vy = p.vz = 0; p.yaw = Math.atan2(k.fx, k.fz);
    p.stun = 0; p.safe = 1.4; p.slide = 0; p.ground = null; if (!b) p.node = k.node; p.stuck = 0; p.jumps = 0; p.sticky = 0; p.slip = 0; p.dead = 0;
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
    if (k === 'bounce') { p.vy = 14.5; p.ground = null; p.jumps = 1; }
    if (k === 'dash') { p.vx = fx * 13; p.vz = fz * 13; p.vy = Math.max(p.vy, 2.5); p.ground = null; p.slip = 0.35; p.safe = Math.max(p.safe, 0.45); }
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
  function move(p, inp) {
    const dt = DT;
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) respawn(p); return; }
    for (const k of ['stun', 'safe', 'slide', 'slideCd', 'chili', 'shield', 'sticky', 'whirl', 'slip', 'climb', 'buffer', 'emoteT']) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt);
    if (W.clock < 0) inp = idle;
    if (p.stun > 0) inp = { ...idle };
    let mx = inp.x, mz = inp.z;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) { mx /= ml; mz /= ml; }
    const mag = Math.min(1, ml);
    if (mag > 0.1 || inp.jump) p.emoteT = 0;

    if (inp.use && !p.useHeld) usePower(p);
    p.useHeld = inp.use;
    if (inp.jump && !p.held) p.buffer = 0.18;
    const release = !inp.jump && p.held; p.held = inp.jump;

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
    let top = p.chili > 0 ? 8.6 : P.RUN;
    if (g && g.kind === 'ramp') top *= 1 - 0.3 * clamp((mx * g.ux + mz * g.uz) * (g.y1 - g.y0) / (2 * g.lhz), 0, 1);
    if (p.sticky > 0) top *= 0.45;

    // slide: a burst forward, low enough for the high bars
    if (inp.slide && !p.slideHeld && p.slideCd <= 0 && p.stun <= 0) {
      const fx = mag > 0.2 ? mx / mag : Math.sin(p.yaw), fz = mag > 0.2 ? mz / mag : Math.cos(p.yaw);
      p.slide = 0.62; p.slideCd = 1.05; p.vx = fx * 9; p.vz = fz * 9; if (!g) p.vy = Math.max(p.vy, 1.5);
      emit('slide', p);
    }
    p.slideHeld = inp.slide;

    // steering
    const oil = g && p.slipOn;
    let acc = g ? (surf === 'ice' ? 9 : surf === 'slide' ? 10 : oil ? 7 : 62) : 24;
    if (p.slide > 0 || p.slip > 0) acc = 9;
    if (p.stun > 0) acc = g ? 14 : 1.5;
    const tx = mx * top, tz = mz * top;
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
      if (g || p.air < 0.17) { p.vy = P.JUMP * jf; p.ground = null; p.air = 1; p.jumps = 1; p.buffer = 0; p.slide = 0; emit('jump', p); }
      else if (p.climb > 0) { p.vy = P.JUMP; p.jumps = 1; p.buffer = 0; p.climb = 0; emit('jump', p); }
      else if (p.jumps < 2) { p.vy = P.JUMP2 * jf; p.jumps = 2; p.buffer = 0; p.flip = 0.5; emit('jump2', p); }
    }
    if (release && p.vy > 4.5 && p.jumps > 0 && p.vy < 9.5) p.vy = 4.5;
    p.flip = Math.max(0, (p.flip || 0) - dt);

    // fall and go
    const wasGround = !!p.ground, oy = p.y;
    p.vy = Math.max(-P.MAXFALL, p.vy - P.G * dt);
    p.x += p.vx * dt; p.z += p.vz * dt;
    let ny = p.y + p.vy * dt;
    const H = p.slide > 0 ? P.H_SLIDE : P.H;

    const near = C.near(p.x, p.z);
    // the floor
    let floor = null, ft = -Infinity;
    if (p.vy <= 0.01) for (const s of near) {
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
      if (floor.bounce && p.stun <= 0) { p.vy = floor.bounce; p.jumps = 1; p.air = 1; floor.hitT = W.t; emit('bounce', p, { s: floor.id }); }
      else if (floor.pop && popping(floor, W.t)) { p.vy = floor.pop; p.jumps = 1; p.air = 1; emit('pop', p, { s: floor.id }); }
      else {
        p.ground = floor; p.jumps = 0;
        if (!wasGround && p.air > 0.25) { emit('land', p, { v }); }
        p.air = 0;
      }
    } else p.air += dt;
    p.y = ny;

    // walls, ceilings, things that push
    let wall = false;
    for (const s of near) {
      if (s === p.ground) continue;
      probe(s, p.x, p.z);
      const bottom = q.top - s.h;
      if (q.d >= P.R || p.y >= q.top - (p.ground ? P.STEP : 0.05) || p.y + H <= bottom) continue;
      if (s.crush && s.cy < s.py && bottom > p.y + 0.35) { // coming down on your head
        const a = Math.atan2(p.x - s.cx, p.z - s.cz);
        if (!knock(p, Math.sin(a) * 6, 3, Math.cos(a) * 6, 'steamer')) { p.x = s.cx + Math.sin(a) * (s.r + P.R); p.z = s.cz + Math.cos(a) * (s.r + P.R); }
        continue;
      }
      if (oy + H <= bottom + 0.15 && p.vy > 0) { p.y = bottom - H; p.vy = 0; continue; }
      const nx = q.nx, nz = q.nz, out = q.inside ? P.R - q.pen : P.R - q.d, t = q.top;
      if (q.inside && s.crush) { p.x += nx * Math.min(out, 0.3); p.z += nz * Math.min(out, 0.3); } else { p.x += nx * out; p.z += nz * out; }
      const into = p.vx * nx + p.vz * nz;
      if (into < 0) { p.vx -= nx * into; p.vz -= nz * into; }
      if (s.push) { const sv = (s.cx - s.px) / dt * nx + (s.cz - s.pz) / dt * nz; if (sv > 1.5) knock(p, nx * 7, 5, nz * 7, 'ice'); }
      const want = mx * nx + mz * nz < -0.35;
      if (want && p.stun <= 0 && !p.ground) {
        if (s.climb) { p.vy = 4.2; p.climb = 0.15; p.jumps = 1; wall = true; if (t - p.y < 0.5) p.vy = 6; }
        else if (t - p.y < 1.05 && p.vy < 4 && p.climb <= 0) { p.vy = Math.sqrt(2 * P.G * (t - p.y + 0.3)); p.climb = 0.35; emit('mantle', p); }
      } else if (want && s.climb && p.stun <= 0 && p.ground) { p.vy = 4.2; p.ground = null; p.climb = 0.15; p.y += 0.06; p.air = 1; p.jumps = 1; }
    }

    // soy sauce on the floor
    p.slipOn = false;
    for (const u of W.puddles) if (u.owner !== p.id && p.ground && Math.hypot(p.x - u.x, p.z - u.z) < 0.95 && Math.abs(p.y - u.y) < 0.6) {
      p.slipOn = true;
      if (p.safe <= 0 && !u.used?.[p.id]) { (u.used ||= {})[p.id] = 1; knock(p, p.vx * 0.9, 3.5, p.vz * 0.9, 'soy'); }
    }
    if (p.trail > 0) { p.trail -= dt; if (p.ground && !p.ground.move) W.drop(p); }

    // dangers
    if (p.safe <= 0) for (const h of W.hz) {
      if (h.on === false || Math.abs(h.wz - p.z) > h.ext || Math.abs(h.wx - p.x) > h.ext) continue;
      if (h.kind === 'bar') {
        if (p.y > h.y + h.rad || p.y + H < h.y - h.rad) continue;
        const rx = p.x - h.x, rz = p.z - h.z;
        for (let k = 0; k < h.arms; k++) {
          const a = h.a + k * Math.PI * 2 / h.arms, ax = Math.cos(a), az = Math.sin(a);
          const u = clamp(rx * ax + rz * az, h.r0, h.len), dx = rx - ax * u, dz = rz - az * u;
          if (Math.hypot(dx, dz) < h.rad + 0.32) { const w = Math.sign(h.w); knock(p, -az * w * h.force, 6, ax * w * h.force, 'bar'); break; }
        }
      } else {
        const my = clamp(h.wy, p.y + 0.3, p.y + H - 0.25), dx = p.x - h.wx, dy = my - h.wy, dz = p.z - h.wz, l = Math.hypot(dx, dy, dz);
        if (l < h.r + 0.34) {
          const hl = Math.hypot(dx, dz) || 1, f = Math.sign(h.wv) * h.force, sx = h.kind === 'swing' ? f * h.ca : dx / hl * 4 + h.o.vx / h.o.v * h.force * 0.8, sz = h.kind === 'swing' ? f * h.sa : dz / hl * 2 + h.o.vz / h.o.v * h.force * 0.8;
          knock(p, sx, 6, sz, h.kind);
        }
      }
    }

    // things to pick up
    for (const it of C.items) if (it.until <= W.t && !p.power && !p.done && Math.abs(it.z - p.z) < 1.1 && Math.abs(it.x - p.x) < 1.1 && Math.abs(it.y - p.y - 0.7) < 1.3) {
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
    if (level === 1 && p.ground && !p.ground.move && !p.ground.push && p.stun <= 0) { const s = p.ground, k = Math.min(s.r || s.hx, s.r || s.hz) < 4 ? 0.5 : 0; p.last = { x: p.x + (s.x - p.x) * k, y: p.y, z: p.z + (s.z - p.z) * k }; }
    { const wet = C.wet(p.x); if (p.y < C.level(p.z) + (wet ? STREAM + 0.2 : BANK)) { p.dead = 0.75; p.ground = null; p.vx = p.vz = 0; emit(wet ? 'splash' : 'swept', p, { zone: C.zoneAt(p.x, p.z) }); } }
    p.s = C.progress(p);
  }

  // ------------------------------------------------------------ all of them
  function poseHazards() {
    for (const h of C.hazards) {
      if (h.kind === 'bar') { const a = h.ang(W.t); h.w = h.a == null ? 1 : a - h.a || h.w; h.a = a; h.wx = h.x; h.wz = h.z; h.ext = h.len + 1; }
      else if (h.kind === 'ball') { h.pos(W.t, h.o ||= {}); h.wx = h.o.x; h.wy = h.o.y; h.wz = h.o.z; h.on = h.o.on; h.roll = h.o.roll; h.ext = h.r + 1; }
      else { const a = h.ang(W.t); h.wv = (h.ang(W.t + 0.02) - a) * 50 * h.L; h.a = a; h.wx = h.x + Math.sin(a) * h.L * h.ca; h.wy = h.y - Math.cos(a) * h.L; h.wz = h.z + Math.sin(a) * h.L * h.sa; h.ext = h.r + 1; }
    }
    W.hz = C.hazards;
  }
  poseCourse(C, 0); poseCourse(C, 0); poseHazards();

  W.step = inputs => {
    W.t += DT; W.clock += DT;
    if (W.clock >= 0 && W.clock < DT) emit('go');
    poseCourse(C, W.t); poseHazards();
    if (W.puddles.length) W.puddles = W.puddles.filter(u => u.until > W.t);
    for (const p of runners) {
      if (p.remote) { p.safe = Math.max(0, p.safe - DT); p.s = C.progress(p); continue; } // moved by the network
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
  W.order = () => runners.slice().sort((a, b) => (a.done && b.done ? a.place - b.place : a.done ? -1 : b.done ? 1 : C.progress(b) - C.progress(a)));
  W.emote = (p, k) => { p.emote = k; p.emoteT = 2.6; emit('emote', p, { k }); };
  return W;
}

// ---------------------------------------------------------------- the bots
// They walk the course's nodes and look a moment ahead. skill 0..1: how fast
// they see trouble and how fast they run.
const act = { x: 0, z: 0, jump: false, slide: false, use: false };
function think(W, p) {
  const C = W.C, b = p.bot, a = act;
  a.x = a.z = 0; a.jump = a.slide = a.use = false;
  if (W.clock < (b.react ??= W.R() * 0.5) || p.stun > 0 || p.dead > 0) return a;
  let n = C.nodes[p.node];
  if (!n) return a;
  if (p.nodeFor !== p.node) { p.nodeFor = p.node; p.off = (n.spread || 0) * (W.R() * 2 - 1); p.nodeT = W.t; }
  const s = n.on != null ? C.solids[n.on] : null;
  const F = n.fx, Z = n.fz; // the way forward here
  let tx = s ? s.cx : n.x - Z * p.off, tz = s ? s.cz : n.z + F * p.off;
  const ty = s ? s.cy : n.y;
  let dx = tx - p.x, dz = tz - p.z, dist = Math.hypot(dx, dz);

  if (n.pad) { // stand on the popcorn until it goes
    if (p.vy > 9) { p.node++; return a; }
    if (dist < 0.5) return a;
  } else if (dist < n.r + (s && s.bounce ? 0.3 : 0) && (p.ground || (s && s.bounce && p.vy > 5)) && Math.abs(p.y - ty) < 1.6) { p.node++; return think(W, p); }
  else if (!s && p.ground && dx * F + dz * Z < -0.3 && p.y > ty - 0.8 && !n.climb) { p.node++; return think(W, p); }
  if (W.t - p.nodeT > 9) { // lost: start again from the last landing
    p.nodeT = W.t; p.y = -99; return a;
  }

  let ux = dx / (dist || 1), uz = dz / (dist || 1);
  let go = 1;
  const v = Math.max(4, Math.hypot(p.vx, p.vz));

  if (p.ground) {
    // is there floor where I'm about to step?
    const ahead = floorAt(C, p.x + ux * 0.75, p.z + uz * 0.75, p.y + 0.2);
    if (ahead < p.y - 1.2 && !(p.ground.surf === 'slide')) {
      // a gap: jump when the other side is close enough
      const edge = s ? dist - (s.kind === 'cyl' ? s.r : Math.min(s.hx, s.hz)) : 0;
      const wide = s ? edge : 3.5;
      if (s && s.move && (wide > 4.6 || Math.abs(ty - p.y) > 2.2)) go = 0;
      else a.jump = true;
    } else if (ty > p.y + 0.5 && !n.climb && !n.air && dist < 3) a.jump = true;
    // something in the way?
    for (const o of C.near(p.x, p.z)) if (!o.climb && o !== p.ground && o.kind !== 'ramp') {
      const h = o.cy - p.y;
      if (h < 0.45 || o.cy - o.h > p.y + 1.4) continue;
      const rr = (o.kind === 'cyl' ? o.r : Math.max(o.hx, o.hz)) + 0.55, ox = o.cx - p.x, oz = o.cz - p.z, f = ox * ux + oz * uz, l = ox * uz - oz * ux;
      if (f > 0 && f < rr + 1 && Math.abs(l) < rr) {
        if (o === s) { a.jump = true; continue; }
        if (h < 1.7 && !o.crush) a.jump = true;
        const side = l > 0 ? -1 : 1; ux += uz * side * 0.9; uz -= ux * side * 0.5;
      }
      if (o.crush) { // don't walk under one that is about to drop
        const soon = {}; soon.x = o.x; soon.y = o.y; soon.z = o.z; o.move(W.t + 0.35, soon);
        if (soon.y < o.cy - 0.6 && Math.hypot(o.cx - p.x - ux * 1.5, o.cz - p.z - uz * 1.5) < o.r + 0.6 && Math.hypot(o.cx - p.x, o.cz - p.z) > o.r) go = -0.4;
      }
    }
  } else {
    // in the air: a second jump when we come down short
    if (p.vy < -1 && p.jumps < 2 && dist > 0.6) {
      const tl = Math.max(0.05, (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * P.G * Math.max(0, p.y - ty)))) / P.G);
      if (floorAt(C, p.x + p.vx * tl, p.z + p.vz * tl, p.y + 0.4) < ty - 1 || p.y < ty) a.jump = true;
    }
    if (dist < v * 0.18 && !n.air) go = 0.35;
  }

  // dangers close by, seen a moment ahead
  const see = 0.3 + 0.15 * b.skill;
  for (const h of C.hazards) {
    if (h.on === false || Math.abs(h.wz - p.z) > h.ext + 6 || Math.abs(h.wx - p.x) > h.ext + 6) continue;
    if (h.kind === 'bar') {
      const fx = p.x + p.vx * 0.12 - h.x, fz = p.z + p.vz * 0.12 - h.z, l = Math.hypot(fx, fz);
      if (l > h.len + 0.6 || Math.abs(h.y - p.y) > 2) continue;
      const pa = Math.atan2(fz, fx), w = h.w / DT;
      for (let k = 0; k < h.arms; k++) {
        const da = wrap(pa - (h.a + k * Math.PI * 2 / h.arms)), eta = da / w;
        const lead = h.y - p.y < 0.9 ? 0.27 : 0.2;
        if (eta > -0.05 && eta < lead + (1 - b.skill) * (p.jit ??= W.R() * 0.12)) { if (h.y - p.y < 0.9) a.jump = !!p.ground; else a.slide = true; }
      }
    } else if (h.kind === 'ball') {
      const ox = h.wx - p.x, oz = h.wz - p.z, f = ox * F + oz * Z, l = -ox * Z + oz * F; // ahead, to the right
      if (f > 0 && f < h.o.v * (0.5 + 0.4 * b.skill) + 2 && Math.abs(l) < h.r + 0.6) { const w = l > 0 ? -1 : 1; ux = -Z * w + F * 0.2; uz = F * w + Z * 0.2; if (f < h.r + 1.6 && p.ground) a.jump = true; }
    } else if (n.hold != null && C.hazards[n.hold] === h && (h.x - p.x) * F + (h.z - p.z) * Z < 3.2 && (h.x - p.x) * F + (h.z - p.z) * Z > 1.3) {
      // wait for the ladle to be on its way out
      const ta = 1.7 / P.RUN, x1 = Math.sin(h.ang(W.t + ta)) * h.L, x0 = Math.sin(h.ang(W.t + ta * 0.6)) * h.L;
      if (Math.min(Math.abs(x1), Math.abs(x0)) < 2.1 - 0.5 * (1 - b.skill) || x1 * x0 < 0) go = 0; else p.node++;
    }
  }

  const ul = Math.hypot(ux, uz) || 1, sp = go * (W.level === 1 ? 0.8 + 0.16 * b.skill : 0.86 + 0.14 * b.skill);
  a.x = ux / ul * sp; a.z = uz / ul * sp;
  // hold the button for a full jump
  if (a.jump && p.held && p.ground) a.jump = false;
  else if (!p.ground && p.vy > 0 && p.jumps === 1 && !a.jump) a.jump = p.held;
  if (p.power && p.ground && (b.useAt ??= W.t + 1 + W.R() * 4) < W.t) { a.use = true; b.useAt = null; }
  if (!p.power) b.useAt = null;
  return a;
}
