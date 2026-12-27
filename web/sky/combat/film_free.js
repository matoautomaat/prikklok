// LENS of the long films (finale.js): a shot that runs into the wall of a cave. It used to go straight in towards what it looks at, down to a quarter of the way: the giant's skin filled the picture.
// Now such a shot first turns round what it looks at, as little as it takes, and what is still too near gets a wider picture. A shot with room stays as its film made it.
const { sin, cos, max, min, tan, atan, abs, PI } = Math;
export const ROOM = .8, TURNS = [0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2], WIDE = 82; // the share of the way that is enough; how far it may turn (radians); the widest picture (degrees)
// The lens turned round the upright line through the point it looks at.
export function turn(eye, look, a) { if (!a) return eye; const x = eye.x - look.x, z = eye.z - look.z, c = cos(a), s = sin(a); eye.x = look.x + x * c + z * s; eye.z = look.z - x * s + z * c; return eye; }
// room(a) -> how much of the way is free in the worst moment of the shot, turned by a. -> the turn: 0 as long as there is room, else the smallest that has it, else the best there is
export function around(room) { let best = 0, most = -1; for (const a of TURNS) { const k = room(a); if (k >= ROOM) return a; if (k - abs(a) * .05 > most) { most = k - abs(a) * .05; best = a; } } return best; }
// Nearer by k: so much wider that what it looks at stays as large in the picture as it was meant.
export const wider = (fov, k) => k >= 1 || fov >= WIDE ? fov : min(WIDE, 2 * atan(tan(fov * PI / 360) / max(.25, k)) * 360 / PI / 2);
