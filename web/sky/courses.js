// CLOUD GARDEN: the five climbs, from the pond at the foot to the crown of the
// golden tree. Each lives in its own file and is only fetched when you go there.
// A place exports: makeCourse({ level }) -> C, WORLD (raise it when anything in it
// moves), and, when it has models of its own, PIECES (their sizes) and PACK (the
// name of web/sky/assets/<PACK>.pack and .webp, made like garden.pack).
export const PLACES = [
  { key: 'lotus', load: () => import('./places.js') },
  { key: 'clockwork', load: () => import('./places/clockwork.js') },
  { key: 'roofs', load: () => import('./places/roofs.js') },
  { key: 'sky', load: () => import('./places/sky.js') },
  { key: 'tree', load: () => import('./places/tree.js') },
  // the lands on the other lion turtles; you fly there with the paper boat (echo/travel.js). Each brings its living part in C.live
  { key: 'castle', load: () => import('./places/castle.js') },
  { key: 'haunt', load: () => import('./places/haunt.js') },
  { key: 'fair', load: () => import('./places/fair.js') },
  { key: 'peak', load: () => import('./places/peak.js') }, // the mountain of the giants
];
export const LANDS = ['isles', 'castle', 'haunt', 'fair', 'peak']; // the turtles
export const placeOf = key => Math.max(0, PLACES.findIndex(p => p.key === key));
export const openPlace = i => (PLACES[i] || PLACES[0]).load();
