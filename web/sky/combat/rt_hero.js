import { DT, clamp, disc, cone, lane, yawTo, turn, dist, trace, emit, tick, contains } from './rt_space.js';
import { field, strikeArea, hit, heal, chain } from './rt_hits.js';
import { SKILLS } from './rt_skills.js';
import { magic } from './rt_magic.js';
import { order } from './rt_nature.js';

// All times are seconds. The clock advances in steps of DT, independently of drawing.
export const TIMING = {
  buffer: .1, early: .25, protection: .16, dodge: .275, dodgeCd: .82, combo: .88,
  follow: .16, heavyCommit: .045, dodgeExit: .1,
};
const groundRange = { 3: 3.4, 5: 2, 8: 3.5, 9: 2.8, 13: 1.2, 14: 3, 15: 1.3, 17: 4, 25: 3, 30: 3, 36: 3, 37: 4 };
const timers = ['dodgeCd', 'dodge', 'protection', 'safe', 'counter', 'fire', 'reflect', 'absorb', 'clones', 'overcharge', 'flinch', 'comboTime'];
const channels = [1, 6, 27];
const instant = [23, 24, 26, 35];
const melee = { sword: 2.75, greatsword: 3.1, dual: 2.5, katana: 3, spear: 3.8, hammer: 2.75, gauntlets: 2.4 };
const ranged = { bow: 10, staff: 8, book: 7 };
const cdOf = (F, id) => SKILLS[id].cd * (1 - F.stats.cdr);

const nextCombo = h => h.comboTime ? h.combo % 3 + 1 : 1;
export function preview(F, id, yaw = F.aim, combo = nextCombo(F.hero)) {
  const p = F.player, e = F.target, reach = SKILLS[id]?.range, radius = groundRange[id], k = F.stats.family;
  if (!id) return ranged[k] ? lane(p, yaw, ranged[k], 1.3) : cone(p, yaw, (melee[k] || 2.75) + (e?.boss ? .95 : 0), combo === 3 ? 3.5 : 2.55);
  if (radius) {
    const d = e && Math.abs(turn(yaw - yawTo(p, e))) < .6 ? Math.min(reach, dist(p, e)) : reach;
    return disc(trace(F, p, yaw, d, F.hero.land ?? p.y), radius);
  }
  if (id === 6) return cone(p, yaw, reach, 1.24);
  if ([11, 22, 29].includes(id)) return disc(p, reach || 3.4);
  return reach ? lane(p, yaw, reach, [12, 31].includes(id) ? 1.5 : 2) : disc(p, 1);
}

function flight(F, input) {
  const h = F.hero, p = F.player;
  if (!h.hover) return;
  h.hover = Math.max(0, h.hover - DT);
  const base = h.land, ground = F.floor(p.x, p.z, base);
  if (Number.isFinite(ground) && Math.abs(ground - base) <= .42) {
    h.land = ground;
    h.landing = { x: p.x, y: ground, z: p.z };
  } else {
    p.x = h.landing.x; p.z = h.landing.z;
    p.vx = p.vz = 0;
  }
  if (h.flight === 'glide' && input.attack) { h.hover = Math.min(.25, h.hover); h.slam = true; }
  h.height = clamp(h.height + DT * (input.up ? 2 : input.down ? -2.6 : 0), .7, 3.6);
  if (h.flight === 'dive') {
    const goal = h.diveTarget, yaw = yawTo(p, goal);
    const q = trace(F, p, yaw, Math.min(dist(p, goal), DT * 15), h.land);
    p.x = q.x; p.z = q.z; h.land = q.y;
  }
  const altitude = h.height * Math.min(1, h.hover / (h.flight === 'dive' ? .22 : .45));
  p.ground = null; p.vy = 0;
  p.y += clamp(h.land + altitude - p.y, -.32, .14);
  if (h.hover < 1e-8) {
    p.y = h.land;
    if (h.slam || h.flight === 'dive') {
      const element = h.slam ? 'wind' : 'fire', s = disc(p, 2.8), skill = h.slam ? 20 : 9;
      emit(F, 'impact', p, { element, shape: s, skill });
      strikeArea(F, s, 46, element, skill, { heavy: true });
    }
    h.flight = h.land = null; h.slam = false; h.hover = 0;
  }
}

