// WOLKENTUIN, the lands: the fair on its own lion turtle. Always evening: a gate, a street with stalls, a square with a fountain, and round it the rides.
// Here is what stands still and what you walk on; the numbers of the rides are in fair_rides.js, what turns, rides and plays is in echo/fair.js.
// x is east, z is south, the boat comes in the south; the big wheel stands in the north, so you see it from the first step.
import { createKit, hideFood, lay, PARK } from '../kit.js'; // PARK: a game left open from before the parks misses it, so the crossing stops on the jetty (travel.js: fail) and not halfway
import { turtle, lawn } from './turtle.js';
import { shore } from './rim.js';
import { AT, WHEEL, CAROUSEL, SWING, TOWER, POND, GHOST, COASTER, coaster, rail, place } from './fair_rides.js';
import { harbour } from './harbour.js'; // ship

export const WORLD = 1, PACK = 'fair', SHEET = false, PI = Math.PI;
const none = o => ({ kind: 'none', ...o });
export const PIECES = Object.fromEntries(['arch', 'stall_rings', 'stall_lanterns', 'stall_fish', 'stall_noodles', 'stall_buns', 'stall_gifts', 'fountain', 'wheel', 'wheel_legs', 'gondola', 'carousel_floor', 'carousel_deck', 'carousel_top', 'pole', 'swing_mast', 'swing_top', 'chair', 'boat', 'dock', 'car', 'car_head', 'station', 'ghosthouse', 'ghostcar', 'tower', 'cabin', 'booth', 'bench', 'lamp', 'balloon', 'flags', 'rock_ring'].map(n => ['fair_' + n, none()]));
// the stalls: kind, x, z. Left ones look east, right ones look west
export const STALLS = [['rings', -7.4, 23.6], ['noodles', -7.4, 17.2], ['fish', -7.4, 10.8], ['lanterns', 7.4, 23.6], ['buns', 7.4, 17.2], ['gifts', 7.4, 10.8]];

