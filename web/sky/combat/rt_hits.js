import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { BY_ID } from '../echo/rules/species.js';
import { broken, firm, guarded, opened, zap } from './rt_nature.js';
import { smart, fell, last } from './rt_brain.js'; // BRAIN
import { caught, jolted, raged, warded, charge, forceOf, FORCE, POINTS } from './rt_spells.js'; // SPELLS
import { classOf, worthOf } from '../echo/rules/spells.js'; // FORCE, FULL
import { worth, daze, touched } from './rt_joints.js'; // GIANT
import { boost, weight } from './rt_tricks.js'; // REWARD
import { FLINCH, bared, flinch, shaky, stout } from './rt_flinch.js'; // FLINCH
import { mostBy, worthNow, weightOf, shaken, answered, TORN } from './rt_beat.js'; // BEAT
import { aside, mostOn } from './rt_keen.js'; // KEEN
import { mine, leastBy, neverBy } from './rt_gap.js'; // GAP: what your level is worth against its level
import { borderOf, overTook } from './rt_border.js';
import { wrath, spared, lash, thrown, scorch, sore, passed, twice } from './rt_wrath.js'; // WRATH: the specials of the lava ox punish
import { greatLeft, greatTook } from './rt_herd.js'; // PACKS
import { gapOf } from './rt_gap.js';
import { EVEN, HELD, isHeld } from './rt_duel_table.js'; // DUEL
import { lighter, juggled } from './rt_aloft.js'; // SKYHOLD
import { DT, disc, dist, contains, beside, yawTo, tick, emit, trace } from './rt_space.js';
import { also } from './rt_added.js'; // BAG
import { holds } from './rt_finale.js'; // FINALE

// Player fields have an explicit lifetime and pulse interval. The engine can also use
// these for delayed cuts, echoes and travelling attacks. No timers survive an encounter.
export function field(F, shape, element, skill, delay, pulse, duration = delay, period = 0, speed = 0) {
  const s = { ...shape, element, skill, remaining: duration, duration, next: delay, pulse, period, speed, progress: 0 };
  F.fields.push(s);
  return s;
}
export function runFields(F) {
  // Process only fields that existed when this step started: a reaction can create a
  // new field, but never execute an unbounded cascade within a frame.
  for (let i = F.fields.length - 1; i >= 0; i--) {
    const s = F.fields[i];
    s.remaining -= DT; s.next -= DT;
    s.progress = Math.min(1, 1 - s.remaining / Math.max(DT, s.duration));
    if (s.speed) {
      const q = trace(F, s, s.yaw, s.speed * DT);
      if (dist(q, s) < .001) { F.fields.splice(i, 1); continue; }
      Object.assign(s, q);
    }
    if (s.next < 1e-8) { s.pulse(s); s.next += s.period; }
    if (s.remaining < 1e-8) F.fields.splice(i, 1);
  }
}
// BAG. What rounding cuts off is kept for the next one, so a small gift counts too: h.sip healing, e.crumb a hit, h.graze a blow on you.
const rest = n => Math.max(-.5, Math.min(.5, n));
export function heal(F, amount, skill) { // SPELLS-3: skill, only for the picture
  const h = F.hero, all = amount + (h.sip || 0), gain = Math.min(h.max - h.hp, Math.round(all));
  h.sip = h.hp < h.max ? rest(all - Math.round(all)) : 0; // BAG: small sips add up
  if (gain <= 0 || !h.hp) return;
  h.hp += gain; emit(F, 'heal', F.player, { amount: gain, element: 'water', ...(skill && { skill }) });
}

export function strikeArea(F, shape, amount, element, skill, flags = {}) {
  for (const e of F.enemies) {
    if (!e.hp || e.peaceful || !contains(shape, e) || !F.visible(shape, e)) continue;
    hit(F, e, amount, element, skill, flags);
  }
}

