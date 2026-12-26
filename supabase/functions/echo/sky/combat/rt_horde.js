// THE HUNDRED WICKS: the crowd. When who arrives, who may strike, when a hall is clear. Only runs when F.horde stands: hunts and
// giants never come here. No clock, no picture, no F.rand for waves and drops: the service plays the same recording again.
//
// ---- AGREEMENT between rules (R) and monsters (M). Change it only together. -------------------------------------------------
// TICKET, made by echo/rules/wicks.js, read by profile_wicks.js:
//   { version, map, seed, kind: 'arena'|'dungeon'|'boss', stage, hall, plan, load: { alive, busy, total, helpers },
//     waves: [{ at, chamber, small, other: how many come, kinds: [[id, weight], ...], elite: [{ id, props: ['smoulder'|'dome'|'toll'] }] }],
//     life: { small, other, elite, boss }, expect, stats, hp, charge, run }
//   at: seconds after the hall (dungeon: after its chamber) begins. expect: the life a player has at this stage; "8%" is 8% of that.
//   life: the life of a small one; other = how many times the life in KINDS counts; elite and boss: their whole life.
// RT_DEMONS.JS (M). F.horde.expect * share = damage.
//   KINDS[id] = { role: 'small'|'other'|'elite'|'boss', points: 1|2|3, far: bool, life, speed, r, keep }
//       points: attack points, 3 = heavy. far: strikes from far away. life: with small ones 1, else its life in stage 1.
//       r: half its width in metres. keep: how far from you it likes to stand.
//   think(F, e)   one demon that is NOT in a blow, once a step. It walks and begins its blow itself. It has already been turned to you,
//                 its rest has been counted down, and e.near (metres to you) and e.sees are fresh. Where to stand: F.horde.place(e).
//   blow(F, e)    the same while e.blow stands (any object of yours). Put it to null when the blow is over: the points go back by themselves.
//   fall(F, e)    once, in the step in which it falls (blister: burst). Not needed for cinder and other gifts.
//   A mark on the floor is an entry of F.warnings as rt_threats.js makes them: { source: e, element, move, damage, progress, locked, at,
//   kind: 'disc'|'lane'|'cone'|'ring', x, y, z, range, ... }; harm with hurt(F, mark) of rt_hits.js.
// RT_DEMON_BOSS.JS (M).
//   bossStep(F, e)          instead of think and blow for a boss
//   worth(e)                how many times a blow counts now (open: 1.5; untouchable: 0)
//   border(F, e, amount)    how much of a blow may still go off his life: what goes beyond the border of a phase is lost
// WHAT R GIVES (F.horde):
//   ask(e, points, heavy, far)  before a blow. true: go; the points stay with e until e.blow is null, or it falls or is stunned
//   call(kind, places)          helpers stand up at places [{ x, z }], at most load.helpers alive, with one blow of life. -> how many came
//   place(e)                    { x, z } where it should walk to in the ring round you
//   alive, left, fallen, clear (time of the last kill or 0), fury (0, 1, 2), stage, expect, half (half the hall), at (its middle)
// A newcomer has e.born > 0 (seconds left): it cannot hit or be hit and think is not called.
// EVENTS that M draws. Each has type, x, y, z and:
//   arrive { list: [{ id, x, z }], time }  a clump glows in the floor; it stands up after `time` seconds
//   burst  { range, element, power }       a circle that goes off: cinder, blister
//   ring   { range, element }              a ring that runs out to range
//   gift   { id, rank, shape, to }         a gift works (shape: the same shapes as warnings; to: a body or null)
//   union  { id }                          two gifts became one
//   drop   { item: { slot, id, q }, n }    a column of light; take { n, item } it is picked up
//   clear  {}  chest { open }  door { i, sign }  the quiet part
//   phase  { from, phase }  arena { change }  open { from, seconds }  the boss
// Lasting things the picture reads every frame instead: F.horde.glow (clumps to come), F.gifts.candles, F.horde.drops, F.horde.doors, F.horde.chest.
// IDS: wickimp wickblister wickcantor wickslag wicktoller wicklamp wickpurse (wickwarden wicktwin wickkite) knell ozmarel vhorrak vesper
// -----------------------------------------------------------------------------------------------------------------------------
import { Math } from './rt_exact.js';
import { hash, pick, rng } from '../echo/rules/rand.js';
import { XP } from '../echo/rules/wicks.js';
import { choose, costOf, offer } from '../echo/rules/wicks_gifts.js';
import { strengthOf } from '../echo/rules/wicks.js';
import { DT, clamp, dist, emit, turn, yawTo } from './rt_space.js';
import { tickStatuses } from './rt_hits.js';
import { enemy } from './rt_threats.js';
import { rate } from './rt_walk.js';
import { needOf, storeOf, classOf } from './rt_spells.js';
import { KINDS, blow, fall, think } from './rt_horde_stand.js'; // until rt_demons.js of M is there
import { gifts } from './rt_gifts.js';

