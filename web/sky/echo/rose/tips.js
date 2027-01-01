// WOLKENTUIN, the Hundred-Year Night: tips (the owner, 1-1: the quest of the haunted house is too complicated). One short line, low on the screen: what to do now and with
// which button. It comes a moment after you reach a part, and again when nothing has happened for a while; whoever goes on sees no more of it.
//   createTips({ X, word, stage }) -> { update(dt, quiet), last }     stage() -> null or { k: which tip, did: changes with every small thing you do, at, r: only near there, bits: the candles }
export const FIRST = 4, STILL = 24, LONG = 6500; // s after you come to a part, s without anything new, ms on the screen
// the same five rooms as in ../quest_ask.js, but not fetched from there: a page that was already open when this came has the older one
const ROOMS = [['hall', '大厅'], ['dining room', '餐厅'], ['library', '书房'], ['music room', '琴房'], ['kitchen', '厨房']], dark = bits => [0, 1].map(k => ROOMS.filter((_, i) => !(bits >> i & 1)).map(r => r[k]).join(k ? '、' : ', '));
export const TIPS = {
  roots: ['Jump from root to root, to the golden ring. 20 seconds!', '跟着金圈，从老根跳到老根。只有20秒！'],
  clocks: ['Turn the glowing clocks until the hand points right, like the big clock over the bed.', '拨发光的钟，让指针指向右边，和床头的大钟一样。'],
  song: ['Listen to her song first. Then ring the rosebud that glows, and the next one that glows.', '先听她的歌，再摇发光的玫瑰苞，接着摇下一朵发光的。'],
  stay: ['Tap Talk and choose "I will stay".', '点“聊聊”，选“我陪你”。'], lift: ['She sleeps standing up. Stand close and pick her up.', '她站着睡着了。走近她，抱起她。'],
  moss: ['Carry her to the golden mark.', '抱着她往金色标记走。'], beast: ['She is safe here. Beat the night creature, then pick her up again.', '她在这里很安全。打败夜里的怪物，再抱起她。'],
  again: ['The creature is gone. Pick Elowen up again.', '怪物走了，再把艾萝温抱起来。'], lay: ['In through the front door. Beside the quilt in the hall, tap "Lay her down".', '从正门进去，在大厅的被褥旁点“让她躺下”。'],
  door: ['Go into the house, through the front door.', '从正门走进宅子。'], candles: ['A dark candle glows blue. Still dark: {n}.', '没点的蜡烛发着蓝光。还没点亮：{n}。'],
  look: ['In the dining room one chair has no name. Stand beside it and tap Look.', '餐厅里有把没有名字的椅子。站到旁边，点“看一看”。'], dream: ['Go to Elowen in the hall and tap "Into the dream".', '到大厅的艾萝温身边，点“走进梦里”。'],
  up: ['Tap "Into the dream" beside Elowen. You go straight to the top.', '在艾萝温身边点“走进梦里”，直接到最高处。'], boss: ['Walk to the middle and tap "Step closer". A friend can help you.', '走到中间，点“走近她”。朋友可以来帮忙。'],
  take: ['Pick up the empty chair in the dining room.', '搬起餐厅里的空椅子。'], give: ['Carry the chair out through the front door, to the old lady on the lawn.', '搬着椅子从正门出去，送给草地上的老太太。'],
};
// the next root, clock or rosebud of a puzzle: [x, z, how high], or null. A root is a bare [x, z] (and every list has an at() of its own), a clock and a bud have their place in `at`
export function nextOf(step, play) { const i = step?.kind === 'route' ? play?.state?.length ?? 0 : Math.max(0, play?.next ?? 0), q = (step?.points ?? step?.parts ?? step?.spots)?.[i], a = Array.isArray(q) ? q : q?.at; return a ? [a[0], a[1], step.tops?.[i] ?? 0] : null; }
export function createTips({ X, word, stage }) {
  let was = '', did = '', wait = FIRST, last = null, n = 0;
  return {
    get last() { return last; }, get n() { return n; },
    update(dt, quiet) {
      const s = stage(); if (!s) { was = ''; return; } if (s.at && Math.hypot(X.me.x - s.at.x, X.me.z - s.at.z) > s.r) return;
      if (s.k !== was) { was = s.k; did = s.did; wait = FIRST; } else if (s.did !== did) { did = s.did; wait = STILL; }
      if (quiet) { wait = Math.max(wait, 2); return; } if ((wait -= dt) > 0) return; wait = STILL; last = s.k; n++;
      X.ui.say(word(TIPS[s.k]).replace('{n}', () => word(dark(s.bits | 0))), { icon: 'lantern', ms: LONG });
    },
  };
}
