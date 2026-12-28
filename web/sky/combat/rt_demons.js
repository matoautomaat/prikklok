// THE HUNDRED WICKS: what the demons do. The agreement with the rules of the crowd stands at the top of rt_horde.js. The service plays this again:
// no clock, no picture, dice only from F.rand, sums only with rt_exact.js, never a power sign. The bosses stand in rt_demon_boss.js.
//
// One blow is one row of BLOWS and becomes e.blow (also e.cue: the picture, the dodge and "broken off" already read that). Its red marks lie
// in F.warnings, as rt_threats.js makes them. What goes on after the blow (a ball in the air, fire on the floor) lies in e.after.
import { Math } from './rt_exact.js';
import { DT, clamp, cone, contains, disc, dist, emit, lane, spot, trace, turn, yawTo } from './rt_space.js';
import { bared, flinch } from './rt_flinch.js'; // FLINCH
import { field, hit, hurt } from './rt_hits.js';
import { fell } from './rt_brain.js';
import { go, rate, walk } from './rt_walk.js';

export const N = 16.5; // one ordinary blow of the lamp stick: "6 N" is six of those
// role small|other|elite|boss · points: attack points, 3 is heavy · far: strikes from far away · life: small 1, else its life in stage 1 ·
// speed: metres a second · r: half its width · keep: how far from you it likes to stand · tough: a blow does not break it off
export const KINDS = {
  wickimp: { role: 'small', points: 1, far: false, life: 1, speed: 5.2, r: .3, keep: 2 },
  wickblister: { role: 'other', points: 2, far: false, life: 52, speed: 3.8, r: .45, keep: 1 },
  wickcantor: { role: 'other', points: 2, far: true, life: 52, speed: 2.6, r: .36, keep: 8 },
  wickslag: { role: 'other', points: 2, far: false, life: 104, speed: 3, r: .55, keep: 5.5 },
  wicktoller: { role: 'other', points: 3, far: false, life: 312, speed: 1.7, r: .8, keep: 2.2, tough: true },
  wicklamp: { role: 'other', points: 2, far: true, life: 130, speed: 2.2, r: .42, keep: 8 },
  wickpurse: { role: 'other', points: 0, far: true, life: 156, speed: 6.3, r: .34, keep: 9 },
  wickwarden: { role: 'other', points: 2, far: false, life: 150, speed: 2, r: .55, keep: 1.6 },
  wicktwin: { role: 'other', points: 2, far: false, life: 104, speed: 3, r: .5, keep: 1.8 },
  wickkite: { role: 'other', points: 2, far: true, life: 52, speed: 5.5, r: .4, keep: 6 },
  knell: { role: 'boss', points: 0, far: false, life: 3000, speed: 2.4, r: 1.4, keep: 2.6, tough: true },
  ozmarel: { role: 'boss', points: 0, far: false, life: 8000, speed: 2.6, r: 1.4, keep: 3, tough: true },
  vhorrak: { role: 'boss', points: 0, far: false, life: 18500, speed: 2.8, r: 1.7, keep: 3.2, tough: true },
  vesper: { role: 'boss', points: 0, far: false, life: 8000, speed: 2.2, r: 1, keep: 6.5, tough: true },
};
// tell: seconds before it hurts · share: of the life expected at this stage · rest: open afterwards · pause: before it comes again ·
// lock: the part of the tell after which the line stands still · step: metres it slides in before that
export const BLOWS = {
  // plain: the normal attack (rt_plain.js): no red, a dodge does not help, only being out of its reach. cool: seconds before a red one may come again.
  // They have the names of the quick blows of the animals, so the bodies, the small marks and the sounds of those serve them too
  nip: { move: 'tail', element: 'physical', tell: .5, share: .028, rest: .5, pause: 1.6, range: 1.7, size: 1.9, lock: .6, step: 1.3, plain: true },
  snap: { move: 'tail', element: 'physical', tell: .65, share: .05, rest: .8, pause: 1.6, range: 2.4, size: 1.9, lock: .6, step: 1.6, cool: 9 }, // the red one of an imp
  spit: { move: 'bolt', element: 'shadow', tell: .55, share: .028, rest: .4, pause: 1.7, range: 11, size: 1, lock: .7, step: 0, plain: true },
  dash: { move: 'tail', element: 'physical', tell: .5, share: .04, rest: .4, pause: 1.6, range: 2.2, size: 1.9, lock: .6, step: 1, plain: true },
  claw: { move: 'tail', element: 'physical', tell: .6, share: .06, rest: .5, pause: 1.9, range: 2.8, size: 1.9, lock: .6, step: .8, plain: true },
  line: { move: 'bolt', element: 'physical', tell: .5, share: .028, rest: .3, pause: 1.8, range: 9, size: 1, lock: .7, step: 0, plain: true },
  burst: { move: 'blast', element: 'fire', tell: 1.1, share: .18, rest: 0, pause: 0, range: 2.4, size: 0, lock: 0, step: 0 },
  ball: { move: 'bolt', element: 'shadow', tell: .75, share: .08, rest: .9, pause: 3, range: 12, size: 1.15, lock: .6, step: 0, cool: 8 },
  charge: { move: 'charge', element: 'fire', tell: .95, share: .14, rest: 1.1, pause: 5, range: 9, size: 1.5, lock: .6316, step: 0, cool: 9 },
  toll: { move: 'slam', element: 'physical', tell: 1.4, share: .26, rest: 1.8, pause: 5, range: 3.4, size: 0, lock: 0, step: 0, cool: 11 },
  raise: { move: 'raise', element: 'poison', tell: 1.6, share: 0, rest: 1.4, pause: 7, range: 7, size: 0, lock: 0, step: 0, cool: 9 },
  shove: { move: 'charge', element: 'physical', tell: .8, share: .09, rest: 1.2, pause: 4, range: 2.6, size: 1.7, lock: .6, step: .5, cool: 9 },
  sweep: { move: 'tail', element: 'physical', tell: .7, share: .1, rest: 1, pause: 3, range: 2.6, size: 3.1416, lock: .6, step: .8, cool: 8 },
  sweepr: { move: 'tail', element: 'physical', tell: .7, share: .1, rest: 1, pause: 3, range: 2.6, size: 3.1416, lock: .6, step: .8, cool: 8 },
  dive: { move: 'dive', element: 'physical', tell: .85, share: .09, rest: 1.3, pause: 4.5, range: 1.4, size: 0, lock: .55, step: 0, cool: 9 },
};
// what the ones of the castle add (rt_castle.js): shape(F, e, q) · move(F, e, q, s, dt) · land(F, e, q) -> it is done · end(e, q)
export const extra = { shape: () => null, move() {}, land: () => false, end() {} };
const BALL = 6, RUSH = 15, WALL = 2, RING = { share: .1, range: 6, speed: 7, wide: .7 }, GRAVES = 8; // metres a second; seconds a wall stuns; seconds a fallen imp can be called back
// The Bell Warden: its bell stops so much of what comes from the front; it turns slowly (radians a step). The Ash Kite: how high it hangs. The Twincast: life of a half.
export const SHUT = { angle: 1.9199, left: .2, turn: .022, push: 3, quick: .25 }, HANG = 1, HALF = { life: .38, daze: .7 };
// PLAIN: a red one never comes first and never twice in a row, and of all of them so many at a time (REDS); two normal attacks are so many seconds APART.
export const REDS = { keep: 1, hall: 2, first: [2.2, 2.2], after: { keep: 1.6, hall: 1.4 } /* seconds between the red ones of two */ }, APART = { keep: .45, hall: .25 };
const calm = (F, e) => { const m = mind(e); m.cool ??= F.t + REDS.first[0] + REDS.first[1] * F.rand(); return F.t >= m.cool && (m.hits > 0 || F.t > m.cool + 4) && F.t >= (F.redAt ?? -9) + (F.horde.keep ? REDS.after.keep : REDS.after.hall) && few(F, e); };
const few = (F, e) => { let n = 0; for (const q of F.enemies) if (q !== e && q.hp > 0 && q.blow && !q.blow.plain) n++; return n < (F.horde.keep ? REDS.keep : REDS.hall); };
export const ELITE = 1.3; // an elite hits so much harder
export const has = (e, prop) => !!e.props?.includes(prop);
export const harm = (F, e, share) => F.horde.expect * share * (e.props?.length ? ELITE : 1);
export const mind = e => e.mind ||= { frame: -1, wait: 0, run: 0, lost: 0, since: 0, was: e.hp, fled: 0, trips: 0, step: 0, sign: 0, dome: 0 };

