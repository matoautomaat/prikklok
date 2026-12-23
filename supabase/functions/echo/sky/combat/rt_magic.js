// Skill contact logic for the remaining disciplines. Effects use active world-space marks,
// each with a bounded lifetime. Moving marks collide with the same terrain as the avatar.
import { SKILLS } from './rt_skills.js';
import { DT, emit, disc, lane, yawTo, spot, dist, contains, trace, clamp, turn } from './rt_space.js';
import { field, strikeArea, hit, heal, splashFrost, well } from './rt_hits.js';

function dash(F, s, skill, element) {
  const p = F.player, h = F.hero, end = trace(F, p, s.yaw, s.range, h.land ?? p.y);
  s.range = dist(p, end);
  if (!s.range) return;
  const crossed = F.enemies.filter(e => e.hp && !e.peaceful && contains(s, e) && F.visible(p, e));
  const origin = { x: p.x, y: p.y, z: p.z };
  // One visible lane throughout the dash, including its delayed contact. A pulse
  // advances one of nine eased steps. Recheck moving floors and let dodge cancel it.
  h.safe = Math.max(.15, h.safe);
  let frame = 0, travelled = 0, cancelled = false;
  field(F, s, element, skill, DT, mark => {
    if (++frame <= 9 && !cancelled) {
      cancelled = !!h.dodge;
      if (cancelled) return;
      const dest = spot(origin, s.yaw, s.range * (1 - (1 - frame / 9) ** 2));
      const q = trace(F, p, yawTo(p, dest), Math.min(1.3, dist(p, dest)), h.land ?? p.y);
      p.x = q.x; p.z = q.z; p.vx = p.vz = 0;
      travelled = dist(origin, p);
      if (p.ground) p.y = q.y;
      emit(F, 'dodge', p, { element, skill, yaw: s.yaw });
    }
    if (mark.remaining > 1e-8) return;
    for (const e of crossed) {
      if (!e.hp || dist(origin, e) > travelled + .2 || !F.visible(origin, e)) continue;
      if (skill === 2) emit(F, 'arc', e, { from: origin, element, skill });
      hit(F, e, 27, element, skill, { stun: .32 });
      if (skill === 21 && !e.boss) {
        const side = turn(yawTo(origin, e) - s.yaw) < 0 ? -1 : 1;
        Object.assign(e, trace(F, e, s.yaw + side * Math.PI / 2, 1.5));
      }
    }
  }, 13 * DT, DT);
}

function blink(F, s, skill) {
  const p = F.player, h = F.hero, e = F.target;
  const goal = skill === 15 && e ? spot(e, e.yaw, -1.32) : spot(p, s.yaw, s.range);
  const end = trace(F, p, yawTo(p, goal), dist(p, goal), h.land ?? p.y);
  if (dist(end, goal) > .3 || !F.visible(p, end)) { h.cd[skill] = 0; return; }
  emit(F, 'dodge', p, { element: 'shadow', skill });
  p.x = end.x; p.z = end.z;
  if (p.ground) p.y = end.y;
  h.safe = Math.max(.19, h.safe);
  if (skill === 15 && e && F.visible(p, e)) {
    p.yaw = yawTo(p, e);
    hit(F, e, 42, 'shadow', skill, { heavy: true });
  }
}

function meteors(F, s, skill) {
  const target = F.enemies.find(e => e.hp && !e.peaceful && e.gravity && contains(s, e));
  const count = skill === 8 ? 5 : 6, element = SKILLS[skill].element;
  for (let i = 0; i < count; i++) {
    const pos = target || (i ? spot(s, i * 2.4, s.range * (i % 2 ? .54 : .69)) : s);
    const at = disc(pos, 1.68), delay = .36 + i * .178;
    const floor = F.floor(at.x, at.z, s.y);
    if (!Number.isFinite(floor) || Math.abs(floor - s.y) > 2.1) continue;
    at.y = floor;
    field(F, at, element, skill, delay, q => {
      emit(F, 'impact', q, { shape: q, element, skill });
      strikeArea(F, q, i ? 23 : 32, element, skill);
      if (skill === 8) field(F, at, 'fire', skill, .24, heat => strikeArea(F, heat, 4, 'fire', skill, { secondary: true }), 1.6, .44);
    });
  }
  if (skill === 37) {
    field(F, disc(s, 4.65), element, skill, 1.56, q => {
      emit(F, 'impact', q, { shape: q, element, skill });
      strikeArea(F, q, 84, element, skill, { heavy: true });
    });
  }
}

