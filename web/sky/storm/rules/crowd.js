// Stormbreak Isle · how a crowd behaves. The blows themselves, with their tells, are those of combat/rt_threats.js; here is
// who walks where, who notices you, whose turn it is, and the way out that always stays open.
import { DT, clamp, trace, yawTo, spot, emit, contains } from '../../combat/rt_space.js';
import { enemy, patterns, actionsOf, begin, advance, clear, changePhase } from '../../combat/rt_threats.js';
import { tickStatuses } from '../../combat/rt_hits.js';

const PI = Math.PI;
// Many of these in every step: written out, because hypot and a turn by sin, cos and atan2 cost three times as much.
const dist = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return Math.sqrt(x * x + z * z); };
const turn = a => a - 2 * PI * Math.round(a / (2 * PI));
export const LANE = .6; // half of the open sector, in radians: about 34 degrees to each side
const AWAY = 46; // metres
const LOOK = 6; // each looks round every sixth step, not all in the same one

// raw: { species, stage, level, max, x, y, z, yaw, role, pack, way, anchor, ... }
//   mode   'path' walks along `way` (a list of points) and then stays · 'roam' stays round `anchor` · 'chase' knows you already
//   pace   metres a second when it comes for you · hold  how far it stays when it is not its turn (0: close by)
//   sight  how far it sees in front of it · dance  its own row of blows (names from `patterns`) · max its life
//   level  its strength against you: each level 1.4% more, a small one 0.7 of an elite's
//   rank   0 small · 1 elite · 2 boss. Elite and boss go first and never lose interest.
export function spawn(F, raw) {
  if (living(F) >= F.room && !raw.rank) return null;
  const e = enemy({ ...raw, id: raw.id || 's' + ++F.born }, 1);
  const y = F.floor(e.x, e.z, e.y + 1), end = raw.anchor || raw.way?.at(-1) || e;
  if (!Number.isFinite(y)) return null; // no ground there
  e.y = y;
  Object.assign(e, {
    no: F.born, mode: raw.mode || (raw.way ? 'path' : 'roam'), rank: raw.rank || 0, r: raw.r || (raw.rank ? .95 : .5),
    pace: raw.pace || 3.6, hold: raw.hold || 0, sight: raw.sight || 11, anchor: { x: end.x, y: end.y ?? e.y, z: end.z }, leash: raw.leash || 34,
    leg: 0, rest: raw.rank ? 1.1 : .5 + F.rand() * .8, wait: 0, sees: false, lost: 0, detour: null, px: e.x, pz: e.z,
    index: raw.rank ? 0 : 1, sequence: Math.floor(F.rand() * 3), on: {}, after: {},
  });
  F.enemies.push(e);
  if (raw.rank > 1) F.primary = e; // the last one: when it falls the hunt is won (hit() in rt_hits.js), and the hud knows it
  emit(F, 'come', e, { from: e, rank: e.rank });
  return e;
}
export const living = F => F.enemies.reduce((n, e) => n + (e.hp > 0 && !e.peaceful ? 1 : 0), 0);
// Everybody (or whoever `who` says) runs off along the way it came. They can no longer hurt or be hurt.
export function scatter(F, who = e => !e.rank, from = F.player) {
  for (const e of F.enemies) if (e.hp > 0 && who(e)) {
    if (e.cue) clear(F, e, e.cue);
    Object.assign(e, { mode: 'flee', peaceful: true, wait: 2.2, yaw: yawTo(from, e), stun: 0, broken: 0, burn: 0 });
    emit(F, 'flee', e, { from: e });
  }
}

// Somebody drives it (a companion): for so long it only wants to go there. A blow it has begun it finishes; elites and bosses do not care.
export function drive(F, e, to, seconds = 2.5) {
  if (e.rank || !e.hp || e.peaceful) return false;
  if (!e.driven) emit(F, 'driven', e, { from: e });
  e.driven = { x: to.x, z: to.z, time: seconds };
  return true;
}
function driven(F, e) {
  const q = e.driven, yaw = yawTo(e, q); face(e, yaw); go(F, e, yaw, Math.max(4.6, e.pace));
  if ((q.time -= DT) <= 0 || dist(e, q) < .7) { e.driven = null; if (e.mode !== 'chase') notice(F, e); }
}

