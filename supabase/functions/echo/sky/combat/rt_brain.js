// How a wild animal thinks: where it stands, what it does next, and whose turn it is. No clock, no picture;
// every choice comes from F.rand, so the server plays the same fight.
import { HERD } from './rt_nature.js';
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { strayed as gone, wild } from './rt_wilds.js'; // WILDS
import { FULL, GIANTS, KITS } from './rt_kits.js';
import { DT, clamp, dist, spot, turn, yawTo, emit } from './rt_space.js';
import { go, rate, walk } from './rt_walk.js';
import { notice, struck, stop } from './rt_habits.js';
import { pause } from './rt_rhythm.js'; // RHYTHM
import { hart, strayed } from './rt_bellhart.js'; // BELLHART
import { sker } from './rt_skerrok.js'; // SKERROK
import { isDuel, strayedOut } from './rt_duel.js'; // DUEL
import { heavyOf, paceOf, roomFor, swarm, SWARM, turned } from './rt_keen.js'; // KEEN
import { turnsOf } from './rt_herd.js'; // PACKS
import { crowded, crumble, lost } from './rt_slagherd.js'; // HIS HERD
export { rate };

// drill: goes through its long moves in a fixed order (tests and measuring), as the helpers of a boss do.
export const kitOf = e => e.helper || e.dummy || e.drill ? null : e.boss ? !e.story && e.life === undefined && FULL[e.boss]?.[e.phase - 1] || GIANTS[e.boss]?.[e.phase - 1] : KITS[e.species];
const WAIT = [48, 84]; // ticks between two strings, in which it walks
export const SPACE = 24 / 60; // seconds between two blows of different animals
const RUN_MOST = 6.2;
export const AWAY = 1.45; // further than this from where you look nobody starts
export const RUN = 23; // metres a second of a charge
const LEASH = 11; // metres a giant walks away from where it lives
const MOO = { angry: 6, roar: 1 }; // MOOGUARD: seconds they are faster after one of them fell, and that they stand and roar first
const CALL = { every: 8, ticks: 48, reach: 8, spur: 4, gain: .06 }; // who helps or calls

// What you have been doing. Once a step.
export function read(F) {
  const h = F.hero, r = F.read ||= { roll: 0, press: 0, off: 0, cast: 0, was: 0, act: null };
  if (h.dodge && !r.was) r.roll = Math.min(3, r.roll + 1);
  r.was = h.dodge;
  if (h.action && h.action !== r.act) { r.swung = F.t; if (h.action.kind === 'swing') r.press = Math.min(5, r.press + 1); else r.cast = 1; }
  r.act = h.action;
  r.roll = Math.max(0, r.roll - DT / 1.4); r.press = Math.max(0, r.press - DT / .55); r.cast = Math.max(0, r.cast - DT / .8);
  let near = 99; for (const e of F.enemies) if (e.hp) near = Math.min(near, dist(F.player, e));
  r.off = near > 6 ? Math.min(2, r.off + DT) : Math.max(0, r.off - 3 * DT);
  notice(F, r);
}

const busy = e => e.cue || e.string;
const far = s => s.tag === 'S' || s.from >= 3.5;
const heavy = s => s.steps.some(b => b.heavy);
// Two at a time: one close, one from afar. Never two heavy ones. SWARM: of three or more, three at a time and two of them close.
export function free(F, e, s) {
  if (crowded(F, e)) return false; // HIS HERD
  let n = 0, near = 0, great = 0;
  for (const q of F.enemies) if (q !== e && q.hp && busy(q)) { n++; if (!far(q.string || s)) near++; if (q.string && heavy(q.string)) great++; }
  const turns = turnsOf(e); if (turns) return n < turns && !(great && heavy(s)); // PACKS: they take turns
  const more = swarm(F, e) > SWARM.at ? 1 : 0;
  return n < 2 + more && (n === 0 || (far(s) || near < 1 + more) && !(great && heavy(s)));
}
// Would this blow fall together with one of somebody else, or right after it? list: the seconds from now at which it hurts.
export function clash(F, e, list, big = false) { // big: the blow it is about to begin is a heavy one
  const was = F.blow && F.blow.e !== e && F.blow.e.hp ? F.blow.t - F.t : -9, more = roomFor(F, e), each = SPACE * (1 - SWARM.shut * swarm(F, e)), after = big || F.blow?.big ? each + more : each; // KEEN
  for (const at of list) {
    if (Math.abs(at - was) < after) return true;
    for (const q of F.enemies) if (q !== e && q.hp > 0 && q.cue?.plain && Math.abs(q.cue.duration - q.cue.t - at) < each + .05) return true; // PLAIN: a normal attack has no sign on the floor, but it falls too
    for (const w of F.warnings) {
      if (w.source === e || !w.source.cue) continue; // (what only lies there has no blow left)
      const room = big || !w.source.cue?.light ? each + more : each, left = w.at - w.source.cue.t, run = w.route ? w.route.range : w.move === 'charge' ? Math.min(w.range, dist(w.source, F.player)) : 0;
      if (!w.started && Math.abs(left - at) < room || run && Math.abs(Math.max(0, left) + run / RUN - at) < room + .05 /* SIGHT: you go on moving while it runs, so it comes a little sooner or later than thought */) return true;
    }
  }
  return false;
}
export const shown = (F, e) => { const t = F.target?.hp ? F.target : null; return !t || t === e || Math.abs(turn(yawTo(F.player, e) - yawTo(F.player, t))) < AWAY; };

