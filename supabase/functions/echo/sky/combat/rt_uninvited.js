// The Uninvited, the giant of the Hundred-Year Night: grey thread and thorn, two needles for arms, once an old lady nobody gave a chair. What is only true of her.
// Her numbers stand in rt_threats.js, her order in rt_kits.js, the arena of act 3 and when the great blow comes in rt_peril.js (ACTS.uninvited), her body in view_giant_uninvited.js.
//   prick    one needle, straight ahead, along a line that stands still early
//   hem      the other needle, low over her front: get behind her
//   weave    walls of thread stand up out of the floor, first right under you. They stay for a while and scratch who walks through:
//            go round them, or cut them: two blows of any weapon and a wall is gone. A wall she walks through herself falls too
//   dial     from act 2: three stopped clocks on the floor. They go off slowly, one after another, the first under you: step out of it, and back in when it is over
//   hours    from act 2: two hands of a clock, with her in the middle. They tick on, always the same way round: walk against them
//   tacks    act 3: needles in rows like a fan, and then the rows between them
//   briars   act 3: thorns come up under you, and then in a ring round that place: get out, and in again
//   unravel  her great blow. The free ways turn on once, and then everything comes loose: only close to the empty chair in the middle nothing reaches you
//   briar    the changed arena of act 3: three beds of thorns grow round the chair, wither, and grow somewhere else
// Nothing of hers ever holds, stuns or slows you. Every mark has its own moment (at); one that comes later shows itself (wait) at least SIGN before it lands.
// Part of what the service plays again: no clock, no chance of its own but F.rand.   events: cut { shape, left } a wall was struck; left 0: it falls
import { Math } from './rt_exact.js';
import { DT, clamp, disc, dist, emit, lane, spot, turn, yawTo } from './rt_space.js';

export const ID = 'uninvited', SIGN = 1, KEEPS = 11.5;
export const WEAVE = { long: 9, wide: 1.1, apart: 3.4, every: .35, stay: 7, power: 8, cuts: 2, most: 6 }; // stay: seconds a wall stands; power: what walking through costs; most: walls at once
export const DIAL = { range: 3.1, apart: 4.4, bend: 1.9, every: 1.15 };
export const HOURS = { long: 13, short: 7, wide: 1.8, between: 2.1, tick: .5, every: .85, times: 4 };
export const TACKS = { long: 14, wide: 1, step: .54, every: .8, times: 3 };
export const BRIARS = { near: 2.3, far: 6, every: 1.15 };
export const UNRAVEL = { range: 26, n: 3, every: 1.5, turn: .5, last: 2.3, chair: 3.7 }; // chair: so close to the chair it is safe the last time
export const GAP = { unravel: .96 }; // how wide a free slice is, radians: rt_peril.js takes it from here
const TAU = Math.PI * 2, at3 = o => ({ x: o.x, y: o.y, z: o.z }), mark = (shape, at, more) => ({ ...shape, at, ...more });
const later = (shape, at, more) => ({ ...shape, range: 0, full: shape, at, wait: Math.max(0, at - SIGN), ...more }), put = (i, ...a) => (i ? later(...a) : mark(...a));
const ring = (at, inner, range) => ({ ...disc(at, range), kind: 'ring', inner }), across = (o, yaw, long, wide) => lane(spot(at3(o), yaw + TAU / 2, long / 2), yaw, long, wide);

