// COOKING: every word of it, English and Chinese. One instruction is five words at most.
export const WORDS = {
  drop: ['Swipe down: noodles in', '下滑：下面条'], stir: ['Stir in circles', '画圈搅拌'], lift: ['Golden? Swipe up!', '金黄了就上滑！'], dry: ['Shake dry! Tap fast!', '快点！甩干水'], shake: ['Shake! Tap fast!', '快点！摇一摇'], top: ['Swipe the arrows', '按箭头滑动'],
  oil: ['Hold: oil to line', '按住：油到线'], heat: ['Smoke? Tap!', '冒烟就点！'], toss: ['Flames? Swipe up!', '起火就上滑！'], fry: ['Keep it moving', '不停翻炒'], plate: ['Tap in the green', '点在绿色区'],
  fill: ['Tap in the green', '点在绿色区'], pleat: ['Tap along: fold', '跟着节奏捏褶'], hop: ['Swipe into the basket', '滑进蒸笼'], steam: ['Ready? Swipe up!', '熟了就上滑！'],
  chop: ['Chop to the beat', '跟着节奏切'], gather: ['Swipe the arrows', '按箭头滑动'], slice: ['Slice! Tap fast!', '快点！切细'], dress: ['Hold: sauce to line', '按住：酱汁到线'],
  warm: ['Swirl the warm cup', '画圈温杯'], leaves: ['Tap in the green', '点在绿色区'], pour: ['Hold: pour to line', '按住：倒到线'], steep: ['Golden? Tap!', '金黄了就点！'], flower: ['Swipe down: a flower', '下滑：放花'],
  pearls: ['Tap along: pearls in', '跟着节奏放珍珠'], milk: ['Hold: milk to line', '按住：牛奶到线'], ice: ['Ice: swipe the arrows', '加冰：按箭头滑'], tea: ['Hold: tea to line', '按住：茶到线'],
  squeeze: ['Squeeze! Tap fast!', '快点！榨汁'], decant: ['Hold: juice to line', '按住：果汁到线'], swirl: ['Stir in circles', '画圈搅拌'], straw: ['Tap in the green', '点在绿色区'],
  mark2: ['Perfect!', '完美！'], mark1: ['Good', '不错'], mark0: ['Oops', '哎呀'],
  tier3: ['Five stars!', '五星出品！'], tier2: ['Well made', '做得好'], tier1: ['It will do', '还能吃'],
  burnt: ['Burnt! Ha!', '糊啦！哈哈'], mess: ['What a mess!', '搞砸啦！'], again: ['Again', '再来'], stop: ['Stop', '停下'], gone: ['You left: the food stayed behind', '离开餐厅，菜留下了'],
};
export const wordOf = t => { const i = t?.lang === 'zh' ? 1 : 0; return k => WORDS[k]?.[i] ?? ''; };
