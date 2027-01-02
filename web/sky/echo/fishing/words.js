// FISHING: everything that is said, English and Chinese.
export const WORDS = {
  fish: ['Fish', '钓鱼'], spot: ['Tap the water, then cast', '点一下水面，再抛竿'], cast: ['Cast', '抛竿'], pull: ['Pull', '拉'], wait: ['Wait for the float to go under', '等浮标沉下去'], bite: ['Now! Pull!', '现在！拉！'], early: ['Too soon. It comes back', '早了一点，它还会来'], late: ['It took a nibble. It comes back', '它尝了一口，还会来'],
  hold: ['Hold: it comes closer', '按住：拉近'], rush: ['It runs: let go', '它在冲：松开'], slack: ['Hold, or it slips off', '按住，不然会脱钩'], off: ['It swam away. It will be back', '它游走了，还会回来'], stop: ['Stop fishing', '收竿'], book: ['Fish book', '鱼图鉴'], first: ['New in your book', '图鉴新发现'], best: ['Your biggest', '你钓到的最大一条'],
  again: ['Again', '再来'], done: ['Done', '结束'], unkept: ['Not kept: no connection', '未保存：没有连接'], check: ['Writing it down…', '记录中…'], found: ['{n} of {m} fish', '{n}／{m} 种鱼'], caught: ['Caught {n}', '钓到 {n} 条'], big: ['biggest {s}', '最大 {s}'], with: ['You have {n}', '现有 {n} 条'], back: ['Back', '返回'],
  give: ['Give one to {n}', '喂给{n}'], ate: ['{n} loved it', '{n}吃得很开心'], full: ['{n} is full grown', '{n}已经长大了'], noone: ['Nobody walks with you now', '现在没有伙伴同行'], cook: ['Bring fish', '送鱼'], cookhead: ['For the kitchen', '送给厨房'], one: ['{n} × {k}', '{n} × {k}'], all: ['Bring all: {n} coins', '全部送出：{n} 金币'], thanks: ['The cook is happy: +{n} coins', '厨师很高兴：+{n} 金币'], when: ['Where and when', '何时何地'], any: ['any time', '任何时候'],
  morning: ['morning', '早晨'], noon: ['noon', '中午'], dusk: ['evening', '黄昏'], night: ['night', '夜晚'], clear: ['clear', '晴'], breeze: ['wind', '风'], rain: ['rain', '雨'], mist: ['mist', '雾'], storm: ['storm', '雷雨'],
};
export const words = lang => { const i = lang === 'zh' ? 1 : 0; return (k, o = {}) => WORDS[k][i].replace(/\{(\w)\}/g, (_, n) => o[n] ?? ''); };
