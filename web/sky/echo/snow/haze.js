// WOLKENTUIN, the palace of ice: a friend in his palace that you do not have. You see it from afar and as a haze; in its hall or on its terrace he would hang in the air.
// So he is not drawn there; at the door he fades, and on the bridge of feathers or on the shore he is back. Only the picture: where he is and what he says stay as they were.
//   createHaze({ own, now }) -> { hides(F), near(F) }    own(): your palace stands. F: a friend of friends.js (o: where he is, P.castle: his palace)
import { local, inFoot } from './places.js';
import { onBridge } from './bridge_plan.js';
export const UP = 2.2, DOWN = 1.2, STAIR = 15.4, SOON = 40; // how high he is: from there he fades, below it he comes back (without the palace nothing to stand on there is higher than 1.2: tests/sky/snow_haze.test.mjs); where the stair begins (local z); from here on it is made ready
export function createHaze({ own, now }) {
  const has = F => !!F.P.castle && F.P.castle[0] > now();
  return {
    // F.hazed stays until he is out: his palace may melt while he is in it, and then he stands on the shore a moment later
    hides(F) { const o = F.o; if (own() || o.x == null || !onBridge(o.x, o.z, 1) && (!inFoot(o.x, o.z) || local(o.x, o.z)[1] > STAIR)) return F.hazed = false; return F.hazed = F.hazed ? o.y > DOWN : has(F) && o.y > UP; },
    near(F) { const o = F.o; if (own() || o.x == null || !has(F)) return false; const [x, z] = local(o.x, o.z); return Math.hypot(x, z) < SOON; },
  };
}