// ---- marks
export function mark(F, e, shape, q, at, more) {
  const s = { source: e, element: q.element, move: q.move, ...(q.plain && { plain: true }), damage: 0, progress: 0, locked: false, projectile: q.move === 'bolt', low: q.move === 'slam' || q.move === 'wave', ...shape, at, t: 0, started: false, done: false, ...more };
  if (!q.plain) F.warnings.push(s); return s;
}
export function wipe(F, s) { s.done = true; const i = F.warnings.indexOf(s); if (i >= 0) F.warnings.splice(i, 1); }
export function lands(F, e, s) { // the moment it hurts
  s.started = true; F.blow = { e, t: F.t };
  emit(F, 'impact', s, { shape: { ...s }, element: s.element, from: e, ...(s.plain && { plain: true }) });
  return s.plain && !(dist(e, F.player) <= s.range && Math.abs(F.player.y - e.y) < (s.projectile ? 9 : 1.7)) ? false : hurt(F, s);
}

// ---- one blow
export function begin(F, e, id) {
  const B = BLOWS[id], yaw = e.species === 'wickwarden' ? e.yaw : yawTo(e, F.player);
  const q = e.blow = e.cue = { id, clip: B.clip, move: B.move, element: B.element, duration: B.tell, damage: harm(F, e, B.share), range: B.range, size: B.size, rest: B.rest, t: 0, marks: [], yaw,
    own: false, light: !!B.plain, plain: !!B.plain, step: B.step, lock: B.lock, arc: 0, side: 1, open: B.rest };
  e.move = B.move; e.yaw = yaw; e.windup = 0; mind(e).was = e.hp; e.pace = 0;
  if (B.share) { q.marks.push(mark(F, e, shapeOf(F, e, q), q, B.tell, { damage: q.damage })); }
  emit(F, 'warn', e, { from: e, element: B.element, shape: q.marks[0], blow: id, ...(B.plain && { plain: true }) });
  const m = mind(e); if (B.plain) { m.hits = (m.hits || 0) + 1; F.hitAt = F.t + B.tell + (F.horde.keep ? APART.keep : APART.hall); } else { m.hits = 0; F.redAt = F.t + B.tell; m.cool = F.t + (B.cool || 0) * (.9 + .2 * F.rand()); }
  return q;
}
function shapeOf(F, e, q) {
  const own = extra.shape(F, e, q); if (own) return own;
  if (q.move === 'dive') return disc(F.player, q.range); // its shadow goes with you until it folds its wings
  if (q.move === 'tail') return cone(e, q.yaw, q.range, q.size);
  if (q.move === 'bolt') return lane(e, q.yaw, q.range, q.size);
  if (q.move === 'charge') return lane(e, q.yaw, dist(e, trace(F, e, q.yaw, q.range)), q.size);
  return disc(e, q.range);
}
// Over, or broken off (hit, stun, death): the red goes, the points go back.
export function halt(F, e, rest) {
  const q = e.blow; if (!q) { return; }
  for (const s of q.marks) if (!s.free) wipe(F, s);
  extra.end(e, q); e.blow = e.cue = e.move = null; e.windup = 0;
  const B = BLOWS[q.id];
  e.open = rest ?? q.rest; e.rest = e.open + (B?.pause || 0) * (.8 + .4 * F.rand());
}

