// How wide a giant stands: from its middle to its feet, in metres. A spell that strikes everybody round a place counts whoever visibly stands in it:
// the feet of the Old Nian are two to three metres from its middle, so a wall of fire round your feet went over them and did nothing.
// The number is the one its body is made with (rules/giants.js, r). Small animals: nothing, they stay as they were.
import { BY_ID } from '../echo/rules/species.js';
export const BIG = .95; // no boss is thinner than this
const DEEP = .55; // in Lantern Deep the same giants are about half as large; their life is given with the room (rules/depths.js)
export const broad = e => e.boss ? Math.max(BIG, (BY_ID[e.species]?.stages?.[0]?.r || 0) * (e.life === undefined ? 1 : DEEP)) : 0;
