// ECHO ISLES: the seven temples on the back of the turtle, each with three people who like to play: an easy one, a hard one
// (the master of the temple) and a rare one, who only comes at an hour of his own. You play them in that order. Beat the hard one and
// the temple lights up and the road to the next zone opens. Friendly people; losing costs nothing and they take it easier next time.
import { DAY, nextTime, skyAt } from './clock.js';

export const TEMPLES = [ // in the order you meet them. next: the zone that opens; road: how, and what the screen says
  { id: 'meadow', name: ['Temple of the Open Door', '开门亭'], next: 'grove', road: 'bridge', opens: ['The bridge to the forest comes down.', '通往林子的桥放下来了。'] },
  { id: 'grove', name: ['Temple under the Leaves', '叶下庙'], next: 'falls', road: 'gate', opens: ['The gate to the waterfalls opens.', '通往瀑布的大门打开了。'] },
  { id: 'falls', name: ['Temple behind the Water', '水后庙'], next: 'ember', road: 'bridge', opens: ['A bridge of steam and stone points to the warm hills.', '一座雾与石的桥，通向暖丘。'] },
  { id: 'ember', name: ['Temple of the Gentle Kiln', '温窑庙'], next: 'crags', road: 'wind', opens: ['Warm air lifts you up, all the way to the rocks.', '热风把你托起，一直到岩峰。'] },
  { id: 'crags', name: ['Temple of the Four Winds', '四风庙'], next: 'moon', road: 'wind', opens: ['The wind turns: you can float down to the moon lake.', '风转向了，可以滑翔到月湖。'] },
  { id: 'moon', name: ['Temple of the Still Lake', '静湖庙'], next: 'crown', road: 'gate', opens: ['High on the shell the last gate opens.', '龟背最高处，最后一道门开了。'] },
  { id: 'crown', name: ['Temple on the Crown', '龟冠庙'], next: null, road: null, opens: ['All seven temples are lit. The turtle turns her head and winks.', '七座庙都亮了。大龟转过头来，向你眨了眨眼。'] },
];
export const TEMPLE = Object.fromEntries(TEMPLES.map(t => [t.id, t]));
export const ZONES = TEMPLES.map(t => t.id);