function bolts(F, s, skill) {
  const follow = skill !== 3;
  let index = 0;
  field(F, s, 'lightning', skill, .06, q => {
    const e = F.target;
    if (follow && e && dist(F.player, e) <= SKILLS[skill].range && F.visible(F.player, e)) {
      q.x = e.x; q.y = e.y; q.z = e.z;
    }
    const group = F.enemies.filter(b => b.hp && !b.peaceful && contains(q, b) && F.visible(q, b));
    if (!group.length) return;
    const chosen = group[index % group.length];
    const from = spot(q, index++ * Math.PI, skill === 32 ? 1.5 : .16);
    from.y += skill === 32 ? .82 : 5;
    emit(F, 'arc', chosen, { from, element: 'lightning', skill });
    hit(F, chosen, skill === 3 ? 14 : skill === 32 ? 7 : 19, 'lightning', skill);
  }, skill === 32 ? 6 : 2, skill === 32 ? .55 : .47);
}

function slam(F, s, skill) {
  for (const e of F.enemies) {
    if (!e.hp || e.peaceful || !contains(s, e) || !F.visible(s, e)) continue;
    e.gravity = 4;
    if (!e.boss) { e.liftTime = .62; e.stun = Math.max(.77, e.stun); }
  }
  field(F, s, 'gravity', skill, .61, q => {
    emit(F, 'impact', q, { shape: q, element: 'gravity', skill });
    strikeArea(F, q, 48, 'gravity', skill, { heavy: true });
    for (const e of F.enemies) if (contains(q, e) && e.liftTime) e.lift = e.liftTime = 0;
  });
}

export function magic(F, a, s) {
  const p = F.player, h = F.hero, e = F.target, id = a.skill, element = SKILLS[id].element;
  const impact = (q, n, heavy = false) => {
    emit(F, 'impact', q, { shape: q, element, skill: id });
    strikeArea(F, q, n, element, id, { heavy });
  };
  switch (id) {
    case 2: case 21: dash(F, s, id, element); break;
    case 3: case 32: case 36: bolts(F, s, id); break;
    case 4: h.overcharge = 7; break;
    case 5:
      impact(s, 41, true);
      field(F, disc(s, 3.5), element, id, .25, q => impact(q, 14));
      break;
    case 8: case 37: meteors(F, s, id); break;
    case 10:
      field(F, s, element, id, .04, q => {
        for (const foe of F.enemies) {
          if (!foe.hp || foe.peaceful || !contains(q, foe) || !F.visible(p, foe)) continue;
          field(F, disc(foe, 1.9), element, id, .13 + dist(p, foe) / 14, vent => impact(vent, 38));
        }
      });
      break;
    case 11:
      splashFrost(F, s, 1.65); impact(s, 26); break;
    case 12: impact(s, 31); break;
    case 13:
      if (e && contains(s, e) && F.visible(p, e)) hit(F, e, 24, element, id, { stun: 2.65 });
      break;
    case 14:
      field(F, { ...s, yaw: a.yaw }, element, id, .05, q => {
        q.yaw += clamp(turn(F.aim - q.yaw), -.6, .6);
        strikeArea(F, q, 8, element, id);
      }, 3.5, .35, 1.32);
      break;
    case 15: case 33: blink(F, s, id); break;
    case 16: case 34: h.clones = 6; h.double = id === 34; break;
    case 17: well(F, s, s.range, id); break;
    case 18: field(F, s, element, id, .58, q => impact(q, 47, true)); break;
    case 22: case 30: slam(F, s, id); break;
    case 23: case 29:
      h.shield = h.shieldMax = Math.round(h.max * (id === 29 ? .48 : .35));
      if (id === 29) for (const foe of F.enemies) {
        if (foe.hp && !foe.boss && !foe.peaceful && contains(s, foe)) Object.assign(foe, trace(F, foe, yawTo(p, foe), 2));
      }
      emit(F, 'shield', p, { element, skill: id });
      break;
    case 24: h.counter = .38; break;
    case 25:
      field(F, s, element, id, 0, q => {
        if (contains(q, p) && F.visible(q, p)) heal(F, h.max * .06);
        for (const c of F.companions) if (c.hp > 0 && c.max && contains(q, c)) c.hp = Math.min(c.max, c.hp + Math.ceil(c.max * .06));
      }, 4, .72);
      break;
    case 26: h.reflect = 3; break;
    case 31:
      field(F, lane(p, a.yaw, s.range, s.width), element, id, .03, q => impact(q, 14), .49, .19);
      break;
    case 35: h.absorb = 2; break;
  }
}
