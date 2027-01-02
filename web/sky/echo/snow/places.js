// WOLKENTUIN, the snow quest: where everything is. One table for all parts; nobody writes a number of his own. What the service checks stands in ../rules/snow.js.
// World places: x, z, y. "Local" on the headland means x - H.x, z - H.z.
import { AT } from '../rules/snow.js';
import { FORE, MOVED } from '../../places/peak_road.js';
import { out } from '../../places/peak_turn.js'; // where Ashyoke's yard is
import { BAY } from '../../places/skerry_bay.js';
const at = (land, x, z, y = 0, more = {}) => ({ land, x, y, z, ...more });
export const SHORE = at('skerry', BAY.x, BAY.z); // the middle of the round bay where she sings: the snow, the lantern and the ice screen are measured from here
export const H = at('skerry', BAY.x, BAY.z - 106); // the middle of the castle, far out on the open sea; its front looks to +z, and a long bridge leads there (bridge_plan.js)
export const PLACES = {
  H, shore: SHORE, open: at('skerry', ...AT.open), player: at('skerry', -81.2, -197.5), eira: at('skerry', -81, -199.5), pal: at('skerry', -78, -200), lantern: at('skerry', -87.5, -201),
  tove: at('skerry', 154.6, 28.6), beachview: at('skerry', SHORE.x + 30, SHORE.z + 78, 7),
  yard: at('peak', ...out(FORE.x + MOVED[0], FORE.z + MOVED[1]), 0, { r: 15 }), cage: at('peak', ...AT.cage, 11.5), ledge: at('peak', ...out(-77.58 + MOVED[0], -8.4 + MOVED[1]), 11.3),
  hide: at('isles', ...AT.hide, -2.4) /* what the service checks */, stones: at('isles', -66.6, -4.6, -2.4) /* where you stand and listen */, trail: [[-36, 13], [-41, 14.5], [-48, 13], [-54, 12], [-60, 14], [-65, 9], [-66, 2], [-66.6, -4.6]].map(([x, z]) => at('isles', x, z, -2.4)),
};
export const SCREEN = { x: SHORE.x + 9.5, z: SHORE.z + 21.8, yaw: -1.23 }; // the small screen of ice, turned to where you stand after her song: the film again (screen.js)
export const FOOT = { x: 30, z: 26 }; // the footprint: |local x| and |local z| up to here. Nobody starts a fight in it
export const local = (x, z) => [x - H.x, z - H.z], world = (x, z) => [x + H.x, z + H.z];
export const inFoot = (x, z) => Math.abs(x - H.x) <= FOOT.x && Math.abs(z - H.z) <= FOOT.z;
export const onShore = (x, z) => Math.abs(x - SHORE.x) <= FOOT.x && Math.abs(z - SHORE.z) <= FOOT.z; // the shore where she sings: no fight there either
