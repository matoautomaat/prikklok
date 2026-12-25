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

// ECHO ISLES: Bellhart, the stag of Bellwater Reach, as data. It is no part of the five of the dark mountain (giants.js: GIANTS): it opens no door
// there, does not count for "all five", and only fights in real time. land: where it lives. core: the dust in its bell, with every win.
export const BELLHART = {
  id: 'bellhart', name: ['Bellhart', '钟鹿'], family: 'storm', level: 25, stage: 1, temper: 'brave', moves: [], land: 'bellwater', realtime: true, core: 12,
  hint: ['Listen for a bell behind the cliffs.', '听，崖后有钟声。'], note: ['It carries the bells of a tower that fell.', '它角上挂着倒塌钟塔的两口钟。'],
  rig: 'quad', like: 'mosso', size: 7.3, r: 2.4, glow: '#ffd98a', life: 1.6, base: { health: 142, power: 210, defense: 70, speed: 68 },
  parts: [1, 2, 3].map(() => ({ family: 'storm', opens: {}, open: 2, dance: [] })),
  hints: [['It lifts one side of its antlers. Go there.', '它会抬起一边的角，往那边躲。'], ['Remember where the hoof came down. The bell rings there next.', '记住蹄子落下的地方，钟声会在那里响起。'], ['Hit its neck and a bell goes quiet for a while.', '攻击它的脖子，能让一口钟安静一阵。']],
  gives: { stones: { amber: 6, star: 2 } },
};
export const HIDE = 0.3, OPEN = 2.6;         // what is left of a blow on its hide; and on the weak place
export const HEAVY = 0.45;                  // a push moves somebody so big less
const UNDER = 0.03, OVER = 0.02;            // levels. Too young: every level counts double. Stronger than it: then it gives more too, so it stays a giant
export const LONG = 16;                     // so many turns (of both), then it goes faster and faster
export const EMBERS = 0.3;                  // burning takes less from somebody so big
export const ANGER = [1, 1.08, 1.16];       // how hard it hits in each part
export const SIGNS = {
  aim: { name: ['Hij kijkt naar één', '盯住一个'], text: ['Spring opzij, of stuur een ander.', '躲开，或换一个伙伴。'], by: { dodge: 0, dazzle: 0, swap: 0.22 }, rest: { guard: 0.8 } },
  wide: { name: ['Hij ademt diep in', '深深吸气'], text: ['Schild of dekking omhoog.', '举起护盾或防守。'], by: { guard: 0.24 }, rest: {} },
  heavy: { name: ['Hij richt zich op', '高高立起'], text: ['Duw hem om, of maak hem stijf of slaperig.', '推倒它，或让它僵硬、困倦。'], by: {}, rest: { guard: 0.75 } }, // stopped before it comes, see `stops`
};

