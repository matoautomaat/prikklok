// 55 Mirror Self: for some seconds one copy of you fights beside you. Numbers: echo/rules/spells_more.js. No picture, no clock; the service plays it again.
//   It has no life, nothing can hit it and no animal looks at it: it stands in no list of the fight, only in F.hero.mirror.
//   It strikes by itself, a part of your own blow, and every basic or medium spell of yours that works it does again a moment later from its own place, at half.
//   Do you strike, then it strikes with you: the same blow, a few ticks later. Only when you do something else it keeps its own rhythm.
//   To do that it borrows the fight for a moment (as): your place, your state, what flies and your numbers are then its own, and afterwards everything is yours
//   again. So a copied spell is the very same spell, and nothing of it reaches you: no charge, no life, no shield, no move. Only the animals are shared.
//   What it tells goes out as `mirror` ({ what, ev }), so nobody takes its spells for yours; what happens to an animal (hit, death ...) stays as it is, with mirror: true.
//   Never an ultimate, so never a copy of a copy.
import { Math } from './rt_exact.js';
import { DT, clamp, dist, emit, spot, trace, turn, yawTo } from './rt_space.js';
import { hit, runFields } from './rt_hits.js';
import { flight } from './rt_magic.js';
import { lightOf } from './rt_wand.js';
import { classOf } from '../echo/rules/spells.js';

export const HALF = .5, LATE = 14, WAITS = 3; // how strong a copied spell is · ticks after you · how many can wait their turn
const ONLY_YOU = new Set([23, 25, 46]); // a shield, a globe of life, making friends: there is nothing to strike, it only makes the gesture
const FAR = { bow: 5.5, staff: 5, book: 4.5, wand: 5 }, CUT = [0, 14, 16.5, 25], TIME = [0, .32, .34, .48], AT = [0, .1, .11, .17]; // the rhythm of your own three cuts
const TO_ANIMAL = new Set(['hit', 'death', 'reaction', 'stagger', 'interrupt', 'spring', 'mend', 'call', 'phase', 'guard', 'seam', 'shaken', 'bonk', 'trick', 'glance', 'protected']);
const CLOSE = 4, ALONE = .8; // ticks after you that it winds up with you · seconds without a blow of yours before it strikes by itself
const SPEED = 6.4, STUCK = 36, WIDE = 1.9, GIANT = .75;
const even = v => (Math.round(v * 65536) || 0) / 65536;
const alive = e => !!e && e.hp > 0 && !e.peaceful;
const SHARED = ['player', 'hero', 'stats', 'target', 'aim', 'fields', 'aids', 'events', 'companions'];

function as(F, m, f) {
  const was = SHARED.map(k => F[k]), own = [m.p, m.h, m.stats, m.foe, m.p.yaw, m.fields, m.aids, m.events, []];
  SHARED.forEach((k, i) => { F[k] = own[i]; });
  try { f(); } finally { for (const k of ['fields', 'aids', 'events']) m[k] = F[k]; SHARED.forEach((k, i) => { F[k] = was[i]; }); }
  for (const ev of m.events) if (ev.to !== m.p && (TO_ANIMAL.has(ev.type) || ev.type === 'shield')) F.events.push({ ...ev, mirror: true }); else F.events.push({ type: 'mirror', what: ev.type, ev, x: ev.x, y: ev.y, z: ev.z, from: m.p, to: m.p, skill: 55, combo: 0, element: 'light' });
  // Its light: so much power on one body and it breaks, however fast you cast. Without it 18 seconds of spells were worth more than two other ultimates.
  for (const ev of m.events) if (ev.type === 'hit' && ev.to?.max) { const n = (m.dealt.get(ev.to) || 0) + ev.amount / F.stats.attack / (ev.to.boss ? GIANT : 1); m.dealt.set(ev.to, n); if (n >= m.s.light) { m.until = Math.min(m.until, F.t + .5); m.wait.length = 0; m.spent = true; } }
  m.events.length = 0;
}
const tell55 = (F, m, stage, more = {}) => emit(F, 'spell', m.p, { skill: 55, rank: m.rank, stage, element: 'light', yaw: m.p.yaw, targets: [], at: { x: m.p.x, y: m.p.y, z: m.p.z }, ...more });

