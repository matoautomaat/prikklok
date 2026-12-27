// The centipede empress behind the dark mountain: what is only true of her. Her numbers stand in rt_threats.js, her order in rt_kits.js, the venom that stays, the
// ring along the edge and the great blow in rt_peril.js (ACTS.empress), her body in view_giant_empress.js.
// She keeps one order in every act: who has seen it once knows what comes. Out of reach for the next one? Then she comes nearer, and after WAIT seconds takes the one after it.
//   venom    five lines of venom in a fan, free between them; from act 2 four more, just where it was free
//   shears   one blade, then the other: each takes one side of her front
//   legs     rows of legs that come down one after another, away from her. In every row one pair of legs is missing, each time somewhere else
//   burrow   she goes under the floor. The stones rise where she runs; where they stop, she bursts out SIGN seconds later. Then she lies open
//   coil     her tail comes up all round you and closes, with one way out that stays where it is
//   clasp    both hands along one line. Who is caught is held (e.holds) until he dodges: that always works at once, and leaves her open. Too late: thrown off
//   brood    calls her small ones, never more than BROOD of them; they only strike while nothing else does
// She lays all her marks herself (lay): each has its own moment (at), and one that comes later shows itself (wait) only when its own sign begins, never less than SIGN before it lands.
// Part of what the service plays again: no clock, no chance of its own.
//   events: rise { shape } · under { time } · caught { time } · squeeze { left } · loose { how: 'dodge' | 'thrown' } · brood { n }
import { Math } from './rt_exact.js';
import { DT, clamp, cone, disc, dist, emit, lane, spot, trace, turn, yawTo } from './rt_space.js';

export const ID = 'empress', SMALL = 'skitter';
export const SIGN = .85, WAIT = 1.6, KEEPS = 11.5; // seconds a mark is seen at least; before she skips one; metres from her home, further she never goes
export const FAN = { n: 5, step: .37, long: 13, wide: 1.15, second: 1.15 };
export const SHEARS = { range: 6.4, angle: 1.85, side: .8, second: 1.05 };
export const STAMPS = { rows: 6, first: 2.9, step: 1.75, deep: 1.7, wide: 5.6, gap: 2.7, every: .3, shift: [0, 1.7, -.4, -2, .6, 2.1] };
export const BURROW = { sink: .5, run: 1.95, speed: 7.2, range: 2.75 };
export const COIL = { from: 5.4, step: .9, n: 7, thick: 2.8, first: 1.35, every: .23, way: 2.5 };
export const CLASP = { range: 8.6, wide: 2, hold: 2.6, first: .9, every: .75, force: .255, away: 2.7, open: 1.7 };
export const BROOD = 3, RIM = 10.5; // small ones at most; where the venom along the edge begins in the last act
const A = Math.PI / 2;

const mark = (shape, at, more) => ({ ...shape, at, ...more });
// Seen only from `wait` on: until then it has no size, so nobody is asked to run from what is not there yet.
const later = (shape, at, wait, more) => ({ ...shape, range: 0, full: shape, at, wait, ...more });
const near = (e, p, far = KEEPS) => { const d = dist(p, e.home); return d <= far ? { x: p.x, y: e.home.y, z: p.z } : { x: e.home.x + (p.x - e.home.x) * far / d, y: e.home.y, z: e.home.z + (p.z - e.home.z) * far / d }; };

const fan = (e, yaw, n) => Array.from({ length: n }, (_, i) => lane(e, yaw + (i - (n - 1) / 2) * FAN.step, FAN.long, FAN.wide));
function rows(e, yaw, turned) {
  const l = [];
  for (let i = 0; i < STAMPS.rows; i++) {
    const c = spot(e, yaw, STAMPS.first + i * STAMPS.step), g = STAMPS.shift[i] * turned, half = STAMPS.gap / 2;
    for (const s of [1, -1]) { const from = g * s + half; l.push([i, lane(spot(c, yaw + s * A, from), yaw + s * A, STAMPS.wide - from, STAMPS.deep)]); }
  }
  return l;
}
// The rings of her tail: each a little further in than the one before, all with the same way out, as wide everywhere.
function rings(at, yaw) {
  return Array.from({ length: COIL.n }, (_, i) => { const inner = Math.max(0, COIL.from - i * COIL.step), r = inner + COIL.thick / 2;
    return { ...disc(at, inner + COIL.thick), kind: 'ring', inner, gap: { yaw, angle: 2 * Math.asin(Math.min(.95, COIL.way / 2 / Math.max(1.32, r))) } }; });
}
// Which way out: beside you or behind you as you look at her, never right through her, and one that ends on her own floor.
const WAYS = [2, -2, 3, -3, 4, 1, -1];
function outOf(F, e, at) {
  const sign = F.rand() < .5 ? 1 : -1, skip = F.rand() < .5 ? 0 : 2, look = yawTo(at, e), far = COIL.from + COIL.thick + 1, most = e.phase === 3 ? RIM - 1 : 13;
  let best = look + Math.PI, least = 99;
  for (let i = 0; i < WAYS.length; i++) {
    const yaw = turn(look + sign * WAYS[i < 4 ? (i + skip) % 4 : i] * Math.PI / 4), out = dist(spot(at, yaw, far), e.home);
    if (out < most && dist(at, trace(F, at, yaw, far)) > far - .3) return yaw;
    if (out < least) { least = out; best = yaw; }
  }
  return best;
}

