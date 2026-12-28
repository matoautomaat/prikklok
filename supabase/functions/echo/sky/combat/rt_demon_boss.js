// THE HUNDRED WICKS: the bosses. The agreement with the rules stands at the top of rt_horde.js. Played again by the service: see rt_demons.js.
// A boss is a list of phases, a phase is a fixed row of moves that comes round again, a move is one or more blows. The second move of a phase is
// its signature. At one place in the row the dice choose between two. One blow lies in e.blow, what goes on after it in e.after (rt_demons.js).
//
// A row of BLOWS: tell seconds of sign · next: seconds from this blow to the next one of the same move (never under .95 when both need a dodge) ·
// share of the life expected at this stage · rest: standing still afterwards; 1.6 and more is an opening: x1.5 · lock: the part of the tell in
// which it still turns with you · step: metres it slides in · land(F, e, q): what more happens when it lands
import { Math } from './rt_exact.js';
import { DT, clamp, cone, disc, dist, emit, lane, spot, trace, turn, yawTo } from './rt_space.js';
import { hurt } from './rt_hits.js';
import { go, rate, walk } from './rt_walk.js';
import { KINDS, after, circle, harm, lands, later, mark, past, pool, ring, sweep, think, wipe } from './rt_demons.js';
import { COURT, JUDGES, edge, middle } from './rt_demon_court.js';
import { LAST, stripes } from './rt_demon_last.js';
import { PRIEST, VESPER } from './rt_demon_vesper.js';

export const OPEN = 1.6, WORTH = 1.5, CHANGE = 2.2, ENTER = 1.2, FAR = { from: 9, time: 3 }, GAP = .7854; // GAP: a slice of 45 degrees that stays free
const BELLS = { speed: 8, wide: .9, apart: 1.1, further: .61 }; // the rings of the Death Knell; the next gap at most 35 degrees further
const round = range => (F, e) => disc(e, range), before = (range, angle) => (F, e, q) => cone(e, q.yaw, range, angle);

// ------------------------------------------------------------------ Old Knell
const rush = { move: 'charge', element: 'physical', tell: 1, share: .18, rest: 1, range: 11, wide: 2.8, lock: .62, speed: 15, run: true, shape: (F, e, q) => lane(e, q.yaw, dist(e, trace(F, e, q.yaw, q.range)), q.wide) };
const slam = { move: 'slam', element: 'physical', tell: 1.3, share: .22, rest: 1.6, range: 3.6, lock: .5, step: 1.4, bell: true, shape: round(3.6) };
export const BLOWS = {
  fistl: { move: 'tail', element: 'physical', tell: .8, next: 1, share: .1, rest: .7, range: 3.6, lock: .6, step: 1.6, shape: before(3.6, 2) },
  fistr: { move: 'tail', element: 'physical', tell: 1, share: .1, rest: .7, range: 3.6, lock: .6, step: 1.6, shape: before(3.6, 2) },
  knell: { move: 'toll', element: 'physical', tell: 3, share: .16, rest: 2.2, range: 0, lock: 0, signature: true, land: toll, start: hang },
  rush, rush1: { ...rush, tell: .95, share: .16, next: 0 }, rush2: { ...rush, tell: 1.2, share: .16, rest: 1.4 },
  slam, slamring: { ...slam, tell: 1.2, rest: 1, land: (F, e, q) => { ring(F, e, e, { share: .1, range: 9.5, speed: 6.5, wide: .7, wait: .95, from: 3.6 }); bronze(F, e, e); } },
  swing: { move: 'tail', element: 'physical', tell: 1, next: 1.1, share: .15, rest: 1.6, range: 5.4, lock: .55, bell: true, shape: before(5.4, 2.7) },
  slam2: { ...slam, tell: 1.1 }, farring: { move: 'wave', element: 'physical', tell: 1.1, share: .15, rest: 1, range: 6, lock: 0, bell: true, shape: (F, e) => ({ ...disc(e, 6), kind: 'ring', inner: 3 }) },
  step1: { ...slam, tell: 1, next: 1.1, share: .18, range: 3.2, lock: .55, step: 2.4, shape: round(3.2), land: bronze }, step2: { ...slam, tell: 1.1, next: 1.1, share: .18, range: 3.2, lock: .55, step: 2.4, shape: round(3.2), land: bronze },
  step3: { ...slam, tell: 1.1, share: .18, rest: 2.4, range: 3.2, lock: .55, step: 2.4, shape: round(3.2), land: bronze },
  ...COURT, ...LAST, ...PRIEST,
};
export const BOSSES = {
  knell: { speed: 2.4, near: 2.4, far: 'rush', call: 'wickimp', phases: [
    { until: .7, bells: 1, row: [['fistl', 'fistr'], ['knell'], ['rush'], [['slam'], ['swing'], '?'], ['farring']] },
    { until: .35, bells: 2, arena: 'bell', row: [['slamring'], ['knell'], ['rush1', 'rush2'], ['swing', 'slam2'], ['step1', 'step2', 'step3']] },
    { until: 0, bells: 3, arena: 'last', less: 2, share: .06, quick: 1.15, row: [['whirl'], ['knell'], ['step1', 'step2', 'step3'], ['rush1', 'rush2']] },
  ] },
  ...JUDGES, ...VESPER,
};
const state = e => e.reign ||= { phase: 0, i: 0, move: null, step: 0, enter: ENTER, change: 0, far: 0, wide: 0, bells: 0, sank: false, left: 0, guilty: null };

