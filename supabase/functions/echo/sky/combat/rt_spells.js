// What the spells do in a fight. Classes, powers and ranks: echo/rules/spells.js. No picture, no clock: the same
// calls replay on the server, every choice comes from the fight itself. Every beat of every spell is one event, `spell`:
// {skill, rank, stage, yaw, targets: [ids], at}. stage: wind, start, pulse, peak, land, break, end.
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { SPELLS, FORCE, forceOf, POINTS, CHARGE, needOf, storeOf, isUltimate, chargesIn, CHARGES, FULL_COSTS, worthOf } from '../echo/rules/spells.js';
import { SKILLS } from './rt_skills.js';
import { DT, clamp, contains, disc, dist, emit, follow, lane, spot, tick, trace, turn, yawTo, soil } from './rt_space.js';
import { field, heal, hit, hold } from './rt_hits.js';
import { blink, takeOff } from './rt_magic.js';
import { DOES } from './rt_more.js';
import { WAND } from './rt_wand.js';
import { flinch } from './rt_flinch.js'; // FLINCH
import { broad } from './rt_broad.js';
import { answer } from './rt_added.js'; // BAG
import { refusedTwo } from './rt_does_two.js'; // SPELLS-TWO
import { foresee, whole, may, end } from './rt_finale.js'; // FINALE
import { star } from './rt_full.js'; // FULL
export * from '../echo/rules/spells.js';

const BODY = .35, BIG = .95; // floor there must be behind a body; how much wider a boss is
const GIANT = new Set(['nian', 'krakel', 'diepbek', 'donderwiek', 'holle']);
const PATIENCE = 2.6; // so many seconds without a blow of its own, and no spell stops an animal any more
const STEP = 9 * Math.PI / 180;
export const rankIn = (F, id) => F.stats.ranks?.[id] || 1;
const at = (v, r) => Array.isArray(v) ? v[r - 1] : v;
export const sum = (F, id) => { // the numbers of one spell at the rank you have
  const r = rankIn(F, id), out = { rank: r };
  for (const [k, v] of Object.entries(SPELLS[id])) out[k] = at(v, r);
  return out;
};
export const alive = e => e && e.hp > 0 && !e.peaceful;
const ids = l => l.map(e => e.id);
const foesOf = F => F.enemies.filter(alive);

function tell(F, id, stage, to, more = {}) {
  emit(F, 'spell', to, { skill: id, rank: rankIn(F, id), stage, element: SKILLS[id].element, yaw: F.hero.action?.yaw ?? F.aim,
    targets: [], at: { x: to.x, y: to.y, z: to.z }, ...more });
}

// ---- charging ----
// h.charge[id]: points. Only a blow of your weapon and a perfect dodge fill it (POINTS), whichever spells you carry: each fills by itself.
const even = v => (Math.round(v * 65536) || 0) / 65536;
export const usesNow = (F, id) => Math.floor((F.hero.charge[id] || 0) / needOf(id, F.stats.cdr, F.stats.up?.[id]) + 1e-6);
export const gemsNow = (F, id) => chargesIn(id, F.hero.charge[id] || 0, needOf(id, F.stats.cdr, F.stats.up?.[id])); // CHARGES
export function charge(F, points) { if (F.horde) points *= FORCE.soon; // WICKS
  const h = F.hero;
  for (const id of F.stats.skills) if (SPELLS[id]) h.charge[id] = Math.min(needOf(id, F.stats.cdr, F.stats.up?.[id]) * storeOf(id, F.stats.up?.[id]), (h.charge[id] || 0) + points);
}
export const chargeStart = (skills, cdr = 0, more = 0) => Object.fromEntries(skills.filter(id => SPELLS[id]).map(id => [id, Math.min(needOf(id, cdr) * storeOf(id), needOf(id, cdr) * CHARGE[SPELLS[id].class].start + more)])); // BAG: more
const spend = (F, id, n = 1) => { F.hero.charge[id] = Math.max(0, (F.hero.charge[id] || 0) - n * needOf(id, F.stats.cdr, F.stats.up?.[id])); };
export const nearly = (F, id) => !F.hero.rage && (F.hero.charge[id] || 0) + POINTS.third >= needOf(id, F.stats.cdr, F.stats.up?.[id]); // a cut away from it

// Who stands in this shape, nearest first, the one you look at before all. Never through a wall.
function within(F, s, n = Infinity, first = F.target) {
  return foesOf(F).filter(e => contains(e.boss ? { ...s, range: s.range + broad(e) } : s, e) && Math.abs(e.y - s.y) < 3 && F.visible(s, e))
    .sort((a, b) => (b === first) - (a === first) || dist(s, a) - dist(s, b)).slice(0, n);
}
const reachable = (F, e, far) => alive(e) && dist(F.player, e) <= far + (e.boss ? BIG : 0) && F.visible(F.player, e);

function blow(F, e, id, power, flags = {}) {
  const before = e.hp;
  hit(F, e, power, SKILLS[id].element, id, { stagger: clamp(power * .3, 1, 24), ...flags });
  return before - e.hp;
}

