// WOLKENTUIN, the lands: Coral Beach, the bay south-west of the wharf of Ebbstone Coast. The plan and what you stand on; echo/beach/ brings it to life.
// x east, z south: the grass is at z 40, a boulevard of planks, twenty metres of white sand, and from shoreOf(x) on the sea, that gets deep and goes on to the sky.
// The land of places/skerry.js becomes a little longer here. Nothing that was there moves; every old id stays.
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server
const { PI, max, min } = Math;
export const SEA_Y = -.5, DEEP = -1.72, OUT = 17; // how high the sea lies, its flat bed, and how far out you can swim (metres from the shore)
export const BOX = { x0: -92, x1: -31, z0: 39, z1: 86 }; // the peaceful place: no wild animal comes in here
export const BLOBS = [[-60, 52, 28], [-42, 56, 19], [-79, 54, 18], [-60, 66, 22], [-44, 68, 16], [-76, 68, 16], [-80, 71, 15]];
export const WAY = [[-1, 40.4], [-9, 41.6], [-18, 41.8], [-28, 42], [-36, 43.2], [-41, 45]];
export const SIGN = { x: -3.6, z: 37.7, yaw: .75 }; // the board at the wharf
export const shoreOf = x => { const u = (x + 60) / 28; return 63 + 4 * u * u; }; // the line of the water: a bay
export const COURT = { x: -60, z: 52, hx: 7, hz: 3.6 }; // the net stands across it at x
export const CART = { x: -46, z: 45.6, yaw: .3 }, GRILL = { x: -72.5, z: 45.4, yaw: .25 }, STAGE = { x: -84, z: 49.5, yaw: PI / 2 - .25, y: .5 }, FIRE = { x: -76.5, z: 57.6 }, TOWER = { x: -51, z: 59, yaw: 0, y: 2.6 }, RACK = { x: -37.4, z: 51, yaw: -1.2 }, CASTLE = { x: -56.4, z: 60.4 };
export const FLOOR = { x: -78.4, z: 51.2, r: 4.2 }; // where people dance
export const BEDS = [[-46.4, 59.4, .1], [-44, 59.7, .06], [-39.6, 60, -.1], [-66.4, 59.2, 0], [-68.9, 59.3, .05]]; // x, z, yaw: the foot end looks at the sea
export const TOWELS = [[-55.2, 57.6, .15, 0], [-63.4, 58.7, -.12, 1], [-71.8, 60.2, .1, 2], [-34.8, 58.8, .12, 1], [-47.6, 54.4, .25, 0], [-42.6, 51.8, -.2, 3], [-70.2, 52.6, .1, 4], [-73.6, 60.9, -.1, 0], [-60.4, 58.9, .2, 2]];
export const PIER = { x: -81.4, hx: 1.1, ramp: 60.6, z0: 63, z1: 75, end: 1.7, y: .3 }; // from the sand over the water, a square with a roof at its end
export const STALLS = [[-56.2, 40.6, 0], [-77.4, 40.7, .1]], FENCES = [[-57.5, 46.1, -52.6, 46.1], [-68.4, 45.9, -63.8, 45.9]], RESCUE = [-48.6, 58.2, .5], BAR = { x: -48.9, z: 56, hx: .8, y: 2.14 }; // stalls and fences: [x, z, yaw], [x0, z0, x1, z1]
export const HAMMOCK = { x: -39.2, z: 55.6, yaw: .1, hx: 1.9 }, PALMS = [['tree_round', -37.3, 55.4], ['tree_round', -41.1, 55.8], ['tree_round', -88, 55], ['tree_round', -86.5, 44.5], ['tree_round', -35.5, 46.4], ['tree_round', -66.5, 42], ['tree_round', -53, 41.6]];
const smooth = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
// how much lower the ground lies than the grass: from the boulevard softly down to the water, and on down to the bed
export function bed(x, z) {
  if (z < 44 || x > -20 || x < -104) return 0; const d = z - shoreOf(x), side = smooth((x + 104) / 8) * smooth((-20 - x) / 5);
  return side * (d < 0 ? SEA_Y * 2 * smooth((d + 17) / 34) : SEA_Y + (DEEP - SEA_Y) * (2 * smooth(.5 + d / 28) - 1));
}
export function widen(blobs) { return [...blobs, ...BLOBS]; }
export const wet = (x, z) => z > 44 && x < -24 && z > shoreOf(x) - 6; // sea and wet sand: nothing grows here
export function dig(land) { const old = land.top; land.top = (x, z) => old(x, z) + bed(x, z); }

