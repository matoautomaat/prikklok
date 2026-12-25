// ECHO ISLES: nine homes of visitors, rows for HABITATS (what every field means: habitat.js; the pictures: ../habitat/<id>.js).
// Each one: tracks from the road, something to mend or to answer, and something that stays. At a later visit only the small part comes back:
// what you repaired is never broken again.
const two = (a, b) => [{ at: a, note: 0 }, { at: b, note: 4 }];

const HOPS = [[16.3, 4.7], [17.5, 5.1], [19.6, 6.2], [20.7, 6.8], [20.3, 9.1]], DRUMS = two([18.0, 9.2], [15.7, 8.5]);
const WICKS = [{ at: [26.5, 36.1] }, { at: [29.5, 37.6] }, { at: [32.1, 35.7] }];
const CUPS = [{ at: [13.4, 25.7], takes: 1, up: 0.3 }, { at: [19.6, 25.7], takes: 0, up: 0.3 }], TEA = [{ at: [18.6, 28.9] }, { at: [13.6, 22.6] }];
const VANES = (a, b) => [{ at: [42.4, 9.4], n: 4, from: a, goal: 0 }, { at: [47.4, 8.2], n: 4, from: b, goal: 0 }], DANCE = [[48.4, 11.2], [45.2, 5.6], [41.4, 6.4], [40.4, 11.4]];
const STALKS = [{ at: [-61.5, 3.4], note: 0 }, { at: [-63.3, 5.1], note: 2 }, { at: [-64.3, 2.9], note: 4 }];
const FLAGS = [{ at: [31.6, -70.4] }, { at: [36.7, -70.2] }, { at: [35.6, -73.4] }];
const PODS = [{ at: [1.5, -65.3], note: 0, on: 'bl' }, { at: [4.2, -66.8], note: 2, on: 'bl' }, { at: [6.9, -65.3], note: 4, on: 'bl' }];
const EMBERS = [{ at: [15.3, -18.6] }, { at: [20.4, -18.6] }];
const ROCKS = (a, b, c) => [{ at: [-17.7, 34.7], n: 4, from: a, goal: 0 }, { at: [-15.1, 33.7], n: 4, from: b, goal: 0 }, { at: [-12.5, 34.7], n: 4, from: c, goal: 0 }];
const KNOCK = { name: 'slide', done: 'land_stone' }, WIND = { name: 'fold', done: 'wings' };

