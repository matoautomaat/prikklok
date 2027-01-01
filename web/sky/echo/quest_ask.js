// WOLKENTUIN: what somebody of a story asks you, before the line under the map. Out of her cage the princess asks to be taken home by the sea; the singing stones come after that.
// Elowen's story says for every part what to do and how, also for the three small puzzles behind the thorns (the owner, 1-1: too complicated, more tips). What helps whoever stands still: rose/tips.js
// The story itself allows both orders, and so does this: only which step is NOW changes, nothing of what is done. Page only: the steps and the saved story are rules/quests.js and rules/snow.js.
//   questAt(q, c) -> as questAt of rules/quests.js
import { questAt as plainly } from './rules/quests.js'; import { ALL, FLAMES, fresh } from './rules/rose.js'; import { stepOf } from './rules/tales.js';
export const TAKE = ['Take the princess home to the sea', '送公主回海边的家'];

// the five rooms in the order of FLAMES (rules/rose.js)
export const ROOMS = [['the hall', '大厅'], ['the dining room', '餐厅'], ['the library', '书房'], ['the music room', '琴房'], ['the kitchen', '厨房']];
export const darkIn = bits => FLAMES.map((_, i) => i).filter(i => !(bits >> i & 1)), rooms = bits => [0, 1].map(k => darkIn(bits).map(i => ROOMS[i][k].replace(/^the /, '')).join(k ? '、' : ', '));
const ROSE = { // step -> what the line says and, in the book, how: [text, sub]
  find: c => [[['Climb over the thorns behind the old house', '爬过老宅后面的荆棘'], ['Jump from root to root. The golden ring shows the next one. You have 20 seconds from the first root.', '从一根老根跳到下一根，金圈指着下一根。踩上第一根后有20秒。']],
    [['Set the three clocks to three', '把三座钟拨到三点'], ['Turn each hand until it points to the right, like the big clock over the bed. The clocks that glow up and down are still wrong.', '把指针拨到指向右边，就像床头的大钟。一闪一闪的钟还没拨对。']],
    [['Ring the rosebud that glows, five times', '摇发光的玫瑰苞，一共五次'], ['First you hear her lullaby. Then walk to the bud that glows and ring it, then to the next one.', '先听一遍她的摇篮曲，再走到发光的花苞旁摇一摇，接着去下一朵。']]][Math.min(2, stepOf(c.s.tales, 'thorn'))],
  sleep: () => [['Stay with Elowen until midnight', '陪艾萝温到午夜'], ['Tap Talk and choose "I will stay". After the last stroke she sleeps standing: stand close to her and pick her up.', '点“聊聊”，选“我陪你”。钟敲完她就站着睡着了：走近她，把她抱起来。']],
  carry: (c, s) => (s.m ? [['Lay Elowen on the quilt in the hall', '把艾萝温放到大厅的被褥上'], ['Pick her up and walk in through the front door. Beside the quilt, tap "Lay her down".', '抱起她，从正门走进去，在被褥旁点“让她躺下”。']] : [['Carry Elowen towards the house', '抱着艾萝温往宅子走'], ['Halfway lies a bed of moss. She rests there while you beat the night creature. Then pick her up again.', '半路有一片青苔。让她躺在那里，你去打败夜里的怪物，再把她抱起来。']]),
  candles: (c, s) => [[`Light the birthday candles: ${5 - darkIn(s.c & ALL).length} of 5`, `点亮生日蜡烛：${5 - darkIn(s.c & ALL).length}/5`], [`One in every room downstairs; a dark candle glows blue. Still dark: ${rooms(s.c & ALL)[0]}.`, `楼下每间屋子各一支，没点的发着蓝光。还没点亮：${rooms(s.c & ALL)[1]}。`]],
  dream: () => [['See the nameless chair, then enter the dream', '看看没有名字的椅子，再走进梦里'], ['The chair stands in the dining room: tap Look. Then go to Elowen in the hall and tap "Into the dream". Jump to the light; if you fall, you are back on the last piece.', '椅子在餐厅里，点“看一看”。再回大厅，在艾萝温身边点“走进梦里”。往有光的地方跳，掉下去会回到上一块。']],
  boss: () => [['Beat the Uninvited at the top of the dream', '在梦的最高处打败未请之客'], ['Tap "Into the dream" beside Elowen: it brings you straight to the top, you do not have to climb again. Friends can help.', '在艾萝温身边点“走进梦里”，会直接到最高处，不用再爬一次。可以叫朋友帮忙。']],
  chair: () => [['Bring the empty chair to the old lady outside', '把空椅子搬给外面的老太太'], ['Pick it up in the dining room, walk out through the front door, and offer it to her on the lawn.', '在餐厅搬起椅子，从正门出去，到草地上请她坐。']],
};
function rose(v, c) { const p = !v.all && v.steps[v.n], f = p && ROSE[p.id]; if (!f) return v; const [text, sub] = f(c, fresh(c.s.tales?.rose, c.now)); return { ...v, steps: v.steps.map((o, i) => (i === v.n ? { ...o, text, sub } : o)) }; }

export function questAt(q, c) {
  const v = plainly(q, c), s = c.s.tales?.snow; if (v && q.id === 'rose') return rose(v, c); if (!v || q.id !== 'snow' || v.all || s?.e !== 1) return v; // only while she walks with you
  const n = v.steps.findIndex(o => o.id === 'home'), o = q.steps[n]; if (!(s.b > 0) && v.n !== n && v.steps[v.n]?.id !== 'pal') return v;
  return { ...v, n, steps: v.steps.map((p, i) => (i === n ? { ...p, text: TAKE, sub: o.sub?.(c) ?? null, now: true } : { ...p, sub: null, now: false })) };
}
