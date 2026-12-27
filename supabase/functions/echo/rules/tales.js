// ECHO ISLES: the hidden princesses. Old tales that everybody knows a little, told once more in the worlds there are. Nothing on the map, nobody tells you:
// you come past, you see something that does not belong there, you do one small kind thing, and she is your friend. Once each, for ever; no clock, no cost.
// What you get: a page in the story book. Pure: the browser, the server and the tests run this same file. The picture: ../tales.js and ../tales/<id>.js.
//   id     the page          land   'isles' or the key of a land          at, r   [x, z] the middle and how far it reaches (its picture comes when you are near)
//   far    [[x, z], ...]     other places of the same tale                who     [name, name] (nobody hears a name before the page is there)
//   title, text              the page, [en, zh]                            clue    [en, zh]: one line somebody of that land says, as long as you have not found her; heard: the land where they say it, if not her own
//   steps  in order, each as a step of a home (habitat.js: turn, repeat, place, light, route) + { say: [en, zh] | null when it is done, label, keeps, by }
//          route + { tops: how high each stone is, tide: true (the low ones go under now and then), clock: s from the first to the last, late: what you hear when that is over }
//          fight: who stands there is in tale_foes.js; the service saw them fall
//   a step may have its own at: she asks for it there      lift   { r, h }: so far round the middle the corner stands so high     later  [[en, zh], ...]   what she says when you come by again
import { check, nearStep } from './habitat.js';
import { HOMES, allFell } from './tale_foes.js';
import { isStanding } from './snow.js';