// own: the first move of its kind. Until you have met it, its string comes sooner.
export function choose(F, e, d, own) {
  const kit = kitOf(e), r = F.read, list = [];
  if (e.queue) { // made angry: that one first, as soon as it is its turn
    const s = { from: 0, to: 9, tag: 'H', open: 50, steps: [{ id: e.queue, heavy: true, ticks: 0, gap: 0 }] };
    if (!free(F, e, s)) return null;
    e.queue = null; return s;
  }
  let sum = 0;
  for (const s of kit.strings) {
    const off = s.tag === 'C' && r.off > 1; // you keep away: it comes from further
    if (d < s.from || d > (off ? s.to + 3 : s.to) || !free(F, e, s)) continue;
    let w = 1;
    if (s === e.last) w *= e.twice ? .1 : .35;
    if (s.tag === 'C') w *= 1 + (r.cast ? 1.5 : 0) + (off ? 2 : 0);
    if (s.tag === 'C' && e.sprang) w *= 8; // GIANT: it made room for this
    if (s.tag === 'L') w *= .45 + (r.roll > 1.2 ? 2.2 : 0);          // held back: for who rolls too early
    if (s.tag === 'R') w *= 1 + (r.press > 2.5 ? 2 : 0);
    if (s.tag === 'H') w *= e.count % 3 === 2 ? 2 : .8;
    if (!e.met && !e.boss && e.count && s.steps.some(b => b.id === own)) w *= 2.5;
    if (heavy(s)) w *= heavyOf(F, e); // KEEN
    list.push([s, w]); sum += w;
  }
  if (!sum) return null;
  let x = F.rand() * sum;
  for (const [s, w] of list) if ((x -= w) <= 0) return s;
  return list[list.length - 1][0];
}
export function take(F, e, s) {
  e.twice = e.last === s; e.last = s; e.count = (e.count || 0) + 1;
  e.string = s; e.beat = 0; e.landed = false; e.sprang = false;
}
export function finish(F, e) {
  const s = e.string; e.string = null; e.beat = 0;
  const [a, b] = kitOf(e)?.wait || WAIT;
  e.rest = e.boss ? pause(F, e, s, [a, b]) /* RHYTHM */ : (a + F.rand() * (b - a)) * DT * (e.lost ? 1.3 : 1) * paceOf(F, e); if (!e.boss) e.rest = Math.max(e.rest, Math.min(a, s.open + 14) * DT); // KEEN: never into its own opening, and first it walks
  e.wheel = F.rand() < .3 ? -(e.wheel || 1) : e.wheel || 1;
  return s;
}

