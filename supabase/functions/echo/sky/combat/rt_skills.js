// One catalogue for the set, the aiming mark, the book and the replay. Numbers: echo/rules/spells.js, what happens: rt_spells.js.
import { BECOMES, STARTER_SETS } from '../echo/rules/spells.js';

export const STARTER = STARTER_SETS[0];
const skills = [
  // id, element, reach (m) at rank I, name and effect in both game languages, what every rank adds
  [1, 'lightning', 11, 'Electric Shock', '连锁闪电', 'Hold: a thread of lightning jumps from creature to creature.', '长按：闪电之线在动物间跳跃。',
    ['hits 1 creature', '击中 1 只'], ['jumps to a second', '跳向第 2 只'], ['jumps to a third', '跳向第 3 只'], ['jumps to a fourth', '跳向第 4 只']],
  [15, 'shadow', 8, 'Phantom Strike', '幻袭', 'Vanish and stand behind your target. It is still looking for you.', '隐身闪到目标背后，它还在找你。',
    ['7 m far', '距离 7 米'], ['8 m far', '距离 8 米'], ['9 m far, even straight through another creature', '距离 9 米，可穿过其他动物'], ['10 m far', '距离 10 米']],
  [21, 'wind', 6, 'Gale Rush', '疾风突进', 'Ram forward with your shoulder. Whoever is right in front of you falls over.', '用肩膀向前猛冲，正面的敌人会被撞倒。',
    ['6 m far, 2 creatures', '6 米，2 只'], ['7 m far', '7 米'], ['8 m far, 3 creatures', '8 米，3 只'], ['9.5 m far', '9.5 米']],
  [38, 'fire', 16, 'Fire Blossom', '火绒花', 'Hold and let go: the longer you wait, the bigger the fireball.', '长按后松开：蓄力越久，火球越大。',
    ['hits 1 creature', '击中 1 只'], ['bigger blast, 2 creatures', '爆炸更大，2 只'], ['even bigger, 3 creatures', '更大，3 只'], ['the blossom opens: 4 creatures', '花朵盛开：4 只']],
  [39, 'fire', 3, 'Sun Crown', '日冕', 'A crown of fire shoots out all around you.', '火焰之冠从你脚下向外绽开。',
    ['3 m around, 3 creatures', '3 米，3 只'], ['3.6 m, 4 creatures', '3.6 米，4 只'], ['4.3 m, 5 creatures', '4.3 米，5 只'], ['5 m, 6 creatures', '5 米，6 只']],
  [37, 'gravity', 7, 'Sovereign\'s Verdict', '君王裁决', 'Stand still with your arms up. A shaft of light comes down on every creature around you.', '举臂静立，随后光柱落在周围每只敌人身上。',
    ['7 m around, 3 shafts', '7 米，3 道'], ['8 m, 4 shafts', '8 米，4 道'], ['9 m, 6 shafts', '9 米，6 道'], ['10 m, 8 shafts', '10 米，8 道']],
  [8, 'fire', 10, 'Meteor Rain', '流星雨', 'Hit the ground. A moment later fire and stones shoot up in the spot you choose.', '拳击地面，片刻后火石从选定的地方喷涌而出。',
    ['circle of 2.6 m, 3 creatures', '2.6 米，3 只'], ['3.1 m, 4 creatures', '3.1 米，4 只'], ['3.6 m, 5 creatures', '3.6 米，5 只'], ['4.2 m, 6 creatures', '4.2 米，6 只']],
  [16, 'physical', 0, 'Shadow Twins', '影分身', 'Your next hit strikes one more time, all by itself.', '下一次命中会自动重复斩击。',
    ['1 extra strike', '多 1 击'], ['2 extra strikes', '多 2 击'], ['3 extra strikes', '多 3 击'], ['4 extra strikes', '多 4 击']],
  [40, 'physical', 0, 'Tiger\'s Courage', '虎胆', 'You hit harder for a while, but you feel more too.', '一段时间内攻击更强，但受伤也更多。',
    ['8 s, a fifth harder', '8 秒，强五分之一'], ['8.5 s, a bit harder', '8.5 秒，略强'], ['9 s, harder still', '9 秒，更强'], ['10 s, a third harder', '10 秒，强三分之一']],
  [41, 'physical', 9, 'Dance of Blades', '飞叶剑', 'Floating blades fight with you and sometimes block a blow.', '悬浮的叶剑并肩作战，偶尔替你挡下一击。',
    ['1 blade', '1 把'], ['2 blades', '2 把'], ['3 blades', '3 把'], ['4 blades', '4 把']],
  [25, 'water', 4, 'Healing Spring', '治愈圣域', 'One warm wave heals you and your friends nearby.', '一圈暖光治愈你和身边的伙伴。',
    ['14% health, 3.5 m', '14% 生命，3.5 米'], ['17%, 4.5 m', '17%，4.5 米'], ['20%, 5.5 m', '20%，5.5 米'], ['24%, 7 m', '24%，7 米']],
  [42, 'wind', 14, 'Swallow Arrows', '燕翎箭', 'Your next shot or strike sends out swallows that find their own target.', '下一次射击或挥砍放出会自寻目标的燕子箭。',
    ['1 time 2 arrows', '1 次，2 支'], ['2 times 3 arrows', '2 次，每次 3 支'], ['3 times 4 arrows', '3 次，每次 4 支'], ['4 times 5 arrows', '4 次，每次 5 支']],
  [23, 'light', 0, 'Heaven\'s Shield', '神圣屏障', 'A blow costs breath instead of health. Press again to stop.', '受击消耗灵息而非生命，再按一次关闭。',
    ['start', '初始'], ['a blow costs less breath', '每击消耗更少灵息'], ['even less breath', '消耗更少'], ['the least breath', '消耗最少']],
  [43, 'shadow', 7, 'Moon Vein', '月脉', 'Hold and draw life out of a creature.', '长按，将敌人的生命吸向自己。',
    ['7 m far', '距离 7 米'], ['8 m far', '距离 8 米'], ['9 m far, 2 creatures', '9 米，2 只'], ['10 m far, 3 creatures', '10 米，3 只']],
  [29, 'wind', 4, 'Force Field', '力场', 'Push everything around you far away.', '把周围的一切推向远处。',
    ['3.5 m far', '推开 3.5 米'], ['4.2 m far', '推开 4.2 米'], ['5 m far', '推开 5 米'], ['6 m far', '推开 6 米']],
  [44, 'ice', 0, 'Pond of Silence', '凝时池', 'Time slows down for your enemies, not for you.', '敌人的时间变慢，你却不受影响。',
    ['3 s, half as fast', '3 秒，一半速度'], ['3.7 s, slower', '3.7 秒，更慢'], ['4.3 s, slower still', '4.3 秒，再慢些'], ['5 s, a third as fast', '5 秒，三分之一速度']],
  [45, 'shadow', 10, 'Mist Fox', '雾狐', 'A fox of mist leaps from the ground and fights with you.', '雾气化作的狐狸跃出地面，与你并肩作战。',
    ['a cub, 12 s', '幼狐，12 秒'], ['a fox, 14 s', '狐狸，14 秒'], ['a big fox, 18 s', '大狐，18 秒'], ['a mighty fox, 22 s', '巨狐，22 秒']],
  [46, 'light', 9, 'Heartsong', '同心曲', 'Hold until the circle is full. Then the creature fights on your side for a while. Leaders do not listen.', '长按至光环合拢，动物会暂时为你而战。首领不受影响。',
    ['6 s on your side', '助战 6 秒'], ['8 s', '8 秒'], ['10 s', '10 秒'], ['13 s', '13 秒']],
  [9, 'fire', 7, 'Phoenix Dive', '凤凰俯冲', 'Rise up and land in a ring of fire.', '展翅升空，俯冲落地时掀起火环。'],
  [19, 'wind', 0, 'Hover', '悬浮', 'Hover for 6 s. Jump to rise, hold C to go down.', '悬浮六秒。跳跃上升，按住 C 下降。'],
  [20, 'wind', 0, 'Skyflight', '天翔', 'Glide faster and faster. Attack to dive.', '加速滑翔，攻击时俯冲。'],
  [28, 'gravity', 0, 'Magnet Float', '磁悬浮', 'Hover for 7 s behind a thin shield.', '带着护盾悬浮七秒。'],
  [33, 'shadow', 6, 'Short Leap', '瞬移', 'Leap to safe ground in the direction you choose.', '瞬移到前方的安全地面。'],
];
export const SKILLS = Object.fromEntries(skills.map(([id, element, range, name, zh, text, info, ...ranks]) =>
  [id, { id, element, range, name, zh, text, info, ranks }]));
// An older number still names something: its follower. It is not listed in the book.
for (const [old, [to]] of Object.entries(BECOMES)) Object.defineProperty(SKILLS, old, { value: SKILLS[to] });

export const REACTIONS = {
  surge: ['Conduction', '导电'], vortex: ['Fire Whirl', '火旋风'], shatter: ['Shattered', '碎冰'],
  ignite: ['Explosion', '毒爆'], slick: ['Ice Slide', '结冰'], pulse: ['Magnet Pulse', '磁脉冲'],
  dark: ['Black Fire', '幽火'], orbit: ['Starfall', '星落'], fracture: ['Armor Break', '破甲'],
  tempest: ['Thunderstorm', '雷暴'], steam: ['Steam Burst', '蒸汽'], eclipse: ['Eclipse', '蚀'],
};
