// SIVARRE IN THE LONG FILM OF A GREAT SPELL (combat/finale.js). Those films cut a giant along the bones and the skin of echo/beasts.js. Sivarre is a person in armour with a model of its own: it is
// never cut up. A film sees it as it sees the straw figures of the practice field: it stands there, and there is nothing to divide. Afterwards it dies in its own last scene (farewell.js).
//   uncut(B)  the same body for a film, without what would be cut; every other creature comes back as it is
const seen = new WeakMap();
export const uncut = B => { if (!B?.duel) return B; if (!seen.has(B)) seen.set(B, Object.create(B, { body: { value: null } })); return seen.get(B); };