function react(F, e, name, element, skill) {
  if (e.reacts[name] > F.t || F.horde && !F.horde.may('react')) return; // WICKS
  e.reacts[name] = F.t + 2;
  emit(F, 'reaction', e, { name, element, skill });
  const splash = (s, n, k) => strikeArea(F, s, n, k, skill, { secondary: true });
  switch (name) {
    case 'vortex': case 'tempest':
      field(F, { ...disc(e, 1.65), yaw: yawTo(F.player, e) }, name === 'vortex' ? 'fire' : 'lightning', skill, .07,
        s => splash(s, 6, s.element), 1.7, .23, 3.2);
      break;
    case 'pulse': case 'ignite': case 'steam':
      field(F, disc(e, 2.5), element, skill, .1, s => splash(s, name === 'ignite' ? 17 : 9, element));
      break;
    case 'slick':
      field(F, disc(e, 3), 'ice', skill, .04, s => {
        for (const q of F.enemies) if (contains(s, q) && F.visible(s, q)) q.slow = 1.2;
      }, 3, .25);
      break;
    case 'dark':
      field(F, disc(e, 2), 'shadow', skill, .12, s => splash(s, 4, 'shadow'), 3, .5);
      break;
    case 'fracture': case 'eclipse':
      e.vulnerable = 3.5; break;
  }
}

// What a blow does to the body (picture and sound read the same words: view_impact.js, sound_hits.js).
// tier: 'tick' burning and echoes · 'light' first two cuts · 'third' · 'spell' · 'heavy'.
const PUSH = { third: .18, spell: .12, heavy: .45 };
const STAGGER = { medium: 1.3, ultimate: 2 }; // FORCE: a great spell shakes an animal harder
export const SLIDE = .2; // seconds in which it slides back
export const DOWN = { small: 2, boss: 1.6 }; // seconds when its bar is full: so long the guard of a boss is broken (rt_flinch.js); small + FIRM: another one stands firm for so long
// Held, frozen or shocked once, an animal stands firm for a moment: nobody keeps it from ever acting.
export const FIRM = 5;
// -> whether it took.
export function hold(e, seconds) {
  if (e.boss || e.firm > 0) return false;
  e.stun = Math.max(e.stun, seconds); if (!e.helper) e.firm = seconds + (e.demon ? e.role === 'elite' ? 4 : 1.5 : FIRM); // WICKS
  return true;
}
export const NERVE = 5; // after an attack that was broken off it holds on for this long
const BODY = .35; // metres of floor there must be behind it
const tierOf = (f, skill) => f.gift ? f.still ? 'light' : 'spell' : f.secondary ? 'tick' : f.answer ? 'heavy' : f.combo === 3 ? 'third' : f.heavy ? 'heavy' : skill || !f.combo ? 'spell' : 'light';
const mass = e => { const s = BY_ID[e.species]?.stages[e.stage ? 1 : 0]?.size || .6; return e.boss ? .27 : Math.max(.4, Math.min(1, .62 / s)); };

// It is moved by its own steps on the ground, never over an edge or through a wall, and never out of an attack that has
// already chosen its line: then what you see on the ground would no longer be true.
function shove(F, e, from, tier, crit, free) {
  let far = e.hp ? (PUSH[tier] || 0) + (crit && tier !== 'tick' ? .05 : 0) : .5;
  if (!far || e.stationary || e.lift > 0 || !free && e.cue && e.cue.t >= e.cue.duration * e.cue.lock) return;
  far *= mass(e);
  const yaw = dist(from, e) > .05 ? yawTo(from, e) : e.yaw + Math.PI;
  const room = Math.max(0, dist(e, trace(F, e, yaw, far + BODY)) - BODY);
  if (room < .01) return;
  // The last blow of all: nobody steps the clock any more, so it is put down there at once and the picture slides it.
  if (!e.hp) Object.assign(e, trace(F, e, yaw, Math.min(far, room)));
  else e.shove = { yaw, left: Math.min(far, room), time: SLIDE };
}
function slide(F, e) {
  const s = e.shove; if (!s) return;
  if (e.lift > 0 || e.cue && !e.stun && e.cue.t >= e.cue.duration * e.cue.lock) { e.shove = null; return; }
  // Fast at first, then it finds its feet.
  const k = Math.min(1, DT / s.time), step = s.left * (1 - (1 - k) * (1 - k));
  const q = trace(F, e, s.yaw, step + BODY), room = dist(e, q) - BODY;
  if (room < step - 1e-6) { e.shove = null; return; }
  Object.assign(e, trace(F, e, s.yaw, step));
  s.left -= step; s.time -= DT;
  if (s.time < 1e-8) e.shove = null;
}

