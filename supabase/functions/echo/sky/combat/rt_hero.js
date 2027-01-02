import { SLIDE } from './rt_duel_table.js'; // DUEL
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { DT, clamp, disc, cone, lane, yawTo, turn, dist, trace, emit, tick, contains, soil } from './rt_space.js';
import { ANSWER, field, strikeArea, hit, chain } from './rt_hits.js';
import { WAND, comboOf, lightOf, lunge, wandOf } from './rt_wand.js';
import { send, isSpell, nearly, sum, refused, openSpell, castSpell, stopSpell, paceOf, followed, clouded } from './rt_spells.js';
import { gait, gasping } from './rt_wrath.js'; // WRATH
import { flight } from './rt_magic.js';
import { order } from './rt_nature.js';
import { isUltimate } from '../echo/rules/spells.js'; // GREAT
import { dodged } from './rt_beat.js'; // BEAT
import { freeze, rolled, wayOut } from './rt_evade.js'; // EVADE
import { LEAP, beside, closeIn, leapOf } from './rt_reach.js'; // REACH
import { GATHER, OUT, ROUND, chainOf, easyOf, gather, heldBlow, longOf, ROW, outOf, paceAt, slowOf, wayOfBlow } from './rt_chain.js'; // CHAIN

// All times are seconds. The clock advances in steps of DT, independently of drawing.
export const TIMING = {
  buffer: .1, early: .25, protection: .16, dodge: .275, dodgeCd: .82, combo: .88,
  follow: .16, heavyCommit: .045, dodgeExit: .1,
};
const timers = ['dodgeCd', 'dodge', 'protection', 'safe', 'overcharge', 'flinch', 'comboTime', 'answer', 'slipped'];
const melee = { sword: 2.75, greatsword: 3.1, dual: 2.5, katana: 3, spear: 3.8, hammer: 2.75, gauntlets: 2.4 };
const ranged = { bow: 10, staff: 8, book: 7, wand: WAND.reach };
const AROUND = [25, 29, 37, 39]; // a circle with you in the middle
const BODY = .35; // DODGE: metres of floor there must be in front of you while you dodge
const HOPE = .2; // so long a press waits for the last bit of its charge

const nextCombo = (h, long = 3) => h.comboTime ? h.combo % long + 1 : 1;
// The outline of what a blow or a spell would reach from here: the mark on the ground and the test are one shape.
// more: { far, wide } of this very blow (rt_chain.js)
export function preview(F, id, yaw = F.aim, combo, more = null) {
  if (combo === undefined && !id) { const next = nextCombo(F.hero, longOf(F)); if (wandOf(F)) combo = comboOf(next); else { more = chainOf(F)[next]; combo = more.as; } }
  const p = F.player, e = F.target, k = F.stats.family;
  if (!id || !isSpell(id)) return F.hero.rage ? cone(p, yaw, F.hero.rage.claws + (e?.boss ? .95 : 0), combo === 3 ? 4 : 3.2) : ranged[k] ? lane(p, yaw, ranged[k] + (F.hero.edge?.longer || 0) /* LONG */, 1.3) : cone(p, yaw, (melee[k] || 2.75) + (e?.boss ? .95 : 0) + (F.hero.edge?.longer || 0) /* SPELLS-TWO */ + (more?.far || 0), F.hero.edge?.wider || more?.wide || (combo === 3 ? 3.5 : 2.55));
  const s = sum(F, id);
  if (id === 8 || id === 9) {
    const d = e && Math.abs(turn(yaw - yawTo(p, e))) < .6 ? Math.min(s.reach, dist(p, e)) : s.reach * .7;
    return disc(trace(F, p, yaw, d, soil(F)), s.blast || 2.8);
  }
  if (AROUND.includes(id) || s.around) return disc(p, s.reach);
  return s.reach ? lane(p, yaw, s.reach, s.width || (id === 38 || id === 42 ? .8 : 1.5)) : disc(p, 1);
}

