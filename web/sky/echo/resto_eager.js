// WOLKENTUIN: what you stand in is painted first. look.js makes the paint of new things one after another, by order of arrival, and every spell went before the guests of the restaurant:
// on a slow phone you sat among empty chairs for a minute. While you are in the restaurant or at its door its own parts go first, what you miss most before the rest; what is there gets its old place back.
// Not in a fight and not while one is about to begin (look.quiet): there the spells and who fights you go first, and a house is scenery. You yourself stay before the house. And no part goes first for ever: after MOST pictures it stands in the row like the rest.
//   const eager = createEager(look, scene);   eager({ house, inn, crowd, .. }, near, { you, table })   in every picture; a part that is not there yet may be left out
export const RANK = { you: 1.9, house: 1.7, inn: 1.6, table: 1.5, crowd: 1.4, kitchen: 1.3, acts: 1.2 }, MOST = 600; // after who fights you (2), before spells and what is far (1 and less). The garden comes by itself: it arrives before the rooms do
export function createEager(look, scene) {
  const ours = new Map(), long = new WeakMap(), now = new Map(); // the part in the world -> what it had; how many pictures it went first
  return (parts, near, also = {}) => {
    const on = near && !look.quiet && look.waiting !== 0; if (!on && !ours.size) return; now.clear();
    if (on) for (const n in RANK) { let r = parts[n] || also[n]; if (!r) continue; while (r.parent && r.parent !== scene) r = r.parent; if (r.parent !== scene || now.has(r)) continue; if (!look.isWaiting?.(r)) { long.delete(r); continue; } const k = (long.get(r) || 0) + 1; long.set(r, k); if (k <= MOST) now.set(r, RANK[n]); }
    for (const [r, was] of ours) if (!now.has(r)) { if (was === undefined) delete r.userData.first; else r.userData.first = was; ours.delete(r); }
    for (const [r, v] of now) { if (!ours.has(r)) ours.set(r, r.userData.first); r.userData.first = v; }
  };
}
