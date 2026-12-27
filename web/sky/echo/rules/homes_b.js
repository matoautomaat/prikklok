// ECHO ISLES: nine more homes of visitors, rows for HABITATS (what every field means: habitat.js). Their pictures: echo/habitat/<id>.js.
// Each one asks something else, in its own land. Whoever comes back later gets the short part again (again), a little different.
const HALL = [[13, -47.7], [13.1, -49.4], [13.2, -51.1]], ISLET = [13.4, -53.6]; // Kwaki: three leaves on the pond, and the islet
const LOGS = [{ at: [64.2, -49.9], note: 0, on: 'pp' }, { at: [66.4, -50.6], note: 3, on: 'pp' }, { at: [68.5, -48.8], note: 6, on: 'pp' }]; // Trommo
const CHIMES = [[-76.9, -6], [-75.3, -6], [-73.7, -6]], BOWLS = [[22.4, 28.5], [25, 27], [27.6, 28.5]], PERCH = [[-46, -4.8], [-44.2, -8.6], [-39.8, -8.8], [-37.9, -5]];
const chimes = order => ({ kind: 'light', spots: CHIMES.map((at, i) => ({ at, note: [0, 4, 7][i], on: 'bl' })), order, r: 1.8, label: ['Make it ring', '拨响'] });
const bowls = order => ({ kind: 'light', spots: BOWLS.map((at, i) => ({ at, note: [2, 0, 5][i], on: 'gz' })), order, r: 1.9, label: ['Touch the water', '轻点水面'] });
const perches = order => ({ kind: 'light', spots: PERCH.map((at, i) => ({ at, note: i * 2, on: 'fl' })), order, look: true, r: 1.9, label: ['Look here', '看看这里'] });
const twigs = { kind: 'place', any: true, things: [{ at: [38.3, 1.9] }, { at: [40.2, 0.8] }, { at: [42.1, 1.6] }], holes: [{ at: [37.2, 5], takes: 0, y: 0.34 }, { at: [40, 6], takes: 1, y: 0.34 }, { at: [42.8, 5], takes: 2, y: 0.34 }], r: 1.7 };
const lamps = from => ({ kind: 'turn', parts: [{ at: [-20.4, -75.6], n: 4, from: from[0], goal: 0 }, { at: [-24, -77.4], n: 4, from: from[1], goal: 0 }, { at: [-20.7, -79.6], n: 4, from: from[2], goal: 0 }], r: 1.9, label: ['Turn the light', '转动灯光'], sound: { name: 'tap', done: 'find' } });