// Never standing still: to the distance it likes, and round you.
export function roam(F, e, d) {
  const kit = kitOf(e), p = F.player, job = e.job || kit.job;
  const keep = job === kit.job ? kit.keep : { close: 2.3, ring: 4.2, far: 6.5, help: 5.6 }[job];
  e.wheel ||= F.rand() < .5 ? -1 : 1;
  if (e.leap > 0) { e.leap -= DT; go(F, e, e.boss ? e.back : yawTo(p, e), e.boss ? 12 : 7); return; }          // springs back
  const lead = e !== F.target && F.target?.hp ? F.target : null;
  const yaw = yawTo(e, p), v = kit.gait;
  if (e.boss && dist(e, e.home) > LEASH) { walk(F, e, yawTo(e, e.home), v * 1.6); return; } // GIANT: it keeps to its lair
  if (lead) { // on the other side of you than its friend, in view
    const way = yawTo(p, lead), now = turn(yawTo(p, e) - way), side = now < 0 ? -1 : 1;
    const q = spot(p, way + side * (job === 'close' ? 1 : 1.25), keep), left = dist(e, q);
    if (left > .3) { walk(F, e, yawTo(e, q), Math.min(v * 1.15, left * 4)); return; }
  }
  const off = d - keep;
  if (off > 1.2) { // you keep away: it hurries, and to where you will be if you run
    const r = F.read, k = r.fled > .25 ? Math.min(1, d / 7) : 0;
    walk(F, e, k ? yawTo(e, { x: p.x + r.vx * k, z: p.z + r.vz * k }) : yaw, Math.min(RUN_MOST, v * (r.off > 1 || k ? 1.7 : 1.25))); // you walk 7: who runs on gets away
  } else if (off < -1.2) walk(F, e, yaw + Math.PI + e.wheel * .5, v); // with a wall behind it: along the wall
  else {
    const was = { x: e.x, z: e.z };
    walk(F, e, yaw + e.wheel * (1.57 - clamp(off, -.8, .8)), v * (job === 'close' ? .55 : .75));
    if (e.pace > .5 && dist(e, was) < rate(e) * .2) { e.wheel *= -1; e.pace = e.detour = 0; } // an edge or a wall: the other way round
  }
}
// Who helps: a clear sign of 48 ticks in which it stands still, then its friends get a little back and move faster.
// A strong cut, a stun or its fall breaks it off. The leader calls once, at half its life.
export function mend(F, e) {
  if (e.spur > 0) e.spur -= DT;
  if (!F.pack || e.boss) return false;
  if (e.mend > 0) {
    e.mend -= rate(e);
    if (e.mend > 1e-8) return true;
    for (const q of F.enemies) if (q.hp && !q.helper && dist(q, e) < CALL.reach) {
      q.spur = CALL.spur;
      if (!e.calling && q !== e) q.hp = Math.min(q.max, q.hp + Math.round(q.max * CALL.gain));
    }
    emit(F, 'mend', e, { from: e, call: e.calling }); e.mend = 0; e.mendAt = F.t + CALL.every;
    return true;
  }
  const call = e.leads && !e.called && e.hp < e.max / 2;
  const help = (e.job || kitOf(e).job) === 'help' && F.t > (e.mendAt ??= 5) && F.enemies.some(q => q !== e && q.hp && q.hp < .6 * q.max && dist(q, e) < CALL.reach);
  if (e.string || e.habit || e.rest > 0 || !call && !help) return false;
  e.calling = !!call; if (call) e.called = true;
  e.mend = CALL.ticks * DT; emit(F, 'call', e, { from: e, call: e.calling });
  return true;
}
export function hush(F, e) {
  if (!(e.mend > 0)) return;
  e.mend = 0; e.mendAt = F.t + CALL.every; emit(F, 'interrupt', e, { from: F.player });
}
// It was hit hard in a short time: sometimes it springs back.
export function smart(F, e, amount, strong) {
  if (e.dummy || e.helper || e.demon) return;
  if (strong) hush(F, e);
  struck(F, e, F.events.findLast(v => v.type === 'hit' && v.to === e));
  e.pain = (e.pain || 0) + amount;
  if (e.hp > 0 && e.pain > .17 * e.max && !(e.wary > F.t) && !e.boss && !e.stun && !e.stationary && !busy(e) && !e.habit && !(e.open > 0)) {
    e.pain = 0; e.wary = F.t + 4;
    if (F.rand() < .5) { e.leap = .3; emit(F, 'spring', e, { from: e }); }
  }
}