// ---- falling, flying ----
// A body goes some way over the ground, step by step: never over an edge, never through a wall. An animal that was held a
// moment ago stands firm: it goes less far and does not fall; so does one that has waited too long for its turn. Whoever has chosen its line already is not moved out of it.
export function send(F, e, id, yaw, far, { down = 0, high = 0, wall = 0 } = {}) {
  if (!alive(e)) return false;
  const wild = e.idle > PATIENCE, fell = down > 0 && !wild && (id ? hold(e, down) : flinch(F, e, down) /* the great bolt of the wand */), chosen = e.cue && e.cue.t >= e.cue.duration * e.cue.lock;
  let way = far;
  if (e.stationary || e.dummy || GIANT.has(e.boss) || wild || !fell && chosen) way = 0;
  else if (down && !fell) way = 0; // or a gale after a gale would keep it away for good
  else if (e.boss || e.leads) way *= .4;
  if (fell) { e.down = down; e.shove = null; }
  if (way > 0 || fell && high) {
    const time = Math.max(fell && high ? (id ? 24 : 20) * DT : 10 * DT, way / 11);
    e.fly = { yaw, left: way, time, most: time, high: fell ? high : 0, skill: id, wall };
  }
  return fell;
}
function flying(F, e) {
  const f = e.fly; if (!f) return;
  if (!e.hp) { e.fly = null; return; }
  const step = f.left * Math.min(1, DT / f.time);
  if (step > 0) {
    const q = trace(F, e, f.yaw, step + BODY), room = dist(e, q) - BODY;
    if (room < step - 1e-6) {
      if (room > 0) Object.assign(e, trace(F, e, f.yaw, room));
      const p = spot(e, f.yaw, .7), solid = Number.isFinite(F.floor(p.x, p.z, e.y)); // a wall, or the edge of the island
      f.left = 0;
      if (f.wall) { tell(F, f.skill, 'land', e, { targets: [e.id], wall: solid }); if (solid) blow(F, e, f.skill, f.wall, { secondary: true }); f.told = true; }
    } else { Object.assign(e, trace(F, e, f.yaw, step)); f.left -= step; }
  }
  f.time -= DT;
  if (f.high) { const k = clamp(1 - f.time / f.most, 0, 1); e.lift = f.high * 4 * k * (1 - k); }
  if (f.time < 1e-8) {
    if (f.high) e.lift = 0;
    if (f.wall && !f.told) tell(F, f.skill, 'land', e, { targets: [e.id], wall: false });
    e.fly = null;
  }
}

// ---- beginning, breaking off, ending ----
// GREAT: several ultimates can wait, but the next one only begins when the last has completely ended: its action, what still falls or burns after it, or what stays
// (the bear, the mirror and the courier say that themselves). OVER: steps from the moment it works until its last blow has landed, for every rank (tests/sky/charges.test.mjs measures them).
export const OVER = { 8: 212, 37: 20, 40: 8, 47: 162, 48: 136, 49: 228, 53: 118, 55: 14, 57: 284, 58: 304, 59: 206, 60: 316, 61: 290, 64: 220, 65: 262, 66: 222, 67: 164 };
export const busyWith = (F, id) => isUltimate(id) && (F.hero.action?.skill === id || F.hero.great?.id === id && F.t < F.hero.great.until - 1e-8);
// Why it cannot begin now, or ''. short: not charged yet.
export function refused(F, id, aim) {
  const h = F.hero, s = sum(F, id), e = F.target;
  if (h.rage) return 'again'; // a bear knows only its claws
  if (busyWith(F, id)) return 'again'; // GREAT: one use at a time, however often you press
  if (!usesNow(F, id)) return 'short';
  const two = refusedTwo(F, id, s, within); if (two) return two; // SPELLS-TWO
  if ([1, 43, 46].includes(id) && !reachable(F, e, s.reach)) return 'far';
  if (id === 55 && h.mirror?.all.some(m => !m.gone)) return 'again'; // MIRROR: three, never more
  if (id === 59 && h.courier) return 'again'; // COURIER: exactly one
  if (id === 46 && e.again > F.t || id === 19 && h.cloud || id === 1 && h.storm) return 'again';
  if ((id === 20 || id === 28 || id === 9) && h.hover) return 'again';
  return '';
}
export function openSpell(F, id, aim) {
  const h = F.hero, p = F.player, s = sum(F, id), held = id === 43 || id === 46;
  const first = isUltimate(id) && gemsNow(F, id) >= CHARGES && may(F) ? star(F) : null; if (first) { F.target = first; aim = yawTo(p, first); } if (h.filmed) h.filmed[id] = false; // FULL
  const a = { kind: held ? 'channel' : 'cast', skill: id, rank: s.rank, n: -1, t: -DT, duration: s.busy * DT, contact: s.wind * DT, yaw: aim, aim,
    combo: 0, next: Infinity, pulses: 0, paid: false, charge: 0, s, aimed: Math.abs(turn(aim - (F.target ? yawTo(p, F.target) : aim))) > .6,
    target: [1, 43, 46].includes(id) ? F.target : null, list: [] };
  h.action = a;
  const more = { time: s.wind * DT };
  if (id === 8) { a.at = place(F, a); Object.assign(more, { at: a.at, radius: s.blast }); a.chase = !a.aimed && F.target; }
  if (id === 37) more.reach = s.reach;
  if (id === 45) a.at = more.at = beside(F, aim + 1.1, 1.2);
  if (id === 46) { a.need = needs(F, a.target); more.time = a.need * DT; more.targets = [a.target.id]; }
  tell(F, id, 'wind', p, more);
  if (first) a.full = true; if (!first || !whole(F, a, first, FULL)) { a.full = false; foresee(F, a, s, within); } // FINALE, FULL
  return a;
}
export const finish = F => end(F, works, FULL); // FINALE: the first thing of the step after its film
// It really works from here on: one use is gone, and it counts for your rank.
function works(F, a) {
  a.paid = true; a.pulses++;
  spend(F, a.skill, a.full ? FULL_COSTS : 1); if (isUltimate(a.skill)) F.hero.casts = (F.hero.casts || 0) + 1 /* PACKS: greatLeft in rt_herd.js */, F.hero.great = { id: a.skill, until: F.t + (OVER[a.skill] || 0) * DT }; // GREAT
  emit(F, 'cast', F.player, { element: SKILLS[a.skill].element, skill: a.skill, rank: a.rank, shape: null });
}
// Broken off by a dodge or a hard blow. Before it works it costs nothing and nothing comes of it later.
export function stopSpell(F) {
  const h = F.hero, a = h.action;
  if (!a?.skill) return;
  if (a.ghost) land15(F, a);
  h.hidden = 0;
  if (!a.paid || a.kind === 'channel') tell(F, a.skill, 'break', F.player, { free: !a.paid });
  else if (!STAYS.includes(a.skill)) tell(F, a.skill, 'end', F.player);
  h.action = null;
}
// Of these something stays when your body is free again: they say `end` themselves when that is over.
const STAYS = [1, 8, 16, 19, 23, 25, 40, 41, 42, 44, 45, 46];
function done(F, a) {
  if (!STAYS.includes(a.skill)) tell(F, a.skill, 'end', F.player);
  F.hero.action = null; F.hero.hidden = 0;
}
export function jolted(F, amount) {
  const h = F.hero, a = h.action;
  if (!a?.skill || !a.s.breaks || a.kind === 'cast' && a.paid || amount < a.s.breaks * h.max * (1 + 2 * (F.stats.staggerResist || 0))) return; // BAG: who stands firm is not so soon interrupted
  stopSpell(F);
}
// How fast you may walk while it is busy.
export const paceOf = h => paced(h) * (h.cloud ? h.cloud.s.pace : 1);
function paced(h) {
  const a = h.action; if (!a?.skill) return 1;
  if (a.skill === 38 || a.skill === 29 && !a.paid) return .6;
  if (a.skill > 46) return a.pace ?? 1; // SPELLS-TWO: its own step may say how fast you walk meanwhile
  if (a.skill === 37 && !a.paid || a.skill === 8 && !a.paid || a.skill === 15 && a.n < 8 || a.skill === 21) return .02;
  return 1;
}

