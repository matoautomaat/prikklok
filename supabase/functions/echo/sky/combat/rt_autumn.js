// The two giants of Bellwater Reach in three acts: the blows that Bellhart and Maple Plough only have since then. What was always theirs stays in rt_bellhart.js and
// rt_plough.js, the numbers of each blow in rt_threats.js, their order in rt_kits.js, the floor that stays and the changed arena in rt_peril.js (ACTS).
// Every blow here is a set: it lays all its marks itself, each with its own moment (at); one that comes later shows itself (wait) SIGN before it lands.
//   peal     Bellhart, from act 2: the sound of its bells rolls over the floor in three bands, outwards or back to it. Where it has rung it is safe: step after it.
//            A bell you have struck off is silent, and there is one band less
//   knell    Bellhart, its great blow: everything rings but for three slices, and rings once more, with the free slices half a turn further: one step on
//   acre     Maple Plough, from act 2: it draws three furrows at once, there and back and there again, and runs them one after another. Stand between the lines
//   harvest  Maple Plough, its great blow: roots come up all round it, first near, then far. Four paths stay free; who is far enough out can wait there and step in
// The changed arena of act 3:
//   swing    the other bell hangs over the shelf and swings to and fro along one line, always in the same time. Strike it off (rt_bellhart.js) and it is still for as long
//   field    two furrows lie open across the grove, and every few seconds they close and two others open the other way round
// Part of what the service plays again: no clock, no chance of its own but F.rand.
import { Math } from './rt_exact.js';
import { DT, clamp, disc, dist, lane, spot, trace, turn, yawTo } from './rt_space.js';

export const SIGN = 1;
export const PEAL = { edge: [0, 3.5, 6.7, 9.9], every: .95 }; // metres; seconds between two bands
export const KNELL = { range: 26, again: 1.75 }; // seconds until it rings once more
export const ACRE = { long: [5, 7, 9], wide: 2.3, back: .62, every: 1.15, run: .24 }; // metres; how far the way back turns off the way there, radians; seconds between two lines; half the time of one run
export const HARVEST = { near: 7, far: 26, later: 1.25 };

const mark = (shape, at, more) => ({ ...shape, at, ...more });
const later = (shape, at, more) => ({ ...shape, range: 0, full: shape, at, wait: Math.max(0, at - SIGN), ...more });
const TAU = Math.PI * 2;

const bands = (e, n, first, at) => {
  const l = []; for (let i = 0; i < n; i++) l.push({ ...disc(e, PEAL.edge[i + 1]), kind: i ? 'ring' : 'disc', inner: PEAL.edge[i] });
  if (first < 0) l.reverse(); return l.map((s, i) => (i ? later(s, at + i * PEAL.every, { low: true }) : mark(s, at, { low: true })));
};
const twice = (e, g, at) => [mark(disc(e, KNELL.range), at, { gap: g, move: 'burst' }), later({ ...disc(e, KNELL.range), gap: { ...g, yaw: turn(g.yaw + TAU / g.n / 2) } }, at + KNELL.again, { move: 'burst', gap: { ...g, yaw: turn(g.yaw + TAU / g.n / 2) } })];
const reaped = (e, g, at) => [mark(disc(e, HARVEST.near), at, { gap: g, move: 'burst' }), later({ ...disc(e, HARVEST.far), kind: 'ring', inner: HARVEST.near, gap: g }, at + HARVEST.later, { move: 'burst', gap: g })];
// Three lines like a Z. k: which of the three lengths (1 .. 3), first: to which side it turns.
function zed(e, yaw, first, k) {
  const n = ACRE.long[k - 1], a = { x: e.x, y: e.y, z: e.z }, b = spot(a, yaw, n), back = turn(yaw + first * (Math.PI - ACRE.back)), c = spot(b, back, n);
  return [lane(a, yaw, n, ACRE.wide), lane(b, back, n, ACRE.wide), lane(c, yaw, n, ACRE.wide)];
}
const lines = (l, at) => l.map((s, i) => (i ? later(s, at + i * ACRE.every) : mark(s, at)));
// The longest one that stays on its own ground and meets no wood, towards you or a little beside you.
function plan(F, e, yaw, keeps) {
  const side = F.rand() < .5 ? 1 : -1;
  for (let k = 3; k > 0; k--) for (const off of [0, .3, -.3]) for (const first of [side, -side]) {
    const l = zed(e, yaw + off, first, k); if (l.every(s => { const q = spot(s, s.yaw, s.range); return dist(q, e.home) <= keeps && dist(trace(F, s, s.yaw, s.range), q) < .3; })) return { yaw: turn(yaw + off), first, k };
  }
  return null;
}

