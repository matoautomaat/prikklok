// 59 Iron Courier: you whistle, an old delivery van races in, stands up as a machine and fights beside you for a while with its cannon.
// Numbers: echo/rules/spells_more.js. No picture, no clock, chance only from the fight; the service plays it again.
//   It has no life, nothing can hit it and no animal looks at it: it stands in no list of the fight, only in F.hero.courier.
//   Ticks from the cast: in .. post the van drives right over the one you fight (everyone in its lane is hit once, as it reaches him), post .. up it changes, up the first heavy step, roar .. free it roars.
//   Then by itself: it keeps its distance beside you, one shell every `every` ticks, a stomp for who stands at its feet, three shells to end with, and it leaves.
//   What it tells (`spell`): start (at: where it stops), pulse = it fires (n, targets, flies: seconds, from: where it stands), land = a shell bursts there, peak = it stamps, roars or runs someone over (what), end = it folds and drives off.
import { Math } from './rt_exact.js';
import { broad } from './rt_broad.js';
import { DT, clamp, disc, dist, emit, spot, trace, turn, yawTo, soil } from './rt_space.js';

const even = v => (Math.round(v * 65536) || 0) / 65536, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const alive = e => !!e && e.hp > 0 && !e.peaceful;
const NEAR = 5.2, WIDE = 1.9, FAR = 15, SPEED = 2.8, STUCK = 50, SIDES = [1.95, -1.95, 1.6, -1.6, 2.35, -2.35, 1.2, -1.2], GIANT = [1.45, -1.45, 1.15, -1.15, 1.8, -1.8, .8, -.8];
const tell = (F, m, stage, more = {}) => emit(F, 'spell', more.to || m.p, { skill: 59, rank: m.rank, stage, element: 'physical', yaw: m.p.yaw, targets: [], at: { x: m.p.x, y: m.p.y, z: m.p.z }, ...more });
const ground = (F, x, z, y) => { const f = F.floor(x, z, y); return Number.isFinite(f) && Math.abs(f - y) < 2 ? f : y; };

const BESIDE = [.95, -.95, 1.3, -1.3, 1.75, -1.75, 2.4, -2.4], BEHIND = [1.75, -1.75, 2.1, -2.1, 1.4, -1.4, 2.5, -2.5, .95, -.95]; // before a giant: on your far side from it, or its body hangs before the change
// Where it stops and which way it comes: beside you, on the side with the most room; right through the one you fight, a giant too, and round to its place.
const CLOSE = 2.5; // its middle never comes nearer to you than this
export function road(F, yaw) {
  const p = F.player, y = soil(F), big = F.enemies.some(e => alive(e) && e.boss); let post = null, side = 1, most = -1;
  for (const o of big ? BEHIND : BESIDE) { const q = trace(F, p, yaw + o, 3.9, y), room = dist(p, q); if (room > most + .3) { most = room; post = q; side = o > 0 ? 1 : -1; } if (room > 3.6) break; }
  const e = alive(F.target) ? F.target : F.enemies.filter(alive).sort((a, b) => dist(p, a) - dist(p, b))[0], c = spot(p, e ? yawTo(p, e) : yaw, clamp(e ? dist(p, e) : 4, CLOSE, 8));
  const from = trace(F, { x: c.x, y: ground(F, c.x, c.z, y), z: c.z }, yaw - side * 1.3, 13), mid = { x: 2 * c.x - (from.x + post.x) / 2, z: 2 * c.z - (from.z + post.z) / 2 };
  return { from, mid, post, side, prey: e || null, face: big ? turn(yaw) : yawTo(post, e || spot(p, yaw, 5)), big }; // before a giant it looks the way you look: so you see its face past the giant; after the roar it turns to it
}
export function along(r, k) { // k 0..1 of the drive: fast in, and it brakes
  const u = 1 - (1 - k) * (1 - k), v = 1 - u, x = v * v * r.from.x + 2 * v * u * r.mid.x + u * u * r.post.x, z = v * v * r.from.z + 2 * v * u * r.mid.z + u * u * r.post.z;
  const way = Math.atan2(v * (r.mid.x - r.from.x) + u * (r.post.x - r.mid.x), v * (r.mid.z - r.from.z) + u * (r.post.z - r.mid.z));
  return { x, z, way, yaw: way + turn(r.face - way) * ease((k - .5) / .5) }; // its back swings out: a drift
}
// Its lane is the van you see: half its width and what the other one is wide; a little before its bumper and behind it.
const LANE = { half: .95, long: 1.7, body: .5, steer: .2 };
export function under(p, way, e, size = 1) { const x = e.x - p.x, z = e.z - p.z, s = Math.sin(way), c = Math.cos(way), r = e.boss ? broad(e) : LANE.body; return Math.abs(x * c - z * s) < LANE.half * size + r && Math.abs(x * s + z * c) < LANE.long * size + r; }
function drive(F, m, a, n, s, T) {
  const r = m.road, k = clamp((n - s.in) / (s.post - s.in), 0, 1), e = r.prey;
  if (k < .3 && alive(e) && !m.met.has(e)) { // it steers after the one it is coming for, until just before it is there
    const c = spot(F.player, yawTo(F.player, e), clamp(dist(F.player, e), CLOSE, 8)), x = 2 * c.x - (r.from.x + r.post.x) / 2 - r.mid.x, z = 2 * c.z - (r.from.z + r.post.z) / 2 - r.mid.z, far = Math.hypot(x, z), u = far > LANE.steer ? LANE.steer / far : 1; r.mid.x = even(r.mid.x + x * u); r.mid.z = even(r.mid.z + z * u);
  }
  const q = along(r, k), p = m.p; p.y = ground(F, q.x, q.z, p.y); p.x = even(q.x); p.z = even(q.z); p.yaw = even(q.yaw);
  if (n <= s.in || k >= 1) return;
  for (const e of T.foesOf(F)) if (!m.met.has(e) && Math.abs(e.y - p.y) < 2.5 && under(p, q.way, e, r.big ? 1.3 : 1)) {
    m.met.add(e); const off = turn(yawTo(p, e) - q.way) >= 0 ? 1 : -1, from = { x: p.x, y: p.y, z: p.z };
    tell(F, m, 'peak', { what: 'bump', targets: [e.id], to: { x: e.x, y: e.y, z: e.z }, at: { x: e.x, y: e.y, z: e.z }, yaw: q.way });
    if (!e.boss) T.send(F, e, 59, q.way + off * .9, 2.8, { down: .9, high: .9 }); T.blow(F, e, 59, s.rush * (e === r.prey ? 1 : s.others), { from, heavy: true });
    if (e.boss && alive(e) && !e.broken && !(e.bared > 0)) e.stagger = Math.min(98, Math.max(e.stagger, e.stagger + s.jolt)); // a giant stays where it is, but it feels it
  }
}