export const HOMES_A = [
  {
    id: 'bambas', land: 'isles', area: 'meadow', at: [19, 6], r: 7, wait: [15.2, 6.4], bare: [[16.6, 5], [18.2, 5.8], [19.8, 6.6], [20.6, 7.9], [18.6, 7], [22.4, 6, 0.4], [23.2, 5.4, 0.4], [24, 4.9, 0.4]].map(([x, z, r = 1.35]) => [x, z, r]), tap: 'attack',
    name: ['The Hopping Grove', '跳跳竹林'],
    find: ['Close to the camp, paw prints lead down to the stream in the east.', '营地旁的脚印往下走，一直通到东边的小溪。'],
    line: ['You hopped after it over the stones, short and long. Now bamboo grows by the stream again.', '你学着它在石头上一小步一大步地跳。溪边又长出了竹子。'],
    print: { kind: 'paw', color: '#3d5a2a', size: 0.26 }, call: { name: 'note', n: 0, on: 'pp', vol: 0.7 },
    steps: [
      { kind: 'follow', marks: [[8.2, 3.6], [11, -0.8], [15.4, -1.4], [17.2, 2.4]], r: 2.2, say: null },
      { kind: 'route', points: HOPS, order: true, show: true, beats: [0, 0, 1, 0, 1], r: 0.75, keeps: 'water', say: ['It hops short, short, long. Walk over the same stones.', '它一小步，一小步，再一大步。踩着同样的石头走走看。'] },
      { kind: 'repeat', spots: DRUMS, tune: [0, 0, 1], r: 1.6, keeps: 'bamboo', say: ['Now on the drums: tap the same beat.', '现在轮到竹鼓了，敲出同样的节拍。'] },
    ],
    again: [
      [{ kind: 'route', points: [...HOPS].reverse(), order: true, show: true, beats: [0, 1, 0, 1, 0], r: 0.75, say: null }, { kind: 'repeat', spots: DRUMS, tune: [1, 0], r: 1.6, say: null }],
      [{ kind: 'repeat', spots: DRUMS, tune: [0, 1, 0, 1], r: 1.6, say: null }],
      [{ kind: 'route', points: HOPS, order: true, show: true, beats: [0, 0, 1, 0, 1], r: 0.75, say: null }, { kind: 'repeat', spots: DRUMS, tune: [1, 1, 0], r: 1.6, say: null }],
    ],
  },
  {
    id: 'vonkel', land: 'isles', area: 'meadow', at: [29, 34.6], r: 7, wait: [29.3, 33.2], bare: [[29.3, 35.3, 1.2]], tap: 'call',
    name: ['The Path of Little Lights', '点灯小路'],
    find: ['Along the road to the fire hills, little sparks glow in the grass.', '去火山丘的路边，草丛里有小火星在发亮。'],
    line: ['You lit the lanterns in the order of its tail. Its nest is warm again.', '你照着它尾巴指的顺序点亮了灯。它的小窝又暖和了。'],
    print: { kind: 'light', color: '#ffb347', size: 0.24 }, call: { name: 'note', n: 2, on: 'gz', vol: 0.6 },
    steps: [
      { kind: 'follow', marks: [[17.8, 25], [21.4, 28], [25.6, 31.6]], r: 2.3, say: null },
      { kind: 'light', spots: WICKS, order: [1, 0, 2], look: true, r: 1.7, keeps: 'lamps', say: ['The lanterns are out. See where its tail points.', '灯都灭了。看看它的尾巴指向哪一盏。'] },
      { kind: 'still', at: [29.3, 35.3], r: 1.5, s: 3, stand: [30.9, 33.6], keeps: 'nest', say: ['Stay still by the nest for a moment. Then the sparks dare to come closer.', '在小窝旁安静地站一会儿，火星就敢靠过来了。'] },
    ],
    again: [
      [{ kind: 'light', spots: WICKS, order: [2, 0, 1], look: true, r: 1.7, say: null }],
      [{ kind: 'light', spots: WICKS, order: [0, 2, 1], look: true, r: 1.7, say: null }],
      [{ kind: 'light', spots: WICKS, order: [1, 2, 0], look: true, r: 1.7, say: null }],
    ],
  },
  {
    id: 'theepo', land: 'castle', area: 'castle', at: [16.5, 25.8], r: 8, wait: [16.5, 27.2], bare: [[16.5, 24.1, 1.1], [16.5, 27.6, 1.3]], tap: 'call',
    name: ['The Little Tea Garden', '小茶园'],
    find: ['In the castle village a trail of copper paw prints leads from the road to the grass.', '城堡村里，一串铜色的小脚印从路上走进草地。'],
    line: ['You let the spring water run into two little bowls and put tea in them. It whistled for joy.', '你把泉水引进两只小茶杯，再放上茶叶。它高兴得吹起了哨。'],
    print: { kind: 'bird', color: '#8a4a22', size: 0.26 }, call: { name: 'note', n: 4, on: 'fl', vol: 0.55 },
    steps: [
      { kind: 'follow', marks: [[3.4, 38.6], [8, 34], [12.2, 29.9]], r: 2.3, say: null },
      { kind: 'turn', parts: [{ at: [14.7, 24.4], n: 4, from: 1, goal: 0 }, { at: [18.3, 24.4], n: 4, from: 3, goal: 0 }], r: 1.8, keeps: 'water', sound: { name: 'tap', done: 'splash' }, say: ['The bowls are empty. Turn the bamboo gutters to the water.', '茶杯是空的。把竹水槽转向泉水吧。'] },
      { kind: 'place', things: TEA, holes: CUPS, r: 1.7, keeps: 'tea', say: ['Now it needs tea. Every leaf fits the bowl of its color.', '还差茶叶。每片叶子配同样颜色的杯子。'] },
    ],
    again: [
      [{ kind: 'place', things: TEA, holes: CUPS, r: 1.7, say: ['The tea is gone. It would love another one.', '茶喝完了，它还想再来一杯。'] }],
      [{ kind: 'place', things: TEA, holes: CUPS, r: 1.7, say: null }, { kind: 'still', at: [16.5, 28.4], r: 1.5, s: 3, say: ['Wait together until the tea is ready.', '一起等一会儿，茶马上就好。'] }],
    ],
  },
  {
    id: 'zijdra', land: 'castle', area: 'castle', at: [44.6, 9], r: 8, wait: [44.8, 9.8], bare: [[44.8, 9.8, 2.2]], tap: 'happy',
    name: ['The Silken Wind Place', '绸带风台'],
    find: ['On the east edge of the castle island a long silk ribbon blows in the wind.', '城堡岛东边，有一条长长的绸带在风里飘。'],
    line: ['You set the wind vanes right and walked with the wind. Now all ribbons dance the same way.', '你把风向标转正，又顺着风走了一圈。现在所有绸带都朝同一个方向飘舞。'],
    print: { kind: 'leaf', color: '#e58fae', size: 0.24 }, call: { name: 'note', n: 4, on: 'st', vol: 0.5 },
    steps: [
      { kind: 'follow', marks: [[32.6, 23.4], [37, 18.6], [40.8, 14.2]], r: 2.4, say: null },
      { kind: 'turn', parts: VANES(3, 2), r: 1.9, keeps: 'wind', sound: WIND, say: ['Turn the two wind vanes the same way as the big ribbon.', '把两个风向标转到和大绸带一样的方向。'] },
      { kind: 'route', points: DANCE, order: true, r: 1.2, keeps: 'dance', say: ['Float along with her, from ribbon to ribbon.', '跟着它，从一条绸带走到下一条。'] },
    ],
    again: [
      [{ kind: 'turn', parts: VANES(1, 3), r: 1.9, sound: WIND, say: ['The wind has turned. Help her a little.', '风向变了，帮帮它吧。'] }],
      [{ kind: 'turn', parts: VANES(2, 1), r: 1.9, sound: WIND, say: null }, { kind: 'route', points: [...DANCE].reverse(), order: true, r: 1.2, say: null }],
      [{ kind: 'route', points: DANCE, order: true, r: 1.2, say: null }],
    ],
  },
  {
    id: 'mosso', land: 'isles', area: 'grove', at: [-63, 4], r: 6, wait: [-63, 7.1], bare: [[-63, 7.1, 0.9]], tap: 'attack',
    name: ['The Mossy Sleeping Hollow', '苔藓小窝'],
    find: ['In the old forest a wide mossy trail leads to a place full of mushrooms.', '老树林里，一串宽宽的苔藓脚印通向一片蘑菇。'],
    line: ['You put the caps back on their mushrooms and stood still for a while. It sleeps very well there.', '你把蘑菇帽放回原处，又安静地陪了一会儿。它睡得可香了。'],
    print: { kind: 'paw', color: '#4c6b2c', size: 0.36 }, call: { name: 'note', n: -5, on: 'bs', vol: 0.7 },
    steps: [
      { kind: 'follow', marks: [[-47.4, 11.4], [-53, 8.8], [-59.2, 6]], r: 2.2, say: null },
      { kind: 'place', things: [{ at: [-60.7, 6.9] }, { at: [-66.2, 5.4] }, { at: [-65.3, 0.9] }], holes: STALKS.map((q, i) => ({ at: q.at, takes: [1, 2, 0][i], up: [0.62, 0.8, 0.5][i] })), r: 1.5, keeps: 'caps', say: ['The caps blew off the mushrooms. Look at the color of the stem.', '蘑菇帽被风吹掉了。看看菌柄的颜色。'] },
      { kind: 'still', at: [-62.9, 3.8], r: 1.4, s: 4, keeps: 'moss', say: ['It yawns. Stand very still in the shade.', '它打了个哈欠。在树荫下安静地站一会儿吧。'] },
    ],
    again: [
      [{ kind: 'repeat', spots: STALKS, tune: [0, 1, 2], r: 1.5, say: ['It drums on the mushrooms. Join in.', '它在敲蘑菇玩，跟着一起敲吧。'] }],
      [{ kind: 'repeat', spots: STALKS, tune: [2, 0, 2], r: 1.5, say: null }],
      [{ kind: 'repeat', spots: STALKS, tune: [1, 0, 2, 1], r: 1.5, say: null }],
    ],
  },
  {
    id: 'vliero', land: 'isles', area: 'crags', at: [34, -71], y: 15, r: 5.5, wait: [34, -70.4], bare: [[34, -70.4, 0.6]], tap: 'call',
    name: ['The Kite Nest', '风筝鸟巢'],
    find: ['High on the wind rocks, bird tracks lead to a broken perch.', '高高的风岩上，一串鸟爪印通向一根断掉的栖木。'],
    line: ['You made its perch and followed its wings. Now it sees from far away where it can land.', '你修好了栖木，又跟着它翅膀的方向走。现在它老远就知道该在哪里降落。'],
    print: { kind: 'bird', color: '#33507a', size: 0.28 }, call: { name: 'note', n: 7, on: 'fl', vol: 0.5 },
    steps: [
      { kind: 'follow', marks: [[44, -59.9], [40.2, -64.1], [36.2, -68.4]], r: 2, say: null },
      { kind: 'place', things: [{ at: [37, -72] }, { at: [32.4, -68.4] }], holes: [{ at: [32.2, -72.8], takes: 0, up: 1.06 }, { at: [33.9, -73.1], takes: 1, up: 1.06 }], r: 1.6, keeps: 'perch', say: ['Its perch is broken. The branches are still here.', '它的栖木断了，树枝还在附近。'] },
      { kind: 'light', spots: FLAGS, order: [1, 0, 2], look: true, r: 1.6, label: ['Raise the flag', '升起小旗'], keeps: 'flags', say: ['Its wing points. Raise the flag there.', '它的翅膀指向一边，去把那里的小旗升起来。'] },
    ],
    again: [
      [{ kind: 'light', spots: FLAGS, order: [2, 1, 0], look: true, r: 1.6, label: ['Raise the flag', '升起小旗'], say: null }],
      [{ kind: 'light', spots: FLAGS, order: [0, 2, 1], look: true, r: 1.6, label: ['Raise the flag', '升起小旗'], say: null }],
    ],
  },
  {
    id: 'tingel', land: 'isles', area: 'falls', at: [4, -64], r: 7, wait: [4.2, -63.6], bare: [[4.2, -63.5, 1.35]], tap: 'attack',
    name: ['The Bellflowers', '铃铛花丛'],
    find: ['By the waterfalls you hear little bells. A hoof trail leads from the road to the sound.', '瀑布边传来铃声，一串蹄印从路上通向那里。'],
    line: ['You hung the fallen bell back up and played its tune. The flowers have sung along ever since.', '你把掉下的铃铛挂回去，又奏出它的小曲。从那以后花儿也跟着唱。'],
    print: { kind: 'hoof', color: '#5b4a86', size: 0.24 }, call: { name: 'note', n: 4, on: 'bl', vol: 0.6 },
    steps: [
      { kind: 'follow', marks: [[1.1, -46], [1.3, -51.4], [1.7, -57], [2.4, -60.8]], r: 2.2, say: null },
      { kind: 'place', things: [{ at: [7.7, -61.6] }], holes: [{ at: PODS[2].at, takes: 0, up: 1.55 }], r: 1.7, keeps: 'pod', say: ['A bell fell off its stem.', '有一个铃铛从花茎上掉下来了。'] },
      { kind: 'repeat', spots: PODS, tune: [0, 2, 1], r: 1.7, keeps: 'bloom', say: ['Small, big or long: every bell sounds different. Play its tune.', '小的、大的、长的，每个铃铛声音都不一样。跟着它敲吧。'] },
    ],
    again: [
      [{ kind: 'repeat', spots: PODS, tune: [1, 0, 2], r: 1.7, say: null }],
      [{ kind: 'repeat', spots: PODS, tune: [2, 2, 0, 1], r: 1.7, say: null }],
      [{ kind: 'repeat', spots: PODS, tune: [0, 1, 2, 1], r: 1.7, say: null }],
    ],
  },
  {
    id: 'dakko', land: 'isles', area: 'meadow', at: [18, -18], r: 7, wait: [17.9, -17.2], bare: [[17.9, -21.2, 2.2], [17.9, -18.8, 1.2]], tap: 'attack',
    name: ['The Scale Roof', '鳞瓦小屋'],
    find: ['On the shore northeast of the camp stands a little hut without a roof.', '营地东北边的溪岸上，有一间没了屋顶的小屋。'],
    line: ['You put the loose scales back on its roof. Now it stays dry when it rains.', '你把散落的鳞瓦放回屋顶。下雨时它再也不会淋湿了。'],
    print: { kind: 'claw', color: '#7a4634', size: 0.28 }, call: { name: 'note', n: -3, on: 'pp', vol: 0.7 },
    steps: [
      { kind: 'follow', marks: [[17.5, -7.6], [17.6, -11], [17.8, -14.4]], r: 2.2, say: null },
      { kind: 'place', things: [{ at: [21.4, -16.2] }, { at: [21.9, -20.6] }, { at: [14.2, -16.4] }], holes: [{ at: [16.2, -20.3], takes: 2, up: 1.12 }, { at: [17.9, -20.3], takes: 0, up: 1.12 }, { at: [19.6, -20.3], takes: 1, up: 1.12 }], r: 1.6, keeps: 'roof', say: ['Its roof lies along the shore. Put every scale in the row of its color.', '屋顶的鳞瓦散在溪边。把每一片放回同样颜色的那一排。'] },
      { kind: 'light', spots: EMBERS, order: null, r: 1.6, label: ['Warm up', '点暖石'], keeps: 'warm', say: ['Now some warmth. Rub the two fire stones warm.', '还缺一点温暖，把两块暖石搓热吧。'] },
    ],
    again: [
      [{ kind: 'light', spots: EMBERS, order: null, r: 1.6, label: ['Warm up', '点暖石'], say: ['The stones have cooled down.', '暖石又凉了。'] }],
      [{ kind: 'light', spots: EMBERS, order: null, r: 1.6, label: ['Warm up', '点暖石'], say: null }, { kind: 'still', at: [17.9, -18.6], r: 1.4, s: 3, stand: [17.9, -16.4], say: ['Come and sit with it for a while.', '一起待一会儿吧。'] }],
    ],
  },
  {
    id: 'geodor', land: 'peak', area: 'peak', at: [-15, 37], r: 8, wait: [-15.1, 38.6], bare: [[-15.1, 35.8, 1.4]], tap: 'attack',
    name: ['The Crystal Shelter', '水晶避风角'],
    find: ['At the foot of the giants\' mountain, hoof prints lead to three loose rocks.', '巨人山脚下，一串蹄印通向三块松动的岩石。'],
    line: ['You turned the rocks into a wall against the wind. Crystals now grow behind it.', '你把岩石转成了一道挡风的墙。墙后面长出了水晶。'],
    print: { kind: 'hoof', color: '#4a4f63', size: 0.27 }, call: { name: 'note', n: -1, on: 'bl', vol: 0.55 },
    steps: [
      { kind: 'follow', marks: [[-2.6, 49.8], [-7, 45.2], [-11.2, 41]], r: 2.4, say: null },
      { kind: 'turn', parts: ROCKS(1, 3, 2), r: 1.9, label: ['Push', '推一推'], keeps: 'wall', sound: KNOCK, say: ['The wind blows through the gaps. Push the hoof print on every rock toward you.', '风从缝里吹进来。把每块岩石上的蹄印推到面前。'] },
      { kind: 'still', at: [-15.1, 36], r: 1.6, s: 3, keeps: 'crystals', say: ['Out of the wind. Stand still and listen to the stones.', '这里没有风了。安静地站着，听听石头的声音。'] },
    ],
    again: [
      [{ kind: 'turn', parts: ROCKS(3, 2, 1), r: 1.9, label: ['Push', '推一推'], sound: KNOCK, say: ['The storm moved the rocks again.', '暴风又把岩石吹歪了。'] }],
      [{ kind: 'turn', parts: ROCKS(2, 1, 3), r: 1.9, label: ['Push', '推一推'], sound: KNOCK, say: null }],
    ],
  },
];
