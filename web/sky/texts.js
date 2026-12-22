// CLOUD GARDEN: every word on the screen, in Dutch and Chinese. Whoever uses
// another language sees Dutch. The name of the game stands here and nowhere else.
const LANGS = ['nl', 'zh'];

const S = {
  name: ['Wolkentuin', '云上花园'],
  sub: ['Een tuin boven de wolken', '漂在云端的花园'],

  // the first view
  play: ['Spelen', '开始'],
  explore: ['Verkennen', '漫游'],
  exploreSub: ['Geen klok. Kijk rond en steek de lantaarns aan.', '没有时间限制，四处走走，点亮灯笼。'],
  timed: ['Op tijd', '计时'],
  timedSub: ['Zo snel je kan naar de gong. Je schim loopt mee.', '最快敲响铜锣，你的影子会陪你跑。'],
  timedFirst: ['Zo snel je kan naar de gong.', '用最快的速度跑到铜锣前。'],
  character: ['Personage', '角色'],
  settings: ['Instellingen', '设置'],
  back: ['Terug', '返回'],
  done: ['Klaar', '好了'],
  best: ['Beste tijd', '最佳成绩'],

  // who you are
  'who.lan': ['Lan', '兰'],
  'who.bo': ['Bo', '波'],
  clothes: ['Kleren', '衣服'],
  umbrella: ['Parasol', '纸伞'],
  colour: ['Kleur', '颜色'],

  // settings
  sound: ['Geluid', '音效'],
  music: ['Muziek', '音乐'],
  picture: ['Beeld', '画面'],
  'picture.auto': ['Vanzelf', '自动'],
  'picture.high': ['Mooi', '精美'],
  'picture.medium': ['Gewoon', '普通'],
  'picture.low': ['Licht', '流畅'],
  haptics: ['Trillen', '震动'],
  shake: ['Camera schokt mee', '镜头震动'],
  sens: ['Rondkijken', '视角速度'],
  slower: ['Trager', '慢一点'],
  faster: ['Sneller', '快一点'],
  softer: ['Zachter', '小一点'],
  louder: ['Luider', '大一点'],
  on: ['Aan', '开'],
  off: ['Uit', '关'],

  // while you play
  pause: ['Pauze', '暂停'],
  resume: ['Verder', '继续'],
  again: ['Opnieuw', '再来一次'],
  toLamp: ['Terug naar de laatste rustplaats', '回到上一个休息点'],
  stop: ['Stoppen', '退出'],
  lanterns: ['Lantaarns', '灯笼'],
  dumplings: ['Gouden dumplings', '金饺子'],
  time: ['Tijd', '时间'],

  // the small pictures next to a button; one or two words, no more
  'hint.move': ['Lopen', '走'],
  'hint.look': ['Rondkijken', '转视角'],
  'hint.jump': ['Springen', '跳'],
  'hint.jump2': ['Nog eens', '再跳一次'],
  'hint.glide': ['Ingedrukt houden', '按住不放'],
  'hint.slide': ['Glijden', '滑铲'],
  'hint.dive': ['Duiken', '飞扑'],
  'hint.smash': ['Glij erdoor', '滑过去撞开'],
  'hint.wall': ['Afzetten', '蹬墙跳'],
  'hint.rope': ['Loslaten', '松手'],
  'hint.long': ['Spring uit het glijden', '滑铲时起跳'],

  // the same on a keyboard
  'key.move': ['pijltjes', '方向键'],
  'key.jump': ['spatie', '空格'],
  'key.act': ['shift', 'Shift'],
  'key.look': ['muis', '鼠标'],

  // the gong
  end: ['De gong klinkt', '铜锣响了'],
  newBest: ['Je beste tijd', '新纪录'],
  'medal.gold': ['Goud', '金牌'],
  'medal.silver': ['Zilver', '银牌'],
  'medal.bronze': ['Brons', '铜牌'],
  toMedal: ['Nog {s} s tot {m}', '再快 {s} 秒就能拿{m}'],
  onward: ['Verder kijken', '继续逛逛'],

  loading: ['De wolken trekken open', '云正在散开'],
  errTitle: ['Het lukt nu niet', '现在打不开'],
  errText: ['Dit toestel kan de tuin nu niet tekenen. Sluit andere apps en probeer het opnieuw.', '这台设备现在画不出花园。请关掉其他应用再试一次。'],
};

export const KEYS = Object.keys(S);
export function texts(lang) {
  const i = Math.max(0, LANGS.indexOf(String(lang || '').slice(0, 2)));
  const t = (k, o) => { let s = S[k] ? S[k][i] : k; if (o) for (const q in o) s = s.replace('{' + q + '}', o[q]); return s; };
  t.has = k => !!S[k]; t.lang = LANGS[i];
  return t;
}