export const HOMES_B = [
  // ---------------------------------------------------------------------------------------------- the grass of the haunted house, by the glow
  {
    id: 'lumi', land: 'haunt', area: 'haunt', at: [35, 9.5], r: 10, wait: [32.2, 10.6], print: { kind: 'paw', color: '#8fe6c8', size: 0.2 }, call: { name: 'note', n: 9, on: 'bl', vol: 0.4 },
    name: ['The Burrow of Light', '微光小窝'],
    find: ['Glowing paw prints lead to the quiet grass east of the old house.', '老宅东边安静的草地上，有一串发光的小脚印。'],
    line: ['You stood very still, and together you found the light back to her burrow.', '你静静站着，然后陪它顺着微光找到了小窝。'],
    steps: [
      { kind: 'follow', marks: [[2.6, 17], [11, 17.6], [20, 16.4], [28.2, 12.8]], r: 2.5, say: null },
      { kind: 'still', at: [30, 12.4], r: 2.4, s: 3, say: ['Her ears go up. Stand very still for a moment.', '它竖起了耳朵，先静静站一会儿。'] },
      { kind: 'route', points: [[32.4, 7.2], [35.6, 5], [38.8, 6.6], [39.4, 10]], order: true, r: 1.6, stand: [38.4, 12.2], keeps: 'den', say: ['A light goes on in the grass. Walk to it.', '草丛里亮起了一点光，走过去看看。'] },
    ],
    again: [[{ kind: 'still', at: [30, 12.4], r: 2.4, s: 3, say: null }], [{ kind: 'route', points: [[39.4, 10], [38.8, 6.6], [35.6, 5]], order: true, r: 1.6, stand: [36.2, 9.8], say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the mountain, three bowls full of night
  {
    id: 'inkra', land: 'peak', area: 'peak', at: [25, 30.5], r: 10, wait: [25, 29.9], print: { kind: 'light', color: '#7f86ff', size: 0.3 }, call: { name: 'note', n: -5, on: 'gz', vol: 0.5 },
    name: ['The Star Bowls', '星星水碗'],
    find: ['Dark, shiny drops of ink lead east from the path on the mountain.', '山上有一串闪光的墨点，从小路一直向东。'],
    line: ['You caught the starlight in three bowls of water. Now a constellation always stands above them.', '你把星光引进三碗水里，从此上方一直有星座。'],
    steps: [
      { kind: 'follow', marks: [[11.6, 36.6], [15.6, 35], [20.6, 32.6]], r: 2.5, say: null },
      { kind: 'turn', parts: [{ at: [21.2, 31], n: 4, from: 2, goal: 0 }], r: 1.9, keeps: 'light', label: ['Turn the mirror', '转动镜子'], sound: { name: 'tap', done: 'find' }, say: ['The bowls are dark. The mirror looks the wrong way.', '水碗暗暗的，镜子朝错了方向。'] },
      { ...bowls([1, 0, 2]), keeps: 'stars', say: ['One star, two stars, three stars. She points them out.', '一颗星，两颗星，三颗星。它正指给你看。'] },
    ],
    again: [[{ ...bowls([2, 0, 1]), say: null }], [{ ...bowls([0, 2, 1]), say: null }], [{ ...bowls([1, 2, 0]), say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the pond behind the sky castle
  {
    id: 'kwaki', land: 'castle', area: 'castle', at: [12.6, -46.2], r: 10.5, wait: [13.4, -53.3], isle: true, print: { kind: 'leaf', color: '#5fae62', size: 0.27 }, call: { name: 'note', n: 2, on: 'fl', vol: 0.5 }, face: 0,
    name: ['The Leaf Bridge', '荷叶桥'],
    find: ['Wet little leaves lie in a row to the pond behind the sky castle.', '湿湿的叶子排成一串，通向天空城堡后面的池塘。'],
    line: ['You put the leaves straight and walked over the bridge to its little island.', '你把荷叶摆正，踩着叶桥走到了它的小岛。'],
    steps: [
      { kind: 'follow', marks: [[1.6, -47.6], [6, -45.2], [10, -44.3]], r: 2.4, say: null },
      { kind: 'turn', parts: HALL.map((at, i) => ({ at, n: 6, from: [4, 5, 4][i], goal: 0, high: -0.06 })), r: 1.9, keeps: 'bridge', label: ['Turn the leaf', '转动荷叶'], sound: { name: 'splash', done: 'splash' }, say: ['It does not like wet paws. The leaves lie crooked.', '它不喜欢弄湿脚，可是荷叶都歪着。'] },
      { kind: 'route', points: [...HALL, [13.3, -52.6]], order: true, r: 1.2, say: ['The bridge is ready. Come on.', '桥搭好了，过来吧。'] },
    ],
    again: [[{ kind: 'route', points: [...HALL, [13.3, -52.6]], order: true, r: 1.2, say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the grove, where the wind goes through the trees
  {
    id: 'zegella', land: 'isles', area: 'grove', at: [-75.4, -3.6], y: -2.4, r: 8, wait: [-75.2, -4], print: { kind: 'stamp', color: '#c8402f', size: 0.2 }, call: { name: 'note', n: 4, on: 'bl', vol: 0.45 },
    name: ['The Shell Wind Chime', '贝壳风铃'],
    find: ['Little red stamps show in the grass of the forest in the west.', '西边树林的草地上，印着一个个小红章。'],
    line: ['You hung the shell bells in the wind. They still ring every day.', '你把贝壳铃挂在风里，它们每天都在响。'],
    steps: [
      { kind: 'follow', marks: [[-64.6, -1.6], [-68.6, -0.4], [-72.2, -1.6]], r: 2.5, say: null },
      { kind: 'place', things: [{ at: [-78, -2.9] }, { at: [-76.3, -0.9] }, { at: [-72.8, -3.4] }], holes: [{ at: CHIMES[0], takes: 1, y: -1.35 }, { at: CHIMES[1], takes: 2, y: -1.15 }, { at: CHIMES[2], takes: 0, y: -0.95 }], r: 1.8, keeps: 'chimes', say: ['The bells have fallen. Big, medium, small: every hook has its own size.', '铃铛掉下来了。大、中、小，每个挂钩都有自己的尺寸。'] },
      { ...chimes([0, 1, 2]), keeps: 'wind', say: ['See where the wind comes from and ring them in that order.', '看看风从哪边来，按顺序让它们响起来。'] },
    ],
    again: [[{ ...chimes([2, 1, 0]), say: null }], [{ ...chimes([0, 1, 2]), say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the meadow, a small pond with a shady side
  {
    id: 'lotil', land: 'isles', area: 'meadow', at: [-25.5, -20.6], r: 9, wait: [-22, -16.2], print: { kind: 'leaf', color: '#ff9fc4', size: 0.25 }, call: { name: 'note', n: 7, on: 'pp', vol: 0.5 }, tap: 'call',
    name: ['The Sunny Pond', '晒太阳的池塘'],
    find: ['Pink petals lie in the grass, from the path north of the camp to the west.', '营地北边的小路旁，粉色花瓣一路向西。'],
    line: ['You brought a bud to the sunny water. Now a big lotus blooms there.', '你把花苞带到有阳光的水面，现在那里开着一朵大莲花。'],
    bare: [[-25.5, -20.6, 3.3]],
    steps: [
      { kind: 'follow', marks: [[-2.4, -19], [-9.5, -18], [-16, -17.4], [-20.6, -16.8]], r: 2.5, say: null },
      { kind: 'light', spots: [{ at: [-27.2, -17.6], note: 0, on: 'pp' }, { at: [-28.6, -19], note: 2, on: 'pp' }, { at: [-29, -21], note: 4, on: 'pp' }], order: null, r: 1.8, label: ['Bend aside', '拨开'], say: ['The bud is stuck in the reeds, in the shade.', '花苞卡在芦苇里，晒不到太阳。'] },
      { kind: 'route', points: [[-28.6, -23.6], [-25.6, -24.9], [-22.4, -23.6], [-21.2, -20.8]], order: true, r: 1.5, stand: [-20.8, -18.2], keeps: 'bloom', say: ['Walk slowly around the pond. The bud drifts along with you.', '慢慢绕着池塘走，花苞会跟着你漂。'] },
    ],
    again: [[{ kind: 'route', points: [[-21.2, -20.8], [-22.4, -23.6], [-25.6, -24.9]], order: true, r: 1.5, stand: [-24.6, -16.4], say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the theme park, in the grass behind the rides
  {
    id: 'snippo', land: 'fair', area: 'fair', at: [40, 3], r: 9, wait: [36.6, 2.9], print: { kind: 'paw', color: '#d9532f', size: 0.22 }, call: { name: 'note', n: 6, on: 'gz', vol: 0.45 },
    name: ['The Warm Stones', '暖石小路'],
    find: ['In the fairground, red paw prints lead from the path in the east into the grass.', '游乐园东边的小路旁，红色小脚印走进了草地。'],
    line: ['You cleared the twigs away. Now a light burns between her two warm stones.', '你收拾好了小树枝，两块暖石之间亮起了灯。'],
    steps: [
      { kind: 'follow', marks: [[28.4, 13.2], [33.6, 11.4], [38, 8.6]], r: 2.4, say: null },
      { ...twigs, keeps: 'warm', say: ['Loose twigs lie in the way. In the bowls they get warm.', '小树枝挡住了路，放进碗里就会暖起来。'] },
      { kind: 'route', points: [[38.3, 1.9], [40.2, 0.8], [42.1, 1.6]], order: true, r: 1.4, stand: [43.4, 2.8], keeps: 'path', say: ['The way is clear. Walk with her to the other stone.', '路通了，一起走到另一块石头那边吧。'] },
    ],
    again: [[{ kind: 'route', points: [[42.1, 1.6], [40.2, 0.8], [38.3, 1.9]], order: true, r: 1.4, stand: [36.6, 2.9], say: null }], [{ ...twigs, say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the cliffs, three hollow logs
  {
    id: 'trommo', land: 'isles', area: 'crags', at: [66.4, -48], y: 9, r: 7, wait: [66.3, -48.2], print: { kind: 'hoof', color: '#6a5a8c', size: 0.3 }, call: { name: 'tap', vol: 0.9, pitch: 0.5 }, tap: 'attack',
    name: ['The Hollow Trunks', '空心木鼓'],
    find: ['Deep round steps lead along the road up to the green rocks in the east.', '通往东边绿色山崖的路旁，有一串圆圆的深脚印。'],
    line: ['You tapped its rhythm on three hollow trunks. Its big drum still stands there.', '你在三根空心木上敲出了它的节奏，它的大鼓还在那里。'],
    steps: [
      { kind: 'follow', marks: [[64.2, -36.6], [65, -40.6], [66, -44.6]], r: 2.4, say: null },
      { kind: 'repeat', spots: LOGS, tune: [0, 2], r: 1.7, keeps: 'moss', say: ['It taps on two trunks. Do the same, as slowly as you like.', '它敲了两根木头。跟着敲，多慢都可以。'] },
      { kind: 'repeat', spots: LOGS, tune: [0, 1, 2, 1], r: 1.7, keeps: 'drum', say: ['Now a longer piece.', '再来一段长一点的。'] },
    ],
    again: [[{ kind: 'repeat', spots: LOGS, tune: [1, 0, 2], r: 1.7, say: null }], [{ kind: 'repeat', spots: LOGS, tune: [2, 1, 0, 0], r: 1.7, say: null }], [{ kind: 'repeat', spots: LOGS, tune: [0, 0, 2, 1], r: 1.7, say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the old trees on the other side of the haunted house
  {
    id: 'oeli', land: 'haunt', area: 'haunt', at: [-42, -5.6], r: 9.5, wait: [-42, -5], print: { kind: 'bird', color: '#cfd8ff', size: 0.24 }, call: { name: 'note', n: -2, on: 'fl', vol: 0.55 },
    name: ['The Quiet Branch', '安静的枝头'],
    find: ['Bird prints lead from the path to the old tree stumps west of the house.', '一串鸟爪印从小路通向老宅西边的旧树桩。'],
    line: ['You looked where she looked, and so you found the quietest branch for her nest.', '你顺着它的目光看去，找到了最安静的枝头来做窝。'],
    steps: [
      { kind: 'follow', marks: [[-9.4, 3.2], [-18, 2], [-27, 0], [-36.4, -1.8]], r: 2.5, say: null },
      { ...perches([2, 0, 3]), say: ['She says nothing. Watch which branch she turns her head to.', '它不出声。看看它的头转向哪根树枝。'] },
      { kind: 'place', any: true, things: [{ at: [-46.6, -1.6] }, { at: [-38.8, -1.4] }], holes: [{ at: [-42.8, -10], takes: 0, y: 0.5 }, { at: [-41.2, -10], takes: 1, y: 0.5 }], r: 1.8, keeps: 'nest', say: ['It is quiet there. Now two soft feathers for the nest.', '那里很安静。再放两根软软的羽毛就好了。'] },
    ],
    again: [[{ ...perches([1, 3]), say: null }], [{ ...perches([3, 0, 1]), say: null }], [{ ...perches([0, 2]), say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- high at the waterfalls
  {
    id: 'lampio', land: 'isles', area: 'falls', at: [-22.2, -78.4], y: 5.2, r: 8, wait: [-22.2, -78.6], print: { kind: 'light', color: '#ffc56b', size: 0.32 }, call: { name: 'note', n: 5, on: 'bl', vol: 0.45 }, tap: 'call',
    name: ['The Little Lamp House', '灯火小屋'],
    find: ['Little lights float high by the waterfalls, west from the end of the road.', '瀑布高处，小路尽头往西，地上有点点灯光。'],
    line: ['You turned the floating lamps toward home. Their light still shows the way.', '你把漂浮的灯转向家的方向，灯光至今还指着路。'],
    steps: [
      { kind: 'follow', marks: [[-12.6, -77.4], [-15.4, -78.2], [-18.6, -77.6]], r: 2.4, say: null },
      { ...lamps([3, 2, 1]), keeps: 'lane', say: ['Every lamp shines another way. Let them point to each other, all the way to the little house.', '每盏灯都照着别处。让它们一盏接一盏，一直照到小屋。'] },
      { kind: 'light', spots: [{ at: [-24.6, -80.9], note: 2, on: 'bl' }, { at: [-22.7, -81.6], note: 6, on: 'bl' }], order: null, r: 1.8, label: ['Light it', '点亮'], keeps: 'home', say: ['Two more little lamps by the door.', '门口还有两盏小灯。'] },
    ],
    again: [[{ ...lamps([3, 0, 2]), say: null }], [{ ...lamps([0, 3, 2]), say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- Ebbstone Coast, the Rime Flats in the north
  {
    id: 'sleet', land: 'skerry', area: 'rime', at: [28, -232], r: 9, wait: [29.4, -231.6], print: { kind: 'bird', color: '#e3f4ff', size: 0.3 }, call: { name: 'note', n: 7, on: 'fl', vol: 0.45 },
    name: ['The Ring of Reeds', '芦苇圈'],
    find: ['Long thin bird prints cross the frozen flats in the north of Ebbstone Coast.', '退潮石岸北边的冰滩上，有一串细长的鸟爪印。'],
    line: ['You closed the ring of reeds and stood as still as a crane. Then it came to stand next to you.', '你补好了芦苇圈，像鹤一样静静站着，它就走过来站在你身旁。'],
    steps: [
      { kind: 'follow', marks: [[12.6, -235], [17, -233.1], [21.2, -231.8], [24.8, -231]], r: 2.5, say: null },
      { kind: 'place', any: true, things: [{ at: [24.4, -228.4] }, { at: [32, -227.2] }], holes: [{ at: [27.2, -234.6], takes: 0, y: 0.12 }, { at: [30.6, -234.6], takes: 1, y: 0.12 }], r: 1.8, keeps: 'ring', say: ['The wind blew two bundles of reeds away. The ring is open.', '风吹走了两捆芦苇，圈缺了口。'] },
      { kind: 'still', at: [27.6, -230.6], r: 1.8, s: 4, say: ['It stands like a reed and looks at you. Stand still too.', '它单脚站着看你。你也静静站一会儿。'] },
    ],
    again: [[{ kind: 'still', at: [27.6, -230.6], r: 1.8, s: 4, say: null }]],
  },
];