// ---- what goes on beside the blow: balls, rings, circles, fire on the floor. Once a step, also when it is stunned.
export function after(F, e) {
  const m = mind(e); if (m.frame === F.frame) return; m.frame = F.frame;
  const l = e.after; if (!l?.length) return;
  for (let i = l.length - 1; i >= 0; i--) { const o = l[i]; if (o?.tick(F, e, o) && l[i] === o) { if (o.mark) wipe(F, o.mark); l.splice(i, 1); } }
}
export const later = (e, o) => { (e.after ||= []).push(o); return o; };
// It throws you back, in a quarter of a second, never through a wall.
function push(F, e, yaw, far) { let t = 0; later(e, { tick() { t += DT; const p = F.player, n = trace(F, p, yaw, far * DT / SHUT.quick); p.x = n.x; p.y = n.y; p.z = n.z; return t + 1e-8 >= SHUT.quick; } }); }
// How much of a blow from `from` comes past the bell: all of it from the side, from behind, and while it stands open or cannot move.
export function past(F, e, from) {
  if (!from || e.open > 0 || e.stun > 0 || Math.abs(turn(yawTo(e, from) - e.yaw)) > SHUT.angle / 2) return 1;
  const m = mind(e); if (!(m.rang > F.t)) { m.rang = F.t + .3; emit(F, 'clang', e, { from }); }
  return SHUT.left;
}
// A ball that flies along its line. The line stays red in front of it.
export function fly(F, e, yaw, share, range, speed = BALL) {
  const q = { move: 'bolt', element: 'shadow' }, s = mark(F, e, disc(spot(e, yaw, .6), .55), q, 0, { damage: harm(F, e, share), locked: true, started: true, progress: 1, ball: true, one: 'balls' });
  s.y = e.y; s.route = lane(s, yaw, range, 1.15); /* a little wider than the ball: who stands beside the red is free */ s.yaw = yaw;
  later(e, { mark: s, tick() {
    const n = trace(F, s, yaw, speed * DT), gone = dist(s, n); s.x = n.x; s.y = n.y; s.z = n.z;
    Object.assign(s.route, { x: n.x, y: n.y, z: n.z, range: Math.max(0, s.route.range - gone) });
    s.t = 0; s.at = Math.max(0, dist(s, F.player) - .55) / speed;
    if (hurt(F, s)) { emit(F, 'impact', F.player, { shape: { ...s }, element: s.element, from: e }); return true; }
    return gone < speed * DT * .5 || s.route.range <= 0;
  } });
}
// A ring that runs out over the floor. gaps: [{ yaw, angle }] where it is not.
export function ring(F, e, at, { share, range, speed, wide, wait = 0, from = 1, gap = null, element = 'physical' }) {
  const s = mark(F, e, { ...disc(at, from), kind: 'ring', inner: Math.max(0, from - wide), gap }, { move: 'wave', element }, wait, { damage: harm(F, e, share), locked: true, low: true, far: range });
  return later(e, { mark: s, tick() {
    s.t += DT; s.progress = wait ? Math.min(1, s.t / wait) : 1; if (s.t < wait) return false;
    if (!s.started) { s.started = true; F.blow = { e, t: F.t }; emit(F, 'ring', s, { range, element, from: e }); }
    s.range = Math.min(range, from + speed * (s.t - wait)); s.inner = Math.max(0, s.range - wide);
    if (!s.tagged && hurt(F, s)) s.tagged = s.t;
    return s.range >= range;
  } });
}
// A circle that goes off after its sign.
export function circle(F, e, at, { share, range, wait, element, move = 'meteor', one }) {
  const s = mark(F, e, disc(at, range), { move, element }, wait, { damage: harm(F, e, share), locked: true, one }); // one: the marks of one blow share a name
  return later(e, { mark: s, tick() { s.t += DT; s.progress = Math.min(1, s.t / wait); if (s.t + 1e-8 < wait) return false; lands(F, e, s); return true; } });
}
// Something hot that lies there: no red, its own colour. Harm every half second to who stands in it. A roll goes through and earns nothing.
export function pool(F, e, at, { share, range, time, wait = .5, element = 'fire' }) {
  const s = { source: e, element, move: 'pool', damage: harm(F, e, share), projectile: false, low: true, ...disc(at, range), t: 0, wait, time, lit: false };
  (F.horde.pools ||= []).push(s);
  return later(e, { pool: s, tick() {
    s.t += DT; s.lit = s.t >= wait;
    if (s.lit && !(F.hero.protection > 0)) hurt(F, s);
    if (s.t < time + wait) return false;
    const i = F.horde.pools.indexOf(s); if (i >= 0) F.horde.pools.splice(i, 1); return true;
  } });
}
// Everything it left behind goes with it.
export function sweep(F, e) {
  for (const o of e.after || []) { if (o.mark) wipe(F, o.mark); for (const s of o.marks || []) wipe(F, s); if (o.edge) F.horde.edge = null; if (o.lights) F.horde.lights = null; if (o.ghosts) F.horde.ghosts = null; if (o.stripes) F.horde.stripes = null; if (o.pool) { const i = F.horde.pools.indexOf(o.pool); if (i >= 0) F.horde.pools.splice(i, 1); } }
  if (e.after) e.after.length = 0;
}