const SETS = {
  venom(F, e, q) { const y = q.yaw, at = q.duration, l = fan(e, y, FAN.n).map((s, i) => mark(s, at, { leave: i % 2 === 1 })); if (e.phase > 1) l.push(...fan(e, y, FAN.n - 1).map(s => later(s, at + FAN.second, at + .05, { leave: false }))); return l; },
  shears(F, e, q) { const at = q.duration, half = s => cone(e, q.yaw + s * SHEARS.side, SHEARS.range, SHEARS.angle); q.first = F.rand() < .5 ? 1 : -1; return [mark(half(q.first), at), later(half(-q.first), at + SHEARS.second, at)]; },
  legs(F, e, q) { q.first = F.rand() < .5 ? 1 : -1; return rows(e, q.yaw, q.first).map(([i, s]) => (i ? later(s, q.duration + i * STAMPS.every, i * STAMPS.every, { low: true }) : mark(s, q.duration, { low: true }))); },
  burrow(F, e, q) { q.lock = (BURROW.sink + BURROW.run) / q.duration; return [later(disc(e, BURROW.range), q.duration, BURROW.sink + BURROW.run)]; },
  coil(F, e, q) { const at = near(e, F.player, e.phase === 3 ? 6 : 8.5), yaw = outOf(F, e, at); q.lock = .02; q.ring = { ...at, gap: yaw }; return coils(at, yaw); },
  clasp(F, e, q) { return [mark(lane(e, q.yaw, CLASP.range, CLASP.wide), q.duration, { clasp: true })]; },
  brood(F, e, q) { q.nests = nests(F, e); return [mark(disc(e, .1), q.duration, { tagged: -1 })]; },
};
// The same marks once more from a few numbers, for whoever only looks on (echo/mates_wild.js): o { x, y, z, yaw, first, phase, duration }. A coil: x, z its middle, yaw its way out.
export function marksOf(id, o) {
  if (!Object.hasOwn(SETS, id) || id === 'brood') return null; if (id === 'coil') return coils({ x: o.x, y: o.y, z: o.z }, o.yaw).map(whole);
  return SETS[id]({ rand: () => (o.first < 0 ? .9 : .1) }, { x: o.x, y: o.y, z: o.z, yaw: o.yaw, phase: o.phase }, { id, yaw: o.yaw, duration: o.duration }).map(whole);
}
const whole = s => ({ ...s, ...s.full, full: null });
const coils = (at, yaw) => rings(at, yaw).map((s, i) => { const t = COIL.first + i * COIL.every; return i ? later(s, t, Math.max(0, t - 1.1)) : mark(s, t); });
const alive = F => F.enemies.filter(q => q.helper && q.hp > 0).length;
function nests(F, e) { const l = []; for (const k of [1.3, -1.3, Math.PI]) { if (l.length + alive(F) >= Math.min(BROOD, e.phase)) break; const q = trace(F, e, e.yaw + k, 3.4); if (dist(e, q) > 2) l.push(q); } return l; }

const drop = (F, e) => { e.holds = null; };
function free(F, e, how, bare) {
  drop(F, e); emit(F, 'loose', F.player, { from: e, how });
  if (how === 'dodge') { e.open = Math.max(e.open, CLASP.open); e.rest = Math.max(e.rest, CLASP.open); bare(F, e, CLASP.open); } else { e.open = 0; e.rest = Math.max(e.rest, .9); }
}
function held(F, e, bare, hurt) {
  const k = e.holds, h = F.hero, p = F.player;
  if (!h.hp || F.result || e.stun > 0) { drop(F, e); return; }
  if (h.dodge > 0 || h.hidden > 0 || h.flight || h.hover > 0) { free(F, e, 'dodge', bare); return; }
  k.t += DT; e.open = Math.max(e.open, .2); e.rest = Math.max(e.rest, .2);
  const q = spot(e, e.yaw, CLASP.away), y = F.floor(q.x, q.z, p.y); if (Number.isFinite(y) && Math.abs(y - p.y) < .6) { p.x = q.x; p.z = q.z; p.y = y; } p.vx = p.vz = 0;
  h.dodgeCd = 0; // the way out never has to wait
  if (k.t + 1e-8 >= k.next) {
    k.next += CLASP.every; h.safe = 0; hurt(F, { ...disc(p, 1), source: e, element: 'physical', move: 'blast', id: 'squeeze', damage: k.damage, progress: 1, locked: true, started: true, at: 0, t: 0 });
    emit(F, 'squeeze', p, { from: e, left: CLASP.hold - k.t });
  }
  if (k.t + 1e-8 >= CLASP.hold) free(F, e, 'thrown', bare);
}

