// One catalogue for the set, the aiming mark, the book and the replay. Numbers: echo/rules/spells.js, what happens: rt_spells.js.
import { BECOMES, STARTER_SETS } from '../echo/rules/spells.js';
import { MORE } from '../echo/rules/spells_more.js';

export const STARTER = STARTER_SETS[0];
const skills = [
  // id, element, reach (m) at rank I, name and effect in both game languages, what every rank adds
  [1, 'lightning', 11, 'Elektroschok', '连锁闪电', 'Houd vast: een draad van bliksem springt van dier naar dier.', '长按：闪电之线在动物间跳跃。',
    ['raakt 1 dier', '击中 1 只'], ['springt naar een tweede', '跳向第 2 只'], ['springt naar een derde', '跳向第 3 只'], ['springt naar een vierde', '跳向第 4 只']],
  [15, 'shadow', 8, 'Schimslag', '幻袭', 'Verdwijn en sta achter je doel. Het zoekt je nog.', '隐身闪到目标背后，它还在找你。',
    ['7 m ver', '距离 7 米'], ['8 m ver', '距离 8 米'], ['9 m ver, ook dwars door een ander dier', '距离 9 米，可穿过其他动物'], ['10 m ver', '距离 10 米']],
  [21, 'wind', 6, 'Windstoot', '疾风突进', 'Stoot met je schouder vooruit. Wie midden voor je staat, valt om.', '用肩膀向前猛冲，正面的敌人会被撞倒。',
    ['6 m ver, 2 dieren', '6 米，2 只'], ['7 m ver', '7 米'], ['8 m ver, 3 dieren', '8 米，3 只'], ['9,5 m ver', '9.5 米']],
  [38, 'fire', 16, 'Vuurbloem', '火绒花', 'Houd vast en laat los: hoe langer je wacht, hoe groter de vuurbol.', '长按后松开：蓄力越久，火球越大。',
    ['raakt 1 dier', '击中 1 只'], ['grotere knal, 2 dieren', '爆炸更大，2 只'], ['nog groter, 3 dieren', '更大，3 只'], ['de bloem gaat open: 4 dieren', '花朵盛开：4 只']],
  [39, 'fire', 3, 'Zonnekroon', '日冕', 'Een kroon van vuur schiet om je heen naar buiten.', '火焰之冠从你脚下向外绽开。',
    ['3 m rond, 3 dieren', '3 米，3 只'], ['3,6 m, 4 dieren', '3.6 米，4 只'], ['4,3 m, 5 dieren', '4.3 米，5 只'], ['5 m, 6 dieren', '5 米，6 只']],
  [37, 'gravity', 7, 'Vorstenvonnis', '君王裁决', 'Sta stil met je armen omhoog. Dan daalt op ieder dier om je heen een schacht van licht.', '举臂静立，随后光柱落在周围每只敌人身上。',
    ['7 m rond, 3 schachten', '7 米，3 道'], ['8 m, 4 schachten', '8 米，4 道'], ['9 m, 6 schachten', '9 米，6 道'], ['10 m, 8 schachten', '10 米，8 道']],
  [8, 'fire', 10, 'Meteorenregen', '流星雨', 'Sla op de grond. Even later schieten vuur en stenen omhoog op de plek die je kiest.', '拳击地面，片刻后火石从选定的地方喷涌而出。',
    ['kring van 2,6 m, 3 dieren', '2.6 米，3 只'], ['3,1 m, 4 dieren', '3.1 米，4 只'], ['3,6 m, 5 dieren', '3.6 米，5 只'], ['4,2 m, 6 dieren', '4.2 米，6 只']],
  [16, 'physical', 0, 'Dubbelgangers', '影分身', 'Je volgende rake slag slaat nog een keer, vanzelf.', '下一次命中会自动重复斩击。',
    ['1 extra slag', '多 1 击'], ['2 extra slagen', '多 2 击'], ['3 extra slagen', '多 3 击'], ['4 extra slagen', '多 4 击']],
  [40, 'physical', 0, 'Tijgermoed', '虎胆', 'Je slaat een tijd harder, maar je voelt ook meer.', '一段时间内攻击更强，但受伤也更多。',
    ['8 s, een vijfde harder', '8 秒，强五分之一'], ['8,5 s, iets harder', '8.5 秒，略强'], ['9 s, nog harder', '9 秒，更强'], ['10 s, een derde harder', '10 秒，强三分之一']],
  [41, 'physical', 9, 'Bladendans', '飞叶剑', 'Zwevende klingen vechten mee en houden soms een klap tegen.', '悬浮的叶剑并肩作战，偶尔替你挡下一击。',
    ['1 kling', '1 把'], ['2 klingen', '2 把'], ['3 klingen', '3 把'], ['4 klingen', '4 把']],
  [25, 'water', 4, 'Heilbron', '治愈圣域', 'Eén warme golf geneest jou en je vrienden dichtbij.', '一圈暖光治愈你和身边的伙伴。',
    ['14% leven, 3,5 m', '14% 生命，3.5 米'], ['17%, 4,5 m', '17%，4.5 米'], ['20%, 5,5 m', '20%，5.5 米'], ['24%, 7 m', '24%，7 米']],
  [42, 'wind', 14, 'Zwaluwpijlen', '燕翎箭', 'Je volgende schot of slag stuurt zwaluwen weg die zelf hun doel zoeken.', '下一次射击或挥砍放出会自寻目标的燕子箭。',
    ['1 keer 2 pijlen', '1 次，2 支'], ['2 keer 3 pijlen', '2 次，每次 3 支'], ['3 keer 4 pijlen', '3 次，每次 4 支'], ['4 keer 5 pijlen', '4 次，每次 5 支']],
  [23, 'light', 0, 'Hemels schild', '神圣屏障', 'Een klap kost adem in plaats van leven. Druk nog eens om te stoppen.', '受击消耗灵息而非生命，再按一次关闭。',
    ['begin', '初始'], ['een klap kost minder adem', '每击消耗更少灵息'], ['nog minder adem', '消耗更少'], ['de minste adem', '消耗最少']],
  [43, 'shadow', 7, 'Maanader', '月脉', 'Houd vast en trek leven uit een dier naar je toe.', '长按，将敌人的生命吸向自己。',
    ['7 m ver', '距离 7 米'], ['8 m ver', '距离 8 米'], ['9 m ver, 2 dieren', '9 米，2 只'], ['10 m ver, 3 dieren', '10 米，3 只']],
  [29, 'wind', 4, 'Krachtveld', '力场', 'Duw alles om je heen ver weg.', '把周围的一切推向远处。',
    ['3,5 m ver', '推开 3.5 米'], ['4,2 m ver', '推开 4.2 米'], ['5 m ver', '推开 5 米'], ['6 m ver', '推开 6 米']],
  [44, 'ice', 0, 'Stiltevijver', '凝时池', 'De tijd wordt traag voor je vijanden, niet voor jou.', '敌人的时间变慢，你却不受影响。',
    ['3 s, half zo snel', '3 秒，一半速度'], ['3,7 s, trager', '3.7 秒，更慢'], ['4,3 s, nog trager', '4.3 秒，再慢些'], ['5 s, een derde zo snel', '5 秒，三分之一速度']],
  [45, 'shadow', 10, 'Mistvos', '雾狐', 'Een vos van mist springt uit de grond en vecht mee.', '雾气化作的狐狸跃出地面，与你并肩作战。',
    ['een welp, 12 s', '幼狐，12 秒'], ['een vos, 14 s', '狐狸，14 秒'], ['een grote vos, 18 s', '大狐，18 秒'], ['een machtige vos, 22 s', '巨狐，22 秒']],
  [46, 'light', 9, 'Hartlied', '同心曲', 'Houd vast tot de kring rond is. Dan vecht het dier even aan jouw kant. Leiders luisteren niet.', '长按至光环合拢，动物会暂时为你而战。首领不受影响。',
    ['6 s aan jouw kant', '助战 6 秒'], ['8 s', '8 秒'], ['10 s', '10 秒'], ['13 s', '13 秒']],
  [9, 'fire', 7, 'Feniksduik', '凤凰俯冲', 'Stijg op en land in een ring van vuur.', '展翅升空，俯冲落地时掀起火环。'],
  [19, 'wind', 0, 'Zweven', '悬浮', 'Zweef 6 s. Spring om te stijgen, houd C vast om te dalen.', '悬浮六秒。跳跃上升，按住 C 下降。'],
  [20, 'wind', 0, 'Hemelvlucht', '天翔', 'Glijd steeds sneller. Val aan om te duiken.', '加速滑翔，攻击时俯冲。'],
  [28, 'gravity', 0, 'Magneetzweef', '磁悬浮', 'Zweef 7 s achter een dun schild.', '带着护盾悬浮七秒。'],
  [33, 'shadow', 6, 'Korte sprong', '瞬移', 'Spring naar veilige grond in de gekozen richting.', '瞬移到前方的安全地面。'],
];
export const SKILLS = Object.fromEntries(skills.map(([id, element, range, name, zh, text, info, ...ranks]) =>
  [id, { id, element, range, name, zh, text, info, ranks }]));
for (const m of MORE) SKILLS[m.id] = { id: m.id, element: m.element, range: [m.numbers?.reach || 0].flat()[0], name: m.name[0], zh: m.name[1],
  text: m.text[0], info: m.text[1], ranks: m.ranks };
// An older number still names something: its follower. It is not listed in the book.
for (const [old, [to]] of Object.entries(BECOMES)) Object.defineProperty(SKILLS, old, { value: SKILLS[to] });

export const REACTIONS = {
  surge: ['Geleiding', '导电'], vortex: ['Vuurhoos', '火旋风'], shatter: ['Verbrijzeld', '碎冰'],
  ignite: ['Ontploffing', '毒爆'], slick: ['IJsbaan', '结冰'], pulse: ['Magneetpuls', '磁脉冲'],
  dark: ['Zwart vuur', '幽火'], orbit: ['Sterrenval', '星落'], fracture: ['Pantserbreuk', '破甲'],
  tempest: ['Onweer', '雷暴'], steam: ['Stoomstoot', '蒸汽'], eclipse: ['Verduistering', '蚀'],
};
