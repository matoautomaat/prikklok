// THE PEACEFUL ONES of the Horned Kingdom 牛角王国: who lives in the town, where they work and what they tell you. Words and measures only; the picture: people.js. Nobody here fights, asks for anything or gives anything.
//   id, kind (their body: art/sky/forge/horn<kind>.py), hue (a tint of beasts/_skin.js), at: [x, z, yaw] their place, does: what their hands do there (beasts/_folk.js)
//   path: [x, z], they walk it there and back by the shared clock and stand a while at both ends (echo/march.js)      pals: who they chat with      says: [English, Chinese], one after the other
const E = Math.PI / 2, W = -E, N = Math.PI, S = 0;
export const PEOPLE = [
  // ---- the market
  { id: 'noodle', kind: 'horncook', hue: 'plain', name: ['Noodle cook', '面馆掌柜'], at: [293.9, -8.4, E], does: 'chat', says: [
    ['Sit down, sit down! The broth has been on the fire since my grandmother.', '坐，坐！这锅汤从我奶奶那时候就一直炖着。'], ['We do not put beef in it. Think about it.', '我们的面里不放牛肉。你想想为什么。'], ['The king eats nine bowls. Then he sleeps, and the whole mountain shakes.', '大王一顿吃九碗，吃完就睡，整座山都跟着抖。'] ] },
  { id: 'bells', kind: 'horncook', hue: 'dawn', name: ['Bell seller', '卖铃铛的'], at: [291.6, 1.2, E], does: 'chat', says: [
    ['Bells! Every knight wears one of mine. So you always hear them before you see them.', '铃铛！卫兵身上挂的都是我家的。所以你总能先听见他们，再看见他们。'], ['No bell for you? Good. With a bell you are never alone.', '你不要铃铛？也对，戴上铃铛可就没有清静了。'], ['A tall one with two banners leads the patrol. Let it pass and it lets you pass.', '背插两面旗的高个子带队巡逻。你让它过去，它也让你过去。'] ] },
  { id: 'turnips', kind: 'hornsmith', hue: 'jade', name: ['Turnip trader', '卖萝卜的'], at: [308.5, -11.4, S], does: 'chat', says: [
    ['Fresh turnips from the fields by the south wall!', '南墙根地里刚拔的萝卜！'], ['A customer with two small feet and no horns. That is new.', '两只小脚、没有角的客人，头一回见。'], ['They say a princess came by. She bought nothing, but she was very polite.', '听说有位公主来过。什么也没买，倒是很有礼貌。'] ] },
  { id: 'gossip1', kind: 'horncook', hue: 'moon', name: ['Neighbour', '街坊'], at: [300.6, -3.4, N], does: 'chat', pals: 'gossip2', says: [
    ['That statue is the first bull. He found this valley because he was lost.', '那座雕像是第一头牛。他是迷了路才找到这片山谷的。'], ['Have you seen the river of lava at night? Warm feet all winter.', '你看过夜里的熔岩河吗？一整个冬天脚都是暖的。'] ] },
  { id: 'gossip2', kind: 'hornsmith', hue: 'moon', name: ['Neighbour', '街坊'], at: [300.4, -5.6, S], does: 'chat', pals: 'gossip1', says: [
    ['We were just talking about you. Only nice things!', '我们正说你呢，都是好话！'], ['Stay on this side of the river if you want quiet. Over there they train, and they do not ask first.', '想清静就待在河这边。河那边在练兵，他们可不会先打招呼。'] ] },
  // ---- the streets
  { id: 'porter', kind: 'hornsmith', hue: 'dawn', name: ['Porter', '脚夫'], at: [300.6, 27, N], path: [[300.6, 27], [297.5, 15.5], [297.8, 3], [298.7, -2], [298.7, -15.4], [295, -24.5], [295.2, -37]], does: 'chat', says: [
    ['Forty sacks today. My back is broad, luckily.', '今天四十袋。幸好我背宽。'], ['To the king? Over the bridge, past the parade ground, through the old gate. I do not go there.', '去见大王？过桥，穿过练兵场，再过老城门。我可不去。'] ] },
  { id: 'sweeper', kind: 'horncook', hue: 'jade', name: ['Court maid', '府里的管家'], at: [311.6, -55, W], does: 'chat', says: [
    ['I have just cleaned these steps. Forty-one hoofprints, every morning.', '台阶我刚擦过。每天早上四十一个蹄印。'], ['The captain and the two in black iron never sit down. I think they cannot.', '统领和那两个黑铁甲的从来不坐。我看是坐不下去。'] ] },
  // ---- the farms
  { id: 'fence', kind: 'hornsmith', hue: 'plain', name: ['Farmer', '农夫'], at: [304, 64, S], does: 'hammer', says: [
    ['This fence again. Somebody leans on it. Somebody heavy.', '又是这道篱笆。有人老靠在上面，还是个胖子。'], ['Hay for breakfast, hay for lunch, noodles in the evening. A good life.', '早上吃草，中午吃草，晚上吃面。日子不错。'] ] },
  { id: 'well', kind: 'horncook', hue: 'jade', name: ['Farmer', '农妇'], at: [296.8, 60.4, W], does: 'stir', says: [
    ['The water tastes of warm stone. You get used to it.', '这水有股热石头味，喝惯就好。'], ['Listen! When the bells stop, the patrol has turned round.', '听！铃声一停，就是巡逻队掉头了。'] ] },
  // ---- over the river: the smiths
  { id: 'smith1', kind: 'hornsmith', hue: 'plain', name: ['Smith', '铁匠'], forge: 0, does: 'hammer', says: [
    ['Mind the sparks!', '小心火星！'], ['I made the great hammers. When one sticks in the ground, it sticks. I am proud of that.', '那些大锤是我打的。一砸进地里就拔不出来，我可得意了。'], ['No swords for guests. House rule.', '刀剑不卖外客，这是规矩。'] ] },
  { id: 'smith2', kind: 'hornsmith', hue: 'moon', name: ['Armourer', '甲匠'], forge: 1, does: 'hammer', says: [
    ['One suit for an Ironyoke takes me a whole winter. And then it grows!', '给铁牛重卫打一身甲要一个冬天。结果它又长个儿了！'], ['A spear reaches far, but only forward. I told them. They do not listen.', '枪刺得远，可只能往前刺。我说过，他们不听。'] ] },
  { id: 'smith3', kind: 'hornsmith', hue: 'dawn', name: ['Bell founder', '铸铃匠'], forge: 2, does: 'hammer', says: [
    ['Ding! Hear that? Almost the right note.', '叮！听见没？音差不多准了。'] ] },
  { id: 'washer', kind: 'horncook', hue: 'plain', name: ['Washer', '洗衣的'], at: [377.1, -41.6, E], does: 'stir', says: [
    ['Red cloaks. Always red. Never wash them with the white shirts.', '红斗篷，永远是红斗篷。千万别跟白衬衫一起洗。'], ['You are bleeding? No? Then you were lucky at the parade ground.', '没受伤吧？那你在练兵场算走运了。'] ] },
];
// in front of whom a smith stands: behind the anvil, with the fire in the back. f: a forge of places/bull_town.js, [name, x, z, quarter]
export const atAnvil = ([, x, z, q]) => { const a = .6, b = -.42; return [x + [a, b, -a, -b][q], z + [b, -a, -b, a][q], [S, E, N, W][q]]; };