const TURNS = [.7, -.7, 1.4, -1.4, 2.2, -2.2];
// One step towards a point. Against a rock or an edge it picks an open side and keeps to it for a moment.
function go(F, e, yaw, speed) {
  if (e.stationary) return 0;
  if (e.detour) { yaw = e.detour.yaw; if ((e.detour.time -= DT) <= 0) e.detour = null; }
  const far = speed * (e.slow ? .4 : 1) * DT, q = trace(F, e, yaw, far), went = dist(e, q);
  e.x = q.x; e.y = q.y; e.z = q.z;
  if (went < far * .5 && !e.detour) {
    const side = e.no % 2 ? 1 : -1, open = TURNS.map(k => yaw + k * side).find(a => dist(e, trace(F, e, a, .8)) > .7);
    e.detour = { yaw: open ?? yaw + PI, time: .45 };
  }
  return went;
}
const face = (e, yaw, k = .13) => { e.yaw += clamp(turn(yaw - e.yaw), -k, k); };

function notice(F, e) {
  if (e.mode === 'chase' || e.mode === 'flee') return;
  e.mode = 'notice'; e.wait = .4 + F.rand() * .3; e.lost = 0;
  emit(F, 'notice', e, { from: e });
}
// Seen, heard, hit, or told by one of its own pack.
function aware(F, e) {
  const p = F.player, d = dist(p, e);
  if (e.hp < e.max && e.mode !== 'home') return true;
  if (!e.sees || d > e.sight || e.mode === 'home' && dist(e, e.anchor) > e.leash * .6) return false;
  return d < 4.5 || Math.abs(turn(yawTo(e, p) - e.yaw)) < 1.15 || F.hero.action?.pulses > 0 && d < 9;
}

// ---- the way out. Sixteen directions, one looked at each step: how much open ground, how many bodies, which blows.
const SEEN = new Array(64).fill(0);
function outlook(F) {
  const L = F.lane ||= { yaw: F.player.yaw + PI, score: 0, all: new Array(16).fill(1) }, p = F.player, k = F.frame % 16;
  let y = p.y, open = 0;
  const yaw = k * PI / 8 - PI;
  for (let n = 1; n <= 5; n++) {
    const q = spot(p, yaw, n * 1.5), h = F.floor(q.x, q.z, y);
    if (!Number.isFinite(h) || Math.abs(h - y) > 1.1) break;
    y = h; open = n;
  }
  if (open === 5 && !F.visible(p, { ...spot(p, yaw, 7.5), y })) open = 2;
  L.all[k] = open / 5;
  if (k % 4) return;
  let best = L.yaw, top = -9, n = 0;
  for (const e of F.enemies) if (e.hp && !e.peaceful && dist(p, e) <= 10) { SEEN[n++] = yawTo(p, e); SEEN[n++] = e.rank ? 2 : 1; }
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8 - PI;
    let s = 3 * L.all[i] + (Math.abs(turn(a - L.yaw)) < .3 ? .7 : 0);
    for (let j = 0; j < n; j += 2) { const off = Math.abs(turn(SEEN[j] - a)); if (off < 1) s -= (1 - off) * SEEN[j + 1]; }
    if (F.warnings.length) { const q = spot(p, a, 4); for (const w of F.warnings) if (contains(w, q)) s -= .8; }
    if (s > top) { top = s; best = a; }
  }
  L.yaw = best; L.score = top;
}

