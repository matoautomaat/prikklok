// WOLKENTUIN, the palace of ice: a friend at his palace that you do not have. You see it from afar and as a haze; on its long bridge, on its ice and in its hall he would stand on the open sea.
// So he is not drawn there: he fades with his first steps over the water, and on the shore he is back. Only the picture: where he is and what he says stay as they were.
//   createHaze({ own, now }) -> { hides(F), near(F) }    own(): your palace stands. F: a friend of friends.js (o: where he is, P.castle: his palace)
import { local } from './places.js';
import { onBridge, Z0 } from './bridge_plan.js';
export const OUT = 3, BACK = 1.5, SOON = 40; // metres from the beginning of the bridge: from there he fades, there he comes back; and from how far he is made ready
export const onIce = (x, z) => { if (onBridge(x, z, 1)) return true; const [a, b] = local(x, z); return a > -32 && a < 48 && b > -28 && b < 30; }; // the bridge; the palace, the floe under the slide and the way back over the ice
export function createHaze({ own, now }) {
  const has = F => !!F.P.castle && F.P.castle[0] > now();
  return {
    // F.hazed stays until he is out: his palace may melt while he is in it, and then he stands on the shore a moment later
    hides(F) { const o = F.o; if (own() || o.x == null || !onIce(o.x, o.z) || o.z > Z0 - (F.hazed ? BACK : OUT)) return F.hazed = false; return F.hazed = F.hazed || has(F); },
    near(F) { const o = F.o; if (own() || o.x == null || !has(F)) return false; const [x, z] = local(o.x, o.z); return Math.hypot(x, z) < SOON || onBridge(o.x, o.z, SOON / 2); },
  };
}
