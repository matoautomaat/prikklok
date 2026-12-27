// Is there something here to fight? Then the big button is your weapon and the one beside it dodge (integration.js -> hud.explore).
// Whoever only walks through the world jumps and slides with them; the key on a keyboard or controller always works.
export const SEE = 8, LOSE = 10, HIGH = 5; // metres: the button comes, the button goes again; and how much higher or lower counts
// In the air the big button stays what it was when you jumped: the second press opens your umbrella or your wings, and is no blow. The weapon comes when you land.
export const aloft = (p, armed) => !armed && !p.ground && !p.rail;
export const GIANT = 1.5, STRAW = .75; // a giant counts from further away, the straw man from nearer by

// p: you · list(): the animals of this land · free(o): it can be fought now · straw(d) / giant(): the straw man within d, the giant { d }
export function createArmed({ p, list = () => [], free = () => true, straw = () => null, giant = () => null }) {
  let on = false, big = false;
  return {
    get on() { return on; }, get big() { return big; }, // big: it is a giant that has not bowed to you, so your own pet close to you does not take the button of the weapon away
    look() {
      const far = on ? LOSE : SEE, g = giant();
      const here = !!(g && g.d < far * GIANT); big = here && !g.tame; on = here || !!straw(far * STRAW);
      if (!on) for (const o of list()) if (free(o) && Math.hypot(o.b.x - p.x, o.b.z - p.z) < far && Math.abs((o.b.base ?? o.b.y) - p.y) < HIGH) { on = true; break; }
      return on;
    },
  };
}