// Where the mirror opens: beside you and a little behind, so that the lens in front of you sees both; before a giant the lens stands behind your left shoulder (scene.js), then behind you on the right.
export function door(F, yaw) {
  const p = F.player, y = F.hero.land ?? p.y; let best = null, most = -1;
  for (const o of F.enemies.some(e => e.boss && e.hp > 0) ? [-2.2, -1.7, -2.8, 2.2, 1.6, 2.8] : [1.75, -1.75, 2.6, -2.6, 1.1, -1.1]) {
    const at = trace(F, p, yaw + o, 1.2, y), d = dist(p, at); if (d > most + .05) { most = d; best = { ...at, side: o > 0 ? 1 : -1 }; } if (d > 1.1) break;
  }
  return best;
}
// How far from the animal it stands: as your weapon likes it, but nearer when you are nearer: then what you cast is meant for close by.
const away = (F, e) => Math.max(1.55, Math.min(FAR[F.stats.family] || 1.55, dist(F.player, e) - (e.boss ? WIDE : 0))) + (e.boss ? WIDE : 0);
// A free place beside or behind the animal: never in a wall, over an edge, or where you are.
function place(F, m, e) {
  const far = away(F, e), y = Number.isFinite(F.floor(e.x, e.z, e.y)) ? F.floor(e.x, e.z, e.y) : e.y, you = yawTo(e, F.player);
  for (const k of e.boss ? [.8, -.8, 1.3, -1.3, 1.7, -1.7, 2.3, -2.3, Math.PI] : [2.3, -2.3, 1.6, -1.6, Math.PI, 1.05, -1.05]) { // of a giant the side you can see, close enough to you for a phone held upright
    const way = you + k * m.side, q = trace(F, e, way, far, y); // seen from you: beside it or behind it, always the same side first
    if (dist(q, e) > far - .3 && dist(q, F.player) > 1.1) return { ...q, k: k * m.side };
  }
  return null;
}
function walk(F, m) {
  const p = m.p, e = m.foe, near = e ? away(F, e) : 0;
  let goal = null;
  if (e) {
    const d = m.goal && Math.hypot(m.goal.ex - e.x, m.goal.ez - e.z);
    if (!m.goal || m.goal.e !== e || d > .8 || dist(m.goal, F.player) < .9 || F.t > m.goal.until) { const q = place(F, m, e); m.goal = q && { ...q, e, ex: e.x, ez: e.z, until: F.t + 1.2 }; }
    goal = m.goal;
  } else goal = trace(F, F.player, F.player.yaw + 1.9 * m.side, 1.5, F.hero.land ?? F.player.y);
  if (!goal) return;
  const left = dist(p, goal);
  if (left < .12) { m.stuck = 0; p.vx = p.vz = 0; return; }
  let to = goal;
  if (e && dist(p, e) < near + 3) { // round the animal, not through it
    const now = yawTo(e, p), turnTo = turn(yawTo(e, goal) - now); if (Math.abs(turnTo) > .7) to = spot(e, now + clamp(turnTo, -.6, .6), Math.max(near, Math.min(near + .8, dist(p, e))));
  }
  const me = F.player, gap = dist(p, me), ahead = turn(yawTo(p, me) - yawTo(p, to)); // round you, not through you
  if (gap < 1.15 && Math.abs(ahead) < 1.45) to = spot(me, yawTo(me, p) + (ahead > 0 ? 1 : -1) * .7, 1.1);
  const yaw = yawTo(p, to), q = trace(F, p, yaw, Math.min(dist(p, to), SPEED * DT)), went = dist(p, q);
  p.vx = (q.x - p.x) / DT; p.vz = (q.z - p.z) / DT; p.x = even(q.x); p.z = even(q.z); p.y = q.y;
  p.yaw = e && left < 1 ? yawTo(p, e) : yaw;
  m.stuck = went < SPEED * DT * .3 && left > .6 ? m.stuck + 1 : 0;
  if (m.stuck > STUCK || left > 14) { // a wall between, or you went far away: it steps out of the light over there
    const from = { x: p.x, y: p.y, z: p.z }; p.x = even(goal.x); p.y = goal.y; p.z = even(goal.z); m.stuck = 0; tell55(F, m, 'land', { from });
  }
}
const reach = (F, m, e) => dist(m.p, e) < (FAR[F.stats.family] ? 9 : 2.5) + (e.boss ? WIDE + .4 : 0) && Math.abs(e.y - m.p.y) < 3 && F.visible(m.p, e);