// ---- elites: three things that each ask one answer
function elite(F, e) {
  const m = mind(e);
  if (has(e, 'smoulder')) { // it burns where it walked
    if (!m.last) m.last = { x: e.x, y: e.y, z: e.z };
    if (dist(m.last, e) > .95) { pool(F, e, m.last, { share: .04 / ELITE, range: 1.2, time: 4 }); m.last = { x: e.x, y: e.y, z: e.z }; }
  }
  if (has(e, 'dome')) { // a bronze dome; broken it kneels, eight seconds later it is back
    if (m.dome === 0) { e.shield = Math.round(e.max * .25); m.dome = 1; emit(F, 'dome', e, { up: true }); }
    else if (m.dome === 1 && !(e.shield > 0)) { m.dome = 2; m.back = F.t + 8; halt(F, e, 0); shaken(F, e, 1.5); emit(F, 'dome', e, { up: false }); }
    else if (m.dome === 2 && F.t >= m.back) m.dome = 0;
  }
  if (has(e, 'toll')) { // three circles where you are, one after the other: keep walking
    m.sign += DT;
    if (m.sign >= 5) { m.sign = 0; m.left = 3; m.next = 0; emit(F, 'toll', e, {}); }
    if (m.left > 0 && (m.next -= DT) <= 0) { m.left--; m.next = .45; circle(F, e, F.player, { share: .1 / ELITE, range: 1.8, wait: 1, element: 'lightning' }); }
  }
}

