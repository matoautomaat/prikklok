// WOLKENTUIN, the Hundred-Year Night: where the land sounds while it is awake: the water, and the flowers with bees. The forest may add its own beds: FLOWERS.push([x, z]).
import { PLACES } from './places.js';
export const POND = PLACES.pond, FLOWERS = [[PLACES.meadow.x, PLACES.meadow.z + 5], [POND.x + POND.r + 2, POND.z]];
export const places = me => FLOWERS.reduce((d, [x, z]) => Math.min(d, Math.hypot(me.x - x, me.z - z)), Infinity);
