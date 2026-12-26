// WOK TOGETHER: every text of the kitchen game, [English, Chinese]. Names of foods, dishes and shifts stand in plan.js.
export const WORDS = {
  title: ['Wok Together', '齐心开锅'], alone: ['Alone', '自己来'], alone2: ['Two cooks, you swap', '两个厨师，随时换'], friends: ['With friends', '和朋友'], friends2: ['2 to 4 cooks', '2 到 4 人'],
  locked: ['1 star in the shift before opens it', '上一班得 1 颗星就能开'], close: ['Close', '关闭'],
  nobody: ['Nobody else is here now. Friends can also walk into the kitchen.', '现在没有别人。朋友走进厨房也能加入。'], ask: ['Ask', '邀请'], asked: ['Asked', '已邀请'], a_busy: ['busy now', '现在忙着'], a_no: ['not now', '先不了'], a_none: ['no answer', '没有回应'],
  ready: ['Ready', '准备好'], notready: ['Wait', '等一下'], start: ['Start', '开始'], isnot: ['not ready yet', '还没好'], isaway: ['away for a moment', '离开一下'], closed: ['{n} has closed the table', '{n} 收桌了'], lostq: ['The table of {n} is gone', '{n} 的桌子不在了'], again_: ['One moment, finding your friends', '稍等，正在找朋友'], you: ['You', '你'], free: ['Free place', '空位'],
  waithost: ['{n} starts when everybody is ready', '都准备好了，{n} 就开始'], waitall: ['Everybody ready? Then start', '都准备好就开始'], waitmore: ['Waiting for friends', '等朋友加入'],
  asks: ['{n} asks: cook together?', '{n} 邀你一起做菜'], yes: ['Yes', '好'], no: ['Not now', '先不了'], waits: ['{n} is waiting for you: {s}', '{n} 在等你：{s}'],
  go: ['Cook!', '开工！'], stop: ['Stop', '停下'], stopq: ['Stop cooking?', '不做了吗？'], stopyes: ['Stop', '停下'], stopno: ['Cook on', '接着做'],
  over: ['Time is up!', '时间到！'], last: ['Last 30 seconds!', '最后 30 秒！'], wrong: ['Nobody ordered this', '没有人点这道菜'], missed: ['Too late. The next one!', '晚了一点，做下一道'], rollsoon: ['Careful, the carts will roll!', '小心，推车要动了！'], rolled: ['Now find the other way round', '换条路走吧'], left: ['{n} left. We cook on', '{n} 走了，我们接着做'],
  head0: ['Warm up the wok again', '热热锅再来'], head1: ['Good start!', '好的开始！'], head2: ['Well cooked!', '做得真好！'], head3: ['What a kitchen!', '厨房之光！'],
  served: ['{n} dishes served', '上了 {n} 道菜'], served1: ['1 dish served', '上了 1 道菜'], nextstar: ['{n} more for the next star', '再得 {n} 分就多一颗星'], newbest: ['New best!', '新纪录！'],
  again: ['Again', '再来'], next: ['Next shift', '下一班'], done: ['Done', '完成'],
  // one kind word for everybody
  w_served: ['Star server', '上菜明星'], w_cut: ['Fastest knife', '快刀手'], w_washed: ['Plate champion', '洗碗冠军'], w_threw: ['Best thrower', '神投手'], w_fires: ['Fire hero', '灭火英雄'], w_steady: ['Steady hand', '稳稳的手'],
  // what stands on the buttons for somebody who cannot see them, and the keys
  b_take: ['Take or put', '拿或放'], b_work: ['Work', '干活'], b_dash: ['Dash', '冲刺'], b_toss: ['Throw', '扔'], b_swap: ['Other cook', '换厨师'], keys: ['Space take · E work · Shift dash · Q throw', '空格 拿放 · E 干活 · Shift 冲刺 · Q 扔'], k_take: ['Space', '空格'],
  points: ['points', '分'], clock: ['Time left', '剩余时间'],
};
// The first time: one short line, only when it is the moment. t: on glass, k: with keys (when that is another text)
export const HELP = {
  fire: { t: ['Fire! Get the red extinguisher', '着火了！拿红色灭火器'] },
  spray: { t: ['Go close and press the small button', '靠近火，按小按钮'], k: ['Go close and press E', '靠近火，按 E'] },
  warn: { t: ['It is done. Take it off before it burns', '熟了，快拿出来，别烧糊'] },
  burnt: { t: ['Burnt. Drop it in the bin', '糊了，扔进垃圾桶'] },
  walk: { t: ['Walk with your left thumb', '左手拇指走路'], k: ['Walk with W A S D or the arrows', '用 WASD 或方向键走路'] },
  take: { t: ['Big button: take from the crate', '按大按钮，从箱子里拿'], k: ['Space: take from the crate', '按空格，从箱子里拿'] },
  board: { t: ['Put it on a board', '放到砧板上'] },
  cut: { t: ['Stand still, the knife cuts', '站着别动，刀在切'] },
  steam: { t: ['Now into the steamer', '放进蒸笼'] },
  wok: { t: ['Now into the wok', '放进炒锅'] },
  pot: { t: ['Now into the pot', '放进汤锅'] },
  swap: { t: ['You have two cooks. Swap!', '你有两个厨师，换一个！'], k: ['You have two cooks. Tab swaps', '你有两个厨师，按 Tab 换'] },
  while: { t: ['It cooks by itself. Start the next one', '它自己会熟，先做下一份'] },
  dirty: { t: ['Dirty plates are back. Bring them to the sink', '脏盘子回来了，拿去水池'] },
  wash: { t: ['Stay at the sink to wash', '站在水池边就会洗'] },
  dish: { t: ['Ready! Get a clean plate', '好了！拿个干净盘子'] },
  fill: { t: ['Put the ready food on your plate', '把做好的菜装进盘子'] },
  serve: { t: ['Bring it to the red hatch', '端到红色出菜口'] },
  toss: { t: ['Raw food can fly: hold throw, let go', '生的菜能扔：按住，再松手'], k: ['Raw food can fly: hold Q, let go', '生的菜能扔：按住 Q，再松手'] },
  dash: { t: ['Small arrow: a quick dash', '小箭头：快跑一下'], k: ['Shift: a quick dash', '按 Shift 快跑一下'] },
  order: { t: ['Serve the first card first: the tip grows', '先上第一张单，小费会变多'] },
};
export const HELPS = Object.keys(HELP); // what matters most first
export const word = (key, lang = 'en', values) => { const w = Array.isArray(key) ? key : WORDS[key]; if (!w) return ''; let s = w[lang === 'zh' ? 1 : 0]; if (values) for (const k in values) s = s.replace(`{${k}}`, () => String(values[k])); return s; };
export const help = (key, lang, touch) => { const h = HELP[key]; return h ? word(touch ? h.t : h.k || h.t, lang) : ''; };
