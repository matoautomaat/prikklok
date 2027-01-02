// ECHO ISLES: the five giants of the dark mountain, as data, and the few rules that make a fight with one different (field.js
// plays them; the phone and the server read the same file). This file imports nothing: species.js and moves.js take from it.
//
// A fight with a giant, in five lines:
//   three parts of health. A blow never goes through the border of a part; there it roars, and changes: another family (so another
//     weak side), other blows, angrier.
//   its hide is hard: blows do about half. The weak place opens when it gets something it cannot stand (`opens`, one for each part)
//     and always when you give the right answer to its great blow; then blows do much more, for `open` of its turns.
//   the great blow is told a turn ahead by a sign, and always leaves you one turn. The three signs mean the same with every giant:
//     aim    on the one in front:  jump aside (dodge), send another one, or have it dazzled
//     wide   over everything:      shield or guard
//     heavy  slow and huge:        stop it: a push, stiff or sleepy
//   it does the same dance every time, and there is no luck in what it does. Who has seen it knows it.
//   nobody waits for ever: after `LONG` turns everything hits harder and harder.

// THE DEMON CASTLE: its four lords, as data. Like Bellhart they are no part of the five of the dark mountain: they open no door there, count for no
// "all five" and only fight in real time, each in its own square court. What they do stands in combat/rt_demon_*.js, their bodies in giants.js
// (DEMON_KINDS), how strong they are in combat/rt_keep.js. core: the dust that is always in it, with every win.
const lord = (id, name, family, level, core, size, r, hint, note, hints, stones) => ({
  id, name, family, level, stage: 1, temper: 'proud', moves: [], land: 'castle', realtime: true, demon: true, core, hint, note, rig: 'hopper', like: 'mosso', size, r, glow: '#ff9a4a', life: 1,
  base: { health: 146, power: 210, defense: 74, speed: 64 }, parts: [1, 2, 3].map(() => ({ family, opens: {}, open: 2, dance: [] })), hints, gives: { stones },
});
export const KEEP_LORDS = [
  lord('knell', ['Old Knell', '裂钟老魔'], 'stone', 16, 16, 4.6, 1.4, ['A cracked bell, somewhere over the lava.', '熔岩那边，传来裂钟的声音。'], ['He rings for a town that is gone.', '他还在为一座消失的小城敲钟。'],
    [['When the ring comes over the floor, jump through it with a dodge.', '钟波扫过地面时，用闪避穿过去。'], ['After his heavy blow he stands still. Then it is your turn.', '重击之后他会停住，那时轮到你。'], ['Clear his helpers first, then him.', '先清掉他的帮手，再打他。']], { amber: 6, star: 3 }),
  lord('ozmarel', ['Ozmarel, the Wax Magistrate', '蜡冠判官'], 'ember', 30, 18, 5.2, 1.4, ['In the halls of ash somebody still gives judgement.', '灰烬大厅里，还有人在宣判。'], ['His crown melts a little every night.', '他的王冠每晚都会融化一点。'],
    [['The floor shows which part he judges. Stand in the other.', '地面会亮出他要审判的那几块，站到别处去。'], ['Stay close to him when the cracks light up: the way out is short there.', '裂缝亮起时靠近他，那里最容易走开。'], ['Do not run far. Walk one step aside.', '不用跑远，往旁边走一步就好。']], { amber: 6, star: 3 }),
  lord('vhorrak', ['Vhorrak, the Walking Kiln', '窑心魔'], 'ember', 43, 20, 6, 1.7, ['High on the hanging gallery something is baking.', '高高的悬廊上，有什么东西在烧。'], ['Whoever built him never let the fire go out.', '造他的人，从没让炉火熄灭。'],
    [['His cross of fire turns. Walk along with it.', '他的火十字会转，跟着它走。'], ['Hit him while his door stands open.', '炉门打开时，正是打他的时候。'], ['The floor burns in stripes. The dark ones are safe.', '地面会一条条燃起来，暗的那条是安全的。']], { jade: 6, star: 4 }),
  lord('vesper', ['Pale Vesper', '白面祭司'], 'dusk', 47, 26, 4.2, 1, ['At the very top somebody sings very softly.', '最高的地方，有人在轻轻地唱。'], ['Nobody has seen what is under the mask. She neither.', '没人见过面具下是什么，她自己也没有。'],
    [['When it gets dark, go to the lights.', '变暗的时候，走到光里去。'], ['Only one of them is real: the one with light in her horns.', '只有一个是真的：角上有光的那个。'], ['Do not chase her. She comes to you.', '不用追她，她会来找你。']], { jade: 6, star: 8 }),
];
// ECHO ISLES: Bellhart, the stag of Bellwater Reach, as data. It is no part of the five of the dark mountain (giants.js: GIANTS): it opens no door
// there, does not count for "all five", and only fights in real time. land: where it lives. core: the dust in its bell, with every win.
export const BELLHART = {
  id: 'bellhart', name: ['Bellhart', '钟鹿'], family: 'storm', level: 32, stage: 1, temper: 'brave', moves: [], land: 'bellwater', realtime: true, core: 12,
  hint: ['Listen for a bell behind the cliffs.', '听，崖后有钟声。'], note: ['It carries the bells of a tower that fell.', '它角上挂着倒塌钟塔的两口钟。'],
  rig: 'quad', like: 'mosso', size: 7.3, r: 2.4, glow: '#ffd98a', life: 1.6, base: { health: 142, power: 210, defense: 70, speed: 68 },
  parts: [1, 2, 3].map(() => ({ family: 'storm', opens: {}, open: 2, dance: [] })),
  hints: [['It lifts one side of its antlers. Go there.', '它会抬起一边的角，往那边躲。'], ['Remember where the hoof came down. The bell rings there next.', '记住蹄子落下的地方，钟声会在那里响起。'], ['Hit its neck and a bell goes quiet for a while.', '攻击它的脖子，能让一口钟安静一阵。']],
  gives: { stones: { amber: 6, star: 2 } },
};
// ECHO ISLES: Pearl Croaker, the old frog of the marsh in the same land. A small hunt: the first big one you meet there.
export const CROAKER = {
  id: 'croaker', name: ['Pearl Croaker', '珠蟾'], family: 'tide', level: 12, stage: 1, temper: 'calm', moves: [], land: 'bellwater', realtime: true, core: 5,
  hint: ['The pool in the marsh is deeper than it looks.', '沼泽里的水潭比看起来深。'], note: ['Every pearl on its brow took ten years.', '它额上的每颗珍珠都养了十年。'],
  rig: 'quad', like: 'kwaki', size: 3.6, r: 1.9, glow: '#d8f3ff', life: 1.2, base: { health: 120, power: 120, defense: 60, speed: 50 },
  parts: [1, 2, 3].map(() => ({ family: 'tide', opens: {}, open: 2, dance: [] })),
  hints: [['Its throat swells twice, then it spits. Keep walking sideways.', '它的喉咙鼓两次就会吐珠，一直往旁边走。'], ['A heavy blow while it swells makes it swallow a pearl.', '它鼓气时重击，会让它把珍珠吞回去。'], ['After the last pearl its throat hangs slack. Hit it there.', '吐完最后一颗，喉咙会松下来，打那里。']],
  gives: { stones: { jade: 3 } },
};
// ECHO ISLES: Skerrok, the oldest animal of Ebbstone Coast. As Bellhart: none of the five, only in real time (combat/rt_skerrok.js).
export const SKERROK = {
  id: 'skerrok', name: ['Skerrok', '礁古蜥'], family: 'tide', level: 38, stage: 1, temper: 'brave', moves: [], land: 'skerry', realtime: true, core: 14,
  hint: ['Some rocks on the coast breathe.', '海岸上有些石头会呼吸。'], note: ['It slept so long that the shore grew over it.', '它睡得太久，海岸都长到了它身上。'],
  rig: 'quad', like: 'dakko', size: 6.4, r: 2.6, glow: '#ffb84a', life: 1.7, base: { health: 160, power: 205, defense: 84, speed: 52 },
  parts: [1, 2, 3].map(() => ({ family: 'tide', opens: {}, open: 2, dance: [] })),
  hints: [['When its tail swings, run in close to its chest.', '它甩尾时，快跑到它胸前。'], ['When it calls the sea, stand on a hump of rock.', '它呼唤海水时，站到石丘上。'], ['After the wave its throat glows. Hit it there.', '海浪过后它的喉咙会发光，攻击那里。']],
  gives: { stones: { jade: 6, star: 2 } },
};
// ECHO ISLES: Maple Plough, the boar of the maple grove in Bellwater Reach. The second small hunt there; the outer road goes round it.
export const PLOUGH = {
  id: 'plough', name: ['Maple Plough', '枫犁'], family: 'bloom', level: 18, stage: 1, temper: 'brave', moves: [], land: 'bellwater', realtime: true, core: 7,
  hint: ['Somebody ploughs the maple grove every night.', '每天夜里，都有谁在枫林里犁地。'], note: ['Its tusks are red like old lacquer.', '它的獠牙红得像旧漆。'],
  rig: 'quad', like: 'mosso', size: 4.3, r: 2, glow: '#ffb060', life: 1.3, base: { health: 130, power: 140, defense: 70, speed: 60 },
  parts: [1, 2, 3].map(() => ({ family: 'bloom', opens: {}, open: 2, dance: [] })),
  hints: [['The line on the ground is where it runs. Step aside late.', '地上的线就是它冲的路，晚一点再闪开。'], ['Stand in front of a root and step aside. Its tusks get stuck.', '站在树根前再闪开，它的獠牙会卡住。'], ['When it hangs in the root, hit its side.', '它卡在树根里时，打它的侧面。']],
  gives: { stones: { amber: 4 } },
};
// ECHO ISLES: Empress Ithrassa, the centipede empress behind the dark mountain. The hardest there is out in a land; none of the five, and she opens no door.
export const EMPRESS = {
  id: 'empress', name: ['Empress Ithrassa', '千足女皇'], family: 'dusk', level: 48, stage: 1, temper: 'brave', moves: [], land: 'peak', realtime: true, core: 30,
  hint: ['West of the mountain the floor is full of old shells.', '山的西边，满地都是蜕下的旧壳。'], note: ['She counts her steps out loud, and never loses count.', '她大声数着自己的脚步，从没数错过。'],
  rig: 'serpent', like: 'inkra', size: 8.6, r: 2.6, glow: '#b06cff', life: 1, base: { health: 190, power: 300, defense: 90, speed: 66 },
  parts: [1, 2, 3].map(() => ({ family: 'dusk', opens: {}, open: 2, dance: [] })),
  hints: [['She always keeps the same order. Watch one round first.', '她的招式顺序永远不变，先看完一轮。'], ['When she comes up out of the floor, she lies open.', '她从地下钻出来之后，会露出破绽。'], ['Does she hold you? Dodge, and she lies open.', '被她抓住了？按闪避，她就会露出破绽。']],
  gives: { stones: { jade: 10, star: 5 } },
};
// ECHO ISLES: Warlord Ashyoke, the lava ox of the Slag Yard on the west side of the dark mountain. Between the Hollow Emperor and the empress; none of the five, and he opens no door.
export const ASHYOKE = {
  id: 'ashyoke', name: ['牛肉面', '牛肉面'], family: 'ember', level: 43, stage: 1, temper: 'brave', moves: [], land: 'peak', realtime: true, core: 24,
  hint: ['East of the Horned Kingdom somebody beats on iron.', '牛角王国的东边，有谁在敲打铁砧。'], note: ['He forged the chains on his horns himself.', '他角上的锁链，是他自己打的。'],
  rig: 'hopper', like: 'trommo', size: 9.2, r: 2.5, glow: '#ff6a1f', life: 1, base: { health: 180, power: 270, defense: 95, speed: 58 },
  parts: [1, 2, 3].map(() => ({ family: 'ember', opens: {}, open: 2, dance: [] })),
  hints: [['After his hoof the floor bursts further out. Get out, then in again.', '他跺脚之后，外圈地面会炸开。先出去，再回来。'], ['The chains do not reach his chest. Run in.', '锁链甩不到他胸前，快跑进去。'], ['Three hammer blows. Walk along with the free path.', '三次重锤，跟着安全的路一起走。']],
  gives: { stones: { amber: 8, star: 4 } },
};
// ECHO ISLES: The Uninvited, the giant of the Hundred-Year Night (Elowen's story). None of the five, and she opens no door. She does not die: she sinks on her knees, and somebody brings her a chair.
export const UNINVITED = {
  id: 'uninvited', name: ['The Uninvited', '未请之客'], family: 'dusk', level: 36, stage: 1, temper: 'calm', moves: [], land: 'haunt', realtime: true, core: 18,
  hint: ['At the long table there is one chair too many.', '长桌旁，多出了一把椅子。'], note: ['She only wanted to sit with the others.', '她只是想和大家坐在一起。'],
  rig: 'hopper', like: 'inkra', size: 8.4, r: 2.2, glow: '#e8c98a', life: 1, base: { health: 160, power: 230, defense: 80, speed: 56 },
  parts: [1, 2, 3].map(() => ({ family: 'dusk', opens: {}, open: 2, dance: [] })),
  hints: [['Her walls of thread can be cut. Two blows are enough.', '她的线墙可以砍断，两下就够。'], ['The hands of the clock always go the same way round. Walk against them.', '指针总往同一个方向转，迎着它走。'], ['When everything comes loose, run to the empty chair.', '当一切都散开时，跑到空椅子旁边。']],
  gives: { stones: { jade: 6, amber: 4 } },
};
// ECHO ISLES: Sivarre, the last fencing master of the drowned Mirror Court on Ebbstone Coast. A duel, blade against blade (combat/rt_duel.js); none of the five, and it opens no door.
export const SIVARRE = {
  id: 'sivarre', name: ['Sivarre, the Tideglass Duellist', '潮镜剑主·熙瓦'], family: 'tide', level: 40, stage: 1, temper: 'calm', moves: [], land: 'skerry', realtime: true, core: 20,
  hint: ['In the drowned court somebody still practises every night.', '沉没的剑庭里，每晚还有人在练剑。'], note: ['The water of the court keeps the picture of whoever steps aside in time.', '剑庭的水，会留住及时闪身之人的倒影。'],
  rig: 'hopper', like: 'dakko', size: 3.5, r: 1.1, glow: '#9fe8e0', life: 1, base: { health: 170, power: 260, defense: 85, speed: 74 },
  parts: [1, 2, 3].map(() => ({ family: 'tide', opens: {}, open: 2, dance: [] })),
  hints: [['Dodge just before the blade arrives. The water strikes back for you.', '刀刃将到的一刻再闪开，水中的倒影会替你挡下。'], ['After a perfect dodge, strike at once. It stumbles.', '完美闪避后立刻出手，它会踉跄后退。'], ['The long thrust goes straight. Step aside.', '长刺只走直线，向旁边闪开。']],
  gives: { stones: { jade: 6, star: 4 } },
};
export const WILD_GIANTS = [BELLHART, CROAKER, PLOUGH, SKERROK, EMPRESS, ASHYOKE, UNINVITED, SIVARRE]; // they live out in a land: none of the five
export const HIDE = 0.3, OPEN = 2.6;         // what is left of a blow on its hide; and on the weak place
export const HEAVY = 0.45;                  // a push moves somebody so big less
const UNDER = 0.03, OVER = 0.02;            // levels. Too young: every level counts double. Stronger than it: then it gives more too, so it stays a giant
export const LONG = 16;                     // so many turns (of both), then it goes faster and faster
export const EMBERS = 0.3;                  // burning takes less from somebody so big
export const ANGER = [1, 1.08, 1.16];       // how hard it hits in each part
export const SIGNS = {
  aim: { name: ['It looks at one of you', '盯住一个'], text: ['Jump aside, or send another.', '躲开，或换一个伙伴。'], by: { dodge: 0, dazzle: 0, swap: 0.22 }, rest: { guard: 0.8 } },
  wide: { name: ['It takes a deep breath', '深深吸气'], text: ['Shield or cover up.', '举起护盾或防守。'], by: { guard: 0.24 }, rest: {} },
  heavy: { name: ['It rears up', '高高立起'], text: ['Push it over, or make it stiff or sleepy.', '推倒它，或让它僵硬、困倦。'], by: {}, rest: { guard: 0.75 } }, // stopped before it comes, see `stops`
};