function takeOff(F, id, shape) {
  const h = F.hero, p = F.player, floor = F.floor(p.x, p.z, h.land ?? p.y);
  if (!Number.isFinite(floor) || p.y - floor > 4) return;
  h.flight = id === 9 ? 'dive' : id === 20 ? 'glide' : 'hover';
  h.hover = ({ 19: 6, 20: 4, 9: .62, 28: 7, 37: 1.8 })[id];
  h.diveTarget = shape; h.land = floor; h.height = id === 9 ? 2.9 : 1.65;
  h.landing = { x: p.x, y: floor, z: p.z };
  if (id === 28) h.shield = h.shieldMax = Math.round(h.max * .2);
}

function strike(F, a) {
  const st = F.stats, h = F.hero, p = F.player, combo = a.combo, power = combo === 3 ? 27 : combo === 2 ? 18 : 15;
  const heavy = combo === 3, shape = preview(F, 0, a.yaw, combo), lit = h.fire || st.perk === 'infernal';
  const element = lit ? 'fire' : st.family === 'book' ? 'shadow' : st.family === 'staff' ? 'lightning' : 'physical';
  emit(F, 'swing', p, { shape, combo, element, heavy });
  const targets = F.enemies.filter(e => e.hp && !e.peaceful && contains(shape, e) && F.visible(p, e));
  const dmg = power * (lit ? 1.22 : 1) * (a.air || a.sprint ? 1.16 : 1);
  for (const e of targets) {
    if (ranged[st.family]) emit(F, 'arc', e, { element, combo });
    hit(F, e, dmg, element, 0, { heavy, combo });
  }
  if (targets.length && heavy) {
    if (st.perk === 'blood') heal(F, h.max * .08);
    if (st.perk === 'thunder') chain(F, targets.find(e => e.hp), 0, 15);
  }
  if (a.air && st.perk === 'celestial') {
    for (const e of targets) field(F, disc(e, 1.2), 'wind', 0, .24, s => strikeArea(F, s, 18, 'wind', 0, { secondary: true }));
  }
  if (heavy && (lit || st.perk === 'moon')) {
    const seen = new Set(), kind = lit ? 'fire' : 'wind';
    field(F, { ...disc(p, 1.65), yaw: a.yaw }, kind, 0, 0, s => {
      for (const e of F.enemies) if (!seen.has(e) && contains(s, e) && F.visible(s, e)) {
        seen.add(e); hit(F, e, 16, kind);
      }
    }, .9, .04, 8);
  }
  const copies = h.clones ? 2 : st.perk === 'echo' ? 1 : 0;
  for (let i = 0; i < copies; i++) field(F, shape, 'shadow', 0, .18 * (i + 1), s => {
    emit(F, 'swing', s, { shape: s, combo, element: 'shadow', echo: true });
    strikeArea(F, s, dmg * (h.double ? .68 : .42), 'shadow', 0, { secondary: true });
  });
}

function start(F, key, aim) {
  const h = F.hero, e = F.target, p = F.player, st = F.stats;
  if ([1, 27, 15, 13].includes(key) && (!e || dist(p, e) > SKILLS[key].range || Math.abs(turn(aim - yawTo(p, e))) > .72)) return;
  const channel = channels.includes(key), chain = key ? 0 : nextCombo(h);
  const speed = st.attackSpeed * (h.overcharge ? 1.3 : 1);
  const contact = key ? instant.includes(key) ? DT : .11 : [0, .083, .1, .166][chain] / speed;
  const duration = key ? channel ? key === 6 ? 1.8 : 1.1 : .29 : [0, .32, .34, .48][chain] / speed;
  h.action = { kind: channel ? 'channel' : key ? 'cast' : 'swing', skill: key, t: 0, duration, contact, yaw: aim,
    combo: chain, next: contact, pulses: 0, air: !!(h.hover || p.ground === false || p.ground === null), sprint: Math.hypot(p.vx, p.vz) > 5 };
  if (!key) { h.combo = chain; h.comboTime = duration + TIMING.combo; }
  else {
    h.cd[key] = cdOf(F, key);
    emit(F, 'cast', p, { element: SKILLS[key].element, skill: key, shape: preview(F, key, aim) });
  }
}