// ---- whose turn it is
const next = e => { const list = actionsOf(e); return patterns[list[e.sequence % list.length]]; };
const far = ['meteor', 'pool', 'beam', 'bolt'];
// where the coming blow wants to be made from: close by for a tail or a stamp, at some distance for a beam
function stand(e) {
  const [move, , , , range] = next(e);
  if (move === 'meteor' || move === 'pool') return 7;
  if (far.includes(move)) return Math.min(8, range * .75);
  if (move === 'dive' || move === 'charge') return Math.min(6, range * .7);
  return Math.max(e.r + .9, range * .7);
}
function ready(F, e, d, busy) {
  if (e.rest > 0 || !e.sees || F.calm > 0 || F.t - (F.last ?? -9) < F.gap) return false;
  if (d > (['meteor', 'pool', 'dive'].includes(next(e)[0]) ? 10 : stand(e) * 1.2)) return false;
  const lead = F.leads > 0 && !e.rank ? 1 : 0; // one place is kept for the elite or the boss
  return busy < F.most - lead + (e.rank ? 1 : 0);
}
// Two blows never land in the same instant: the second one simply takes a little longer to come.
function set(F, e) {
  begin(F, e);
  const q = e.cue; F.last = F.t;
  let more = Math.abs(turn(yawTo(F.player, e) - F.player.yaw)) > 2 ? .22 : 0; // from behind you get a little more time
  for (let round = 0; round < 3; round++) for (const o of F.enemies) if (o !== e && o.cue) {
    const gap = q.duration + more - (o.cue.duration - o.cue.t);
    if (Math.abs(gap) < .42) more += .42 - gap;
  }
  if (more > 0) { more = Math.min(1, more); q.duration += more; for (const s of q.marks) s.at += more; }
}

function chase(F, e, busy) {
  const p = F.player, d = dist(p, e), to = yawTo(e, p);
  e.rest -= DT;
  if (e.open > 0) {
    e.open = Math.max(0, e.open - DT);
    if (e.skid) { // carried on by its own weight (hunts two)
      const n = Math.min(e.skid.left, e.skid.left * 9 * DT + .004), q = trace(F, e, e.skid.yaw, n); e.x = q.x; e.y = q.y; e.z = q.z;
      e.skid.left -= n; if (e.skid.left < .01) e.skid = null;
    }
    return busy;
  }
  if (!e.rank) {
    e.lost = e.sees && d < 20 ? 0 : e.lost + DT;
    if (e.lost > 3.5 || dist(e, e.anchor) > e.leash && d > 6) { e.mode = 'home'; e.detour = null; emit(F, 'lose', e, { from: e }); return busy; }
  }
  if (ready(F, e, d, busy)) { set(F, e); return busy + 1; }
  // Its turn is near: come to where the blow is made. Otherwise stay on the ring, and never in the way out.
  const turnNear = e.rest < .7 && busy < F.most, want = turnNear ? stand(e) : Math.max(e.hold, e.rank ? 3.4 : 4.6 + (e.no % 3) * .7);
  const bearing = yawTo(p, e), off = turn(bearing - F.lane.yaw), blocks = !e.rank && d < 9 && Math.abs(off) < LANE && living(F) > 1;
  face(e, to);
  if (blocks) go(F, e, bearing + (off < 0 ? -1 : 1) * PI / 2 + (d < 3 ? 0 : .25 * (off < 0 ? 1 : -1)), Math.max(e.pace, 4.2));
  else if (d > want + .35 || !e.sees) go(F, e, to, e.pace * (d > 9 ? 1.25 : 1));
  else if (d < want - 1.3 && !e.rank && !turnNear) go(F, e, to + PI, e.pace * .55);
  else if (!turnNear && !e.rank) go(F, e, to + (e.no % 2 ? 1 : -1) * PI / 2, e.pace * .22); // walks round you a little
  else e.detour = null;
  return busy;
}

