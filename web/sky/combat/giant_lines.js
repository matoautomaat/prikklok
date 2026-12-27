// Made by art/sky/giant_voices.py, not by hand. Where each roar stands in assets/say/giant-<id>.mp3: [from, how long] in seconds. Four for each giant: at the start, two new acts, its great blow.
export const ROARS = {
  nian: { start: [0.1, 3.54], act2: [3.76, 2.72], act3: [6.6, 2.92], great: [9.64, 2.3] },
  krakel: { start: [0.1, 3.1], act2: [3.32, 2.7], act3: [6.14, 3.0], great: [9.26, 2.7] },
  diepbek: { start: [0.1, 3.3], act2: [3.52, 2.8], act3: [6.44, 3.0], great: [9.56, 2.7] },
  donderwiek: { start: [0.1, 3.225], act2: [3.445, 3.06], act3: [6.625, 3.17], great: [9.915, 3.06] },
  plough: { start: [0.1, 3.1], act2: [3.32, 2.2], act3: [5.64, 2.8], great: [8.56, 1.9] },
  bellhart: { start: [0.1, 3.4], act2: [3.62, 3.26], act3: [7.0, 3.365], great: [10.485, 3.225] },
  croaker: { start: [0.1, 3.21], act2: [3.43, 2.18], act3: [5.73, 2.96], great: [8.81, 1.9] },
  skerrok: { start: [0.1, 4.2], act2: [4.42, 3.6], act3: [8.14, 3.9], great: [12.16, 3.4] },
  ashyoke: { start: [0.1, 3.878], act2: [4.098, 2.405], act3: [6.623, 2.126], great: [8.869, 2.326] },
  empress: { start: [0.1, 4.602], act2: [4.822, 2.318], act3: [7.26, 2.643], great: [10.023, 2.944] },
  holle: { start: [0.1, 4.262], act2: [4.482, 3.842], act3: [8.443, 2.939], great: [11.503, 3.168] },
  uninvited: { start: [0.1, 3.53], act2: [3.75, 3.2], act3: [7.07, 3.365], great: [10.555, 3.09] },
};
// What the three who can speak say: Japanese as it is spoken, English, Chinese.
export const WORDS = {
  ashyoke: {
    start: ["我が軛から、逃れた者はいない。", "No one has ever slipped my yoke.", "从没有人，逃得出我的枷锁。"],
    act2: ["鎖よ、目を覚ませ！", "Chains, wake!", "锁链啊，醒来！"],
    act3: ["すべて、灰になれ！", "Let it all be ash!", "一切，都化为灰烬吧！"],
    great: ["鉄槌を、受けてみよ！", "Now feel the hammer!", "接我这一锤！"],
  },
  empress: {
    start: ["私の石の下で、静かにお眠りなさい。", "Sleep now, quietly, beneath my stones.", "在我的石头下面，静静地睡吧。"],
    act2: ["輪は、閉じたわ。", "The ring is closed.", "圆环，已经合上了。"],
    act3: ["もう、遊びはおしまい。", "No more games.", "游戏，到此为止。"],
    great: ["百の足よ、踊りなさい！", "Dance, my hundred feet!", "百足啊，起舞吧！"],
  },
  holle: {
    start: ["この中には、誰もいない。", "There is no one inside.", "这斗篷里，空无一人。"],
    act2: ["月を、半分あげよう。", "Here. Take half the moon.", "月亮，分你一半。"],
    act3: ["夜が、満ちる。", "The night is full.", "夜，满了。"],
    great: ["月は、もう見えない。", "The moon is gone.", "月亮，已经看不见了。"],
  },
  uninvited: {
    act2: ["", "Sit still, dear. It only takes one stitch.", "坐好别动，亲爱的。只要缝一针。"],
    act3: ["", "I only want what everybody has. More time.", "我只想要大家都有的东西。多一点时间。"],
  },
};