// ---- walking
const face = (e, yaw, most = .16) => { e.yaw = turn(e.yaw + clamp(turn(yaw - e.yaw), -most, most)); };
function stand(F, e, K, speed = K.speed) {
  const to = F.horde.place?.(e) || spot(F.player, yawTo(F.player, e), K.keep), left = dist(e, to);
  if (left > .25) walk(F, e, yawTo(e, to), Math.min(speed, 1.2 + left * 3)); else e.pace = 0;
}
// It keeps its distance: back when you come close, nearer when you walk away, else slowly round you.
function keep(F, e, K, d) {
  const away = yawTo(F.player, e), side = e.wheel ||= F.rand() < .5 ? -1 : 1;
  const yaw = d < K.keep - 1 ? away : d > K.keep + 1.2 ? away + Math.PI : away + side * 1.5708;
  if (walk(F, e, yaw, d < K.keep - 1 || d > K.keep + 1.2 ? K.speed : K.speed * .45) < .003) e.wheel = -side;
}

// ---- one that is not in a blow
export function think(F, e) {
  const m = mind(e); after(F, e); if (e.props?.length) elite(F, e);
  if (e.species === 'wickkite') hover(e, e.stun > 0 || e.open > 0 ? 0 : HANG); // struck out of the air it lies on the floor
  if (e.species === 'wickwarden') face2(F, e, m);
  if (e.stun > 0) return;
  const K = KINDS[e.species], p = F.player, d = e.near ?? dist(e, p), ready = !(e.rest > 0) && e.sees !== false && F.hero.hp > 0;
  if (K.tough) { kneel(F, e, m); if (e.stun > 0) return; }
  if (e.open > 0) { e.open = Math.max(0, e.open - rate(e)); return; } // open: it stands and pants
  const may = (heavy = K.points > 2) => F.horde.ask(e, K.points, heavy, K.far);
  const hits = (id, from) => { if (!ready || d > from || F.t + BLOWS[id].tell < (F.hitAt || 0) || !F.horde.ask(e, 1, false, K.far)) return false; begin(F, e, id); return true; };
  switch (e.species) {
    case 'wickimp':
      if (ready && d < 3.4 && calm(F, e) && may()) { begin(F, e, 'snap'); return; }
      if (hits('nip', 2.7)) return;
      stand(F, e, K); return;
    case 'wickblister': {
      if (d < 4.5) m.run += DT;
      if ((d < 1.7 || m.run > 2.6) && F.hero.hp > 0 && few(F, e)) { if (may()) { begin(F, e, 'burst'); return; } }
      if (d > 1.3) walk(F, e, yawTo(e, p), d < 4.5 ? 6 : K.speed); return;
    }
    case 'wickcantor':
      if (ready && d < 11 && d > 2.5 && calm(F, e) && may()) { begin(F, e, 'ball'); return; }
      if (hits('spit', 10.5)) return;
      keep(F, e, K, d); return;
    case 'wickslag':
      if (ready && d < 8.5 && d > 2.5 && calm(F, e) && may()) { begin(F, e, 'charge'); return; }
      if (hits('dash', 2.7)) return;
      if (!(m.hits > 0) || F.t < (m.cool || 0) - 1.5) { if (d > 1.8) walk(F, e, yawTo(e, p), K.speed); else e.pace = 0; } else keep(F, e, K, d); return; // it comes for its butts and steps back for its run
    case 'wicktoller':
      if (ready && d < 3.2 && calm(F, e) && may()) { begin(F, e, 'toll'); return; }
      if (hits('claw', 3)) return;
      if (d > 2) walk(F, e, yawTo(e, p), K.speed); return;
    case 'wicklamp':
      if (ready && graves(F, e).length && calm(F, e) && may()) { begin(F, e, 'raise'); return; }
      if (hits('spit', 10.5)) return;
      keep(F, e, K, d); return;
    case 'wickpurse': flee(F, e, m, K); return;
    case 'wickwarden':
      if (ready && d < 2.4 && Math.abs(turn(yawTo(e, p) - e.yaw)) < .5) { if (calm(F, e) && may()) { begin(F, e, 'shove'); return; } if (hits('dash', 2.4)) return; }
      if (d > 1.6) walk(F, e, yawTo(e, p), K.speed); else e.pace = 0; return;
    case 'wicktwin':
      if (ready && d < 2.8 && calm(F, e) && may()) { begin(F, e, F.rand() < .5 ? 'sweep' : 'sweepr'); return; }
      if (hits('dash', 2.8)) return;
      if (d > 1.8) stand(F, e, K); else e.pace = 0; return;
    case 'wickkite':
      if (ready && d < 8.5 && d > 2 && calm(F, e) && may()) { begin(F, e, 'dive'); emit(F, 'cry', e, {}); return; }
      if (hits('line', 8.5)) return;
      wheel(F, e, K, d); return;
    default: if (K.think) K.think(F, e, K, m, d, ready, may, hits, () => calm(F, e)); else stand(F, e, K);
  }
}
// The Bell Warden turns as slowly as a door: walk round it. (The rules turn everybody to you; it takes back what is too much.)
function face2(F, e, m) { const was = m.face ?? e.yaw, to = yawTo(e, F.player); m.face = e.yaw = e.stun > 0 || e.open > 0 ? was : turn(was + clamp(turn(to - was), -SHUT.turn * (e.rate ?? 1), SHUT.turn * (e.rate ?? 1))); }
// FLINCH: what your blows bring it to: a small stun, and for the rest of that time every blow counts for more.
function shaken(F, e, time) { flinch(F, e); bared(e, time); }
function hover(e, up) { if (e.aloft || e.fly) return; const at = e.lift || 0; e.lift = at + clamp(up - at, -.12, .04); if (e.lift < 1e-6) e.lift = 0; }
// The Ash Kite goes round you at six metres, always the same way, and a wall turns it.
function wheel(F, e, K, d) { const side = e.wheel ||= F.rand() < .5 ? -1 : 1, away = yawTo(F.player, e), k = clamp((d - K.keep) * .5, -1, 1); if (walk(F, e, away + side * (1.5708 + k), K.speed * .8) < .02) e.wheel = -side; }
// The Toller does not flinch, but six blows within three seconds bring it on one knee.
function kneel(F, e, m) {
  e.nerve = 1; // nothing breaks off its blow
  m.lost += Math.max(0, (m.seen ?? e.max) - e.hp); m.seen = e.hp;
  if (m.lost > 0 && !m.since) m.since = F.t;
  if (m.lost >= 6 * N * F.stats.attack) { m.lost = 0; m.since = 0; halt(F, e, 0); shaken(F, e, 1.5); emit(F, 'kneel', e, {}); }
  else if (m.since && F.t - m.since > 3) { m.lost = 0; m.since = 0; }
}
// The Gremlin: never strikes, runs, trips at every third of its life, is gone after twelve seconds.
function flee(F, e, m, K) {
  m.fled += DT; const third = Math.floor(3 * (1 - e.hp / e.max));
  if (e.hp < m.was) { emit(F, 'coins', e, { n: 1 }); m.was = e.hp; }
  if (third > m.trips) { m.trips = third; shaken(F, e, 1); emit(F, 'trip', e, {}); return; }
  if (m.fled > 12) { e.gone = true; e.hp = 0; emit(F, 'gone', e, {}); fell(F, e); return; }
  if (!(m.turn > F.t)) { // the way that is open the longest and does not come past you
    m.turn = F.t + .35; const out = yawTo(F.player, e); let best = -9;
    for (let i = 0; i < 8; i++) { const yaw = out + (i - 4) * .7854, v = dist(e, trace(F, e, yaw, 4)) + 1.6 * Math.cos(yaw - out) + (Math.abs(turn(yaw - (e.head ?? yaw))) < .5 ? .6 : 0); if (v > best) { best = v; m.way = yaw; } }
  }
  if (e.near < 9) { face(e, m.way, .3); walk(F, e, m.way, K.speed); } else e.pace = 0;
}

