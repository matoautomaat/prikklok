// SIVARRE, THE TIDE-GLASS DUELLIST (Ebbstone Coast, the Mirror Court). One opponent of four metres with a blade: no strings and habits as the beasts have
// (rt_brain.js), but a mind of its own: it circles you, steps in, strikes a chain that flows, and answers what you do to it. Numbers: rt_duel_table.js.
//   watch    it walks round you and looks for its moment             strike   a move of one or more blows (e.duel.move, .n: which blow, .time: since the move began)
//   rest     the blade comes back: your moment                       caught   you dodged at the last moment: its blade is in your mirror image. Hit it now and it stumbles
//   stumble  two steps back                                          kneel    its bar is full: on one knee, every blow of yours counts for more        rise
//   turn     another act begins
// No spell and no weapon ever holds it (rt_unbowed.js stays): only these, its own rules, do. No clock and no chance but F.rand(): the service plays it again.
//   events: duel { to, state, move, n } at every change of state · warn, impact, phase as everybody has them
import { Math } from './rt_exact.js';
import { DT, clamp, cone, disc, dist, emit, lane, spot, trace, turn, yawTo } from './rt_space.js';
import { heal, hurt, tickStatuses } from './rt_hits.js';
import { stopSpell } from './rt_spells.js';
import { ARENA, CAUGHT, GRACE, HELD, ID, isHeld, KNEEL, MOVE, MOVES, ONCE, PARTS, PRESS, STUMBLE, TOSS, TURN, WATCH } from './rt_duel_table.js';

export const isDuel = e => e.boss === ID;
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const fresh = e => ({ state: 'watch', t: 0, move: null, n: 0, time: 0, wait: 1.1, side: 1, flip: 1.4, vx: 0, vz: 0, spin: 0, last: null, before: null, shaken: 0, yaw: e.yaw, left: 0, count: 0, met: 0 });

function into(F, e, state, more = {}) { const D = e.duel; D.state = state; D.t = 0; D.count++; emit(F, 'duel', e, { from: e, state, move: D.move, n: D.n, ...more }); }
function drop(F, e) { const q = e.cue; if (!q) return; for (const s of q.marks) { const i = F.warnings.indexOf(s); if (i >= 0) F.warnings.splice(i, 1); s.done = true; } e.cue = e.move = null; e.windup = 0; }
const middle = e => ({ x: e.home.x + ARENA.dx, z: e.home.z + ARENA.dz }); // of its court: it lives three metres from there
// Outside its court for four seconds, and the fight is over, as at Skerrok's shore (rt_bellhart.js).
export function strayedOut(F) { const e = F.primary, p = F.player, y = F.hero.hover && Number.isFinite(F.hero.land) ? F.hero.land : p.y; /* who floats over the court has not left it */ return (F.outside = dist(p, middle(e)) > ARENA.out || Math.abs(y - e.home.y) > 3.4 ? (F.outside || 0) + DT : 0) > ARENA.gone; }
// It never leaves its court and never walks off an edge.
function go(F, e, yaw, far) {
  if (!(far > 1e-6)) return 0; const q = trace(F, e, yaw, far), m = middle(e), d = dist(q, m); if (d > ARENA.r && d > dist(e, m)) return 0;
  const l = dist(e, q); e.x = q.x; e.y = q.y; e.z = q.z; return l;
}
// It turns as a body does: it has to speed up and slow down.
function face(e, yaw, most, spin = WATCH.spin) {
  const D = e.duel, off = turn(yaw - e.yaw), want = clamp(off * 6.5, -most, most); D.spin += clamp(want - D.spin, -spin * DT, spin * DT); e.yaw = turn(e.yaw + D.spin * DT);
}
function drift(F, e, vx, vz, grip = WATCH.grip) {
  const D = e.duel, x = vx - D.vx, z = vz - D.vz, l = Math.hypot(x, z), k = l > grip * DT ? grip * DT / l : 1; D.vx += x * k; D.vz += z * k;
  const v = Math.hypot(D.vx, D.vz); if (v > .02) { const was = go(F, e, Math.atan2(D.vx, D.vz), v * DT); if (was < v * DT * .4) { D.vx *= .7; D.vz *= .7; D.flip = 0; } }
}

