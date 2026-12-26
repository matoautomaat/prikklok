// The giants of the dark mountain in three acts: the blows they only have since then. What was always theirs stays in rt_joints.js, the numbers of each blow in
// rt_threats.js, their order in rt_kits.js, the floor that stays and the changed arena in rt_peril.js (ACTS).
// Every blow here is a set: it lays all its marks itself, each with its own moment (at); one that comes later shows itself (wait) SIGN before it lands.
// KRAKEL, roof tiles with a hundred legs
//   rows     from act 2: the tiles over your head come down in rows, every other row at once, and then the rows between. Stand between them, and change over
//   reel     act 3: it swings its whole body round, a quarter at a time, always on in the same direction, and begins where you stand. Go against it: where it has been it is safe
//   cavein   its great blow: the roof comes down everywhere but under three beams; then the beams break, and only what lies under them is hit. In, and out again
//   loose    the changed arena of act 3: the roof is loose. Every few seconds a tile comes down where you stand now, and its shards lie there for a moment
// Part of what the service plays again: no clock, no chance of its own but F.rand.
import { Math } from './rt_exact.js';
import { clamp, cone, disc, lane, spot, turn } from './rt_space.js';

export const SIGN = 1;
export const ROWS = { wide: 2, long: 15, every: .95, times: 3 }; // metres; seconds between two times
export const REEL = { range: 9, every: .75 };
export const CAVE = { range: 26, beams: 13, again: 1.35 }; // seconds until the beams come down
export const GAP = { cavein: .84 }; // how wide a free slice is, radians: rt_peril.js takes them from here

const TAU = Math.PI * 2, mark = (shape, at, more) => ({ ...shape, at, ...more });
const later = (shape, at, more) => ({ ...shape, range: 0, full: shape, at, wait: Math.max(0, at - SIGN), ...more });
const put = (i, shape, at, more) => (i ? later(shape, at, more) : mark(shape, at, more));

// KRAKEL. first: which rows come first, the one you stand in or the ones beside it
function rows(e, yaw, first, at) {
  const l = []; for (let n = 0; n < ROWS.times; n++) for (const k of (n % 2 ? -first : first) > 0 ? [-2, 0, 2] : [-1, 1]) l.push(put(n, lane(spot(e, yaw + Math.PI / 2, k * ROWS.wide), yaw, ROWS.long, ROWS.wide - .1), at + n * ROWS.every)); return l;
}
const reel = (e, yaw, first, at) => [0, 1, 2, 3].map(i => put(i, cone(e, turn(yaw + first * i * TAU / 4), REEL.range, TAU / 4 + .04), at + i * REEL.every, { low: true }));
const cavein = (e, g, at) => [mark(disc(e, CAVE.range), at, { gap: g, move: 'burst' }), ...Array.from({ length: g.n }, (_, i) => later(cone(e, turn(g.yaw + i * TAU / g.n), CAVE.beams, g.angle + .1), at + CAVE.again))];

// What a friend who looks on has to know to lay the same marks: echo/mates_wild.js.
export function marksOf(id, o) {
  const at = o.duration, l = id === 'rows' ? rows(o, o.yaw, o.first, at) : id === 'reel' ? reel(o, o.yaw, o.first, at) : id === 'cavein' ? cavein(o, { yaw: o.yaw, angle: GAP[id], n: 3 }, at) : null;
  return l && l.map(s => ({ ...s, ...s.full, full: null }));
}

const side = F => F.rand() < .5 ? 1 : -1, ringed = (e, q) => { q.ring = { x: e.x, y: e.y, z: e.z, gap: q.gap.yaw }; };
export const MOUNT = {
  krakel: {
    lay(F, e, q) {
      if (q.id === 'rows') { q.first = side(F); return rows(e, q.yaw, q.first, q.duration); }
      if (q.id === 'reel') { q.first = side(F); return reel(e, q.yaw, q.first, q.duration); }
      if (q.id === 'cavein') { ringed(e, q); return cavein(e, q.gap, q.duration); }
      return null;
    },
    // It turns with its own body: the way it looks is the quarter that comes now.
    step(e, dt) { const q = e.cue; if (q?.id !== 'reel') return; const s = q.marks.find(m => !m.done); if (s) e.yaw = turn(e.yaw + clamp(turn((s.full || s).yaw - e.yaw), -7 * dt, 7 * dt)); },
    track() {},
  },
};
export const mount = e => MOUNT[e?.boss];
