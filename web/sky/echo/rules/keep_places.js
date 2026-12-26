// The demon castle, the places as plain numbers: who stands where. Imports nothing, so the service can read it without building the land.
// places/demon.js makes the ground from these same numbers (tests/sky/demon.test.mjs). y: the floor; half: metres from the middle to each side, all of it flat and free.
// YARDS: slabs to rest on, where a group (crowd), one strong one (guard) or both (mixed) stand. COURTS: the four great ones; stand: where you begin.
// level: rising along the way, from somebody of level 10 to late in the game; a lord a little above the yards before it.
export const YARDS = [
  { id: 'dc1', land: 'castle', x: -80.4, y: -1.4, z: -8, half: 5, level: 9, role: 'crowd' },
  { id: 'dc2', land: 'castle', x: -93, y: -2.2, z: -35, half: 5, level: 13, role: 'crowd', enter: 'lava' },
  { id: 'dc3', land: 'castle', x: -146.3, y: -3, z: -21, half: 4, level: 19, role: 'guard' },
  { id: 'dc4', land: 'castle', x: -146.3, y: -2.8, z: -48.85, half: 5, level: 24, role: 'crowd' },
  { id: 'dc5', land: 'castle', x: -186.8, y: -1, z: 5.75, half: 5, level: 35, role: 'mixed', enter: 'wall' },
  { id: 'dc6', land: 'castle', x: -152.2, y: -2.4, z: 15.3, half: 5, level: 28, role: 'mixed' },
  // between those, along the way. who: a mix of its own, the leader first.  enter: how they come into sight: 'lava' they climb out of it, 'wall' they drop from above
  { id: 'dc7', land: 'castle', x: -134, y: -3, z: -2, half: 5, level: 17, role: 'crowd', who: ['wickpurse', 'wickblister', 'wickimp', 'wickimp', 'wickimp'] },
  { id: 'dc8', land: 'castle', x: -128, y: -2.9, z: -38, half: 5, level: 21, role: 'mixed', enter: 'lava', who: ['wickslag', 'wickkite', 'wickimp', 'wickimp'] },
  { id: 'dc9', land: 'castle', x: -162.85, y: -2.4, z: -63.2, half: 5, level: 26, role: 'mixed', enter: 'lava', who: ['wickwarden', 'wickkite', 'wickcantor', 'wickimp'] },
  { id: 'dc10', land: 'castle', x: -203, y: -1.8, z: -27, half: 5, level: 31, role: 'mixed', enter: 'lava', who: ['wicktoller', 'wickblister', 'wicklamp', 'wickimp', 'wickimp'] },
  { id: 'dc11', land: 'castle', x: -194.2, y: 13, z: 5.75, half: 4, level: 39, role: 'guard', enter: 'wall' },
  { id: 'dc12', land: 'castle', x: -163, y: 25.2, z: 19, half: 5, level: 45, role: 'mixed', enter: 'wall', who: ['wicktwin', 'wickwarden', 'wickkite', 'wickcantor'] },
];
export const COURTS = [
  { id: 'knell', n: 1, land: 'castle', x: -112, y: -3, z: -8, yaw: 1.571, half: 12, level: 16, stand: { x: -104, y: -3, z: -8, yaw: -1.571 } },
  { id: 'ozmarel', n: 2, land: 'castle', x: -186.8, y: -2, z: -48.85, yaw: 1.571, half: 12, level: 30, stand: { x: -178.8, y: -2, z: -48.85, yaw: -1.571 } },
  { id: 'vhorrak', n: 3, land: 'castle', x: -186.8, y: 22, z: 38.35, yaw: 3.142, half: 12, level: 43, stand: { x: -186.8, y: 22, z: 30.35, yaw: 0 } },
  { id: 'vesper', n: 4, land: 'castle', x: -186.8, y: 30.2, z: 5.75, yaw: 1.571, half: 12, level: 47, stand: { x: -178.8, y: 30.2, z: 5.75, yaw: -1.571 } },
];
