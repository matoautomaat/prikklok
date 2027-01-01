// What is said and written in The Dancing Ladle, in English and Chinese. pick(k, zh): one of a few lines, so nobody says the same thing all evening.
export const NAME = ['The Dancing Ladle', '舞勺火锅'];
export const DO = {
  join: ['Dance along', '一起跳'], sit: ['Take a seat', '坐下'], ask: ['A table, please', '请给我一张桌'], who: ['Hostess', '迎宾'], dancers: ['The ladle crew', '舞勺小队'], seat: ['Your table', '您的桌子'], up: ['Stand up', '起身'],
};
export const LINES = {
  hello: [['Welcome to The Dancing Ladle! Warm broth, warm seats.', '欢迎光临舞勺火锅！汤暖，座也暖。'], ['There you are! We kept the pot warm for you.', '您来啦！锅一直给您热着呢。'], ['Come in, come in! Do you hear it bubbling?', '快请进！听见锅里咕嘟咕嘟了吗？']],
  table: [['This way! The table with the glowing ring is yours.', '这边请！地上有光圈的那张桌就是您的。'], ['A lovely table is free. Follow the light on the floor!', '有张好桌空着，跟着地上的光走就到！']],
  seated: [['Sit wherever you like, every seat has a good view of the pot.', '随便坐，每个位子都看得见锅。']],
  dance: [['Stir, stir, taste it... mm!', '搅一搅，尝一口……嗯！'], ['Join us! The ladle goes round by itself.', '来一起跳！勺子自己会转。'], ['One, two, and up with the steam!', '一、二，跟着热气往上！']],
  joined: [['You have it! Up with that ladle!', '跳得好！勺子举高高！'], ['Now it is a real pot party!', '这下真热闹了！']],
  bye: [['Come back soon, the pot never sleeps!', '常来呀，锅从不打烊！'], ['Thank you! Watch the step, and keep dancing.', '谢谢光临！慢走，路上也要跳着走。']],
};
let n = 0; export const pick = (k, zh) => { const l = LINES[k]; return l[n++ % l.length][zh]; };
