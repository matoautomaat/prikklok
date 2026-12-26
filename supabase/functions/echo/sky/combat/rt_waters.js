// The two giants of the water in three acts, Skerrok of Ebbstone Coast and Pearl Croaker of the Pearl Marsh: the blows they only have since then. What was always
// theirs stays in rt_skerrok.js and rt_croaker.js, the numbers of each blow in rt_threats.js, their order in rt_kits.js, the floor that stays and the changed arena in rt_peril.js.
// Every blow here is a set: it lays all its marks itself, each with its own moment (at); one that comes later shows itself (wait) SIGN before it lands.
// SKERROK
//   spouts      from act 2: five jets of water in a circle round you, and then one big one where you stood. Stay where you are, and then out between them
//   springtide  its great blow: the sea stands up all round but for three dry ways; the ways go one way, and come back. It walks to the middle of its shore first
//   surf        the changed shore of act 3: the sea takes one half of the sand, goes back, and takes the other half. The humps stay dry
// CROAKER
//   pearls      from act 2: five pearls fall like the five on a die, you are the middle one; then four fall in between. A step out, and back in
//   chorus      its great blow: two croaks with four quiet ways, the second time in between the first ones; the third is quiet only close to it
//   bubbles     the changed marsh of act 3: three bubbles swell up round its pool and burst over the ground, every time a little further round
// Part of what the service plays again: no clock, no chance of its own but F.rand.
import { Math } from './rt_exact.js';
import { DT, disc, dist, lane, spot, trace, turn, yawTo } from './rt_space.js';

export const SIGN = 1, STRIDE = 6, KEEPS = 11; // seconds; metres a second on its way to the middle; metres from the middle of its shore that Skerrok never leaves
export const SPOUT = { n: 5, out: 3.7, range: 1.55, mid: 3.5, every: 1.15 };
export const SPRING = { range: 26, times: 3, every: 1.45, turn: .5 };
export const PEARL = { out: 3.2, range: 2, every: .95 };
export const CHORUS = { range: 20, every: 1.5, near: 4.6 };
export const GAP = { springtide: .92, chorus: .82 }; // how wide a free slice is, radians: rt_peril.js takes them from here
const TAU = Math.PI * 2, put = (i, shape, at, more) => (i ? { ...shape, range: 0, full: shape, at, wait: Math.max(0, at - SIGN), ...more } : { ...shape, at, ...more });
const around = (o, yaw, n, far, range) => Array.from({ length: n }, (_, i) => disc({ ...spot(o, turn(yaw + i * TAU / n), far), y: o.y }, range));

const spouts = (o, yaw, at) => [...around(o, yaw, SPOUT.n, SPOUT.out, SPOUT.range).map(s => put(0, s, at)), put(1, disc(o, SPOUT.mid), at + SPOUT.every)];
const spring = (o, yaw, side, at) => Array.from({ length: SPRING.times }, (_, i) => put(i, disc(o, SPRING.range), at + i * SPRING.every, { ...(i ? { wait: at + (i - 1) * SPRING.every + .05 } : null), gap: { yaw: turn(yaw + (i === 1 ? side * SPRING.turn : 0)), angle: GAP.springtide, n: 3 }, move: 'burst' }));
const pearls = (o, yaw, at) => [disc(o, PEARL.range), ...around(o, yaw + TAU / 8, 4, PEARL.out * 1.35, PEARL.range)].map(s => put(0, s, at)).concat(around(o, yaw, 4, PEARL.out, PEARL.range).map(s => put(1, s, at + PEARL.every)));
const chorus = (o, yaw, side, at) => [...[0, 1].map(i => put(i, disc(o, CHORUS.range), at + i * CHORUS.every, { ...(i ? { wait: at + .05 } : null), gap: { yaw: turn(yaw + i * side * TAU / 8), angle: GAP.chorus, n: 4 }, move: 'burst' })),
  put(1, { ...disc(o, CHORUS.range), kind: 'ring', inner: CHORUS.near }, at + 2 * CHORUS.every, { wait: at + CHORUS.every + .05 })];

// The same marks once more from a few numbers, for a friend who looks on (echo/mates_wild.js).
export function marksOf(id, o) {
  const at = o.duration, l = id === 'spouts' ? spouts(o, o.yaw, at) : id === 'springtide' ? spring(o, o.yaw, o.first, at) : id === 'pearls' ? pearls(o, o.yaw, at) : id === 'chorus' ? chorus(o, o.yaw, o.first, at) : null;
  return l && l.map(s => ({ ...s, ...s.full, full: null }));
}
const under = (F, e, q) => { const p = F.player, g = F.floor(p.x, p.z, p.y), o = { x: p.x, y: Number.isFinite(g) ? g : e.y, z: p.z }; q.ring = { ...o, gap: q.yaw }; return o; };
// A great blow from the middle of its place: the free ways are counted from there.
const middle = (F, e, q) => { const h = { x: e.home.x, y: e.home.y, z: e.home.z }; q.gap = { ...q.gap, yaw: turn(q.gap.yaw - yawTo(e, F.player) + yawTo(h, F.player)) }; q.first = q.side; q.ring = { ...h, gap: q.gap.yaw }; return h; };
export function lay(F, e, q) {
  if (q.id === 'spouts') return spouts(under(F, e, q), q.yaw, q.duration);
  if (q.id === 'pearls') return pearls(under(F, e, q), q.yaw, q.duration);
  if (q.id === 'springtide') return spring(middle(F, e, q), q.gap.yaw, q.first, q.duration);
  if (q.id === 'chorus') return chorus(middle(F, e, q), q.gap.yaw, q.first, q.duration);
  return null;
}
// While it draws breath for its great blow it goes to the middle.
export function home(F, e) {
  const q = e.cue; if (!q && e.boss === 'skerrok' && !(e.stun > 0) && !(F.hero.action?.skill > 0)) { /* not while it is stunned or in somebody's spell: it would push you along */ const d = dist(e, e.home); if (d > KEEPS) { const k = Math.max(KEEPS, d - STRIDE * DT) / d; e.x = e.home.x + (e.x - e.home.x) * k; e.z = e.home.z + (e.z - e.home.z) * k; } }
  if (q?.id !== 'springtide' && q?.id !== 'chorus' || q.t >= q.duration) return; const d = dist(e, e.home); if (d > .05) Object.assign(e, trace(F, e, yawTo(e, e.home), Math.min(d, STRIDE * DT)));
}
// How far Skerrok may slide on this line before it leaves its shore.
const way = (e, yaw, range) => { let n = 1; while (n < range && dist(spot(e, yaw, n + .5), e.home) <= KEEPS) n += .5; return Math.min(n, range); };
export const shore = { lay, track() {}, way };