function beside(F, yaw, far) { return trace(F, F.player, yaw, far, soil(F)); }
function place(F, a) {
  const p = F.player, e = !a.aimed && F.target, far = e ? Math.min(a.s.reach, dist(p, e)) : a.s.reach * .7;
  return beside(F, e ? yawTo(p, e) : a.yaw, far);
}
const needs = (F, e) => SPELLS[46].turns[e.index && !e.pack || e.helper ? 0 : e.hp > e.max / 2 && e.level > F.stats.level ? 2 : 1];

// ---- one step of a spell that is busy ----
export function castSpell(F, input) {
  const h = F.hero, a = h.action, p = F.player, id = a.skill, s = a.s;
  const n = ++a.n; a.t = n * DT;
  if (a.kind === 'channel' || n < s.wind) a.yaw += clamp(turn((a.target ? yawTo(p, a.target) : F.aim) - a.yaw), -.12, .12);
  if (id !== 15 || n < 3) p.yaw = a.yaw;
  STEPS[id](F, a, n, s, input);
  if (h.action === a && a.kind === 'cast' && n >= s.busy) done(F, a);
}

const STEPS = {
  // A row of bolts that goes on by itself: you walk, cut and dodge while it strikes.
  1(F, a, n, s) {
    if (n !== s.wind) return;
    works(F, a);
    F.hero.storm = { s, left: s.beats, next: F.t, target: a.target, n: 0, until: F.t + s.beats * s.every * DT, most: s.beats * s.every * DT };
    tell(F, 1, 'start', F.player, { targets: a.target ? [a.target.id] : [], time: F.hero.storm.most });
  },

  15(F, a, n, s) {
    const h = F.hero, p = F.player;
    if (n === s.wind) {
      const e = reachable(F, F.target, s.reach) && !a.aimed ? F.target : null;
      const goal = e ? spot(e, e.yaw, -(1.32 + (e.boss ? BIG : 0))) : spot(p, Number.isFinite(h.way) ? h.way : a.yaw, s.far);
      const yaw = yawTo(p, goal); let far = dist(p, goal);
      // Up to rank II another body on the line stops you.
      if (a.rank < 3) for (const q of foesOf(F)) if (q !== e) {
        const along = Math.cos(turn(yawTo(p, q) - yaw)) * dist(p, q), off = Math.abs(Math.sin(turn(yawTo(p, q) - yaw)) * dist(p, q));
        if (along > .6 && off < .5) far = Math.min(far, along - .6);
      }
      const end = trace(F, p, yaw, far, soil(F));
      if (dist(p, end) < .6) return stopSpell(F);
      works(F, a);
      a.from = { x: p.x, y: p.y, z: p.z }; a.ghost = end; a.low = soil(F); a.behind = e;
      h.safe = Math.max(6 * DT, h.safe); h.hidden = 5 * DT;
      tell(F, 15, 'start', end, { from: a.from, yaw });
    }
    if (n > s.wind && a.ghost) {
      const k = (n - s.wind) / 5, q = a.ghost, f = a.from;
      p.vx = p.vz = 0;
      if (k < 1) { const was = { x: p.x, z: p.z }; p.x = f.x + (q.x - f.x) * k; p.z = f.z + (q.z - f.z) * k; a.low = follow(F, p, was, a.low); } else land15(F, a);
    }
  },

  21(F, a, n, s) {
    const h = F.hero, p = F.player;
    if (n === s.wind) {
      const end = beside(F, a.yaw, s.reach), far = dist(p, end), q = spot(end, a.yaw, .4);
      if (far < .3) return stopSpell(F);
      works(F, a);
      a.from = { x: p.x, y: soil(F), z: p.z }; a.far = far; a.bump = far < s.reach - .05 && Number.isFinite(F.floor(q.x, q.z, end.y));
      h.safe = Math.max(s.busy * DT - .1, h.safe);
      const road = lane(a.from, a.yaw, far + .6, s.width);
      a.list = foesOf(F).filter(e => contains(e.boss ? { ...road, range: far + BIG, width: s.width + BIG } : road, e) && F.visible(a.from, e))
        .sort((x, y) => dist(a.from, x) - dist(a.from, y)).slice(0, s.targets);
      a.met = 0; a.been = [];
      tell(F, 21, 'start', p, { reach: far, yaw: a.yaw });
      emit(F, 'dodge', p, { element: 'wind', skill: 21, yaw: a.yaw });
    }
    const T1 = s.wind + s.out;
    if (n >= s.back && a.from) { // and back to where you stood
      const left = dist(p, a.from); if (n === s.back) tell(F, 21, 'pulse', p, { targets: [], back: true, yaw: yawTo(p, a.from) });
      if (left > .02) { const q = trace(F, p, yawTo(p, a.from), Math.min(left, Math.max(.16, left * .27)), soil(F)); p.x = q.x; p.z = q.z; if (p.ground) p.y = q.y; }
      p.vx = p.vz = 0;
    }
    if (n <= s.wind || n > T1) return;
    const k = (n - s.wind) / s.out, dest = spot(a.from, a.yaw, a.far * (1 - (1 - k) * (1 - k)));
    const q = trace(F, p, yawTo(p, dest), Math.min(1.6, dist(p, dest)), soil(F));
    p.x = q.x; p.z = q.z; p.vx = p.vz = 0; if (p.ground) p.y = q.y;
    const gone = dist(a.from, p);
    for (const e of a.list) {
      if (a.been.includes(e) || !alive(e) || dist(a.from, e) > gone + .7) continue;
      a.been.push(e); // on the blow, not on the animal: you and your copies (55) can run through it at the same time
      const off = Math.sin(turn(yawTo(a.from, e) - a.yaw)) * dist(a.from, e), middle = Math.abs(off) <= .45 + (e.boss ? BIG / 2 : 0);
      tell(F, 21, 'pulse', e, { targets: [e.id], middle, yaw: a.yaw });
      const power = s.power * (a.met++ ? s.others : 1) * (middle ? 1 : .5);
      if (middle) send(F, e, 21, a.yaw, 1, { down: s.down, high: .25 }); else send(F, e, 21, a.yaw + Math.sign(off) * Math.PI / 2, 1);
      blow(F, e, 21, power, { heavy: middle, from: a.from });
    }
    if (n === T1) tell(F, 21, 'land', p, { bump: a.bump, yaw: a.yaw });
  },

  38(F, a, n, s) { // it grows in your hand, then it goes
    a.charge = clamp(n / s.wind, 0, 1);
    if (n === s.wind) { a.share = 1; a.thrown = n; works(F, a); tell(F, 38, 'pulse', F.player, { full: true }); tell(F, 38, 'start', F.player, { charge: 1, yaw: a.yaw }); }
    if (n === s.wind + 3) ball(F, a, s);
  },

  39(F, a, n, s) {
    if (n) return;
    const p = F.player, list = within(F, disc(p, s.reach), s.targets), from = { x: p.x, y: p.y, z: p.z };
    works(F, a);
    tell(F, 39, 'start', p, { reach: s.reach });
    ring(F, 39, 'crown', from, s.reach, 8, list, e => {
      blow(F, e, 39, s.power, { from });
      send(F, e, 39, yawTo(from, e), .6);
    });
  },

  37(F, a, n, s) {
    const p = F.player;
    if (n === s.wind - 12) { a.list = within(F, disc(p, s.reach), s.targets); tell(F, 37, 'pulse', p, { targets: ids(a.list) }); }
    if (n !== s.wind) return;
    works(F, a);
    const list = a.list.filter(e => alive(e) && F.visible(p, e));
    tell(F, 37, 'peak', p, { targets: ids(list), reach: s.reach });
    for (const e of list) {
      send(F, e, 37, yawTo(p, e), .3, { down: s.down, high: 1 });
      blow(F, e, 37, s.power, { heavy: true });
    }
  },

  8(F, a, n, s) {
    if (n < s.wind && a.chase && alive(a.chase)) { a.at = place(F, a); a.yaw = yawTo(F.player, a.at); }
    if (n !== s.wind) return;
    works(F, a);
    tell(F, 8, 'start', F.player, { at: a.at, radius: s.blast });
    const mark = { ...disc(a.at, s.blast) }, chase = a.chase; let k = 0;
    // The cracks run on by themselves and still bend after the one you meant; the last 24 ticks the edge stands still.
    field(F, mark, 'fire', 8, DT, q => {
      if (++k <= 24 && alive(chase)) { const d = dist(q, chase); if (d > .05) Object.assign(q, trace(F, q, yawTo(q, chase), Math.min(d, 3 * DT))); }
      if (k === s.at - s.wind) {
        const list = within(F, q, s.targets, null);
        tell(F, 8, 'peak', q, { radius: s.blast, targets: ids(list) });
        for (const e of list) { send(F, e, 8, yawTo(q, e), .3, { down: s.down, high: .8 }); blow(F, e, 8, s.power, { heavy: true, from: q }); }
      }
      if (k === 72) tell(F, 8, 'end', q);
    }, 72 * DT, DT).kind2 = 'crack';
  },

  16(F, a, n, s) { if (n === s.wind) { works(F, a); prime(F, 16, s.copies, s); } },
  42(F, a, n, s) { if (n === s.wind) { works(F, a); prime(F, 42, s.shots, s); } },

  40(F, a, n, s) {
    if (n !== s.wind) return;
    works(F, a);
    const time = s.lasts * DT * worthOf(F.hero, 40); // FULL
    F.hero.rage = { until: F.t + time, most: time, add: 0, k: s.harder, more: s.more, claws: s.claws };
    tell(F, 40, 'start', F.player, { time });
  },

  41(F, a, n, s) {
    if (n !== s.wind) return;
    works(F, a); part(F, 'blade');
    const list = Array.from({ length: s.blades }, (_, i) => aid(F, 'blade', { ...spot(F.player, i * 2 * Math.PI / s.blades, 1.6), y: F.player.y },
      { slot: i, of: s.blades, next: F.t + .5 + i * 5 * DT + (i ? i / s.blades : 0) * s.every * DT, blows: s.blows, lives: s.lives, until: F.t + s.blows * s.every * DT + 6 }));
    tell(F, 41, 'start', F.player, { aids: ids(list) });
  },

  25(F, a, n, s) {
    if (n !== s.wind) return;
    works(F, a);
    const old = F.fields.filter(q => q.kind2 === 'globe'); if (old.length >= s.most) old[0].remaining = 0; // the oldest makes room
    const q = beside(F, a.yaw, s.reach), id = F.globes = (F.globes || 0) + 1; let told = false;
    const end = (g, who) => { if (told) return; told = true; tell(F, 25, 'end', g, { globe: id, by: who }); };
    const g = field(F, { ...disc(q, s.near), globe: id, rank: a.rank, born: F.t }, 'water', 25, .25, g => {
      const h = F.hero, p = F.player;
      const taken = (who, x) => { g.remaining = 0; tell(F, 25, 'peak', x, { globe: id, by: who, at: { x: g.x, y: g.y, z: g.z }, reach: s.near, targets: who === 'you' ? [] : [who] }); end(g, who); };
      if (h.hp < h.max && dist(g, p) <= s.near && Math.abs(p.y - g.y) < 2.5) { heal(F, h.max * s.heals, 25); taken('you', p); for (const e of within(F, disc(p, s.splash), s.targets)) blow(F, e, 25, s.power); return; } // and what stands near you gets the water
      for (const c of F.companions) if (c.max && c.hp < c.max && Number.isFinite(c.x) && dist(g, c) <= s.near) { c.hp = Math.min(c.max, c.hp + Math.ceil(c.max * s.heals)); return taken(c.id, c); }
      if (g.remaining < DT * 1.5) end(g, null);
    }, s.lasts * DT, DT);
    g.kind2 = 'globe';
    tell(F, 25, 'start', g, { globe: id, time: s.lasts * DT, reach: s.near });
  },

  23(F, a, n, s) {
    if (n !== s.wind) return;
    works(F, a); const time = s.lasts * DT;
    F.hero.ward = { left: s.holds * F.hero.max, most: s.holds * F.hero.max, until: F.t + time, time };
    tell(F, 23, 'start', F.player, { time });
  },

  43(F, a, n, s) {
    const h = F.hero, p = F.player;
    if (a.pulses && !reachable(F, a.target, s.reach + s.slack)) { // it fell, or got away: whoever you look at now is next
      if (alive(a.target) || !reachable(F, F.target, s.reach)) return done(F, a);
      a.target = F.target;
    }
    for (const e of a.list) if (e.hp) e.drained = .3;
    if (n < s.wind || (n - s.wind) % s.every) return;
    if (a.pulses >= s.beats) return done(F, a);
    if (!reachable(F, a.target, s.reach + s.slack) ) return a.paid ? done(F, a) : stopSpell(F);
    if (!a.paid) { works(F, a); a.pulses = 0; tell(F, 43, 'start', p, { targets: [a.target.id] }); }
    a.pulses++;
    a.list = within(F, disc(p, s.reach + s.slack), s.targets, a.target);
    let got = 0;
    a.list.forEach((e, i) => { got += blow(F, e, 43, s.power * (i ? s.others : 1), { secondary: a.pulses > 1 }); e.drained = .3; e.slow = Math.max(e.slow || 0, .3); });
    const before = h.hp;
    heal(F, Math.min(h.max * s.most, got * s.back), 43);
    tell(F, 43, 'pulse', p, { targets: ids(a.list), n: a.pulses, amount: h.hp - before });
  },

  29(F, a, n, s) {
    if (n !== s.wind) return;
    const p = F.player, list = within(F, disc(p, s.reach), s.targets), from = { x: p.x, y: p.y, z: p.z };
    works(F, a);
    F.hero.gust = .4; // what flies at you is blown away
    tell(F, 29, 'start', p, { reach: s.reach });
    ring(F, 29, 'gust', from, s.reach, 8, list, e => {
      send(F, e, 29, yawTo(from, e), s.throws, { down: s.down, high: .7, wall: s.wall });
      blow(F, e, 29, s.power, { from });
    }, { reach: s.throws });
  },

  45(F, a, n, s) {
    if (n !== s.wind) return;
    works(F, a); part(F, 'fox');
    const f = aid(F, 'fox', a.at, { next: F.t + .4, lives: s.lives, until: F.t + s.lasts * DT });
    tell(F, 45, 'start', f, { aid: f.id });
  },

  46(F, a, n, s) {
    const e = a.target;
    if (!reachable(F, e, s.reach)) return stopSpell(F);
    a.charge = clamp(n / a.need, 0, 1);
    if (e.boss || e.leads) {
      if (n < 30) return;
      tell(F, 46, 'peak', e, { targets: [e.id], no: true });
      return stopSpell(F);
    }
    if (n && n % Math.round(a.need / 6) === 0 && n < a.need) tell(F, 46, 'pulse', e, { left: 6 - Math.round(n * 6 / a.need) });
    if (n < a.need) return;
    if (foesOf(F).length < 2) { // the last one: a fight must be able to end, so it only becomes calm
      works(F, a); hold(e, 2); e.again = F.t + s.again * DT;
      tell(F, 46, 'peak', e, { targets: [e.id], calm: true }); tell(F, 46, 'end', e, { targets: [e.id] });
      return done(F, a);
    }
    works(F, a);
    Object.assign(e, { side: 'friend', peaceful: true, sideUntil: F.t + s.stays * DT, again: Infinity, stun: 0, down: 0, fly: null, bite: F.t + .5 });
    tell(F, 46, 'peak', e, { targets: [e.id], time: s.stays * DT });
    done(F, a);
  },

  19(F, a, n, s) {
    if (n !== s.wind) return;
    works(F, a); const time = s.lasts * DT;
    F.hero.cloud = { until: F.t + time, most: time, left: s.clouds, s };
    tell(F, 19, 'start', F.player, { time, left: s.clouds });
  },

  9: move, 20: move, 28: move,
  33(F, a, n, s) {
    if (n !== s.wind) return;
    if (blink(F, a.yaw, s.reach)) works(F, a); else stopSpell(F);
  },
};
// Spells from their own files get everything they need handed to them: they import nothing from here.
const T = { DT, works, done, stop: stopSpell, tell, blow, send, within, reachable, ring, field, heal, hit, hold, emit, sum, foesOf, alive, disc, lane, spot, trace, dist, yawTo, turn, clamp, even: v => even(v), open: openSpell, cast: castSpell, followed, clouded, kept: F => { kept(F); helpers(F); } /* MIRROR: rt_does_mirror.js casts them again */ };
const always = DOES.filter(d => d.always);
const FULL = { over: OVER, cast: castSpell, flying, always: (F, id) => { for (const d of always) if (d.id === id && id !== 55) d.always(F, T); } }; // FULL: what rt_full.js needs of a spell; the mirrors begin when you do
for (const d of DOES) { if (STEPS[d.id]) throw new Error('spell twice: ' + d.id); STEPS[d.id] = (F, a, n, s) => d.step(F, a, n, s, T); if (d.stays) STAYS.push(d.id); }
function move(F, a, n, s) {
  if (n !== s.wind) return;
  if (takeOff(F, a.skill, place(F, a))) works(F, a); else stopSpell(F);
}
function land15(F, a) {
  const p = F.player, q = a.ghost, e = a.behind;
  p.x = q.x; p.z = q.z; p.vx = p.vz = 0; if (p.ground) p.y = q.y;
  a.ghost = null; F.hero.hidden = 0;
  const back = alive(e) && dist(p, e) < 3;
  if (back) { p.yaw = a.yaw = F.aim = yawTo(p, e); if (!e.boss && !e.cue) e.rest = Math.max(e.rest, .6); }
  tell(F, 15, 'land', p, { behind: back ? e.id : null, targets: back ? [e.id] : [] });
  if (back) blow(F, e, 15, a.s.power, { from: { x: p.x, y: p.y, z: p.z } });
}