function idle(F, e) {
  if (e.mode === 'notice') {
    face(e, yawTo(e, F.player));
    if ((e.wait -= DT) > 0) return;
    e.mode = 'chase';
    for (const o of F.enemies) if (o !== e && o.hp && o.pack != null && o.pack === e.pack && ['path', 'roam', 'home'].includes(o.mode)) notice(F, o);
    return;
  }
  if (e.mode === 'path') {
    const q = e.way[e.leg];
    if (!q) { e.mode = 'roam'; e.anchor = { x: e.x, y: e.y, z: e.z }; return; }
    const yaw = yawTo(e, q), d = dist(e, q); face(e, yaw, .09); go(F, e, yaw, Math.min(e.pace, 3.4));
    if (!(e.best <= d + .02)) { e.best = d; e.wait = 0; } else e.wait += DT;
    if (d < 1.1 || e.wait > 5) { e.leg++; e.best = null; e.wait = 0; } // it cannot get there: on to the next
    return;
  }
  if (e.mode === 'home') {
    const yaw = yawTo(e, e.anchor); face(e, yaw, .09); go(F, e, yaw, 2.6);
    if (dist(e, e.anchor) < 2) { e.mode = 'roam'; e.wait = 1; }
    return;
  }
  // roam: a few steps, a look round, a few steps back
  if ((e.wait -= DT) <= 0) {
    e.wait = 1.4 + F.rand() * 2.6;
    e.stroll = F.rand() < .45 ? null : dist(e, e.anchor) > 5 ? yawTo(e, e.anchor) : F.rand() * 2 * PI - PI;
  }
  if (e.stroll != null) { face(e, e.stroll, .06); go(F, e, e.stroll, 1.15); }
}

// Bodies do not stand in one another.
function apart(F) {
  const list = F.enemies;
  for (let i = 0; i < list.length; i++) {
    const a = list[i]; if (!a.hp || a.peaceful) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j]; if (!b.hp || b.peaceful) continue;
      const x = b.x - a.x, z = b.z - a.z, need = a.r + b.r + .15, d2 = x * x + z * z;
      if (d2 >= need * need || d2 < 1e-6) continue;
      const push = Math.min(.035, (need - Math.sqrt(d2)) / 2), yaw = Math.atan2(x, z);
      if (!b.cue && b.rank <= a.rank) { const q = trace(F, b, yaw, push); b.x = q.x; b.y = q.y; b.z = q.z; }
      if (!a.cue && a.rank <= b.rank) { const q = trace(F, a, yaw + PI, push); a.x = q.x; a.y = q.y; a.z = q.z; }
    }
  }
}

export function crowd(F) {
  outlook(F);
  const p = F.player;
  let busy = 0; F.leads = 0;
  for (const e of F.enemies) { if (!e.hp || e.peaceful) continue; if (e.cue) busy++; if (e.rank && e.rest < .5 && !e.cue) F.leads++; }
  for (let i = 0; i < F.enemies.length; i++) {
    const e = F.enemies[i];
    e.px = e.x; e.pz = e.z;
    if (e.hp && !e.peaceful) tickStatuses(F, e);
    if (!e.hp || F.result) { if (e.cue) clear(F, e, e.cue); continue; }
    // You are somewhere else now: it makes room for who lives there.
    if (!e.rank && e.mode !== 'chase') { e.alone = dist(e, p) > AWAY ? (e.alone || 0) + DT : 0; if (e.alone > 6) { e.away = true; continue; } }
    if (e.mode === 'flee') { go(F, e, e.yaw, 7); if ((e.wait -= DT) <= 0) e.away = true; continue; }
    // A boss goes to its next part also while it lies: the time you won with a line must not run into a wall.
    if (e.boss) {
      const phase = e.hp > .7 * e.max ? 1 : e.hp > .35 * e.max ? 2 : 3;
      if (e.phase !== phase && !e.cue) { const { stagger } = e; changePhase(F, e, phase); if (e.broken) e.stagger = stagger; }
    }
    if (e.stun) { if (e.cue) clear(F, e, e.cue); continue; }
    if ((F.frame + e.no) % LOOK === 0) { const d = dist(e, p); e.sees = d < (e.mode === 'chase' || e.mode === 'notice' ? 21 : e.sight) && F.visible(e, p); }
    if (e.cue) { advance(F, e, e.cue); continue; }
    if (e.driven) { driven(F, e); continue; }
    if (e.mode !== 'chase') {
      if (e.mode !== 'notice' && aware(F, e)) notice(F, e);
      idle(F, e);
    } else busy = chase(F, e, busy);
  }
  apart(F);
}
