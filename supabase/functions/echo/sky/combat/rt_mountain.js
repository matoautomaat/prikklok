// The giants of the dark mountain in three acts: the blows they only have since then. What was always theirs stays in rt_joints.js, the numbers of each blow in
// rt_threats.js, their order in rt_kits.js, the floor that stays and the changed arena in rt_peril.js (ACTS).
// Every blow here is a set: it lays all its marks itself, each with its own moment (at); one that comes later shows itself (wait) SIGN before it lands.
// KRAKEL, roof tiles with a hundred legs
//   rows     from act 2: the tiles over your head come down in rows, every other row at once, and then the rows between. Stand between them, and change over
//   reel     act 3: it swings its whole body round, a quarter at a time, always on in the same direction, and begins where you stand. Go against it: where it has been it is safe
//   cavein   its great blow: the roof comes down everywhere but under three beams; then the beams break, and only what lies under them is hit. In, and out again
//   loose    the changed arena of act 3: the roof is loose. Every few seconds a tile comes down where you stand now, and its shards lie there for a moment
// DIEPBEK, a mouth behind a little lamp, on its island in the lake
//   lamp       in act 2: everything goes dark but for one round of light, and what stands in the dark is bitten. The light moves on, twice: go with it
//   gulp       from act 2: it draws the water in, and you with it. Get away from its mouth, and then out of the line in which it all comes back
//   maelstrom  its great blow: the lake turns over the island in three gusts, and the free ways turn on with it each time. Go along with the water
//   lake       the changed arena of act 3: the lake breathes. It comes up over the edge of the island, goes back, and comes up further
// HOLLE, an empty armour under a moon of its own
//   crosses    from act 2: two lines of light that cross where you stand; the cross turns an eighth, and another eighth. Stand between them, and step over
//   halves     from act 2: the moon over it lights one half of the hall, then the other, then the first again. Step across the line it stands on
//   eclipse    its great blow, three answers in a row: into a free way, then close to it, then away from it
//   seam       the changed hall of act 3: one line of light lies across the middle, every time turned on a little
// Part of what the service plays again: no clock, no chance of its own but F.rand.
import { Math } from './rt_exact.js';
import { clamp, cone, disc, dist, lane, spot, trace, turn, yawTo } from './rt_space.js';

export const SIGN = 1;
export const ROWS = { wide: 2, long: 15, every: .95, times: 3 }; // metres; seconds between two times
export const REEL = { range: 9, every: .75 };
export const CAVE = { range: 26, beams: 13, again: 1.35 }; // seconds until the beams come down
export const LAMP = { light: 2.3, dark: 10, step: 3.5, bend: 1.5, every: 1.2, from: 3.7 }; // metres of light, how far the dark reaches round it, from one to the next, how far its way bends each time, seconds; never nearer to its own middle than this
export const GULP = { range: 5.2, pull: 2.5, back: 1.15, far: 15, wide: 1.15 }; // metres; metres a second; seconds until it comes back
export const WHIRL = { range: 26, every: 1.2, turn: .62 }; // how far the free ways turn on, radians
export const HALL = 13; // metres from the middle of its hall
export const CROSS = { long: 18, wide: 1.7, every: .95 };
export const HALF = { range: 20, every: 1 };
export const DARK = { range: 26, near: 5.4, away: 6.8, every: 1.5 }; // closer than `near` it is safe the second time, further than `away` the third time
export const GAP = { cavein: .84, maelstrom: .9, eclipse: 1 }; // how wide a free slice is, radians: rt_peril.js takes them from here

const TAU = Math.PI * 2, mark = (shape, at, more) => ({ ...shape, at, ...more });
const later = (shape, at, more) => ({ ...shape, range: 0, full: shape, at, wait: Math.max(0, at - SIGN), ...more });
const put = (i, shape, at, more) => (i ? later(shape, at, more) : mark(shape, at, more));

// KRAKEL. first: which rows come first, the one you stand in or the ones beside it
function rows(e, yaw, first, at) {
  const l = []; for (let n = 0; n < ROWS.times; n++) for (const k of (n % 2 ? -first : first) > 0 ? [-2, 0, 2] : [-1, 1]) l.push(put(n, lane(spot(e, yaw + Math.PI / 2, k * ROWS.wide), yaw, ROWS.long, ROWS.wide - .1), at + n * ROWS.every)); return l;
}
const reel = (e, yaw, first, at) => [0, 1, 2, 3].map(i => put(i, cone(e, turn(yaw + first * i * TAU / 4), REEL.range, TAU / 4 + .04), at + i * REEL.every, { low: true }));
const cavein = (e, g, at) => [mark(disc(e, CAVE.range), at, { gap: g, move: 'burst' }), ...Array.from({ length: g.n }, (_, i) => later(cone(e, turn(g.yaw + i * TAU / g.n), CAVE.beams, g.angle + .1), at + CAVE.again))];


