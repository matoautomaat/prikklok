// PARTY PLAZA: the games, in the order of the gates and of the wheel (art/sky/party.py: ICON). Text is [English, Chinese]: one name, one sentence, that is all anybody has to read.
// hands: 'stick' | 'drag' | 'tap' (hands.js).  how: what the finger does, when 'drag anywhere' says too little.  act: the word on the big button.  file: view_<id>.js (picture) and rules/<id>.js (rules). A gate without `on` has no game yet.
export const PARTY = {
  steamer: { on: 1, name: ['Dumpling Rain', '天降饺子'], line: ['Stand on the shadows and catch the dumplings!', '站到影子上，接住饺子！'], act: ['Bump', '撞'] },
  pond: { on: 1, name: ['Lotus Bump', '荷叶碰碰'], line: ['Push the others off the leaf!', '把别人撞下荷叶！'], act: ['Dash', '冲'] },
  fizz: { on: 1, name: ['Hot Lantern', '烫手灯笼'], line: ['Touch somebody to pass on the lantern!', '碰到别人，把灯笼传出去！'], act: ['Dash', '冲'] },
  sleep: { on: 1, name: ['Sleeping Nian', '别吵醒年兽'], line: ['Take buns, but do not wake the beast!', '偷包子，别吵醒年兽！'] },
  wok: { on: 1, name: ['Golden Tofu', '金黄豆腐'], line: ['Swipe to turn the tofu. Fry every side golden!', '滑一下翻豆腐，每面都煎金黄！'] },
  cloud: { on: 1, name: ['Cloud Hop', '云朵抢金'], line: ['Pick a cloud. Alone on it, the coins are yours!', '选一朵云，独自落上去金币就归你！'] },
  photo: { on: 1, name: ['Picture Day', '抢镜头'], line: ['Press when the button lights up: jump into the picture!', '按钮一亮就按，跳进照片里！'], act: ['Jump', '跳'] },
  count: { on: 1, name: ['How Many?', '数一数'], line: ['Tap once for every chicken!', '每看到一只鸡就点一下！'] },
  pearl: { on: 1, name: ['Pearl Magnet', '磁珠大战'], line: ['Pull pearls along and bring them to your bowl!', '吸住珍珠，带回自己的碗！'], act: ['Pull', '吸'] },
  ride: { on: 1, name: ['Nian Ride', '年兽来了'], line: ['One rides, three run!', '一个骑，三个跑！'], act: ['Jump', '跳'] },
  night: { on: 1, name: ['Lantern Night', '点灯'], line: ['Together: light every lantern before the wind!', '一起来：赶在起风前点亮所有灯笼！'], act: ['Light', '点'] },
  tiles: { on: 1, name: ['Tile Step', '记住砖'], line: ['Remember the picture, run to the right tile!', '记住图案，跑到对的砖上！'], act: ['Jump', '跳'] },
  duck: { on: 1, name: ['Duck!', '低头！'], line: ['A beam? Tap to duck. The later, the more points!', '横梁来了就点一下低头，越晚分越多！'] },
  train: { on: 1, name: ['Last Seat', '抢座位'], line: ['Doors open? Run in! There are not enough seats!', '门一开就冲进去，座位不够哦！'], act: ['Dash', '冲'] },
  cups: { on: 1, name: ['Dizzy Cups', '晕晕转杯'], line: ['Draw circles to spin your cup. Red ring? Slow down!', '画圈圈转茶杯，圈变红就慢一点！'], how: ['draw circles', '画圈圈'] },
};
// games for four at another gate of the park, not on the wheel: PARTY knows them, ORDER (the gates of the plaza) does not
export const ORDER = Object.keys(PARTY), MORE = {
  bell: { on: 1, at: 'rain', name: ['Bell Skip', '踏铃跳绳'], line: ['Tap to jump over the rope. Gold counts most!', '点一下跳过绳子，金色的分最多！'] },
  race: { on: 1, at: 'parcel', name: ['Shell Dash', '龟壳赛车'], line: ['Race round the island. Bump them off the road!', '绕着小岛跑，把别人撞歪！'], act: ['Dash', '冲'] },
  wake: { on: 1, at: 'skiff', name: ['Paddle Pair', '双人划船'], line: ['Two in a boat, one oar each. Tap to row, rest to turn!', '两人一条船，一人一支桨。点一下划，停一停就转弯！'] },
  memory: { on: 1, at: 'whisper', name: ['Twin Friends', '找朋友'], line: ['All at once: turn two cards. The same friend twice is yours!', '大家一起翻！翻到两张一样的就归你！'] },
}; Object.assign(PARTY, MORE);
export const READY = ORDER.filter(k => PARTY[k].on), ROUNDS = 3, COLOURS = ['#e8452f', '#2f8fe0', '#ffc93a', '#46b85a'];
export const NAME = ['Party!', '派对！'];
export const WORDS = {
  you: ['YOU', '你'], again: ['Again!', '再来！'], out: ['Out', '离开'], next: ['Next game…', '下一个…'], invite: ['Invite', '邀请'], play: ['Play', '玩'], go: ['Go!', '开始！'], end: ['Finish!', '时间到！'], wins: ['{n} wins!', '{n} 赢了！'], win: ['{n} win!', '{n} 赢了！'], youwin: ['You win!', '你赢了！'], both: ['Shared first!', '并列第一！'],
  asks: ['{n} asks you: {g}', '{n} 邀你玩：{g}'], join: ['Join', '加入'], no: ['Not now', '先不了'], asked: ['Asked…', '已邀请…'], wait: ['It begins in a moment', '马上开始'], late: ['No answer this time', '这次没有回应'], nobody: ['Nobody else is here now', '现在这里没有别人'], failed: ['No connection. Try again.', '没有网络，请再试。'], left: ['{n} left; the computer plays on', '{n} 离开了，电脑接着玩'], hurry: ['Last seconds!', '最后几秒！'], stamp: ['Stamp in your park pass', '护照已盖章'],
};
// which three games a party plays: the wheel turns, and it is the same on every phone
export function wheel(seed, n = ROUNDS, from = READY) { const l = from.slice(), out = []; let r = seed >>> 0; while (out.length < n) { if (!l.length) l.push(...from.filter(k => from.length < 2 || k !== out.at(-1))); r = (Math.imul(r, 1664525) + 1013904223) >>> 0; out.push(l.splice(Math.floor(r / 4294967296 * l.length), 1)[0]); } return out; }
export const say = lang => (k, o = {}) => { let s = (Array.isArray(k) ? k : WORDS[k])[lang === 'zh' ? 1 : 0]; for (const q in o) s = s.replace(`{${q}}`, o[q]); return s; };