// ---- the moves. As in moves.js; `great`: the sign that comes a turn before it. No chances: what it does, it does every time.
const M = (id, family, name, look, power, wait, effect, text, great = null) => ({ id, family, name, look, power, uses: 99, wait, effect, text, ...(great ? { great } : {}) });
const MOVES_OF = {
  nian: [
    M('g_claw', 'ember', ['Coal Claw', '炭爪'], 'strike', 66, 100, null, ['A claw as big as a cart.', '像车一样大的爪子。']),
    M('g_soot', 'ember', ['Soot Cloud', '煤烟鬃'], 'wave', 48, 96, { status: 'burn', chance: 1 }, ['Its mane smokes, everything gets hot.', '鬃毛冒烟，四周发烫。']),
    M('g_horn', 'stone', ['Horn Charge', '角撞'], 'dash', 72, 108, { push: 22 }, ['Horns first, walls later.', '先是角，然后是墙。']),
    M('g_furnace', 'ember', ['Furnace Maw', '炉口'], 'beam', 165, 100, null, ['All that glows inside it, in one breath.', '把体内的火一口气吐出来。'], 'wide'),
    M('g_pounce', 'dusk', ['Ancient Leap', '古兽扑'], 'strike', 175, 100, null, ['It leaps on the one it looks at.', '扑向它盯住的那一个。'], 'aim'),
  ],
  krakel: [
    M('g_legs', 'stone', ['Hundred Legs', '百足踏'], 'strike', 66, 98, { hits: 3 }, ['Tick, tick, tick, right over you.', '哒哒哒，从你身上踏过。']),
    M('g_tiles', 'stone', ['Rain of Tiles', '瓦雨'], 'rain', 60, 100, { down: 'defense' }, ['Roof tiles, out of the dark above you.', '瓦片从头顶的黑暗里落下。']),
    M('g_rattle', 'storm', ['Rattle Tail', '响尾'], 'wave', 52, 92, { push: 26 }, ['A sound you feel in your knees.', '那声音让膝盖发软。']),
    M('g_coil', 'stone', ['Coil', '缠绞'], 'dash', 170, 100, null, ['It curls around the one it looks at.', '把它盯住的那一个紧紧缠住。'], 'aim'),
    M('g_roof', 'stone', ['Cave-In', '塌顶'], 'rain', 185, 104, null, ['It lets itself drop from the ceiling.', '从屋顶整个砸下来。'], 'heavy'),
  ],
  diepbek: [
    M('g_teeth', 'tide', ['Needle Teeth', '针齿'], 'strike', 68, 100, null, ['You only see them when the light goes out.', '灯灭了才看得见。']),
    M('g_lure', 'dusk', ['Luring Light', '诱灯'], 'song', 46, 92, { down: 'power' }, ['So pretty that you forget to strike.', '美得让你忘了出手。']),
    M('g_cold', 'tide', ['Cold Current', '寒流'], 'wave', 58, 98, { status: 'soak', chance: 1 }, ['Water from where the sun never comes.', '来自不见天日之处的水。']),
    M('g_gulp', 'dusk', ['Black Bite', '黑吞'], 'dash', 172, 100, null, ['It snaps at whoever stands in its light.', '一口咬向站在灯光里的那一个。'], 'aim'),
    M('g_flood', 'tide', ['The Lake Rises', '湖起'], 'wave', 172, 102, null, ['The whole lake, all at once.', '整片湖水一下子扑来。'], 'wide'),
    M('g_maw', 'tide', ['Whirlpool', '渊涡'], 'wave', 190, 106, null, ['Everything flows to its mouth.', '一切都流向它的嘴。'], 'heavy'),
  ],
  donderwiek: [
    M('g_talon', 'storm', ['Lightning Claw', '电爪'], 'strike', 70, 96, null, ['You only hear it when it is gone.', '等你听见，它已经飞走了。']),
    M('g_gale', 'storm', ['Downdraft', '下击风'], 'wave', 54, 90, { down: 'speed' }, ['Nobody runs fast against this wind.', '顶着这阵风，谁也跑不快。']),
    M('g_hail', 'tide', ['Hail Feathers', '雹羽'], 'rain', 64, 98, { hits: 4 }, ['Feathers of ice, as long as an arm.', '手臂一样长的冰羽毛。']),
    M('g_stoop', 'storm', ['Skyfall', '天坠'], 'dash', 178, 98, null, ['Out of the clouds, straight at the one it looks at.', '从云里直直扑向它盯住的那一个。'], 'aim'),
    M('g_thunder', 'storm', ['Thunderclap', '雷震翼'], 'rain', 176, 100, null, ['One beat of both wings.', '双翼一振。'], 'wide'),
    M('g_eye', 'tide', ['The Whole Storm', '风暴之心'], 'rain', 196, 106, null, ['It pulls the storm together, and lets go.', '把整场风暴收拢，再放开。'], 'heavy'),
  ],
  holle: [
    M('g_glaive', 'stone', ['Jade Blade', '玉刃'], 'strike', 72, 98, null, ['A tail like a sword.', '尾巴像一把剑。']),
    M('g_empty', 'dusk', ['Emptiness', '空'], 'song', 54, 92, { down: 'defense' }, ['You look into his helmet. There is nobody.', '你望进头盔里，里面没有人。']),
    M('g_moon', 'dusk', ['Moon Breath', '月息'], 'beam', 66, 100, { drain: 0.25 }, ['Cold light that pulls at you.', '冷冷的光，把你往里拉。']),
    M('g_edict', 'dusk', ['Imperial Judgment', '帝诏'], 'beam', 182, 98, null, ['He points at one of you.', '他指向其中一个。'], 'aim'),
    M('g_eclipse', 'dusk', ['Eclipse', '月蚀'], 'wave', 182, 100, null, ['The light goes out, everywhere.', '所有的光都熄灭了。'], 'wide'),
    M('g_palace', 'stone', ['The Palace Falls', '宫阙倾'], 'rain', 200, 106, null, ['He lifts the whole hall.', '他举起整座大殿。'], 'heavy'),
  ],
};
export const GIANT_MOVES = Object.values(MOVES_OF).flat();