// ---- what flies or grows ----
function ring(F, id, kind2, from, reach, ticks, list, touch, more = {}) {
  let k = 0;
  const wait = new Set(list), s = field(F, { ...disc(from, .1) }, SKILLS[id].element, id, DT, q => {
    q.range = reach * Math.min(1, ++k / ticks);
    for (const e of wait) if (dist(from, e) - broad(e) <= q.range + .01 || k === ticks) {
      wait.delete(e); if (!alive(e)) continue;
      tell(F, id, 'pulse', e, { targets: [e.id], yaw: yawTo(from, e), ...more });
      touch(e);
    }
    if (k === ticks && id === 39) tell(F, id, 'peak', q, { reach, targets: ids(list) });
  }, ticks * DT, DT);
  s.kind2 = kind2;
}
// How close the straight step a -> b comes to p.
function pass(a, b, p) {
  const x = b.x - a.x, z = b.z - a.z, l = x * x + z * z, k = l ? clamp(((p.x - a.x) * x + (p.z - a.z) * z) / l, 0, 1) : 0;
  return Math.hypot(a.x + x * k - p.x, a.z + z * k - p.z);
}
function ball(F, a, s) {
  const p = F.player, first = disc(spot(p, a.yaw, .5), .3); let left = s.reach - .5;
  const g = field(F, { ...first, yaw: a.yaw, charge: a.share, rank: a.rank }, 'fire', 38, DT, q => {
    const step = Math.min(left, s.speed * DT), next = spot(q, q.yaw, step), wall = !F.visible(q, next);
    const met = wall ? null : foesOf(F).filter(e => Math.abs(e.y - q.y) < 2.6 && pass(q, next, e) < .55 + (e.boss ? BIG : 0))
      .sort((x, y) => dist(q, x) - dist(q, y))[0];
    if (met) Object.assign(q, { x: met.x, y: met.y, z: met.z }); else if (!wall) { q.x = next.x; q.z = next.z; }
    left -= step;
    if (!met && !wall && left > 1e-6) return;
    q.remaining = 0;
    const list = within(F, { ...disc(q, s.blast) }, s.targets, met);
    tell(F, 38, 'peak', q, { charge: q.charge, radius: s.blast, targets: ids(list), yaw: q.yaw });
    const from = spot(q, q.yaw, -1);
    list.forEach((e, i) => {
      const main = !i && e === met, strong = main && q.charge >= .6;
      send(F, e, 38, main ? q.yaw : yawTo(q, e), main ? 1 : .8, strong ? { down: s.down, high: .3 } : {});
      blow(F, e, 38, s.power * q.charge * (i ? s.others : 1), { heavy: strong, from });
    });
  }, 90 * DT, DT);
  g.kind2 = 'ball';
}
function arrows(F, a, s, left) {
  const p = F.player, near = foesOf(F).filter(e => reachable(F, e, s.reach)).sort((x, y) => (y === F.target) - (x === F.target) || dist(p, x) - dist(p, y));
  tell(F, 42, 'pulse', p, { n: s.shots - left, left, targets: ids(near.slice(0, s.arrows)), yaw: a.yaw });
  for (let i = 0; i < s.arrows; i++) {
    const side = (i % 2 ? -1 : 1) * (.45 + .3 * (i >> 1)); let k = 0, prey = near.length ? near[i % near.length] : null;
    const g = field(F, { ...disc(spot(p, a.yaw, .4), .2), yaw: a.yaw + side, prey }, 'wind', 42, DT, q => {
      if (!alive(prey)) prey = foesOf(F).filter(e => dist(q, e) < 7 && F.visible(q, e)).sort((x, y) => dist(q, x) - dist(q, y))[0] || null;
      q.prey = prey;
      if (++k > 12 && prey) q.yaw += clamp(turn(yawTo(q, prey) - q.yaw), -.3, .3);
      const next = spot(q, q.yaw, (k > 12 ? 20 : 12) * DT);
      if (!F.visible(q, next)) { q.remaining = 0; return tell(F, 42, 'land', q, { targets: [], wall: true, yaw: q.yaw }); }
      const met = k > 6 && prey && pass(q, next, prey) < .5 + (prey.boss ? BIG : 0) && Math.abs(prey.y - q.y) < 2.6;
      q.x = next.x; q.z = next.z;
      if (!met) return;
      q.remaining = 0;
      tell(F, 42, 'land', prey, { targets: [prey.id], yaw: q.yaw });
      blow(F, prey, 42, s.power / s.arrows, { secondary: i > 0, from: spot(q, q.yaw, -1) });
    }, 100 * DT, DT);
    g.kind2 = 'arrow';
  }
}

