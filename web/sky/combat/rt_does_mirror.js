// 55 Mirror Self: for some seconds three copies of you fight beside you. Numbers: echo/rules/spells_more.js. No picture, no clock; the service plays it again.
//   F.hero.mirror is the first of them, F.hero.mirror.all are the three: each with its own place, blows and spells. What they share: until when they stay, how much
//   light they have together (pool), and who already stunned or threw an animal, so that a spell done three times does that once.
//   They stand on three sides and act one after another (ROLL), a volley and not one lump. Each is weak (EACH); together a fifth more than the one copy there was before.
//   Of each: it has no life, nothing can hit it and no animal looks at it: it stands in no list of the fight, only in F.hero.mirror.
//   It strikes by itself, a part of your own blow, and every basic or medium spell of yours that works it does again a moment later from its own place, at a fifth.
//   Do you strike, then it strikes with you: the same blow, a few ticks later. Only when you do something else it keeps its own rhythm.
//   To do that it borrows the fight for a moment (as): your place, your state, what flies and your numbers are then its own, and afterwards everything is yours
//   again. So a copied spell is the very same spell, and nothing of it reaches you: no charge, no life, no shield, no move. Only the animals are shared.
//   What it tells goes out as `mirror` ({ what, ev }), so nobody takes its spells for yours; what happens to an animal (hit, death ...) stays as it is, with mirror: true.
//   Never an ultimate, so never a copy of a copy.
//   When the fight ends before their time does, they stay with you (mirror_walk.js, only a picture) and join the next fight with what is left: leftOf(F) in rt_carry.js is the
//   moment in the time of the world at which they go, it stands beside your charges, and bring(F, seconds) sets them down again. The service counts both itself.
import { Math } from './rt_exact.js';
import { DT, clamp, dist, emit, spot, trace, turn, yawTo, soil } from './rt_space.js';
import { hit, runFields } from './rt_hits.js';
import { flight } from './rt_magic.js';
import { lightOf } from './rt_wand.js';
import { SPELLS, classOf, worthOf } from '../echo/rules/spells.js';

export const COPIES = 3, EACH = .2, LATE = 14, WAITS = 3, ROLL = 7; // how many · how strong a copied spell is · ticks after you · how many can wait their turn · ticks from one copy to the next
const ONLY_YOU = new Set([23, 25, 46]); // a shield, a globe of life, making friends: there is nothing to strike, it only makes the gesture
const FAR = { bow: 5.5, staff: 5, book: 4.5, wand: 5 }, CUT = [0, 14, 16.5, 25], TIME = [0, .32, .34, .48], AT = [0, .1, .11, .17]; // the rhythm of your own three cuts
const TO_ANIMAL = new Set(['hit', 'death', 'reaction', 'stagger', 'interrupt', 'spring', 'mend', 'call', 'phase', 'guard', 'seam', 'shaken', 'bonk', 'trick', 'glance', 'protected']);
const CLOSE = 4, ALONE = .8; // ticks after you that it winds up with you · seconds without a blow of yours before it strikes by itself
const SPEED = 6.4, STUCK = 36, WIDE = 1.9, GIANT = .75, ONCE = 1.5; // ONCE: seconds in which only one of them can stun or throw the same animal
const even = v => (Math.round(v * 65536) || 0) / 65536;
const alive = e => !!e && e.hp > 0 && !e.peaceful;
const SHARED = ['player', 'hero', 'stats', 'target', 'aim', 'fields', 'aids', 'events', 'companions'];

