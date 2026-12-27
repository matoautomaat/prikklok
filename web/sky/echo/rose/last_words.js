// WOLKENTUIN, the hundred-year night, film 3 "The last guest": THE ONE TABLE of its clock and its words. The picture (last_shots.js), the letters (film3.js) and the sound all read this.
// SHOTS: [number, from, to] in seconds.   LINES: { from, to, who, en, zh }   who: 'teller' slanted (it is Magda, and nobody knows yet) | 'magda' upright, she speaks in the room | 'guests' | 'gold' Elowen, who takes over the story
// Every line stands at least 2.2 s and at least .25 s for each English word; never two at once; no word at all in 9 and 10. tests/sky/rose_film3.test.mjs measures it.
export const SHOTS = [[1, 0, 8.6], [2, 8.6, 13], [3, 13, 17.2], [4, 17.2, 23.6], [5, 23.6, 28.2], [6, 28.2, 45.4], [7, 45.4, 52.6], [8, 52.6, 57.6], [9, 57.6, 61.6], [10, 61.6, 65.6], [11, 65.6, 73.4], [12, 73.4, 79.2], [13, 79.2, 85]];
export const END = 85;
// what can be heard. A list: more than once. [from, to]: it goes on that long
export const CUES = {
  lamp: [2.2, 4.0, 5.6, 7.0], hat: 9.0, wave: 13.3, crown: 15.0, eye: 17.2, needle: 22.0, shadow: 24.4, // lamp: it goes out for .16 s and the table is shorter
  party: 28.2, strokes: [33.0, .52], pull: 39.6, sew: 41.2, thirteen: 43.8, // strokes: the first of twelve, one every .52 s: the twelfth at 38.72, then silence until she pulls
  back: 45.4, truth: 46.0, smile: [52.9, 55.6], card: 56.2, thread: 57.9, candles: [58.8, 59.6, 60.4, 61.2], black: 61.2, chairs: [63.2, 64.2, 64.9], // truth: one flicker, and the ghosts are people. black: two seconds of nothing until the first chair; the last one is all of them
  last: 65.6, place: 66.4, hand: 69.2, unravel: [70.2, 73.0], fall: 73.0, boot: 74.4, breath: 75.4, window: 76.2, empty: 79.2, spool: [82.0, 84.4], hum: 82.4, cut: 85,
};
const L = (from, to, who, en, zh) => ({ from, to, who, en, zh });
export const LINES = [
  L(.9, 3.6, 'teller', 'Once, there was an old lady nobody invited.', '从前，有一位没人邀请的老奶奶。'), L(4.4, 8.0, 'teller', 'For a hundred years she waited outside, in the cold.', '一百年来，她一直在寒风里等着。'),
  L(9.6, 12.7, 'magda', 'You are the first who ever brought me a chair.', '你是第一个给我搬椅子的人。'),
  L(14.4, 16.9, 'magda', 'There. Now you are a guest too.', '好了。现在，你也是客人了。'),
  L(17.8, 20.2, 'teller', 'That is how the story is told.', '故事一直是这样讲的。'), L(20.9, 23.3, 'teller', 'That is how I always tell it.', '我一直都是这样讲的。'),
  L(25.0, 27.9, 'magda', 'They did not forget to invite me, dear.', '亲爱的，他们没有忘记邀请我。'),
  L(28.6, 32.1, 'teller', 'I made every dress in this house. And I was so afraid to die.', '这屋里的每件衣裳都是我缝的。而我，好怕死。'), L(32.3, 35.4, 'teller', 'Then I saw it: a golden thread in everyone. All their years.', '后来我看见了：每个人心里都有一根金线，那是他们的岁月。'),
  L(35.6, 38.6, 'teller', 'So I made each guest a hat, with a little hook inside.', '于是我给每位客人做了一顶帽子，里面藏着小钩子。'), L(39.0, 41.2, 'teller', 'At midnight, I pulled.', '午夜十二点，我轻轻一拉。'), L(42.0, 45.0, 'teller', 'I sewed their smiles shut. Nobody likes screaming at a party.', '我把他们的笑容缝了起来。派对上，谁也不爱听尖叫。'),
  L(46.4, 49.2, 'teller', 'Only one girl got away. The roses closed around her.', '只有一个女孩逃掉了。玫瑰把她围了起来。'), L(49.6, 52.4, 'teller', 'The thorns were never her prison. They kept me out.', '荆棘从来不是她的牢笼，是用来挡我的。'),
  L(53.8, 57.1, 'magda', 'Ten years from each of them. How many do you have?', '他们每人给了我十年。你有多少年呢？'),
  L(66.4, 68.9, 'guests', 'Stay, Magda. We saved you a place.', '别走，玛格达。我们给你留了位子。'), L(70.0, 72.6, 'teller', 'No. Wait. This is not how I tell it.', '不。等等。我不是这样讲的。'),
  L(75.6, 78.6, 'gold', 'Once, there were guests who finally went home.', '从前，有一群客人，终于回家了。'),
  L(79.8, 82.1, 'teller', 'And one empty chair.', '还有一把空椅子。'), L(82.6, 85, 'teller', 'Would you like to sit?', '你要坐坐吗？'),
];
export const shotAt = t => SHOTS.find(s => t < s[2]) ?? SHOTS.at(-1), lineAt = t => LINES.find(l => t >= l.from && t < l.to) ?? null;
