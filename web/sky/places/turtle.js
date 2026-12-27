// WOLKENTUIN, the lands: the lion turtle a land lies on. A place calls turtle(C, { x, y, z, size, yaw }) in makeCourse; echo/travel.js
// loads the model (assets/turtle.pack, art/sky/turtle.py), draws it and lets it breathe, paddle and look round.
//   x, y, z  the middle of the land and the height where you walk (the top of the shell). size 1 = room for a land of 150 x 110 m
//   yaw      where the head is: 0 = at the +x side (the long way), Math.PI = at the -x side
// Under the land it is a hollow shell: what a land has below y is hidden down to 9 m (cellars: deeper than that shows below the belly).
import { Math } from '../combat/rt_exact.js'; // SPEED: the same last digit on every phone
import { rimWood } from './rim.js'; // here and not in wharf.js: the home isles have no rim and need not wait for it
export const TOP = { hx: 75, hz: 55 };                      // half the size of the land it carries, size 1
// blobs for K.land({ blobs }) that fill the shell exactly, so nowhere a gap shows between lawn and rim
export const lawn = (size = 1) => [[0, 0, 54], [-22, 0, 50], [22, 0, 50], [-41, 0, 35], [41, 0, 35]].map(b => b.map(v => v * size));
export function turtle(C, { x = 0, y = 0, z = 0, size = 1, yaw = 0, rim = 1 } = {}) { C.turtle = { x, y, z, size, yaw }; if (rim < 1) C.turtle.rim = rim; /* rim: how high its shell stands above the land, as part of what size gives: a wide land wants a low one (echo/turtles.js) */ C.hedge = () => rimWood(C); /* the mossy rim you bump into; moor(C) puts it down */ return C.turtle; }
// every turtle in the sky, for the map, the veil and the far view. Its far look is `lt_far_<key>` in assets/turtle.pack (art/sky/turtle.py), its
// picture assets/lands/<key>.webp. at: the middle of its picture on the map in % (at5: with five or more); veil: the sky while you fly there (top, middle, low, clouds); note: a soft line under the name
// size: how large the land is (as in turtle()), when it is a big one (places/big.js): then it is larger in the sky of the others too
export const grown = (size = 1) => 1 + Math.max(0, size - 1) * 0.35; // at 3: 1.7 times. All of it would fill half the sky
export const HERD = {
  isles: { name: ['Cloud Islands', '云上群岛'], at: [50, 80], at5: [27, 80], veil: ['#5FA8E6', '#BFE0F6', '#FFF4DC', '#FFFFFF'] },
  castle: { name: ['Sky Castle', '天空城堡'], at: [50, 27], at5: [50, 25], veil: ['#3F86D8', '#A9D0F4', '#FBEAD8', '#FFFFFF'] },
  haunt: { name: ['Haunted House', '幽灵古宅'], at: [77, 50], at5: [78, 43], veil: ['#1C2547', '#465A7C', '#7E9A9E', '#A9BDC4'] },
  fair: { name: ['Fair', '云上游乐园'], at: [23, 50], at5: [22, 45], veil: ['#2B2F78', '#8A66B0', '#F4B090', '#FFDCC8'] },
  peak: { name: ['Giants\' Mountain', '巨兽山'], at: [77, 79], veil: ['#232B3C', '#4A5668', '#8C97A2', '#AEB8C2'], note: ['Giants live here. Bring your strongest friends', '这里住着巨兽，带上最强的伙伴吧'] },
  park: { name: ['Disney Park', '迪士尼乐园'], at: [50, 53], veil: ['#35468D', '#67BECD', '#FFDAB2', '#FFF4E2'], note: ['Leave now', '即刻出发'], far: 'isles' },
  bellwater: { name: ['Bellwater Reach', '钟水湾'], at: [23, 79], veil: ['#4B7E92', '#A8CFCB', '#F6E3BE', '#FFF6E2'], note: ['A stag with bells in its antlers', '角上挂着钟的巨鹿'], size: 3 },
  skerry: { name: ['Ebbstone Coast', '退潮石岸'], at: [23, 22], veil: ['#3E6C86', '#93BFC6', '#F3D9B0', '#F7F4E6'], note: ['Some of these rocks breathe', '有些石头会呼吸'] },
};
