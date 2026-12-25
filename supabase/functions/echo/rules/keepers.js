// ECHO ISLES: the eighteen keepers of the echo stones, three at every stone, each a
// little stronger. Kind people with a hobby; they say something when you come and when you win.
// team: [species, grown?, level, temper] three times, in the order they stand.
const K = (area, n, name, team, line, won, gift) => ({ id: `${area}${n}`, area, n, name, team, line, won, gift });
export const STONE_AREAS = ['meadow', 'grove', 'falls', 'ember', 'crags', 'moon']; // from easy to hard

export const KEEPERS = [
  K('meadow', 1, ['Gardener Joris', '园丁阿乔'], [['bambas', 0, 2, 'playful'], ['mosso', 0, 2, 'calm'], ['porsela', 0, 2, 'calm']],
    ['Your three look happy. Mine would like a little game too.', '你的三个小伙伴看起来很开心，我的也想玩一玩。'],
    ['Beautifully done! Take this swing home with you.', '真漂亮！这架秋千送给你带回家。'], 'swing'),
  K('meadow', 2, ['Baker Roos', '面包师玫玫'], [['vonkel', 0, 7, 'brave'], ['porsela', 0, 6, 'proud'], ['theepo', 0, 7, 'calm']],
    ['My oven is still warm and so is Theepo. Ready?', '我的炉子还热着，铜壶鹑也热着呢。准备好了吗？'],
    ['You are on a roll. Here, dumplings for the road.', '你们状态真好。来，带些饺子路上吃。']),
  K('meadow', 3, ['Grandpa Wen', '文爷爷'], [['mosso', 1, 12, 'calm'], ['bambas', 1, 12, 'brave'], ['vliero', 0, 12, 'playful']],
    ['I have played this for fifty years. I was never in a hurry.', '我玩了五十年，从来不着急。'],
    ['I have not seen it this beautiful in a long time. Thank you.', '很久没看到这么精彩的了，谢谢你。']),

  K('grove', 1, ['Lamp maker Ying', '灯匠小萤'], [['tingel', 0, 4, 'shy'], ['bambas', 0, 4, 'calm'], ['mosso', 0, 4, 'calm']],
    ['Quietly, the forest is almost asleep. We play on tiptoe.', '轻一点，森林快睡着了，我们悄悄地玩。'],
    ['There is a lovely light in you. This lantern tree belongs with you.', '你们身上有好看的光，这棵灯笼树送给你。'], 'lanterntree'),
  K('grove', 2, ['Forest piper Sam', '林间笛手阿森'], [['mosso', 0, 9, 'proud'], ['tingel', 0, 9, 'playful'], ['vonkel', 0, 9, 'brave']],
    ['Do you hear that little bell? Then you know we are here.', '听到铃声了吗？那就是我们来了。'],
    ['I will remember that tune: the song of you three.', '这首曲子我会记住：你们三个的歌。']),
  K('grove', 3, ['Night walker Noor', '夜行者阿诺'], [['lumi', 1, 14, 'shy'], ['mosso', 1, 14, 'calm'], ['tingel', 1, 14, 'calm']],
    ['Lumina lit your way all along. Did you see her?', '月灯鼠一路为你们照明，你们看到她了吗？'],
    ['She is waving at you. She does not do that for everyone.', '她在向你们挥手，她可不是对谁都这样。']),

  K('falls', 1, ['Ferryman Bao', '船夫阿宝'], [['porsela', 0, 5, 'calm'], ['zijdra', 0, 5, 'playful'], ['bambas', 0, 5, 'playful']],
    ['The water is fresh, the tea is warm. A round first?', '水很清凉，茶很暖和。先来一局？'],
    ['Like water: calm and yet everywhere. These koi want to come with you.', '像水一样，平静却无处不在。这些锦鲤想跟你走。'], 'koi'),
  K('falls', 2, ['Potter Lin', '陶艺师阿琳'], [['porsela', 0, 10, 'proud'], ['geodor', 0, 10, 'brave'], ['zijdra', 0, 10, 'calm']],
    ['Careful with the vases. The rest may break.', '小心花瓶，别的都没关系。'],
    ['Not a crack, and still I lost. Well done!', '一条裂纹都没有，我却输了。厉害！']),
  K('falls', 3, ['Rain master Tom', '唤雨人阿通'], [['zijdra', 1, 16, 'calm'], ['porsela', 1, 16, 'calm'], ['vliero', 1, 16, 'brave']],
    ['I smell rain. That is good news for my team.', '我闻到雨的味道，这对我的队伍是好消息。'],
    ['And still the sun breaks through for you. Well played.', '可你们那边还是出太阳了，玩得真好。']),

  K('ember', 1, ['Tea master Fu', '茶师阿福'], [['theepo', 0, 6, 'calm'], ['dakko', 0, 6, 'proud'], ['vonkel', 0, 6, 'playful']],
    ['Sit down. Or no, stay standing: my three are eager to play.', '请坐。还是别坐了，我的三个等不及了。'],
    ['A tea table is only complete with guests. It is for you.', '有客人，茶桌才算完整。它是你的了。'], 'teatable'),
  K('ember', 2, ['Roofer Rik', '瓦匠阿瑞'], [['dakko', 0, 12, 'proud'], ['vonkel', 1, 11, 'brave'], ['theepo', 0, 12, 'calm']],
    ['It is always dry under this roof. Try to get through it.', '这屋顶下永远不漏雨，来试试能不能穿过来。'],
    ['I will go and add another tile. Nicely done!', '我得再加几片瓦了。干得漂亮！']),
  K('ember', 3, ['Kiln master Sara', '窑主阿莎'], [['vonkel', 1, 18, 'brave'], ['dakko', 1, 18, 'calm'], ['theepo', 1, 18, 'playful']],
    ['You build a good fire with patience. And with joy.', '好火要用耐心来烧，也要用快乐来烧。'],
    ['You are still glowing. That stays warm for a long time.', '你们还在发光呢，会暖很久的。']),

  K('crags', 1, ['Kite flyer Kai', '放鸢人阿凯'], [['vliero', 0, 8, 'playful'], ['geodor', 0, 8, 'brave'], ['tingel', 0, 8, 'playful']],
    ['Plenty of wind today! Hold on to your hat.', '今天风真大！抓紧你的帽子。'],
    ['You just flew along. This kite is for you.', '你们也飞起来了，这只风筝送给你。'], 'kite'),
  K('crags', 2, ['Crystal seeker Mira', '寻晶人阿米'], [['geodor', 0, 14, 'proud'], ['dakko', 1, 13, 'calm'], ['vliero', 1, 13, 'brave']],
    ['I can hear if a stone wants to sing. This one does.', '我听得出石头想不想唱歌，这一块想。'],
    ['Do you hear? It sings for you.', '听到了吗？它在为你们歌唱。']),
  K('crags', 3, ['Windmiller Bas', '风车匠阿巴'], [['geodor', 1, 20, 'brave'], ['tingel', 1, 20, 'calm'], ['vliero', 1, 20, 'playful']],
    ['From up here everything looks small. Except good friends.', '从这上面看，什么都很小，除了好朋友。'],
    ['What a view, with you here. Take the windmill with you.', '有你们在，风景更美了。这架风车你带走吧。'], 'mill'),

  K('moon', 1, ['Ink painter Qiu', '墨画师阿秋'], [['zijdra', 1, 15, 'calm'], ['dakko', 1, 15, 'proud'], ['vonkel', 1, 15, 'shy']],
    ['I only draw what I have seen. Show me something.', '我只画见过的东西，让我看看你们的吧。'],
    ['Thank you. This will be a big drawing.', '谢谢，这会是一幅大画。']),
  K('moon', 2, ['Stargazer Eva', '观星人阿伊'], [['lumi', 1, 19, 'calm'], ['geodor', 1, 19, 'proud'], ['porsela', 1, 19, 'calm']],
    ['Three of them shine very bright tonight. Those are yours.', '今晚有三颗星特别亮，是你的那三颗。'],
    ['You see. I had already read it, up there.', '你看，我早就在天上读到了。']),
  K('moon', 3, ['The Silent Keeper', '静默守护者'], [['inkra', 1, 24, 'proud'], ['mosso', 1, 23, 'calm'], ['lumi', 1, 23, 'calm']],
    ['...', '……'],
    ['This is how the first echo sounded too. Welcome home.', '最初的回声也是这样响起的，欢迎回家。']),
];
export const KEEPER = Object.fromEntries(KEEPERS.map(k => [k.id, k]));

// the same keeper as a team for createBattle; `ease`: so many levels gentler (after you lost, he takes it easier)
export const teamOf = (k, ease = 0) => k.team.map(([species, stage, level, temper], i) => ({ id: `${k.id}.${i}`, species, stage, level: Math.max(1, level - ease), temper, hue: 'plain' }));