// ---- one that is in a blow
export function blow(F, e) {
  const m = mind(e); after(F, e); if (e.props?.length) elite(F, e);
  const q = e.blow; if (!q) return;
  if (!e.cue || e.stun > 0) { e.cue = q; halt(F, e, 0); e.rest = Math.max(e.rest, .4); return; } // broken off by the rules
  if (KINDS[e.species].tough) { kneel(F, e, m); if (!e.blow) return; }
  const dt = rate(e), s = q.marks[0], was = q.t; q.t += dt; e.windup = clamp(q.t / q.duration, 0, 1);
  if (s && !s.started) { s.progress = Math.min(1, q.t / s.at); s.t = q.t; }
  if (q.t < q.duration * q.lock) { // until its line stands still it turns with you and slides in
    const p = F.player, d = dist(e, p); if (e.species === 'wickwarden') { face2(F, e, m); q.yaw = e.yaw; } else e.yaw = q.yaw = yawTo(e, p);
    if (q.step && d > 1) go(F, e, q.yaw, Math.min(q.step / (q.duration * q.lock), (d - 1) / dt));
    if (s) Object.assign(s, shapeOf(F, e, q));
  } else if (s) s.locked = true;
  if (q.id === 'dive') { // up, a cry, and then like a stone to where the shadow stands still
    const left = q.duration - q.t + dt, d = dist(e, s); if (!s.locked) hover(e, HANG + .15); else { if (d > .05) { e.yaw = yawTo(e, s); go(F, e, e.yaw, Math.min(26, d / left)); } e.lift = Math.max(0, (e.lift || 0) * (1 - dt / Math.max(dt, left))); }
  }
  extra.move(F, e, q, s, dt);
  if (q.id === 'toll' && was < q.duration - .6 && q.t >= q.duration - .6) emit(F, 'bell', e, {}); // the bell always says it .6 s before
  if (q.id === 'raise') {
    if (m.was - e.hp >= 2 * N * F.stats.attack) { halt(F, e, .5); flinch(F, e); emit(F, 'interrupt', e, { from: F.player, element: 'physical' }); return; }
    q.to ||= graves(F, e).slice(0, 3); // the threads that you see
  }
  if (q.t + 1e-8 < q.duration) return;
  if (q.id === 'charge') { rush(F, e, q, s, dt); return; }
  if (q.id === 'raise') { raise(F, e, q); halt(F, e); return; }
  if (q.id === 'ball') { fly(F, e, q.yaw, BLOWS.ball.share, q.range); F.blow = { e, t: F.t }; emit(F, 'shot', e, { from: e, element: 'shadow' }); halt(F, e); return; }
  if (q.id === 'burst') { pop(F, e, s); return; }
  if (extra.land(F, e, q)) { halt(F, e); return; }
  const free = !(F.hero.protection > 0) && !(F.hero.safe > 0), got = lands(F, e, s);
  if (q.id === 'shove' && got && free) push(F, e, q.yaw, SHUT.push);
  if (q.id === 'dive') e.lift = 0;
  if (q.id === 'toll') ring(F, e, e, { ...RING, from: q.range });
  halt(F, e);
}
// Slaghorn runs. Only the strip it passes hurts; it throws its own over too; a wall stuns it.
function rush(F, e, q, s, dt) {
  if (!s.started) { s.started = true; q.left = s.range; q.hits = []; s.route = lane(e, q.yaw, s.range, s.width); emit(F, 'dash', s, { shape: { ...s }, element: q.element, from: e }); q.short = q.range - s.range; }
  F.blow = { e, t: F.t };
  const step = Math.min(q.left, RUSH * dt), n = trace(F, e, q.yaw, step), gone = dist(e, n);
  Object.assign(s, { x: e.x, y: e.y, z: e.z, range: gone + .5 }); e.x = n.x; e.y = n.y; e.z = n.z; q.left -= step;
  Object.assign(s.route, { x: e.x, y: e.y, z: e.z, range: Math.max(0, q.left) });
  if (!s.tagged && hurt(F, s)) { s.tagged = q.t; emit(F, 'impact', F.player, { shape: { ...s }, element: q.element, from: e }); }
  for (const o of F.enemies) if (o !== e && o.hp > 0 && !o.boss && !(o.born > 0) && !q.hits.includes(o) && contains(s, o)) { q.hits.push(o); hit(F, o, 3 * N, 'physical', 0, { secondary: true, from: e }); if (o.hp > 0) o.stun = Math.max(o.stun, .4); }
  if (gone < step - 1e-6 || q.left <= 1e-6 && q.short > .2) { emit(F, 'bonk', e, { shape: { ...s } }); halt(F, e, WALL); } else if (q.left <= 1e-6) halt(F, e);
}
// The Blister goes off. By itself: you and everybody round it. Felled before: only its friends.
function pop(F, e, s) {
  mind(e).spent = true; lands(F, e, s); emit(F, 'burst', e, { range: s.range, element: 'fire', power: 1, from: e });
  blast(F, e, s); halt(F, e, 0); if (!(e.hp > 0)) return;
  e.hp = 0; emit(F, 'death', e, { from: e, element: 'fire', yaw: e.yaw, force: 1, burst: true }); fell(F, e);
}
function blast(F, e, s) { for (const o of [...F.enemies]) if (o !== e && o.hp > 0 && !(o.born > 0) && contains(s, o)) hit(F, o, 6 * N, 'fire', 0, { secondary: true, from: e }); }
// The Gravelamp calls fallen imps back with one blow of life. When it falls they fall.
const graves = (F, e) => (F.horde.graves || []).filter(g => F.t - g.t > .8 && F.t - g.t < GRAVES && dist(g, e) < 7);
function raise(F, e, q) {
  const l = (q.to || []).filter(g => F.horde.graves.includes(g)); if (!l.length) return;
  F.horde.graves = F.horde.graves.filter(g => !l.includes(g)); const n = F.enemies.length, got = F.horde.call('wickimp', l.map(g => ({ x: g.x, z: g.z })), e);
  for (const o of Array.isArray(got) ? got : F.enemies.slice(n)) o.by = e.id;
  emit(F, 'raise', e, { list: l.map(g => ({ x: g.x, z: g.z })) });
}

