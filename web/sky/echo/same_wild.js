// WOLKENTUIN, playing together: the animals of the fields do the same on every phone, without a single message. Time is cut in turns of 16 seconds by the
// shared clock (same_clock.js). At the start of a turn an animal throws its dice again with its own number and that of the turn, and first goes to the place
// that comes out; so whatever happened before (somebody came late, it ran away from you here and not there), a turn later both phones have it in one place.
// It looks at whoever is nearest, you or a friend. Only a picture: which animals there are, and what a fight or a visit gives, is said by the service as always.
//   turnOf(seed, ms) -> which turn      napOf(seed, turn, chance) -> does it sleep in these four turns      diceFor(seed, turn)
//   nearest(me, folk, b) -> { x, y, z, vx, vz, pace, still } the person this animal looks at; you when nobody is nearer
import { dice } from './nav.js';
export const TURN = 16000, LONG = 4; // ms, turns in one sleep
const mix = (a, b) => (Math.imul(a ^ Math.imul(b | 0, 0x9e3779b1), 0x85ebca6b) ^ b) >>> 0;
export const turnOf = (seed, ms) => Math.floor((ms + seed % TURN) / TURN);
export const diceFor = (seed, turn) => { const R = dice(mix(seed, turn)); R(); return R; };
export const napOf = (seed, turn, chance) => diceFor(seed ^ 0x3c6e, Math.floor(turn / LONG))() < chance;
export function nearest(me, folk, b) { let best = me, bd = (me.x - b.x) ** 2 + (me.y - b.y) ** 2 + (me.z - b.z) ** 2; for (const q of folk || []) { if (!Number.isFinite(q.x)) continue; const d = (q.x - b.x) ** 2 + (q.y - b.y) ** 2 + (q.z - b.z) ** 2; if (d < bd) { bd = d; best = q; } } return best; }
