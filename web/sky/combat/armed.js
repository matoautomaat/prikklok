// Is there something here to fight? Then the big button is your weapon and the one beside it dodge (integration.js -> hud.explore).
// Whoever only walks through the world jumps and slides with them; the key on a keyboard or controller always works.
export const SEE = 8, LOSE = 10, HIGH = 5; // metres: the button comes, the button goes again; and how much higher or lower counts
// In the air the big button stays what it was when you jumped: the second press opens your umbrella or your wings, and is no blow. The weapon comes when you land.
export const aloft = (p, armed) => !armed && !p.ground && !p.rail;
// One that wants to fight you: a red one, one that has seen you or comes, one a neighbour has just warned. Not one that has given up and runs home.
export const wants = (o, mood) => o.anger ? o.anger.k !== 'home' : !!o.alarm?.till || mood === 'red';
// The small button of a companion (Carry, Talk, Pet, a treat). It waits while such a one is near (main.js), so the big button is always your weapon. Set down stays, and so does what you can do in the place itself.
export const friendly = key => /^(carry\.(?!down$)|tales\.|guest\.|snow\.talk_|pet\.)|^(wild|home)\..*(pet|feed)$/.test(key);
export const GIANT = 1.5, STRAW = .75; // a giant counts from further away, the straw man from nearer by

// grounds: the slabs over the lava of the demon castle ({ x, y, z, half }). Who stands on one counts only while you are on it too, and not at its rim: from there you jump on, and on glass
// the weapon lies where the jump was. on: the weapon; away: there is somebody, but you only pass by. Whoever attacks you or stands within your blow brings the weapon anyway.
export const RIM = 1.6;
// p: you · list(): the animals of this land · free(o): it can be fought now · straw(d) / giant(): the straw man within d, the giant { d }
export function createArmed({ p, list = () => [], free = () => true, straw = () => null, giant = () => null, hot = () => false, grounds = [] }) {
  let on = false, away = false, big = false, foe = false;
  const passes = q => { if (!q) return false; const y = q.base ?? q.y, g = grounds.find(g => Math.abs(q.x - g.x) < g.half + 1 && Math.abs(q.z - g.z) < g.half + 1 && Math.abs(y - g.y) < 2.5); if (!g) return false; const in_ = g.half - (on ? RIM - .6 : RIM); return !(Math.abs(p.x - g.x) < in_ && Math.abs(p.z - g.z) < in_ && p.y > g.y - 1.5 && p.y < g.y + 4); };
  return {
    get on() { return on; }, get away() { return away; }, get big() { return big; }, get foe() { return foe; }, // foe: one of them wants to fight you
    // big: it is a giant that has not bowed to you, so your own pet close to you does not take the button of the weapon away
    look() {
      const far = on ? LOSE : SEE, g = giant(), here = !!(g && g.d < far * GIANT), by = here && passes(g.g?.at || g.g || g.q?.E); big = here && !by && !g.tame;
      const edge = foe ? LOSE : SEE; let found = here && !by || !!straw(far * STRAW), pass = by, want = false;
      for (const o of list()) {
        if (found && want) break; if (!free(o)) continue; const d = Math.hypot(o.b.x - p.x, o.b.z - p.z); if (d >= Math.max(far, edge) || Math.abs((o.b.base ?? o.b.y) - p.y) >= HIGH) continue; // free first: who is not there yet has no place
        if (passes(o.b)) { if (d < far) pass = true; continue; } if (d < far) found = true; if (d < edge && hot(o)) want = found = true;
      }
      on = found; foe = want; away = pass && !on; return on;
    },
  };
}