export const empress = {
  place: 'heart', parts: [.68, .34], life: 1, might: 1.1, ground: 21, keeps: KEEPS, small: SMALL,
  lay(F, e, q) { return SETS[q.id]?.(F, e, q) || null; },
  // Until its line stands still a set turns after you, all of it together.
  track(F, e, q) {
    if (q.id === 'coil') return;
    if (q.id === 'burrow') {
      if (q.t < BURROW.sink) return; if (!e.under) { e.under = true; emit(F, 'under', e, { time: BURROW.run }); }
      const to = near(e, F.player, e.phase === 3 ? RIM - 1.8 : KEEPS), d = dist(e, to); if (d > .05) { e.yaw = q.yaw = yawTo(e, to); Object.assign(e, trace(F, e, e.yaw, Math.min(d, BURROW.speed * DT * (e.slow > 0 ? .8 : 1)))); }
      return;
    }
    const yaw = e.yaw = q.yaw = yawTo(e, F.player); if (q.id === 'brood') return;
    const l = q.id === 'venom' ? [...fan(e, yaw, FAN.n), ...fan(e, yaw, FAN.n - 1)] : q.id === 'shears' ? [1, -1].map(s => cone(e, yaw + s * q.first * SHEARS.side, SHEARS.range, SHEARS.angle)) : q.id === 'legs' ? rows(e, yaw, q.first).map(r => r[1]) : [lane(e, yaw, CLASP.range, CLASP.wide)];
    q.marks.forEach((s, i) => { if (s.full) s.full = l[i]; if (!s.full || q.t >= s.wait) Object.assign(s, l[i]); });
  },
  waits: F => F.enemies.some(q => q.helper && q.hp > 0 && q.cue), // first a small one that already strikes has had its turn: never two at a time
  // The next of her order, when you are where it can reach you.
  choose(F, e, d, strings) {
    if (this.waits(F)) return null;
    const n = strings.length; let k = e.turn ??= 0, s = strings[k % n];
    const fits = s => d >= s.from && d <= s.to && !(s.steps[0].id === 'brood' && alive(F));
    if (!fits(s)) { e.late = (e.late || 0) + DT; if (s.steps[0].id !== 'brood' && e.late < WAIT) return null; for (let i = 1; i < n && !fits(s); i++) s = strings[++k % n]; if (!fits(s)) return null; }
    e.turn = k; return s; // it only counts once it has begun
  },
  begin(F, e, q) { if (q.set && !e.beat) { e.late = 0; e.turn++; } },
  ended(F, e, q, whole, bare) {
    if (q.id === 'burrow') { e.under = false; e.open = Math.max(e.open, whole ? 1.45 : 0); if (whole) bare(F, e, 1.45); return true; }
    if (q.id === 'clasp') {
      if (F.events.some(v => v.type === 'hurt' && v.shape?.clasp && v.from === e)) { e.string = null; e.holds = { t: 0, next: CLASP.first, damage: Math.round(q.damage * CLASP.force) }; e.open = e.rest = .2; emit(F, 'caught', F.player, { from: e, time: CLASP.hold }); return true; }
      return false;
    }
    if (q.id === 'brood') { q.hatch = (q.nests || []).map((at, i) => ({ x: at.x, y: at.y, z: at.z, id: SMALL + '-' + (F.enemies.length + i), yaw: yawTo(at, F.player), species: SMALL, level: e.level, family: 'dusk', max: Math.max(20, Math.round(e.max * .011)) })); emit(F, 'brood', e, { from: e, n: q.nests?.length || 0 }); return true; }
    return false;
  },
  step(F, e, bare, hurt) { // hurt: from rt_threats.js, or the files would ask for each other in a circle
    if (!e.hp || F.result) { this.hush(F, e); return; }
    if (e.turned !== e.phase) { e.turned = e.phase; e.turn = 0; e.late = 0; } // a new act, a new order, from its beginning
    const q = e.cue; if (e.under && q?.id !== 'burrow') e.under = false;
    if (q?.set) for (const s of q.marks) { if (s.full && q.t + 1e-8 >= s.wait) { const f = q.id === 'burrow' ? disc(e, BURROW.range) : s.full; s.full = null; Object.assign(s, f, { y: e.home.y }); if (q.id === 'burrow') emit(F, 'rise', e, { from: e, shape: s }); } if (s.wait) s.progress = clamp((q.t - s.wait) / (s.at - s.wait), 0, 1); }
    if (e.holds) held(F, e, bare, hurt);
  },
  hush(F, e) { e.under = false; if (e.holds) drop(F, e); },
};