// ---- what waits for your next cuts ----
function prime(F, id, most, s) {
  F.hero.prime[id] = { left: most, most, until: F.t + s.lasts * DT, s };
  tell(F, id, 'start', F.player, { left: most });
}
const spent = (F, id, used) => { delete F.hero.prime[id]; tell(F, id, 'end', F.player, { used }); };
const EACH = (2 * POINTS.cut + POINTS.third) / 55.5; // CHAIN: a second of blows fills them as much with every weapon
// Every swing and shot of your weapon comes past here at the moment it cuts. targets: whom it touched.
export function followed(F, a, targets) {
  const h = F.hero, twin = h.prime[16], birds = h.prime[42];
  if (targets.length) charge(F, ((a.bolt ? WAND.points[a.bolt] * (a.power || 1) : a.power * EACH /* CHAIN */) + Math.min(POINTS.extra, targets.length - 1) * POINTS.more) * (1 + (F.stats.charge || 0))); // BAG: a gift fills them faster
  const e = targets.find(alive) || null;
  if (twin && e) {
    let n = 0; const from = { x: F.player.x, y: F.player.y, z: F.player.z };
    field(F, disc(e, .5), 'physical', 16, 3 * DT, () => {
      const way = (n % 2 ? -1 : 1) * Math.ceil(++n / 2) * STEP;
      if (!alive(e)) return;
      tell(F, 16, 'pulse', e, { n, targets: [e.id], turn: way, yaw: a.yaw });
      blow(F, e, 16, twin.s.power, { secondary: true, from });
    }, 3 * DT * twin.left, 3 * DT);
    spent(F, 16, true);
  }
  if (birds && foesOf(F).length) {
    birds.left--; arrows(F, a, birds.s, birds.left);
    if (!birds.left) spent(F, 42, true);
  }
}