// the little pond beside the stalls, and its two jetties for the water games (echo/games): the pond x, z, r; a jetty stands on its edge
export const POOL = [18.5, 20.5, 5.5], JETTIES = Object.fromEntries([['bell', -0.95, 0.32], ['wake', -0.18, 0.98]].map(([k, x, z]) => [k, [POOL[0] + x * (POOL[2] + 0.5), POOL[1] + z * (POOL[2] + 0.5), Math.atan2(x, z)]]));

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 1, level }), { C, decor } = K; C.seed = WORLD; C.open = true;
  C.homes = []; C.finds = []; C.stones = []; C.perches = []; C.spots = []; C.wonders = []; C.trails = []; C.guards = [];
  C.live = ['./echo/games/fair.js', 'createFairGames']; C.organ = [CAROUSEL.x, 4, CAROUSEL.z]; C.texts = TEXTS;
  turtle(C, { x: 0, y: 0, z: 0, size: 1, yaw: PI }); // the head in the west: from the top of the coaster you look it in the eye
  const [px, pz] = AT.pond, ground = K.land({ x: 0, y: 0, z: 0, blobs: [...lawn(1), ...shore('fair', 3.5, 4.5)], hills: [[px, pz, 14.6, -1.5], [-63, 12, 9, 1.3], [66, -8, 8, 1.1], [18, -46, 7, 0.9], [POOL[0], POOL[1], 7.6, -1.1]], h: 8 }); ground.area = 'fair';
  const top = (x, z) => ground.top(x, z), body = (x, y, z, r, h) => K.cyl(x, y, z, r, { look: 'none', h }), block = (x, y, z, hx, hz, h, o = {}) => K.box(x, y, z, hx, hz, { look: 'none', h, ...o });
  const tree = (name, x, z, s = 1.4) => { const y = top(x, z); decor(name, x, y, z, x * 7 + z, s); body(x, y + 2.2 * s, z, 0.26 * s, 2.2 * s + 0.3); };
  const grow = (name, l) => { for (const [x, z, s = 1] of l) decor(name, x, top(x, z), z, x * 5 + z * 3, s); };
  const lamp = (x, z, yaw = 0) => K.lantern(x, top(x, z), z, { yaw, lit: true });
  const ramp = (x0, y0, z0, x1, y1, z1, w = 1.6) => { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, side = Math.abs(ux) > 0.5, s = K.ramp((x0 + x1) / 2, (z0 + z1) / 2, side ? L / 2 : w, side ? w : L / 2, y0, y1, { look: 'none', h: 0.5, yaw: Math.atan2(-ux, -uz) }); s.lhx = w; s.lhz = L / 2; s.ux = ux; s.uz = uz; };

  // ---------------------------------------------------------- the way in
  C.start = { x: 0, y: 0, z: 42.4, yaw: PI }; C.jetty = { x: 0, y: 0, z: 50, yaw: 0 }; harbour(C, 'fair'); const safe = (x, z, h = 3) => K.checkpoint({ x, y: top(x, z), z, hx: h, hz: h });
  safe(0, 42.4); safe(0, 6); safe(-18, -2); safe(17, -4); safe(-36, 14); safe(33, 12); safe(24, -8);
  // The gate is drawn with the illuminated rides in fair_scene.js.
  for (const q of [-1, 1]) block(q * 4.6, 7, AT.arch[1], 1.15, 1.15, 7);
  for (const [k, x, z] of STALLS) { const yaw = x < 0 ? PI / 2 : -PI / 2; decor('fair_stall_' + k, x, 0, z, yaw); block(x, 1.05, z, 1.15, 2.05, 1.05); block(x - Math.sign(-x) * 0.95, 3, z, 0.25, 2.05, 3); }
  K.path(6.4, [0, 51], [0, 34], [0, 10]); K.path(25, [-1, AT.square[1]], [1, AT.square[1]]);
  K.path(3.4, [-11, -1], [-20, 3]); K.path(3.4, [11, -1], [18.6, 3]); K.path(3.4, [-10, -9], [-19, -15.4]); K.path(3.4, [10, -9], [26, -10.4], [40, -10]); K.path(3.4, [0, -14], [0, -26]); K.path(3.2, [-20, 9], [-31, 13], [-40, 17]); K.path(3.2, [18, 9], [28, 15], [38, 16.4]);
  const [fx, fz, fr] = AT.fountain; decor('fair_fountain', fx, 0, fz); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; block(fx + Math.sin(a) * fr, 0.62, fz + Math.cos(a) * fr, 1.12, 0.32, 0.62, { yaw: a, turns: true }); } body(fx, 2.2, fz, 1, 2.2); K.water(fx, 0.42, fz, [[0, 0, fr - 0.1]]);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * PI * 2; if (Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) > 0) continue; lamp(fx + Math.sin(a) * 11.6, fz + Math.cos(a) * 11.6, a); }
  for (const [x, z] of [[-3.9, 37], [3.9, 37], [-4.4, 20.4], [4.4, 20.4], [-4.4, 14], [4.4, 14], [-18, -13], [19, -9], [35, -8.6], [-33, 15.6], [31, 17.4], [-40.4, 27.4], [3.6, -25], [-3.6, -25]]) lamp(x, z, x < 0 ? 0 : PI);

  // ---------------------------------------------------------- the rides: what stands still
  for (const q of [-1, 1]) for (const p of [-1, 1]) body(WHEEL.x + q * 7.6, 3, WHEEL.z + (p > 0 ? 3.6 : -4.9), 0.55, 3); block(WHEEL.x, 0.9, WHEEL.z + 3.5, 3.4, 2.1, 0.9); ramp(WHEEL.x, 0, WHEEL.z + 8.8, WHEEL.x, 0.9, WHEEL.z + 5.55, 1.7);
  decor('fair_carousel_floor', CAROUSEL.x, 0, CAROUSEL.z); body(CAROUSEL.x, 0.2, CAROUSEL.z, CAROUSEL.deck + 0.9, 0.2); K.cyl(CAROUSEL.x, CAROUSEL.floor, CAROUSEL.z, CAROUSEL.deck, { look: 'none', h: 0.45, spin: PI * 2 / CAROUSEL.T }); body(CAROUSEL.x, 5, CAROUSEL.z, 1.35, 5);
  decor('fair_swing_mast', SWING.x, 0, SWING.z); body(SWING.x, 0.5, SWING.z, 2.6, 0.5); body(SWING.x, 8, SWING.z, 1.05, 8);
  decor('fair_tower', TOWER.x, 0, TOWER.z); body(TOWER.x, 0.35, TOWER.z, 3.6, 0.35); body(TOWER.x, 30, TOWER.z, 1.15, 30);
  { const a = Math.atan2(POND.dock[0], POND.dock[1]), r = POND.r + 0.4; decor('fair_dock', px + Math.sin(a) * r, 0, pz + Math.cos(a) * r, a); block(px + Math.sin(a) * r, 0.12, pz + Math.cos(a) * r, 1.4, 1.4, 0.4, { yaw: a, turns: true }); K.water(px, POND.y, pz, [[0, 0, POND.r + 0.6]]); K.cyl(px, POND.y - 0.12, pz, POND.r - 0.4, { look: 'none', h: 0.6 }); }
  K.water(POOL[0], -0.42, POOL[1], [[0, 0, POOL[2] + 0.5]]); for (const k in JETTIES) { const [x, z, a] = JETTIES[k]; decor('fair_dock', x, 0, z, a); block(x, 0.12, z, 1.4, 1.4, 0.4, { yaw: a, turns: true }); } // water games
  block(GHOST.x, 7.5, GHOST.z + (GHOST.z0 + GHOST.z1 + 0.45) / 2, GHOST.hx, (GHOST.z1 + 0.45 - GHOST.z0) / 2, 7.5, { wall: true }); // 0.45: the frames of the windows and the mouths stand so far out
  block(COASTER.x + 3.2, 0.95, COASTER.z - 1, 1.9, 7, 0.95); ramp(COASTER.x + 8.4, 0, COASTER.z - 1, COASTER.x + 5.1, 0.95, COASTER.z - 1, 1.7); block(COASTER.x, 4.6, COASTER.z + 13, 3.2, 6, 4.6);
  decor('fair_booth', -5.4, 0, 35.4, 0.5); body(-5.4, 3, 35.4, 1.1, 3);

  // the track: it stands on posts where there is land, elsewhere paper balloons hold it up (echo/fair.js draws both). Only posts you can bump into are bodies
  C.fair = { posts: [], balloons: [] }; { const T = coaster('fast'), o = place(); for (let s = 24; s < T.L - 27; s += 7.4) { rail(T, s, o); const land = ground.sd(o.x, o.z) < -0.8, y = land ? top(o.x, o.z) : -99, h = o.y - y; if (o.loop > 0.12 && o.u[1] < 0.75) continue; if (land && Math.hypot(o.x - TOWER.x, o.z - TOWER.z) > 4 && !(Math.abs(o.x) < 4.4 && o.z > 30)) { C.fair.posts.push([o.x, y, o.z, h, s]); if (h > 0.9) body(o.x, y + h - 0.7, o.z, 0.34, h - 0.7); } else if (!land) C.fair.balloons.push([o.x, o.y, o.z, s]); } }
  // a small isle that floats in the north; its water falls right through the track
  { const s = K.land({ x: 15.6, y: 13, z: -73.4, blobs: [[0, 0, 5.4], [-4, -3, 3.4], [4.4, -2, 3.2]], h: 9, ragged: 0.6 }); s.area = 'fair'; K.water(15.6, 12.7, -71.6, [[0, 0, 2.6]]); s.hills.push([0, 2, 3.6, -0.9]); K.falls(15.6, 12.7, -68.4, 5.2, 42, 0); decor('tree_maple', 12.2, 12.9, -76.4, 1, 1.5); decor('tree_round', 19.6, 12.9, -75.6, 2, 1.3); decor('rock_a', 17.4, 12.9, -77.4, 1, 1.4); }

  // ---------------------------------------------------------- to jump on: festival drums, and rafts on a light stone. They bring you to the isle above the falls, up beside the carousel, and to a small isle under the edge
  const drum = (x, z, v, y = top(x, z) + 0.42) => K.cyl(x, y, z, 1.5, { look: 'drumskin', h: 0.9, bounce: v }), raft = (x, y, z) => K.box(x, y, z, 1.6, 1.6, { look: 'raft', h: 0.5 });
  drum(21, -46.6, 14); raft(23.6, 3.5, -51.6); raft(27.6, 5.3, -56.2); raft(27.4, 7, -61.8); drum(24.2, -66.6, 13.5, 8.4); drum(-31.6, -5.4, 14.5); raft(-33.6, 4.2, -9.6); raft(-29.4, 6, -13.2); drum(52, 4, 13); drum(56.4, 5.6, 14); drum(60.6, 3.4, 15);
  { const s = K.land({ x: 90, y: -3, z: 5, blobs: [[0, 0, 5], [3.4, 2.6, 3.4]], h: 7, ragged: 0.6 }); s.area = 'fair'; decor('tree_maple', 93.6, -3.05, 8, 2, 1.4); body(93.6, 0.2, 8, 0.36, 3.4); decor('rock_a', 91.6, -3.05, 9.4, 1, 1.2); K.cyl(86.8, -2.6, 3.4, 1.5, { look: 'drumskin', h: 0.9, bounce: 15.5 }); }
  // what somebody else hides here (echo/finds.js): ten small cats, from easy to very well hidden, and two chests; names as in echo/rules/treasures.js
  const hide = (l, k, x, z, yaw = 0, y = top(x, z)) => l.push({ id: `${k}_fair${l.length + 1}`, area: 'fair', x, y, z, yaw }); C.cats = []; C.treasures = [];
  for (const q of [[-7, 37.2, 1.2], [5.2, -14.2, 2.4], [10.4, 10.6, -PI / 2], [-50.2, 12.6, PI / 2], [8.8, -38.4, 0.4], [24, -30.5, 0.6], [px - 10.6, pz + 1.2, 1.6], [-29.4, -13.2, 0, 6], [19.4, -74.6, -0.4, 13], [92.6, 6.6, -1.8, -3]]) hide(C.cats, 'k', ...q); hide(C.treasures, 't', 13.6, -75, 0.2, 13); hide(C.treasures, 't', 90.4, 2.2, -1.2, -3);
  // benches with a view, and flags with lanterns over the street
  C.fair.benches = [[-10.9, 3.6, 2.1], [11.2, 3.4, -2.1], [-9.8, -13.4, 2.7], [9.4, -14.2, -2.7], [-21.6, -10.6, -2.53], [30.6, 11.2, -2.6], [-34, 9.6, 2.15], [16.6, -5.2, 0.79]]; for (const [x, z, yaw] of C.fair.benches) { decor('fair_bench', x, top(x, z), z, yaw); block(x, top(x, z) + 0.46, z, 0.82, 0.24, 0.46, { yaw, turns: true }); } for (const z of [27, 20.4, 14]) decor('fair_flags', 0, 5.2, z);

  // ---------------------------------------------------------- what grows, and the rest
  for (const [n, x, z, s] of [['tree_maple', -15, 32, 1.6], ['tree_round', 16, 32, 1.6], ['tree_gold', -24, 26, 1.5], ['tree_maple', 26, 28, 1.4], ['tree_round', -30, -44, 1.5], ['tree_gold', 24, -44, 1.5], ['tree_maple', -17, -44, 1.3], ['tree_gold', 68, 8, 1.4], ['tree_round', 52, 26, 1.3], ['tree_maple', -66, 2, 1.5], ['tree_gold', -36, 34, 1.4], ['tree_round', -14, 16, 1.2], ['tree_maple', 15, 14, 1.2], ['tree_round', 66, -22, 1.3], ['tree_gold', -68, -12, 1.2], ['tree_round', 21, -20, 1.2]]) tree(n, x, z, s);
  grow('bush', [[-10.6, 26.6], [10.6, 26.6], [-10.8, 7.6, 1.2], [10.8, 7.6, 1.2], [-6.8, 40], [6.8, 40], [-19, -8, 0.9], [24, -13.4, 0.9], [-14, 28], [14, 27], [47.6, -14.6], [-52, 22], [57, 24], [30, 25], [-20, 20]]);
  grow('flowers', [[-6.4, 30], [6.4, 30], [-13, 10], [13, 9], [-16, 6], [-36, 9], [35, 10], [10, -17], [-9, -17], [30, -8], [-22, 36], [22, 34], [-8, 44], [8, 44], [-60, 8], [62, -2], [47, 12]]);
  grow('reeds', [[px - 10.8, pz + 2.6, 1.2], [px - 9, pz - 7, 1.3], [px + 4, pz - 11, 1.2], [px + 9.6, pz - 6, 1.1], [px - 5, pz + 10.6, 1.1]]);
  const trail = (...pts) => C.trails.push({ from: 'fair', to: 'fair', w: 4, pts: pts.map(([x, z]) => [x, top(x, z), z]) });
  trail([0, 42], [0, 24], [0, 8]); trail([0, 8], [-8, 0], [-19, 4]); trail([0, 8], [8, 0], [19, 3]); trail([-8, 0], [-10, -9], [-20, -16]); trail([8, 0], [10, -9], [26, -10], [40, -10]); trail([-10, -9], [0, -14], [0, -26]); trail([-19, 4], [-20, 9], [-31, 13], [-40, 17]); trail([19, 3], [18, 9], [28, 15], [38, 16]);

  C.areas = [{ key: 'fair', x: 0, y: 0, z: 0, r: 100, mood: 'evening' }]; C.areaAt = () => C.areas[0];
  lay(K, C, 'park', { id: 'fr_park', x: 36, y: top(36, 30), z: 30, yaw: -PI / 2, leaf: [2.3, .95, .6] }); // the stone tables
  K.seal({ finish: { x: 0, y: 1e9, z: -500 }, sea: () => -45, wide: 200, zones: [{ key: 'fair', z1: 200, z0: -200 }] });
  hideFood(C, 'fair', top); // FOOD
  return C;
}