export const TALES = [
  {
    id: 'braid', land: 'castle', at: [0, 0], r: 0, told: 'cs.done', who: ['The princess', '公主'], title: ['The Long Braid', '长长的辫子'], steps: [], // she was there first: the castle keeps her (echo/castle.js)
    text: ['A tower without stairs, and a princess who let down her braid. You climbed up. She climbed down by herself.', '没有楼梯的高塔，公主放下了长辫。你爬了上去，她自己走了下来。'], later: [['Stairs! I still count them. A hundred and four.', '楼梯！我到现在还会数，一共一百零四级。'], ['My braid is shorter now. My neck says thank you.', '辫子剪短了些，脖子可要谢谢我。']],
  },
  {
    id: 'apple', land: 'bellwater', at: [52, 36], r: 11, who: ['Sable', '乌苓'], title: ['Seven Small Beds', '七张小床'],
    clue: ['Somebody buys bread for seven, behind the hill of the maples. I never saw the seven.', '枫林那座小山后头有人总买七份面包，可我从没见过那七个人。'],
    steps: [
      { kind: 'repeat', spots: [{ at: [42.6, 31.4], note: 0 }, { at: [43.4, 27.4], note: 2 }, { at: [46.4, 24.6], note: 4 }, { at: [50, 24.8], note: 7 }], tune: [1, 3, 0, 2, 1], r: 1.7, keeps: 'lamps', label: ['Touch the lamp', '点一下灯'], say: ['Something moved in the brambles by the cottage.', '小屋旁的荆棘丛里，有什么动了一下。'] },
      { kind: 'fight', keeps: 'thorns', say: ['The brambles let go of the door.', '荆棘松开了门。'] },
      { kind: 'place', things: [{ at: [49.96, 34.75] }], holes: [{ at: [47.9, 32.4], takes: 0 }], r: 1.9, keeps: 'apple', label: ['Take the apple', '拿走苹果'], put: ['Throw it away', '扔掉'], say: ['One bite is gone. She still has it in her throat.', '苹果缺了一口，那一口还卡在她喉咙里。'] },
      { kind: 'light', spots: [{ at: [52, 36.5] }], r: 2, keeps: 'awake', label: ['Bump the bed', '碰一下床'], say: null },
    ],
    say: [['*cough* ... Oh. That was a nasty apple.', '咳咳……啊，那苹果真难吃。'], ['She sold it so kindly, the old woman. I should have asked why only one half was red.', '那位老婆婆卖得真客气。我该问问，怎么只有半边是红的。'], ['The seven come home from the mine at dusk. I will cook. Come by again!', '七位矿工黄昏回家，我来做饭。常来坐坐！']],
    text: ['Seven small beds, one guest who slept across them all, and an apple with one bite gone. A bump against the bed was enough.', '七张小床，一位横着睡的客人，一个缺了口的苹果。轻轻一碰床，她就醒了。'],
    later: [['Soup is on. Eight bowls today.', '汤煮上了，今天摆八只碗。'], ['No apples, thank you. Pears are fine.', '苹果就不用了，谢谢，梨可以。'], ['They all snore in a different tune.', '他们七个打呼噜，调子都不一样。']],
  },
  {
    id: 'sea', land: 'skerry', at: [-57, 18], r: 13, who: ['Neris', '海璃'], title: ['Spoons and Lamps', '勺子和灯'],
    clue: ['My spoons are gone again. Every full moon one. And always the shiny one.', '我的勺子又不见了。每到满月丢一把，还专挑亮的。'],
    steps: [
      { kind: 'route', order: true, tide: true, tops: [1.45, 0.6, 0.6, 1.5, 0.6, 0.6, 1.5], points: [[-43.4, 27.2], [-45.5, 26], [-46.9, 23.9], [-45.6, 21.8], [-47.6, 20.3], [-46.4, 18], [-48.6, 16.7]], r: 0.95, keeps: 'tide', ask: ['(The sea breathes in and out here. Somebody hums between two waves.)', '（这里的海一呼一吸。两道浪之间，有人在轻轻哼唱。）'], say: ['A young woman looks out of the grotto. She opens her mouth, but no sound comes.', '石洞里探出一位年轻女子。她张了张嘴，却没有声音。'] },
      { kind: 'place', any: true, things: [{ at: [-49.4, 21.4] }, { at: [-51.6, 13.2] }, { at: [-52.6, 24.6] }], holes: [{ at: [-58.6, 14.9], takes: 0 }, { at: [-59.3, 15.6], takes: 1 }, { at: [-59.9, 16.4], takes: 2 }], r: 2.6, keeps: 'shelf', label: ['Pick up', '捡起来'], put: ['On her shelf', '放上架子'], say: ['She claps, but there is no sound from her. She points at the spoons.', '她拍手，却发不出声音，指了指挂着的勺子。'] },
      { kind: 'repeat', spots: [{ at: [-54.3, 21.2], note: 0 }, { at: [-55.6, 21.4], note: 2 }, { at: [-56.9, 21.4], note: 4 }, { at: [-58.2, 21.2], note: 7 }], tune: [0, 2, 1, 3], r: 1.5, keeps: 'voice', label: ['Ring the spoon', '敲勺子'], say: null },
    ],
    say: [['Oh! There it is. My voice was in the fourth spoon.', '啊！找到了，我的声音原来在第四把勺子里。'], ['I gave it away for two feet. Everybody said I would be sorry.', '我用它换了两只脚。大家都说我会后悔。'], ['I am not. Walking is like dancing on needles, and I love every step.', '我不后悔。走路像在针尖上跳舞，可每一步我都喜欢。']],
    text: ['She came out of the sea without a voice and collected what people lose. Four spoons gave it back, note by note.', '她从海里来，没有了声音，收集人们丢掉的东西。四把勺子，一个音一个音还给了她。'],
    later: [['What is this one for? ... Soup? No. Truly?', '这个是做什么用的？……喝汤？不会吧，真的吗？'], ['My sisters wave at high tide. Look, there!', '涨潮时姐姐们会朝我挥手。看，那边！'], ['Stairs are the strangest thing you people made.', '你们造的东西里，楼梯最奇怪。']],
  },
  {
    id: 'soldier', land: 'peak', at: [44, -10], r: 11, who: ['Lin Shuo', '林朔'], title: ['Under the Helmet', '头盔之下'],
    heard: 'bellwater', clue: ['We sailed past the giants\' mountain before breakfast. Somebody drums there, at its foot, where the sun comes up.', '天没亮，我们的船经过巨兽山。山脚下太阳升起的那一边，有人在打鼓。'],
    steps: [
      { kind: 'route', order: true, tops: [0.5, 0.8, 1.1, 1.4, 1.1, 1.5], points: [[49.4, -11.1], [47.4, -12.9], [45, -13.7], [42.6, -12.9], [40.6, -11.1], [39.6, -8.7]], r: 1.1, keeps: 'posts', ask: ['Six posts. The ground is lava, says the sergeant. Go!', '六根木桩。教头说，地上是岩浆。跑！'], say: ['Not bad. Now they come from the pass. Three waves. Ready?', '不错。现在它们从山口来了，一共三拨。准备好了吗？'] },
      { kind: 'fight', say: ['That was only the scout. Two more waves!', '那只是探路的，还有两拨！'] },
      { kind: 'fight', say: ['Breathe. Shoulders down. The last ones are the strong ones.', '喘口气，肩膀放松。最后来的才厉害。'] },
      { kind: 'fight', keeps: 'helm', say: null },
    ],
    say: [['You run light and you do not run away. I needed a month for that.', '你脚步轻，胆子也不小。我可练了一个月。'], ['My father was called up. He is old, and I have no elder brother. So I bought a horse, and a helmet that is too big.', '军帖上写着父亲的名字。他老了，我又没有兄长，就买了马，还买了顶太大的头盔。'], ['Two hares run side by side. Who can tell which is she and which is he? Keep it a secret.', '两只兔子并排跑，谁分得清哪只是雌哪只是雄？替我保密。']],
    text: ['The best soldier on the training ground wore a helmet that was too big. You ran the posts, held off three waves, and she took it off.', '校场上最好的士兵戴着一顶太大的头盔。你跑完木桩，挡住三拨来犯，她摘下了头盔。'],
    later: [['Twelve scrolls, and my father on every one. Not any more.', '军书十二卷，卷卷有爷名。以后不会了。'], ['The posts are free. Once more?', '木桩空着，再来一次？'], ['After this I go home and sit at my own window again.', '等这一切结束，我就回家，坐在自己的窗前。']],
  },
  {
    id: 'frog', land: 'isles', at: [62.6, 19.6], r: 10, far: [[4, 86]], who: ['Juno', '荷妮'], title: ['The Frog Who Could Cook', '会做菜的青蛙'],
    steps: [
      { kind: 'route', order: true, clock: 16, tops: [0.45, 0.6, 0.6, 0.75, 0.6, 0.6, 0.75], points: [[58.4, 18.6], [60.2, 16.6], [62.2, 14.8], [64.8, 13.6], [66.6, 15.4], [65, 17.4], [66.6, 19.4]], r: 1.05, keeps: 'pads', ask: ['Ribbit! (It points at the lily pads. They sink if you dawdle.)', '呱！（它指指荷叶。磨蹭的话，荷叶就沉了。）'], say: ['Ribbit. (It nods. Whoever is that quick may help in the kitchen.)', '呱。（它点点头：手脚这么快，可以来厨房帮忙。）'] },
      { kind: 'place', any: true, things: [{ at: [58.4, 23.8] }, { at: [67.4, 24.4] }, { at: [69.2, 18.6] }], holes: [{ at: [62.3, 20.5], takes: 0 }, { at: [62.7, 20.5], takes: 1 }, { at: [63.1, 20.5], takes: 2 }], r: 1.9, keeps: 'soup', label: ['Pick up', '捡起来'], put: ['Into the pot', '放进锅里'], ask: ['Ribbit. (It looks at the empty pot, then at you.)', '呱。（它看看空锅，又看看你。）'], say: null },
    ],
    say: [['Finally! Do you know how hard it is to stir without thumbs?', '总算好了！没有拇指搅锅有多难，你知道吗？'], ['Everybody wants to kiss a frog. Nobody asks if she has eaten.', '人人都想亲青蛙，没人问她吃饭了没有。'], ['One day I open my own place. Until then I go and taste how Chen does it.', '总有一天我要开自己的店。在那之前，我先去陈家花园尝尝手艺。']],
    text: ['A frog sat by a cold pot and looked at you as only a cook can. An onion, a pepper, a bag of rice, and there she stood.', '一只青蛙守着冷锅，用厨师才有的眼神看着你。一颗洋葱，一个辣椒，一袋米，她就站在那儿了。'],
    later: [['Taste this. More salt? Be honest.', '尝尝这个。要再加点盐吗？说实话。'], ['Eight tables. Lamps along the water. I can see it already.', '八张桌子，水边挂一排灯，我都看见了。'], ['I still catch myself looking at flies.', '我还是会忍不住盯着苍蝇看。']],
    away: [['A table for one, please. I am only looking. And tasting. And taking notes.', '一位，谢谢。我只是看看，顺便尝尝，顺便记笔记。'], ['His broth cooks for two days. Two days! I could kiss it.', '他的高汤熬了两天。两天！我真想亲它一口。']],
  },
  {
    id: 'ice', land: 'skerry', at: [-46, -36.4], r: 12, lift: { r: 5.2, h: 4.4 }, far: [[-15.4, 34.6]], who: ['Eira & Tove', '霜澜与春禾'], title: ['The Snow Knows Me', '雪认得我'], closed: true, // told anew in rules/snow.js: her page comes from there. These steps stay so that old saves can be read; no new one can be done
    clue: ['No frost on the nets for weeks. Nobody hums on the snow any more.', '渔网好久没结霜了，雪地上也没人哼歌了。'],
    steps: [
      { kind: 'light', spots: [{ at: [-15.4, 34.4] }], r: 3, by: 'tove', label: ['Listen', '听听'], say: ['Have you seen my sister? She lives high on the frost, and a crane guards the ledges. This is her other mitten. Will you take it up?', '你见过我姐姐吗？她住在高高的霜台上，有只冰鹤守着冰阶。这是她的另一只手套，能替我带上去吗？'] },
      { kind: 'fight', keeps: 'crane', say: ['The crane folds its wings and lets you pass.', '冰鹤收起翅膀，让出了路。'] },
      { kind: 'route', order: true, tops: [0.95, 1.85, 2.75, 3.6, 4.4], points: [[-38.4, -31.6], [-37.9, -34.2], [-38.3, -36.9], [-39.6, -39.2], [-41.6, -38]], r: 1.1, keeps: 'climb', say: null },
      { kind: 'turn', parts: [{ at: [-49.2, -34.6], n: 4, from: 1, goal: 0 }, { at: [-46, -32.9], n: 4, from: 2, goal: 0 }, { at: [-42.8, -34.6], n: 4, from: 3, goal: 0 }], r: 1.7, keeps: 'light', label: ['Turn the ice', '转动冰镜'], ask: ['Please go. It gets cold where I am.', '请走吧，我在的地方会变冷。'], say: ['The light reaches her. She looks up.', '光照到了她身上，她抬起了头。'] },
      { kind: 'light', spots: [{ at: [-46, -36.4] }], r: 2.4, keeps: 'mitten', label: ['Give the mitten', '递上手套'], say: null },
    ],
    say: [['... She kept it.', '……她还留着。'], ['Everything I touched became winter. I thought it was kinder to be far away.', '我碰到的一切都会变成冬天。我以为，离远一点才是体贴。'], ['It is not. One warm hand is enough to begin.', '其实不是。有一只暖和的手，就能重新开始。']],
    text: ['She had been taken far from home and had lost her name. You opened the cage and found the one who kept her feather. Then she sang, and the snow knew her.', '她被带到离家很远的地方，连名字也丢了。你打开了笼子，找到了替她留着羽毛的伙伴。她一开口唱歌，雪就认出了她。'],
    later: [['The chair is cold, the tea is not. Stay a while.', '椅子是冷的，茶是热的，多坐一会儿吧。']],
  },
  {
    id: 'thorn', land: 'haunt', at: [54, -26], r: 11, who: ['Elowen', '艾萝温'], title: ['The Longest Nap', '最长的午觉'],
    heard: 'skerry', clue: ['We delivered a clock to the old mansion once. Far behind it, in the woods, somebody was snoring. Very politely.', '有一回我们给那座老宅送钟。宅子后头的林子深处，有人在打呼噜，声音还挺斯文。'],
    steps: [
      { kind: 'route', order: true, clock: 20, tops: [0.6, 1.15, 1.7, 2.2, 2.6, 2.9], points: [[55.3, -18.5], [52.7, -18.5], [50.2, -19.5], [48.4, -21.3], [47.4, -23.6], [47.6, -26.1]], r: 1.05, keeps: 'hedge', late: ['The thorns grow back. Once more, from the first root.', '荆棘又长回来了。从第一根老根再来。'], say: ['The hedge opens a little. Inside, somebody sighs in her sleep.', '树篱让开了一点，里面有人在梦里叹了口气。'] },
      { kind: 'turn', parts: [{ at: [53.3, -28.9], n: 4, from: 2, goal: 1 }, { at: [55.2, -23.1], n: 4, from: 0, goal: 1 }, { at: [52.7, -22.7], n: 4, from: 3, goal: 1 }], r: 1.6, keeps: 'clocks', label: ['Turn the hands', '拨一下指针'], ask: ['(Three clocks, and each stopped at its own hour. The big one over the bed says three.)', '（三座钟，各停各的。床头的大钟指着三点。）'], say: ['Tick. Tock. The whole room breathes in.', '嘀嗒，嘀嗒，整间屋子都吸了一口气。'] },
      { kind: 'repeat', spots: [{ at: [52.2, -27.4], note: 0 }, { at: [52.2, -26.3], note: 2 }, { at: [52.2, -25.2], note: 4 }, { at: [52.6, -24.1], note: 7 }], tune: [3, 1, 2, 0, 3], r: 1.2, keeps: 'awake', label: ['Ring the rosebud', '摇一摇玫瑰苞'], say: null },
    ],
    say: [['Mmh ... is it Tuesday?', '嗯……今天星期二吗？'], ['They forgot to invite one old lady to a party. One! And I had to lie down for it.', '他们办宴会，漏请了一位老太太。就一位！结果躺下的是我。'], ['A spindle, one small prick. I was only curious how thread is made. I still am.', '一根纺锤，轻轻一扎。我只是好奇线是怎么纺的，现在也还好奇。']],
    text: ['Behind the thorns three clocks had stopped, and somebody slept on a hundred years. No kiss was needed. Only the right hour and her own lullaby.', '荆棘后面，三座钟停了，有人一睡百年。不需要谁来吻她，只要对的时辰，和她自己的摇篮曲。'],
    later: [['I am awake! I was only resting my eyes.', '我醒着呢！只是闭目养神。'], ['A hundred years of dreams. In most of them I was late.', '做了一百年的梦，多半都在迟到。'], ['I spin my own thread now. With a thimble.', '现在我自己纺线，戴着顶针。']],
  },
  {
    id: 'reader', land: 'castle', at: [-30, -49], r: 11, who: ['Maud', '墨德'], title: ['The Library with One Guest', '只有一位客人的书房'],
    heard: 'bellwater', clue: ['Under the castle that hangs in the air somebody keeps books. She borrows more than she brings back, and so does he.', '悬在天上的城堡底下，有人守着一屋子书。她借的比还的多，他也一样。'],
    steps: [
      { kind: 'route', order: true, tops: [0.7, 1.25, 1.8, 2.35, 2.85, 3.3, 3.75], points: [[-34.7, -45], [-36, -47.4], [-36.1, -50.1], [-35.1, -52.6], [-33.1, -54.4], [-30.5, -55.2], [-30, -52.7]], r: 1.1, keeps: 'found', ask: ['Could you look on top of the shelf? I hear breathing up there. The books will carry you.', '能帮我看看书架顶上吗？我听见上面有呼吸声。踩着书堆就能上去。'], say: ['Something big sits behind the shelf and tries to be small. It holds a rose under glass.', '书架后面蹲着个大家伙，努力缩成一小团，怀里护着玻璃罩里的玫瑰。'] },
      { kind: 'place', things: [{ at: [-24.4, -46.4] }, { at: [-34.9, -42.6] }, { at: [-25.2, -53.8] }], holes: [{ at: [-31.5, -51.2], takes: 2 }, { at: [-30, -51.5], takes: 0 }, { at: [-28.5, -51.2], takes: 1 }], r: 1.9, keeps: 'shelf', label: ['Pick up the book', '捡起书'], put: ['Put it back', '放回去'], ask: ['He threw three books at me. Then he was sorry. Each has its own place: look at the colour.', '他朝我扔了三本书，扔完又后悔。每本都有自己的位置，看颜色。'], say: ['The big one looks round the shelf. "Chapter four," it mumbles. "Please."', '大家伙从书架后探出头，小声说：“第四章……拜托了。”'] },
      { kind: 'light', spots: [{ at: [-29.2, -48.2] }], r: 1.8, keeps: 'read', label: ['Sit down and listen', '坐下来听'], say: null },
    ],
    say: [['There. He only growls when nobody reads to him.', '好了。没人给他念书，他才会吼。'], ['Everybody asked if I was afraid. Nobody asked what we were reading.', '人人都问我怕不怕，没人问我们在读什么。'], ['The rose keeps its leaves now. I would call that a good chapter.', '玫瑰不再掉花瓣了。这一章，写得不错。']],
    text: ['Under the castle she read to somebody whom nobody dared to visit. You climbed the books, put three back, and stayed for a chapter.', '城堡底下，她给一个没人敢拜访的家伙念书。你爬上书堆，放回三本，又留下听了一章。'],
    later: [['Shh. Chapter nine. He is crying a little.', '嘘，第九章了，他有点想哭。'], ['He dusts now. With his tail.', '他现在会掸灰了，用尾巴。'], ['I came for one book. That was a long time ago.', '我本来只想借一本书，那是很久以前的事了。']],
  },
  {
    id: 'carpet', land: 'bellwater', at: [16.5, 40.5], r: 10, far: [[30, 90.8]], // her stall, and from the lamps on the top of the Bell Spire (C.spire.princess)
    who: ['Samira', '茉娅'], title: ['The Trader from the Palace', '宫里来的小贩'],
    clue: ['There is a new trader by the harbour. Sells lamps, gives the apricots away for nothing, and never saw a coin in her life.', '码头边来了个新摊贩。卖灯，杏子却白送，像是一辈子没见过铜钱。'],
    steps: [
      { kind: 'route', order: true, clock: 19, tops: [0.85, 1.5, 2.15, 2.15, 1.6, 1.0], points: [[19.1, 44.8], [20.9, 42.8], [21.5, 40.2], [20.6, 37.7], [18.6, 35.9], [15.9, 35.5]], r: 1.05, keeps: 'roofs', ask: ['Shh! The palace is looking for me. Over the roofs, quick, before they turn the corner!', '嘘！宫里的人在找我。从棚顶上走，快，趁他们还没拐过来！'], late: ['Too slow, they are round the corner. Hide, and once more!', '慢了，他们拐过来了。躲一躲，再来一次！'], say: ['Ha! You run like somebody who has stolen bread. Oh no. Now those two have my purse!', '哈！你跑起来像偷过面包的人。哎呀，那两个家伙拿了我的钱袋！'] },
      { kind: 'fight', keeps: 'purse', say: ['Thank you! But they will be back. I know where no guard climbs: the top of the Bell Spire. Come and find me there!', '谢谢你！可他们还会回来的。有个地方卫兵爬不上去：钟石峰顶。来那儿找我吧！'] },
      { kind: 'turn', at: [30, 90.8], parts: [{ at: [27.5, 92.7], n: 5, from: 0, goal: 3 }, { at: [32.5, 92.7], n: 5, from: 4, goal: 2 }, { at: [33.7, 90.4], n: 5, from: 1, goal: 4 }], r: 1.5, keeps: 'lamps', label: ['Rub the lamp', '擦一擦灯'], ask: ['Rub them until each lamp has the colour of its own cushion. One of them knows the way home, and the way out.', '擦一擦，让每盏灯和自己的坐垫一个颜色。其中一盏认得回家的路，也认得出去的路。'], say: null },
    ],
    say: [['It floats! Only a hand high. But it floats.', '飞起来了！只有一掌高，可它真的飞起来了。'], ['In the palace every door opens for me. Except the front one.', '宫里每扇门都为我开，除了大门。'], ['I want to know what the world smells like before I am told whom to marry.', '在别人告诉我该嫁给谁之前，我想先闻闻这个世界是什么味道。']],
    text: ['A trader who gave everything away, a carpet that wanted to be somewhere else, and three lamps on top of the Bell Spire. No palace wall is as high as that.', '一个什么都白送的小贩，一条总想去别处的毯子，钟石峰顶的三盏灯。宫墙可没有这么高。'],
    later: [['Two coins for a lamp? Or two lamps for a coin? I always forget.', '两枚铜钱一盏灯？还是两盏灯一枚铜钱？我老是忘。'], ['I bought a pear today. With money! I counted it myself.', '今天我买了一个梨。用钱买的！我自己数的。'], ['The carpet likes you. It never lies flat for the guards.', '毯子喜欢你。对着卫兵，它从来不肯躺平。']],
  },
  {
    id: 'archer', land: 'peak', at: [-13, -62], r: 10, lift: { r: 3.7, h: 5.2 }, who: ['Una', '尤娜'], title: ['The Bear Who Was No Bear', '不是熊的熊'],
    heard: 'skerry', clue: ['On the far side of the giants\' mountain somebody shoots at the wind. And she talks to her bear as if it were her brother.', '巨兽山的背面，有人对着风射箭。她跟她的熊说话，就像跟自己的哥哥说话。'],
    steps: [
      { kind: 'fight', keeps: 'pass', say: ['Good hands! The wind took my flags. Come up, if you dare. He will not bite, he has manners.', '好身手！风把我的旗子吹乱了。有胆就上来吧。他不咬人，他很有礼貌。'] },
      { kind: 'route', order: true, tops: [0.95, 1.85, 2.75, 3.6, 4.4, 5.2], points: [[-7.9, -60.6], [-7.8, -63.1], [-8.9, -65.4], [-11, -66.9], [-13.6, -67.3], [-14.4, -64.7]], r: 1.1, keeps: 'climb', say: ['Three flags, one wind. Set them the way my hair blows, then I can hit it.', '三面旗，一股风。让它们跟我头发飘的方向一样，我就能射中了。'] },
      { kind: 'turn', parts: [{ at: [-15.4, -61.7], n: 4, from: 1, goal: 0 }, { at: [-10.6, -61.7], n: 4, from: 2, goal: 0 }, { at: [-13, -59.5], n: 4, from: 3, goal: 0 }], r: 1.5, keeps: 'flags', label: ['Turn the flag', '转一下旗子'], say: ['Hold your breath ... now!', '屏住呼吸……就是现在！'] },
      { kind: 'light', spots: [{ at: [-11.3, -63.5] }], r: 1.7, keeps: 'bear', label: ['Scratch the bear', '给熊挠挠'], say: null },
    ],
    say: [['Did you hear that? He laughed! He has not laughed since he had hands.', '你听见了吗？他笑了！自从没了手，他就再没笑过。'], ['My brother said he would rather be a bear than come home for dinner. Something old was listening.', '我哥哥说，宁可变成熊也不回家吃饭。偏偏有个古老的东西听见了。'], ['At night he is himself again, for an hour. I keep his plate warm.', '到了夜里，他能变回自己一个小时。我总给他把饭温着。']],
    text: ['She shot at the wind and hit it. The bear beside her folded his paws like somebody who has learned to sit at a table.', '她对着风射箭，射中了。身边的熊叠着爪子，像个学过餐桌礼仪的人。'],
    later: [['He ate my porridge. He says it was three other bears.', '他吃了我的粥，还赖给另外三只熊。'], ['Aim a little beside it. The wind does the rest.', '瞄偏一点点，剩下的交给风。'], ['A comb? For this hair? I broke four.', '梳子？梳这头发？我都梳断四把了。']],
  },
];
export const TALE = Object.fromEntries(TALES.map(q => [q.id, q]));
export const stepOf = (tales, id) => { const n = tales?.[id]; return Number.isInteger(n) && n > 0 ? Math.min(n, TALE[id]?.steps.length ?? 0) : 0; };
export const isDone = (tales, id, told = null) => { const q = TALE[id]; return !!q && (q.told ? !!told?.(q.told) : stepOf(tales, id) >= q.steps.length); };
export const clueOf = (land, tales) => TALES.filter(q => (q.heard ?? q.land) === land && q.clue && !isDone(tales, q.id)).map(q => q.clue); // what somebody of that land may let slip
// Where you have to be for a step: a fight is at its own home, the others as at the home of a visitor
const isThere = (row, i, at) => { const h = row.steps[i].kind === 'fight' ? HOMES[`t_${row.id}${i}`] : null; return h ? Array.isArray(at) && at.every(Number.isFinite) && (at[0] - h.x) * (at[0] - h.x) + (at[1] - h.z) * (at[1] - h.z) < 1600 : nearStep(row.steps[i], at); };