// A blow of your weapon is the small, quick thing; it charges the spells, and those are clearly stronger.
function strike(F, a) {
  const st = F.stats, h = F.hero, p = F.player, combo = a.combo, power = a.bolt ? WAND.power[a.bolt] * (lightOf(st) === 'fire' ? WAND.fire : 1) * (a.power || 1) : a.power;
  const heavy = combo === 3, shape = preview(F, 0, a.yaw, combo, a.more), lit = st.perk === 'infernal';
  const element = h.rage ? 'physical' : lit ? 'fire' : st.family === 'book' ? 'shadow' : st.family === 'staff' ? 'lightning' : a.bolt ? lightOf(st) : 'physical';
  emit(F, 'swing', p, { shape, combo, element, heavy, ...(a.bolt && { bolt: a.bolt }), ...(a.answer && { answer: true }), ...(a.step && { step: a.step }), ...(a.form && { form: a.form }), ...(a.pace && { pace: a.pace }) });
  let targets = F.enemies.filter(e => e.hp && !e.peaceful && contains(shape, e) && F.visible(p, e));
  if (a.bolt && a.bolt < 4 && targets.length > 1) targets = [targets.includes(F.target) ? F.target : targets.reduce((a, b) => (dist(p, b) < dist(p, a) ? b : a))]; // a small bolt finds one, the great one goes through all
  const dmg = power * (lit ? 1.22 : 1) * (a.air || a.sprint ? OUT.force : 1) * a.k /* CHAIN */ * (h.edge?.harder || 1) * (a.far ? LEAP.force : 1); // SPELLS-TWO: the long blue sword; REACH
  if (a.answer) h.answer = 0; // DODGE: one blow only, and only when it is really struck
  const first = h.edge && targets.length > 1 ? targets.includes(F.target) ? F.target : targets.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a)) : null // LONG, every weapon the same: the one you aim at gets it all, the others a part (others), but never less than a plain blow of this weapon: with the spell on nothing is weaker than without
    , rest = first ? Math.max(dmg * h.edge.others, dmg / h.edge.harder) : dmg;
  for (const e of targets) {
    if (ranged[st.family] && !h.rage) emit(F, 'arc', e, { element, combo, ...(a.bolt && { bolt: a.bolt }) });
    hit(F, e, first && e !== first ? rest : dmg, element, 0, { heavy, combo, bar: a.bar, ...(a.pace === 'whole' && { whole: true }), ...(a.answer && { answer: true }), ...(a.bolt && { bolt: a.bolt }) });
  }
  if (a.bolt === 4) for (const e of targets) if (!e.aloft && !e.dummy) send(F, e, 0, a.yaw, WAND.up.far, WAND.up);
  followed(F, a, targets);
  if (targets.length && heavy) {
    const more = a.bolt ? 1 : a.whole / ROUND; // CHAIN: a short row has more last blows in a minute, a long one fewer
    if (st.perk === 'blood') for (const e of targets.slice(0, 2)) if (e.hp) hit(F, e, 15 * more, element, 0, { secondary: true });
    if (st.perk === 'comet' && a.bolt === 4) { const from = targets[0]; for (const e of F.enemies.filter(e => e.hp && !e.peaceful && !targets.includes(e) && dist(from, e) < 5.5 && F.visible(from, e)).sort((a, b) => dist(from, a) - dist(from, b)).slice(0, 2)) { emit(F, 'arc', e, { from, element, combo: 0 }); hit(F, e, 15, element, 0, { secondary: true, from }); } }
    if (st.perk === 'thunder') chain(F, targets.find(e => e.hp), 0, 15 * more);
  }
  if (a.air && st.perk === 'celestial') {
    for (const e of targets) field(F, disc(e, 1.2), 'wind', 0, .24, s => strikeArea(F, s, 18, 'wind', 0, { secondary: true }));
  }
  if (heavy && (lit || st.perk === 'moon')) {
    const seen = new Set(), kind = lit ? 'fire' : 'wind';
    field(F, { ...disc(p, 1.65), yaw: a.yaw }, kind, 0, 0, s => {
      for (const e of F.enemies) if (!seen.has(e) && contains(s, e) && F.visible(s, e)) {
        seen.add(e); hit(F, e, 16 * (a.bolt ? 1 : a.whole / ROUND), kind);
      }
    }, .9, .04, 8);
  }
  if (st.perk === 'echo') field(F, shape, 'shadow', 0, .18, s => {
    emit(F, 'swing', s, { shape: s, combo, element: 'shadow', echo: true });
    strikeArea(F, s, dmg * .2, 'shadow', 0, { secondary: true });
  });
}