// What a blow does to a body beside taking life: stunned, down, thrown, shoved, hanging. The first copy that does it, does it; the others within that moment only hurt.
const HOLDS = ['stun', 'firm', 'down', 'fly', 'shove', 'aloft', 'hung', 'lift'], holds = e => { const o = { e, broken: e.broken, bared: e.bared, nerve: e.nerve }; for (const k of HOLDS) o[k] = e[k]; return o; };
function once(F, m, body) {
  for (const o of body) {
    const e = o.e; if (!(e.hp > 0) || e.broken > (o.broken || 0) || e.bared > (o.bared || 0) || e.nerve > (o.nerve || 0)) continue; // a guard that breaks, breaks
    if (!(e.stun > (o.stun || 0) || e.down > (o.down || 0) || e.fly && e.fly !== o.fly || e.shove && e.shove !== o.shove || e.aloft && e.aloft !== o.aloft)) continue;
    const who = m.pool.held.get(e); if (who && who.n !== m.n && F.t < who.until) { for (const k of HOLDS) e[k] = o[k]; } else m.pool.held.set(e, { n: m.n, until: F.t + ONCE });
  }
}
function as(F, m, f) {
  const body = F.enemies.map(holds), was = SHARED.map(k => F[k]), own = [m.p, m.h, m.stats, m.foe, m.p.yaw, m.fields, m.aids, m.events, []];
  SHARED.forEach((k, i) => { F[k] = own[i]; });
  try { f(); } finally { for (const k of ['fields', 'aids', 'events']) m[k] = F[k]; SHARED.forEach((k, i) => { F[k] = was[i]; }); }
  once(F, m, body);
  for (const ev of m.events) if (ev.type === 'finale') { const yaw = yawTo(F.player, ev.to); if (F.finale) F.finale.yaw = yaw; F.events.push({ ...ev, yaw, from: F.player }); } // FINALE: its blow ends the giant, but the long film is yours
  else if (ev.to !== m.p && (TO_ANIMAL.has(ev.type) || ev.type === 'shield')) F.events.push({ ...ev, mirror: true }); else F.events.push({ type: 'mirror', what: ev.type, copy: m.n, ev, x: ev.x, y: ev.y, z: ev.z, from: m.p, to: m.p, skill: 55, combo: 0, element: 'light' });
  // Its light: so much power on one body and it breaks, however fast you cast. Without it 18 seconds of spells were worth more than two other ultimates.
  for (const ev of m.events) if (ev.type === 'hit' && ev.to?.max) { const n = (m.pool.dealt.get(ev.to) || 0) + ev.amount / F.stats.attack / (ev.to.boss ? GIANT : 1); m.pool.dealt.set(ev.to, n); if (n >= m.light) { m.pool.until = Math.min(m.pool.until, F.t + .5); m.pool.spent = true; for (const q of m.all) q.wait.length = 0; } }
  m.events.length = 0;
}
const tell55 = (F, m, stage, more = {}) => emit(F, 'spell', m.p, { skill: 55, rank: m.rank, copy: m.n, stage, element: 'light', yaw: m.p.yaw, targets: [], at: { x: m.p.x, y: m.p.y, z: m.p.z }, ...more });