// ---- what its blows leave behind
// The gaps hang on the floor from the first moment of the sign: you see where to go before the bell sounds. Two of them, opposite.
function hang(F, e, q) {
  const B = BOSSES[e.species].phases[state(e).phase], n = B.bells || 1; let yaw = yawTo(e, F.player) + (F.rand() < .5 ? 1 : -1) * (.5 + .7 * F.rand()); const side = F.rand() < .5 ? 1 : -1;
  for (let i = 0; i < n; i++) { bell(F, e, turn(yaw), q.duration + i * BELLS.apart, i); yaw += side * (n > 2 ? .5 : BELLS.further); }
}
function bell(F, e, yaw, wait, nth) {
  const from = 1.2, far = F.horde.half * 1.5, s = mark(F, e, { ...disc(e, from), kind: 'ring', inner: 0 }, { move: 'wave', element: 'physical' }, wait, { damage: harm(F, e, .16), locked: true, low: true, free: true, own: true, gaps: [yaw, turn(yaw + Math.PI)], angle: GAP, far, nth });
  const nearest = () => { const to = yawTo(s, F.player); return { yaw: Math.abs(turn(to - s.gaps[0])) < Math.abs(turn(to - s.gaps[1])) ? s.gaps[0] : s.gaps[1], angle: GAP }; }; s.gap = nearest();
  return later(e, { mark: s, tick() {
    s.t += DT; s.gap = nearest(); s.progress = Math.min(1, s.t / wait); if (s.t < wait) return false;
    if (!s.started) { s.started = true; F.blow = { e, t: F.t }; emit(F, 'bell', e, { nth, loud: true }); }
    s.range = Math.min(far, from + BELLS.speed * (s.t - wait)); s.inner = Math.max(0, s.range - BELLS.wide);
    if (!s.tagged && hurt(F, s)) s.tagged = s.t;
    return s.range >= far;
  } });
}
function toll(F, e) { state(e).bells++; } // the rings themselves run by the clock of their marks
function bronze(F, e) { // molten bronze where the blow came down, at most five
  if (state(e).phase !== 1) return; /* in the third act the bronze has run to the walls */ const l = (F.horde.pools || []).filter(p => p.source === e && !p.sea); if (l.length >= 5) return;
  pool(F, e, spot(e, e.yaw, 1.4), { share: .05, range: 1.6, time: 5, element: 'fire', wait: .7 });
}
// The bell of the roof falls into the middle: the floor there glows for the rest of the fight.
function fallen(F, e) { circle(F, e, middle(F), { share: .2, range: 3, wait: 1.3, element: 'fire' }); const o = pool(F, e, middle(F), { share: .04, range: 3, time: 999, wait: 1.8 }); o.pool.sea = true; emit(F, 'arena', middle(F), { change: 'bell' }); }

