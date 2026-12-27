// WOLKENTUIN, The Hundred-Year Night: where everything stands in the haunted house, and what is said there. Only numbers and words (tests/sky/rose_house.test.mjs).
// Step 3: five small birthday candles on the ground floor. Each one wakes somebody, who goes to the long table. Then the one chair with no name on it.
// Step 6: you carry that chair out to the Uninvited. She sits, and The Last Guest begins (film 3).   The awake day: the waltz on the lawn, and Elowen.
// Small wrong things in step 3 that nobody ever explains there: the hats and their threads (hats.js), smiles that never stop, a head that wants to say no, the XIII on the clock.
import { LEVEL, TABLE } from '../../places/haunt.js';
const G = LEVEL.ground, { sin, cos, PI, hypot } = Math;
export const CANDLES = [ // who: which of the seven guests of the table wake up here (RU.GUESTS in ../haunt_rules.js)
  { id: 'hall', x: 3.6, y: G, z: -10.2, who: [0], say: 'wake_0' }, { id: 'dining', x: -6.2, y: G, z: -9.4, who: [1, 2], say: 'wake_1' }, { id: 'library', x: 9.2, y: G, z: -9.3, who: [3], say: 'wake_2' },
  { id: 'music', x: 8.2, y: G, z: -20.4, who: [4, 5], say: 'wake_3' }, { id: 'kitchen', x: -9.0, y: G, z: -19.0, who: [6], say: 'wake_4' },
];
export const ALL = (1 << CANDLES.length) - 1, burns = (lit, i) => !!(lit >> i & 1), count = lit => CANDLES.reduce((n, _, i) => n + (lit >> i & 1), 0);
export const CHAIR = { x: -6.3, y: G, z: -15.6, yaw: -PI / 2 }, BUTLER = { x: -7.4, y: G, z: -15.9, yaw: 0.9 }, CAKE = { x: TABLE.x + 0.58, y: TABLE.y + 0.01, z: TABLE.z };
export const NO = 0, NOT = 2.1, THIRTEEN = { x: -4.31, y: G + 2.13, z: -9.6 }; // who tries to shake her head and for how long; the hour that somebody sewed on the tall clock in the hall
export const LAWN = { x: -11, z: 8, r: 2.9 }, HER = { x: -11, z: 6.6, yaw: 0.5 }, ELOWEN = { x: -5.6, z: 7.4, yaw: 0.9 }; // the dance floor on the grass; where the Uninvited waits; where Elowen stands on the awake day
export const REACH = 2.1, GIVE = 2.6;
// ------------------------------------------------------------ the waltz: three beats to a bar, one turn of a couple in two bars, the round of the floor in twelve
export const BPM = 96, BAR = 180 / BPM, APART = 0.62;
export const COUPLES = [[0, 'butler'], [2, 5]], LAMPS = [1, 4, 6], WAITS = 3; // the lady with Mister Silver, the two winkies; three lanterns light the floor; one lady waits for you
export const thin = (a, q) => Math.max(.1, Math.min(1, (Math.hypot(a.x - q.x, a.y + 1 - q.y, a.z - q.z) - 1.2) / 1.6)); // a ghost right before the lens (q) goes thin: it never fills your picture
export function couple(t, i, o = {}) { // -> where the two of a couple are: a leads, b goes backwards; both look at each other
  const r = LAWN.r * (i === 1 ? 0.45 : 1), a = t / (12 * BAR) * PI * 2 * (i === 1 ? -1 : 1) + i * PI * 0.72, turn = t / (2 * BAR) * PI * 2, d = (i === 1 ? 0.42 : i === 2 ? 0.86 : APART) / 2, x = LAWN.x + sin(a) * r, z = LAWN.z + cos(a) * r, sx = sin(turn), sz = cos(turn);
  o.ax = x - sx * d; o.az = z - sz * d; o.ay = turn; o.bx = x + sx * d; o.bz = z + sz * d; o.by = turn + PI; o.up = rise(t); return o;
}
export const rise = t => { const b = t / BAR * 3 % 3; return b < 1 ? -0.035 * sin(b * PI) : 0.045 * sin((b - 1) / 2 * PI); }; // down on one, up on two and three
// a waltz of our own, until the land has its real one: [semitones above A, beats]
export const TUNE = [[0, 2], [3, 1], [7, 2], [5, 1], [3, 1], [2, 1], [3, 1], [-2, 3], [-4, 2], [0, 1], [3, 2], [2, 1], [0, 1], [-1, 1], [0, 1], [-5, 3], [0, 2], [3, 1], [7, 2], [8, 1], [10, 1], [8, 1], [7, 1], [3, 3], [5, 2], [2, 1], [3, 2], [-1, 1], [0, 3], [0, 3]], BASS = [-12, -9, -14, -17, -16, -9, -13, -17, -12, -9, -14, -9, -7, -13, -12, -12];
export const near = (q, x, z, r) => hypot(q.x - x, q.z - z) < r;