// ---- who they are.
//   like: the animal that stands in while its own model is not there · size: how high it stands, m · r: half its width on the ground
//   life: how many times the health of somebody of its level · base: the four numbers of a grown one, as in species.js · hide: a harder hide than HIDE
//   hint: for the book, where to look when you have not met it yet · note: a line about it when you have
//   parts: family (so its weak side), opens: what opens the weak place beside the right answer
//     { status } it gets this · { push } it is pushed · { down } something of it goes down · { pierce } a blow that goes through armour · { song }
//     open: for so many of its turns · dance: its moves in order, over and over; '!' before a great blow: first the sign, then the blow
//   gives: the first time it bows · hints: after three times losing, about the part where you were
const G = (id, name, family, level, more) => ({ id, name, family, level, stage: 1, temper: 'brave', moves: MOVES_OF[id].map(m => m.id), ...more });
export const GIANTS = [
  G('nian', ['The Old Nian', '老年兽'], 'ember', 34, {
    hint: ['It sleeps in a ring of cut stones, south of the eastern lake.', '它睡在东湖南边的一圈石阵里。'], note: ['So old that the red paper was named after it, or so it says.', '它说，红纸是因它而来的。'],
    rig: 'quad', like: 'mosso', size: 5.4, r: 2.6, glow: '#ff7a2c', life: 1.75, base: { health: 138, power: 272, defense: 68, speed: 62 },
    parts: [
      { family: 'ember', opens: { status: 'soak' }, open: 2, dance: ['g_claw', '!g_furnace', 'g_soot', 'g_claw', '!g_furnace'] },
      { family: 'stone', opens: { status: 'root' }, open: 2, dance: ['g_horn', '!g_pounce', 'g_claw'] },
      { family: 'ember', opens: { status: 'soak' }, open: 2, dance: ['g_soot', '!g_furnace', 'g_horn', '!g_pounce'] },
    ],
    hints: [['Water puts out its coals. A deep breath? Shield up.', '水能浇灭他的炭火。他深吸气时，举盾。'], ['Now it is stone. Does it look at one? Switch.', '现在他是石头。他盯住一个时，换人。'], ['Watch its chest and its eyes. Each needs its own answer.', '看他的胸口和眼睛，应对各不相同。']],
    gives: { thing: 'nianbell', stones: { amber: 6, star: 2 } } }),
  G('krakel', ['Krakel', '瓦蜈蚣'], 'stone', 36, {
    hint: ['Listen for the ticking, deep under the mountain.', '听，山底下哪里在哒哒响。'], note: ['Every tile on its back comes from another roof.', '背上每片瓦都来自不同的屋顶。'],
    rig: 'serpent', like: 'dakko', size: 6, r: 3.2, glow: '#7ff0b4', life: 2.1, base: { health: 142, power: 295, defense: 76, speed: 60 },
    parts: [
      { family: 'stone', opens: { push: true }, open: 2, dance: ['g_legs', '!g_coil', 'g_tiles'] },
      { family: 'storm', opens: { down: true }, open: 2, dance: ['g_rattle', '!g_roof', 'g_legs'] },
      { family: 'stone', opens: { push: true }, open: 2, dance: ['g_tiles', '!g_roof', 'g_rattle', '!g_coil'] },
    ],
    hints: [['Its tiles are loose. Give it a push.', '他的瓦片松了，推他一把。'], ['Does it rear up? Push, or make it nod off.', '他立起来时，推他，或让他犯困。'], ['Tiles wear down. Rearing up means push, looking means switch.', '瓦片会磨薄。立起就推，盯住就换。']],
    gives: { thing: 'tiledrum', stones: { jade: 8, star: 2 } } }),
  G('diepbek', ['Diepbek', '渊灯兽'], 'tide', 38, {
    hint: ['A little lamp, far away on black water.', '黑水上，远远一盏小灯。'], note: ['It collects little lights, because it is afraid of the dark.', '它收集灯光，因为它怕黑。'],
    rig: 'float', like: 'zijdra', size: 6, r: 3.2, glow: '#ffd9a0', life: 1.5, base: { health: 146, power: 250, defense: 72, speed: 63 },
    parts: [
      { family: 'dusk', opens: { status: 'dazzle' }, open: 2, dance: ['g_lure', '!g_gulp', 'g_teeth'] },
      { family: 'tide', opens: { status: 'root' }, open: 2, dance: ['g_cold', '!g_flood', 'g_teeth'] },
      { family: 'tide', opens: { status: 'dazzle' }, open: 2, dance: ['g_teeth', '!g_maw', 'g_cold', '!g_gulp'] },
    ],
    hints: [['It lives by its little lamp. Blind it.', '他靠那盏小灯。让他眼花。'], ['The whole lake is coming. Shield up, and hold it down.', '整片湖水要来了。举盾，再缠住他。'], ['You can stop the whirlpool: push, or make it stiff.', '漩涡可以打断：推他，或让他僵硬。']],
    gives: { thing: 'deeplamp', stones: { jade: 6, star: 3 } } }),
  G('donderwiek', ['Donderwiek', '雷鹏'], 'storm', 40, {
    hint: ['Climb until the weather is below you.', '一直爬，爬到天气在你脚下。'], note: ['Where it sleeps it is always quiet.', '它睡觉的地方，总是很安静。'],
    rig: 'flyer', like: 'vliero', size: 8, r: 4, glow: '#ffe98a', life: 1.55, hide: 0.25, base: { health: 144, power: 184, defense: 70, speed: 70 },
    parts: [
      { family: 'storm', opens: { status: 'stone' }, open: 2, dance: ['g_talon', '!g_stoop', 'g_gale'] },
      { family: 'tide', opens: { status: 'root' }, open: 2, dance: ['g_hail', '!g_thunder', 'g_talon'] },
      { family: 'storm', opens: { status: 'stone' }, open: 2, dance: ['g_gale', '!g_stoop', 'g_hail', '!g_eye', 'g_talon', '!g_thunder'] },
    ],
    hints: [['Heavy wings fall. Make it stiff.', '翅膀一重就掉下来。让他僵硬。'], ['Now it is rain. Tie it down, storm hits hard.', '现在他是雨。缠住他，用风打他。'], ['Three signs: aside, shield, stop. Not in that order.', '三种征兆：躲开、举盾、打断，但顺序会变。']],
    gives: { thing: 'thundervane', stones: { amber: 6, star: 4 } } }),
  G('holle', ['The Hollow Emperor', '空甲龙'], 'dusk', 42, {
    hint: ['Four lights, one door.', '四盏灯，一扇门。'], note: ['A suit of armor waiting for its emperor.', '一副等着皇帝归来的盔甲。'],
    rig: 'serpent', like: 'inkra', size: 9, r: 3.6, glow: '#cfe0ff', life: 1.75, base: { health: 146, power: 199, defense: 78, speed: 68 },
    parts: [
      { family: 'stone', opens: { pierce: true, down: true }, open: 2, dance: ['g_glaive', '!g_eclipse', 'g_empty', '!g_edict'] },
      { family: 'dusk', opens: { song: true }, open: 2, dance: ['g_moon', '!g_palace', 'g_glaive', '!g_eclipse'] },
      { family: 'dusk', opens: {}, open: 2, dance: ['g_empty', '!g_edict', 'g_moon', '!g_palace', 'g_glaive', '!g_eclipse'] },
    ],
    hints: [['Armor wears down. Grind it, or shine right through it.', '盔甲会磨损。磨它，或用光穿过去。'], ['Inside it is quiet. Sing.', '里面很安静。唱歌吧。'], ['Only the right answer opens him now.', '现在只有正确的应对能打开他。']],
    gives: { thing: 'moonhelm', stones: { star: 8 } } }),
];
export const GIANT = Object.fromEntries([...GIANTS, ...WILD_GIANTS, ...KEEP_LORDS].map(g => [g.id, g])); // WILD_GIANTS: to be looked up here, but none of the five
export const GIANT_THINGS = GIANTS.map(g => g.gives.thing); // for the camp, besides THINGS in core.js
export const AGAIN = { stones: { amber: 2, jade: 2 } }, AGAIN_AFTER = 20 * 36e5; // it may be played again as often as you like; that brings something once in so long
export const ALL_FIVE = { people: 'masker' }; // when the last of the five has bowed: who comes to you then (core.js puts it in `owned.people`)
export const HINT_AFTER = 3; // so many times losing, and it gives a hint
export const HINT_ORDER = ['Try another friend in front. That changes everything.', '换一个伙伴打头阵，局面会完全不同。']; // every other time after that: a team that never wins mostly does with somebody else in front
export const NEAR = 60 * 6e4; // so long after you stepped into its lair you may begin
export const FIRST_FOUR = GIANTS.slice(0, 4).map(g => g.id); // these have to bow before the last one wakes
// as species.js wants it. Not in SPECIES: they live in no meadow and stand in no book
export const GIANT_KINDS = [...GIANTS, ...WILD_GIANTS].map(g => ({ id: g.id, family: g.family, role: 'attacker', rarity: 'mythic', rig: g.rig, ability: null, grows: { level: 99 }, times: {}, weather: {}, homes: {}, giant: true, hint: g.hint, note: g.note, stages: [0, 1].map(() => ({ name: g.name, base: g.base, size: g.size, r: g.r })) }));
// THE HUNDRED WICKS: the demons of the castle mode. Only their bodies: what they do stands in combat/rt_demons.js and rt_demon_boss.js. In no list, book or wild place.
// id, name, family, how the stand-in moves, height in metres, half its width
const demon = (id, en, zh, family, rig, tall, r) => ({ id, family, role: 'attacker', rarity: 'mythic', rig, ability: null, grows: { level: 99 }, times: {}, weather: {}, homes: {}, demon: true, tall, stages: [0, 1].map(() => ({ name: [en, zh], base: { health: 100, power: 100, defense: 60, speed: 60 }, size: tall / 1.21, r })) });
export const DEMON_KINDS = [
  demon('wickimp', 'Tallow Imp', '烛油小鬼', 'ember', 'hopper', 1.25, .3), demon('wickblister', 'Blister Wick', '胀烛鬼', 'ember', 'hopper', 1.4, .45), demon('wickcantor', 'Hollow Cantor', '空面咏者', 'dusk', 'float', 1.8, .36),
  demon('wickslag', 'Slaghorn', '熔渣角魔', 'stone', 'hopper', 1.9, .55), demon('wicktoller', 'Bronze Toller', '铜钟巨汉', 'stone', 'hopper', 2.9, .8), demon('wicklamp', 'Gravelamp', '提灯唤骨者', 'dusk', 'float', 2.3, .42),
  demon('wickpurse', 'Purse Gremlin', '吞金小鬼', 'ember', 'hopper', 1.2, .34), demon('wickwarden', 'Bell Warden', '钟盾卫', 'stone', 'hopper', 1.9, .55), demon('wicktwin', 'Twincast', '双生蜡魔', 'ember', 'hopper', 2, .45),
  demon('wickkite', 'Ash Kite', '灰翼魔', 'storm', 'flyer', 1.5, .45), demon('knell', 'Old Knell', '裂钟老魔', 'stone', 'hopper', 4.6, 1.4), demon('ozmarel', 'Ozmarel, the Wax Magistrate', '蜡冠判官', 'ember', 'hopper', 5.2, 1.4),
  demon('vhorrak', 'Vhorrak, the Walking Kiln', '窑心魔', 'ember', 'hopper', 6, 1.7), demon('vesper', 'Pale Vesper', '白面祭司', 'dusk', 'float', 4.2, 1),
  demon('halberdier', 'Ash Halberdier', '灰烬戟卫', 'stone', 'hopper', 2.9, .6), demon('wickcrawl', 'Tallow Crawler', '蜡爬魔', 'ember', 'quad', 1.3, .6), demon('wickstilt', 'Cage Stilter', '锁笼高跷魔', 'ember', 'hopper', 3.3, .5), // only in the castle: combat/rt_castle.js
];
// THE HERD: a wild foe and nothing else. It lives in one home that says `herd` (wilds.js) and is met and fought like any wild animal, but it is nobody's friend: no page in the
// book, no stroking, no count of beaten ones, no Echo. `foe` says so to everybody who asks. Its name plate is that of every other animal.
const foe = (k, note, health, power, defense, speed) => ({ ...k, rarity: 'uncommon', demon: undefined, foe: true, wild: 1, note, stages: k.stages.map(s => ({ ...s, base: { health, power, defense, speed } })) });
export const FOE_KINDS = [
  foe(demon('mooguard', 'Mooguard', '牛头卫', 'stone', 'hopper', 2.45, .62), ['It guards the Horned Gate and the road to 牛肉面. Listen for the bell.', '它守着牛角关，守着通往牛肉面的路。先听见铃声。'], 128, 78, 66, 40),
  // the other ranks of the Horned Kingdom (combat/rt_ranks.js): one body, bent, each with its own armour and weapon (art/sky/forge/herd.py)
  foe(demon('hornlance', 'Hornlance', '牛角枪卫', 'stone', 'hopper', 2.6, .58), ['Long legs, long spear. It reaches far, but only straight ahead.', '腿长枪更长。刺得很远，但只刺正前方。'], 112, 80, 60, 52),
  foe(demon('ironyoke', 'Ironyoke', '铁牛重卫', 'stone', 'hopper', 2.5, .78), ['All iron and very slow. When the hammer sticks in the ground, it is your turn.', '浑身铁甲，动作很慢。锤子陷进地里，就轮到你了。'], 150, 86, 84, 28),
  foe(demon('horncaptain', 'Horncaptain', '牛角统领', 'stone', 'hopper', 2.95, .68), ['It leads a patrol. Two banners on its back, and a blade like the moon.', '它带领巡逻队。背插两面旗，刀像一弯月。'], 146, 88, 70, 44),
];
// Nobody's friend either, and all over the big lands (places/foes.js). pace: how it walks and runs · sees: from how far it notices you · hides: it stands or lies quite still, as if it were a thing, until you are near.
const only = (id, en, zh, family, rig, tall, r, [health, power, defense, speed], more) => { const k = demon(id, en, zh, family, rig, tall, r); return { ...k, rarity: 'uncommon', demon: undefined, foe: true, wild: 1, ...more, stages: k.stages.map(s => ({ ...s, base: { health, power, defense, speed } })) }; };
FOE_KINDS.push(
  only('brinehound', 'Brinehound', '盐鬃犬', 'tide', 'quad', 1.5, .5, [96, 84, 52, 84], { pace: [.9, 4.4], sees: 6.4, note: ['The sea took it, and it came back hungry. Where one lifts its head, the others do too.', '大海带走了它，它又饿着肚子回来了。一只抬头，其余的也会抬头。'] }),
  only('wreckclaw', 'Wreckclaw', '沉船蟹', 'stone', 'crab', 1.55, .85, [136, 84, 84, 30], { pace: [.55, 2.1], sees: 4.2, hides: true, note: ['A wreck with a lamp still burning in it. Wrecks do not breathe.', '一艘还亮着灯的沉船。可沉船不会呼吸。'] }),
  only('reedwraith', 'Reedwraith', '苇鬼', 'dusk', 'bird', 2.3, .5, [98, 82, 54, 62], { pace: [.6, 2.8], sees: 4, hides: true, note: ['Count the reeds. One of them is looking at you.', '数一数芦苇。其中一根正看着你。'] }),
  only('leafreaper', 'Leafreaper', '枫镰螳', 'bloom', 'quad', 1.95, .6, [100, 90, 54, 76], { pace: [.6, 3.4], sees: 5.2, note: ['It rocks like a branch in the wind. There is no wind.', '它像风中的树枝一样摇晃。可是没有风。'] }),
  only('thornboar', 'Thornboar', '荆棘野猪', 'bloom', 'quad', 1.45, .65, [112, 88, 62, 66], { pace: [.8, 3.8], sees: 5.4, note: ['An old hedge grew into it. Neither of the two let go.', '老树篱长进了它的身体，谁也不肯松开谁。'] }),
  only('eavesfang', 'Eavesfang', '檐角兽', 'stone', 'quad', 1.8, .65, [124, 90, 78, 48], { pace: [.6, 2.9], sees: 4, hides: true, note: ['One statue too many stands in this garden.', '这座花园里，多了一尊石像。'] }),
  only('shroudwing', 'Shroudwing', '幽帷蛾', 'dusk', 'float', 1.75, .5, [92, 88, 50, 78], { pace: [.8, 3.3], sees: 5, note: ['Its wings are somebody\'s best cloth. You never hear it.', '它的翅膀是谁最好的一块布。你听不见它飞来。'] }),
  only('weirfang', 'Weirfang', '堰牙鳗', 'tide', 'serpent', 1.65, .6, [108, 90, 58, 72], { pace: [.8, 3.5], sees: 5.2, note: ['Something long lives under the weir. At night it comes out to look.', '水堰下住着长长的东西，夜里会出来看看。'] }),
  only('shearlynx', 'Shearlynx', '剪篱猞猁', 'bloom', 'quad', 1.45, .55, [90, 96, 52, 86], { pace: [.9, 4.2], sees: 6, note: ['The gardener left. The hedge kept the shears.', '园丁走了，树篱留下了剪刀。'] }),
  only('hollowmount', 'Hollowmount', '空心木马', 'ember', 'quad', 1.85, .65, [116, 92, 66, 58], { pace: [.8, 3.6], sees: 5, note: ['You can still hear its music, very slowly. Do not get on.', '还能听见它的音乐，很慢很慢。千万别骑上去。'] }),
);
export const giantTeam = id => { const g = GIANT[id]; return [{ id: `giant.${id}`, species: id, stage: 1, level: g.level, temper: g.temper, hue: 'plain' }]; }; // `theirs` for createField

