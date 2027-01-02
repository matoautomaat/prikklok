// The films with paint of their own that is made unseen during the fight (def.spare, finale_spare.js). A friend's page says in its greeting which of them he carries (echo/mates_say.js: g),
// so that whoever fights beside him has the paint of HIS film ready as well: it comes unasked, and without this everything was made in its first seconds.
export const PAINTED = [8, 37, 40, 47, 48, 49, 53, 55, 57, 59, 60, 64, 65, 66, 67], NEAR = 45, MOST = 2; // NEAR: from how far you see his film (integration.js: watch). MOST: films of friends that are made ready in one fight
export const painted = v => (Array.isArray(v) ? [...new Set(v)].filter(id => PAINTED.includes(id)).slice(0, 4) : []);
// folk: [{ x, y, z, great: [id] }], own: your own spells -> the films of the friends near you, the nearest first
export function theirs(folk, me, own = []) {
  const far = q => Math.hypot(q.x - me.x, q.z - me.z), out = new Set(); for (const q of folk.filter(q => q.great?.length && far(q) < NEAR).sort((a, b) => far(a) - far(b))) for (const id of q.great) if (!own.includes(id)) out.add(id); return [...out].slice(0, MOST);
}
