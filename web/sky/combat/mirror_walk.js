// 55 Mirror Self between two fights: the three who look like you walk, run, jump, glide and stand with you until their time is over. Only where they are and what
// their legs do; who draws them: view_more_mirror.js (your own) and echo/mates_mirror.js (a friend's). No rules here: rt_does_mirror.js, rt_carry.js.
//   const W = createWalk({ floor(x, z, y) -> height, visible(a, b) -> is there nothing between them })
//   W.begin(places | null, until)   they stand there now (null: round you, out of the glass)       W.step(dt, you, p, { wide, hidden, anim })   once a picture
//   W.on, W.all[n] = { x, y, z, yaw, p (what people.pose wants), anim, fresh (it was put down there this moment) }, W.until, W.end()
// They come after you on your own path, a moment later: so they climb, jump and glide where you did. Where there is room each has its place beside that path;
// in a narrow place they go one behind the other. No path yet and no room at its side (you were just put on an edge): the first free spot round you, or it waits unseen.
const { sin, cos, atan2, exp, min, max, hypot, abs } = Math, turn = a => atan2(sin(a), cos(a));
export const BESIDE = [[-1.05, -.25], [1.05, -.25], [-1.95, -.6]], LATE = [.1, .15, .2], BEHIND = [.95, 1.75, 2.55]; // m to the right and forward · s after you · m behind you on the path, one after the other
const FAR = 10, LEAP = 6, KEPT = 160, EVERY = 1 / 45, STEEP = .75;
const LIKE = ['vy', 'glide', 'rail', 'sinking', 'lift', 'slide', 'dive', 'climb', 'flip', 'vine', 'roll', 'long', 'belly', 'jumps', 'kick', 'mantle', 'wallT', 'wnx', 'wnz', 'stun', 'silk', 'emote', 'emoteT', 'air'];
export function createWalk({ floor, visible }) {
  const all = BESIDE.map((_, n) => ({ n, x: 0, y: 0, z: 0, yaw: 0, tight: 0, look: n * .04, anim: null, fresh: false, none: false, round: null, p: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: null, dead: 0 } }));
  let path = [], time = 0, was = null, laid = 0;
  const W = { on: false, hidden: false, until: 0, all, begin, step, end() { W.on = false; path = []; was = null; } };
  function begin(at, until) { W.on = true; W.until = until; path = []; was = null; laid = 0; time = 0; for (const q of all) { const a = at?.[q.n]; q.set = !!a; q.fresh = false; q.tight = 0; q.anim = null; if (a) put(q, a.x, a.y, a.z, a.yaw || 0); } }
  function put(q, x, y, z, yaw) { q.x = x; q.y = y; q.z = z; q.yaw = yaw; Object.assign(q.p, { x, y, z, yaw, vx: 0, vz: 0 }); }
  const spot = (a, n, k, wide, at = BESIDE[n]) => { const [r, f] = at, s = sin(a.yaw), c = cos(a.yaw); return { x: a.x + (-c * r * wide + s * f) * k, z: a.z + (s * r * wide + c * f) * k }; };
  function room(a, n, wide, at) { // may it stand beside that point of the path?
    if (!Number.isFinite(a.g)) return false; const q = spot(a, n, 1, wide, at), h = floor(q.x, q.z, a.g + .4); return Number.isFinite(h) && abs(h - a.g) < STEEP && visible({ x: a.x, y: a.g, z: a.z }, { x: q.x, y: h, z: q.z });
  }
  function round(a, q) { // a free spot round you, not where another stands
    for (let i = 0; i < 16; i++) { const g = (i % 8 + q.n * 2.7) * Math.PI / 4, l = i < 8 ? 1 : 1.5, at = [sin(g) * l, cos(g) * l]; if (!room(a, q.n, 1, at)) continue; const s = spot(a, q.n, 1, 1, at); if (all.every(o => o === q || !o.round && !o.set || hypot(o.x - s.x, o.z - s.z) > .75)) return at; }
    return null;
  }
  function note(you, p) { // your path. While you stand still the last point stays as old as it is, so that they arrive
    const l = path.at(-1), d = l ? hypot(you.x - l.x, you.z - l.z) : 1, ground = !!p.ground;
    if (l && d < .03 && abs(you.y - l.y) < .02 && l.ground === ground && l.like.climb === p.climb && l.like.emote === p.emote) { l.still = true; l.yaw = you.yaw; return; }
    if (l && time - laid < EVERY && l.ground === ground) return; laid = time;
    const e = path.length >= KEPT ? path.shift() : { like: {} }; e.t = time; e.s = l ? l.s + d : 0; e.x = you.x; e.y = you.y; e.z = you.z; e.yaw = you.yaw; e.ground = ground; e.stood = p.ground; e.still = false; e.g = ground ? you.y : floor(you.x, you.z, you.y); for (const k of LIKE) e.like[k] = p[k]; path.push(e);
  }
  function after(q) { // the point of your path where it is now: late enough, and in a narrow place far enough behind
    const top = path.at(-1), need = q.tight * BEHIND[q.n], t = time - LATE[q.n]; let i = path.length - 1; while (i > 0 && (path[i].t > t || top.s - path[i].s < need)) i--;
    const a = path[i], b = path[i + 1]; if (!b || need > .05 || a.t > t) return a; const u = min(1, max(0, (t - a.t) / max(.001, b.t - a.t))); return { ...a, x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, yaw: a.yaw + turn(b.yaw - a.yaw) * u };
  }
  function step(dt, you, p, { wide = 1, hidden = false, anim = null } = {}) {
    if (!W.on) return; W.hidden = hidden; if (hidden) { path = []; was = null; for (const q of all) q.set = false, q.round = null; return; } if (!(dt > 0)) return; time += dt;
    const leap = was && hypot(you.x - was.x, you.y - was.y, you.z - was.z) > LEAP; was = { x: you.x, y: you.y, z: you.z }; if (leap) { path = []; for (const q of all) q.set = false, q.round = null; } note(you, p); // you were put somewhere else: they are there as well
    const pace = hypot(p.vx || 0, p.vz || 0);
    for (const q of all) {
      q.fresh = false; const top = path.at(-1), short = q.tight > 0 && top.s - path[0].s < BEHIND[q.n], a = short ? top : after(q); if ((q.look -= dt) <= 0 || !q.set) { q.look = .12; q.free = room(a, q.n, wide); if (!q.set) q.tight = q.free ? 0 : 1; if (q.free || top.s - path[0].s >= BEHIND[q.n]) { q.round = null; q.none = false; } else if (!q.round || !room(a, q.n, 1, q.round)) { q.round = round(a, q); q.none = !q.round; } }
      q.tight = q.free ? max(0, q.tight - dt * 2.2) : min(1, q.tight + dt * 5); const s = q.round ? spot(a, q.n, 1, 1, q.round) : spot(a, q.n, 1 - q.tight, wide), up = Number.isFinite(a.g) ? a.y - a.g : 0;
      if (!q.set || hypot(s.x - q.x, s.z - q.z) > FAR) { q.set = q.fresh = true; const h = floor(s.x, s.z, a.y + .4); put(q, s.x, Number.isFinite(h) && abs(h - a.y) < 1.5 ? h : a.y, s.z, a.yaw); }
      const ox = q.x, oz = q.z, k = 1 - exp(-11 * dt); let dx = (s.x - q.x) * k, dz = (s.z - q.z) * k; const l = hypot(dx, dz), most = (6.5 + pace * 1.15) * dt; if (l > most) { dx *= most / l; dz *= most / l; } q.x += dx; q.z += dz;
      const mx = q.x - you.x, mz = q.z - you.z, m = hypot(mx, mz); if (m < .62 && q.tight < .5 && !q.round && abs(q.y - you.y) < 1.2) { const o = m > .02 ? 1 / m : 0, w = min(.62 - m, 3 * dt); q.x += (o ? mx * o : -cos(you.yaw)) * w; q.z += (o ? mz * o : sin(you.yaw)) * w; } // not in you
      const h = floor(q.x, q.z, max(q.y, a.y - up) + .3), y = Number.isFinite(h) && Number.isFinite(a.g) && abs(h - a.g) < STEEP + .4 ? h + up : a.y; q.y = a.ground && abs(y - q.y) < .02 ? y : q.y + (y - q.y) * (1 - exp(-(a.ground ? 18 : 26) * dt));
      const P = q.p, f = 1 - exp(-14 * dt); P.vx += ((q.x - ox) / dt - P.vx) * f; P.vz += ((q.z - oz) / dt - P.vz) * f; const v = hypot(P.vx, P.vz), to = v > .8 && !a.like.climb ? atan2(P.vx, P.vz) : a.yaw; q.yaw += turn(to - q.yaw) * (1 - exp(-12 * dt));
      if (a.still && v < .25) P.vx = P.vz = 0; for (const c of LIKE) P[c] = a.like[c]; P.ground = a.ground ? a.stood : null; P.x = q.x; P.y = q.y; P.z = q.z; P.yaw = q.yaw; q.anim = v < .8 ? anim : null;
    }
  }
  return W;
}