export const CROWD = {
  points: [3, 4, 5, 6, 6], far: 2, // attack points at a time in stage 1, 2 ...; how many may strike from far away
  glow: .8, born: .35, // seconds: the floor glows before a clump stands up; and then it cannot be hit or hit you yet
  clump: [6, 8], near: 5.5, // how many come together, never nearer to you than this
  gap: [.15, .4], // seconds between the beginnings of two small blows, and after a larger one
  ring: [[6, 1.95], [10, 4.4]], out: 8, // places round you: how many, at how many metres; and for who strikes from afar
  fury: 40, worse: 60, end: 75, fast: 1.3, harder: 1.5, // seconds
  corpse: 60, quiet: 1.1, // steps a fallen one stays in the list; seconds after the last one before the hall ends
};
const LIMIT = { hit: [30, 15], burst: [6, 60], chain: [4, 60], react: [2, 15] }; // so many in so many steps
export const FIELDS = 14;
const GRID = 65536, even = v => (Math.round(v * GRID) || 0) / GRID;

export function openHorde(F, T) {
  const R = rng(hash(T.seed, 'waves')), life = T.life, waves = T.waves.map(w => ({ ...w })), run = F.run = { ...T.run, gifts: { ...T.run.gifts }, skills: F.stats.skills, ranks: F.stats.ranks, stage: T.stage };
  const at = { x: T.at.x, y: T.at.y, z: T.at.z }, half = T.half, used = {}, seats = [];
  let next = 0, ready = 0, clock = 0, end = 0;
  const kindOf = e => KINDS[e.species], living = () => { let n = 0; for (const e of F.enemies) if (e.hp > 0) n += e.role === 'elite' ? 2 : 1; return n; };
  const ghost = enemy({ id: 'w0', species: 'wickimp', max: 1, hp: 0, dummy: true, ...at }, 0); // whom the bars and the lens may ask for when nobody stands
  const H = F.horde = {
    ticket: T, stage: T.stage, expect: T.expect, half, at, fury: 0, clear: 0, fallen: 0, alive: 0, left: 0, time: 0, glow: [], drops: [], doors: [], chest: null, ghost,
    // How often something may happen: what is over the limit is dropped, not kept.
    may(what) { const [most, steps] = LIMIT[what], w = Math.floor(F.frame / steps), u = used[what] ||= { w: -1, n: 0 }; if (u.w !== w) { u.w = w; u.n = 0; } return u.n < most && !!++u.n; },
    ask(e, points = 1, heavy = false, far = false) {
      if (e.blow || !(e.hp > 0) || F.t < ready) return false;
      let sum = 0, great = 0, away = 0;
      for (const q of F.enemies) if (q !== e && q.hp > 0 && q.points > 0) { sum += q.points; if (q.great) great++; if (q.afar) away++; }
      if (!H.fury && sum + points > (CROWD.points[H.stage - 1] ?? 6) || heavy && great || far && away >= CROWD.far) return false;
      e.points = points; e.great = heavy; e.afar = far; ready = F.t + CROWD.gap[points > 1 ? 1 : 0]; return true;
    },
    place(e) {
      const s = e.seat; if (!s) return { x: e.x, z: e.z };
      const p = F.player, most = half - .8; return { x: clamp(p.x + Math.sin(s.yaw) * s.far, at.x - most, at.x + most), z: clamp(p.z + Math.cos(s.yaw) * s.far, at.z - most, at.z + most) };
    },
    call(kind, places) {
      let n = 0; for (const q of F.enemies) if (q.hp > 0 && q.called) n++;
      let came = 0; for (const q of places) if (n + came < T.load.helpers) { stand({ id: 'w' + ++next, species: kind, x: q.x, z: q.z }, true); came++; }
      return came;
    },
  };
  function stand(q, called = false) {
    const K = KINDS[q.species], small = K.role === 'small', max = called ? 1 : Math.round(small ? life.small * K.life : K.life * (life[K.role] || 1)), y = F.floor(q.x, q.z, at.y);
    const e = enemy({ id: q.id, species: q.species, like: K.like, x: even(q.x), y: Number.isFinite(y) ? y : at.y, z: even(q.z), yaw: even(yawTo(q, F.player)), max, level: H.stage }, 0);
    Object.assign(e, { demon: true, role: K.role, index: next % 8, wide: K.r, born: CROWD.born, rest: .2 + .1 * (next % 5), blow: null, points: 0, great: false, afar: false, seat: null, near: dist(q, F.player), chills: 0, touch: 0, touch2: 0, bye: 0, called });
    F.enemies.push(e); return e;
  }
  // A clump comes from one side: a heap of six to eight round one place, on the floor, not in a pillar and not on top of you.
  function clump(n) {
    const p = F.player, w = waves.find(q => q.small + q.other > 0 && (q.at <= H.time || !H.alive)); if (!w) return;
    let best = null, most = -1; for (let k = 0; k < 10; k++) { // ten places along the edge; of three that are far enough one is thrown
      const a = R() * 2 * Math.PI, x = at.x + Math.sin(a) * (half - 2.6), z = at.z + Math.cos(a) * (half - 2.6), d = Math.min(dist(p, { x, z }), 9) + R() * 2; if (d > most) { most = d; best = { x, z, a }; }
    }
    const kinds = id => KINDS[id].role === 'small', list = [], sum = Math.min(n, w.small + w.other), turnTo = R() * 6.28;
    for (let i = 0; i < sum; i++) {
      const other = w.other > 0 && (!w.small || (H.fallen + H.alive > 3 || i > 3) && R() < w.other / (w.small + w.other) * 1.6), kind = pick(R, w.kinds.filter(([id]) => kinds(id) !== other), q => q[1]) || w.kinds[0]; if (other) w.other--; else w.small--;
      const r = .55 + .62 * Math.sqrt(i), a = turnTo + 2.39996 * i, most = half - .9; let x = clamp(best.x + Math.sin(a) * r, at.x - most, at.x + most), z = clamp(best.z + Math.cos(a) * r, at.z - most, at.z + most);
      for (const [u, v, s] of T.pillars) { const o = { x: at.x + u, z: at.z + v }, d = dist(o, { x, z }), need = s + .55; if (d < need) { const way = d > .01 ? yawTo(o, { x, z }) : yawTo(o, at); x = o.x + Math.sin(way) * need; z = o.z + Math.cos(way) * need; } }
      list.push({ id: 'w' + ++next, species: kind[0], x: even(x), z: even(z) });
    }
    const g = { list, x: best.x, y: at.y, z: best.z, time: CROWD.glow, all: CROWD.glow }; H.glow.push(g); emit(F, 'arrive', g, { list, time: CROWD.glow });
  }
  function arrivals() {
    H.left = 0; for (const w of waves) H.left += w.small + w.other;
    let soon = 0; for (const g of H.glow) soon += g.list.length;
    if (H.left && !H.fury && !H.glow.length && H.alive + soon <= T.load.busy - CROWD.clump[0] + 1) {
      if (!H.time) { clump(Math.min(T.load.alive, 5)); clump(T.load.alive - 5); } // two heaps at once: the hall wakes
      else clump(Math.min(CROWD.clump[0] + Math.floor(R() * (CROWD.clump[1] - CROWD.clump[0] + 1)), T.load.busy - H.alive + 2));
    }
    for (let i = 0; i < H.glow.length; i++) {
      const g = H.glow[i]; g.time = Math.max(0, g.time - DT);
      if (g.time < 1e-8 && H.alive + g.list.length <= T.load.busy + 1) { for (const q of g.list) stand(q); H.alive += g.list.length; H.glow.splice(i--, 1); }
    }
  }
  // Everybody has a place in the ring round you: the nearest ones close by, the others behind them, evenly round. Four times a second.
  function seat() {
    const p = F.player, list = F.enemies.filter(e => e.hp > 0 && !(e.born > 0)).sort((a, b) => a.near - b.near || a.index - b.index); seats.length = 0;
    for (const [n, far] of CROWD.ring) for (let k = 0; k < n; k++) seats.push({ yaw: k * 2 * Math.PI / n, far, free: true });
    for (const e of list) {
      const own = yawTo(p, e); if (kindOf(e).far) { e.seat = { yaw: own, far: kindOf(e).keep || CROWD.out }; continue; }
      let best = null, least = Infinity; for (const s of seats) if (s.free) { const c = Math.abs(turn(s.yaw - own)) + (s.far > 3 ? 9 : 0); if (c < least) { least = c; best = s; } }
      if (best) { best.free = false; e.seat = { yaw: best.yaw, far: best.far > 3 ? best.far : Math.max(best.far - .5, kindOf(e).keep || 0) }; }
    }
  }
  function grow(points) {
    run.xp += points; let up = 0;
    while (run.xp >= costOf(run.level)) { run.xp -= costOf(run.level); run.level++; up++; }
    if (!up) return;
    H.owed = (H.owed || 0) + up; refresh(5 * up); emit(F, 'level', F.player, { level: run.level });
  }
  // What a level or a choice changes comes from the one table that the service has too.
  function refresh(more = 0) { const { skills, ranks, ...s } = strengthOf(run); Object.assign(F.stats, s); F.hero.max = s.hp; if (more) F.hero.hp = Math.min(s.hp, F.hero.hp + more); }
  function ask() { if (!H.owed || F.wait || F.result) return; const cards = offer(run, run.offers); H.owed--; if (!cards.length) return ask(); F.wait = { kind: 'level', level: run.level - H.owed, cards }; }
  F.wait = null; F.picks = ''; F.hero.hp = Math.max(1, Math.min(F.hero.max, T.hp));
  F.pick = i => {
    const c = F.wait?.cards[i]; if (!c) return false;
    F.wait = null; F.picks += i; run.offers++; choose(run, c);
    if (c.kind === 'spell') { const need = needOf(c.id, F.stats.cdr), h = F.hero; if (c.rank === 1) { h.charge[c.id] = classOf(c.id) === 'ultimate' ? need * .5 : need * storeOf(c.id); h.full[c.id] = classOf(c.id) === 'ultimate' ? 0 : 1; } }
    ask(); return true;
  };
  H.felled = e => {
    e.blow = null; e.points = 0; e.bye = F.frame + CROWD.corpse; H.fallen++; fall(F, e); grow(XP[e.role] || 1);
  };
  H.step = () => { // once a step, after everybody has moved and the gifts have done theirs
    H.alive = living(); H.time += DT; clock = H.time; if (F.result) return;
    if (F.frame % 15 === 1) seat();
    if (clock >= CROWD.end) { F.result = 'escape'; return; }
    if (clock >= CROWD.worse && H.fury < 2) { H.fury = 2; H.expect = T.expect * CROWD.harder; } else if (clock >= CROWD.fury && !H.fury) { H.fury = 1; H.glow.length = 0; }
    arrivals();
    for (let i = F.enemies.length - 1; i >= 0; i--) if (F.enemies[i].bye && F.frame >= F.enemies[i].bye) F.enemies.splice(i, 1);
    if (!(F.primary?.hp > 0) || F.primary !== F.target && F.target?.hp > 0) F.primary = F.target?.hp > 0 ? F.target : F.enemies.find(e => e.hp > 0) || ghost;
    if (!H.alive && !H.glow.length && (!H.left || H.fury)) { if (!H.clear) { H.clear = F.t; end = F.t + CROWD.quiet; emit(F, 'clear', F.player); } }
    if (H.clear && F.t >= end) F.result = 'win'; else ask();
  };
  H.gifts = gifts(F);
  F.pack = true; F.primary = ghost; F.target = null; H.time = 0; arrivals(); H.time = DT;
  return H;
}

// One demon, once a step (rt_threats.js act). Everything that all of them share happens here; what it wants is M's.
export function demon(F, e) {
  const H = F.horde, p = F.player;
  if (e.hp > 0) tickStatuses(F, e);
  if (!(e.hp > 0) || e.stun > 0 || F.result) {
    if (e.blow || e.points) { e.blow = null; e.points = 0; for (let i = F.warnings.length - 1; i >= 0; i--) if (F.warnings[i].source === e) F.warnings.splice(i, 1); }
    return;
  }
  if (e.born > 0) { e.born = Math.max(0, e.born - DT); return; }
  const k = H.fury ? CROWD.fast : 1; e.rate = k; e.rest -= rate(e); e.near = even(dist(p, e));
  if (!e.blow) { const round = turn(yawTo(e, p) - e.yaw); e.yaw += round < 1e-6 - Math.PI ? .12 : clamp(round, -.12, .12); }
  if (e.sees === undefined || (F.frame + e.index) % 8 === 0) e.sees = F.visible(e, p, true);
  if (e.blow) blow(F, e); else think(F, e);
  if (!e.blow) e.points = 0;
}