const BENDS = [LAMP.bend, .9, .4]; // which of them: what `tell` says, 1 to 3
// DIEPBEK. at: the first round of light. A ring: what is not lit
const lights = (o, yaw, first) => { const a = { x: o.x, y: o.y, z: o.z }, b = spot(a, yaw, LAMP.step); return [a, b, spot(b, turn(yaw + first), LAMP.step)]; };
const lamp = (o, yaw, first, at) => lights(o, yaw, first).map((q, i) => put(i, { ...disc(q, LAMP.dark), kind: 'ring', inner: LAMP.light }, at + i * LAMP.every));
const gulp = (e, yaw, at) => [mark(disc(e, GULP.range), at), later(cone(e, yaw, GULP.far, GULP.wide), at + GULP.back)];
const whirl = (e, g, first, at) => [0, 1, 2].map(i => { const gap = { ...g, yaw: turn(g.yaw + first * i * WHIRL.turn) }; return put(i, { ...disc(e, WHIRL.range), gap }, at + i * WHIRL.every, { move: 'burst', gap }); });
// Three rounds of light, on its own ground, none of them under it, and the first never further than you can walk before it bites.
// `first`: the way bends to the left or to the right, `tell`: how far. What does not fit at all costs points; the best one is taken.
function lit(F, e, y, keeps) {
  const p = F.player, w = F.rand() * TAU, side = F.rand() < .5 ? 1 : -1; let best = null, least = 99;
  for (const far of [2.6, 1.2, 4]) for (let i = 0; i < 8; i++) { const a = { ...spot(p, w + i * TAU / 8, far), y: e.home.y }, off = q => Math.max(0, dist(q, y) - keeps) + Math.max(0, LAMP.from - dist(q, e)) * 1.5, at = off(a); if (at >= least) continue;
    for (let k = 0; k < 8; k++) for (let b = 0; b < 3; b++) for (const s of [side, -side]) { const yaw = turn(w + k * TAU / 8 + .2), l = lights(a, yaw, s * BENDS[b]), bad = at + off(l[1]) + off(l[2]); if (bad < least - 1e-6) { least = bad; best = { ...a, yaw, first: s, tell: b + 1 }; if (bad < .05) return best; } } }
  return best;
}

// HOLLE. o: where the cross has its middle
const crosses = (o, yaw, first, at) => [0, 1, 2].flatMap(i => [0, 1].map(k => { const w = turn(yaw + first * i * TAU / 8 + k * TAU / 4); return put(i, lane(spot({ x: o.x, y: o.y, z: o.z }, w + TAU / 2, CROSS.long / 2), w, CROSS.long, CROSS.wide), at + i * CROSS.every); }));
const halves = (e, yaw, first, at) => [0, 1, 2].map(i => put(i, cone(e, turn(yaw + first * (i % 2 ? -1 : 1) * TAU / 4), HALF.range, TAU / 2), at + i * HALF.every));
const eclipse = (e, g, at) => [mark(disc(e, DARK.range), at, { gap: g, move: 'burst' }), later({ ...disc(e, DARK.range), kind: 'ring', inner: DARK.near }, at + DARK.every), later(disc(e, DARK.away), at + 2 * DARK.every)];

// What a friend who looks on has to know to lay the same marks: echo/mates_wild.js.
export function marksOf(id, o) {
  const at = o.duration, l = id === 'rows' ? rows(o, o.yaw, o.first, at) : id === 'reel' ? reel(o, o.yaw, o.first, at) : id === 'cavein' ? cavein(o, { yaw: o.yaw, angle: GAP[id], n: 3 }, at) : id === 'lamp' ? lamp(o, o.yaw, o.first * (BENDS[(o.phase || 1) - 1] || LAMP.bend), at) : id === 'gulp' ? gulp(o, o.yaw, at) : id === 'maelstrom' ? whirl(o, { yaw: o.yaw, angle: GAP[id], n: 3 }, o.first, at) : id === 'crosses' ? crosses(o, o.yaw, o.first, at) : id === 'halves' ? halves(o, o.yaw, o.first, at) : id === 'eclipse' ? eclipse(o, { yaw: o.yaw, angle: GAP[id], n: 3 }, at) : null;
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
  diepbek: {
    lay(F, e, q) {
      if (q.id === 'lamp') { const y = e.yard || e.home, l = lit(F, e, y, 6.2); q.first = l.first; q.tell = l.tell; q.ring = { x: l.x, y: l.y, z: l.z, gap: l.yaw }; return lamp(l, l.yaw, l.first * BENDS[l.tell - 1], q.duration); }
      if (q.id === 'gulp') return gulp(e, q.yaw, q.duration);
      if (q.id === 'maelstrom') { ringed(e, q); q.first = q.side; return whirl(e, q.gap, q.first, q.duration); }
      return null;
    },
    // What it draws in takes you along, for as long as you only walk: who rolls, leaps or flies is out of it. Never closer than its own body.
    step(e, dt, F) {
      const q = e.cue, p = F.player, h = F.hero; if (q?.id !== 'gulp' || q.t < .35 || q.t >= q.duration || !h.hp || h.dodge || h.flight || h.hidden || h.hover || !p.ground || Math.abs(p.y - e.y) > 2) return;
      const d = dist(e, p); if (d < 2.6 || d > GULP.range + 2.5) return; const to = trace(F, p, yawTo(p, e), Math.min(d - 2.6, GULP.pull * dt)); p.x = to.x; p.z = to.z; p.y = to.y;
    },
    track() {},
  },
  holle: {
    lay(F, e, q) {
      if (q.id === 'crosses') { const p = F.player, yaw = turn(q.yaw + (F.rand() - .5) * .5); q.first = side(F); q.ring = { x: p.x, y: e.y, z: p.z, gap: yaw }; return crosses(q.ring, yaw, q.first, q.duration); }
      if (q.id === 'halves') { q.first = turn(yawTo(e, F.player) - q.yaw) < 0 ? -1 : 1; return halves(e, q.yaw, q.first, q.duration); }
      if (q.id === 'eclipse') { ringed(e, q); return eclipse(e, q.gap, q.duration); }
      return null;
    },
    // It never comes nearer to the way out than this: who leaps over it there would land outside.
    step(e) { const y = e.yard; if (!y) return; const d = dist(e, y); if (d > HALL) { e.x = y.x + (e.x - y.x) * HALL / d; e.z = y.z + (e.z - y.z) * HALL / d; } },
    track() {},
  },
};
export const mount = e => MOUNT[e?.boss];