// o: the place where you stood, yaw: from her to you, first: to which side. The first wall lies across that line, the second along it beside you, the third behind you
function weave(o, yaw, first, n, at) {
  const L = [across(o, turn(yaw + TAU / 4), WEAVE.long, WEAVE.wide), across(spot(at3(o), turn(yaw + first * TAU / 4), WEAVE.apart), turn(yaw + first * .35), WEAVE.long, WEAVE.wide), across(spot(at3(o), yaw, WEAVE.apart), turn(yaw + TAU / 4 - first * .3), WEAVE.long, WEAVE.wide)];
  return L.slice(0, n).map((s, i) => put(i, s, at + i * WEAVE.every, { low: true }));
}
const clocks = (o, yaw, first) => { const a = at3(o); return [a, spot(a, yaw, DIAL.apart), spot(a, turn(yaw + first * DIAL.bend), DIAL.apart)]; };
const dial = (o, yaw, first, at) => clocks(o, yaw, first).map((q, i) => put(i, disc(q, DIAL.range), at + i * DIAL.every, { low: true, leave: i === 2 }));
const hours = (e, yaw, first, at) => Array.from({ length: HOURS.times }, (_, i) => [0, 1].map(k => put(i, lane(at3(e), turn(yaw + first * (i * HOURS.tick + k * HOURS.between)), k ? HOURS.short : HOURS.long, HOURS.wide), at + i * HOURS.every, { low: true }))).flat();
const tacks = (e, yaw, at) => Array.from({ length: TACKS.times }, (_, i) => (i % 2 ? [-1.5, -.5, .5, 1.5] : [-2, -1, 0, 1, 2]).map(k => put(i, lane(at3(e), turn(yaw + k * TACKS.step), TACKS.long, TACKS.wide), at + i * TACKS.every))).flat();
const briars = (o, at) => [mark(disc(at3(o), BRIARS.near), at, { low: true }), later(ring(at3(o), BRIARS.near - .1, BRIARS.far), at + BRIARS.every, { low: true })];
// o: the middle of her place, where the chair stands
const unravel = (o, yaw, first, at) => { const t = at + UNRAVEL.every, g = i => ({ yaw: turn(yaw + first * i * UNRAVEL.turn), angle: GAP.unravel, n: UNRAVEL.n }), d = disc(at3(o), UNRAVEL.range);
  return [mark(d, at, { gap: g(0), move: 'burst' }), later(d, t, { wait: at + .05, gap: g(1), move: 'burst' }), later(ring(at3(o), UNRAVEL.chair, UNRAVEL.range), t + UNRAVEL.last, { wait: t + .05, move: 'burst' })]; };

