// WOLKENTUIN, the lands: the lion turtle a land lies on. A place calls turtle(C, { x, y, z, size, yaw }) in makeCourse; echo/travel.js
// loads the model (assets/turtle.pack, art/sky/turtle.py), draws it and lets it breathe, paddle and look round.
//   x, y, z  the middle of the land and the height where you walk (the top of the shell). size 1 = room for a land of 150 x 110 m
//   yaw      where the head is: 0 = at the +x side (the long way), Math.PI = at the -x side
// Under the land it is a hollow shell: what a land has below y is hidden down to 9 m (cellars: deeper than that shows below the belly).
export const TOP = { hx: 75, hz: 55 };                      // half the size of the land it carries, size 1
// blobs for K.land({ blobs }) that fill the shell exactly, so nowhere a gap shows between lawn and rim
export const lawn = (size = 1) => [[0, 0, 54], [-22, 0, 50], [22, 0, 50], [-41, 0, 35], [41, 0, 35]].map(b => b.map(v => v * size));
export function turtle(C, { x = 0, y = 0, z = 0, size = 1, yaw = 0 } = {}) { C.turtle = { x, y, z, size, yaw }; return C.turtle; }
// how the four look from far away; at: where each flies in the sky, seen from any of them (a round of four, so the way there and back agree)
export const HERD = {
  isles: { at: [0, 0], top: 'isles', shell: '#7FA06A', name: ['Wolkeneilanden', '云上群岛'] },
  castle: { at: [-1, -1], top: 'castle', shell: '#8FA9C4', name: ['Hemelkasteel', '天空城堡'] },
  haunt: { at: [1, -1], top: 'haunt', shell: '#5E6F86', name: ['Spookhuis', '幽灵古宅'] },
  fair: { at: [0, -2], top: 'fair', shell: '#C98B78', name: ['Kermis', '云上游乐园'] },
  peak: { at: [0, -1], top: 'peak', shell: '#4A5160', name: ['Reuzenberg', '巨兽山'] }, // old and dark, in the middle of the others
};