// ------------------------------------------------------------------------------------------------ the rules of it (used by field.js)
// what it remembers during a fight. sign: { move, shape, at: who stood in front then } | null; open: its turns until the weak place closes
export const newGiant = () => ({ part: 0, parts: 3, sign: null, open: 0, step: 0 });
export function levelsOf(u, x) { // u hits x, one of them is a giant: what the levels between them do, on top of the numbers themselves
  const d = u.giant ? x.level - u.level : u.level - x.level, k = d < 0 ? UNDER * d : -OVER * d; return Math.max(0.4, u.giant ? 1 - k : 1 + k);
}
export const partOf = u => GIANT[u.species].parts[u.giant.part];
export const floorOf = u => Math.round(u.max * (2 - u.giant.part) / 3); // where this part of its health ends
// What the one in front does about the great blow, and what is left of it then. right: that was the answer
export function answerTo(u, x) {
  const s = u.giant.sign, S = SIGNS[s.shape], has = { dodge: x.dodge > 0, dazzle: u.status?.id === 'dazzle', swap: x.i !== s.at, guard: !!x.guard || x.shield > 0 };
  let best = { by: null, k: 1, right: false };
  for (const [l, right] of [[S.by, true], [S.rest, false]]) for (const k in l) if (has[k] && l[k] < best.k) best = { by: k, k: l[k], right };
  return best;
}
export const stops = (M, status) => !!M.effect?.push || status === 'stone' || status === 'sleepy'; // what breaks off a heavy one
export function opensBy(u, M, got) { // does this move, that landed, open the weak place? got: the status it gave
  const o = partOf(u).opens, f = M.effect ?? {};
  return !!((o.status && got === o.status) || (o.push && f.push) || (o.down && f.down) || (o.pierce && f.pierce) || (o.song && M.look === 'song'));
}

