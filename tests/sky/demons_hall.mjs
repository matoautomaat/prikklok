// A small hall for the tests of the demons, without the crowd rules: twelve metres to each side, flat, nothing in it.
import { rng } from '../../web/sky/echo/rules/rand.js';
import { DT, dist, spot, turn, yawTo } from '../../web/sky/combat/rt_space.js';
import { runFields, tickStatuses } from '../../web/sky/combat/rt_hits.js';
import { enemy } from '../../web/sky/combat/rt_threats.js';
import { apart } from '../../web/sky/combat/rt_walk.js';
import { KINDS, blow, fall, think } from '../../web/sky/combat/rt_demons.js';
import { bossStep } from '../../web/sky/combat/rt_demon_boss.js';

export function hall(list, { seed = 1, half = 12, expect = 100, at = { x: 0, y: 0, z: 0 }, points = 9 } = {}) {
  const F = {
    player: { ...at, yaw: 0, ground: true }, stats: { attack: 1, crit: 0, critDamage: 1.5, elemental: 0, defence: 0, resist: 0, leech: 0, staggerResist: 0, level: 1 },
    hero: { hp: 1e6, max: 1e6, shield: 0, shieldMax: 0, protection: 0, charge: {}, safe: 0, cd: {}, dodgeCd: 0, overcharge: 0 }, enemies: [], warnings: [], fields: [], events: [], aids: [], seen: [], pack: true,
    rand: rng(seed), t: 0, frame: 0, quiet: 0, get result() { return null; }, set result(v) {}, /* no win here: the rules of the crowd decide that */ visible: () => true, floor: (x, z) => Math.abs(x) <= F.horde.half && Math.abs(z) <= F.horde.half ? 0 : NaN,
    horde: { half, at: { x: 0, z: 0 }, expect, stage: 1, asked: 0,
      ask: (e, n) => { let used = 0; for (const o of F.enemies) if (o !== e && o.hp > 0 && o.blow) used += KINDS[o.species].points; return used + n <= points; },
      call: (kind, places) => { for (const p of places) F.add({ species: kind, x: p.x, z: p.z, hp: 1 }); return places.length; },
      place: e => { const live = F.enemies.filter(o => o.hp > 0), i = live.indexOf(e); return spot(F.player, 1.047 * i, i < 6 ? 2 : 4.5); } },
    add(raw) { const K = KINDS[raw.species], e = enemy({ id: 'w' + (F.n = (F.n || 0) + 1), y: 0, level: 1, pack: 1, boss: K.role === 'boss' ? raw.species : undefined, max: K.life === 1 ? 22 : K.life, ...raw }, F.enemies.length); e.helper = true; /* the half-life limit is off in this mode */ e.blow = null; e.rest = raw.rest ?? .5; F.enemies.push(e); return e; },
    step(move) {
      F.events.length = 0; F.t = ++F.frame * DT; F.hero.safe = Math.max(0, F.hero.safe - DT); move?.(F); runFields(F);
      for (const e of [...F.enemies]) {
        if (!(e.hp > 0)) { if (!e.down) { e.down = true; fall(F, e); } continue; }
        tickStatuses(F, e); if (!(e.hp > 0)) continue; e.near = dist(e, F.player); e.sees = true; e.rest -= DT;
        if (e.boss) { e.near = dist(e, F.player); bossStep(F, e); continue; } if (e.stun > 0) { if (e.blow) blow(F, e); continue; }
        if (e.blow) blow(F, e); else { const r = turn(yawTo(e, F.player) - e.yaw); e.yaw += Math.max(-.12, Math.min(.12, r)); think(F, e); }
      }
      for (const e of F.enemies) e.helper = false; apart(F); for (const e of F.enemies) e.helper = true; F.seen.push(...F.events.map(v => ({ ...v, t: F.t })));
    },
    run(seconds, move) { for (let i = Math.round(seconds / DT); i > 0; i--) F.step(move); return F; },
  };
  for (const raw of list) F.add(raw); return F;
}
export const trail = F => JSON.stringify(F.enemies.map(e => [e.x, e.z, e.yaw, e.hp, e.rest]));