export const WORDS = {
  goal: ['Light the five birthday candles', '点亮五支生日蜡烛'], candle: ['A birthday candle', '一支生日蜡烛'], light: ['Light it', '点亮'],
  wake_0: ['Is it her birthday? Already?', '她生日到了？这么快？'], wake_1: ['I only closed my eyes for a hundred years.', '我才眯了一百年。'], wake_2: ['My dress! Is it still in fashion?', '我的裙子！还流行吗？'], wake_3: ['I found the sock! Now I lost the other one.', '袜子找到了！可另一只又丢了。'], wake_4: ['I kept the cake safe. I only looked at it.', '蛋糕我看着呢，真的只是看着。'],
  n: ['Everybody is at the table. But one chair is empty.', '大家都入座了，可还有一把空椅子。'], cake: ['The cake is a hundred years old too. Please do not eat it.', '蛋糕也一百岁了，请别吃。'],
  chair: ['One chair too many', '多出来的一把椅子'], look: ['Look', '看一看'], c_1: ['There is no name on it.', '这上面没有名字。'], c_2: ['Every evening I set one chair too many. A hundred years.', '每天晚上我都多摆一把椅子，摆了一百年。'], c_3: ['We forgot to invite one old lady. Nobody ever dared to say it.', '我们漏请了一位老太太，谁也不敢说出口。'],
  bring: ['Bring her the empty chair', '把那把空椅子带给她'], take: ['Pick it up', '搬起来'], down: ['Put it down', '放下'], give: ['Offer her the chair', '请她坐'], her: ['The Uninvited', '未受邀的人'],
  u_0: ['Dear, would you have a chair for an old lady?', '亲爱的，能给老人家一把椅子吗？'], u_1: ['For me? Oh, how kind you are.', '给我的？哎呀，你真是个好心人。'], u_2: ['Nobody else ever thought of it. Only you.', '从来没有别人想到过，只有你。'], u_3: ['Thank you, dear.', '谢谢你，亲爱的。'], u_4: ['Now come a little closer.', '来，再靠近一点。'],
  dance: ['Dance', '跳舞'], lady: ['Mist Lady', '雾夫人'], stop: ['Thank you', '谢谢，不跳了'], d_0: ['Mister Silver never puts down his tray.', '银管家跳舞也不放下托盘。'], d_1: ['The sun! It tickles.', '太阳！痒痒的。'], d_2: ['One, two, three. And mind my toes, if you find them.', '一、二、三。别踩我的脚，如果你找得到的话。'], d_3: ['You dance as if you were alive!', '你跳得真有活力，像活人一样！'], d_4: ['I am not afraid of the dark today. There is none.', '今天我不怕黑，因为根本不黑。'],
  d_5: ['I can stop smiling now. I do not want to.', '我现在可以不笑了，可我不想停。'], d_6: ['No hat. No hat! Feel the wind on my head!', '没有帽子啦！没有啦！头上有风，真舒服！'],
  talk: ['Talk', '聊聊'], elowen: ['Elowen', '艾萝温'], e_1: ['I slept through a hundred springs. This one I will see.', '我睡过了一百个春天，这个可不能错过。'], e_2: ['Shall I tell you once more how it went?', '要我再讲一遍是怎么回事吗？'], f_1: ['Your wings', '你的翅膀'], f_2: ['The forest', '森林醒来'], f_3: ['The last guest', '最后的客人'], f_0: ['Later', '下次吧'],
};