// ------------------------------------------------------------------ the engine
const fury = F => F.horde.fury > 0 ? 1.5 : 1;
function strike(F, e, id) {
  const B = BLOWS[id], yaw = yawTo(e, F.player), q = e.blow = e.cue = { id, move: B.move, element: B.element, duration: B.tell, damage: harm(F, e, B.share) * fury(F), range: B.range, wide: B.wide, size: 0, rest: B.rest, t: 0, marks: [], yaw,
    own: true, light: false, step: B.step || 0, lock: B.lock || 0, arc: 0, side: 1, open: B.rest, boss: true, signature: !!B.signature };
  e.move = B.move; e.yaw = yaw; e.windup = 0; e.pace = 0;
  if (B.shape) q.marks.push(mark(F, e, B.shape(F, e, q), q, B.tell, { damage: q.damage }));
  const S = state(e); S.left = 0; for (let i = S.step; i < (S.move?.length || 0); i++) S.left += BLOWS[S.move[i]].count || 1; // the candles on his crown: so many still come
  B.start?.(F, e, q); emit(F, 'warn', e, { from: e, element: B.element, shape: q.marks[0], blow: id });
}
function stop(F, e) { const q = e.blow; if (!q) return; for (const s of q.marks) wipe(F, s); e.blow = e.cue = e.move = null; e.windup = 0; }
// This blow is over: the next one of the same move, or it rests and the row goes on.
function done(F, e, S, rest) {
  const q = e.blow; if (!q) return; /* felled inside its own blow (Phoenix answers) */ const B = BLOWS[q.id]; stop(F, e); S.step++;
  if (rest === undefined && S.move && S.step < S.move.length) { strike(F, e, S.move[S.step]); return; }
  S.move = null; S.step = 0; S.left = 0; e.open = rest ?? B.rest; e.rest = e.open; S.wide = e.open >= OPEN ? e.open : 0; if (S.wide) emit(F, 'open', e, { from: e, seconds: S.wide });
}
function next(F, e, S, D) {
  const P = D.phases[S.phase]; let m = P.row[S.i % P.row.length];
  if (S.far >= FAR.time && S.i % P.row.length !== 1) { S.far = 0; m = [D.far]; } else { S.i++; if (m[2] === '?') m = m[F.rand() < .5 ? 0 : 1]; } // too far away for too long: it comes to you. Never instead of the signature
  S.move = m; S.step = 0; strike(F, e, m[0]);
}
function change(F, e, S, D) {
  const from = S.phase; stop(F, e); sweep(F, e); S.phase++; S.i = 0; S.move = null; S.far = 0; S.wide = 0; S.change = CHANGE; S.sank = false; S.left = 0; S.under = false; e.lift = 0; e.open = 0; e.rest = 0; e.stun = 0;
  emit(F, 'phase', e, { from: e, phase: S.phase, was: from }); F.horde.phase?.(e, S.phase);
}
function clump(F, e, S, D) { // six or eight with one blow of life, on the far side of the hall from you
  const n = Math.min(8, F.horde.load?.helpers ?? 6), m = middle(F), yaw = yawTo(F.player, m), l = [], far = Math.min(F.horde.half - 2, 8);
  for (let i = 0; i < n; i++) { const a = yaw + (i - (n - 1) / 2) * .3, p = spot(m, a, far - (i % 2) * 1.6), y = F.floor(p.x, p.z, m.y); if (Number.isFinite(y) && dist(p, F.player) > 5) l.push({ x: p.x, z: p.z }); }
  if (l.length) F.horde.call(D.call, l, e);
}

export function bossStep(F, e) {
  const D = BOSSES[e.species]; if (!D) { think(F, e); return; }
  const S = state(e), p = F.player, dt = rate(e), d = dist(e, p); after(F, e); if (!(e.hp > 0)) return; e.nerve = 1; e.stun = 0; /* nothing breaks off its blow */
  if (S.due) { S.due = false; change(F, e, S, D); }
  if (S.change > 0) {
    S.change -= DT; if (!S.sank && S.change < 1.4) { S.sank = true; const P = D.phases[S.phase]; if (P.arena === 'bell') fallen(F, e); if (P.arena === 'edge') { edge(F, e, P.less, P.share, P.element); emit(F, 'arena', middle(F), { change: 'edge', element: P.element || 'fire' }); }
      if (P.arena === 'dark') { edge(F, e, P.less, P.share, P.element); emit(F, 'arena', middle(F), { change: 'dark', element: 'shadow' }); }
      if (P.arena === 'last') { if (P.less) edge(F, e, P.less, P.share); if (P.stripes) stripes(F, e); emit(F, 'arena', middle(F), { change: 'last', element: 'fire' }); } }
    if (S.change <= 0) { clump(F, e, S, D); D.begin?.(F, e, S.phase); e.rest = 1; } return;
  }
  S.wide = Math.max(0, S.wide - dt);
  if (e.blow) { blow(F, e, S, dt); return; }
  if (e.open > 0) { e.open = Math.max(0, e.open - dt); return; }
  S.far = d > FAR.from ? S.far + DT : 0; // only while it can walk: counted during its blow and its rest as well, it stood there grabbing into the air for ever
  const to = yawTo(e, p); e.yaw = turn(e.yaw + clamp(turn(to - e.yaw), -.07, .07));
  if (S.enter > 0) { S.enter -= DT; walk(F, e, to, 1.4); if (S.enter <= 0) { D.begin?.(F, e, S.phase); emit(F, 'roar', e, { from: e }); } return; }
  const first = BLOWS[head(D, S)], reach = first.signature || first.run ? 99 : D.near + 1.4;
  if (!(e.rest > 0) && F.hero.hp > 0 && (d < reach || S.far >= FAR.time)) { next(F, e, S, D); return; }
  if (d > D.near) walk(F, e, to, D.speed * (D.phases[S.phase].quick || 1) * (d > 6 ? 1.7 : 1) * (F.horde.fury > 0 ? 1.25 : 1)); else e.pace = 0;
}
const head = (D, S) => { const r = D.phases[S.phase].row, m = r[S.i % r.length]; return m[2] === '?' ? m[0][0] : m[0]; };

