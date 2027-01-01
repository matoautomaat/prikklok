// WOK WARS: the rules. No graphics in here, so it runs just as well in a test
// or (later) on a server. Runners are upright cylinders; every step is 1/60 s.
import { Math } from './combat/rt_exact.js'; // SPEED: the same last digit on every phone
import { makeCourse } from './places.js';
import { poseCourse, popping, solidAt, there, rng, STREAM, BANK, PACE } from './kit.js';

export const DT = 1 / 60;
export const P = {
  R: 0.42, GIVE: 0.16, FOOT: 0.34, H: 1.35, H_SLIDE: 0.7, G: 27, JUMP: 10.3, JUMP2: 9.4, RUN: PACE, CHILI: 10, SLIDE: 10.4, DASH: 15, STEP: 0.42,
  STUN: 0.8, SAFE: 1.1, MAXFALL: 28, WIND: 0.22, // WIND: how much of a gust you feel, s
  // the moves for who is quick. Speed you got from one of them stays: it fades slowly and bends with the stick
  LONG: 8.7, DIVE: 11, DIVE_UP: 4.6, SPRING: 9.3, BELLY: 0.42, MOST: 11.8, // MOST: nobody goes faster than this by themselves
  WALL: 9.9, WALL2: 5.6, KICK: 6.5, SINK: 3, HANG: 0.55, RAIL: 11, // WALL2: the same wall again; HANG: how heavy you are at the top of a long press
  GLIDE: 2.6, FLOAT: 2.1, WAFT: 8.2, // the paper umbrella: how long it carries you (s), how fast you sink, how fast you go
  COYOTE: 0.14, EARLY: 0.18, // a jump just after the edge, a press just before the landing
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
    dive: 0, dived: false, belly: 0, long: false, wall: null, wallT: 0, wnx: 0, wnz: 0, wasWall: -1, sinking: false, slid: 0, kick: 0, mantle: 0, act: 0, rail: false, vine: null, vineT: 0, roll: 0, glide: false, silk: P.GLIDE, sink: 0, down: 0,
    cp: 0, falls: 0, fallsHere: 0, lights: 0, gems: 0, coins: 0, done: 0, place: 0, node: 0, stuck: 0, best: 0, emote: null, emoteT: 0, hits: 0, firm: null, hops: 0, lean: 0, // over lava (places/demon.js): the last slab you stood on, how often it bounced you since, and in which hop you leaned to a rock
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
function probe(s, x, z, y) { // y: how high you are, for rock whose outline changes with the height (s.face: places/peak.js)
  let dx = x - s.cx, dz = z - s.cz;
  if (s.kind === 'land') { // an island: any outline, with hills on it
    if (!s.face) y = undefined; const d = s.sd(x, z, y); q.inside = d < 0; q.d = Math.max(0, d); q.pen = d; q.top = s.top(x, z); q.nx = 1; q.nz = 0;
    if (d > -1.2 && d < 1.2) { const a = s.sd(x + 0.05, z, y) - s.sd(x - 0.05, z, y), b = s.sd(x, z + 0.05, y) - s.sd(x, z - 0.05, y), l = Math.hypot(a, b) || 1; q.nx = a / l; q.nz = b / l; }
    return q;
  }
  if (s.kind === 'cyl') {
    const l = Math.hypot(dx, dz);
    q.inside = l < s.r; q.d = Math.max(0, l - s.r); q.nx = l > 1e-4 ? dx / l : 1; q.nz = l > 1e-4 ? dz / l : 0; q.pen = l - s.r; q.top = s.cy;
    return q;
  }
  const co = s.turns ? Math.cos(s.cyaw) : 1, si = s.turns ? Math.sin(s.cyaw) : 0; if (si) { const a = dx * co - dz * si; dz = dx * si + dz * co; dx = a; } // a beam that turns (s.turns): look at it from its own side
  const ex = Math.abs(dx) - s.hx, ez = Math.abs(dz) - s.hz;
  q.inside = ex < 0 && ez < 0;
  if (q.inside) {
    q.d = 0;
    if (ex > ez) { q.nx = Math.sign(dx) || 1; q.nz = 0; q.pen = ex; } else { q.nx = 0; q.nz = Math.sign(dz) || 1; q.pen = ez; }
  } else {
    const ox = Math.max(0, ex) * Math.sign(dx), oz = Math.max(0, ez) * Math.sign(dz), l = Math.hypot(ox, oz);
    q.d = q.pen = l; q.nx = l ? ox / l : 1; q.nz = l ? oz / l : 0;
  }
  if (si) { const a = q.nx * co + q.nz * si; q.nz = q.nz * co - q.nx * si; q.nx = a; }
  q.top = s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * clamp((dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5, 0, 1) : s.cy;
  return q;
}

// Is there room for you beside, on or under this one thing at (x, z)?
function room(s, p, x, z, H) { probe(s, x, z, p.y + 0.6); return q.d >= P.R || p.y >= q.top - (p.ground ? P.STEP : 0.05) || p.y + H <= q.top - s.h + 0.16; }

// The height of the floor under a point, or -Infinity. (Land: its height is the quick question, its outline the slow one, so a
// land that is too high or too low is left out before the outline is asked. Here and in move().)
export function floorAt(C, x, z, y, foot = 0) {
  let top = -Infinity;
  const near = C.near(x, z); for (let i = 0; i < near.length; i++) { const s = near[i]; if (s.gone) continue; if (s.kind === 'land') { const h = s.top(x, z); if (!(h <= y + P.STEP && h > top)) continue; } probe(s, x, z, y); if (q.d <= foot && q.top <= y + P.STEP && q.top > top) top = q.top; }
  return top;
}

// Is this spot inside something that stands here (a cliff, a trunk, a wall)? Only what reaches from under your head to above your knees counts
export function inside(C, x, h, z) {
  for (const s of C.near(x, z)) {
    if (s.gone) continue; const dx = x - s.cx, dz = z - s.cz, top = s.kind === 'land' ? s.top(x, z) : s.kind === 'ramp' ? Math.max(s.y0, s.y1) : s.cy; if (top < h + 0.8 || top - s.h > h + 1.7) continue;
    if (s.kind === 'land') { if (s.sd(x, z, h + 0.6) < 0) return true; continue; }
    if (s.kind === 'cyl') { if (dx * dx + dz * dz < s.r * s.r) return true; continue; }
    const c = s.turns ? Math.cos(s.cyaw) : 1, n = s.turns ? Math.sin(s.cyaw) : 0; if (Math.abs(dx * c - dz * n) < s.hx && Math.abs(dx * n + dz * c) < s.hz) return true;
  }
  return false;
}
// Is this where wild creatures live, or where a guard sees you? Nobody is put back there
export function camped(C, x, y, z) {
  for (const h of C.homes || []) { const r = h.r + 3, dx = x - h.x, dz = z - h.z; if (dx * dx + dz * dz < r * r && Math.abs(y - h.y) < 4) return true; }
  for (const g of C.guards || []) { const r = (g.notice || 6) + 2, dx = x - g.x, dz = z - g.z; if (dx * dx + dz * dz < r * r && Math.abs(y - g.y) < 4) return true; }
  return false;
}

export function createRace({ seed = 1, level = 1, runners = [], only = null, countdown = 3.2, course = null } = {}) {
  const C = course || makeCourse({ seed, level, only }); C.air ||= []; C.lanterns ||= []; C.gems ||= [];
  const W = { C, seed, level, t: 0, clock: -countdown, runners, puddles: [], ev: [], finished: 0, R: rng(seed ^ 0x5bd1e995) };
  runners.forEach((p, i) => { const s = spot(i); p.x = s.x; p.y = 0; p.z = s.z; p.yaw = Math.PI; });
  function spot(i) { return { x: ((i % 4) - 1.5) * 2.6 + (Math.floor(i / 4) % 2 ? 0.6 : 0), z: Math.floor(i / 4) * 2.4 - 1.6 }; }
  const emit = (type, p, o = {}) => W.ev.push({ type, id: p ? p.id : null, x: p ? p.x : 0, y: p ? p.y : 0, z: p ? p.z : 0, ...o });
  W.emit = emit; W.knock = knock;
  W.stick = (p, from) => { if (p.shield > 0) { p.shield = 0; emit('shieldbreak', p); } else p.sticky = 2.6; emit('rice', p, { from }); };
  W.drop = p => { if (!p.lastDrop || Math.hypot(p.x - p.lastDrop.x, p.z - p.lastDrop.z) > 1.3) { p.lastDrop = { x: p.x, z: p.z }; W.puddles.push({ x: p.x, y: p.y, z: p.z, owner: p.id, until: W.t + 9 }); } };

  // nothing of a move is left: after a blow, a fall, a landing
  function loose(p) { p.dive = p.belly = p.kick = p.mantle = p.wallT = p.act = p.roll = 0; p.dived = p.long = p.sinking = p.rail = p.glide = false; p.silk = P.GLIDE; p.wall = p.vine = null; p.wasWall = -1; }
  function knock(p, vx, vy, vz, by, from) {
    if (p.safe > 0 || p.dead > 0 || p.done) return false;
    if (p.remote) { p.safe = 0.5; emit('shove', p, { vx, vy, vz, by, from }); return true; } // their own phone decides what happens
    if (p.shield > 0) { p.shield = 0; p.safe = 0.9; emit('shieldbreak', p); return false; }
    if (kind(p)) { // you are pushed, no more: you keep the stick, a jump in the air and your umbrella
      const k = 6.5 / Math.max(6.5, Math.hypot(vx, vz)); p.vx = vx * k; p.vy = Math.min(vy, 4.5); p.vz = vz * k; p.nudge = 0.3; p.safe = 1.1; p.ground = null; p.slide = 0; p.climb = 0; p.hits++; loose(p); p.jumps = 1; p.air = 1; emit('hit', p, { by }); return true;
    }
    p.vx = vx; p.vy = vy; p.vz = vz; p.stun = P.STUN; p.safe = P.STUN + P.SAFE; p.ground = null; p.slide = 0; p.climb = 0; p.hits++; loose(p);
    emit('hit', p, { by });
    return true;
  }

  const kind = p => level === 1 && !W.online && !p.bot; // a person alone in Mild
  function respawn(p) {
    p.fallsHere++; p.falls++;
    // After some falls in one place the mountain gives you a hand. Not for who walks about alone without a clock: always back to where you last stood safely.
    const free = kind(p) && !W.timed; if (free && p.calm > 0) p.last = null; // you came back and fell again without touching anything: that place is no good
    let help = false;
    if (!free && p.fallsHere >= (p.bot ? 3 : 3 + level) && p.cp < C.checkpoints.length - 1) { p.cp++; p.fallsHere = 0; help = true; if (!p.bot && (W.online || W.timed)) p.penalty = (p.penalty || 0) + 10; } // time only where times are compared (and the referee online wants to see it)
    const k = C.checkpoints[p.cp], b = !help && kind(p) && p.last; // mild: back to where you last stood
    p.x = b ? b.x : k.x + (W.R() - 0.5) * 3; p.y = (b || k).y + 1.2; p.z = (b || k).z; p.vx = p.vy = p.vz = 0; p.yaw = Math.atan2(k.fx, k.fz);
    if (!p.bot && !p.remote) p.back = 0.6; // the thumb is still pushing: first land
    p.stun = 0; p.safe = b ? 2.4 : 1.6; p.calm = b ? 5 : 0; p.slide = 0; p.ground = null; p.node = k.node; p.nodeFor = -1; p.stuck = 0; p.jumps = 0; p.sticky = 0; p.slip = 0; p.dead = 0; loose(p);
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
    p.belly = less(p.belly); p.wallT = less(p.wallT); p.kick = less(p.kick); p.mantle = less(p.mantle); p.act = less(p.act); p.vineT = less(p.vineT); p.roll = less(p.roll);
    if (W.clock < 0 || p.back > 0) inp = idle;
    if (p.stun > 0) inp = idle;
    let mx = inp.x, mz = inp.z;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) { mx /= ml; mz /= ml; }
    const mag = Math.min(1, ml);
    if (mag > 0.1 || inp.jump) p.emoteT = 0;

    if (inp.use && !p.useHeld) usePower(p);
    p.useHeld = inp.use;
    if (inp.jump && !p.held) p.buffer = P.EARLY;
    const release = !inp.jump && p.held; p.held = inp.jump;

    const press = inp.slide && !p.slideHeld; p.slideHeld = inp.slide; if (press) p.act = 0.16; // one button: slide on the ground, dive in the air
    if (p.vine) { swing(p, inp, mx, mz); after(p); return; }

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
    let top = p.chili > 0 ? P.CHILI : p.glide ? P.WAFT : P.RUN * (inp.runScale ?? 1);
    if (g && g.kind === 'ramp') top *= 1 - 0.3 * clamp((mx * g.ux + mz * g.uz) * (g.y1 - g.y0) / (2 * g.lhz), 0, 1);
    if (p.sticky > 0) top *= 0.45;

    // the action button. On the ground: a slide, low enough for the high bars. In the air: a dive.
    const v0 = Math.hypot(p.vx, p.vz), aim = mag > 0.2, fx = aim ? mx / mag : Math.sin(p.yaw), fz = aim ? mz / mag : Math.cos(p.yaw), firm = g || p.air < P.COYOTE && p.jumps === 0;
    if (p.act > 0 && p.stun <= 0 && !p.rail) {
      if (firm && p.slideCd <= 0 && p.belly <= 0) {
        const v = Math.min(P.MOST, Math.max(v0, P.SLIDE)); p.act = 0; p.slide = 0.6; p.slideCd = 0.95; p.vx = fx * v; p.vz = fz * v; emit('slide', p);
      } else if (!g && !p.dived && !p.bot && p.climb <= 0) {
        const v = Math.min(P.MOST, Math.max(v0, P.DIVE)) * (p.sticky > 0 ? 0.6 : 1); p.act = 0; p.dive = 1; p.dived = true; p.jumps = 2; p.kick = 0; p.long = p.cut = p.sinking = false; p.wallT = 0;
        p.vx = fx * v; p.vz = fz * v; p.vy = Math.max(P.DIVE_UP, p.vy * 0.5 + 2); p.yaw = Math.atan2(fx, fz); emit('dive', p);
      }
    }
    if (p.dive) p.slide = Math.max(p.slide, 0.04); // lying in the air you are as low as in a slide

    // steering
    const oil = g && p.slipOn, slick = surf === 'ice' || surf === 'slide' || oil || p.slip > 0 || p.stun > 0;
    let blow = 0; for (const w of C.winds) if (p.z < w.z1 && p.z > w.z0 && p.x > w.x0 && p.x < w.x1) blow += w.push(W.t) * P.WIND;
    const along = v0 > 0.01 ? (p.vx * mx + p.vz * mz) / v0 : 0;
    if (p.rail && g) { // on a rail: it carries you, and holds you in the middle
      const d = p.vz > 1 ? 1 : -1; p.vz += clamp(d * P.RAIL - p.vz, -22 * dt, 22 * dt); p.vx = 0; p.x += (g.cx - p.x) * Math.min(1, dt * 12); p.yaw += wrap((d < 0 ? Math.PI : 0) - p.yaw) * Math.min(1, dt * 14);
    } else if (!slick && v0 > top + 0.2 && (p.dive || p.slide > 0 || along > 0.3 * mag && mag > 0.2)) {
      // faster than you can run: the speed stays, and fades a little; the stick bends the way
      const drag = p.dive ? 0.8 : p.belly > 0 ? 3.5 : p.slide > 0 ? 5.5 : g ? 5 : 2, sp = Math.min(P.MOST, Math.max(top, v0 - drag * dt)), rate = (p.dive ? 1.3 : p.slide > 0 ? 2.4 : g ? 5.5 : 2.6) * dt;
      const a = Math.atan2(p.vx, p.vz) + (aim ? clamp(wrap(Math.atan2(mx, mz) - Math.atan2(p.vx, p.vz)), -rate, rate) : 0);
      p.vx = Math.sin(a) * sp; p.vz = Math.cos(a) * sp; p.x += blow * dt;
    } else {
      let acc = g ? (surf === 'ice' ? 11 : surf === 'slide' ? 10 : oil ? 7 : mag < 0.1 ? 72 : along < -0.1 ? 92 : 58) : p.glide ? 15 : 31;
      if (p.slide > 0 || p.slip > 0) acc = 9;
      if (p.kick > 0 && along < 0.7) acc = p.kick > 0.3 || mag < 0.1 ? 4 : 13; // just off a wall: first you fly
      if (p.stun > 0) acc = g ? 14 : 1.5; else if (p.nudge > 0) { p.nudge -= dt; if (!p.glide) acc = 7; } // just pushed: first you fly a little
      let dvx = mx * top + blow - p.vx, dvz = mz * top - p.vz;
      const dl = Math.hypot(dvx, dvz);
      let lim = acc * dt;
      if (C.park && !slick && !p.slide && !p.kick && !p.glide && !p.bot) {
        // Ease the last few centimetres of a stop or reversal. Finish at
        // exactly zero so small stick corrections never turn into drift.
        if (dl > 0.1) lim = Math.min(lim, dl * 0.55);
        lim = Math.min(lim, 76 * dt);
      }
      if (dl > lim) { dvx *= lim / dl; dvz *= lim / dl; }
      p.vx += dvx; p.vz += dvz;
    }
    if (g && g.kind === 'land' && (p.slide > 0 || p.roll > 0)) { // downhill a slide goes faster
      const e = 0.2, a = (g.top(p.x + e, p.z) - g.top(p.x - e, p.z)) / (2 * e), b = (g.top(p.x, p.z + e) - g.top(p.x, p.z - e)) / (2 * e); p.vx -= a * 20 * dt; p.vz -= b * 20 * dt; p.down = Math.hypot(a, b);
      const v = Math.hypot(p.vx, p.vz); if (v > 14) { p.vx *= 14 / v; p.vz *= 14 / v; } if (p.slide > 0 && (a * p.vx + b * p.vz) < -0.12 * v && inp.slide) p.slide = Math.max(p.slide, 0.12); // hold the button to go on down
    }
    if (g && g.kind === 'ramp') {
      const sl = (g.y1 - g.y0) / (2 * g.lhz);
      if (surf === 'slide') { p.vx = clamp(p.vx - g.ux * sl * 26 * dt, -17, 17); p.vz = clamp(p.vz - g.uz * sl * 26 * dt, -17, 17); }
    }
    if (mag > 0.15 && p.stun <= 0 && !p.dive && !p.rail && p.kick < 0.35) {
      const turn = wrap(Math.atan2(mx, mz) - p.yaw) * Math.min(1, dt * 14);
      // Only the facing changes. Open-world reversals keep their speed,
      // obstacles and jump reach while the avatar turns through the arc.
      p.yaw += C.open && !p.bot ? clamp(turn, -17 * dt, 17 * dt) : turn;
    }

    // jumps: from the ground, out of a slide, off a wall, and one more in the air
    const jf = p.sticky > 0 ? 0.75 : 1;
    if (p.buffer > 0 && p.stun <= 0) {
      if (g || p.air < P.COYOTE && p.jumps === 0) {
        let k = 'jump', up = P.JUMP;
        if (p.belly > 0) { // out of the belly slide: everything you had stays, and a little more when you were right on time
          const on = p.belly > P.BELLY - 0.1, v = Math.min(P.MOST, Math.max(v0, P.SLIDE) + (on ? 0.5 : 0)), l = v0 || 1; k = 'spring'; up = P.SPRING; p.long = true; p.vx *= v / l; p.vz *= v / l; if (on) emit('perfect', p);
        } else if (p.slide > 0 && !p.low2 && v0 > P.RUN) { const v = Math.min(P.MOST, Math.max(v0, P.SLIDE)); k = 'long'; up = P.LONG; p.long = true; p.vx *= v / v0; p.vz *= v / v0; }
        p.vy = up * jf; p.ground = null; p.air = 1; p.jumps = 1; p.buffer = 0; p.slide = p.belly = p.act = 0; p.rail = false; p.cut = true; emit('jump', p, { k });
      }
      else if (p.climb > 0) { p.vy = P.JUMP; p.jumps = 1; p.buffer = 0; p.climb = 0; p.mantle = 0; emit('jump', p, { k: 'jump' }); }
      else if (p.wallT > 0) {
        const nx = p.wnx, nz = p.wnz, side = (p.vx * -nz + p.vz * nx) * 0.8, again = p.wasWall === p.wall;
        p.vx = nx * P.KICK - nz * side; p.vz = nz * P.KICK + nx * side; p.vy = (again ? P.WALL2 : P.WALL) * jf; p.wasWall = p.wall; p.kick = 0.62; p.wallT = 0; p.buffer = p.act = 0; p.jumps = Math.max(1, p.jumps); p.dive = p.slide = 0;
        p.dived = p.long = p.sinking = p.cut = false; p.yaw = Math.atan2(p.vx, p.vz); emit('wall', p, { nx, nz, again });
      }
      else if (p.jumps < 2) { p.vy = P.JUMP2 * jf; p.jumps = 2; p.buffer = 0; p.flip = 0.5; p.long = false; p.cut = false; emit('jump2', p); }
    }
    // Let go for a short hop. In the park spread the cut across up to
    // three ticks, so the first frame after a quick tap still rises freely.
    if (C.park && !p.bot) {
      if (!inp.jump && p.cut && p.vy > 5) p.vy = Math.max(5, p.vy - 108 * dt);
    } else if (release && p.cut && p.vy > 5) p.vy = 5;
    if (p.vy <= -2.2) p.cut = false;
    p.flip = Math.max(0, (p.flip || 0) - dt);

    // the paper umbrella: keep the button pressed after the second jump, or press once more
    if (g || p.stun > 0 || p.dive || p.climb > 0 || p.vine) p.glide = false;
    else if (p.glide) { p.silk -= dt; if (!inp.jump || p.silk <= 0) { p.glide = false; emit('fold', p); } }
    else if (inp.jump && !p.bot && p.jumps >= 2 && p.vy < 0.5 && p.silk > 0.15 && !p.dived && p.wallT <= 0 && (p.buffer <= 0 || floorAt(C, p.x, p.z, p.y) < p.y - 3)) { // close to the ground a press is the next jump
      p.glide = true; p.buffer = 0; p.vy = Math.max(p.vy * 0.35, -(p.sink || P.FLOAT)); emit('glide', p); }

    // fall and go
    const wasGround = !!p.ground, ox = p.x, oy = p.y, oz = p.z;
    let G = P.G; for (const l of C.air) if (p.z < l.z1 && p.z > l.z0) G *= l.g; // on the moon you weigh less
    p.vy = Math.max(-P.MAXFALL, p.vy - G * (p.cut && inp.jump && !p.bot && Math.abs(p.vy) < 2.2 ? P.HANG : 1) * dt); // you hang a little at the top while you hold the button
    if (p.glide) { p.vy = Math.max(p.vy, -(p.sink || P.FLOAT)); /* sink: out of the cannon of the castle you come down a little faster (echo/cannon.js) */ }
    for (const l of C.lifts) if (p.x > l.x0 && p.x < l.x1 && p.z > l.z0 && p.z < l.z1 && p.y > l.y0 - 0.3 && p.y < l.y1 && (!l.on || l.on(W.t))) { if (p.lift !== l) { p.lift = l; emit('lift', p); } p.liftT = W.t; p.ground = null; p.vy = Math.min(l.hover && mag < 0.15 && !(p.flip > 0.35) ? Math.min(l.v, Math.max(0, (l.y1 - 0.2 - p.y) * 14)) : l.v, Math.max(p.vy, -4) + 75 * dt); /* hover: at the top you hang still instead of falling out and being thrown up twice a second; steer or jump and it throws you out as before */ if (!p.glide) p.jumps = Math.min(p.jumps, 1); p.dive = 0; p.dived = p.cut = false; p.silk = P.GLIDE; }
    if (p.lift && W.t - p.liftT > 0.4) p.lift = null;
    p.x += p.vx * dt; p.z += p.vz * dt;
    let ny = p.y + p.vy * dt;

    const near = C.near(p.x, p.z);
    // still under something low: stay down
    if (p.low && p.slide <= 0) for (let i = 0; i < near.length; i++) { const s = near[i]; if (!s.gone && s !== p.ground && !s.crush) { probe(s, p.x, p.z, p.y); if (q.d < P.R && q.top - s.h > p.y + P.H_SLIDE - 0.25 && q.top - s.h < p.y + P.H) { p.slide = 0.05; break; } } }
    p.low2 = p.low && p.slide <= 0.05 && !p.dive; p.low = p.slide > 0;
    const H = p.low ? P.H_SLIDE : P.H;
    // the floor
    let floor = null, ft = -Infinity;
    if (p.vy <= 0.01) for (let i = 0; i < near.length; i++) { const s = near[i];
      if (s.gone) continue;
      const rise = s.cy - s.py;
      const reach = wasGround ? P.STEP : 0.16;
      if (s.kind === 'land') { const h = s.top(p.x, p.z); if (!(oy >= h - rise - reach && h > ft)) continue; }
      probe(s, p.x, p.z, oy);
      if (q.d > (s.rail ? 0.75 : P.FOOT)) continue;
      // Walk down onto the sloping bridges and stairs in the Isles as
      // readily as up. A 31 cm seam used to trigger a short free fall.
      const down = wasGround ? (s.walkway ? P.STEP : 0.3) : 0;
      if (oy >= q.top - rise - reach && ny <= q.top + down && q.top > ft) { ft = q.top; floor = s; }
    }
    p.ground = null;
    if (floor) {
      const v = p.vy;
      ny = ft; p.vy = 0;
      if (floor.bounce && p.stun <= 0) { p.vy = floor.bounce; p.jumps = 1; p.air = 1; p.cut = false; p.sprung = floor.id; floor.hitT = W.t; emit('bounce', p, { s: floor.id }); }
      else if (floor.pop && popping(floor, W.t)) { p.vy = floor.pop; p.jumps = 1; p.air = 1; p.cut = false; p.sprung = floor.id; emit('pop', p, { s: floor.id }); }
      else {
        p.ground = floor; p.jumps = 0; p.sprung = null; if (floor.crumble) tread(floor);
        if (!wasGround) {
          const dove = p.dive; if (p.air > 0.25 || dove) emit('land', p, { v, dive: !!dove, look: floor.look });
          p.glide = false; p.silk = P.GLIDE; p.dive = p.kick = p.wallT = 0; p.dived = p.long = p.sinking = false; p.wasWall = -1; p.lift = null;
          if (floor.rail) { if (!p.rail) emit('rail', p, { s: floor.id }); p.rail = true; p.slide = p.belly = 0; if (Math.abs(p.vz) < 1) p.vz = -1; }
          else { p.rail = false; if (dove) { p.belly = p.slide = P.BELLY; p.slideCd = 0; } else if (v < -15 && mag > 0.5) p.roll = 0.4; }
        }
        if (!floor.rail) p.rail = false;
        p.air = 0;
      }
    } else { p.air += dt; p.rail = false; }
    p.y = ny;

    // a chair gives way a little before it stops you, and the wall behind you always wins
    for (const s of near) if (s.surf === 'soft' && !s.gone && s !== p.ground) {
      probe(s, p.x, p.z); if (q.d >= P.R || p.y >= q.top - P.STEP || p.y + H <= q.top - s.h) continue; const out = q.inside ? P.R - q.pen : P.R - q.d, k = Math.max(out - P.GIVE, Math.min(out, 1.2 * dt)), into = p.vx * q.nx + p.vz * q.nz;
      p.x += q.nx * k; p.z += q.nz * k; if (into < 0) { const e = into * Math.min(1, out / P.GIVE); p.vx -= q.nx * e; p.vz -= q.nz * e; }
    }
    // walls, ceilings, things that push
    for (let i = 0; i < near.length; i++) { const s = near[i];
      if (s === p.ground || s.gone || s.rail || s.surf === 'soft' && p.y < s.cy - P.STEP) continue;
      if (s.kind === 'land') { const h = s.top(p.x, p.z); if (p.y >= h - (p.ground ? P.STEP : 0.05) || p.y + H <= h - s.h) continue; }
      probe(s, p.x, p.z, p.y + 0.6);
      const bottom = q.top - s.h;
      if (q.d >= P.R || p.y >= q.top - (p.ground ? P.STEP : 0.05) || p.y + H <= bottom) continue;
      if (s.crush && s.cy < s.py - 1e-4) { // coming down on your head
        const a = Math.atan2(p.x - s.cx, p.z - s.cz);
        if (!knock(p, Math.sin(a) * 6, 3, Math.cos(a) * 6, 'steamer')) { p.x = s.cx + Math.sin(a) * (s.r + P.R); p.z = s.cz + Math.cos(a) * (s.r + P.R); }
        continue;
      }
      if (s.kind === 'ramp' && q.d === 0 && q.top - p.y < 0.6) { p.y = q.top; if (p.vy < 0) p.vy = 0; continue; } // a slope that rises faster than you do
      if (s.crack && (p.dive || p.slide > 0)) { smash(s, p); continue; }
      if (oy + H <= bottom + 0.15 && p.vy > 0) {
        if (!q.inside && P.R - q.d < 0.3) { p.x += q.nx * (P.R - q.d); p.z += q.nz * (P.R - q.d); continue; } // your head only touches the corner: past it
        p.y = bottom - H; p.vy = 0; continue;
      }
      if (!p.ground && p.vy <= 1 && q.top - p.y < 0.34 && !s.crush && !s.push && !s.climb && s.name !== 'high' && p.vx * q.nx + p.vz * q.nz < -0.5) { p.y = q.top; p.vy = 0; continue; } // you just missed the edge: we do not count that
      let nx = q.nx, nz = q.nz, out = q.inside ? P.R - q.pen : P.R - q.d; const t = q.top;
      if (q.inside && q.pen < -0.1 && !s.crush && !s.push) { // deeper in it than anybody can walk in one step: you came from above or from below. Never out at its far side (that was 3 metres off the ship, 50 across Bellwater, through the front door of the haunted house)
        if (!s.wall && p.y > bottom && t - p.y < 0.6) { p.y = t; if (p.vy < 0) p.vy = 0; continue; } // ground that rises faster than you do: you are on it
        if (s.move || s.cy !== s.py) out = Math.min(out, 0.3); // it came to you: aside, but not in one blow
        else if (!p.ground && p.y + H - bottom < 0.16) { p.y = bottom - H; if (p.vy > 0) p.vy = 0; continue; } // a roof that comes down as you go: your head stays under it
        else { const x = p.x, z = p.z, way = room(s, p, ox, z, H) ? 1 : room(s, p, x, oz, H) ? 2 : room(s, p, ox, oz, H) ? 3 : 0; if (way) { out = 0; nx = way & 1 ? Math.sign(ox - x) : 0; nz = way & 2 ? Math.sign(oz - z) : 0; if (nx && nz) { nx *= Math.SQRT1_2; nz *= Math.SQRT1_2; } if (way & 1) p.x = ox; if (way & 2) p.z = oz; } else if (p.ground && (p.ground.move || p.ground.crush) && p.y < bottom) { p.y = bottom - H; p.ground = null; p.vy = 0; continue; } /* what you stand on lifts you against the roof: you stay under the roof, and it slips from under you */ else { out = Math.min(out, 0.3); if (s.kind === 'land') { const y = p.y + 0.6, a = s.sd(p.x + 0.05, p.z, y) - s.sd(p.x - 0.05, p.z, y), b = s.sd(p.x, p.z + 0.05, y) - s.sd(p.x, p.z - 0.05, y), l = Math.hypot(a, b); if (l > 1e-9) { nx = a / l; nz = b / l; } if (!s.wall && s.name !== 'high') { p.x += nx * out; p.z += nz * out; continue; } /* under a hill you keep your own speed */ } /* in the middle of a rock: out by the shortest way, not always to the east */ } } // otherwise it is a wall: along it, or back to where you were
      }
      if (q.inside && s.crush) { p.x += nx * Math.min(out, 0.3); p.z += nz * Math.min(out, 0.3); } else { p.x += nx * out; p.z += nz * out; }
      const into = p.vx * nx + p.vz * nz;
      if (into < 0 && p.mantle <= 0) { p.vx -= nx * into; p.vz -= nz * into; }
      if (s.push) { const sv = (s.cx - s.px) / dt * nx + (s.cz - s.pz) / dt * nz; if (sv > 1.6) knock(p, nx * 7.5, 5.5, nz * 7.5, s.look === 'piston' ? 'piston' : 'ice'); }
      const want = mx * nx + mz * nz < -0.35;
      if (want && p.stun <= 0 && !p.ground) {
        if (s.climb && !(s.front && nz < 0.5)) { p.vy = 5.4; p.climb = 0.15; p.jumps = 1; if (t - p.y < 0.5) p.vy = 6.8; }
        else if (t - p.y < 1.05 && p.vy < 4 && p.climb <= 0 && s.name !== 'high') { p.vy = Math.sqrt(2 * P.G * (t - p.y + 0.3)); p.climb = 0.35; p.mantle = 0.3; p.dive = 0; p.dived = false; if (into < 0) { p.vx += nx * into; p.vz += nz * into; } emit('mantle', p); }
      } else if (want && s.climb && !(s.front && nz < 0.5) && p.stun <= 0 && p.ground) { p.vy = 5.4; p.ground = null; p.climb = 0.15; p.y += 0.06; p.air = 1; p.jumps = 1; }
      // a wall to jump from: you sink slowly while you do not push yourself away from it
      if (!p.ground && p.stun <= 0 && p.climb <= 0 && s.h >= 1.5 && !s.crush && !s.push && !s.climb && t - p.y > 0.9 && bottom < p.y + 0.4) { if (p.wallT <= 0 && p.vy < 6) emit('touch', p, { nx, nz }); p.wallT = 0.13; p.wall = s.id; p.wnx = nx; p.wnz = nz; }
    }
    // a rock that leans on a steep slope pushes you aside, into ground that rises faster than you do: back to where you were, or you walk on inside the hill
    for (let i = 0; i < near.length; i++) { const s = near[i]; if (s.kind !== 'land' || s.gone || s.wall || s.name === 'high' || p.x === ox && p.z === oz) continue;
      const h = s.top(p.x, p.z); if (h - p.y < 0.6 || p.y + H <= h - s.h) continue; const was = s.top(ox, oz); if (oy < was - 0.6 || s.sd(p.x, p.z) >= 0 || s.sd(ox, oz) >= 0) continue;
      if (near.every(o => o === s || o === p.ground || o.gone || o.rail || o.kind === 'land' && !o.wall || room(o, p, ox, oz, H))) { p.x = ox; p.z = oz; if (p.y < was) p.y = was; } else p.y = h; /* no room there either (a corner between two rocks): up onto the slope, never stuck */
      p.vx = p.vz = 0; if (p.vy < 0) p.vy = 0; break; }
    p.sinking = false; if (p.ground || p.wallT <= 0) p.slid = 0;
    if (p.wallT > 0 && !p.ground && p.vy < 0 && !p.dive && p.climb <= 0 && p.kick < 0.3 && mx * p.wnx + mz * p.wnz < 0.3) { p.sinking = p.vy < -0.5; const grip = P.SINK + (C.fall || C.slip ? Math.max(0, (p.slid += dt) - 1.2) * 14 : 0); /* the great towers of the sky castle: after a moment your hands let go, or you would hang there for eight seconds (slip: the same on the mountain of the giants) */ if (p.vy < -grip) p.vy = Math.min(-grip, p.vy + 60 * dt); p.vx -= p.wnx * 0.6; p.vz -= p.wnz * 0.6; p.yaw += wrap(Math.atan2(p.wnx, p.wnz) - p.yaw) * Math.min(1, dt * 18); }
    // ropes: whoever touches one in the air holds on
    if (!p.ground && p.stun <= 0 && p.vineT <= 0 && !p.bot) for (const v of C.vines) if (Math.abs(p.z - v.z) < v.L && Math.abs(p.x - v.x) < 0.95 * (v.grab || 1)) { // grab: a rope that is kinder than the others
      const a = v.ang(W.t), k = v.grab || 1, u = (v.y - p.y - 1) / Math.cos(a); if (u < v.L - 2.4 * k || u > v.L + 0.5 * k) continue;
      if (Math.abs(p.z - (v.z - Math.sin(a) * u)) < 1.1 * k) { p.vine = v; p.vineK = v.grab ? 0.06 : 1; p.vineL = clamp(u, v.L - 1.8, v.L - 0.1); loosen(p); emit('grab', p); break; }
    }

    after(p);
  }
  const loosen = p => { p.glide = false; p.silk = P.GLIDE; p.dive = p.slide = p.belly = p.kick = p.wallT = 0; p.dived = p.long = p.sinking = p.cut = false; p.jumps = 1; p.wasWall = -1; };
  // Hanging on a rope: it swings on the clock of the race. Jump lets go, with its speed.
  function swing(p, inp, mx, mz) {
    const v = p.vine, a = v.ang(W.t), w = (v.ang(W.t + 0.02) - v.ang(W.t - 0.02)) / 0.04, L = p.vineL, co = Math.cos(a), si = Math.sin(a);
    const k = p.vineK = Math.min(1, (p.vineK ?? 1) + DT * 2); p.x += (v.x - p.x) * 0.3 * k; p.z += (v.z - si * L - p.z) * k; p.y += (v.y - co * L - 1 - p.y) * k; /* a rope you catch from afar pulls you in, it does not snap */ p.vx = 0; p.vz = -co * L * w; p.vy = si * L * w; p.ground = null; p.air = 1; p.sway = a;
    p.yaw += wrap((Math.abs(mx) + Math.abs(mz) > 0.3 ? Math.atan2(mx, mz) : Math.PI) - p.yaw) * 0.2;
    if (p.buffer > 0 || p.act > 0 || p.stun > 0) {
      p.vine = null; p.vineT = 0.55; p.vz = clamp(p.vz * 1.15 + mz * 3, -P.MOST, P.MOST); p.vx = mx * 5; p.vy = Math.max(0, p.vy) * 0.6 + 7.6; p.cut = false; p.jumps = 1; p.buffer = 0; if (p.act <= 0) emit('letgo', p);
    }
  }
  // everything that happens to you wherever you are
  function after(p) {
    const dt = DT, H = p.low ? P.H_SLIDE : P.H;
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
    if (!p.bot) {
      for (const k of C.lanterns) if (!k.lit && Math.abs(k.z - p.z) < 1.7 && Math.abs(k.x - p.x) < 1.7 && Math.abs(k.y - p.y) < 2.4) { k.lit = true; p.lights++; emit('lantern', p, { l: k.id, x: k.x, y: k.y, z: k.z }); } // running past is enough
      for (const k of C.gems) if (!k.got && Math.abs(k.z - p.z) < 1.1 && Math.abs(k.x - p.x) < 1.1 && Math.abs(k.y - p.y - 0.7) < 1.3) { k.got = true; p.gems++; emit('gem', p, { g: k.id, x: k.x, y: k.y, z: k.z }); }
    }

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
    if (C.fall) C.fall(p, emit); /* a land without a net */ else { const wet = C.wet(p.x); if (p.y < C.level(p.z) + (wet ? STREAM + 0.2 : BANK)) { p.dead = 0.75; p.ground = null; p.vx = p.vz = 0; emit(wet ? 'splash' : 'swept', p, { zone: C.zoneAt(p.x, p.z) }); } }
    p.s = C.progress(p);
  }

  // the last firm place somebody stood on, a step away from the edge
  function stood(p, s) {
    if (s.move || s.push || s.crumble || s.blink || s.vis || s.turns) return;
    let x, z;
    if (s.kind === 'cyl') { const dx = p.x - s.x, dz = p.z - s.z, k = Math.min(1, Math.max(0, s.r - 1.2) / (Math.hypot(dx, dz) || 1)); x = s.x + dx * k; z = s.z + dz * k; }
    else { const ex = Math.max(0, s.hx - 1.2), ez = Math.max(0, s.hz - 1.2); x = clamp(p.x, s.x - ex, s.x + ex); z = clamp(p.z, s.z - ez, s.z + ez); }
    if (s.conv) z = s.z - Math.sign(s.conv[1]) * (s.hz - 1.2); // a belt: where it begins, or it carries you off before you have looked round
    const y = probe(s, x, z).top; if (camped(C, x, y, z) || inside(C, x, y, z)) return;
    const l = p.last ||= { x: 0, y: 0, z: 0 }; l.x = x; l.z = z; l.y = y;
  }

  // Old planks: they shake from the first step on them, fall, and come back later.
  // Every phone does this for itself, for the runners it sees.
  function tread(s) { if (s.trod == null) { s.trod = W.t; emit('creak', null, { x: s.x, y: s.y, z: s.z, s: s.id }); } }
  function smash(s, p) { s.gone = true; s.show = 0; s.broke = W.t; emit('smash', p, { s: s.id, x: s.x, y: s.y - s.h / 2, z: s.z }); }
  function planks() {
    for (const s of C.cracks) if (s.gone && W.t - s.broke > s.crack) { if (!runners.some(p => Math.hypot(p.x - s.x, p.z - s.z) < (s.r || Math.max(s.hx, s.hz)) + 2)) { s.gone = false; s.show = 1; } }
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
    poseCourse(C, W.t); if (C.crumbles.length || C.cracks.length) planks();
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
    if (two) { const u = P.JUMP2 * P.JUMP2 - 2 * g * (h - j * j / g / 2); if (u < 0) return 0; T = j / g + (P.JUMP2 + Math.sqrt(u)) / g; }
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