// DODGE: the one blow after a perfect dodge (rt_hero.js). lunge: metres beyond its reach from where it still comes ·
// step: metres a tick · contact: it never lands sooner than this, so you see it come · open: seconds in which you may give it.
export const ANSWER = { lunge: 2, step: .3, contact: .1, open: 1.4 };
// All damage to enemies goes through this function, including finishing ticks, chain
// jumps, companions and reflected attacks.
export function hit(F, e, amount, element = 'physical', skill = 0, flags = {}) {
  if (!e?.hp || e.peaceful || F.result || F.finale || (e.under || e.born > 0) && !flags.end) return false; // under: the empress below the floor
  const h = F.hero, st = F.stats, { secondary, heavy, combo = 0, from = F.player } = flags;
  const crit = !secondary && F.rand() < st.crit;
  let scale = st.attack * (crit ? st.critDamage : 1) * (e.bared > 0 && !e.boss ? skill ? FLINCH.spell : FLINCH.more : e.vulnerable || e.bared > 0 || e.broken ? 1.3 : 1);
  if (skill) scale *= forceOf(skill); else if (combo > 0 && !secondary) scale *= h.rage ? FORCE.claws : h.copy ? FORCE.cut : Math.max(F.horde ? FORCE.crowd : 0, st.cut ?? FORCE.cut); // FORCE: a cut is the small thing, a spell the great one; what a weapon does by itself stays whole
  if (h.rage && (skill || from === F.player)) scale *= h.rage.k; // SPELLS: how strong a spell is stands in its table, echo/rules/spells.js
  if (element !== 'physical') scale *= 1 + st.elemental * (skill ? 1 : .35); // SPEED: things that make an element stronger are for spells; a cut of a staff, a book or fire gets a third of it
  if (skill && st.affinity) { const own = st.affinity.own[skill]; if (own || st.affinity.of.includes(element)) scale *= (1 + st.affinity.more) * (own || 1); } // your own element
  if (element === 'lightning') scale *= (e.wet ? skill ? 1.45 : 1.1 : 1) * /* SPEED: a cut gets little of it: with a water friend a staff was done in half the time of every other weapon */ (h.overcharge ? 1.3 : 1);
  if (!secondary) {
    const trigger = name => react(F, e, name, element, skill);
    if (heavy && e.frost) { trigger('shatter'); scale *= 1.85; e.frost = 0; }
    if (element === 'lightning') {
      if (e.wet) trigger('surge');
      if (e.metal) trigger('pulse');
      if (e.frost) trigger('fracture');
      if (e.wind) trigger('tempest');
      e.shock = 2.5;
    }
    if (element === 'ice') {
      if (e.wet) trigger('slick');
      e.frost = 3.5; e.slow = 2.5;
    }
    if (element === 'wind') {
      if (e.burn) trigger('vortex');
      if (e.shock) trigger('tempest');
      e.wind = 3;
    }
    if (element === 'fire') {
      if (e.wind) trigger('vortex');
      if (e.poison) trigger('ignite');
      if (e.shadow) trigger('dark');
      if (e.wet) trigger('steam');
      if (e.gravity && skill === 8) { trigger('orbit'); scale *= 1.2; }
      if (!e.burn) e.ember = .55;
      e.burn = 3; e.burnSkill = skill;
    }
    if (element === 'shadow') {
      if (e.gravity) trigger('eclipse');
      if (e.burn) trigger('dark');
      e.shadow = 3;
    }
    if (element === 'gravity') {
      if (e.shadow) trigger('eclipse');
      e.gravity = 4;
    }
    if (element === 'water') e.wet = 5;
    if (crit && st.perk === 'winter') {
      field(F, disc(e, 2.8), 'ice', 0, .05, s => {
        splashFrost(F, s, 1);
        strikeArea(F, s, 9, 'ice', 0, { secondary: true });
      });
    }
  }
  if (e.boss && !e.broken && !e.demon) scale *= .78;
  scale *= lighter(e, secondary); // SKYHOLD
  scale *= e.demon ? F.horde?.worth?.(e, from) ?? 1 : worth(e, secondary); // GIANT: its weak place. WICKS: x1.5 while a boss stands open
  const boots = boost(F, e, from === F.player ? combo : 0, secondary); scale *= boots; // REWARD
  const now = worthNow(F, e, flags, !!heavy || combo === 3, boots); scale *= now.k; // BEAT: the answer, an opening, its armour
  const plate = secondary ? 1 : guarded(F, e, from, combo);
  scale *= plate;
  const gap = mine(F, e, skill); // GAP: no single blow takes more than half the life of a wild animal near your level: nobody falls at once, whatever you wear. Far below you it does
  const exact = (e.duel ? isHeld(F) && !skill && !secondary ? HELD.force : EVEN[st.family] || 1 : 1) /* DUEL */ * Math.min(Math.max(amount * scale * gap.k, secondary ? 0 : e.max * gap.least) * worthOf(h, skill) /* FULL */ + (h.copy ? 0 : e.crumb || 0), e.max * gap.most, greatLeft(F, e, skill, gapOf(F, e)) /* PACKS */), total = Math.max(1, Math.round(exact)); if (!h.copy) e.crumb = rest(exact - total); // BAG
  touched(F, e, total, secondary); /* GIANT */
  const blocked = flags.end ? 0 : Math.min(e.shield, total);
  if (blocked) {
    e.shield -= blocked;
    emit(F, 'shield', e, { from, element, skill, combo, amount: blocked });
  }
  const barrier = borderOf(F, e, skill); // a great spell goes on over the border of a part
  const dmg = flags.end ? e.hp : Math.min(Math.max(0, e.hp - barrier), e.demon && e.boss && F.horde?.border ? F.horde.border(e, total - blocked) : total - blocked);
  if (!flags.end && dmg >= e.hp && holds(F, e, skill, from)) return false; // FINALE: the blow that would end it waits for its film
  const added = flags.added || !secondary && skill && st.up?.[skill]?.added; // BAG
  if (flags.state === 'burn') { if (!e.burn) e.ember = .55; e.burn = 3; e.burnSkill = 0; } else if (flags.state === 'chill') { e.frost = Math.max(e.frost || 0, 1); e.slow = 2; } // WICKS: a gift sets the state and wakes nothing
  if (dmg > 0) {
    e.hp -= dmg; greatTook(F, e, skill, dmg); /* PACKS */ overTook(F, e, skill, dmg);
    e.flinch = heavy ? .19 : .11;
    // Busy with its own blow: a light cut only makes it shiver, a strong one in the last half of the wind-up breaks it off.
    const tier = tierOf(flags, skill), q = e.cue, busy = !!q && q.t >= q.duration * .5 && q.t < q.duration && !e.stun;
    const beside = aside(F, e); // SWARM
    const strong = tier === 'third' || tier === 'heavy', tears = !!q?.light && (flags.tear || h.rage && combo > 0) && q.t < q.duration && !e.stun, // SPELLS: 1 and 40 stop a light blow
      broke = (tears || busy && strong && !q.light && !firm(e, from, tier === 'heavy')) && !e.boss && e.hp > 0 && !(e.nerve > 0) && !(beside && !skill) && (!!skill || !!h.rage || flinch(F, e)); // FLINCH: a weapon
    emit(F, 'hit', e, { amount: dmg, from, element, skill, combo, ...(flags.bolt && { bolt: flags.bolt }), crit, heavy: !!heavy, tier, braced: (busy || now.kind === 'armour') && !broke, broke, ...(added && { added }), ...(flags.gift && { gift: flags.gift }), ...(flags.answer && { answer: true }), ...(flags.whole && { whole: true }) /* CHAIN */, ...(now.kind && now.kind !== 'answer' && { [now.kind]: true }) });
    if (broke) {
      e.nerve = NERVE; if (skill || h.rage) e.stun = Math.max(e.stun, tears ? .3 : .55);
      emit(F, 'interrupt', e, { from, element, skill, combo });
    }
    if (flags.answer) answered(F, e); // BEAT
    if (e.aloft && e.hp > 0) juggled(F, e, element, skill, flags); // SKYHOLD
    smart(F, e, dmg, strong); // BRAIN
    shove(F, e, from, tier, crit, broke);
    if (st.leech) heal(F, dmg * st.leech);
    if (added && !secondary) also(F, e, skill, added); // BAG
    if (!e.hp) {
      // BRAIN. How it was felled: yaw = the way of the blow, force 0..1, leads = the strongest of its group, last = the hunt is over.
      emit(F, 'death', e, { from, element, skill, combo, heavy: !!heavy, yaw: dist(from, e) > .05 ? yawTo(from, e) : e.yaw + Math.PI, force: Math.min(1, total / (e.max * .2)), leads: !!e.leads, last: last(F, e), ...(flags.gift && { gift: flags.gift, again: !!flags.again }) });
      if (st.perk === 'void') well(F, e, 3, 0, 1.3);
      fell(F, e); // BRAIN
    } else if (!e.broken && !(e.boss && e.bared > 0)) {
      const force = (secondary ? 1 : flags.bar ? flags.bar /* CHAIN */ : heavy ? 26 : (flags.stagger || 9) * (e.boss ? 1 : (skill && STAGGER[classOf(skill)]) || 1)) * plate * now.bar * (1 - beside) + now.plus + (broke && !tears ? TORN : 0), soft = opened(F, e, from, strong, combo); // BRAIN: the soft side counts in full
      e.stagger = Math.min(e.cue?.string?.great || e.string?.great ? 98 : stout(e) || shaky(F, e) ? 100 : 99 /* FLINCH: full, but not so soon again */, e.stagger + force * (e.boss ? .48 * daze(e, secondary) : e.helper ? 1 : e.firm > 0 ? .3 : .6) + soft + weight(F, e)); // REWARD: weight PERIL: its great blow it finishes; the next hit after that brings it down
      if (e.stagger >= 100) {
        e.stagger = 0; bared(e, e.boss ? DOWN.boss : FLINCH.bare); if (!e.boss) { flinch(F, e); if (!e.helper) e.firm = DOWN.small + FIRM; } /* FLINCH: a boss goes on */ emit(F, 'stagger', e, { from, element, combo }); broken(e);
      } else if (flags.stun) flinch(F, e, flags.stun * (1 - beside));
    }
  }
  return dmg > 0;
}

