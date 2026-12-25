// What the companions do by themselves while you fight. No renderer, no clock: the same calls replay on the server.
// The first one that walks with you answers what YOU do; the others help on their own beat.
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { BY_ID } from '../echo/rules/species.js';
import { disc, dist, emit, yawTo, turn, contains } from './rt_space.js';
import { field, hit, heal } from './rt_hits.js';
import { HELP, HOLD } from './rt_nature.js';
import { readyPal, stepPal } from './rt_pal.js'; // PAL: the one that goes with you has a body and a life of its own

// Porsela as the first companion: dodge sideways across a close attack and she tips her vase over the place you left.
export const POUR = { cd: 6, reach: 5, delay: .05, life: 2, range: 1, wet: 3 };
const familyOf = c => c.family || BY_ID[c.species]?.family;
const leads = (c, i) => !i && c.species === 'porsela';

export const companion = (c, i) => c.pal ? { ...readyPal(c, i), ready: 0 } : ({ ...c, ready: 0, next: leads(c, i) ? POUR.cd : familyOf(c) === 'tide' ? .05 : 2 + i });

// Is somebody close busy with a blow at the place you just left, and did you go across it?
function crossing(F, left) {
  for (const s of F.warnings) {
    const e = s.source;
    if (!e?.hp || dist(e, left) > POUR.reach || !contains(s.route || s, left) || !F.visible(e, left)) continue;
    if (Math.abs(Math.sin(turn(left.yaw - yawTo(left, e)))) > .5) return e;
  }
  return null;
}
// How close the straight step a -> b comes to p.
function pass(a, b, p) {
  const x = b.x - a.x, z = b.z - a.z, l = x * x + z * z;
  const k = l ? Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / l)) : 0;
  return Math.hypot(a.x + x * k - p.x, a.z + z * k - p.z);
}
function pour(F, c, left, e) {
  const shape = { ...disc(left, POUR.range), kind: 'moon', yaw: yawTo(left, e) };
  c.ready = F.t + POUR.cd; c.next = F.t + POUR.cd;
  emit(F, 'pour', left, { from: c, element: 'water', shape });
  const was = F.enemies.map(q => ({ x: q.x, z: q.z }));
  field(F, shape, 'water', 0, POUR.delay, s => {
    for (const [i, q] of F.enemies.entries()) {
      const a = was[i] ||= { x: q.x, z: q.z }, moved = dist(a, q);
      const wet = moved > .01 && moved < 2 && q.hp && !q.peaceful && pass(a, q, s) <= s.range && F.visible(s, q);
      a.x = q.x; a.z = q.z;
      if (!wet) continue; // who stands still or goes round it stays dry
      q.wet = Math.max(q.wet, POUR.wet); s.remaining = 0;
      emit(F, 'splash', q, { from: c, element: 'water', lead: true });
      return; // only the first one that steps through
    }
  }, POUR.delay + POUR.life);
}

export function assist(F, input = {}) {
  const h = F.hero, target = F.target, left = h.left; h.left = null;
  if (F.result) return;
  const lead = F.companions[0];
  if (left && lead && !F.hold && leads(lead, 0) && lead.ready <= F.t) {
    const e = crossing(F, left); if (e) pour(F, lead, left, e);
  }
  if (input.skill === HOLD && F.companions.length) { F.hold = !F.hold; emit(F, 'hold', F.player, { on: F.hold }); }
  const asked = input.skill === HELP, able = target && dist(target, F.player) <= 12;
  // One help for one press: the first that is ready. Nobody ready, or nobody to help against: nothing is spent.
  const only = asked && able ? F.companions.find(c => c.next <= F.t) : null;
  if (only) emit(F, 'help', target, { from: Number.isFinite(only.x + only.y + only.z) ? only : F.player, by: only });
  // wait: seconds until somebody is ready. 0: somebody is, but there is nobody near enough. null: nobody walks with you.
  else if (asked) emit(F, 'nohelp', F.player, { wait: F.companions.length ? Math.max(0, Math.min(...F.companions.map(c => c.next - F.t))) : null });
  for (const c of F.companions) if (c.pal) stepPal(F, c, asked); // PAL
  if (!able) return;
  for (const c of F.companions) {
    if (c.pal || c.next > F.t || (only ? c !== only : F.hold)) continue;
    const type = BY_ID[c.species], family = familyOf(c);
    c.next = F.t + (family === 'tide' ? 5 : 6.2);
    const from = Number.isFinite(c.x + c.y + c.z) ? c : F.player;
    if (family === 'tide') {
      for (const e of F.enemies) if (e.hp && !e.peaceful && dist(e, target) < 6 && F.visible(target, e)) {
        e.wet = 5; emit(F, 'splash', e, { from, element: 'water', by: c });
      }
    } else if (type?.role === 'support') heal(F, 7);
    else if (type?.role === 'guardian') {
      h.shield = Math.max(h.shield, 7); h.shieldMax = Math.max(h.shieldMax, h.shield);
      emit(F, 'shield', F.player, { from });
    } else {
      const element = ({ ember: 'fire', storm: 'wind', dusk: 'shadow', bloom: 'physical' })[family] || 'physical';
      emit(F, 'arc', target, { from, element, by: c }); // by: the picture lets it start at the companion itself
      hit(F, target, 6, element, 0, { from });
    }
  }
}
