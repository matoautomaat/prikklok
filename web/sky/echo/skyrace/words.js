// THE RING RACE: everything that is said, English and Chinese. [name, what it does] of every parcel in the order of KINDS (rules/skyrace.js)
export const WORDS = {
  name: ['Ring race', '飞环比赛'], go: ['Ring race', '飞环比赛'], how: ['How do you fly?', '怎么飞？'], with: ['With whom?', '和谁一起？'], umbrella: ['Umbrella', '伞'], wings: ['Wings', '翅膀'], pet: ['Pet', '伙伴'],
  alone: ['Alone', '自己飞'], rivals: ['Three flyers', '三位飞手'], friends: ['Friends', '朋友'], none: ['Nobody else is here now', '现在这里没有别人'], fly: ['Fly', '起飞'], off: ['Not now', '先不了'], best: ['Best {s}', '最好 {s}'],
  asked: ['asked…', '已邀请…'], ask: ['{n} asks: fly the ring race?', '{n}：一起飞环比赛吗？'], join: ['Fly along', '一起飞'], wait: ['It begins in a moment', '马上开始'], late: ['No answer this time', '这次没有回应'], nope: ['{n} cannot come now', '{n}现在不方便'],
  start: ['Fly!', '飞！'], hint: ['Thumb: left, right, up, down', '拇指：左右上下'], hint2: ['Lift your thumb and tap again: speed', '松开拇指再点一下：加速'], ring: ['{n} of {m}', '{n}／{m}'], missed: ['Missed', '漏掉'], boost: ['Speed', '加速'], throw: ['Use', '使用'], stop: ['Stop', '停止'],
  end: ['You made it!', '飞完了！'], all: ['Every ring!', '全部飞环！'], first: ['First!', '第一名！'], place: ['Place {n}', '第{n}名'], flown: ['Flown', '飞行'], rings: ['{n} rings missed', '漏掉{n}个环'], ring1: ['1 ring missed', '漏掉1个环'], total: ['Your time', '你的成绩'], better: ['Your best time', '你的最好成绩'], had: ['Best {s}', '最好 {s}'],
  again: ['Again', '再来'], done: ['Done', '结束'], you: ['You', '你'], flying: ['still flying', '还在飞'], out: ['stopped', '停下了'], check: ['Checking…', '核对中…'], unkept: ['Not kept: no connection', '未保存：没有连接'], early: ['Not kept yet: choose your first friend at home', '还没保存：先回家选择第一位朋友'], over: ['Landed: that took long', '时间到了'], saved: ['Your cloud took it', '云朵替你挡住了'], lift: ['The wind lifts you', '风把你托起'], along: ['The wind takes you along', '风带着你飞'], gust: ['A gust!', '阵风！'], back: ['The wind brings you back', '风把你带回来'],
};
export const PARCEL = {
  swift: ['Swift wind', '疾风'], glow: ['Firefly rings: wider', '萤火：环更宽'], cloud: ['Cloud coat: takes one hit', '云衣：挡一次'], tea: ['Jasmine tea: speed again', '茉莉茶：又能加速'], steam: ['Steamed bun', '热包子'], petals: ['Petal storm', '花瓣风暴'], gong: ['Gong', '铜锣'], line: ['Silk line: pulls you on', '丝带：拉你向前'],
};
export const FLYERS = [['Mei', '小梅'], ['Anu', '阿努'], ['Lio', '里奥']];
export const words = lang => { const i = lang === 'zh' ? 1 : 0; return (k, o = {}) => (WORDS[k] || PARCEL[k])[i].replace(/\{(\w)\}/g, (_, n) => o[n] ?? ''); };
export const clock = s => { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(2); };