function action(F, input) {
  const h = F.hero, a = h.action, id = a.skill, p = F.player;
  a.t += DT;
  if (a.kind === 'channel') {
    if (a.pulses && input.held !== id) { h.action = null; return; }
    a.yaw += clamp(turn(F.aim - a.yaw), -.12, .12);
    if (id !== 6 && (!F.target?.hp || dist(p, F.target) > SKILLS[id].range || Math.abs(turn(a.yaw - yawTo(p, F.target))) > .9)) {
      h.action = null; return;
    }
  }
  p.yaw = a.yaw;
  if (!id && a.t <= a.contact && p.ground && !ranged[F.stats.family] && F.target) {
    // A soft step brings the blade just into reach. Do not follow a retreating target
    // over a ledge or turn a missed swing into a teleport.
    const d = dist(p, F.target), reach = preview(F, 0, a.yaw).range;
    if (d > reach - .38 && d < reach + .82 && Math.abs(turn(yawTo(p, F.target) - a.yaw)) < .5) {
      Object.assign(p, trace(F, p, a.yaw, Math.min(.13, d - reach + .38)));
    }
  }
  if (a.t + 1e-8 >= a.next) {
    const s = preview(F, id, a.yaw);
    a.next = Infinity; a.pulses++;
    switch (id) {
      case 0: strike(F, a); break;
      case 1: case 27:
        chain(F, F.target, id, (id === 27 ? 1.28 : 1) * (a.pulses === 1 ? 17 : 10), a.pulses);
        a.next = a.t + .2; break;
      case 6:
        emit(F, 'impact', p, { element: 'fire', shape: s, skill: id });
        strikeArea(F, s, a.pulses === 1 ? 17 : 8, 'fire', id);
        a.next = a.t + .16; break;
      case 7: h.fire = 8; break;
      case 9: case 19: case 20: case 28: takeOff(F, id, s); break;
      case 37: takeOff(F, id, s); magic(F, a, s); break;
      default: magic(F, a, s);
    }
  }
  if (a.t >= a.duration - 1e-8) h.action = null;
}

// Keep only the next deliberate command. A double tap can be very close on a
// touchscreen. Let it finish a light stroke, never queue an entire automatic combo.
function buffer(F, input) {
  const h = F.hero, a = h.action, key = order(input.skill) ? 0 : input.skill || 0;
  if (h.pending && h.pending.until < F.t - 1e-8) h.pending = null;
  if (h.evade >= F.t - 1e-8) return; // the dodge that waits goes first
  if (!input.attack && !key) return;
  if (key && (!F.stats.skills.includes(key) || !SKILLS[key] || h.cd[key] > TIMING.buffer + 1e-8)) return;
  if (!key && h.pending?.key) return;
  let window = TIMING.buffer;
  if (h.dodge > 0) window = Math.max(window, h.dodge - TIMING.dodgeExit + DT);
  if (a?.kind === 'swing') {
    const rest = a.duration - a.t + DT;
    window = !key && (a.combo < 3 || rest <= TIMING.early) ? rest : TIMING.follow;
    if (key && a.combo === 3) window = Math.max(window, a.contact + TIMING.heavyCommit - a.t + DT);
  } else if (a?.kind === 'cast') window = Math.max(TIMING.follow, a.duration - a.t + DT);
  h.pending = { key, aim: input.aim == null ? null : F.aim, until: F.t + Math.max(TIMING.buffer, window) };
}

function canFollow(a, key, held) {
  if (!a) return true;
  if (!a.pulses) return false;
  if (a.kind === 'channel') return held !== a.skill || instant.includes(key);
  // Preserve the rhythm of attack chains. Once the blade lands, a skill can
  // replace recovery, and a timed block can take over at contact.
  if (a.kind === 'swing') {
    if (!key) return false;
    const recovery = a.combo === 3 ? TIMING.heavyCommit : instant.includes(key) ? 0 : .016;
    return a.t >= a.contact + recovery;
  }
  return ![2, 21].includes(a.skill) && a.t >= a.contact + .055;
}

