// SMALL GAMES: which game is played where, and the few words of it: [English, Chinese]. where: a gate of the park (places/park.js) or a place at the fair.
export const GAMES = {
  memory: { icon: 'paw', name: ['Twin Friends', '找朋友'], tip: ['Turn two cards. The same friend twice is yours.', '翻两张牌，一样的就归你。'] },
  four: { icon: 'lantern', name: ['Lantern Four', '四灯连线'], tip: ['Tap a column. Four in a row wins.', '点一列放灯，四盏连线就赢。'] },
  cards: { icon: 'dusk', name: ['Last Lantern', '最后一盏灯'], tip: ['Same element or same number. No cards left: you win.', '出同元素或同数字的牌，先出完就赢。'] },
  race: { icon: 'flag', name: ['Shell Dash', '龟壳赛车'], tip: ['Slide your thumb to steer. Lean into a bend, let go for a surge.', '拇指左右滑动转向。过弯压到底，松手就加速。'] },
  bell: { icon: 'bell', points: 1, name: ['Bell Skip', '踏铃跳波'], tip: ['Tap when the ripple reaches your feet.', '水波到脚边时点一下。'] },
  wake: { icon: 'ship', name: ['Wake Circuit', '纸船逐波'], tip: ['Slide to steer. Hold in the bend, let go toward the way out.', '滑动转向。弯里按住，朝出口松手。'] },
  post: { icon: 'glide', points: 1, name: ['Sky Post', '云上邮差'], tip: ['Tap when the white mark lies in the gold ring.', '白点进金圈时点一下，投下信。'] },
  sluice: { icon: 'turn', points: 1, name: ['Twin Sluices', '双闸分灯'], tip: ['Sun boats go outside, moon boats to the middle. Tap left or right to turn that gate.', '太阳灯去外边，月亮灯去中间。点左边或右边转闸门。'] },
  ribbon: { icon: 'flag', points: 1, name: ['Ribbon Run', '彩绸飞跑'], tip: ['Swipe or tap to the side: through the bells, round the drums.', '左右滑或点一下换道，碰铃铛，躲开鼓。'] },
  moon: { icon: 'night', points: 1, name: ['Moon Catch', '接月光'], tip: ['Slide your thumb. Catch the lights and stars, not the ink.', '拇指滑动，接住月光和星星，躲开墨滴。'] },
};
export const PARK = [ // the ride of the gate stays: a small second button
  { gate: 'bell', game: 'cards', v: 0 }, { gate: 'whisper', game: 'memory', v: 0 }, { gate: 'paper', game: 'four', v: 0 }, { gate: 'parcel', game: 'race', v: 0 },
  { gate: 'cinder', game: 'race', v: 1 }, { gate: 'skiff', game: 'wake', v: 1 }, { gate: 'rain', game: 'bell', v: 1 },
];
export const FAIR = [{ id: 'bell', game: 'bell', v: 0 }, { id: 'wake', game: 'wake', v: 0 }, { id: 'post', game: 'post', v: 0 }, { id: 'sluice', game: 'sluice', v: 0 }, { id: 'ribbon', game: 'ribbon', v: 0 }, { id: 'moon', game: 'moon', v: 0 }];
export const COURSES = { race: ['garden', 'ember'], wake: ['lantern', 'reed'] };
export const WORDS = {
  play: ['Play', '玩'], ride: ['Ride', '乘坐'], out: ['Out', '离开'], again: ['Again', '再来'], invite: ['Invite', '邀请'], you: ['You', '你'], join: ['Join', '加入'], no: ['Not now', '先不了'],
  asks: ['{n} asks you: {g}', '{n} 邀你玩：{g}'], asked: ['Asked…', '已邀请…'], wait: ['It begins in a moment', '马上开始'], late: ['No answer this time', '这次没有回应'], left: ['{n} left; the game plays on', '{n} 离开了，电脑接着玩'],
  yourturn: ['Your turn', '轮到你'], turn: ['{n} is playing', '{n} 在玩'], won: ['You win!', '你赢了！'], lost: ['{n} wins', '{n} 赢了'], draw: ['Together!', '平手！'], best: ['Best', '最佳'], newbest: ['New best!', '新纪录！'], nobody: ['Nobody else is here now', '现在这里没有别人'],
  take: ['Take a card', '抽一张'], choose: ['Choose an element', '选一个元素'], go: ['Go!', '出发！'], lap: ['Lap', '圈'], hold: ['Hold', '按住'], points: ['points', '分'], row: ['in a row', '连跳'],
  fine: ['Perfect', '完美'], good: ['Good', '不错'], early: ['Early', '早了'], late_: ['Late', '晚了'], wet: ['Splash', '湿了'], miss: ['Missed', '错过了'], wrong: ['Wrong pond', '走错了'], ouch: ['Oops', '哎呀'], star: ['A star!', '星星！'], ink: ['Ink!', '墨滴！'], caught: ['in a row', '连接'], place: ['Place {k}', '第 {k} 名'], stamp: ['Stamp in your park pass', '护照已盖章'], jetty: ['Water games', '水边游戏'], failed: ['No connection. Try again.', '没有网络，请再试。'],
};
export const NAMES = [['Momo', '毛毛'], ['Pip', '皮皮'], ['Tao', '桃桃']]; // who plays when nobody else is there
export const VIEWS = { // the picture of a game that moves: its file, what makes it, and what it is told first
  bell: ['./ripple.js', 'createRipple'], race: ['./road.js', 'createRoad'], wake: ['./road.js', 'createRoad'], post: ['./post_view.js', 'createPost'], sluice: ['./sluice_view.js', 'createSluice'], ribbon: ['./ribbon_view.js', 'createRibbon'], moon: ['./moon_view.js', 'createMoon'],
};
export const say = lang => (k, o = {}) => { const w = Array.isArray(k) ? k : WORDS[k]; let s = w[lang === 'zh' ? 1 : 0]; for (const q in o) s = s.replace(`{${q}}`, o[q]); return s; };