// ---- who fights along: blades and the fox ----
const kindId = { blade: 41, fox: 45 };
function aid(F, kind, p, more) {
  const q = { id: kind + '-' + (F.aided = (F.aided || 0) + 1), kind, x: p.x, y: p.y, z: p.z, yaw: F.player.yaw, rank: rankIn(F, kindId[kind]), born: F.t, act: 9, caught: 0, prey: null, shape: null, slot: 0, ...more };
  F.aids.push(q); return q;
}
function leave(F, q) { F.aids.splice(F.aids.indexOf(q), 1); tell(F, kindId[q.kind], 'end', q, { aid: q.id }); }
function part(F, kind) { for (const q of F.aids.filter(q => q.kind === kind)) leave(F, q); }
function prey(F, q, far) {
  const taken = F.aids.filter(o => o !== q && o.kind === q.kind).map(o => o.prey), p = F.player;
  return foesOf(F).filter(e => reachable(F, e, far))
    .sort((x, y) => taken.includes(x) - taken.includes(y) || (q.kind === 'fox' ? (y === F.target) - (x === F.target) : !!y.cue - !!x.cue) || dist(p, x) - dist(p, y))[0] || null;
}
function helpers(F) {
  const p = F.player;
  for (const q of [...F.aids]) {
    const id = kindId[q.kind], s = sum(F, id), fox = q.kind === 'fox', wait = q.next - F.t;
    q.act += DT;
    if (q.lives <= 0 || F.t >= q.until || !fox && !q.blows) { leave(F, q); continue; }
    if (!alive(q.prey) || wait > .3) q.prey = wait <= .3 ? prey(F, q, s.reach) : null;
    const e = q.prey, close = e && spot(e, yawTo(e, q), fox ? .8 : .5);
    const goal = close || (fox ? spot(p, p.yaw + 2.5, 1.7) : spot(p, F.t * 1.4 + q.slot * 2 * Math.PI / q.of, 1.6));
    const left = dist(q, goal), v = Math.min(left, close ? Math.max(left * DT / Math.max(DT, wait), 4 * DT) : fox ? 6 * DT : left * .25);
    if (left > .02) { const yaw = yawTo(q, goal); q.yaw = e ? yawTo(q, e) : fox ? yaw : p.yaw; Object.assign(q, spot(q, yaw, v)); }
    const g = F.floor(q.x, q.z, q.y); if (Number.isFinite(g) && Math.abs(g - q.y) < 1.5) q.y = g;
    if (wait > 1e-6) continue;
    if (!e) { q.next = F.t + .2; continue; }
    q.next = F.t + s.every * DT; q.act = 0; if (!fox) q.blows--;
    tell(F, id, 'pulse', e, { aid: q.id, targets: [e.id], yaw: q.yaw });
    blow(F, e, id, s.power * (q.shape ? 1.25 : 1), { secondary: true, from: q });
  }
  // One of them has fallen: the fox takes its form for the rest of its stay.
  const fox = F.aids.find(q => q.kind === 'fox' && !q.shape);
  if (!fox) return;
  const gone = F.enemies.find(e => !e.hp && !e.boss && !e.leads && !e.mist);
  if (gone && F.t > fox.born + .5) { gone.mist = true; fox.shape = gone; tell(F, 45, 'peak', fox, { aid: fox.id, targets: [gone.id] }); }
}
// A blade or the fox throws itself before a light blow, now and then.
const EVERY = 2; // seconds between two blows they catch, all together
export function caught(F, amount) {
  const h = F.hero, q = F.aids.find(q => q.lives > 0 && F.t > q.born + .3);
  if (!q || h.shielded > F.t || amount >= h.max * .1) return false;
  h.shielded = F.t + EVERY; q.lives--;
  Object.assign(q, { x: F.player.x, z: F.player.z });
  tell(F, kindId[q.kind], 'land', F.player, { aid: q.id, left: q.lives });
  return true;
}