// ---- SHE WALKS WITH YOU. Who has a page may ask her along: about ten minutes of play (the page tells how much was played, the service lets no more pass than
// the clock did), then she goes home and wants a moment for herself. Nobody loses anything by it, and there is no limit to how often.
//   p.tales.guest = { id, left: s, at }     p.tales.rest = { id: until }
export const WALK = 600, REST = 120000, SLACK = 5;
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
export const MEN = { orin: 64, kael: 65 }; // VESPER: two men may walk with you as well, each once he taught you his skill (rules/hero.js: won). They are no tale and have no page
const walks = id => has(TALE, id) || has(MEN, id);
export const guestOf = tales => { const g = tales?.guest; return g && walks(g.id) && g.left > 0 ? g : null; };
export const restOf = (tales, id, now) => Math.max(0, (Number(tales?.rest?.[id]) || 0) - now); // ms until she would like to come again
export const isSaved = (p, id) => { if (has(MEN, id)) return !!p.hero?.won?.includes(MEN[id]); const q = TALE[id]; return !!q && (q.told ? !!p.guards?.cs_dragon : stepOf(p.tales, id) >= q.steps.length); }; // the castle: you came past its dragon
function goHome(p, id, now) { p.tales.guest = null; p.tales.rest = { ...Object.fromEntries(Object.entries(p.tales.rest || {}).filter(([k, v]) => walks(k) && v > now)), [id]: now + REST }; }
function walkTale({ p, args, now, part }, no) { // { walk: id } | { spent: s } | { home: true }
  const T = p.tales ??= {}, g = guestOf(T); part?.('tales');
  if (args.walk !== undefined) { const id = args.walk; if (!walks(id)) no('bad'); if (g?.id === id) return { walk: id, stay: g.left, again: true }; if (!isSaved(p, id) || id === 'ice' && !isStanding(p.tales.snow, now)) no('not_ready'); if (restOf(T, id, now)) no('tired'); if (g) goHome(p, g.id, now); T.guest = { id, left: WALK, at: now }; return { walk: id, stay: WALK }; }
  if (!g) return { walk: null, again: true };
  if (args.home === true) { goHome(p, g.id, now); return { walk: null }; }
  const s = args.spent; if (!Number.isFinite(s) || s < 0) no('bad'); const left = Math.round(g.left - Math.min(s, Math.max(0, (now - g.at) / 1000) + SLACK)); T.guest = { id: g.id, left: Math.max(1, left), at: now }; return { walk: g.id, stay: T.guest.left }; // the last second is hers: she says goodbye herself
}

// { id, step, at: [x, z], answer }. In order, only at the place, only the right answer; done once is done for ever and nothing comes twice
export function helpTale(x, no) {
  const { p, args } = x; if (['walk', 'spent', 'home'].some(k => args[k] !== undefined)) return walkTale({ p, args, now: x.now, part: k => x.part(k) }, no);
  const row = has(TALE, args.id) && TALE[args.id].steps.length ? TALE[args.id] : no('bad'), s = stepOf(p.tales, row.id), i = args.step;
  if (!Number.isInteger(i) || i < 0 || i >= row.steps.length) no('bad');
  if (i < s) { x.part('tales'); return { again: true, tale: row.id, step: s }; }
  if (i > s) no('not_ready');
  if (row.closed) no('not_now');
  if (!isThere(row, i, args.at)) no('far');
  if (row.steps[i].kind === 'fight' ? !allFell(p.tales, row.id, i) : !check(row.steps[i], args.answer)) no('tune');
  (p.tales ??= {})[row.id] = i + 1; x.part('tales');
  return { tale: row.id, step: i + 1, ...(i + 1 === row.steps.length ? { page: row.id } : {}) };
}