// ------------------------------------------------------------------ between two attacks
function watch(F, e) {
  const D = e.duel, p = F.player, d = dist(e, p), to = yawTo(e, p); D.wait -= DT; D.flip -= DT;
  if (D.flip <= 0) { D.side = -D.side; D.flip = 1.5 + 1.9 * F.rand(); }
  const radial = d > WATCH.far ? Math.min(WATCH.in, (d - WATCH.far) * 2 + .6) : d < WATCH.near ? -Math.min(WATCH.back, (WATCH.near - d) * 2.4) : 0;
  const side = D.side * WATCH.walk * (d > 8 ? .3 : 1), s = Math.sin(to), c = Math.cos(to);
  drift(F, e, s * radial + c * side, c * radial - s * side); face(e, to, WATCH.turn);
  const phase = e.hp > PARTS[0] * e.max ? 1 : e.hp > PARTS[1] * e.max ? 2 : 3; if (phase > e.phase) return change(F, e);
  if (D.wait <= 0 && F.hero.hp > 0) choose(F, e, d);
}
function choose(F, e, d) {
  const D = e.duel, l = []; let all = 0;
  for (const id of MOVE) { if (ONCE[id] && F.t - (D.once?.[id] ?? -99) < ONCE[id]) continue; const m = MOVES[id], w = m.w[e.phase - 1] * (id === D.last ? id === D.before ? .12 : .4 : 1); if (w > 0 && d >= m.from && d <= m.to) { l.push([id, w]); all += w; } }
  if (!l.length) { D.wait = .12; return; }
  let r = F.rand() * all, id = l[0][0]; for (const [k, w] of l) { id = k; if ((r -= w) < 0) break; }
  if (ONCE[id]) (D.once ||= {})[id] = F.t; D.before = D.last; D.last = id; D.move = id; D.n = 0; D.time = 0; into(F, e, 'strike'); begin(F, e);
}