export function layBeach(K, C, at) {
  C.wet = wet; C.bay = (x, z) => z > 44 && x < -24 && z > shoreOf(x); // sea: what the map paints blue
  const none = { look: 'none' }, post = (x, z, r, h, name) => K.cyl(x, at(x, z) + h, z, r, { ...none, h: h + .4, name });
  C.shore.push({ x: 0, y: 0, z: 0, blobs: [[-60, 60, 20], [-44, 60, 16], [-78, 60, 16], [-60, 50, 9], [-46, 50, 8], [-74, 50, 8], [-84, 50, 7]] }); K.path(3, ...WAY); K.path(3, [-41, 45], [-50, 43.6], [-62, 43], [-74, 43.4], [-83, 45]);
  for (const [name, x, z] of PALMS) post(x, z, .3, 3, name === 'tree_round' ? 'palm' : name);
  for (const [x, z] of [[-34, 41.2], [-43.4, 42.2], [-57, 41], [-70.4, 41.4], [-81, 42.4]]) K.lantern(x, at(x, z), z, { yaw: 0, lit: true });
  for (const [q, hx, hz, h, name] of [[CART, 1.05, .55, 1.1, 'cart'], [GRILL, .95, .4, .95, 'grill']]) K.box(q.x, at(q.x, q.z) + h, q.z, hx, hz, { ...none, yaw: q.yaw, h: h + .3, name });
  for (const s of [-1, 1]) post(COURT.x, COURT.z + s * (COURT.hz + .5), .12, 2.5, 'net'); // the net itself lets you through: nobody gets stuck in it
  K.box(STAGE.x, STAGE.y, STAGE.z, 3, 1.9, { ...none, yaw: STAGE.yaw, h: STAGE.y + .6, name: 'stage' });
  // the pier: you walk to its end and jump in; under it you can swim
  { const P = PIER; Object.assign(K.ramp(P.x, (P.ramp + P.z0) / 2, P.hx, (P.z0 - P.ramp) / 2, at(P.x, P.ramp), P.y, { ...none, h: .3, name: 'pier' }), { ux: 0, uz: 1 }); K.box(P.x, P.y, (P.z0 + P.z1) / 2, P.hx, (P.z1 - P.z0) / 2, { ...none, h: .2, name: 'pier' }); K.box(P.x, P.y, P.z1 + P.end, P.end, P.end, { ...none, h: .2, name: 'pier' }); }
  for (const [x, z, yaw] of STALLS) K.box(x, at(x, z) + 1.1, z, 1.35, .75, { ...none, yaw, h: 1.4, name: 'stall' });
  for (const [x0, z0, x1, z1] of FENCES) K.box((x0 + x1) / 2, at((x0 + x1) / 2, z0) + .6, z0 - .2, (x1 - x0) / 2, .3, { ...none, h: .9, name: 'fence' });
  post(RESCUE[0], RESCUE[1], .3, 1.5, 'rescue'); for (const s of [-1, 1]) post(BAR.x + s * BAR.hx, BAR.z, .1, 2.1, 'bar');
  post(SIGN.x, SIGN.z, .12, 1.8, 'sign');
  // the tower: a floor on legs, and a broad stair behind it
  K.box(TOWER.x, TOWER.y + at(TOWER.x, TOWER.z), TOWER.z, 1.35, 1.35, { ...none, h: .3, name: 'tower' }); C.towerY = TOWER.y + at(TOWER.x, TOWER.z);
  Object.assign(K.ramp(TOWER.x, TOWER.z - 3.75, .7, 2.4, at(TOWER.x, TOWER.z - 6.15), C.towerY, { ...none, h: .3, name: 'stair' }), { ux: 0, uz: 1 }); // up to the south
}
export const BEACH_TEXTS = {
  'area.sk_beach': ['Coral Beach', '珊瑚海滩'], 'bc.sign': ['Coral Beach', '珊瑚海滩'],
  'bc.ice': ['Ice cream', '冰淇淋'], 'bc.ice1': ['Strawberry', '草莓'], 'bc.ice2': ['Mango', '芒果'], 'bc.ice3': ['Coconut', '椰子'], 'bc.stick': ['Take a skewer', '拿一串烤串'], 'bc.lie': ['Lie down', '躺下'], 'bc.up': ['Get up', '起来'],
  // the match over the net (echo/beach/volley_play.js)
  'vb.play': ['Play', '打球'], 'vb.how': ['Swipe when the ball is there: sideways aims, faster is harder', '球到了就滑动：左右定方向，越快越有力'], 'vb.full': ['All four places are taken', '四个位置都有人了'], 'vb.leave': ['Leave the court', '离开球场'], 'vb.look': ['Look back · tap to go on', '回放 · 点一下继续'], 'vb.again': ['Again', '再来一局'],
  'vb.dig': ['Dig', '垫球'], 'vb.set': ['Set', '传球'], 'vb.jump': ['Jump', '起跳'], 'vb.smash': ['Smash', '扣球'], 'vb.block': ['Block', '拦网'], 'vb.dive': ['Dive', '鱼跃'], 'vb.serve': ['Serve', '发球'],
  'vb.perfect': ['Perfect', '完美'], 'vb.good': ['Good', '不错'], 'vb.early': ['Early', '早了'], 'vb.late': ['Late', '晚了'], 'vb.miss': ['Missed', '没碰到'],
  'vb.p_us': ['Our point!', '我们得分！'], 'vb.p_them': ['Their point', '对方得分'], 'vb.p_smash': ['What a smash!', '漂亮的扣杀！'], 'vb.p_block': ['Blocked!', '拦住了！'], 'vb.p_long': ['{n} strokes!', '{n} 个回合！'], 'vb.out': ['Out!', '出界！'], 'vb.net': ['Into the net', '下网了'], 'vb.win': ['You win {a}–{b}!', '{a}–{b}，你们赢了！'], 'vb.lose': ['{b}–{a}. Well played!', '{b}–{a}，打得不错！'],
  'bc.dance': ['Dance along', '一起跳'], 'bc.hit': ['Hit!', '击球！'], 'bc.row': ['{n} in a row!', '连续 {n} 球！'], 'bc.court': ['The ball comes to you: tap when it is there', '球会飞向你，到了就点一下'], 'bc.back': ['Far enough! The waves bring you back.', '够远啦！海浪把你送回来。'],
  'bc.yum': ['Mmm!', '真好吃！'], 'bc.guard': ['Lifeguard', '救生员'], 'bc.talk': ['Talk', '聊聊'], 'bc.g1': ['The sea is warm today. Up to the buoys is fine!', '今天海水很暖，游到浮标那里没问题！'], 'bc.g2': ['Best view of the beach is up here.', '这里看海滩最美。'],
  'bc.m0': ['Hey! Enjoy the sun!', '嗨！好好晒太阳！'], 'bc.m1': ['Come and play with us!', '来跟我们一起打球吧！'], 'bc.m2': ['Hungry? The skewers are ready!', '饿了吗？烤串好啦！'], 'bc.m3': ['What a sunset, right?', '夕阳真美，对吧？'], 'bc.m4': ['Dance with us!', '一起跳舞吧！'],
};
