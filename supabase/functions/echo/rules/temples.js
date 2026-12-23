// ECHO ISLES: the seven temples on the back of the turtle, each with three people who like to play: an easy one, a hard one
// (the master of the temple) and a rare one, who only comes at an hour of his own. You play them in that order. Beat the hard one and
// the temple lights up and the road to the next zone opens. Friendly people; losing costs nothing and they take it easier next time.
import { DAY, nextTime, skyAt } from './clock.js';

export const TEMPLES = [ // in the order you meet them. next: the zone that opens; road: how, and what the screen says
  { id: 'meadow', name: ['Tempel van de Open Deur', '开门亭'], next: 'grove', road: 'bridge', opens: ['De brug naar het bos laat zich zakken.', '通往林子的桥放下来了。'] },
  { id: 'grove', name: ['Tempel onder de Bladeren', '叶下庙'], next: 'falls', road: 'gate', opens: ['De poort naar de watervallen gaat open.', '通往瀑布的大门打开了。'] },
  { id: 'falls', name: ['Tempel achter het Water', '水后庙'], next: 'ember', road: 'bridge', opens: ['Een brug van damp en steen wijst naar de warme heuvels.', '一座雾与石的桥，通向暖丘。'] },
  { id: 'ember', name: ['Tempel van de Lauwe Oven', '温窑庙'], next: 'crags', road: 'wind', opens: ['Warme lucht tilt je op, tot bij de rotsen.', '热风把你托起，一直到岩峰。'] },
  { id: 'crags', name: ['Tempel van de Vier Winden', '四风庙'], next: 'moon', road: 'wind', opens: ['De wind draait: je kunt omlaag zweven naar het maanmeer.', '风转向了，可以滑翔到月湖。'] },
  { id: 'moon', name: ['Tempel van het Stille Meer', '静湖庙'], next: 'crown', road: 'gate', opens: ['Hoog op het schild gaat de laatste poort open.', '龟背最高处，最后一道门开了。'] },
  { id: 'crown', name: ['Tempel op de Kroon', '龟冠庙'], next: null, road: null, opens: ['Alle zeven tempels branden. De schildpad draait haar kop en knipoogt.', '七座庙都亮了。大龟转过头来，向你眨了眨眼。'] },
];
export const TEMPLE = Object.fromEntries(TEMPLES.map(t => [t.id, t]));
export const ZONES = TEMPLES.map(t => t.id);