// ---- a clever friend against a giant: for F.advice(). It counts everything in the giant's health: what a choice takes from it, minus
// what it costs you. X: what field.js lends { u, x, now, bench, span, foresee, MOVES, STYLES, SWAP }
export function giantAdvice(X) {
  const { u, x, now, bench, span, foresee, MOVES, STYLES, SWAP } = X, g = x.giant, S = g.sign, P = partOf(x), team = [u, ...bench], all = x.max / Math.max(1, team.reduce((n, o) => n + o.max, 0)) * 1.1; // one health of yours is worth so much of its health
  const usual = o => { let n = 0, k = 0; for (const id of new Set(P.dance)) if (id[0] !== '!') { n += foresee(x, o, MOVES[id], 'normal').n; k += span(x, MOVES[id].wait); } return n / k; }; // what it does to this one, per unit of time
  const fear = (o, k = 1) => (S ? Math.min(o.hp, foresee(x, o, MOVES[S.move], 'normal', 1).n * k) + (foresee(x, o, MOVES[S.move], 'normal', 1).n * k >= o.hp ? o.max * 0.25 : 0) : 0);
  const best = (o, open) => { let v = 0; for (const m of o.moves) { const q = MOVES[m.id]; if (m.left > 0 && q.power) { const w = foresee(o, x, q, 'normal'), n = w.n * w.hit / w.wait * (open === undefined ? 1 : (open ? OPEN : HIDE) / (g.open ? OPEN : HIDE)); if (n > v) v = n; } } return v; };
  const turn = span(x, 100), strong = Math.max(...team.map(o => best(o, true))), gain = (strong - best(u, false)) * turn * P.open * 0.62, S1 = S && SIGNS[S.shape];
  function worth(o, m, style, came) { // o does move m; came: it stands here since the sign (so an `aim` misses it)
    const q = MOVES[m], w = foresee(o, x, q, style), f = q.effect ?? {}, y = STYLES[style], before = now + w.wait >= x.at, land = q.power || w.status || f.push || f.down;
    let v = Math.min(w.n * w.hit, x.hp - (g.part < 2 ? floorOf(x) : 0)) + (w.tires ? x.max * 0.1 : 0), k = came && S?.shape === 'aim' ? S1.by.swap : 1, opens = 0, stopped = 0;
    const got = w.status ? w.status.chance * w.hit : 0;
    if (S) {
      if (S.shape === 'heavy') stopped = f.push ? w.hit : w.status && stops(q, w.status.id) ? got : 0;
      if (S.shape === 'aim') { if (f.dodge && before) k = 0; if (w.status?.id === 'dazzle') k *= 1 - got; if (x.status?.id === 'dazzle' || o.dodge) k = 0; }
      if (S.shape === 'wide' && (((f.guard || w.shield) && before) || o.shield > 0)) k = S1.by.guard;
      if (S.shape !== 'wide' && f.guard && before) k = Math.min(k, S1.rest.guard);
      if (before) { v -= fear(o, k) * (1 - stopped) * all; if (k < 0.3) opens = 0.85; } else v -= fear(o, k) * (1 - stopped) * all * 0.55;
      opens = Math.max(opens, stopped);
    }
    if (!g.open) { const by = opensBy(x, q, w.status?.id) ? (P.opens.status && w.status?.id === P.opens.status ? got : land ? w.hit : 0) : 0; opens = Math.max(opens, by); }
    v += opens * gain * (g.open > 1 ? 0.35 : 1);
    if (w.status) v += got * { burn: 0.03, soak: 0.12, root: 0.1, dazzle: 0.14, stone: 0.14, sleepy: 0.5 }[w.status.id] * (w.status.id === 'soak' ? best(o) * turn * 6 : usual(o) * turn * 2.6 * all);
    if (f.push) v += w.push * usual(o) * all * w.hit;
    if (w.heal) v += Math.min(w.heal, o.max - o.hp) * all * (o.left < 0.75 ? 1 : 0.5);
    if (f.healAll) for (const b of bench) v += Math.min(f.healAll * y.power * b.max, b.max - b.hp) * all * 0.8;
    if (w.shield && !o.shield) v += w.shield * all * 0.8;
    if (f.guard && !S && before) v += (1 - f.guard) * y.power * usual(o) * turn * all + (f.thorns ?? 0) * usual(o) * turn * 0.3;
    if (f.dodge && !S && before) v += 0.65 * usual(o) * turn * all;
    if (f.drain) v += Math.min(w.n * f.drain, o.max - o.hp) * all;
    if (f.up === 'power' && o.lifts.power <= 1) v += best(o) * turn * 0.75; if (f.up === 'speed' && o.lifts.speed <= 1) v += best(o) * turn * 0.5; if (f.up === 'defense' && o.lifts.defense <= 1) v += usual(o) * turn * 0.4 * all;
    if (f.down === 'power' && !x.lifts.power) v += usual(o) * turn * 0.5 * all; if (f.down === 'defense' && !x.lifts.defense) v += best(o) * turn * 0.5;
    return v - w.wait * usual(o) * all;
  }
  const top = (o, came) => { let v = -1e9, c = { move: 'breathe', style: 'normal' }; for (const m of o.moves) for (const style in STYLES) if (m.left >= STYLES[style].breath) { const n = worth(o, m.id, style, came); if (n > v) { v = n; c = { move: m.id, style }; } } return { v, c }; };
  if (X.forced) return { change: bench.reduce((a, b) => (top(b, true).v + b.hp * all * 0.25 > top(a, true).v + a.hp * all * 0.25 ? b : a)).i }; // somebody is tired: who now?
  const stay = top(u, !!S && u.i !== S.at); let choice = stay.c, v = stay.v;
  if (u.status?.id !== 'root') for (const o of bench) { // send another: costs a turn, and it takes what comes
    const w = span(o, SWAP), before = now + w >= x.at, aim = S?.shape === 'aim' && o.i !== S.at, k = aim ? S1.by.swap : 1, hp = o.hp - (S && before ? fear(o, k) : 0); if (hp <= 0) continue;
    const later = Math.max(0, top({ ...o, left: hp / o.max, hp, dodge: 0, guard: null }, true).v + (S ? fear(o, S.shape === 'aim' ? S1.by.swap : 1) * all : 0)) - Math.max(0, stay.v + (S ? fear(u) * all : 0)) * (u.here > 0 ? 1 : 1.6);
    const n = -w * usual(o) * all * 0.9 - (S ? fear(o, k) * all * (before ? 1 : 0.5) : 0) + (aim && before ? gain * 0.8 : 0) + Math.min(gain, later * 1.6) * 0.8;
    if (n > v) { v = n; choice = { change: o.i }; }
  }
  return choice;
}
