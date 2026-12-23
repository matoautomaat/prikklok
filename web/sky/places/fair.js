// WOLKENTUIN, the lands: the fair on its own lion turtle. For now an empty lawn, so everybody can start; its maker takes over this file.
import { createKit } from '../kit.js';

export const WORLD = 1, PACK = null, PIECES = {}; // PACK: 'fair' as soon as assets/fair.pack is there

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 1, level }), { C } = K; C.seed = WORLD; C.open = true;
  C.homes = []; C.finds = []; C.stones = []; C.perches = []; C.spots = []; C.wonders = []; C.trails = []; C.guards = [];
  C.live = ['./echo/fair.js', 'createFair'];           // main.js loads this part and calls it as echo/resto.js
  C.texts = { 'area.fair': ['De kermis', '游乐园'] };                      // words of this land: [Dutch, Chinese], for t('...')
  const g = K.land({ x: 0, y: 0, z: 0, blobs: [[0, 0, 40], [-18, 6, 30], [18, 6, 30]], hills: [[0, -20, 14, 1.6]], h: 7 }); g.area = 'fair';
  C.start = { x: 0, y: 0, z: 34, yaw: Math.PI }; K.checkpoint({ x: 0, y: 0, z: 34, hx: 3, hz: 3 });
  C.jetty = { x: 0, y: 0, z: 42, yaw: 0 };                         // where the boat lies: at the rim, yaw = the way it flies off (away from the land)
  C.areas = [{ key: 'fair', x: 0, y: 0, z: 0, r: 60, mood: 'evening' }]; C.areaAt = () => C.areas[0];
  K.seal({ finish: { x: 0, y: 0, z: -30 }, sea: () => -45, wide: 200, zones: [{ key: 'fair', z1: 200, z0: -200 }] });
  return C;
}
