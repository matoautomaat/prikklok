// WOLKENTUIN, the Hundred-Year Night: where everything is. One table for all parts; nobody writes a number of his own. What the service checks stands in ../rules/rose.js.
// World places in the land `haunt`: x, z, y (0 = on the ground there: K.ground(x, z)). The dream hangs in the open air behind the house, so that nothing of the land is in its way.
import { AT, FLAMES } from '../rules/rose.js';
import { LEVEL, POND } from '../../places/haunt.js';
import { CANDLES, HER } from './house_plan.js';
const at = (x, z, y = 0, more = {}) => ({ land: 'haunt', x, y, z, ...more });
export const PLACES = {
  sleep: at(...AT.sleep), moss: at(27, -7, 0), bed: at(...AT.bed, LEVEL.ground), candles: CANDLES.map((c, i) => at(...FLAMES[i], c.y, { id: c.id })), // she falls asleep, the moss halfway, where she lies in the hall, the five candles
  foot: at(17.7, -34.3), arena: at(0, -112, 74, { r: 17 }), // the dream: where the climb begins, on the grass behind the house (../dream/plan.js), the round floor of the Uninvited at its top. You are brought there and back: hop()
  kneel: at(HER.x, HER.z), // where she sits on the lawn, small and old, after the dream: there you bring her the chair (house.js)
  meadow: at(...AT.meadow), you: at(AT.meadow[0], AT.meadow[1] + 3.4), pond: at(POND.x, POND.z, POND.y, { r: POND.r }), // where Elowen changes, where you stand before and after the films (looking at her, to -z), and where she stands while the forest is awake
};