export function splashFrost(F, shape, seconds) {
  for (const e of F.enemies) {
    if (!e.hp || e.peaceful || !contains(shape, e) || !F.visible(shape, e)) continue;
    if (e.wet) react(F, e, 'slick', 'ice', 0);
    e.frost = seconds;
    flinch(F, e, seconds);
  }
}
export function well(F, at, radius, skill, duration = 2.2) {
  field(F, disc(at, radius), 'gravity', skill, 0, s => {
    for (const e of F.enemies) {
      if (!e.hp || e.peaceful || !contains(s, e) || !F.visible(s, e)) continue;
      e.gravity = 4;
      if (!e.boss) Object.assign(e, trace(F, e, yawTo(e, s), Math.min(.38, dist(e, s))));
    }
  }, duration, .1);
  field(F, disc(at, radius), 'gravity', skill, duration, s => strikeArea(F, s, 36, 'gravity', skill, { heavy: true }));
}

// The jump of the Dondergod blade. The spell with the same picture: rt_spells.js.
export function chain(F, first, skill, power) {
  const used = new Set();
  let e = first, from = F.player;
  for (let n = 0; e && n <= 2; n++) {
    used.add(e);
    emit(F, 'arc', e, { from, skill, element: 'lightning' });
    hit(F, e, power, 'lightning', skill, { from, ...zap(e, 1) });
    from = e; power *= .76; e = null;
    let best = Infinity;
    for (const q of F.enemies) {
      if (!q.hp || q.peaceful || used.has(q)) continue;
      const d = dist(from, q), cost = d + (q.wet ? 0 : 10);
      if (d <= (from.wet || q.wet ? 8 : 5) && cost < best && F.visible(from, q)) { e = q; best = cost; }
    }
  }
}