// ------------------------------------------------------------------ one blow
function shape(F, e, b, q) {
  const p = F.player; if (b.kind === 'cone') return cone(e, e.yaw, b.range, b.wide); if (b.kind === 'lane') return lane(e, e.yaw, Math.max(2, dist(e, trace(F, e, e.yaw, b.range))), b.wide);
  if (b.kind === 'round') return disc(e, b.range); const at = trace(F, e, yawTo(e, p), Math.min(b.far || 9, dist(e, p))); return disc(at, b.range);
}
function begin(F, e) {
  const D = e.duel, m = MOVES[D.move], b = m.blows[D.n], damage = Math.round(b.power * (1 + .014 * Math.min(60, e.level - 1)));
  const q = e.cue = { id: D.move, move: b.kind === 'lane' ? 'beam' : b.kind === 'cone' ? 'tail' : 'slam', element: b.element || 'physical', duration: b.at, damage, range: b.range, size: b.wide || 0, rest: 0, t: 0, marks: [], yaw: e.yaw, own: false, light: false, step: 0, lock: 1 - b.lock / b.at, inner: 0, arc: 0, side: 1, open: 0, n: D.n };
  const s = { source: e, element: q.element, move: q.move, damage, progress: 0, locked: false, at: b.at, low: !!b.low, duel: true, ...shape(F, e, b, q) }; q.marks.push(s); F.warnings.push(s); e.move = q.move; D.left = b.step; D.dash = b.dash || 0; D.spin *= .5;
  emit(F, 'warn', e, { from: e, element: q.element, shape: s, n: D.n, of: m.blows.length, id: D.move });
}
function strike(F, e) {
  const D = e.duel, p = F.player, m = MOVES[D.move], b = m.blows[D.n], q = e.cue; if (!q) { into(F, e, 'rest'); return; } /* a great spell took the blow out of its hands */ const s = q.marks[0], was = q.t; q.t += DT; D.time += DT; e.windup = clamp(q.t / b.at, 0, 1); s.progress = e.windup;
  const until = b.at - q.t, set = until <= b.lock || q.t >= q.duration * q.lock /* you dodged: the line stands still from there (rt_evade.js) */;
  if (!s.locked) {
    face(e, yawTo(e, p), b.turn, 26);
    if (until < b.go) { const k0 = ease(1 - (until + DT) / (b.go - 0)), k1 = ease(1 - until / b.go), far = Math.min(D.left, Math.max(0, dist(e, p) - b.keep)); D.left -= go(F, e, yawTo(e, p), Math.min(far * (k1 - k0) / Math.max(.05, 1 - k0) * 1.6, 7.5 * DT)); }
    Object.assign(s, shape(F, e, b, q)); q.yaw = e.yaw; if (set) { s.locked = true; D.spin = 0; }
  }
  if (b.back && was < .42) go(F, e, yawTo(p, e), b.back * (ease(q.t / .42) - ease(was / .42))); // it makes room for itself
  if (b.leap && until > 0 && until < b.leap) { const far = Math.max(0, dist(e, s) - b.keep); D.vx = D.vz = 0; go(F, e, yawTo(e, s), Math.min(far * DT / Math.max(DT, until), 26 * DT)); } // through the air to the place it chose
  drift(F, e, 0, 0, 14);
  const dodge = F.hero; if (s.locked && dodge.dodge > 0 && dodge.protection > 0 && until > 0 && until <= GRACE && dodge.escaped?.includes(s)) dodge.protection = Math.max(dodge.protection, until + DT); // the last moment is a little longer here
  if (b.dash && until < .1 && D.dash > 0) { const all = b.dash, k = ease((q.t - b.at + .1) / .3) - ease((was - b.at + .1) / .3), gone = go(F, e, q.yaw, Math.min(D.dash, all * k)); D.dash -= Math.max(gone, all * k * .5); }
  if (until <= 1e-8 && !s.started) {
    s.started = true; F.blow = { e, t: F.t, big: true }; emit(F, 'impact', s, { shape: { ...s }, element: q.element, from: e, id: D.move, n: D.n, blow: true });
    hurt(F, s); if (b.throws && F.events.some(v => v.type === 'hurt' && v.to === p && v.from === e)) toss(F, e, s); s.done = true; const i = F.warnings.indexOf(s); if (i >= 0) F.warnings.splice(i, 1);
    if (F.events.some(v => v.type === 'perfect' && v.from === e)) { drop(F, e); D.met++; D.shaken = 0; return into(F, e, 'caught', { last: D.n >= m.blows.length - 1 }); }
  }
  if (q.t >= b.at + b.after) { drop(F, e); next(F, e); }
}
function toss(F, e, s) { // the same slide and breath as in rt_wrath.js, longer and lower
  const h = F.hero, p = F.player; if (!(h.hp > 0) || h.flight || h.hidden > 0) return; if (h.action?.skill) { if (!h.action.s?.whole) stopSpell(F); } else h.action = null;
  h.pending = null; h.dodge = 0; h.combo = 0; h.comboTime = 0; const yaw = dist(e, p) > .3 ? yawTo(e, p) : e.yaw;
  h.hurled = { yaw, left: TOSS.far, t: TOSS.time, low: true }; h.winded = TOSS.breath; h.safe = Math.max(h.safe || 0, TOSS.safe); emit(F, 'knock', p, { from: e, yaw, far: TOSS.far, time: TOSS.time, breath: TOSS.breath, duel: true });
}
function next(F, e) { const D = e.duel, m = MOVES[D.move]; if (D.n + 1 < m.blows.length) { D.n++; begin(F, e); D.state = 'strike'; return; } into(F, e, 'rest'); }

