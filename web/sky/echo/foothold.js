// WOLKENTUIN: where the cloud puts you down again. sim.js remembers the last place you stood (p.last), but on an island it looks at the box
// round the island, not at its real outline. So that place could be on the very rim or outside it: you came back, slid off and fell again,
// three times or for ever (the deck of the great ship, the rim of some isles). Here the place on an island gets firm ground all round.
// Only for the page and never in a fight: sim.js itself is also played by the service and stays as it is.
import { camped, floorAt, inside } from '../sim.js';

const WIDE = 0.8, RINGS = [0.9, 1.7, 2.6, 3.8, 5.2, 7], EVERY = 12, NEAR = 4, WAYS = 8;
// firm ground: the middle and eight points round it are as high as each other (a slope is fine)
export function firm(C, x, y, z) {
  const h = floorAt(C, x, z, y + 0.3); if (!(Math.abs(h - y) < 1) || inside(C, x, h, z) || camped(C, x, h, z)) return null;
  for (let i = 0; i < WAYS; i++) { const a = i / WAYS * 2 * Math.PI, u = x + Math.sin(a) * WIDE, v = z + Math.cos(a) * WIDE, g = floorAt(C, u, v, h + 0.9); if (!(Math.abs(g - h) < 0.75) || inside(C, u, g, v)) return null; }
  return { x, y: h, z };
}
export function createFoothold(C) {
  let good = null, n = 0;
  return {
    // after every step of the rules, outside a fight
    step(p) {
      if (p.dead > 0) { good = null; return; }
      const g = p.ground; if (!g || !p.last || g.move || g.turns || g.crumble) return;
      if (g.kind !== 'land') { good = null; return; } // a bridge, a roof, a stone: sim.js does that well
      if (n++ % EVERY === 0 || !good) {
        let f = firm(C, p.x, p.y, p.z);
        if (!f && !(good && Math.hypot(good.x - p.x, good.z - p.z) < NEAR)) for (const r of RINGS) { for (let i = 0; i < WAYS && !f; i++) { const a = i / WAYS * 2 * Math.PI; f = firm(C, p.x + Math.sin(a) * r, p.y, p.z + Math.cos(a) * r); } if (f) break; }
        if (f) good = f; else if (good && Math.hypot(good.x - p.x, good.z - p.z) > 25) good = null;
      }
      if (good) { p.last.x = good.x; p.last.y = good.y; p.last.z = good.z; }
    },
  };
}