// Where the mirrors open: one on each side of you and one behind, a little aside, so that it hides you neither from the lens in front of you (scene.js) nor from the one
// behind you. Before a giant the lens stands behind your left shoulder, then all three open behind you. Never in a wall, over an edge or in each other, as far as there is room.
const DOORS = [[1.75, 2.3, 1.1], [-1.75, -2.3, -1.1], [-2.35, 2.35, 2.75]], BEHIND = [[-2.2, -1.7, -2.6], [2.2, 1.7, 2.6], [2.35, -2.35, 2.75]], ROUND = [.4, -.4, 1.2, -1.2, 2, -2, 2.8, -2.8];
export function doors(F, yaw) {
  const p = F.player, y = soil(F), out = [], giant = F.enemies.some(e => e.boss && e.hp > 0);
  for (let n = 0; n < COPIES; n++) {
    let best = null, most = -1;
    for (const [o, far] of [...(giant ? BEHIND : DOORS)[n].map(o => [o, n < 2 ? 1.3 : 2.4]), ...ROUND.map(o => [o, 1.2]), ...ROUND.map(o => [o, 2.2])]) {
      const at = trace(F, p, yaw + o, far, y), d = Math.min(dist(p, at), ...out.map(q => dist(q, at))); if (d > most + .05) { most = d; best = { ...at, side: o > 0 ? 1 : -1 }; } if (d > 1) break;
    }
    out.push(best);
  }
  return out;
}
export const door = (F, yaw) => doors(F, yaw)[0];
// How far from the animal it stands: as your weapon likes it, but nearer when you are nearer: then what you cast is meant for close by.
const away = (F, e) => Math.max(1.55, Math.min(FAR[F.stats.family] || 1.55, dist(F.player, e) - (e.boss ? WIDE : 0))) + (e.boss ? WIDE : 0);
// A free place on its own side of the animal: never in a wall, over an edge, or where you or another copy are.
const SIDES = [[1.57, 2.1, 1.05], [-1.57, -2.1, -1.05], [3.14, 2.6, -2.6]], BIG = [[.8, 1.1, 1.6], [-.8, -1.1, -1.6], [1.7, -1.7, 2.4]], ANY = [1.05, -1.05, 1.7, -1.7, 2.3, -2.3, Math.PI];
function place(F, m, e) {
  const far = away(F, e), y = Number.isFinite(F.floor(e.x, e.z, e.y)) ? F.floor(e.x, e.z, e.y) : e.y, you = yawTo(e, F.player);
  for (const near of [1.1, .7]) for (const k of [...(e.boss ? BIG : SIDES)[m.n], ...ANY]) { // of a giant the side you can see, close enough to you for a phone held upright
    const way = you + k, q = trace(F, e, way, far, y); // seen from you: always the same side first
    if (dist(q, e) > far - .3 && dist(q, F.player) > 1.1 && m.all.every(o => o === m || o.gone || dist(q, o.goal?.e === e ? o.goal : o.p) > near)) return { ...q, k };
  }
  return null;
}
// Too close to you or to a copy before it in the row (somebody walked, or was shoved): a small step aside, never through a wall.
function apart(F, m) {
  for (const o of [F.player, ...m.all.filter(o => o.n < m.n && !o.gone).map(o => o.p)]) {
    const gap = dist(m.p, o); if (gap >= .85) continue;
    const q = trace(F, m.p, gap > .02 ? yawTo(o, m.p) : 2.1 * m.n, Math.min(.85 - gap, .12), m.p.y); m.p.x = q.x; m.p.z = q.z; m.p.y = q.y;
  }
}
function walk(F, m) {
  const p = m.p, e = m.foe, near = e ? away(F, e) : 0;
  let goal = null;
  if (e) {
    const d = m.goal && Math.hypot(m.goal.ex - e.x, m.goal.ez - e.z);
    if (!m.goal || m.goal.e !== e || d > .8 || dist(m.goal, F.player) < .9 || F.t > m.goal.until) { const q = place(F, m, e); m.goal = q && { ...q, e, ex: e.x, ez: e.z, until: F.t + 1.2 }; }
    goal = m.goal;
  } else { m.goal = null; goal = trace(F, F.player, F.player.yaw + [1.75, -1.75, Math.PI][m.n], 1.5, soil(F)); }
  if (!goal) return;
  const left = dist(p, goal);
  if (left < .12) { m.stuck = 0; p.vx = p.vz = 0; return; }
  let to = goal;
  if (e && dist(p, e) < near + 3) { // round the animal, not through it
    const now = yawTo(e, p), turnTo = turn(yawTo(e, goal) - now); if (Math.abs(turnTo) > .7) to = spot(e, now + clamp(turnTo, -.6, .6), Math.max(near, Math.min(near + .8, dist(p, e))));
  }
  for (const me of [...m.all.filter(o => o !== m && !o.gone).map(o => o.p), F.player]) { // round you and the others, not through you
    const gap = dist(p, me), ahead = turn(yawTo(p, me) - yawTo(p, to)); if (gap < 1.15 && Math.abs(ahead) < 1.45) to = spot(me, yawTo(me, p) + (ahead > 0 ? 1 : -1) * .7, 1.1);
  }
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
    hit(F, e, (a.power || CUT[a.combo]) /* CHAIN: as strong as the blow it follows */ * s.share / EACH * edge, element, 55, { secondary: true, from: m.p }); // a tick: it breaks nothing off and makes nothing fall
    T.followed(F, a, [e]); // the twin cuts and swallows it copied
  });
}