// ---- the moves. As in moves.js; `great`: the sign that comes a turn before it. No chances: what it does, it does every time.
const M = (id, family, name, look, power, wait, effect, text, great = null) => ({ id, family, name, look, power, uses: 99, wait, effect, text, ...(great ? { great } : {}) });
const MOVES_OF = {
  nian: [
    M('g_claw', 'ember', ['Kolenklauw', '炭爪'], 'strike', 66, 100, null, ['Een klauw zo groot als een kar.', '像车一样大的爪子。']),
    M('g_soot', 'ember', ['Roetwolk', '煤烟鬃'], 'wave', 48, 96, { status: 'burn', chance: 1 }, ['Zijn manen walmen, alles wordt heet.', '鬃毛冒烟，四周发烫。']),
    M('g_horn', 'stone', ['Hoornstoot', '角撞'], 'dash', 72, 108, { push: 22 }, ['Horens eerst, muren achteraf.', '先是角，然后是墙。']),
    M('g_furnace', 'ember', ['Ovenmuil', '炉口'], 'beam', 165, 100, null, ['Alles wat in hem gloeit, in één adem.', '把体内的火一口气吐出来。'], 'wide'),
    M('g_pounce', 'dusk', ['Oude sprong', '古兽扑'], 'strike', 175, 100, null, ['Hij springt op wie hij aankijkt.', '扑向它盯住的那一个。'], 'aim'),
  ],
  krakel: [
    M('g_legs', 'stone', ['Honderd poten', '百足踏'], 'strike', 66, 98, { hits: 3 }, ['Tik, tik, tik, over je heen.', '哒哒哒，从你身上踏过。']),
    M('g_tiles', 'stone', ['Pannenregen', '瓦雨'], 'rain', 60, 100, { down: 'defense' }, ['Dakpannen, uit het donker boven je.', '瓦片从头顶的黑暗里落下。']),
    M('g_rattle', 'storm', ['Ratelstaart', '响尾'], 'wave', 52, 92, { push: 26 }, ['Een geluid dat in je knieën zit.', '那声音让膝盖发软。']),
    M('g_coil', 'stone', ['Omknelling', '缠绞'], 'dash', 170, 100, null, ['Hij rolt zich om wie hij aankijkt.', '把它盯住的那一个紧紧缠住。'], 'aim'),
    M('g_roof', 'stone', ['Instorting', '塌顶'], 'rain', 185, 104, null, ['Hij laat zich van het plafond vallen.', '从屋顶整个砸下来。'], 'heavy'),
  ],
  diepbek: [
    M('g_teeth', 'tide', ['Naaldtanden', '针齿'], 'strike', 68, 100, null, ['Je ziet ze pas als het licht uitgaat.', '灯灭了才看得见。']),
    M('g_lure', 'dusk', ['Lokkend licht', '诱灯'], 'song', 46, 92, { down: 'power' }, ['Zo mooi dat je vergeet te slaan.', '美得让你忘了出手。']),
    M('g_cold', 'tide', ['Koude stroom', '寒流'], 'wave', 58, 98, { status: 'soak', chance: 1 }, ['Water van waar nooit zon komt.', '来自不见天日之处的水。']),
    M('g_gulp', 'dusk', ['Zwarte hap', '黑吞'], 'dash', 172, 100, null, ['Hij hapt naar wie in zijn licht staat.', '一口咬向站在灯光里的那一个。'], 'aim'),
    M('g_flood', 'tide', ['Het meer staat op', '湖起'], 'wave', 172, 102, null, ['Het hele meer, in één keer.', '整片湖水一下子扑来。'], 'wide'),
    M('g_maw', 'tide', ['Draaikolk', '渊涡'], 'wave', 190, 106, null, ['Alles stroomt naar zijn bek.', '一切都流向它的嘴。'], 'heavy'),
  ],
  donderwiek: [
    M('g_talon', 'storm', ['Bliksemklauw', '电爪'], 'strike', 70, 96, null, ['Je hoort hem pas als hij weg is.', '等你听见，它已经飞走了。']),
    M('g_gale', 'storm', ['Valwind', '下击风'], 'wave', 54, 90, { down: 'speed' }, ['Tegen deze wind loopt niemand hard.', '顶着这阵风，谁也跑不快。']),
    M('g_hail', 'tide', ['Hagelveren', '雹羽'], 'rain', 64, 98, { hits: 4 }, ['Veren van ijs, zo lang als een arm.', '手臂一样长的冰羽毛。']),
    M('g_stoop', 'storm', ['Hemelval', '天坠'], 'dash', 178, 98, null, ['Uit de wolken, recht op wie hij aankijkt.', '从云里直直扑向它盯住的那一个。'], 'aim'),
    M('g_thunder', 'storm', ['Donderslag', '雷震翼'], 'rain', 176, 100, null, ['Eén slag met beide vleugels.', '双翼一振。'], 'wide'),
    M('g_eye', 'tide', ['De hele storm', '风暴之心'], 'rain', 196, 106, null, ['Hij trekt de storm samen, en laat los.', '把整场风暴收拢，再放开。'], 'heavy'),
  ],
  holle: [
    M('g_glaive', 'stone', ['Jadekling', '玉刃'], 'strike', 72, 98, null, ['Een staart als een zwaard.', '尾巴像一把剑。']),
    M('g_empty', 'dusk', ['Leegte', '空'], 'song', 54, 92, { down: 'defense' }, ['Je kijkt in zijn helm. Er is niemand.', '你望进头盔里，里面没有人。']),
    M('g_moon', 'dusk', ['Maanadem', '月息'], 'beam', 66, 100, { drain: 0.25 }, ['Koud licht dat aan je trekt.', '冷冷的光，把你往里拉。']),
    M('g_edict', 'dusk', ['Keizerlijk oordeel', '帝诏'], 'beam', 182, 98, null, ['Hij wijst er één aan.', '他指向其中一个。'], 'aim'),
    M('g_eclipse', 'dusk', ['Verduistering', '月蚀'], 'wave', 182, 100, null, ['Het licht gaat uit, overal.', '所有的光都熄灭了。'], 'wide'),
    M('g_palace', 'stone', ['Het paleis valt', '宫阙倾'], 'rain', 200, 106, null, ['Hij tilt de hele zaal op.', '他举起整座大殿。'], 'heavy'),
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
  G('nian', ['De Oude Nian', '老年兽'], 'ember', 20, {
    hint: ['Hij slaapt waar men vroeger steen hakte.', '它睡在从前采石的地方。'], note: ['Zo oud dat het rode papier naar hem is vernoemd, zegt hij zelf.', '它说，红纸是因它而来的。'],
    rig: 'quad', like: 'mosso', size: 5.4, r: 2.6, glow: '#ff7a2c', life: 1.75, base: { health: 138, power: 272, defense: 68, speed: 62 },
    parts: [
      { family: 'ember', opens: { status: 'soak' }, open: 2, dance: ['g_claw', '!g_furnace', 'g_soot', 'g_claw', '!g_furnace'] },
      { family: 'stone', opens: { status: 'root' }, open: 2, dance: ['g_horn', '!g_pounce', 'g_claw'] },
      { family: 'ember', opens: { status: 'soak' }, open: 2, dance: ['g_soot', '!g_furnace', 'g_horn', '!g_pounce'] },
    ],
    hints: [['Water dooft zijn kolen. Diep inademen? Schild omhoog.', '水能浇灭他的炭火。他深吸气时，举盾。'], ['Nu is hij van steen. Kijkt hij naar één? Wissel.', '现在他是石头。他盯住一个时，换人。'], ['Let op zijn borst en op zijn ogen. Elk een ander antwoord.', '看他的胸口和眼睛，应对各不相同。']],
    gives: { thing: 'nianbell', stones: { amber: 6, star: 2 } } }),
  G('krakel', ['Krakel', '瓦蜈蚣'], 'stone', 23, {
    hint: ['Luister waar het tikt, diep onder de berg.', '听，山底下哪里在哒哒响。'], note: ['Elke pan op zijn rug komt van een ander dak.', '背上每片瓦都来自不同的屋顶。'],
    rig: 'serpent', like: 'dakko', size: 6, r: 3.2, glow: '#7ff0b4', life: 2.1, base: { health: 142, power: 295, defense: 76, speed: 60 },
    parts: [
      { family: 'stone', opens: { push: true }, open: 2, dance: ['g_legs', '!g_coil', 'g_tiles'] },
      { family: 'storm', opens: { down: true }, open: 2, dance: ['g_rattle', '!g_roof', 'g_legs'] },
      { family: 'stone', opens: { push: true }, open: 2, dance: ['g_tiles', '!g_roof', 'g_rattle', '!g_coil'] },
    ],
    hints: [['Zijn pannen liggen los. Geef hem een duw.', '他的瓦片松了，推他一把。'], ['Richt hij zich op? Duw, of laat hem knikkebollen.', '他立起来时，推他，或让他犯困。'], ['Pannen slijten. Omhoog is duwen, kijken is wisselen.', '瓦片会磨薄。立起就推，盯住就换。']],
    gives: { thing: 'tiledrum', stones: { jade: 8, star: 2 } } }),
  G('diepbek', ['Diepbek', '渊灯兽'], 'tide', 26, {
    hint: ['Een lampje, ver weg op zwart water.', '黑水上，远远一盏小灯。'], note: ['Hij verzamelt lichtjes, omdat hij het donker eng vindt.', '它收集灯光，因为它怕黑。'],
    rig: 'float', like: 'zijdra', size: 6, r: 3.2, glow: '#ffd9a0', life: 1.5, base: { health: 146, power: 250, defense: 72, speed: 63 },
    parts: [
      { family: 'dusk', opens: { status: 'dazzle' }, open: 2, dance: ['g_lure', '!g_gulp', 'g_teeth'] },
      { family: 'tide', opens: { status: 'root' }, open: 2, dance: ['g_cold', '!g_flood', 'g_teeth'] },
      { family: 'tide', opens: { status: 'dazzle' }, open: 2, dance: ['g_teeth', '!g_maw', 'g_cold', '!g_gulp'] },
    ],
    hints: [['Hij leeft van zijn lampje. Verblind hem.', '他靠那盏小灯。让他眼花。'], ['Het hele meer komt. Schild omhoog, en houd hem vast.', '整片湖水要来了。举盾，再缠住他。'], ['De draaikolk kun je stoppen: duw of maak hem stijf.', '漩涡可以打断：推他，或让他僵硬。']],
    gives: { thing: 'deeplamp', stones: { jade: 6, star: 3 } } }),
  G('donderwiek', ['Donderwiek', '雷鹏'], 'storm', 28, {
    hint: ['Klim tot het weer onder je ligt.', '一直爬，爬到天气在你脚下。'], note: ['Waar hij slaapt is het altijd stil.', '它睡觉的地方，总是很安静。'],
    rig: 'flyer', like: 'vliero', size: 8, r: 4, glow: '#ffe98a', life: 1.55, hide: 0.25, base: { health: 144, power: 184, defense: 70, speed: 70 },
    parts: [
      { family: 'storm', opens: { status: 'stone' }, open: 2, dance: ['g_talon', '!g_stoop', 'g_gale'] },
      { family: 'tide', opens: { status: 'root' }, open: 2, dance: ['g_hail', '!g_thunder', 'g_talon'] },
      { family: 'storm', opens: { status: 'stone' }, open: 2, dance: ['g_gale', '!g_stoop', 'g_hail', '!g_eye', 'g_talon', '!g_thunder'] },
    ],
    hints: [['Zware vleugels vallen. Maak hem stijf.', '翅膀一重就掉下来。让他僵硬。'], ['Nu is hij regen. Bind hem vast, storm slaat raak.', '现在他是雨。缠住他，用风打他。'], ['Drie tekens: opzij, schild, stoppen. In die volgorde niet.', '三种征兆：躲开、举盾、打断，但顺序会变。']],
    gives: { thing: 'thundervane', stones: { amber: 6, star: 4 } } }),
  G('holle', ['De Holle Keizer', '空甲龙'], 'dusk', 30, {
    hint: ['Vier lichten, één deur.', '四盏灯，一扇门。'], note: ['Een harnas dat op zijn keizer wacht.', '一副等着皇帝归来的盔甲。'],
    rig: 'serpent', like: 'inkra', size: 9, r: 3.6, glow: '#cfe0ff', life: 1.75, base: { health: 146, power: 199, defense: 78, speed: 68 },
    parts: [
      { family: 'stone', opens: { pierce: true, down: true }, open: 2, dance: ['g_glaive', '!g_eclipse', 'g_empty', '!g_edict'] },
      { family: 'dusk', opens: { song: true }, open: 2, dance: ['g_moon', '!g_palace', 'g_glaive', '!g_eclipse'] },
      { family: 'dusk', opens: {}, open: 2, dance: ['g_empty', '!g_edict', 'g_moon', '!g_palace', 'g_glaive', '!g_eclipse'] },
    ],
    hints: [['Een harnas slijt. Schuur het, of schijn erdoorheen.', '盔甲会磨损。磨它，或用光穿过去。'], ['Binnenin is het stil. Zing.', '里面很安静。唱歌吧。'], ['Alleen het goede antwoord opent hem nu.', '现在只有正确的应对能打开他。']],
    gives: { thing: 'moonhelm', stones: { star: 8 } } }),
];
export const GIANT = Object.fromEntries([...GIANTS, BELLHART].map(g => [g.id, g])); // BELLHART: to be looked up here, but none of the five
export const GIANT_THINGS = GIANTS.map(g => g.gives.thing); // for the camp, besides THINGS in core.js
export const AGAIN = { stones: { amber: 2, jade: 2 } }, AGAIN_AFTER = 20 * 36e5; // it may be played again as often as you like; that brings something once in so long
export const ALL_FIVE = { people: 'masker' }; // when the last of the five has bowed: who comes to you then (core.js puts it in `owned.people`)
export const HINT_AFTER = 3; // so many times losing, and it gives a hint
export const HINT_ORDER = ['Zet eens een andere vriend vooraan. Dat verandert alles.', '换一个伙伴打头阵，局面会完全不同。']; // every other time after that: a team that never wins mostly does with somebody else in front
export const NEAR = 60 * 6e4; // so long after you stepped into its lair you may begin
export const FIRST_FOUR = GIANTS.slice(0, 4).map(g => g.id); // these have to bow before the last one wakes
// as species.js wants it. Not in SPECIES: they live in no meadow and stand in no book
export const GIANT_KINDS = [...GIANTS, BELLHART].map(g => ({ id: g.id, family: g.family, role: 'attacker', rarity: 'mythic', rig: g.rig, ability: null, grows: { level: 99, shards: 999 }, times: {}, weather: {}, homes: {}, giant: true, hint: g.hint, note: g.note, stages: [0, 1].map(() => ({ name: g.name, base: g.base, size: g.size, r: g.r })) }));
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