function strike(F, m, T) {
  const a = m.h.action, e = m.foe, s = m.s, fam = F.stats.family, element = fam === 'book' ? 'shadow' : fam === 'staff' ? 'lightning' : fam === 'wand' ? lightOf(F.stats) : 'physical';
  a.pulses = 1; const edge = m.h.edge?.harder || 1;
  tell55(F, m, 'pulse', { targets: alive(e) && reach(F, m, e) ? [e.id] : [], n: a.combo, both: !!a.both });
  if (!alive(e) || !reach(F, m, e)) return;
  as(F, m, () => {
    hit(F, e, CUT[a.combo] * s.share / HALF * edge, element, 55, { secondary: true, from: m.p }); // a tick: it breaks nothing off and makes nothing fall
    T.followed(F, a, [e]); // the twin cuts and swallows it copied
  });
}

// What your spells of this step ask of it. A spell counts from the moment it really works, so one you broke off is not copied.
function listen(F, m, T) {
  for (const ev of F.events) {
    if (ev.type === 'cast' && ev.skill && ev.skill !== 55 && classOf(ev.skill) !== 'ultimate' && m.wait.length < WAITS && F.t < m.until && !m.spent) m.wait.push({ id: ev.skill, at: F.t + LATE * DT });
    if (ev.type === 'dodge' && !ev.skill && m.h.cloud) m.burst = true; // 19: where you leave a cloud, it leaves one at its own place
  }
  if (m.burst) { m.burst = false; as(F, m, () => T.clouded(F, { x: m.p.x, y: m.p.y, z: m.p.z })); }
}
// your own blow of this moment: it winds up with you
function follow(F, m) {
  const a = F.hero.action; if (a?.kind !== 'swing') return; m.last = F.t;
  if (a !== m.saw) { m.saw = a; m.cue = { at: F.t + CLOSE * DT, combo: a.combo, contact: a.contact, duration: a.duration }; }
}
function begin(F, m, T) {
  const w = m.wait[0], a = m.h.action; if (!w || w.at > F.t + 1e-6 || m.h.hover) return;
  if (a && !(a.kind === 'swing' && a.pulses) && !(a.kind === 'channel' && a.paid)) return;
  m.wait.shift(); if (m.foe) m.p.yaw = yawTo(m.p, m.foe);
  tell55(F, m, 'peak', { targets: m.foe ? [m.foe.id] : [], copied: w.id }); // the others see that it casts
  as(F, m, () => {
    if (a?.skill) T.stop(F);
    if (ONLY_YOU.has(w.id)) { m.h.action = { kind: 'cast', skill: w.id, only: true, t: 0, contact: .2, duration: .5, yaw: m.p.yaw, combo: 0, pulses: 0, charge: 0, s: {}, n: 0 }; return; }
    F.target = m.foe; T.open(F, w.id, m.p.yaw);
  });
}

