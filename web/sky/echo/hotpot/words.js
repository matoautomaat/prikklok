// What is said and written in The Dancing Ladle, in English and Chinese. pick(k, zh): one of a few lines, so nobody says the same thing all evening.
export const NAME = ['The Dancing Ladle', '舞勺火锅'];
export const DO = {
  join: ['Dance along', '一起跳'], sit: ['Take a seat', '坐下'], ask: ['A table, please', '请给我一张桌'], who: ['Hostess', '迎宾'], dancers: ['The ladle crew', '舞勺小队'], seat: ['Your table', '您的桌子'], up: ['Stand up', '起身'],
  sauce: ['Mix a sauce', '调蘸料'], bar: ['Sauce bar', '小料台'], snack: ['Snacks and games', '小吃和游戏'], corner: ['Waiting corner', '等位区'],
};
export const PANEL = {
  broth: ['Your broth: one to four', '选汤底：一到四种'], pour: ['Pour it in', '倒进锅里'], menu: ['What would you like? Up to six plates', '想吃什么？最多六盘'], order: ['Order', '下单'],
  sauce: ['Mix your own sauce', '调自己的蘸料'], empty: ['Start again', '重新调'], take: ['Take this bowl', '就要这碗'], plain: ['Tap what you like', '点你喜欢的'], coming: ['Your plates are on their way', '菜马上就来'], cook: ['Tap a plate: in it goes. Tap it in the pot: out it comes', '点盘子下锅，点锅里的捞出来'],
  more: ['Menu', '菜单'], noodle: ['Noodle show', '捞面表演'], cake: ['Birthday', '生日歌'], crew: ['Dance line', '舞队'], fruit: ['Fruit', '水果'], bowl: ['Sauce', '蘸料'], up: ['Stand up', '起身'], shut: ['Close', '关上'], pairs: ['Pairs', '翻牌配对'], cups: ['Three cups', '三只杯子'],
  snacks: ['Help yourself while you wait', '等位时随便吃'], pop: ['Popcorn', '爆米花'], orange: ['Orange slices', '橙子片'], pickle: ['Pickled radish', '腌萝卜'], end: ['Some fruit to finish', '最后来点水果'], thanks: ['Thank you, goodbye', '谢谢，再见'], again: ['Play again', '再来一次'], won: ['All pairs found!', '全部配对！'], look: ['Keep your eye on the dumpling', '盯住饺子'], where: ['Which cup?', '在哪只杯子下？'], yes: ['There it is!', '就在这儿！'], no: ['Over there! Again?', '在那边！再来？'], clap: ['Clap along', '一起拍手'], halt: ['Enough for now', '先到这儿'], blow: ['Blow out the candle', '吹蜡烛'], wish: ['May it come true!', '愿望成真！'],
};
export const MARKS = { raw: ['Still raw', '还没熟'], near: ['Almost: nice and light', '刚断生'], right: ['Perfect!', '刚刚好！'], soft: ['A bit soft', '有点老'], gone: ['Fell apart: good soup', '煮化了，汤更鲜'] };
export const LINES = {
  soon: [['One moment, we are just lighting the lamps!', '请稍等，马上开门！']],
  hello: [['Welcome to The Dancing Ladle! Warm broth, warm seats.', '欢迎光临舞勺火锅！汤暖，座也暖。'], ['There you are! We kept the pot warm for you.', '您来啦！锅一直给您热着呢。'], ['Come in, come in! Do you hear it bubbling?', '快请进！听见锅里咕嘟咕嘟了吗？']],
  table: [['This way! The table with the glowing ring is yours.', '这边请！地上有光圈的那张桌就是您的。'], ['A lovely table is free. Follow the light on the floor!', '有张好桌空着，跟着地上的光走就到！']],
  seated: [['Sit wherever you like, every seat has a good view of the pot.', '随便坐，每个位子都看得见锅。']],
  dance: [['Stir, stir, taste it... mm!', '搅一搅，尝一口……嗯！'], ['Join us! The ladle goes round by itself.', '来一起跳！勺子自己会转。'], ['One, two, and up with the steam!', '一、二，跟着热气往上！']],
  joined: [['You have it! Up with that ladle!', '跳得好！勺子举高高！'], ['Now it is a real pot party!', '这下真热闹了！']],
  towel: [['A warm towel for your hands, and an apron for that lovely outfit.', '给您热毛巾，再系上围裙，衣服不怕溅。']],
  broths: [['Which broth shall I pour? You may choose four!', '想要什么汤底？可以选四种哦！']], shared: [['Your friend has the pot going. Shall we share it?', '您的朋友已经开锅了，一起吃吧！']],
  menu: [['Everything is fresh. What may I bring you?', '都是新鲜的，想吃点什么？']], go: [['Coming right up!', '马上就来！'], ['I will run!', '我这就去！']],
  plates: [['Here you are! The beef needs only a moment.', '您的菜来啦！牛肉涮一下就好。'], ['Careful, hot! Enjoy it.', '小心烫，请慢用。']], sauce: [['A little bowl of our house sauce, until you mix your own.', '先给您一碗本店蘸料，您也可以自己调。']],
  crew: [['Everybody low, arms wide, here we go!', '蹲低，张开手，跳起来！'], ['Clap with us! Left, and right!', '一起拍手！向左，向右！']],
  show: [['Oh, you must see this. Chef, a noodle that dances!', '这个您一定要看。师傅，来一根会跳舞的面！']], noodle: [['One piece of dough, one very long noodle. Watch!', '一团面，一根长长的面，看好啦！'], ['Mind your heads, it wants to dance!', '小心头顶，它要跳舞啦！']],
  wish: [['Make it a good one. Happy birthday!', '许个好愿望，生日快乐！']],
  fruit: [['Sweet and cold, on the house.', '又甜又凉，本店送的。']], bye: [['Come back soon, the pot never sleeps!', '常来呀，锅从不打烊！'], ['Thank you! Watch the step, and keep dancing.', '谢谢光临！慢走，路上也要跳着走。']],
};
let n = 0; export const pick = (k, zh) => { const l = LINES[k]; return l[n++ % l.length][zh]; };
