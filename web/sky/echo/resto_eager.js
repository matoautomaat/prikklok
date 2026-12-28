// WOLKENTUIN: what you stand in is painted first. look.js makes the paint of new things one after another, by order of arrival, and every spell went before the guests of the restaurant:
// on a slow phone you sat among empty chairs for a minute. While you are in the restaurant or at its door its own parts go first, what you miss most before the rest; what is there gets its old place back.
//   const eager = createEager(look, scene);   eager({ house, inn, crowd, .. }, near)   now and then; a part that is not there yet may be left out
export const RANK = { house: 1.7, inn: 1.6, table: 1.5, crowd: 1.4, kitchen: 1.3, acts: 1.2 }; // after who fights you (2), before spells and what is far (1 and less). The garden comes by itself: it arrives before the rooms do
export function createEager(look, scene) {
  const ours = new Map(); // the part in the world -> what it had
  return (parts, near) => {
    const now = new Map(); if (near) for (const n in RANK) { let r = parts[n]; if (!r) continue; while (r.parent && r.parent !== scene) r = r.parent; if (r.parent === scene && look.isWaiting?.(r)) now.set(r, Math.max(RANK[n], now.get(r) || 0)); }
    for (const [r, was] of ours) if (!now.has(r)) { if (was === undefined) delete r.userData.first; else r.userData.first = was; ours.delete(r); }
    for (const [r, v] of now) { if (!ours.has(r)) ours.set(r, r.userData.first); r.userData.first = v; }
  };
}