// ------------------------------------------------------------------ what you do to it
function change(F, e) {
  const D = e.duel; drop(F, e); e.phase++; e.stagger = 0; D.move = null; heal(F, F.hero.max * .12); into(F, e, 'turn'); emit(F, 'phase', e, { from: e, phase: e.phase, element: 'water' });
}
const openTo = D => D.state === 'rest' || D.state === 'caught';
function answer(F, e) { // what of yours landed in this step
  const D = e.duel; D.shaken = Math.max(0, D.shaken - DT); let heavy = false, reply = false, down = false, from = F.player;
  for (const v of F.events) { if (v.to !== e) continue; if (v.type === 'stagger') down = true; else if (v.type === 'hit' && v.tier !== 'tick') { if (v.answer) reply = true; else if (v.tier === 'heavy' || v.tier === 'third') heavy = true; e.stagger = Math.min(99, e.stagger + ((v.answer ? PRESS.answer : openTo(D) ? PRESS.open : PRESS.guard) + (isHeld(F) ? HELD.of[F.stats.family] ?? HELD.bar : PRESS.heavy[F.stats.family] || 0)) * (e.bared > 0 ? 0 : 1)); if (D.state === 'watch') D.wait -= WATCH.hit; } }
  e.stagger = Math.max(0, e.stagger - PRESS.keep * DT);
  if (D.state === 'kneel' || D.state === 'turn') return false;
  if (down) { drop(F, e); D.move = null; e.bared = KNEEL.down; e.stagger = 0; into(F, e, 'kneel'); return true; }
  if (reply && D.state !== 'rise' && !(D.state === 'strike' && e.cue && e.cue.t > e.cue.duration * .6) || heavy && (openTo(D) || D.state === 'watch') && !(D.shaken > 0)) { drop(F, e); D.move = null; D.shaken = STUMBLE.again; D.away = yawTo(from, e); into(F, e, 'stumble', { reply }); return true; }
  return false;
}
function aside(F, e) { // nobody stands inside it
  const p = F.player, d = dist(e, p), r = 1.05; if (d < r && !F.hero.dodge && !F.hero.hidden && Math.abs(p.y - e.y) < 2) { const q = trace(F, p, d > .02 ? yawTo(e, p) : e.yaw, Math.min(r - d, 5 * DT)); p.x = q.x; p.z = q.z; if (p.ground) p.y = q.y; }
}

export function duel(F, e) {
  const D = e.duel ||= fresh(e); if (e.hp) tickStatuses(F, e);
  if (!(e.hp > 0) || e.peaceful || e.dummy || F.result || F.finale) { drop(F, e); return; }
  D.t += DT; answer(F, e); const p = F.player; aside(F, e);
  switch (D.state) {
    case 'watch': watch(F, e); break;
    case 'strike': strike(F, e); break;
    case 'rest': { const m = MOVES[D.move]; drift(F, e, 0, 0, 9); if (D.t > m.rest * .55) face(e, yawTo(e, p), 2.2); if (D.t >= m.rest) { D.move = null; calm(F, e); } break; }
    case 'caught': drift(F, e, 0, 0, 14); { const m = MOVES[D.move], last = D.n >= m.blows.length - 1; if (D.t > (last ? CAUGHT.last : CAUGHT.chain) * .6) face(e, yawTo(e, p), 3); if (D.t >= (last ? CAUGHT.last : CAUGHT.chain)) { if (last) { D.move = null; calm(F, e); } else next(F, e); } } break;
    case 'stumble': { const k = ease(D.t / STUMBLE.time * 1.25) - ease((D.t - DT) / STUMBLE.time * 1.25); go(F, e, D.away, STUMBLE.far * k); D.vx = D.vz = 0; if (D.t >= STUMBLE.time) calm(F, e, STUMBLE.rest); break; }
    case 'kneel': D.vx = D.vz = D.spin = 0; if (D.t >= KNEEL.down) into(F, e, 'rise'); break;
    case 'rise': face(e, yawTo(e, p), 2); if (D.t >= KNEEL.up) calm(F, e, .35); break;
    case 'turn': drift(F, e, 0, 0, 9); face(e, yawTo(e, p), 2); if (D.t >= TURN[e.phase - 1]) calm(F, e, .3); break;
  }
}
function calm(F, e, wait) { const D = e.duel; D.wait = wait ?? WATCH.wait[e.phase - 1] * .55 + WATCH.more[e.phase - 1] * F.rand(); D.spin = 0; into(F, e, 'watch'); }
