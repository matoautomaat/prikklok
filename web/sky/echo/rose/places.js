// WOLKENTUIN, the Hundred-Year Night: where everything is. One table for all parts; nobody writes a number of his own. What the service checks stands in ../rules/rose.js.
// World places in the land `haunt`: x, z, y (0 = on the ground there: K.ground(x, z)). The dream hangs in the open air behind the house, so that nothing of the land is in its way.
import { AT, FLAMES } from '../rules/rose.js';
import { LEVEL, POND } from '../../places/haunt.js';
import { CANDLES, HER } from './house_plan.js';
const at = (x, z, y = 0, more = {}) => ({ land: 'haunt', x, y, z, ...more });
export const PLACES = {
  sleep: at(...AT.sleep), moss: at(27, -7, 0), bed: at(...AT.bed, LEVEL.ground), candles: CANDLES.map((c, i) => at(...FLAMES[i], c.y, { id: c.id })), // she falls asleep, the moss halfway, where she lies in the hall, the five candles
  foot: at(-33.56, -87.13, 42.2, { r: 3.4 }), arena: at(0, -112, 74, { r: 17 }), // the dream: where the climb begins, a garden high in the night (dream_plan.js), the round floor of the Uninvited at its top. You are brought there and back: hop()
  kneel: at(HER.x, HER.z), // where she sits on the lawn, small and old, after the dream: there you bring her the chair (house.js)
  meadow: at(...AT.meadow), you: at(3, 9), first: at(22.8, 11, 0, { yaw: 4.12 }), pond: at(POND.x, POND.z, POND.y, { r: POND.r }), // where Elowen changes, where you stand after the painted film (over the pond to the house, the low sun at the left, as in its last picture), where you stand before and after the page's own films (looking to -z: house, lawn and pond in the picture, no crown of a tree before the lens; film2.js follows), and where she stands while the forest is awake
};