// ---- the blue line round you ----
// -> what is left of the blow for your life.
export function warded(F, amount, from) {
  const h = F.hero, w = h.ward; if (!w) return amount;
  const yaw = yawTo(F.player, from); answer(F, from); // BAG: a shield of fire or lightning
  if (amount < w.left) { w.left -= amount; tell(F, 23, 'pulse', F.player, { amount, yaw }); return 0; }
  const rest = Math.round(amount - w.left);
  h.ward = null; tell(F, 23, 'break', F.player, { yaw, amount: amount - rest });
  return rest;
}
// The place where a dodge began (rt_hero.js): a storm cloud that waits for somebody.
export function clouded(F, from) {
  const c = F.hero.cloud; if (!c || c.left <= 0) return;
  const s = c.s; F.hero.dodgeCd = s.ready; c.left--;
  tell(F, 19, 'pulse', from, { left: c.left, radius: s.blast, time: s.fuse * DT });
  Object.assign(field(F, disc(from, s.blast), 'lightning', 19, s.fuse * DT, q => {
    const list = within(F, q, 6, null); tell(F, 19, 'land', q, { radius: s.blast, targets: ids(list) });
    for (const e of list) { send(F, e, 19, yawTo(q, e), .8); spark(F, e, s.power, q); }
  }), { kind2: 'cloud', s });
}
const spark = (F, e, power, from) => hit(F, e, power, 'lightning', 19, { stagger: clamp(power * .3, 1, 24), from });
// A storm cloud strikes as soon as a body is near; when the ride is over the cloud under you bursts.
function clouds(F) {
  for (const q of F.fields) if (q.kind2 === 'cloud' && q.remaining > DT && q.duration - q.remaining >= q.s.arm * DT - 1e-6 && within(F, q, 1, null).length) q.next = q.remaining = 0;
  const h = F.hero, c = h.cloud; if (!c || c.until > F.t) return;
  const s = c.s, p = F.player, at = { x: p.x, y: h.land ?? p.y, z: p.z }, list = within(F, disc(at, s.wide), 8, null); h.cloud = null;
  tell(F, 19, 'peak', at, { radius: s.wide, targets: ids(list) });
  for (const e of list) { send(F, e, 19, yawTo(at, e), 1.5); spark(F, e, s.last, at); }
  tell(F, 19, 'end', p);
}
// A row of bolts, one after the other, wherever you are by then.
function storming(F) {
  const h = F.hero, q = h.storm; if (!q || q.next > F.t + 1e-6) return;
  const s = q.s; q.next += s.every * DT;
  if (!q.left) { h.storm = null; return tell(F, 1, 'end', F.player); }
  q.left--;
  if (!reachable(F, q.target, s.reach + 2)) q.target = reachable(F, F.target, s.reach + 2) ? F.target : foesOf(F).filter(e => reachable(F, e, s.reach + 2)).sort((x, y) => dist(F.player, x) - dist(F.player, y))[0] || null;
  const used = []; q.n++;
  for (let e = q.target, from = F.player, k = 0; e && k < s.targets; k++) {
    used.push(e);
    emit(F, 'arc', e, { from, skill: 1, element: 'lightning', n: k });
    const next = foesOf(F).filter(o => !used.includes(o) && dist(e, o) <= s.jump + (o.wet || e.wet ? 2 : 0) && F.visible(e, o))
      .sort((x, y) => dist(e, x) - dist(e, y))[0];
    blow(F, e, 1, s.power * (k ? s.others : 1), { from, tear: q.n % 4 === 1 });
    from = e; e = next;
  }
  if (used.length) tell(F, 1, 'pulse', F.player, { targets: ids(used), n: q.n });
}
export function raged(F) { // a blow makes it last longer
  const r = F.hero.rage; if (!r || r.add >= 120 * DT - 1e-6) return;
  r.add += 40 * DT; r.until += 40 * DT; tell(F, 40, 'pulse', F.player, { time: r.until - F.t });
}

