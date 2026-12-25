// One catalogue for the set, the aiming mark, the book and the replay. Numbers: echo/rules/spells.js, what happens: rt_spells.js.
import { BECOMES, STARTER_SETS } from '../echo/rules/spells.js';
import { MORE } from '../echo/rules/spells_more.js';

export const STARTER = STARTER_SETS[0];
const skills = [
  // id, element, reach (m) at rank I, name (English, Chinese), what it does (English, Chinese), what every rank adds
  [1, 'lightning', 11, 'Lightning row', '连环闪电', 'Bolts strike one after the other while you keep walking and dodging.', '闪电接连落下，你可以继续走动和闪避。',
    ['8 bolts, 1 target', '8 道，1 只'], ['9 bolts, leaps to a second', '9 道，跳向第 2 只'], ['10 bolts, leaps to a third', '10 道，跳向第 3 只'], ['11 bolts, leaps to a fourth', '11 道，跳向第 4 只']],
  [15, 'shadow', 8, 'Phantom Strike', '幻袭', 'Vanish and strike from behind. It is still looking for you.', '隐身闪到目标背后并给它一击，它还在找你。',
    ['7 m far', '距离 7 米'], ['8 m far', '距离 8 米'], ['9 m far, also past others', '距离 9 米，可穿过其他动物'], ['10 m far', '距离 10 米']],
  [21, 'wind', 6, 'Gale Rush', '疾风突进', 'Dash right through with your shoulder, and be back where you stood.', '用肩膀冲过敌人，随即回到原地。',
    ['6 m, 2 targets', '6 米，2 只'], ['7 m', '7 米'], ['8 m, 3 targets', '8 米，3 只'], ['9.5 m', '9.5 米']],
  [38, 'fire', 16, 'Fire Blossom', '火绒花', 'A ball of fire grows in your hand and flies.', '火球在手中燃起，随即飞出。',
    ['1 target', '击中 1 只'], ['bigger blast, 2 targets', '爆炸更大，2 只'], ['bigger still, 3 targets', '更大，3 只'], ['a sea of fire, 4 targets', '火海，4 只']],
  [39, 'fire', 3, 'Sun Crown', '日冕', 'Flames shoot out all round you.', '火焰从你四周向外喷出。',
    ['3 m round, 3 targets', '3 米，3 只'], ['3.6 m, 4 targets', '3.6 米，4 只'], ['4.3 m, 5 targets', '4.3 米，5 只'], ['5 m, 6 targets', '5 米，6 只']],
  [37, 'gravity', 7, 'Sovereign\'s Verdict', '君王裁决', 'Raise your arms. A pillar of light comes down on everyone round you.', '高举双臂，光柱落在周围每只敌人身上。',
    ['7 m, 3 pillars', '7 米，3 道'], ['8 m, 4 pillars', '8 米，4 道'], ['9 m, 6 pillars', '9 米，6 道'], ['10 m, 8 pillars', '10 米，8 道']],
  [8, 'fire', 10, 'Meteor Rain', '流星雨', 'Strike the ground. Fire and stone burst up where they stand.', '拳击地面，火与石从敌人脚下喷涌而出。',
    ['2.6 m round, 3 targets', '2.6 米，3 只'], ['3.1 m, 4 targets', '3.1 米，4 只'], ['3.6 m, 5 targets', '3.6 米，5 只'], ['4.2 m, 6 targets', '4.2 米，6 只']],
  [16, 'physical', 0, 'Shadow Twins', '影分身', 'Your next blow that lands strikes again by itself.', '下一次命中会自动重复斩击。',
    ['1 extra cut', '多 1 击'], ['2 extra cuts', '多 2 击'], ['3 extra cuts', '多 3 击'], ['4 extra cuts', '多 4 击']],
  [40, 'physical', 3, 'Bear heart', '熊心', 'Become a bear for a while: wide claw blows, stronger, but you feel more too.', '化身为熊：利爪横扫，更强，但受伤也更多。',
    ['10 s', '10 秒'], ['11 s, stronger', '11 秒，更强'], ['12 s, stronger', '12 秒，更强'], ['14 s, strongest', '14 秒，最强']],
  [41, 'physical', 9, 'Dance of Blades', '飞叶剑', 'Floating blades fight beside you and sometimes stop a blow.', '悬浮的叶剑并肩作战，偶尔替你挡下一击。',
    ['1 blade', '1 把'], ['2 blades', '2 把'], ['3 blades', '3 把'], ['4 blades', '4 把']],
  [25, 'water', 2, 'Healing globe', '治愈之珠', 'Leave a red globe on the ground. Walk over it when you need it; your friends may too.', '在地上留下红色光珠，需要时走过去即可恢复，伙伴也可以用。',
    ['10% life, 12 s', '10% 生命，12 秒'], ['11%, 14 s', '11%，14 秒'], ['12%, 16 s', '12%，16 秒'], ['13%, 20 s', '13%，20 秒']],
  [42, 'wind', 14, 'Swallow Arrows', '燕翎箭', 'Your next blows send out swallows that find their own way.', '下一次攻击会放出自寻目标的燕子箭。',
    ['once, 2 arrows', '1 次，2 支'], ['twice, 3 arrows', '2 次，每次 3 支'], ['3 times, 4 arrows', '3 次，每次 4 支'], ['4 times, 5 arrows', '4 次，每次 5 支']],
  [23, 'light', 0, 'Heaven\'s Shield', '神圣屏障', 'A line of light round you takes the blows for a while.', '一圈光芒替你承受一段时间的攻击。',
    ['8 s, 16% of your life', '8 秒，抵挡 16% 生命'], ['9 s, 19%', '9 秒，19%'], ['10 s, 22%', '10 秒，22%'], ['12 s, 26%', '12 秒，26%']],
  [43, 'shadow', 7, 'Moon Vein', '月脉', 'Draw life from an animal towards you. You may walk meanwhile.', '把敌人的生命吸向自己，期间可以走动。',
    ['7 m far', '距离 7 米'], ['8 m far', '距离 8 米'], ['9 m far, 2 targets', '9 米，2 只'], ['10 m far, 3 targets', '10 米，3 只']],
  [29, 'wind', 4, 'Air bubble', '气泡力场', 'Gather the air with both hands. The bubble pushes everything far away.', '双手聚气，气泡把周围的一切推向远处。',
    ['pushes 3.5 m', '推开 3.5 米'], ['4.2 m', '推开 4.2 米'], ['5 m', '推开 5 米'], ['6 m', '推开 6 米']],
  [44, 'ice', 14, 'Pond of echoes', '回声池', 'The water remembers every blow you give, and gives them all again at once.', '池水记住你的每一击，最后一次全部奉还。',
    ['5 s, four fifths again', '5 秒，奉还八成'], ['5.5 s, more', '5.5 秒，更多'], ['6 s, all of it', '6 秒，全部奉还'], ['7 s, and a little extra', '7 秒，还多一点']],
  [45, 'shadow', 10, 'Mist Fox', '雾狐', 'A fox of mist leaps out of the ground and fights beside you.', '雾气化作的狐狸跃出地面，与你并肩作战。',
    ['a cub, 12 s', '幼狐，12 秒'], ['a fox, 14 s', '狐狸，14 秒'], ['a big fox, 18 s', '大狐，18 秒'], ['a mighty fox, 22 s', '巨狐，22 秒']],
  [46, 'light', 9, 'Heartsong', '同心曲', 'When the ring is round, the animal fights on your side for a while. Leaders do not listen.', '光环合拢后，动物会暂时为你而战。首领不受影响。',
    ['6 s on your side', '助战 6 秒'], ['8 s', '8 秒'], ['10 s', '10 秒'], ['13 s', '13 秒']],
  [19, 'wind', 0, 'Cloud walk', '踏云步', 'For a while you can dodge again and again. Every place you leave becomes a cloud that bursts.', '一段时间内可以连续闪避，离开的地方会化作炸开的云。',
    ['6 s, 3 clouds', '6 秒，3 朵云'], ['6.5 s, 4 clouds', '6.5 秒，4 朵'], ['7 s, 5 clouds', '7 秒，5 朵'], ['8 s, 6 clouds', '8 秒，6 朵']],
  [9, 'fire', 7, 'Phoenix Dive', '凤凰俯冲', 'Rise up and land in a ring of fire.', '展翅升空，俯冲落地时掀起火环。'],
  [20, 'wind', 0, 'Skyflight', '天翔', 'Glide faster and faster. Attack to dive.', '加速滑翔，攻击时俯冲。'],
  [28, 'gravity', 0, 'Magnet Float', '磁悬浮', 'Float for 7 s behind a thin shield.', '带着护盾悬浮七秒。'],
  [33, 'shadow', 6, 'Short Leap', '瞬移', 'Be at once on safe ground where you are going.', '瞬移到前方的安全地面。'],
];
export const SKILLS = Object.fromEntries(skills.map(([id, element, range, name, zh, text, info, ...ranks]) =>
  [id, { id, element, range, name, zh, text, info, ranks }]));
for (const m of MORE) SKILLS[m.id] = { id: m.id, element: m.element, range: [m.numbers?.reach || 0].flat()[0], name: m.name[0], zh: m.name[1],
  text: m.text[0], info: m.text[1], ranks: m.ranks };
// An older number still names something: its follower. It is not listed in the book.
for (const [old, [to]] of Object.entries(BECOMES)) Object.defineProperty(SKILLS, old, { value: SKILLS[to] });

export const REACTIONS = {
  surge: ['Conduction', '导电'], vortex: ['Fire Whirl', '火旋风'], shatter: ['Shattered', '碎冰'],
  ignite: ['Explosion', '毒爆'], slick: ['Ice Slide', '结冰'], pulse: ['Magnet Pulse', '磁脉冲'],
  dark: ['Black Fire', '幽火'], orbit: ['Starfall', '星落'], fracture: ['Armor Break', '破甲'],
  tempest: ['Thunderstorm', '雷暴'], steam: ['Steam Burst', '蒸汽'], eclipse: ['Eclipse', '蚀'],
};
