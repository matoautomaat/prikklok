// CLOUD GARDEN: every word on the screen, in Dutch and Chinese. Whoever uses
// another language sees Dutch. The name of the game stands here and nowhere else.
// Names of creatures, families and tempers stand with their numbers in echo/rules/species.js.
const LANGS = ['nl', 'zh'];

const S = {
  name: ['Wolkentuin', '云上花园'],

  // on the way in
  loading: ['De wolken trekken open', '云正在散开'],
  again: ['Even opnieuw opbouwen. Je staat zo weer waar je was.', '正在重新搭建，马上回到刚才的地方'],
  slow: ['Het laden duurt lang', '加载有点慢'],
  retry: ['Opnieuw proberen', '再试一次'],
  errTitle: ['Het lukt nu niet', '现在打不开'],
  errText: ['Dit toestel kan de eilanden nu niet tekenen. Sluit andere apps en probeer het opnieuw.', '这台设备现在画不出群岛。请关掉其他应用再试一次。'],
  back: ['Terug', '返回'],
  turnTitle: ['Draai je telefoon', '把手机横过来'],
  turnText: ['Dan zie je veel meer van de eilanden.', '这样能看到更多风景。'],
  turnStay: ['Toch zo spelen', '就这样玩'],

  // what you carry
  crystals: ['Kristallen', '共鸣晶'],
  dumplings: ['Dumplings', '饺子'],
  shards: ['Scherven', '星片'],
  jump: ['Springen', '跳'],
  book: ['Boek', '图鉴'],

  // the button that appears when there is something to do
  'do.befriend': ['Vriend worden', '交朋友'],
  'do.spar': ['Oefenen', '切磋'],
  'do.none': ['Eerst een kristal', '先找共鸣晶'],
  'do.pet': ['Aaien', '摸摸'],
  'do.feed': ['Voeren', '喂食'],
  'do.duel': ['Uitdagen', '挑战'],
  'do.open': ['Openen', '打开'],
  'do.choose': ['Kies {n}', '选择{n}'],
  'do.put': ['Neerzetten', '摆放'],
  'do.wonder': ['Kijken', '看看'],
  'do.giant': ['Meevliegen', '一起飞'],
  'do.sleeper': ['Speel drie tonen', '奏三个音'],
  'do.upfall': ['Laat je dragen', '随水而上'],
  'do.under': ['Kijken', '看看'],
  'do.star': ['Aanraken', '触碰'],
  'do.choir': ['Zing mee', '一起唱'],
  'do.trail': ['Volg het spoor', '跟着足迹'],
  'do.sleep': ['Slaapt', '睡着了'],

  // the one small wish at the edge
  'wish.choose': ['Kies je eerste vriend', '选择第一位朋友'],
  'wish.crystal': ['Zoek een kristal', '找一颗共鸣晶'],
  'wish.friend': ['Hier vlakbij loopt {n}', '{n}就在附近'],
  'wish.any': ['Hier vlakbij loopt iemand nieuw', '附近有新面孔'],
  'wish.stone': ['De echosteen is wakker', '回声石醒了'],
  'wish.grow': ['{n} kan groeien', '{n}可以成长了'],
  'wish.area': ['Ontdek: {n}', '去看看：{n}'],
  'wish.rare': ['Iets zeldzaams: {n}', '有稀客：{n}'],
  'wish.wonder': ['Hoor je dat?', '听见了吗？'],
  'wish.thing': ['Je hebt iets voor thuis', '有东西可以摆在家里'],
  'wish.find': ['Daar glinstert iets', '那边有东西在闪'],
  'wish.more': ['Nog {k} tot de echosteen wakker wordt', '再交{k}个朋友，回声石就会醒来'],
  'wish.more1': ['Nog één vriend en de echosteen wordt wakker', '再交一个朋友，回声石就会醒来'],

  // a quiet line that goes away by itself
  'say.friend': ['{n} gaat met je mee', '{n}跟你走了'],
  'say.shy': ['Verlegen. Sta even stil, dan komt hij', '它有点害羞。站着别动，它会过来'],
  'say.away': ['Volgende keer vertrouwt hij je meer', '下次它会更信任你'],
  'say.offline': ['Geen verbinding. Alles wordt bewaard.', '暂时没有网络，进度会保存。'],
  'say.online': ['Weer verbonden', '网络恢复了'],
  'say.gone': ['Die is net weggelopen', '它刚刚走开了'],
  'say.later': ['Dat lukt nu even niet', '现在暂时不行'],
  'say.need3': ['Hiervoor heb je drie vrienden nodig', '需要三位伙伴'],
  'say.noFood': ['Je dumplings zijn op', '饺子用完了'],
  'say.level': ['{n} is nu niveau {k}', '{n}升到{k}级'],
  'say.full': ['{n} heeft genoeg gegeten', '{n}吃饱了'],
  'say.saved': ['Foto bewaard', '照片已保存'],
  'say.trust': ['{n} vertrouwt je nu', '{n}开始信任你了'],
  'say.thing': ['Nieuw voor thuis: {n}', '家里的新摆设：{n}'],

  // the book
  'tab.friends': ['Vrienden', '伙伴'],
  'tab.twelve': ['De twaalf', '十二灵'],
  'tab.map': ['Kaart', '地图'],
  'tab.home': ['Thuis', '家园'],
  'tab.me': ['Jij', '我'],
  close: ['Dicht', '关闭'],
  photo: ['Foto', '拍照'],
  level: ['Niveau {k}', '{k}级'],
  team: ['Team', '队伍'],
  walk: ['Loopt mee', '同行'],
  feed: ['Voeren', '喂食'],
  grow: ['Laat groeien', '成长'],
  growAt: ['Groeit vanaf niveau {k}', '{k}级后可以成长'],
  growNeed: ['Nog {k} scherven om te groeien', '还差{k}枚星片'],
  hearts: ['{k} van 5 hartjes', '5颗心中的{k}颗'],
  'bar.power': ['Kracht', '力量'],
  'bar.defense': ['Schild', '防御'],
  'bar.speed': ['Snelheid', '速度'],
  noFriends: ['Hier komen je vrienden te wonen.', '你的伙伴会住在这里。'],
  unknown: ['Nog niet ontmoet', '还没遇见'],
  young: ['Jong', '幼年'],
  grown: ['Groot', '成年'],
  you: ['Jij bent hier', '你在这里'],
  hidden: ['Nog in de wolken', '还藏在云里'],
  homeText: ['Kies een plek en zet er iets moois neer.', '选一个位置，摆上喜欢的东西。'],
  homeNone: ['Wonderen op de eilanden geven je dingen voor thuis.', '岛上的奇观会送你家园摆设。'],
  spot: ['Plek {k}', '位置{k}'],
  'size.s': ['klein', '小'],
  'size.m': ['middel', '中'],
  'size.l': ['groot', '大'],

  // when and where somebody shows himself
  'time.morning': ['ochtend', '清晨'],
  'time.noon': ['middag', '正午'],
  'time.dusk': ['schemering', '黄昏'],
  'time.night': ['nacht', '夜晚'],
  'weather.clear': ['helder', '晴'],
  'weather.breeze': ['wind', '微风'],
  'weather.rain': ['regen', '雨'],
  'weather.mist': ['mist', '雾'],
  'weather.storm': ['storm', '风暴'],
  often: ['Vooral bij', '常出现在'],
  now: ['Nu te zien', '现在出现了'],

  // places
  'area.camp': ['Thuiseiland', '家园岛'],
  'area.meadow': ['Bloemenweide', '花野'],
  'area.grove': ['Fluisterbos', '低语林'],
  'area.falls': ['Duizend watervallen', '千瀑'],
  'area.ember': ['Ovenheuvels', '窑丘'],
  'area.crags': ['Kristalrotsen', '晶岩'],
  'area.moon': ['Inktvijver', '墨池'],
  'area.resto': ["Chen's Garden", '华丽宫酒楼'],

  // things for the sanctuary
  't_swing': ['Schommel', '秋千'],
  't_fountain': ['Fontein', '喷泉'],
  't_lanterntree': ['Lantaarnboom', '灯笼树'],
  't_mill': ['Molentje', '小风车屋'],
  't_teatable': ['Theetafel', '茶桌'],
  't_drum': ['Feesttrommel', '大鼓'],
  't_crystallamp': ['Kristallamp', '水晶灯'],
  't_tent': ['Zijden tent', '丝绸帐篷'],
  't_pinwheels': ['Windmolentjes', '纸风车'],
  't_koi': ['Koivijver', '锦鲤池'],
  't_moonlamp': ['Maanlamp', '月亮灯'],
  't_kite': ['Vlieger', '风筝'],

  // the echo stone
  'duel.title': ['Wie daag je uit?', '挑战谁？'],
  'duel.keeper': ['Hoeder van {n}', '{n}的守护者'],
  'duel.locked': ['Later, als je de vorige verslagen hebt', '先赢过前一位'],
  'duel.friendly': ['Vriendschappelijk: iedereen even sterk', '友谊赛：大家等级相同'],
  'duel.share': ['Collega’s mogen mijn team uitdagen', '同事可以挑战我的队伍'],
  'duel.sub': ['Je team speelt vanzelf. Tik op een vriend als hij straalt.', '队伍会自动战斗。伙伴发光时点一下它。'],
  won: ['Gewonnen', '胜利'],
  lost: ['Mooi geprobeerd', '打得不错'],
  draw: ['Gelijkspel', '平手'],
  onward: ['Verder', '继续'],
  'grow.is': ['{a} is nu {b}', '{a}成长为{b}'],

  // you
  clothes: ['Kleren', '衣服'],
  umbrella: ['Parasol', '纸伞'],
  colour: ['Kleur', '颜色'],
  'who.lan': ['Lan', '兰'],
  'who.bo': ['Bo', '波'],
  sound: ['Geluid', '音效'],
  music: ['Muziek', '音乐'],
  picture: ['Beeld', '画面'],
  'picture.auto': ['Vanzelf', '自动'],
  'picture.high': ['Mooi', '精美'],
  'picture.medium': ['Gewoon', '普通'],
  'picture.low': ['Licht', '流畅'],
  haptics: ['Trillen', '震动'],
  saver: ['Batterij sparen', '省电模式'],
  runs: ['Zo loopt het spel op je telefoon', '游戏在你手机上的运行情况'],
  'runs.now': ['{fps} beelden per seconde, {mb} MB opgehaald', '每秒 {fps} 帧，已下载 {mb} MB'],
  shake: ['Camera schokt mee', '镜头震动'],
  sens: ['Rondkijken', '视角速度'],
  leave: ['Terug naar de app', '返回应用'],

  // making a picture
  'photo.take': ['Neem foto', '拍照'],
  'photo.pose': ['Andere houding', '换个姿势'],
  'photo.save': ['Bewaren', '保存'],
  'photo.share': ['Delen', '分享'],
  'photo.again': ['Nog een', '再拍一张'],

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
  'key.do': ['E', 'E'],

  // befriending, battles and growing up (written by the parts that show them)
  'tap.now': ['Tik als de ringen elkaar raken', '圆环相遇时点一下'],
  special: ['Speciaal', '绝招'],
  skip: ['Overslaan', '跳过'],
};

export const KEYS = Object.keys(S);
export function texts(lang) {
  const i = Math.max(0, LANGS.indexOf(String(lang || '').slice(0, 2)));
  const t = (k, o) => { let s = S[k] ? S[k][i] : k; if (o) for (const q in o) s = s.replace('{' + q + '}', o[q]); return s; };
  t.has = k => !!S[k]; t.lang = LANGS[i];
  t.of = p => (Array.isArray(p) ? p[i] ?? p[0] : p ?? ''); // a [Dutch, Chinese] pair out of the rules or the world
  return t;
}
