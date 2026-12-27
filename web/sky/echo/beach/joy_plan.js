// Coral Beach: what the people there say and do while the palace of the princess stands. Only words and numbers, no picture: tests/sky/beach_joy.test.mjs. The show: joy.js.
//   stateOf({ own, friend, her }) -> 'mine' | 'her' (she walks beside you) | 'friend' (his palace stands, yours does not) | '' (melted, or never there)
//   const P = createPlan({ told, tell, rnd })     P.step(dt, { state, key, near, quiet, sees }) -> 'big' | 'small' | 'chat' | 'end' | ''     P.line(state, sort) -> [English, Chinese]
export const LINES = [ // when it may be said · sort: cheer (all together) or chat (now and then) or greet (to her) · point: who says it shows you the palace
  { when: 'mine', sort: 'cheer', say: ['The princess is home!', '公主回家啦！'] },
  { when: 'mine', sort: 'cheer', say: ['She\'s back!', '她回来了！'] },
  { when: 'mine', sort: 'cheer', say: ['Look, her palace!', '快看，她的宫殿！'], point: true },
  { when: 'mine', sort: 'chat', say: ['The princess is home, the princess is home!', '公主回家啦，公主回家啦！'] },
  { when: 'mine', sort: 'chat', say: ['Did you hear her sing?', '你听到她唱歌了吗？'] },
  { when: 'mine', sort: 'chat', say: ['A palace of ice, by the sea!', '海边的冰宫殿！'], point: true },
  { when: 'mine', sort: 'chat', say: ['It was you who brought her home!', '是你把她送回家的！'] },
  { when: 'mine', sort: 'chat', say: ['See how it shines!', '看它多亮啊！'], point: true },
  { when: 'mine', sort: 'chat', say: ['I waved, and she waved back!', '我挥了手，她也朝我挥手了！'] },
  { when: 'mine', sort: 'chat', say: ['Ice cream for the princess!', '请公主吃冰淇淋！'] },
  { when: 'mine', sort: 'chat', say: ['I missed her songs.', '我一直想念她的歌。'] },
  { when: 'mine', sort: 'chat', say: ['Her snowman slides down the stairs!', '她的雪人从楼梯上滑下来啦！'] },
  { when: 'her', sort: 'greet', say: ['Welcome home, princess!', '欢迎回家，公主！'] },
  { when: 'her', sort: 'greet', say: ['Hello, princess!', '公主好！'] },
  { when: 'her', sort: 'greet', say: ['Come and dance with us, princess!', '公主，来和我们跳舞吧！'] },
  { when: 'friend', sort: 'cheer', say: ['Look, a palace of ice!', '快看，冰宫殿！'], point: true },
  { when: 'friend', sort: 'cheer', say: ['{name} did it!', '{name}做到啦！'] },
  { when: 'friend', sort: 'cheer', say: ['Hooray for {name}!', '{name}真棒！'] },
  { when: 'friend', sort: 'chat', say: ['That is {name}\'s palace!', '那是{name}的宫殿！'], point: true },
  { when: 'friend', sort: 'chat', say: ['So much ice, and so warm here!', '那么多冰，这里却这么暖！'] },
  { when: 'friend', sort: 'chat', say: ['I can see the towers from my towel.', '我躺在毛巾上就能看到塔尖。'], point: true },
];
export const TIME = { big: 7.5, small: 3.6, first: 6, chat: [7, 14], again: 240, away: 20, settle: .6 }; // seconds: how long they cheer, how often they chat, how long until a new cheer and how long you must have been away
export const stateOf = ({ own = false, friend = false, her = false } = {}) => (own ? her ? 'her' : 'mine' : friend ? 'friend' : '');
const fits = (l, state, sort) => l.sort === sort && (l.when === state || state === 'her' && l.when === 'mine'); // with her beside you they still talk of her palace
export const linesOf = (state, sort) => LINES.filter(l => fits(l, state, sort));

export function createPlan({ told = () => false, tell = () => {}, rnd = Math.random } = {}) {
  let was = '', wait = 0, since = Infinity, off = Infinity, here = 0; const bag = {}, next = () => TIME.chat[0] + (TIME.chat[1] - TIME.chat[0]) * rnd();
  return {
    step(dt, { state = '', key = '', near = false, quiet = false, sees = true }) {
      since += dt; if (!state) { const end = !!was; was = ''; here = 0; off = Infinity; since = Infinity; return end ? 'end' : ''; } was = state; if (!near) { here = 0; off += dt; return ''; }
      here += dt; if (quiet || here < TIME.settle) return ''; // a game or a fight: nothing is lost, they cheer after it
      if (sees && !told(key)) { tell(key); since = 0; off = 0; wait = TIME.big + 3; return 'big'; } if (sees && off >= TIME.away && since >= TIME.again) { since = 0; off = 0; wait = TIME.small + 4; return 'small'; } if (sees) off = 0;
      if (!told(key)) return ''; /* they are behind your back: they wait until you see them */ if ((wait -= dt) > 0) return ''; wait = next(); return 'chat';
    },
    line(state, sort) { const k = state + sort, l = bag[k]?.length ? bag[k] : bag[k] = linesOf(state, sort).map(q => [sort === 'cheer' ? 0 : rnd(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]); return l.shift() || null; }, // each once before one comes back
  };
}