function blow(F, e, S, dt) {
  const q = e.blow, B = BLOWS[q.id], s = q.marks[0], was = q.t; q.t += dt; e.windup = clamp(q.t / q.duration, 0, 1);
  if (s && !s.started) { s.progress = Math.min(1, q.t / s.at); s.t = q.t; }
  if (q.act) { if (B.act(F, e, q, dt)) done(F, e, S); return; }
  B.during?.(F, e, q, dt); if (q.broke) { emit(F, 'interrupt', e, { from: F.player, element: 'physical' }); done(F, e, S, q.broke); return; } if (q.t < q.duration * q.lock) {
    const d = dist(e, F.player), to = yawTo(e, F.player); e.yaw = q.yaw = turn(q.yaw + clamp(turn(to - q.yaw), -.06, .06));
    if (q.step && d > 2) go(F, e, q.yaw, Math.min(q.step / (q.duration * q.lock), (d - 2) / dt)); if (s) Object.assign(s, B.shape(F, e, q));
  } else if (s) s.locked = true;
  if (B.bell && was < q.duration - .6 && q.t >= q.duration - .6) emit(F, 'bell', e, {}); // listen: every heavy blow has its bell .6 s before it
  if (q.t + 1e-8 < q.duration) return;
  if (B.run) { run(F, e, S, q, B, s, dt); return; }
  if (B.act) { q.act = true; return; }
  if (s && B.shape) lands(F, e, s); B.land?.(F, e, q); done(F, e, S);
}
// It runs its line. Only the strip it passes hurts. A wall or a pillar stops it: three seconds open.
function run(F, e, S, q, B, s, dt) {
  if (!s.started) { s.started = true; q.left = s.range; q.short = q.range - s.range; s.route = lane(e, q.yaw, s.range, s.width); emit(F, 'dash', s, { shape: { ...s }, element: q.element, from: e }); }
  F.blow = { e, t: F.t }; B.wake?.(F, e, q); const step = Math.min(q.left, B.speed * dt), n = trace(F, e, q.yaw, step), gone = dist(e, n);
  Object.assign(s, { x: e.x, y: e.y, z: e.z, range: Math.min(gone + 1, q.left + .05) }); /* never past the end of the red */ e.x = n.x; e.y = n.y; e.z = n.z; q.left -= step; Object.assign(s.route, { x: e.x, y: e.y, z: e.z, range: Math.max(0, q.left) });
  if (!s.tagged && hurt(F, s)) { s.tagged = q.t; emit(F, 'impact', F.player, { shape: { ...s }, element: q.element, from: e }); }
  if (B.fly && gone < step - 1e-6) { done(F, e, S); return; }
  if (gone < step - 1e-6 || !B.fly && q.left <= 1e-6 && q.short > .4) { const at = spot(e, q.yaw, 1.6); emit(F, 'bonk', e, { shape: { ...s }, at }); if (F.horde.shatter?.(at, e)) emit(F, 'arena', at, { change: 'pillar' }); if (S.move && S.step < S.move.length - 1) done(F, e, S); else done(F, e, S, 3); }
  else if (q.left <= 1e-6) done(F, e, S);
}

// ------------------------------------------------------------------ what the rules ask
export const worth = (F, e, from) => { if (e?.species === 'wickwarden') return past(F, e, from || F.player); e = e?.species ? e : F; const S = e.reign; return !S ? 1 : S.change > 0 || S.due || S.under ? 0 : S.wide > 0 ? WORTH : 1; }; // worth(e), and worth(F, e) as well
export function border(F, e, amount) { // what goes beyond the border of a phase is lost
  const D = BOSSES[e.species]; if (!D) return amount; const S = state(e); if (S.change > 0 || S.due || S.under) return 0;
  const P = D.phases[S.phase], floor = Math.ceil(e.max * P.until); if (!(P.until > 0) || e.hp - amount > floor) return amount;
  S.due = true; return Math.max(0, e.hp - floor);
}