function start(F, key, aim, held = null) {
  const h = F.hero, p = F.player, st = F.stats;
  if (h.action?.skill) stopSpell(F);
  if (key) { openSpell(F, key, aim); return; }
  // DODGE: the first blow after a perfect dodge is at once the strong third one, with a longer step to the animal.
  const answer = h.answer > 0 && !held, wand = wandOf(F), long = longOf(F), chain = held ? 0 : answer ? long : nextCombo(h, long), speed = st.attackSpeed * (h.overcharge ? 1.3 : 1);
  // CHAIN: which blow this is, what it takes along from the one before, and whether you come out of a run, the air or a dodge (rt_chain.js)
  const blow = held || (wand ? null : chainOf(F)[chain]), as = held ? 3 : wand ? comboOf(chain) : blow.as, air = !!(h.hover || p.ground === false || p.ground === null), sprint = Math.hypot(p.vx, p.vz) > 5;
  const first = !h.comboTime, beat = held || answer ? { pace: '', k: 1 } : paceAt(h, as === 3, F.t), out = held || as === 3 ? '' : outOf(h, air, sprint, first), way = wayOfBlow(out), more = !wand && (way || blow?.far || blow?.wide) ? { far: way?.far ?? blow?.far, wide: way?.wide ?? blow?.wide } : null;
  // REACH: who stands beside you goes first; and the blow brings you to an animal a few steps off.
  const near = !ranged[st.family], prey = F.target; if (near) { F.target = beside(F, preview(F, 0, aim, as, more).range, first); if (F.target !== prey) aim = yawTo(p, F.target); }
  const leap = near && !answer ? leapOf(F, aim, preview(F, 0, aim, as, more).range, first) : 0, late = Math.min(LEAP.late, leap / LEAP.speed);
  const contact = late + Math.max(answer ? ANSWER.contact : 0, (held ? held.hit : wand ? answer ? WAND.quick : WAND.contact[chain] : blow.hit) / speed * (out === 'step' ? OUT.hit : 1)), duration = late + (held ? held.time : wand ? WAND.time[chain] : blow.time) / speed, was = answer || held ? h.combo : chain - 1;
  h.action = { kind: 'swing', skill: 0, t: 0, duration, contact, yaw: aim, answer, was,
    combo: as, bolt: wand ? held ? WAND.chain : chain : 0, next: contact, pulses: 0, leap, far: leap > 0, prey: F.target, air, sprint,
    step: chain, form: out || blow?.form || '', more, pace: held ? held.good ? 'whole' : 'held' : beat.pace, k: beat.k, whole: blow?.whole || 0, power: held && wand ? held.power / WAND.power[WAND.chain] : blow?.power || 0, full: held?.full || 0 };
  if (!wand || held) h.action.bar = (held ? held.power : blow.power) * (as === 3 ? 1.05 : .62); // how far it tires a big one: as much in a second with every weapon
  h.beat = held ? null : { presses: 0, at: 0, contact, end: 0, step: chain - 1, slow: wand ? 1 : slowOf(chainOf(F)), easy: wand ? 1 : easyOf(chainOf(F)) }; h.slipped = 0; if (held) h.calm = 0;
  h.combo = chain; h.comboTime = Math.max(duration, wand ? 0 : ROW) + TIMING.combo; // CHAIN: a row waits as long for you with every weapon
}

function action(F, input) {
  const h = F.hero, a = h.action, p = F.player;
  if (a.skill) return castSpell(F, input);
  a.t += DT;
  if (a.leap > 0 && a.t <= a.contact) closeIn(F, a, preview(F, 0, a.yaw, a.combo, a.more).range); // REACH
  p.yaw = a.yaw;
  if (a.bolt) lunge(F, a);
  if (a.t <= a.contact && p.ground && !ranged[F.stats.family] && F.target) {
    // A soft step brings the blade just into reach. Do not follow a retreating target
    // over a ledge or turn a missed swing into a teleport.
    const d = dist(p, F.target), reach = preview(F, 0, a.yaw, a.combo, a.more).range;
    if (d > reach - .38 && d < reach + (a.answer ? ANSWER.lunge * (F.target.duel ? SLIDE.answer : 1) : .82) && Math.abs(turn(yawTo(p, F.target) - a.yaw)) < .5) {
      Object.assign(p, trace(F, p, a.yaw, Math.min(a.answer ? ANSWER.step * (F.target.duel ? SLIDE.answer : 1) : .13, d - reach + .38)));
    }
  }
  if (a.t + 1e-8 >= a.next) { a.next = Infinity; a.pulses++; strike(F, a); }
  if (a.t >= a.duration - 1e-8) { h.action = null; if (h.beat) h.beat.end = F.t; }
}