// team: [species, grown?, level, temper, elder?], in the order they come. gives: what the first time brings.
const T = (area, rank, name, team, before, after, gives, hour) => ({ id: `${area}.${rank}`, area, rank, skill: { easy: 'easy', hard: area === 'moon' || area === 'crown' ? 'master' : 'hard', rare: 'master' }[rank], name, team, before, after, gives, ...(hour ? { hour } : {}) });
export const TRAINERS = [
  T('meadow', 'easy', ['Herder Timo', '牧人小田'], [['bambas', 0, 3, 'playful'], ['mosso', 0, 4, 'calm']],
    ['Mijn twee zitten de hele dag in het gras. Zullen we even bewegen?', '我这两个整天躺在草地上，要不要活动一下？'],
    ['Zo, nu slapen ze vannacht goed. Kom nog eens langs.', '好了，它们今晚会睡得很香。下次再来。'], { lanterns: { paper: 3 }, stones: { quartz: 3 } }),
  T('meadow', 'hard', ['Theeplukster Hanna', '采茶人阿禾'], [['porsela', 0, 6, 'calm'], ['vonkel', 0, 6, 'brave'], ['bambas', 0, 7, 'proud']],
    ['De beste blaadjes pluk je rustig. Zo speel ik ook.', '好茶要慢慢采，我玩起来也是这样。'],
    ['Dat smaakte naar meer. In het bos zit ook iemand die graag speelt.', '意犹未尽呢。林子里也有人爱玩。'], { thing: 'swing', lanterns: { jade: 1 }, stones: { jade: 2 } }),
  T('meadow', 'rare', ['Oma Pien', '萍奶奶'], [['tingel', 0, 11, 'calm'], ['vliero', 1, 11, 'playful'], ['mosso', 1, 12, 'calm', 1]],
    ['Ik kom alleen als het licht zacht is. Mijn oude beer ook.', '光线柔和的时候我才出来，我的老熊也是。'],
    ['Hij lacht. Dat heeft hij in geen jaren gedaan.', '它笑了。好多年没见它笑过了。'], { lanterns: { gold: 1 }, stones: { amber: 2 } }, 'dusk'),

  T('grove', 'easy', ['Paddenstoelzoeker Jip', '采菇人阿吉'], [['tingel', 0, 7, 'shy'], ['mosso', 0, 8, 'playful']],
    ['Kijk uit waar je loopt, daar staat een kleintje. Spelen?', '小心脚下，那里有一朵小蘑菇。来玩吗？'],
    ['Niemand op een paddenstoel getrapt. Knap werk.', '一朵蘑菇也没踩到，真厉害。'], { lanterns: { paper: 3 }, stones: { amber: 1, reed: 4 } }),
  T('grove', 'hard', ['Houtsnijder Pim', '木雕师阿品'], [['bambas', 0, 10, 'brave'], ['tingel', 0, 10, 'calm'], ['mosso', 1, 11, 'proud']],
    ['In elk stuk hout zit al een dier. Je moet alleen goed kijken.', '每块木头里都住着一只动物，仔细看就能看见。'],
    ['Ik ga jullie snijden, in kersenhout. Doe de groeten bij de waterval.', '我要用樱桃木把你们刻下来。替我向瀑布那边问好。'], { thing: 'lanterntree', lanterns: { jade: 1 }, stones: { amber: 2 } }),
  T('grove', 'rare', ['Droomvanger Yue', '拾梦人小月'], [['zijdra', 1, 15, 'shy'], ['inkra', 0, 15, 'calm'], ['lumi', 1, 16, 'shy', 1]],
    ["Ssst. 's Nachts raap ik dromen op. Heb jij er een verloren?", '嘘。夜里我捡别人掉的梦，你丢了一个吗？'],
    ['Deze was van jou. Er zat een lampje in.', '这个是你的，里面有一盏小灯。'], { lanterns: { gold: 1 }, stones: { star: 1 } }, 'night'),

  T('falls', 'easy', ['Hengelaar Daan', '钓鱼人阿丹'], [['porsela', 1, 10, 'calm'], ['zijdra', 0, 11, 'playful']],
    ['Ik vang nooit iets. Ik zit hier gewoon graag.', '我从来没钓到过什么，我只是喜欢坐在这里。'],
    ['Een golfje van plezier. Beter dan vis.', '开心得像一圈水波，比鱼还好。'], { lanterns: { paper: 2, jade: 1 }, stones: { jade: 2 } }),
  T('falls', 'hard', ['Bruggenbouwer Shan', '造桥人阿山'], [['geodor', 1, 13, 'calm'], ['porsela', 1, 13, 'proud'], ['zijdra', 1, 14, 'calm']],
    ['Een brug begint aan twee kanten. Een goed spel ook.', '桥要从两边开始造，好的较量也是。'],
    ['We zijn in het midden uitgekomen. Zo hoort een brug.', '我们在桥中间碰头了，桥就该这样。'], { thing: 'koi', lanterns: { jade: 2 }, stones: { jade: 3 } }),
  T('falls', 'rare', ['Regenboogjager Isa', '追虹人小依'], [['tingel', 1, 18, 'playful'], ['vliero', 1, 18, 'brave'], ['porsela', 1, 19, 'calm', 1]],
    ["Alleen 's ochtends staat hij boven het water. Net als wij.", '只有清晨，彩虹才挂在水上，和我们一样。'],
    ['Zag je dat? Er zat een kleur bij die nog geen naam heeft.', '看到了吗？有一种颜色还没有名字。'], { lanterns: { gold: 1 }, stones: { jade: 2, star: 1 } }, 'morning'),

  T('ember', 'easy', ['Noedeltrekker Gus', '拉面人阿古'], [['theepo', 1, 13, 'playful'], ['vonkel', 1, 14, 'playful']],
    ['Eén keer trekken, twee keer vouwen, en dan jij.', '拉一下，折两下，然后就轮到你了。'],
    ['Lang en sterk, net een goede noedel.', '又长又有劲，就像一根好面条。'], { lanterns: { jade: 2 }, stones: { amber: 1, quartz: 4 } }),
  T('ember', 'hard', ['Klokkengieter Ilse', '铸钟人阿伊丝'], [['dakko', 1, 16, 'proud'], ['theepo', 1, 16, 'calm'], ['vonkel', 1, 17, 'brave'], ['geodor', 1, 17, 'calm']],
    ['Een klok hoor je pas goed als hij is afgekoeld. Geduld dus.', '钟要等凉了才好听，所以别急。'],
    ['Hoor je hem nagalmen? Dat zijn jullie.', '听到余音了吗？那是你们的声音。'], { thing: 'teatable', lanterns: { gold: 1 }, stones: { amber: 2 } }),
  T('ember', 'rare', ['Vuurpijlmaker Long', '烟火匠老隆'], [['lumi', 1, 21, 'playful'], ['theepo', 1, 21, 'calm'], ['vonkel', 1, 22, 'brave', 1]],
    ['Overdag ziet niemand mijn werk. Kom, het is donker genoeg.', '白天没人看得见我的手艺。来，天够黑了。'],
    ['Oooh. Dat zei ik niet, dat zei mijn vuurvriend.', '哇——这不是我说的，是我的火伙伴说的。'], { lanterns: { gold: 1 }, stones: { amber: 3, star: 1 } }, 'night'),

  T('crags', 'easy', ['Berggids Otto', '山路向导阿多'], [['geodor', 1, 16, 'brave'], ['vliero', 1, 17, 'playful']],
    ['Niet naar beneden kijken. Naar mij kijken. Klaar?', '别往下看，看着我。准备好了吗？'],
    ['Jullie hebben berenpoten en geitenvoeten. Goed gedaan.', '你们又稳又灵活，做得好。'], { lanterns: { jade: 2 }, stones: { jade: 2, quartz: 4 } }),
  T('crags', 'hard', ['Touwslager Wei', '编绳人阿维'], [['vliero', 1, 20, 'brave'], ['tingel', 1, 20, 'calm'], ['dakko', 1, 21, 'proud'], ['geodor', 1, 21, 'brave']],
    ['Drie dunne draden breken. Samen dragen ze een brug. Laat zien.', '三根细线会断，拧在一起能撑起一座桥。让我看看。'],
    ['Sterk gevlochten, jullie. Beneden bij het meer speelt iemand fluit.', '你们拧得真紧。下面的湖边有人在吹笛子。'], { thing: 'kite', lanterns: { gold: 1 }, stones: { star: 1 } }),
  T('crags', 'rare', ['Wolkenteller Nora', '数云人诺诺'], [['zijdra', 1, 25, 'calm'], ['inkra', 1, 25, 'proud'], ['vliero', 1, 26, 'brave', 1]],
    ['Op de middag zijn het er het meest. Ik was net bij negenhonderd.', '正午云最多，我刚数到九百。'],
    ['Nu ben ik de tel kwijt. Dat is helemaal niet erg.', '现在我数乱了，不过一点也没关系。'], { lanterns: { gold: 2 }, stones: { star: 1 } }, 'noon'),

  T('moon', 'easy', ['Zilverpoetser Loek', '擦银人阿洛'], [['lumi', 1, 20, 'shy'], ['dakko', 1, 21, 'calm']],
    ['Elke avond poets ik de maan in het water. Even pauze?', '每天晚上我都擦亮水里的月亮。休息一下？'],
    ['Kijk eens hoe hij glanst. Dat komt door jullie.', '看它多亮，都是因为你们。'], { lanterns: { jade: 2 }, stones: { jade: 3, star: 1 } }),
  T('moon', 'hard', ['Rietfluitster Lan', '芦笛手阿澜'], [['zijdra', 1, 23, 'calm'], ['porsela', 1, 23, 'proud'], ['lumi', 1, 24, 'playful'], ['tingel', 1, 24, 'calm']],
    ['Ik speel één lang lied. Jullie mogen meedoen.', '我只吹一首很长的曲子，你们也来吧。'],
    ['En dat was het laatste couplet. Nu kennen jullie het hele lied.', '这就是最后一段，现在你们会唱整首歌了。'], { thing: 'mill', lanterns: { gold: 1 }, stones: { star: 2 } }),
  T('moon', 'rare', ['Slaapliedzinger Moos', '唱摇篮曲的阿莫'], [['mosso', 1, 27, 'calm'], ['lumi', 1, 27, 'shy'], ['zijdra', 1, 27, 'calm'], ['inkra', 1, 28, 'calm', 1]],
    ['Wie bij mijn derde lied nog wakker is, mag kiezen wat we spelen.', '听完第三首还醒着的人，可以选我们玩什么。'],
    ['Nog wakker? Dan krijgen jullie er een van jezelf.', '还醒着？那我给你们写一首自己的歌。'], { lanterns: { sky: 1 }, stones: { star: 1 } }, 'night'),

  T('crown', 'easy', ['Briefjesvouwer Saar', '折纸人小飒'], [['vliero', 1, 23, 'playful'], ['bambas', 1, 24, 'playful']],
    ['Ik vouw alles wat ik mooi vind, en laat het dan los.', '好看的东西我都折成纸，然后让它飞走。'],
    ['Deze vouw ik van jullie. Hij vliegt vast heel ver.', '这一只折的是你们，一定能飞很远。'], { lanterns: { jade: 2, gold: 1 }, stones: { amber: 2 } }),
  T('crown', 'hard', ['Kroonwachter Ruo', '龟冠守望者阿若'], [['dakko', 1, 26, 'proud'], ['theepo', 1, 26, 'calm'], ['geodor', 1, 27, 'brave'], ['inkra', 1, 27, 'proud']],
    ['Wij wonen op haar rug en zij draagt ons. Laat zien dat je dat weet.', '我们住在她的背上，是她驮着我们。让我看看你懂不懂。'],
    ['Ze heeft het gevoeld. Luister, ze neuriet.', '她感觉到了。听，她在哼歌。'], { lanterns: { sky: 1 }, stones: { star: 2 }, crystals: 5 }),
  T('crown', 'rare', ['Kapitein Tijs', '老船长阿泰'], [['porsela', 1, 29, 'calm'], ['vonkel', 1, 29, 'brave'], ['lumi', 1, 29, 'playful'], ['mosso', 1, 30, 'proud', 1]],
    ['Ik heb elke zee gezien. Deze vaart het mooist, en ze heeft poten.', '每片海我都见过。这艘最好看，而且还有脚。'],
    ['Kom aan boord wanneer je wilt. Je weet nu de weg.', '随时欢迎上船，你已经认得路了。'], { lanterns: { sky: 2 }, stones: { star: 3 } }, 'dusk'),
];
export const TRAINER = Object.fromEntries(TRAINERS.map(t => [t.id, t]));
export const LOST = ['Dat was spannend. Ga gerust even naar het kamp, dan is je team weer fit. Ik blijf hier.', '真精彩。先回营地休息，队伍就会恢复。我就在这里等你。']; // everybody says this when you lose
const BEFORE = { hard: 'easy', rare: 'hard' }, REST = { easy: DAY, hard: 2 * DAY, rare: 4 * DAY }; // after you won: a day of the isles (24 minutes), two, four

