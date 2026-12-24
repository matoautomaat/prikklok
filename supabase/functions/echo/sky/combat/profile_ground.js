// The same map queries for targeting, movement and the replay of a fight.
import { clear } from '../camera.js';
import { floorAt } from '../sim.js';

export function combatGround(C) {
  return {
    floor: (x, z, y) => floorAt(C, x, z, y + 0.15),
    visible: (a, b) => clear(C, a.x, a.y + 1, a.z, b.x, b.y + 1, b.z) === 1,
  };
}