// Keep only the next deliberate command. A double tap can be very close on a
// touchscreen. Let it finish a light stroke, never queue an entire automatic combo.
function buffer(F, input) {
  const h = F.hero, a = h.action, key = order(input.skill) ? 0 : input.skill || 0;
  { const grip = h.grip; h.grip = key; if (key && grip === key && isUltimate(key)) return; } // GREAT: a finger that stays down is one press, never two of them
  if (h.pending && h.pending.until < F.t - 1e-8) h.pending = null;
  const behind = h.evade >= F.t - 1e-8; // the dodge that waits goes first
  if (input.attack && !key && a?.kind === 'swing' && h.beat) { h.beat.presses++; h.beat.at = a.t; } // CHAIN: hammering or calm
  if (!input.attack && !key || behind && !key) return; // DODGE: a spell you chose after it comes out of it; a blow you were still tapping does not
  if (key && (!F.stats.skills.includes(key) || !isSpell(key))) return;
  // It cannot come: you hear that at once, and a blow that waits for its turn is not thrown away for it.
  const why = key ? refused(F, key, input.aim == null ? F.aim : input.aim) : '';
  if (why && !(why === 'short' && nearly(F, key)) && !(why === 'far' && (a || h.dodge > 0))) { emit(F, 'short', F.player, { skill: key, why }); return; }
  if (!key && h.pending?.key) return;
  let window = TIMING.buffer;
  if (h.dodge > 0) window = Math.max(window, h.dodge - TIMING.dodgeExit + DT);
  if (a?.kind === 'swing') {
    const rest = a.duration - a.t + DT;
    window = !key && (a.combo < 3 || rest <= TIMING.early) ? rest : TIMING.follow;
    if (key && a.combo === 3) window = Math.max(window, a.contact + TIMING.heavyCommit - a.t + DT);
  } else if (a?.kind === 'cast') window = clamp(a.duration - a.t + DT, TIMING.follow, .35);
  if (key) window = Math.max(window, HOPE);
  h.pending = { key, aim: input.aim == null ? null : F.aim, behind, until: behind ? h.evade + DT : F.t + Math.max(TIMING.buffer, window) };
}

function canFollow(a, key) {
  if (!a) return true;
  // One spell at a time. The one that goes on for long makes room for the next.
  if (a.skill) return !!key && a.kind === 'channel' && a.paid;
  // Preserve the rhythm of attack chains. Once the blade lands, a spell can replace recovery.
  return !!key && a.pulses > 0 && a.t >= a.contact + (a.combo === 3 ? TIMING.heavyCommit : .016);
}

function evade(F) {
  const h = F.hero, p = F.player;
  // Cancelling a light wind-up must not grant a free combo stage.
  if (h.action?.kind === 'swing' && !h.action.pulses) {
    h.combo = h.action.was; if (!h.combo) h.comboTime = 0;
  }
  stopSpell(F); // before it works it costs nothing
  h.action = null; h.evade = 0;
  if (h.pending?.behind) Object.assign(h.pending, { behind: false, until: F.t + TIMING.dodge - TIMING.dodgeExit + TIMING.buffer }); else h.pending = null;
  h.dodge = TIMING.dodge; h.dodgeCd = TIMING.dodgeCd;
  h.slipped = TIMING.dodge + .3; h.beat = null; // CHAIN
  h.protection = TIMING.protection; h.perfect = false; dodged(F); // BEAT
  h.escaped = F.warnings.filter(s => s.locked && (s.route ? !s.tagged && contains(s.route, p) : !s.started && contains(s, p)));
  const o = wayOut(F, h.evadeStick); // EVADE: the best way out of what is coming; nothing coming: where you point, or back
  h.direction = o?.yaw ?? h.evadeStick ?? back(F); h.stride = o?.stride || 1; h.slip = o ? { marks: o.marks, when: o.when, over: false } : null;
  if (F.enemies[0]?.duel) h.stride = Math.max(h.stride, SLIDE.dodge); // DUEL: clear of your own mirror image
  if (o) freeze(F, o.marks);
  h.left = { x: p.x, y: h.land ?? p.y, z: p.z, yaw: h.direction };
  emit(F, 'dodge', p, { yaw: h.direction, element: 'wind' });
  clouded(F, h.left); // SPELLS: 19
  if (F.stats.perk === 'storm') field(F, disc(p, 3), 'lightning', 0, .12, s => strikeArea(F, s, 7, 'lightning', 0), 2, .38);
}