function evade(F) {
  const h = F.hero, p = F.player;
  // Cancelling a light wind-up must not grant a free combo stage.
  if (h.action?.kind === 'swing' && !h.action.pulses) {
    h.combo--; if (!h.combo) h.comboTime = 0;
  }
  h.action = h.pending = null; h.evade = 0; h.dodge = TIMING.dodge; h.dodgeCd = TIMING.dodgeCd;
  h.protection = TIMING.protection; h.perfect = false;
  h.escaped = F.warnings.filter(s => s.locked && (s.route ? !s.tagged && contains(s.route, p) : !s.started && contains(s, p)));
  h.direction = h.evadeYaw; h.left = { x: p.x, y: h.land ?? p.y, z: p.z, yaw: h.direction };
  emit(F, 'dodge', p, { yaw: h.direction, element: 'wind' });
  if (F.stats.perk === 'storm') field(F, disc(p, 3), 'lightning', 0, .12, s => strikeArea(F, s, 7, 'lightning', 0), 2, .38);
}

export function playHero(F, input) {
  const h = F.hero, p = F.player;
  tick(h, timers);
  if (!h.protection) h.escaped = null;
  for (const id of F.stats.skills) if (h.cd[id]) {
    const left = h.cd[id] - DT;
    h.cd[id] = left < 1e-8 ? 0 : left;
    if (!h.cd[id]) emit(F, 'ready', p, { skill: id, element: SKILLS[id].element });
  }
  if (!h.comboTime) h.combo = 0;
  h.speed = F.stats.speed * (h.overcharge ? 1.18 : 1) * (h.flight === 'glide' ? 1 + .55 * (1 - h.hover / 4) : 1);
  flight(F, input);
  const a = h.action;
  if (input.dodge) {
    // Pressed a bit early, during the blow or in the last quarter second of the pause: keep this one press, and only
    // this one. Much too early is no press at all, so a dodge never comes when you no longer expect it.
    const commit = a?.combo === 3 ? a.contact + TIMING.heavyCommit - a.t + DT : a?.kind === 'cast' && !a.pulses ? a.contact - a.t + DT : 0;
    h.evade = h.dodgeCd > TIMING.early ? 0 : F.t + Math.max(TIMING.buffer, commit, h.dodgeCd + DT);
    if (h.evade) h.pending = null;
    h.evadeYaw = Number.isFinite(input.move) ? input.move : F.aim + Math.PI / 2;
  }
  // Light swings can be abandoned immediately. Commit a heavy blow from the
  // downswing until just after contact, retaining an early dodge and its direction.
  const cancel = !a || a.kind === 'channel' || (a.kind === 'swing'
    ? a.combo < 3 || a.t < .06 || a.t >= a.contact + TIMING.heavyCommit
    : a.pulses > 0);
  if (h.evade >= F.t - 1e-8 && !h.dodgeCd && cancel && h.flight !== 'dive') evade(F);
  buffer(F, input);
  if (h.dodge) {
    const travel = DT * (5.8 + 10 * h.dodge / TIMING.dodge);
    const ground = h.land ?? F.floor(p.x, p.z, p.y);
    if (Number.isFinite(ground) && Math.abs(ground - p.y) < 4) {
      const q = trace(F, p, h.direction, travel, ground);
      p.x = q.x; p.z = q.z;
      if (p.ground) p.y = q.y;
    }
    p.yaw = h.direction; p.vx = p.vz = 0;
  }
  if (h.pending && !h.cd[h.pending.key] && h.dodge <= TIMING.dodgeExit && h.flight !== 'dive' &&
      canFollow(h.action, h.pending.key, input.held)) {
    start(F, h.pending.key, h.pending.aim ?? F.aim);
    h.pending = null;
  }
  if (h.action) action(F, input);
}