const away = e => NEAR + (e.boss ? WIDE : 0);
function place(F, m, e) { // on the side where it stood up (seen from the animal that is the other sign): to the side and a little past the animal, seen from you: never on the line between you, never at your back where the lens hangs
  const you = yawTo(e, F.player), y = ground(F, e.x, e.z, e.y); let best = null, most = -1;
  for (const k of e.boss ? GIANT : SIDES) { const q = trace(F, e, you - k * m.side, away(e), y), room = dist(q, e); if (dist(q, F.player) < 2.6) continue; if (room > most + .6) { most = room; best = { ...q, k }; } if (room > away(e) - .5) break; }
  return best;
}
function walk(F, m) {
  const p = m.p, e = m.foe; p.go = 0;
  if (e) { const g = m.goal; if (!g || g.e !== e || Math.hypot(g.ex - e.x, g.ez - e.z) > 2.2 || dist(g, F.player) < 2.2 || !m.on && dist(p, F.player) < 9 && Math.abs(turn(yawTo(F.player, p) - yawTo(F.player, e))) > 1.25 /* you went round: it stands at your back now */) { const q = place(F, m, e); m.goal = q && { ...q, e, ex: e.x, ez: e.z }; } } else if (!m.goal || dist(m.goal, F.player) > 7) m.goal = { ...trace(F, F.player, F.player.yaw + 1.5 * m.side, 3.6, F.hero.land ?? F.player.y), ex: 1e9, ez: 1e9 };
  const goal = m.goal; if (e) p.yaw = even(p.yaw + clamp(turn(yawTo(p, e) - p.yaw), -.05, .05)); if (!goal) return;
  const left = dist(p, goal); if (left < (m.on ? .15 : .9)) { m.on = false; m.stuck = 0; return; } m.on = true;
  let to = yawTo(p, goal); const me = F.player, gap = dist(p, me), ahead = turn(yawTo(p, me) - to); if (gap < 2.4 && Math.abs(ahead) < 1.4) to = yawTo(p, me) + (ahead > 0 ? -1 : 1) * 1.5; // round you, never through you
  const q = trace(F, p, to, Math.min(left, SPEED * DT)), went = dist(p, q); p.x = even(q.x); p.z = even(q.z); p.y = q.y; p.go = 1; p.way = to; if (!e) p.yaw = even(p.yaw + clamp(turn(to - p.yaw), -.05, .05));
  m.stuck = went < SPEED * DT * .3 ? m.stuck + 1 : 0; if (m.stuck > STUCK) { m.stuck = 0; m.goal = { ...p, e, ex: e?.x ?? 1e9, ez: e?.z ?? 1e9 }; m.on = false; } // a wall: it shoots from here
}
function fire(F, m, n, spread = 0, late = 0) {
  const e = m.foe, far = dist(m.p, e), flies = Math.round(20 + Math.min(far, 14) * 1.8) + late; m.shells.push({ e, x: e.x, y: e.y, z: e.z, off: spread, left: flies, n });
  tell(F, m, 'pulse', { targets: [e.id], n, flies: flies * DT, off: spread, to: { ...m.p }, aim: { x: e.x + spread, y: e.y, z: e.z } });
}
function burst(F, m, q, T) {
  const at = { x: q.x + q.off, y: q.y, z: q.z }; at.y = ground(F, at.x, at.z, at.y); if (!F.visible({ x: q.x, y: q.y, z: q.z }, at)) { at.x = q.x; at.z = q.z; }
  const list = T.within(F, disc(at, m.s.blast), m.s.targets, q.e); tell(F, m, 'land', { targets: list.map(e => e.id), to: at, at, n: q.n });
  for (const e of list) { const d = dist(at, e); T.send(F, e, 59, d > .1 ? yawTo(at, e) : m.p.yaw, .55); T.blow(F, e, 59, m.s.power, { from: at, heavy: q.n < 0 }); }
}
function always(F, T) {
  const m = F.hero.courier; if (!m || F.result) return; const s = m.s, p = m.p;
  for (const q of m.shells) { if (alive(q.e)) { q.x = q.e.x; q.y = q.e.y; q.z = q.e.z; } if (--q.left <= 0) burst(F, m, q, T); } if (m.shells.some(q => q.left <= 0)) m.shells = m.shells.filter(q => q.left > 0);
  if (m.n < s.free) { // the scene, also when you were set free too early
    m.n++; if (m.n <= s.post) drive(F, m, null, m.n, s, T);
    if (m.n === s.up) tell(F, m, 'peak', { what: 'step' });
    if (m.n === s.roar + 8) { const list = T.within(F, disc(p, s.loud), 9); tell(F, m, 'peak', { what: 'roar', targets: list.map(e => e.id) }); for (const e of list) { T.hold(e, .8); T.blow(F, e, 59, s.shout, { from: p, secondary: true, stagger: 24 }); } }
    return;
  }
  if (m.gone) { if (!m.shells.length) F.hero.courier = null; return; }
  m.left--; m.foe = alive(F.target) && dist(F.target, F.player) < FAR ? F.target : T.foesOf(F).filter(e => dist(p, e) < FAR).sort((a, b) => dist(p, a) - dist(p, b))[0] || null;
  if (m.stomp) { if (++m.stomp === s.stamp) { m.stomp = 0; m.next = Math.max(m.next, 40); const list = T.within(F, disc(p, s.feet), 6); tell(F, m, 'peak', { what: 'stomp', targets: list.map(e => e.id) }); for (const e of list) { T.send(F, e, 59, yawTo(p, e), 1.6, { down: .7, high: .4 }); T.blow(F, e, 59, s.tread, { from: p, heavy: true }); } } return; }
  if (m.next > 0) m.next--; if (m.rest > 0) m.rest--; if (m.still > 0) m.still--; else walk(F, m);
  if (m.last) { if (--m.last === 0) { m.gone = true; tell(F, m, 'end'); } return; }
  if (m.left <= 0) { // the last shot: three at once, then it goes
    m.still = 90; if (m.foe && F.visible(p, m.foe) && dist(p, m.foe) < FAR) { p.yaw = even(yawTo(p, m.foe)); for (const [i, o] of [0, 1.1, -1.1].entries()) fire(F, m, -1 - i, o, i * 5); m.last = 62; } else m.last = 2; return;
  }
  if (!m.foe) return;
  if (!m.rest && T.foesOf(F).some(e => dist(p, e) < s.feet - .4 + (e.boss ? .9 : 0) && Math.abs(e.y - p.y) < 2)) { m.stomp = 1; m.rest = s.again; tell(F, m, 'pulse', { what: 'lift', n: 0 }); return; }
  if (!m.next && m.left > 30 && dist(p, m.foe) < FAR && F.visible(p, m.foe) && Math.abs(turn(yawTo(p, m.foe) - p.yaw)) < .5) { m.next = s.every; m.still = 34; fire(F, m, ++m.shots); }
}

export default { id: 59, stays: true, always, step(F, a, n, s, T) {
  const h = F.hero, p = F.player;
  if (n === s.wind) {
    T.works(F, a); const r = road(F, a.yaw), q = along(r, 0);
    h.courier = { rank: a.rank, s, n, road: r, side: r.side, met: new Set(), left: s.lasts, next: 24, rest: 0, still: 0, stomp: 0, last: 0, shots: 0, shells: [], goal: null, on: false, stuck: 0, foe: null, gone: false, p: { x: even(r.from.x), y: r.from.y, z: even(r.from.z), yaw: even(q.yaw), go: 0, way: 0 } };
    tell(F, h.courier, 'start', { to: { x: r.post.x, y: r.post.y, z: r.post.z }, at: { x: r.post.x, y: r.post.y, z: r.post.z }, yaw: r.face, time: s.free * DT, lasts: s.lasts * DT });
  }
  if (a.paid && n < s.free) h.safe = Math.max(h.safe, 2 * DT);
  if (n < s.free) { p.vx = p.vz = 0; a.pace = 0; } else { a.pace = .6; if (h.pending) return T.done(F, a); }
} };
