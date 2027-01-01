// WOLKENTUIN: all the straw figures of a land as one (combat/integration.js): the place where you begin on the isles and the training camp near the ship.
import { createPractice } from '../../combat/practice.js';
import { THINGS, campOf, place, spotsOf } from './plan.js';
export const SOON = 60; // points of charge a second in a camp: a small spell in half a second, a great one in three
export function createYards({ land, C, w, floor, settings }) {
  const camp = campOf(land), list = [], things = camp ? THINGS.map(([x, z, r]) => [...place(camp, x, z), r]) : [];
  if (camp) list.push(createPractice({ C, w, floor, settings, camp: { quick: SOON, leave: 3.7, spots: spotsOf(camp, (x, z) => floor(x, z, 30)) } }));
  if (land === 'isles') list.unshift(createPractice({ C, w, floor, settings }));
  if (!list.length) return null;
  const of = id => list.find(Y => Y.spots.some(q => q.id === id)), y = camp ? floor(...camp.at, 30) : 0; let last = list[0];
  return {
    list, camp, body: id => of(id).body(id), stand: () => list[0].stand(),
    near(p, reach) { for (const Y of list) { const q = Y.near(p, reach); if (q) { last = Y; return q; } } return null; },
    begin: o => last.begin(o),
    frame(dt, events, p) { for (const Y of list) Y.frame(dt, events, p); },
    // free: nobody plays this fight again, so the tent and the racks may keep you out
    push(p, free = true) { list.forEach((Y, i) => { if (free || !(camp && i === list.length - 1)) Y.push(p); }); if (!free) return;
      for (const [x, z, r] of things) { const dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz), k = r + .3; if (l < k && l > .001 && Math.abs(p.y - y) < 2) { p.x = x + dx / l * k; p.z = z + dz / l * k; } } },
    dispose() { for (const Y of list) Y.dispose(); },
  };
}
