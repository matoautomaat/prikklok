// SIVARRE IN THE FIGHT OF A FRIEND, for who only watches: the same body as at home (echo/skerry/duel.js lends it), the same poses on the same moments. What his page tells is little:
// where it stands, which blow comes and when (echo/mates_say.js). Steps, flinches and the whole death are made here. Nothing of it can touch you.
//   const A = createFar(B, court)   A.step(E, q, who, dt)  every picture: E the animal, q.hit his last blow on it, who: your friend
import { MOVES } from '../rt_duel_table.js';
import { BLOWS, CLIPS, ending, POSE } from './table.js';
import { farewell } from './farewell.js';
const { min, max, sin, cos, hypot, atan2 } = Math, WATCH = [[.42, POSE.guard]], eye = { x: 0, y: 0, z: 0 };
export function createFar(B, court) {
  let cue = null, id = '', n = 0, ended = 9, hit = null, deadT = 0, kneel = 9, give = 9, struck = false, down = false, t = 0; const M = B.moves, splash = (x, z, k) => court.ripple(x, z, k);
  M.landed = (p, i) => splash(p.wx, p.wz, .6);
  return {
    step(E, q, who, dt) {
      t += dt; ended += dt; kneel += dt; give += dt; let quick = 0;
      if (q.hit !== hit) { hit = q.hit; if (hit && who && !q.dead) { const dx = E.x - who.x, dz = E.z - who.z, l = hypot(dx, dz) || 1, y = E.yaw, big = hit.tier === 'heavy' || hit.tier === 'third'; M.hit((dx * cos(y) - dz * sin(y)) / l, (dx * sin(y) + dz * cos(y)) / l, big ? 1 : .55); if (big && !E.cue && give > 2.2) give = 0; } }
      if (E.broken && !down) kneel = 0; down = !!E.broken;
      if (q.dead) { deadT = ending(deadT, dt); farewell(B, court, deadT, dt); B.deadT = deadT; B.clip('death', deadT); quick = 1; if (deadT > 7.3 && !struck) { struck = true; splash(E.x, E.z, 1.3); } }
      else if (kneel < 3 && (down || kneel > .1 && !E.cue)) { M.set('kneel', CLIPS.kneel, kneel); quick = 1; give = 9; id = ''; cue = E.cue; }
      else if (E.cue) {
        if (E.cue !== cue) { const k = String(E.cue.id), more = (MOVES[k]?.blows.length || 1) - 1; n = k === id && ended < 1.1 && n < more ? n + 1 : 0; id = k; cue = E.cue; struck = false; } // a chain is told blow by blow
        const at = cue.t - cue.duration, list = BLOWS[id]?.[n]; ended = 0; quick = 1; kneel = give = 9; if (list) M.set('far' + id + n, list, at); else M.set('farwatch', WATCH, t); if (at > 0 && !struck) { struck = true; splash(E.x + sin(E.yaw) * 2.4, E.z + cos(E.yaw) * 2.4, 1); if (id === 'breaker') court.cracks.open(E.x + sin(E.yaw) * 2, E.z + cos(E.yaw) * 2, E.yaw, 2); }
      } else if (give < .72) { M.set('stumble', CLIPS.stumble, give); quick = 1; id = ''; } else if (ended > .8 || !id) M.set('farwatch', WATCH, t); else { const list = BLOWS[id]?.[n]; if (list) M.set('far' + id + n, list, max(0, ended)); }
      if (who) { eye.x = who.x; eye.y = who.y + 1.25; eye.z = who.z; } B.step(dt, { eye: who ? eye : null, quick });
    },
  };
}
