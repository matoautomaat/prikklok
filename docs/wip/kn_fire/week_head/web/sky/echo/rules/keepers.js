// ECHO ISLES: the eighteen keepers of the echo stones, three at every stone, each a
// little stronger. Kind people with a hobby; they say something when you come and when you win.
// team: [species, grown?, level, temper] three times, in the order they stand.
const K = (area, n, name, team, line, won, gift) => ({ id: `${area}${n}`, area, n, name, team, line, won, gift });
export const STONE_AREAS = ['meadow', 'grove', 'falls', 'ember', 'crags', 'moon']; // from easy to hard

export const KEEPERS = [
  K('meadow', 1, ['Tuinman Joris', '园丁阿乔'], [['bambas', 0, 2, 'playful'], ['mosso', 0, 2, 'calm'], ['porsela', 0, 2, 'calm']],
    ['Je drie zien er blij uit. De mijne lusten ook wel een spelletje.', '你的三个小伙伴看起来很开心，我的也想玩一玩。'],
    ['Prachtig gedaan! Neem deze schommel mee voor thuis.', '真漂亮！这架秋千送给你带回家。'], 'swing'),
  K('meadow', 2, ['Bakster Roos', '面包师玫玫'], [['vonkel', 0, 7, 'brave'], ['porsela', 0, 6, 'proud'], ['theepo', 0, 7, 'calm']],
    ['Mijn oven is nog warm en Theepo ook. Klaar?', '我的炉子还热着，铜壶鹑也热着呢。准备好了吗？'],
    ['Jullie zijn op dreef. Hier, dumplings voor onderweg.', '你们状态真好。来，带些饺子路上吃。']),
  K('meadow', 3, ['Opa Wen', '文爷爷'], [['mosso', 1, 12, 'calm'], ['bambas', 1, 12, 'brave'], ['vliero', 0, 12, 'playful']],
    ['Ik speel dit al vijftig jaar. Haast heb ik nooit gehad.', '我玩了五十年，从来不着急。'],
    ['Zo mooi heb ik het in lang niet gezien. Dank je.', '很久没看到这么精彩的了，谢谢你。']),

  K('grove', 1, ['Lampenmaakster Ying', '灯匠小萤'], [['tingel', 0, 4, 'shy'], ['bambas', 0, 4, 'calm'], ['mosso', 0, 4, 'calm']],
    ['Zachtjes, het bos slaapt bijna. We spelen op kousenvoeten.', '轻一点，森林快睡着了，我们悄悄地玩。'],
    ['Mooi licht zit er in jullie. Deze lantaarnboom hoort bij jou.', '你们身上有好看的光，这棵灯笼树送给你。'], 'lanterntree'),
  K('grove', 2, ['Bosfluiter Sam', '林间笛手阿森'], [['mosso', 0, 9, 'proud'], ['tingel', 0, 9, 'playful'], ['vonkel', 0, 9, 'brave']],
    ['Hoor je dat belletje? Dan weet je dat we er zijn.', '听到铃声了吗？那就是我们来了。'],
    ['Dat liedje ga ik onthouden: het lied van jullie drie.', '这首曲子我会记住：你们三个的歌。']),
  K('grove', 3, ['Nachtwandelaar Noor', '夜行者阿诺'], [['lumi', 1, 14, 'shy'], ['mosso', 1, 14, 'calm'], ['tingel', 1, 14, 'calm']],
    ['Lumina heeft jullie de hele weg bijgelicht. Zagen jullie haar?', '月灯鼠一路为你们照明，你们看到她了吗？'],
    ['Ze zwaait naar jullie. Dat doet ze niet bij iedereen.', '她在向你们挥手，她可不是对谁都这样。']),

  K('falls', 1, ['Veerman Bao', '船夫阿宝'], [['porsela', 0, 5, 'calm'], ['zijdra', 0, 5, 'playful'], ['bambas', 0, 5, 'playful']],
    ['Het water is fris, de thee is warm. Eerst een rondje?', '水很清凉，茶很暖和。先来一局？'],
    ['Als water: rustig en toch overal. Deze koi willen met jullie mee.', '像水一样，平静却无处不在。这些锦鲤想跟你走。'], 'koi'),
  K('falls', 2, ['Pottenbakster Lin', '陶艺师阿琳'], [['porsela', 0, 10, 'proud'], ['geodor', 0, 10, 'brave'], ['zijdra', 0, 10, 'calm']],
    ['Voorzichtig met de vazen. De rest mag stuk.', '小心花瓶，别的都没关系。'],
    ['Geen barstje, en toch verloren. Knap!', '一条裂纹都没有，我却输了。厉害！']),
  K('falls', 3, ['Regenmeester Tom', '唤雨人阿通'], [['zijdra', 1, 16, 'calm'], ['porsela', 1, 16, 'calm'], ['vliero', 1, 16, 'brave']],
    ['Ik ruik regen. Dat is goed nieuws voor mijn team.', '我闻到雨的味道，这对我的队伍是好消息。'],
    ['En toch breekt bij jullie de zon door. Goed gespeeld.', '可你们那边还是出太阳了，玩得真好。']),

  K('ember', 1, ['Theemeester Fu', '茶师阿福'], [['theepo', 0, 6, 'calm'], ['dakko', 0, 6, 'proud'], ['vonkel', 0, 6, 'playful']],
    ['Ga zitten. Of nee, blijf staan: mijn drie hebben er zin in.', '请坐。还是别坐了，我的三个等不及了。'],
    ['Een theetafel is pas af met gasten. Hij is voor jou.', '有客人，茶桌才算完整。它是你的了。'], 'teatable'),
  K('ember', 2, ['Dakdekker Rik', '瓦匠阿瑞'], [['dakko', 0, 12, 'proud'], ['vonkel', 1, 11, 'brave'], ['theepo', 0, 12, 'calm']],
    ['Onder dit dak is het altijd droog. Kom er maar eens doorheen.', '这屋顶下永远不漏雨，来试试能不能穿过来。'],
    ['Ik ga nog een pannetje bijleggen. Mooi gedaan!', '我得再加几片瓦了。干得漂亮！']),
  K('ember', 3, ['Ovenmeester Sara', '窑主阿莎'], [['vonkel', 1, 18, 'brave'], ['dakko', 1, 18, 'calm'], ['theepo', 1, 18, 'playful']],
    ['Een goed vuur stook je met geduld. En met plezier.', '好火要用耐心来烧，也要用快乐来烧。'],
    ['Jullie gloeien na. Dat blijft nog lang warm.', '你们还在发光呢，会暖很久的。']),

  K('crags', 1, ['Vliegeraar Kai', '放鸢人阿凯'], [['vliero', 0, 8, 'playful'], ['geodor', 0, 8, 'brave'], ['tingel', 0, 8, 'playful']],
    ['Wind genoeg vandaag! Houd je hoed vast.', '今天风真大！抓紧你的帽子。'],
    ['Jullie vlogen gewoon mee. Deze vlieger is voor jou.', '你们也飞起来了，这只风筝送给你。'], 'kite'),
  K('crags', 2, ['Kristalzoeker Mira', '寻晶人阿米'], [['geodor', 0, 14, 'proud'], ['dakko', 1, 13, 'calm'], ['vliero', 1, 13, 'brave']],
    ['Ik hoor aan een steen of hij wil zingen. Deze wil.', '我听得出石头想不想唱歌，这一块想。'],
    ['Hoor je? Hij zingt voor jullie.', '听到了吗？它在为你们歌唱。']),
  K('crags', 3, ['Windmolenaar Bas', '风车匠阿巴'], [['geodor', 1, 20, 'brave'], ['tingel', 1, 20, 'calm'], ['vliero', 1, 20, 'playful']],
    ['Van hierboven lijkt alles klein. Behalve goede vrienden.', '从这上面看，什么都很小，除了好朋友。'],
    ['Wat een uitzicht, zo met jullie erbij. De molen mag mee.', '有你们在，风景更美了。这架风车你带走吧。'], 'mill'),

  K('moon', 1, ['Inktschilder Qiu', '墨画师阿秋'], [['zijdra', 1, 15, 'calm'], ['dakko', 1, 15, 'proud'], ['vonkel', 1, 15, 'shy']],
    ['Ik teken alleen wat ik gezien heb. Laat me iets zien.', '我只画见过的东西，让我看看你们的吧。'],
    ['Dank je. Dit wordt een grote tekening.', '谢谢，这会是一幅大画。']),
  K('moon', 2, ['Sterrenkijker Eva', '观星人阿伊'], [['lumi', 1, 19, 'calm'], ['geodor', 1, 19, 'proud'], ['porsela', 1, 19, 'calm']],
    ['Er staan er vannacht drie heel helder. Dat zijn die van jou.', '今晚有三颗星特别亮，是你的那三颗。'],
    ['Zie je wel. Ik had het al gelezen, daarboven.', '你看，我早就在天上读到了。']),
  K('moon', 3, ['De Stille Keeper', '静默守护者'], [['inkra', 1, 24, 'proud'], ['mosso', 1, 23, 'calm'], ['lumi', 1, 23, 'calm']],
    ['...', '……'],
    ['Zo klonk de eerste echo ook. Welkom thuis.', '最初的回声也是这样响起的，欢迎回家。']),
];
export const KEEPER = Object.fromEntries(KEEPERS.map(k => [k.id, k]));

// the same keeper as a team for createBattle; `ease`: so many levels gentler (after you lost, he takes it easier)
export const teamOf = (k, ease = 0) => k.team.map(([species, stage, level, temper], i) => ({ id: `${k.id}.${i}`, species, stage, level: Math.max(1, level - ease), temper, hue: 'plain' }));
