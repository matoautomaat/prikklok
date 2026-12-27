// Is there something here to fight? Then the big button is your weapon and the one beside it dodge (integration.js -> hud.explore).
// Whoever only walks through the world jumps and slides with them; the key on a keyboard or controller always works.
export const SEE = 8, LOSE = 10, HIGH = 5; // metres: the button comes, the button goes again; and how much higher or lower counts
// In the air the big button stays what it was when you jumped: the second press opens your umbrella or your wings, and is no blow. The weapon comes when you land.
export const aloft = (p, armed) => !armed && !p.ground && !p.rail;
export const GIANT = 1.5, STRAW = .75; // a giant counts from further away, the straw man from nearer by

// grounds: the slabs over the lava of the demon castle ({ x, y, z, half }). Who stands on one counts only while you are on it too, and not at its rim: from there you jump on, and on glass
// the weapon lies where the jump was. on: the weapon; away: there is somebody, but you only pass by. Whoever attacks you or stands within your blow brings the weapon anyway.
export const RIM = 1.6;
// p: you · list(): the animals of this land · free(o): it can be fought now · straw(d) / giant(): the straw man within d, the giant { d }
export function createArmed({ p, list = () => [], free = () => true, straw = () => null, giant = () => null, grounds = [] }) {
  let on = false, away = false, big = false;
  const passes = q => { if (!q) return false; const y = q.base ?? q.y, g = grounds.find(g => Math.abs(q.x - g.x) < g.half + 1 && Math.abs(q.z - g.z) < g.half + 1 && Math.abs(y - g.y) < 2.5); if (!g) return false; const in_ = g.half - (on ? RIM - .6 : RIM); return !(Math.abs(p.x - g.x) < in_ && Math.abs(p.z - g.z) < in_ && p.y > g.y - 1.5 && p.y < g.y + 4); };
  return {
    get on() { return on; }, get away() { return away; }, get big() { return big; }, // big: it is a giant that has not bowed to you, so your own pet close to you does not take the button of the weapon away
    look() {
      const far = on ? LOSE : SEE, g = giant(), here = !!(g && g.d < far * GIANT), by = here && passes(g.g?.at || g.g || g.q?.E); big = here && !by && !g.tame; let found = here && !by || !!straw(far * STRAW), pass = by;
      if (!found) for (const o of list()) if (free(o) && Math.hypot(o.b.x - p.x, o.b.z - p.z) < far && Math.abs((o.b.base ?? o.b.y) - p.y) < HIGH) { if (passes(o.b)) pass = true; else { found = true; break; } }
      on = found; away = pass && !on; return on;
    },
  };
}