// What your spells of this step ask of it. A spell counts from the moment it really works, so one you broke off is not copied.
function listen(F, m, T) {
  for (const ev of F.events) {
    if (ev.type === 'cast' && ev.skill && ev.skill !== 55 && classOf(ev.skill) !== 'ultimate' && m.wait.length < WAITS && F.t < m.pool.until && !m.pool.spent) m.wait.push({ id: ev.skill, at: F.t + (LATE + ROLL * m.n) * DT });
    if (ev.type === 'dodge' && !ev.skill && m.h.cloud) m.burst = true; // 19: where you leave a cloud, it leaves one at its own place
  }
  if (m.burst) { m.burst = false; as(F, m, () => T.clouded(F, { x: m.p.x, y: m.p.y, z: m.p.z })); }
}
// your own blow of this moment: it winds up with you
function follow(F, m) {
  const a = F.hero.action; if (a?.kind !== 'swing') return; m.last = F.t;
  if (a !== m.saw) { m.saw = a; m.cue = { at: F.t + (CLOSE + ROLL * m.n) * DT, combo: a.combo, power: a.bolt ? 0 : Math.min(a.power, CUT[3]) /* never the whole of a held blow */, contact: a.contact, duration: a.duration }; }
}
function begin(F, m, T) {
  const w = m.wait[0], a = m.h.action; if (!w || w.at > F.t + 1e-6 || m.h.hover) return;
  if (a && !(a.kind === 'swing' && a.pulses) && !(a.kind === 'channel' && a.paid)) return;
  if (F.t < m.pool.free - 1e-6) return; m.pool.free = F.t + 5 * DT; // one after another, also when one of them was still busy
  m.wait.shift(); if (m.foe) m.p.yaw = yawTo(m.p, m.foe);
  tell55(F, m, 'peak', { targets: m.foe ? [m.foe.id] : [], copied: w.id }); // the others see that it casts
  as(F, m, () => {
    if (a?.skill) T.stop(F);
    if (ONLY_YOU.has(w.id)) { m.h.action = { kind: 'cast', skill: w.id, only: true, t: 0, contact: .2, duration: .5, yaw: m.p.yaw, combo: 0, pulses: 0, charge: 0, s: {}, n: 0 }; return; }
    F.target = m.foe; T.open(F, w.id, m.p.yaw);
  });
}