// team: [species, grown?, level, temper, elder?], in the order they come. gives: what the first time brings.
const T = (area, rank, name, team, before, after, gives, hour) => ({ id: `${area}.${rank}`, area, rank, skill: { easy: 'easy', hard: area === 'moon' || area === 'crown' ? 'master' : 'hard', rare: 'master' }[rank], name, team, before, after, gives, ...(hour ? { hour } : {}) });
export const TRAINERS = [
  T('meadow', 'easy', ['Shepherd Timo', '牧人小田'], [['bambas', 0, 3, 'playful'], ['mosso', 0, 4, 'calm']],
    ['My two sit in the grass all day. Shall we move a little?', '我这两个整天躺在草地上，要不要活动一下？'],
    ['There, now they will sleep well tonight. Come by again.', '好了，它们今晚会睡得很香。下次再来。'], { lanterns: { paper: 3 }, stones: { quartz: 3 } }),
  T('meadow', 'hard', ['Tea picker Hanna', '采茶人阿禾'], [['porsela', 0, 6, 'calm'], ['vonkel', 0, 6, 'brave'], ['bambas', 0, 7, 'proud']],
    ['You pick the best leaves slowly. That is how I play too.', '好茶要慢慢采，我玩起来也是这样。'],
    ['That was so good I want more. Someone in the forest likes to play too.', '意犹未尽呢。林子里也有人爱玩。'], { thing: 'swing', lanterns: { jade: 1 }, stones: { jade: 2 } }),
  T('meadow', 'rare', ['Grandma Pien', '萍奶奶'], [['tingel', 0, 11, 'calm'], ['vliero', 1, 11, 'playful'], ['mosso', 1, 12, 'calm', 1]],
    ['I only come when the light is soft. So does my old bear.', '光线柔和的时候我才出来，我的老熊也是。'],
    ['It is smiling. It has not done that in years.', '它笑了。好多年没见它笑过了。'], { lanterns: { gold: 1 }, stones: { amber: 2 } }, 'dusk'),

  T('grove', 'easy', ['Mushroom hunter Jip', '采菇人阿吉'], [['tingel', 0, 7, 'shy'], ['mosso', 0, 8, 'playful']],
    ['Watch your step, there is a little one there. Shall we play?', '小心脚下，那里有一朵小蘑菇。来玩吗？'],
    ['Nobody stepped on a mushroom. Good work.', '一朵蘑菇也没踩到，真厉害。'], { lanterns: { paper: 3 }, stones: { amber: 1, reed: 4 } }),
  T('grove', 'hard', ['Wood carver Pim', '木雕师阿品'], [['bambas', 0, 10, 'brave'], ['tingel', 0, 10, 'calm'], ['mosso', 1, 11, 'proud']],
    ['There is already an animal in every piece of wood. You just have to look well.', '每块木头里都住着一只动物，仔细看就能看见。'],
    ['I will carve you, in cherry wood. Say hello at the waterfall.', '我要用樱桃木把你们刻下来。替我向瀑布那边问好。'], { thing: 'lanterntree', lanterns: { jade: 1 }, stones: { amber: 2 } }),
  T('grove', 'rare', ['Dream catcher Yue', '拾梦人小月'], [['zijdra', 1, 15, 'shy'], ['inkra', 0, 15, 'calm'], ['lumi', 1, 16, 'shy', 1]],
    ["Shh. At night I pick up dreams. Did you lose one?", '嘘。夜里我捡别人掉的梦，你丢了一个吗？'],
    ['This one was yours. There was a little lamp in it.', '这个是你的，里面有一盏小灯。'], { lanterns: { gold: 1 }, stones: { star: 1 } }, 'night'),

  T('falls', 'easy', ['Angler Daan', '钓鱼人阿丹'], [['porsela', 1, 10, 'calm'], ['zijdra', 0, 11, 'playful']],
    ['I never catch anything. I just like sitting here.', '我从来没钓到过什么，我只是喜欢坐在这里。'],
    ['A little wave of joy. Better than fish.', '开心得像一圈水波，比鱼还好。'], { lanterns: { paper: 2, jade: 1 }, stones: { jade: 2 } }),
  T('falls', 'hard', ['Bridge builder Shan', '造桥人阿山'], [['geodor', 1, 13, 'calm'], ['porsela', 1, 13, 'proud'], ['zijdra', 1, 14, 'calm']],
    ['A bridge starts from two sides. A good game does too.', '桥要从两边开始造，好的较量也是。'],
    ['We met in the middle. That is what a bridge should do.', '我们在桥中间碰头了，桥就该这样。'], { thing: 'koi', lanterns: { jade: 2 }, stones: { jade: 3 } }),
  T('falls', 'rare', ['Rainbow chaser Isa', '追虹人小依'], [['tingel', 1, 18, 'playful'], ['vliero', 1, 18, 'brave'], ['porsela', 1, 19, 'calm', 1]],
    ["It only stands above the water in the morning. Just like us.", '只有清晨，彩虹才挂在水上，和我们一样。'],
    ['Did you see that? One of the colors has no name yet.', '看到了吗？有一种颜色还没有名字。'], { lanterns: { gold: 1 }, stones: { jade: 2, star: 1 } }, 'morning'),

  T('ember', 'easy', ['Noodle puller Gus', '拉面人阿古'], [['theepo', 1, 13, 'playful'], ['vonkel', 1, 14, 'playful']],
    ['Pull once, fold twice, and then you.', '拉一下，折两下，然后就轮到你了。'],
    ['Long and strong, just like a good noodle.', '又长又有劲，就像一根好面条。'], { lanterns: { jade: 2 }, stones: { amber: 1, quartz: 4 } }),
  T('ember', 'hard', ['Bell maker Ilse', '铸钟人阿伊丝'], [['dakko', 1, 16, 'proud'], ['theepo', 1, 16, 'calm'], ['vonkel', 1, 17, 'brave'], ['geodor', 1, 17, 'calm']],
    ['You only hear a bell well once it has cooled. So be patient.', '钟要等凉了才好听，所以别急。'],
    ['Do you hear it ring on? That is you.', '听到余音了吗？那是你们的声音。'], { thing: 'teatable', lanterns: { gold: 1 }, stones: { amber: 2 } }),
  T('ember', 'rare', ['Firework maker Long', '烟火匠老隆'], [['lumi', 1, 21, 'playful'], ['theepo', 1, 21, 'calm'], ['vonkel', 1, 22, 'brave', 1]],
    ['By day nobody sees my work. Come, it is dark enough.', '白天没人看得见我的手艺。来，天够黑了。'],
    ['Oooh. I did not say that, my fire friend did.', '哇——这不是我说的，是我的火伙伴说的。'], { lanterns: { gold: 1 }, stones: { amber: 3, star: 1 } }, 'night'),

  T('crags', 'easy', ['Mountain guide Otto', '山路向导阿多'], [['geodor', 1, 16, 'brave'], ['vliero', 1, 17, 'playful']],
    ['Do not look down. Look at me. Ready?', '别往下看，看着我。准备好了吗？'],
    ['You have bear paws and goat feet. Well done.', '你们又稳又灵活，做得好。'], { lanterns: { jade: 2 }, stones: { jade: 2, quartz: 4 } }),
  T('crags', 'hard', ['Rope maker Wei', '编绳人阿维'], [['vliero', 1, 20, 'brave'], ['tingel', 1, 20, 'calm'], ['dakko', 1, 21, 'proud'], ['geodor', 1, 21, 'brave']],
    ['Three thin threads break. Together they carry a bridge. Show me.', '三根细线会断，拧在一起能撑起一座桥。让我看看。'],
    ['Strongly woven, you are. Down by the lake someone plays the flute.', '你们拧得真紧。下面的湖边有人在吹笛子。'], { thing: 'kite', lanterns: { gold: 1 }, stones: { star: 1 } }),
  T('crags', 'rare', ['Cloud counter Nora', '数云人诺诺'], [['zijdra', 1, 25, 'calm'], ['inkra', 1, 25, 'proud'], ['vliero', 1, 26, 'brave', 1]],
    ['Around noon there are the most. I was at nine hundred.', '正午云最多，我刚数到九百。'],
    ['Now I have lost count. I do not mind at all.', '现在我数乱了，不过一点也没关系。'], { lanterns: { gold: 2 }, stones: { star: 1 } }, 'noon'),

  T('moon', 'easy', ['Silver polisher Loek', '擦银人阿洛'], [['lumi', 1, 20, 'shy'], ['dakko', 1, 21, 'calm']],
    ['Every evening I polish the moon in the water. Shall we take a break?', '每天晚上我都擦亮水里的月亮。休息一下？'],
    ['Look how it shines. That is because of you.', '看它多亮，都是因为你们。'], { lanterns: { jade: 2 }, stones: { jade: 3, star: 1 } }),
  T('moon', 'hard', ['Reed piper Lan', '芦笛手阿澜'], [['zijdra', 1, 23, 'calm'], ['porsela', 1, 23, 'proud'], ['lumi', 1, 24, 'playful'], ['tingel', 1, 24, 'calm']],
    ['I play one long song. You may join in.', '我只吹一首很长的曲子，你们也来吧。'],
    ['And that was the last verse. Now you know the whole song.', '这就是最后一段，现在你们会唱整首歌了。'], { thing: 'mill', lanterns: { gold: 1 }, stones: { star: 2 } }),
  T('moon', 'rare', ['Lullaby singer Moos', '唱摇篮曲的阿莫'], [['mosso', 1, 27, 'calm'], ['lumi', 1, 27, 'shy'], ['zijdra', 1, 27, 'calm'], ['inkra', 1, 28, 'calm', 1]],
    ['If you are still awake at my third song, you choose what we play.', '听完第三首还醒着的人，可以选我们玩什么。'],
    ['Still awake? Then you get one of your own.', '还醒着？那我给你们写一首自己的歌。'], { lanterns: { sky: 1 }, stones: { star: 1 } }, 'night'),

  T('crown', 'easy', ['Paper folder Saar', '折纸人小飒'], [['vliero', 1, 23, 'playful'], ['bambas', 1, 24, 'playful']],
    ['I fold everything I find beautiful, and then I let it go.', '好看的东西我都折成纸，然后让它飞走。'],
    ['This one I fold of you. It will fly very far.', '这一只折的是你们，一定能飞很远。'], { lanterns: { jade: 2, gold: 1 }, stones: { amber: 2 } }),
  T('crown', 'hard', ['Crown keeper Ruo', '龟冠守望者阿若'], [['dakko', 1, 26, 'proud'], ['theepo', 1, 26, 'calm'], ['geodor', 1, 27, 'brave'], ['inkra', 1, 27, 'proud']],
    ['We live on her back and she carries us. Show me that you know that.', '我们住在她的背上，是她驮着我们。让我看看你懂不懂。'],
    ['She felt it. Listen, she is humming.', '她感觉到了。听，她在哼歌。'], { lanterns: { sky: 1 }, stones: { star: 2 }, crystals: 5 }),
  T('crown', 'rare', ['Captain Tijs', '老船长阿泰'], [['porsela', 1, 29, 'calm'], ['vonkel', 1, 29, 'brave'], ['lumi', 1, 29, 'playful'], ['mosso', 1, 30, 'proud', 1]],
    ['I have seen every sea. This one sails the best, and she has paws.', '每片海我都见过。这艘最好看，而且还有脚。'],
    ['Come aboard whenever you like. Now you know the way.', '随时欢迎上船，你已经认得路了。'], { lanterns: { sky: 2 }, stones: { star: 3 } }, 'dusk'),
];
export const TRAINER = Object.fromEntries(TRAINERS.map(t => [t.id, t]));
export const LOST = ['That was exciting. Go back to the camp for a bit and your team is fit again. I will stay here.', '真精彩。先回营地休息，队伍就会恢复。我就在这里等你。']; // everybody says this when you lose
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
