// What Heart of the Gale (67) does in a fight: you stand still and breathe the wind in, for a moment nothing moves, then you open both arms and a dome of wind runs out from you. Whoever its edge reaches is struck once and thrown
// high and far, away from you; a giant is not thrown: it is pushed back one step (the stone that breaks off it is a picture: view_gale.js). Nothing hurts you until the dome is out. No picture, no clock; the service plays it again.
//   Told: start (time: until it breaks loose) · pulse n 0 (the hush: a small bubble stands round your chest) · peak (it breaks loose; targets: who will be reached) · end.
//   Ticks: wind 8 · hush 62 · burst 78 · the edge runs `front` metres a tick · free 138. Numbers: echo/rules/spells_more.js.
//   Where somebody comes down: flying() in rt_spells.js takes it over the ground in short steps, so never through a wall, never over an edge; it lands where its feet are.
import { Math } from './rt_exact.js';
import { DT, dist, spot, trace, yawTo } from './rt_space.js';
import { broad } from './rt_broad.js';
import { still } from './rt_does_two.js';
import { UNBOWED } from './rt_unbowed.js';
import { TOWER } from './rt_bellhart.js';
export const GALE = { lies: .35, step: 1.1, slide: .3, room: .9 }; // seconds on the ground after the fall · metres a giant goes back, in so many seconds, and so much floor there must be behind it
const even = v => (Math.round(v * 65536) || 0) / 65536;

// Straight away from you, or where rock or the edge is near: the way with most room, at most a sixth of a turn aside. The wind goes round what it cannot move.
const WAYS = [0, .35, -.35, .7, -.7, 1.05, -1.05];
function freest(F, e, yaw, far) { let best = yaw, most = -1; for (const w of WAYS) { const room = dist(e, trace(F, e, yaw + w, far + .7)); if (room > most + .5) { most = room; best = yaw + w; } if (most >= far + .69) break; } return best; }

// -> how it goes away from you: 'high', 'step' or ''
export function thrown(F, e, s, yaw) {
  if (!(e.hp > 0)) return '';
  if (e.boss) { // one step, never out of a blow that has chosen its line (what you see on the ground stays true), and only where there is room for it
    if (e.stationary || e.holds || e.habit || e.under || e.fly || e.lift > 0 || e.cue && e.cue.t >= e.cue.duration * e.cue.lock) return '';
    const far = GALE.step + GALE.room, at = trace(F, e, yaw, far); if (dist(e, at) < far - 1e-6) return '';
    const H = e.home, x = e.x + Math.sin(yaw) * GALE.step, z = e.z + Math.cos(yaw) * GALE.step; // it keeps to its own ground, and Bellhart never goes into the wall of the tower behind it
    if (H && (Math.hypot(x - H.x, z - H.z) > Math.max((e.keeps || UNBOWED.lair) - 1, dist(e, H)) || e.boss === 'bellhart' && Math.abs(x - H.x) < TOWER.x && z < H.z - TOWER.z)) return '';
    e.shove = null; e.fly = { yaw, left: GALE.step, time: GALE.slide, most: GALE.slide, high: 0, skill: 67, wall: 0 }; return 'step';
  }
  const air = s.air * DT; if (!still(F, e, air + GALE.lies)) return '';
  e.aloft = null; e.cue = null; e.down = air + GALE.lies; e.fly = { yaw: freest(F, e, yaw, s.far), left: s.far, time: air, most: air, high: s.high, skill: 67, wall: 0 }; return 'high';
}

export default { id: 67, step(F, a, n, s, T) {
  const h = F.hero, p = F.player;
  if (n === s.wind) { T.works(F, a); T.tell(F, 67, 'start', p, { time: (s.burst - s.wind) * DT, reach: s.reach }); }
  if (a.paid && n < s.free) h.safe = Math.max(h.safe, 2 * DT);
  if (n < s.free) { p.vx = p.vz = 0; a.pace = 0; } else { a.pace = .6; if (h.pending) return T.done(F, a); }
  if (n === s.hush) T.tell(F, 67, 'pulse', p, { n: 0, targets: [], reach: s.reach });
  if (n === s.burst) { const list = T.within(F, T.disc(p, s.reach), s.targets); a.wave = list.map(e => ({ e, at: n + 1 + Math.floor(Math.max(0, dist(p, e) - broad(e)) / s.front) })); T.tell(F, 67, 'peak', p, { targets: list.map(e => e.id), reach: s.reach }); }
  if (!a.wave) return;
  for (const w of a.wave) if (w.at === n && w.e.hp > 0) { const e = w.e, yaw = dist(p, e) > .05 ? yawTo(p, e) : even(F.aim || 0); T.blow(F, e, 67, s.power, { heavy: true, from: { x: p.x, y: p.y, z: p.z } }); thrown(F, e, s, yaw); }
} };