// Is this one there for you? won: { trainerId: { n, at } } of the save, roads: the zones that are open.
// -> { there, why: null | 'road' (the zone is closed) | 'first' (play the one before) | 'rest' | 'hour', back: when, ms, or null }
export function trainerAt(t, now, { won = {}, roads = ['meadow'] } = {}) {
  if (!roads.includes(t.area)) return { there: false, why: 'road', back: null };
  if (BEFORE[t.rank] && !won[`${t.area}.${BEFORE[t.rank]}`]) return { there: false, why: 'first', back: null };
  const again = won[t.id] ? won[t.id].at + REST[t.rank] : 0, from = Math.max(now, again);
  if (t.hour && skyAt(from).phase !== t.hour) return { there: false, why: again > now ? 'rest' : 'hour', back: nextTime(from, { phase: t.hour }) };
  return again > now ? { there: false, why: 'rest', back: again } : { there: true, why: null, back: null };
}
// his creatures for createField; ease: how often you lost to him. Each time all of them are a level gentler, and after six and
// nine times one stays at home: so nobody is ever stuck. friends: how many you have; he never brings more than that, so
// somebody with one friend plays one against one (the first trainer used to be hopeless then: 0 of 24 beginners won)
export const EASE = 9;
export const trainerTeam = (t, ease = 0, friends = 60) => t.team.slice(0, Math.max(1, Math.min(friends, t.team.length - Math.max(0, Math.floor(ease / 3) - 1)))).map(([species, stage, level, temper, elder], i) => ({ id: `${t.id}.${i}`, species, stage, level: Math.max(1, level - ease), temper, hue: 'plain', ...(elder ? { elder: true } : {}) }));
// what he gives when you beat him again: something small that lies in his own zone
export function givesAgain(t) {
  const near = { meadow: 'quartz', grove: 'amber', falls: 'jade', ember: 'amber', crags: 'jade', moon: 'jade', crown: 'star' }[t.area];
  return { easy: { dumplings: 1, stones: { [near]: 1 } }, hard: { crystals: 1, dumplings: 1, stones: { [near]: 2 } }, rare: { crystals: 1, stones: { [near]: 2, star: 1 } } }[t.rank];
}
// A save from before the temples: every zone where you beat somebody at the old stones is open, and all before it.
export function roadsOf(keepers = {}) {
  let n = 0;
  ZONES.forEach((z, i) => { if (Object.keys(keepers).some(k => k.startsWith(z))) n = i; });
  return ZONES.slice(0, n + 1);
}