// s.plain: a normal attack of a monster (rt_plain.js). It has measured its reach itself; no roll, no moment of grace keeps it off, and it gives none either.
export function hurt(F, s) {
  const h = F.hero, p = F.player, st = F.stats, e = s.source;
  if (F.result || !e.hp || (s.plain ? h.hidden > 0 || !(h.hp > 0) : h.safe) || !F.visible(e, p, true)) return false;
  // A sideways escape from the locked lane is still perfect if the invulnerable
  // window overlaps contact. Running clear before the dodge earns no bonus.
  // Contact of a charge is the moment the shoulder comes past you, not its start.
  if (!s.plain && !contains(s, p) && !(h.protection && h.escaped?.includes(s) && (!s.route || beside(s, p)))) return false;
  if (s.low && p.y - F.floor(p.x, p.z, p.y) > .65) return false;
  const meta = { from: e, element: s.element, shape: s, ...(s.plain && { plain: true, normal: true /* the same for the picture: view_strike.js */ }) };
  if (h.protection && !s.plain) {
    if (!h.perfect) {
      h.perfect = h.saved = true; h.dodgeCd *= .36; h.overcharge = Math.max(h.overcharge, 1.4); h.answer = ANSWER.open; charge(F, POINTS.perfect + (F.stats.calm || 0)); // BAG
      const all = e.cue?.marks || [s];
      emit(F, 'perfect', p, { ...meta, part: all.indexOf(s) + 1, left: all.filter(m => !m.started).length });
    }
    return true;
  }
  if (h.slip?.marks.includes(s)) return true; // EVADE: the one attack this dodge was for
  const w = wrath(F, e, s), low = scorch(F, e, s); if (w && spared(F, e, w) || !low || passed(F, e)) return true; // WRATH: never two in a row
  const exact0 = Math.min(mostOn(F, e) /* KEEN */, mostBy(F, e) /* PERIL */, s.damage * weightOf(F, e) /* BEAT */ * (1 - st.defence) * (s.element === 'physical' ? 1 : 1 - st.resist) * (h.rage?.more || 1)), exact = (w ? Math.max(w.share, Math.min(.65, leastBy(F, e, s))) * h.max * (h.rage?.more || 1) : Math.min(low, neverBy(F, e), Math.max(exact0, leastBy(F, e, s) * h.max)) /* GAP */) + (h.graze || 0); // BAG
  let amount = Math.max(1, Math.round(exact));
  // SPELLS: blown away by 29, caught by a blade or the fox, or kept off by the line round you.
  if (h.gust > 0 && s.projectile) return true;
  if (!s.plain) h.safe = .48; h.graze = rest(exact - amount);
  if (e.cue?.light && caught(F, amount)) return true;
  raged(F); if (w) lash(F, e, w); else sore(F, e, exact); twice(F, e, exact);
  if (!(amount = warded(F, amount, e))) return true;
  const blocked = Math.min(amount, h.shield);
  if (blocked) { h.shield -= blocked; emit(F, 'shield', p, { ...meta, amount: blocked }); }
  if (blocked < amount) {
    h.hp = Math.max(0, h.hp - amount + blocked); if (!s.plain) h.flinch = .18 * (1 - st.staggerResist);
    emit(F, 'hurt', p, { ...meta, amount: amount - blocked });
    if (!s.plain) { jolted(F, amount - blocked); shaken(F, e); if (w) thrown(F, e, w); } // BEAT
    if (!h.hp && st.perk === 'phoenix' && !h.revived) {
      h.revived = true; h.hp = Math.ceil(h.max * .4); h.safe = 2;
      emit(F, 'heal', p, { amount: h.hp, element: 'fire' });
      strikeArea(F, disc(p, 4), 35, 'fire', 0);
    }
    if (!h.hp) { emit(F, 'death', p, meta); F.result = 'lose'; }
  }
  return true;
}