// ---- somebody at your side ----
function friends(F) {
  for (const e of F.enemies) {
    if (e.side !== 'friend' || !e.hp) continue;
    const other = foesOf(F).sort((x, y) => dist(e, x) - dist(e, y))[0];
    if (F.t >= e.sideUntil || !other) { // its time is over, or nobody else is left
      Object.assign(e, { side: null, peaceful: false, again: F.t + SPELLS[46].again * DT, rest: Math.max(e.rest, .8) });
      tell(F, 46, 'end', e, { targets: [e.id] }); continue;
    }
    const d = dist(e, other), near = 1.5 + (other.boss ? BIG : 0);
    const round = turn(yawTo(e, other) - e.yaw); e.yaw += round < 1e-6 - Math.PI ? .12 : clamp(round, -.12, .12); // BRAIN: exactly behind it, the same way on every phone
    if (d > near && !e.stationary) Object.assign(e, trace(F, e, yawTo(e, other), Math.min(d - near, 3.6 * DT)));
    if (d > near + .4 || e.bite > F.t || !F.visible(e, other)) continue;
    e.bite = F.t + 1.2;
    tell(F, 46, 'land', other, { by: e.id, targets: [other.id], yaw: e.yaw });
    hit(F, other, 14, 'physical', 46, { secondary: true, from: e });
  }
}

// What you carry for a while and its end.
function kept(F) {
  const h = F.hero;
  for (const id of [16, 42]) if (h.prime[id]?.until <= F.t) spent(F, id, false);
  if (h.rage && h.rage.until <= F.t) { h.rage = null; tell(F, 40, 'end', F.player); }
  if (h.ward && h.ward.until <= F.t) { h.ward = null; tell(F, 23, 'end', F.player); }
  clouds(F);
  storming(F);
}
// ---- once a step, after the hero and before the animals ----
export function stepSpells(F) {
  const h = F.hero;
  if (h.gust > 0) h.gust -= DT;
  if (h.hidden > 0) h.hidden = Math.max(0, h.hidden - DT);
  kept(F);
  for (const e of F.enemies) {
    e.idle = e.cue || e.side === 'friend' || !e.hp ? 0 : (e.idle || 0) + DT;
    if (e.down > 0 || e.drained > 0) tick(e, ['down', 'drained']); if (e.fly) flying(F, e); // SPEED
  }
  friends(F); helpers(F); for (const d of always) d.always(F, T);
  // The last bits of a sine differ between phone and server: whatever travels is put on the same grid as the animals.
  for (const q of [...F.aids, ...F.fields.filter(q => q.kind2)]) { q.x = even(q.x); q.z = even(q.z); q.yaw = even(q.yaw); }
  for (const id of F.stats.skills) if (SPELLS[id]) {
    const n = usesNow(F, id);
    if (n > (h.full[id] || 0)) emit(F, 'ready', F.player, { skill: id, element: SKILLS[id].element, uses: n });
    h.full[id] = n;
    if (isUltimate(id)) { const g = gemsNow(F, id), had = h.gems[id]; h.gems[id] = g; if (g > (had ?? g)) emit(F, 'charged', F.player, { skill: id, element: SKILLS[id].element, n: g }); } // CHARGES
  }
}