// DODGE: where a dodge brings you in one step. A wall or an edge stops you a shoulder's width before it, and you glide
// along it instead of standing still against it.
function glide(F, p, yaw, length, ground) {
  const room = (at, l) => Math.min(l, dist(p, trace(F, p, at, l + BODY, ground)) - BODY);
  let far = room(yaw, length), way = yaw;
  if (far < length * .6) for (const k of [.6, -.6, 1.2, -1.2]) {
    const l = room(yaw + k, length * Math.cos(k)); if (l > far + 1e-6) { far = l; way = yaw + k; }
  }
  return far > 1e-6 ? trace(F, p, way, far, ground) : { x: p.x, y: ground, z: p.z };
}
// The stick is still: away from the animal, a hop back with your face to it. With no room behind you to one side of it.
function back(F) {
  const p = F.player, yaw = F.target ? yawTo(F.target, p) : p.yaw + Math.PI;
  return dist(p, trace(F, p, yaw, 3)) > 1.8 ? yaw : aside(F);
}
// Always to the same side of the animal, unless there is clearly more room on the other.
function aside(F) {
  const p = F.player, room = yaw => dist(p, trace(F, p, yaw, 3)), usual = F.aim + Math.PI / 2, other = F.aim - Math.PI / 2;
  return room(other) > room(usual) + .3 ? other : usual;
}

export function playHero(F, input) {
  const h = F.hero, p = F.player; input = gasping(F, input);
  tick(h, timers);
  if (!h.protection) h.escaped = null;
  if (!h.comboTime) h.combo = 0;
  h.speed = F.stats.speed * (h.overcharge ? 1.18 : 1) * (h.flight === 'glide' ? 1 + .55 * (1 - h.hover / 4) : 1) * paceOf(h) * gait(h) * (h.gather > GATHER.soft ? GATHER.walk : 1);
  h.way = Number.isFinite(input.move) ? input.move : null;
  flight(F, input);
  const a = h.action;
  if (input.dodge) {
    // Pressed during a heavy blow: keep this one press, and only this one. Pressed during the pause it is no press at
    // all, so a dodge never comes when you do not expect it: one dodge for one press, and only when the button is lit.
    const commit = a?.combo === 3 ? a.contact + TIMING.heavyCommit - a.t + DT : 0;
    h.evade = h.dodgeCd ? 0 : F.t + Math.max(TIMING.buffer, commit);
    if (h.evade) h.pending = null;
    h.evadeStick = Number.isFinite(input.move) ? input.move : undefined; // DODGE
    if (!h.evade) emit(F, 'spent', p, { left: h.dodgeCd }); // DODGE: too soon after the last one: say so, a button is never deaf
  }
  // Light swings can be abandoned immediately. Commit a heavy blow from the
  // downswing until just after contact, retaining an early dodge and its direction.
  // Out of a spell you may always step, only not while you are between two places.
  const cancel = !a || (a.skill ? !h.hidden && !(a.s.whole && a.paid && a.n < a.s.free) /* SPELLS-TWO */ : a.combo < 3 || a.t < .06 || a.t >= a.contact + TIMING.heavyCommit);
  if (h.evade >= F.t - 1e-8 && !h.dodgeCd && cancel && h.flight !== 'dive') evade(F);
  buffer(F, input);
  if (h.slip && !h.dodge) rolled(F); // EVADE
  if (h.dodge) {
    const travel = DT * (5.8 + 10 * h.dodge / TIMING.dodge) * h.stride;
    const ground = h.land ?? F.floor(p.x, p.z, p.y);
    if (Number.isFinite(ground) && Math.abs(ground - p.y) < 4) {
      const q = glide(F, p, h.direction, travel, ground); // DODGE
      p.x = q.x; p.z = q.z;
      if (p.ground) p.y = q.y;
    }
    // DODGE: back from the animal you hop, with your face to it; any other way you turn into the step.
    const foe = F.target; if (h.dodge > TIMING.dodge - DT * .5) h.hop = !!foe && Math.cos(turn(yawTo(p, foe) - h.direction)) < -.6;
    p.yaw = h.hop ? h.direction + Math.PI : h.direction; p.vx = p.vz = 0;
  }
  const full = gather(F, input); if (full) start(F, 0, F.aim, heldBlow(F, full)); // CHAIN: the button was kept pressed
  const q = h.pending;
  if (q && !(q.behind && h.evade >= F.t - 1e-8) && h.dodge <= TIMING.dodgeExit && h.flight !== 'dive' && canFollow(h.action, q.key)) {
    const aim = q.aim ?? F.aim, why = q.key ? refused(F, q.key, aim) : '';
    if (!why) start(F, q.key, aim);
    else if (!q.said) { q.said = true; emit(F, 'short', p, { skill: q.key, why }); }
    if (why !== 'short') h.pending = null;
  }
  if (h.action) action(F, input);
}