const less = v => v - DT < 1e-8 ? 0 : v - DT; // as tick(), written out: this runs for every animal at every step
function timers(e) { // SPEED
  if (e.wet > 0) e.wet = less(e.wet);
  if (e.stun > 0) e.stun = less(e.stun);
  if (e.broken > 0) e.broken = less(e.broken);
  if (e.burn > 0) e.burn = less(e.burn);
  if (e.ember > 0) e.ember = less(e.ember);
  if (e.flinch > 0) e.flinch = less(e.flinch);
  if (e.vulnerable > 0) e.vulnerable = less(e.vulnerable);
  if (e.shock > 0) e.shock = less(e.shock);
  if (e.frost > 0) e.frost = less(e.frost);
  if (e.slow > 0) e.slow = less(e.slow);
  if (e.gravity > 0) e.gravity = less(e.gravity);
  if (e.wind > 0) e.wind = less(e.wind);
  if (e.shadow > 0) e.shadow = less(e.shadow);
  if (e.poison > 0) e.poison = less(e.poison);
  if (e.nerve > 0) e.nerve = less(e.nerve);
  if (e.firm > 0) e.firm = less(e.firm);
  if (e.steady > 0) e.steady = less(e.steady); // FLINCH
  if (e.bared > 0) e.bared = less(e.bared);
}
export function tickStatuses(F, e) {
  const broken = e.broken;
  timers(e);
  slide(F, e);
  if (broken && !e.broken) e.stagger = 0;
  if (e.burn && !e.ember) {
    hit(F, e, 3, 'fire', e.burnSkill, { secondary: true });
    e.ember = .55;
  }
}