// One of them falls. Alone (with its Echo) the first one ends the hunt; of a group everybody has to fall.
export function fell(F, dead) {
  if (F.horde) return F.horde.felled?.(dead); // WICKS
  if (!F.pack) { if (dead === F.primary) { F.result = 'win'; crumble(F, dead); /* HIS HERD */ } else if (dead.slag) lost(F, dead); else if (!dead.boss && F.primary.hp > 0) F.primary.glance = true; return; }
  const next = F.enemies.find(q => q.hp && !q.helper);
  if (!next) { F.result = 'win'; return; }
  if (dead === F.primary) F.primary = next;
  const h = F.hero, gain = Math.min(h.max - h.hp, Math.round(h.max * .08));
  if (gain > 0 && h.hp) { h.hp += gain; emit(F, 'heal', F.player, { amount: gain, element: 'water', gift: dead }); }
  for (const e of F.enemies) if (e.hp && !e.boss) { // the others jump back a moment (their leader does not), then come again
    e.rest = Math.max(e.rest, e.leads ? .3 : .9);
    if (!e.leads && !e.cue) { e.string = null; stop(F, e, 'end'); e.leap = .35; }
    if (dead.leads) e.lost = true;
  }
  if (HERD.has(dead.species)) for (const e of F.enemies) if (e.hp && HERD.has(e.species)) { // MOOGUARD: they do not jump back. They stand, roar, and are angry for a while
    e.leap = 0; e.spur = MOO.angry; if (!e.cue && !(e.open > 0)) e.rest = MOO.roar; emit(F, 'moo', e, { from: e, time: MOO.angry });
  }
}
export const last = (F, dead) => F.horde ? !!F.horde.last?.(dead) : F.pack ? !F.enemies.some(q => q.hp && !q.helper) : dead === F.primary;

// You walked away. A giant lets you go when it is 24 m behind you. With animals: behind a wall, where none of them has seen you for nine seconds, it is over too.
const LOST = 9, APART = 7, BACK = 20;
// CASTLE: you fell off a yard of the demon castle (places/demon.js: firm). Nobody carries you back, the hot air does it in 6 to 9 s: so long the fight waits for you, and a little further away.
const dropped = (F, y) => { const p = F.player; return !!p.firm && (p.y < y - 5 || !!F.dropped && (p.y < y - .5 || dist(p, F.primary.yard || F.primary) > 15)); }; // until you are really back: the other column comes up further away
export function away(F, input) {
  F.blind = F.enemies.some(e => e.hp && e.sees !== false) ? 0 : (F.blind || 0) + DT;
  F.dropped = dropped(F, (F.primary.yard || F.primary).y ?? F.primary.y);
  if (F.blind > (F.dropped ? BACK : LOST) && !F.primary.boss) return true; // a giant that cannot reach you behind its stones does not lose you: it steps back and comes again (rt_threats.js: anew). Only distance ends that
  if (F.horde?.waiting && !F.enemies.some(e => e.hp > 0)) return false; // CASTLE: all have fallen, but more are on their way (rt_late.js)
  if (wild(F.primary)) return gone(F, wild(F.primary)); // WILDS
  if (hart(F.primary) || sker(F.primary)) return strayed(F); // BELLHART, SKERROK: four seconds outside its ground
  if (isDuel(F.primary)) return strayedOut(F); // DUEL: the same
  if (F.primary.boss) return dist(F.player, F.primary.yard || F.primary) > (F.dropped ? 36 : 24); // PERIL: from the middle of its place; a giant that runs one way while you jump the other did not end it
  if (turned(F, input)) return true; // KEEN: in a room
  let near = 99, level = false; for (const e of F.enemies) if (e.hp) { near = Math.min(near, dist(F.player, e)); if (Math.abs(e.y - F.player.y) < 3) level = true; }
  F.apart = level ? 0 : (F.apart || 0) + DT; if (F.apart > (F.dropped ? BACK : APART)) return true; // SPEED: you stand on a cliff and they below it, or the other way round
  F.gone = near > (F.dropped ? 28 : 16) ? (F.gone || 0) + DT : 0;
  return near > (F.dropped ? 34 : 22) || F.gone > 1.5;
}

// Who does what in a group of real neighbours: one stands in front, at most one helps, the others walk round you or shoot.
export function jobs(list) {
  const own = list.map(e => KITS[e.species]?.job || 'close'), keep = e => KITS[e.species]?.keep ?? 3;
  let front = own.indexOf('close');
  if (front < 0) front = list.reduce((b, e, i) => keep(e) < keep(list[b]) ? i : b, 0);
  let helps = 0;
  const lead = list.find(e => e.chief && list.length > 1) ?? (list.length > 2 ? list.reduce((b, e) => e.level > b.level ? e : b, list[0]) : null); // PACKS: its own leader; else the strongest; the first one when equal
  return list.map((e, i) => ({ ...e, pack: list.length, leads: e === lead,
    job: i === front ? 'close' : own[i] === 'close' ? 'ring' : own[i] === 'help' && helps++ ? 'far' : own[i] }));
}
