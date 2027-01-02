// WOLKENTUIN, the great Ebbstone Coast: what there is to discover on the way (blocks: ./discover.js, docs/echo-isles/DISCOVER.md). Something for every region, most of
// it a little off the road, so that looking round is rewarded. [kind, name, x, z, yaw of its front, colour of its stone, level, size]
import { Math } from '../combat/rt_exact.js';
import { PARK, lay } from './discover.js'; // PARK: a game left open from before the parks misses it, so the crossing stops on the jetty (travel.js: fail) and not halfway
const { PI } = Math;
export const LAID = [
  ['park', 'park', 146, 4, 0, 'sand', 23], // the stone tables
  ['bench', 'bench_wharf', 192, 12, .5, 'sand', 23], ['flock', 'flock_salt', 100, 26, 0, 'sand', 23], ['bench', 'bench_salt', 64.5, -6, PI / 2, 'sand', 24] /* over the lagoon */, ['nest', 'nest_palms', 48, -46, 1.2, 'moss', 24],
  ['gate', 'gate_salt', 27, 10, PI / 2, 'sand', 24], // in the last rock before the beach: barred for who comes from the wharf
  ['harp', 'harp_dunes', -8, -70, -2.6, 'sand', 25], ['tree', 'tree_pines', -110, -84, 2.5, 'moss', 27], ['nest', 'nest_pines', -44, -138, -1.2, 'moss', 27], ['spring', 'spring_snow', -48, -160, -1.17, 'basalt', 28],
  ['ruin', 'ruin_snow', -14, -166, 2.75, 'basalt', 32], ['bench', 'bench_rime', 60, -236, -1.5, 'basalt', 33], ['flock', 'flock_rime', 84, -209, 0, 'basalt', 33] /* beside the way: they go up as you come */, ['harp', 'harp_stones', 134, -218, 0, 'basalt', 34],
  ['cave', 'cave_cliffs', 284, -86, 0, 'basalt', 30], ['bench', 'bench_cliffs', 262, -17, -.05, 'moss', 28] /* over the Ebb Rocks: sit and see the tide come in */, ['wreck', 'wreck_shore', 287, -62, 0, 'sand', 30],
  ['den', 'den_cliffs', 287, -120, 0, 'basalt', 30], // on the shore below the cliffs: where else would they land
  ['flock', 'flock_reef', 168, -58, 0, 'moss', 26], ['bench', 'bench_lamp', 66, -96, -PI / 2, 'moss', 27], ['spring', 'spring_heath', 132, -122, 0, 'basalt', 28],
  ['shrine', 'shrine_ebb', 270, 28, -2.2, 'basalt', 28, .9], ['cave', 'cave_ebb', 246, 60, 2.5, 'moss', 28, .95], // on the Ebb Rocks: when the sea is out, or with the glider
];
export const layFinds = (K, C) => { for (const [kind, id, x, z, yaw, hue, level, size = 1] of LAID) lay(K, C, kind, { id: 'sk_' + id, x, z, yaw, hue, level, size }); };