function always(F, T) {
  const m = F.hero.mirror; if (!m || F.result) return;
  const p = m.p, h = m.h;
  if (!m.gone) {
    // whom you look at; else whoever is close
    m.foe = alive(F.target) && dist(F.target, F.player) < 16 ? F.target : F.enemies.filter(e => alive(e) && dist(p, e) < 12).sort((x, y) => dist(p, x) - dist(p, y))[0] || null;
    listen(F, m, T); follow(F, m); begin(F, m, T);
    const a = h.action;
    if (h.hover) as(F, m, () => flight(F, { attack: h.flight === 'glide' && h.hover < 3.5 && !!m.foe && dist(p, m.foe) < 2.6 })); // it rises and dives by itself
    if (a?.skill && !a.only) as(F, m, () => T.cast(F, {}));
    else if (a) { a.t += DT; p.yaw = a.yaw; if (a.kind === 'swing' && !a.pulses && a.t >= a.contact - 1e-8) strike(F, m, T); if (a.t >= a.duration - 1e-8) h.action = null; }
    else if (!h.hover) {
      walk(F, m);
      if (m.foe && F.t >= m.next && F.t < m.until && dist(p, m.goal || p) < .5 && reach(F, m, m.foe)) {
        const cue = m.cue && F.t >= m.cue.at - 1e-6 && F.t < m.cue.at + .1 ? m.cue : null;
        if (cue || F.t >= m.last + ALONE) {
        m.cue = null; h.combo = cue ? cue.combo : h.combo % 3 + 1; p.yaw = yawTo(p, m.foe); p.vx = p.vz = 0; m.next = F.t + m.s.every * DT;
        h.action = { kind: 'swing', skill: 0, combo: h.combo, t: 0, contact: cue ? cue.contact : AT[h.combo], duration: cue ? cue.duration : TIME[h.combo], both: !!cue, yaw: p.yaw, pulses: 0, next: Infinity };
        }
      }
    }
    if (h.hover && h.flight === 'hover' && h.hover > 1.6) h.hover = 1.6; // it has nothing to flee from
    p.x = even(p.x); p.z = even(p.z); p.yaw = even(p.yaw);
    if (F.t >= m.until && !h.hover && (!h.action || F.t >= m.until + 1.5)) { // what it had begun it still ends
      m.gone = true; h.action = null; for (const q of m.aids) q.until = F.t; tell55(F, m, 'end');
    }
  }
  if (F.result) return;
  if (h.prime[16] || h.prime[42] || h.storm || h.ward || h.cloud || m.aids.length) as(F, m, () => T.kept(F));
  if (m.fields.length) { as(F, m, () => runFields(F)); for (const q of [...m.aids, ...m.fields.filter(q => q.kind2)]) { q.x = even(q.x); q.z = even(q.z); q.yaw = even(q.yaw); } }
  else if (m.gone) F.hero.mirror = null;
  if (m.gone && F.t > m.until + 4) F.hero.mirror = null;
}

export default { id: 55, stays: true, always, step(F, a, n, s, T) {
  a.pace = .3; if (n !== s.wind) return;
  const h = F.hero, at = door(F, a.yaw);
  T.works(F, a);
  const time = s.lasts * DT, stats = Object.create(F.stats, { attack: { value: F.stats.attack * HALF }, leech: { value: 0 }, perk: { value: null }, shield: { value: F.stats.shield } });
  h.mirror = { rank: a.rank, s, stats, side: at.side, until: F.t + time, most: time, next: F.t + .5, stuck: 0, goal: null, foe: null, wait: [], dealt: new Map(), saw: null, cue: null, last: -9, fields: [], aids: [], events: [], gone: false, spent: false,
    p: { x: even(at.x), y: at.y, z: even(at.z), yaw: a.yaw, vx: 0, vz: 0, ground: true },
    h: { copy: true, /* BAG: its crumbs are not yours */ hp: h.max, max: h.max, shield: 0, shieldMax: 0, action: null, combo: 0, comboTime: 0, dodge: 0, dodgeCd: 0, protection: 0, hover: 0, flight: null, safe: 0, speed: 1, cd: {}, overcharge: 0, answer: 0, charge: {}, full: {}, prime: {}, ward: null, rage: null, still: null, storm: null, cloud: null, hidden: 0, gust: 0 } };
  tell55(F, h.mirror, 'start', { time });
} };