// ---- it falls. Once, called by the rules in that step.
export function fall(F, e) {
  const m = mind(e); halt(F, e, 0); sweep(F, e);
  if (e.species === 'wickimp' && !e.by && !e.half) { const l = F.horde.graves ||= []; l.push({ x: e.x, y: e.y, z: e.z, t: F.t }); if (l.length > 12) l.shift(); }
  if (e.species === 'wickblister' && !m.spent) {
    m.spent = true;
    field(F, disc(e, 2.4), 'fire', 0, .3, s => { emit(F, 'burst', s, { range: s.range, element: 'fire', power: .6, from: e }); blast(F, e, s); });
  }
  if (e.species === 'wicktwin' && !m.spent) { m.spent = true; split(F, e); }
  if (e.species === 'wicklamp') for (const o of [...F.enemies]) if (o.hp > 0 && o.by === e.id) hit(F, o, 9 * N, 'shadow', 0, { secondary: true, from: e });
}
// The Twincast tears in two: small ones that stand dazed for a moment. Fire closes the wound, then nothing gets up.
function split(F, e) {
  const last = F.events.find(v => v.type === 'death' && v.to === e); if (e.burn > 0 || last?.element === 'fire' || F.enemies.some(o => o.boss && !(o.hp > 0))) { emit(F, 'seared', e, {}); return; }
  const l = [-1, 1].map(k => { const n = trace(F, e, turn(e.yaw + k * 1.5708), .75); return { x: n.x, z: n.z }; }), n = F.enemies.length; F.horde.call('wickimp', l, e);
  const got = F.enemies.slice(n); for (const o of got) { o.half = true; o.max = o.hp = Math.max(1, Math.round(e.max * HALF.life)); o.stun = HALF.daze + (o.born || 0); o.yaw = e.yaw; }
  if (got.length) emit(F, 'split', e, { list: got.map(o => ({ x: o.x, z: o.z })) });
}