// The same marks once more from a few numbers, for a friend who looks on (echo/mates_wild.js).
export function marksOf(id, o) {
  const at = o.duration, l = id === 'weave' ? weave(o, o.yaw, o.first, (o.phase || 1) > 1 ? 3 : 2, at) : id === 'dial' ? dial(o, o.yaw, o.first, at) : id === 'hours' ? hours(o, o.yaw, o.first, at) : id === 'tacks' ? tacks(o, o.yaw, at) : id === 'briars' ? briars(o, at) : id === 'unravel' ? unravel(o, o.yaw, o.first, at) : null;
  return l && l.map(s => ({ ...s, ...s.full, full: null }));
}
const out = (F, s) => { s.done = true; const i = F.warnings.indexOf(s); if (i >= 0) F.warnings.splice(i, 1); };
export const walls = e => (e.lies || []).filter(s => s.id === 'wall' && !s.done);
// A wall that came up stays and lies there like the floor that stays dangerous (rt_peril.js perils), but it can be cut.
function stand(F, e, q) {
  for (const s of e.lies || []) if (s.id !== 'wall' && !s.done) out(F, s); // never two sorts of floor at once
  const own = walls(e); while (own.length + q.marks.length > WEAVE.most) out(F, own.shift()); e.lies = (e.lies || []).filter(s => !s.done);
  for (const m of q.marks) { const s = { kind: 'lane', x: m.x, y: m.y, z: m.z, yaw: m.yaw, range: WEAVE.long, width: WEAVE.wide, source: e, lies: true, id: 'wall', group: 'walls', element: 'physical', move: 'pool', low: true, damage: Math.round(WEAVE.power * (1 + .014 * Math.min(60, e.level - 1))), t: 0, at: DT, life: WEAVE.stay, progress: 1, locked: true, started: true, done: false, tagged: .01, cuts: WEAVE.cuts };
    e.lies.push(s); F.warnings.push(s); emit(F, 'lies', e, { from: e, shape: s, element: 'physical' }); }
}
// How near your blow comes to a wall: the point of it that is nearest to you, seen from the way you strike.
function strikes(b, s) {
  const x = b.x - s.x, z = b.z - s.z, u = Math.sin(s.yaw), v = Math.cos(s.yaw), l = clamp(x * u + z * v, 0, s.range), dx = s.x + u * l - b.x, dz = s.z + v * l - b.z, d = Math.hypot(dx, dz) - s.width / 2;
  if (d < .6) return true; if (d > Math.min(b.range, 4)) return false; return !(b.kind === 'cone' || b.kind === 'lane') || Math.abs(turn(Math.atan2(dx, dz) - b.yaw)) < (b.kind === 'cone' ? b.angle / 2 : .5);
}
function cuts(F, e) {
  let any = false; const l = walls(e); if (!l.length) return;
  for (const v of F.events.slice()) if (v.type === 'swing' && !v.echo && v.shape) for (const s of l) if (!s.done && strikes(v.shape, s)) { s.cuts--; if (s.cuts <= 0) { out(F, s); any = true; } emit(F, 'cut', spot(s, s.yaw, s.range / 2), { from: e, shape: s, left: Math.max(0, s.cuts) }); }
  if (any) e.lies = e.lies.filter(s => !s.done);
}
function torn(F, e) { let any = false; for (const s of walls(e)) if (s.t > .4 && strikes({ kind: 'disc', x: e.x, z: e.z, range: .8 }, s)) { out(F, s); any = true; emit(F, 'cut', spot(s, s.yaw, s.range / 2), { from: e, shape: s, left: 0 }); } if (any) e.lies = e.lies.filter(s => !s.done); }
const under = (F, e, p) => { const g = F.floor(p.x, p.z, p.y); return { x: p.x, y: Number.isFinite(g) ? g : e.y, z: p.z }; };
export const uninvited = {
  place: 'chest', parts: [.69, .35], life: 1.45, might: 1, ground: 21, keeps: KEEPS,
  lay(F, e, q) {
    const p = F.player, side = () => (F.rand() < .5 ? -1 : 1);
    if (q.id === 'weave' || q.id === 'dial' || q.id === 'briars') {
      const o = under(F, e, p); q.first = q.id === 'briars' ? 1 : side(); if (q.id === 'dial') { // the other two clocks never lie outside her place
        let best = q.yaw, least = 99; for (let i = 0; i < 8; i++) for (const s of [q.first, -q.first]) { const y = turn(q.yaw + i * TAU / 8), l = clocks(o, y, s), bad = l.reduce((a, c) => a + Math.max(0, dist(c, e.home) - 11), 0); if (bad < least - 1e-6) { least = bad; best = y; q.way = s; } } q.yaw = best; q.first = q.way; }
      q.ring = { ...o, gap: q.yaw }; return q.id === 'weave' ? weave(o, q.yaw, q.first, e.phase > 1 ? 3 : 2, q.duration) : q.id === 'dial' ? dial(o, q.yaw, q.first, q.duration) : briars(o, q.duration);
    }
    if (q.id === 'hours') { q.first = side(); q.ring = { ...at3(e), gap: q.yaw }; return hours(e, q.yaw, q.first, q.duration); }
    if (q.id === 'tacks') { q.first = 1; q.ring = { ...at3(e), gap: q.yaw }; return tacks(e, q.yaw, q.duration); }
    if (q.id === 'unravel') { const h = at3(e.home); q.gap = { ...q.gap, yaw: turn(q.gap.yaw - yawTo(e, p) + yawTo(h, p)) }; q.first = q.side; q.ring = { ...h, gap: q.gap.yaw }; return unravel(h, q.gap.yaw, q.first, q.duration); }
    return null;
  },
  track() {}, begin() {}, hush() {},
  ended(F, e, q) { if (q.id === 'weave' && q.t + 1e-6 >= q.duration) stand(F, e, q); return false; },
  step(F, e) {
    const q = e.cue; cuts(F, e); torn(F, e); for (const s of walls(e)) s.dry = F.hero.way === null ? -1e9 : undefined; // a thread scratches who walks into it, never who stands still or is pushed
   
    if (!q) { const d = dist(e, e.home); if (d > KEEPS) { const k = KEEPS / d; e.x = e.home.x + (e.x - e.home.x) * k; e.z = e.home.z + (e.z - e.home.z) * k; } } // a leap back never carries her over the edge
    if (q?.set) for (const s of q.marks) { if (s.full && q.t + 1e-8 >= s.wait) { const f = s.full; s.full = null; Object.assign(s, f); } if (s.wait) s.progress = clamp((q.t - s.wait) / (s.at - s.wait), 0, 1); }
  },
};
