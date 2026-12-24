// A player for the engine tests: late by a quarter of a second, not a perfect aim, two thumbs. No tricks: it only gives input.
import { contains } from '../../web/sky/combat/rt_space.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
const { sin, cos, atan2, hypot, abs, PI } = Math, turn = a => atan2(sin(a), cos(a));
export function createBot(F, { seed = 1, late = 15, miss = .12, care = .85 } = {}) {
  const R = rng(seed), p = F.player; let seen = [], evade = 0, evadeYaw = 0, tap = 0, cast = 0, held = 0, heldFor = 0, stuck = 0, side = 1, old = { x: p.x, z: p.z };
  const known = new Set();
  return goal => { // goal: { x, z } where to go when nobody is near
    const out = { assist: 1, held: 0 }, live = F.enemies.filter(e => e.hp > 0 && !e.peaceful);
    // what it sees now, it does something about a quarter of a second later
    for (const w of F.warnings) if (!known.has(w)) { known.add(w); if (R() < care) seen.push({ w, at: F.frame + late + R() * 8 }); }
    for (const w of known) if (!F.warnings.includes(w)) known.delete(w);
    seen = seen.filter(s => F.warnings.includes(s.w));
    const danger = seen.find(s => s.at <= F.frame && contains(s.w.route || s.w, p) && (s.w.at - (s.w.source.cue?.t ?? 0)) < .3);
    const near = live.filter(e => e.mode !== 'path' || hypot(e.x - p.x, e.z - p.z) < 9).sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z))[0];
    const foe = goal?.lure ? null : near && hypot(near.x - p.x, near.z - p.z) < (goal ? 9 : 40) ? near : null;
    let to = goal || foe;
    if (foe) to = foe;
    let move = to ? atan2(to.x - p.x, to.z - p.z) : null, power = 1;
    const d = to ? hypot(to.x - p.x, to.z - p.z) : 99;
    if (foe && d < 2.1) { if (near.cue && R() < .5) move += PI; else power = 0; }
    if (!foe && d < 1.5) power = 0;
    if (F.hero.hp < F.hero.max * .35 && F.lane && live.length > 1 && F.frame % 600 < 180) { move = F.lane.yaw; power = 1; }
    if (F.frame % 24 === 0) { const w = hypot(p.x - old.x, p.z - old.z); if (power && w < .5) { stuck = 40; side = -side; } old = { x: p.x, z: p.z }; }
    if (stuck > 0) { stuck--; if (move != null) move += side * 1.3; }
    if (danger && F.hero.dodgeCd <= 0) { evade = 1; evadeYaw = atan2(p.x - danger.w.source.x, p.z - danger.w.source.z) + (R() < .5 ? 1 : -1) * (1.2 + R() * .5); known.add(danger.w); seen = seen.filter(s => s !== danger); }
    if (evade) { evade = 0; out.dodge = true; move = evadeYaw; power = 1; }
    if (move != null && power) { out.x = sin(move) * power; out.z = cos(move) * power; } else out.x = out.z = 0;
    if (foe && d < 3.3 && --tap <= 0) { out.attack = true; tap = 11 + Math.floor(R() * 9); }
    if (heldFor > 0) { heldFor--; out.held = held; }
    if (foe && d < 9 && --cast <= 0) {
      const free = F.stats.skills.filter(id => !F.hero.cd[id] && ![19, 20, 28].includes(id));
      if (free.length) { out.skill = free[Math.floor(R() * free.length)]; out.aim = atan2(foe.x - p.x, foe.z - p.z) + (R() - .5) * 2 * miss; if ([1, 6, 27].includes(out.skill)) { held = out.skill; heldFor = 60; out.held = held; } }
      cast = 40 + Math.floor(R() * 70);
    }
    if (stuck === 39) out.up = true;
    return out;
  };
}