function always(F, T) {
  const first = F.hero.mirror; if (!first || F.result) return;
  if (first.pool.again) { first.pool.again = false; for (const m of first.all) tell55(F, m, 'start', { time: first.pool.until, again: true }); } // for who looks on: here they stand
  for (const m of first.all) { if (!m.over) one(F, m, T); if (F.result) return; }
  if (first.all.every(m => m.over)) F.hero.mirror = null;
}
function one(F, m, T) {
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
      if (m.foe && F.t >= m.next && F.t < m.pool.until && dist(p, m.goal || p) < .5 && reach(F, m, m.foe)) {
        const cue = m.cue && F.t >= m.cue.at - 1e-6 && F.t < m.cue.at + .1 ? m.cue : null;
        if (cue || F.t >= m.last + ALONE) {
        m.cue = null; h.combo = cue ? cue.combo : h.combo % 3 + 1; p.yaw = yawTo(p, m.foe); p.vx = p.vz = 0; m.next = F.t + m.s.every * DT;
        h.action = { kind: 'swing', skill: 0, combo: h.combo, t: 0, contact: cue ? cue.contact : AT[h.combo], duration: cue ? cue.duration : TIME[h.combo], both: !!cue, power: cue?.power || 0, yaw: p.yaw, pulses: 0, next: Infinity };
        }
      }
    }
    if (!h.hover && !a?.skill) apart(F, m);
    if (h.hover && h.flight === 'hover' && h.hover > 1.6) h.hover = 1.6; // it has nothing to flee from
    p.x = even(p.x); p.z = even(p.z); p.yaw = even(p.yaw);
    if (F.t >= m.pool.until && !h.hover && (!h.action || F.t >= m.pool.until + 1.5)) { // what it had begun it still ends
      m.gone = true; h.action = null; for (const q of m.aids) q.until = F.t; tell55(F, m, 'end');
    }
  }
  if (F.result) return;
  if (h.prime[16] || h.prime[42] || h.storm || h.ward || h.cloud || m.aids.length) as(F, m, () => T.kept(F));
  if (m.fields.length) { as(F, m, () => runFields(F)); for (const q of [...m.aids, ...m.fields.filter(q => q.kind2)]) { q.x = even(q.x); q.z = even(q.z); q.yaw = even(q.yaw); } }
  else if (m.gone) m.over = true;
  if (m.gone && F.t > m.pool.until + 4) m.over = true;
}

export default { id: 55, stays: true, always, step(F, a, n, s, T) {
  a.pace = .3; if (n !== s.wind) return;
  T.works(F, a); set(F, a.yaw, a.rank, s, s.lasts * DT);
  for (const m of F.hero.mirror.all) tell55(F, m, 'start', { time: s.lasts * DT });
} };
// The three round you, for so many seconds.
function set(F, yaw, rank, s, time) {
  const h = F.hero, at = doors(F, yaw), pool = { until: F.t + time, spent: false, again: false, free: 0, dealt: new Map(), held: new Map() }, all = [];
  for (let n = 0; n < COPIES; n++) {
    const stats = Object.create(F.stats, { attack: { value: F.stats.attack * EACH * worthOf(h, 55) /* FULL */ }, leech: { value: 0 }, perk: { value: null }, shield: { value: F.stats.shield } });
    all.push({ n, all, pool, rank, s, stats, light: s.light * worthOf(h, 55), most: time, get until() { return pool.until; }, next: F.t + .5 + ROLL * n * DT, stuck: 0, goal: null, foe: null, wait: [], saw: null, cue: null, last: -9, fields: [], aids: [], events: [], gone: false, over: false,
      p: { x: even(at[n].x), y: at[n].y, z: even(at[n].z), yaw, vx: 0, vz: 0, ground: true },
      h: { copy: true, casts: h.casts || 0, /* the use they came with: PACKS, rt_border.js */ /* BAG: its crumbs are not yours */ hp: h.max, max: h.max, shield: 0, shieldMax: 0, action: null, combo: 0, comboTime: 0, dodge: 0, dodgeCd: 0, protection: 0, hover: 0, flight: null, safe: 0, speed: 1, cd: {}, overcharge: 0, answer: 0, charge: {}, full: {}, prime: {}, ward: null, rage: null, still: null, storm: null, cloud: null, hidden: 0, gust: 0 } });
  }
  h.mirror = all[0];
}
const LEAST = .5; // seconds: with less than that they do not begin another fight
export function bring(F, left) { // never longer than the spell itself, and only who carries it
  if (!F.stats.skills.includes(55) || !(left > LEAST)) return false; const rank = F.stats.ranks?.[55] || 1, s = { rank }; for (const [k, v] of Object.entries(SPELLS[55])) s[k] = Array.isArray(v) ? v[rank - 1] : v;
  set(F, even(F.player.yaw || 0), rank, s, Math.min(left, s.lasts * DT)); F.hero.mirror.pool.again = true; return true;
}
