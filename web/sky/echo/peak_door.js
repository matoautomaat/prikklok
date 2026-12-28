// WOLKENTUIN, the dark mountain: through which door you go in and out of the old Slag Yard, for the golden drop and the light. The black palisade stands between the
// yard with the chain lift and the lawn: the straight line to the ship, or to the lift, runs through it. Pure, no picture (tests/sky/quest_mark.test.mjs).
//   doorTo(me, to, open) -> { x, z, at } the opening to walk to now, or null: go straight there      open: the Horned Gate and its side door stand open for you
import { FORE, WEST } from '../places/peak_road.js';
import { GATE, WICKET } from '../places/peak_gate.js';
const { sin, cos } = Math;
const past = p => (p.x - GATE.x) * sin(GATE.yaw) + (p.z - GATE.z) * cos(GATE.yaw); // below 0: behind the Horned Gate
export const inYard = p => p.x < WICKET.x && p.x > WEST && p.z > FORE.z - FORE.r - 1 && past(p) < 0;
export const inCamp = p => p.x < -52.8 && p.x > -71 && p.z < 37 && past(p) >= 0; // where his Mooguards stand, before the gate
export function doorTo(me, to, open) {
  if (Math.abs(me.y || 0) > 4) return null; const inn = inYard(me), camp = inCamp(me);
  if (to.x > WICKET.x) return inn ? { x: WICKET.x, z: WICKET.z, at: 'door' } /* from the inside it always opens, and no guard stands there */ : camp ? { x: -50.5, z: 24, at: 'mouth' } : null;
  if (inn || me.x < WEST || !inYard(to)) return null;
  return camp ? { x: GATE.x, z: GATE.z, at: 'gate' } : open ? { x: WICKET.x, z: WICKET.z, at: 'door' } : { x: -55, z: 25.4, at: 'mouth' };
}