// the words of the fair: [Dutch, Chinese]
export const TEXTS = {
  'area.fair': ['The Fair', '游乐园'], 'fair.in': ['Get on', '坐上去'], 'fair.out': ['Get off', '下来'], 'fair.sit': ['Hop on', '坐上去'], 'fair.view': ['View', '换视角'], 'fair.far': ['Zoom out', '拉远看'], 'fair.close': ['Closer', '拉近看'], 'fair.myeyes': ['First person', '自己看'], 'fair.play': ['Play', '来玩'], 'fair.eat': ['Taste', '尝一口'], 'fair.stop': ['Quit', '不玩了'], 'fair.again': ['One more time', '再来一次'],
  'fair.wheel': ['Ferris wheel', '摩天轮'], 'fair.coaster': ['Roller coaster', '过山车'], 'fair.calm': ['Slow', '慢速'], 'fair.fast': ['Fast', '快速'], 'fair.carousel': ['Carousel', '旋转木马'], 'fair.swing': ['Swing ride', '飞椅'], 'fair.boats': ['Bumper boats', '碰碰船'], 'fair.ghost': ['Ghost train', '幽灵小火车'], 'fair.tower': ['Drop tower', '跳楼机'],
  'fair.rings': ['Ring toss', '套圈'], 'fair.lanterns': ['Lanterns', '点灯笼'], 'fair.fish': ['Paper fish', '捞纸鱼'], 'fair.noodles': ['Noodles', '面条'], 'fair.buns': ['Baozi', '包子'], 'fair.gifts': ['Hats and balloons', '帽子和气球'],
  'fair.boo': ['Boo!', '哇！'], 'fair.comes': ['Coming right up', '马上就来'], 'fair.won': ['For you!', '送给你！'], 'fair.nice': ['Nice!', '漂亮！'], 'fair.yum': ['Yummy!', '真好吃！'], 'fair.look': ['Look around with your thumb', '用拇指环顾四周'], 'fair.steer': ['Steer with your thumb', '用拇指控制方向'],
  'fair.t.rings': ['Tap when the ring is above a bottle', '圆环对准瓶子时点一下'], 'fair.t.lanterns': ['Tap when the flame touches a lantern', '火苗碰到灯笼时点一下'], 'fair.t.fish': ['Tap when a fish is near your net', '鱼靠近网时点一下'], 'fair.t.eat': ['Tap to eat', '点一下吃一口'],
  'fair.t.gifts': ['Tap for something else', '点一下换一个'], 'fair.try': ['Try on', '试一试'], 'fair.s.play': ['Want to play?', '来玩吗？'], 'fair.s.eat': ['Freshly made!', '刚做好的！'],
  'fair.balloon': ['A balloon', '气球'], 'fair.mill': ['A pinwheel', '小风车'], 'fair.hat': ['A party hat', '派对帽'],
};