// What a friend who looks on has to know to lay the same marks: echo/mates_wild.js. phase: the bands of a peal, the length of an acre.
export function marksOf(id, o) {
  const at = o.duration, g = n => ({ yaw: o.yaw, angle: GAP[id], n }), l = id === 'peal' ? bands(o, o.phase, o.first, at) : id === 'acre' ? lines(zed(o, o.yaw, o.first, o.phase), at) : id === 'knell' ? twice(o, g(3), at) : id === 'harvest' ? reaped(o, g(4), at) : null;
  return l && l.map(s => ({ ...s, ...s.full, full: null }));
}
export const GAP = { knell: .92, harvest: .8 }; // how wide a free slice is, radians: rt_peril.js takes them from here

// Once a step: a mark whose sign begins gets its size.
export function shown(e) {
  const q = e.cue; if (!q?.set) return;
  for (const s of q.marks) { if (s.full && q.t + 1e-8 >= s.wait) { const f = s.full; s.full = null; Object.assign(s, f); } if (s.wait) s.progress = clamp((q.t - s.wait) / (s.at - s.wait), 0, 1); }
}
export const stag = {
  lay(F, e, q) {
    if (q.id === 'peal') { q.first = F.rand() < .5 ? 1 : -1; q.tell = Math.max(1, 3 - ['l', 'r'].filter(k => e.mute?.[k] > 0).length); return bands(e, q.tell, q.first, q.duration); }
    if (q.id === 'knell') { q.ring = { x: e.x, y: e.y, z: e.z, gap: q.gap.yaw }; return twice(e, q.gap, q.duration); }
    return null;
  },
  track() {}, // it stands: its bands are the same from the first moment on, also for a friend
};
export const sow = {
  lay(F, e, q) {
    if (q.id === 'acre') { const p = plan(F, e, q.yaw, this.keeps) || { yaw: yawTo(e, e.home), first: 1, k: 1 }; e.yaw = q.yaw = p.yaw; q.first = p.first; q.tell = p.k; q.from = null; return lines(zed(e, p.yaw, p.first, p.k), q.duration); }
    if (q.id === 'harvest') { q.ring = { x: e.x, y: e.y, z: e.z, gap: q.gap.yaw }; return reaped(e, q.gap, q.duration); }
    return null;
  },
  track() {},
  // It runs its three lines itself: every line hurts at the moment its shoulder comes past the middle of it.
  runs(F, e) {
    const q = e.cue; if (q?.id !== 'acre') return;
    for (const s of q.marks) {
      if (s.full) break; const u = (q.t - s.at + ACRE.run) / (2 * ACRE.run); if (u < 0) { if (q.t > q.duration) e.yaw = turn(e.yaw + clamp(turn(s.yaw - e.yaw), -9 * DT, 9 * DT)); break; } if (s.ran) continue;
      const to = spot(s, s.yaw, s.range * Math.min(1, u)), d = dist(e, to); if (d > .01) Object.assign(e, trace(F, e, yawTo(e, to), d)); e.yaw = s.yaw; if (u >= 1) s.ran = true; break;
    }
  },
};
