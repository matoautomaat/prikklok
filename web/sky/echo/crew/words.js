// ECHO ISLES: every line of the party (../crew.js), English and Chinese. {n}: a first name. What a friend did: one line for every mark of ../rules/crew_story.js.
import { TALE } from '../rules/tales.js';
export const WORDS = {
  party: ['Your party', '你的队伍'], invite: ['Invite', '邀请'], asked: ['Invited', '已邀请'], go: ['Go to {n}', '去找{n}'], leave: ['Leave party', '离开队伍'], away: ['not playing now', '现在不在线'],
  card: ['{n} invites you to a party', '{n} 邀请你组队'], why: ['Do the princess quests together', '一起完成公主的任务'], join: ['Join', '加入'], no: ['Not now', '现在不了'],
  sent: ['Invitation sent to {n}', '已邀请 {n}'], deaf: ['{n} does not play together now. They can turn it on in the book, under Settings.', '{n} 现在没有打开“一起玩”。可以在手册的设置里打开。'],
  off: ['A friend invited you to a party. To join in, turn on “Play together” in the book, under Settings.', '有朋友邀请你组队。想加入的话，请在手册的设置里打开“一起玩”。'],
  joined: ['You are in a party with {n}', '你和 {n} 组队了'], came: ['{n} joined your party', '{n} 加入了队伍'], refused: ['{n} cannot join right now', '{n} 现在不能加入'], left: ['You left the party', '你离开了队伍'], over: ['The party is over', '队伍解散了'],
  gone: ['That invitation is over', '这个邀请已经过期了'], full: ['The party is full: four people', '队伍满了：最多四个人'], later: ['That does not work right now', '现在暂时不行'],
  catch: ['Catch up with {n}’s story?', '跟上 {n} 的故事吗？'], catch2: ['You come to the same step, without the gifts in between.', '你会来到同一步，中间的礼物不会给。'], yes: ['Catch up', '跟上'], own: ['My own story', '我自己来'], caught: ['You are at the same step now', '你们现在在同一步了'],
  film: ['See the film', '看影片'], waits: ['The film is waiting for you here', '影片在这里等你'],
};
const DEEDS = {
  snow: { key: ['{n} won the ice key', '{n} 拿到了冰钥匙'], cage: ['{n} opened the cage', '{n} 打开了笼子'], pal: ['{n} woke the snowman', '{n} 唤醒了雪人'], home_e: ['{n} brought the princess home', '{n} 送公主回家了'], home_b: ['{n} brought the snowman home', '{n} 送雪人回家了'], rise: ['{n} let the palace of ice rise', '{n} 让冰雪宫殿升起来了'] },
  rose: { lift: ['{n} picked Elowen up', '{n} 抱起了艾洛温'], beast: ['{n} beat the night creature', '{n} 打败了夜兽'], bed: ['{n} brought Elowen to the house', '{n} 把艾洛温带回了家'], candle: ['{n} lit a candle', '{n} 点亮了一支蜡烛'], dream: ['{n} climbed up through the dream', '{n} 爬上了梦境的顶端'], boss: ['{n} beat the uninvited guest', '{n} 打败了不速之客'], wake: ['{n} woke Elowen', '{n} 唤醒了艾洛温'] },
};
const SMALL = ['{n} helped {w}', '{n} 帮助了{w}'], FOE = ['{n} beat a shadow for {w}', '{n} 为{w}打败了一个影子'], LAST = ['{n} finished the story of {w}', '{n} 完成了{w}的故事'];
export const deedOf = (q, m) => { const l = DEEDS[q]?.[m.replace(/\d+$/, '')]; if (l) return l; const T = TALE[q]; if (!T) return null; return (m.includes('.') ? FOE : +m === T.steps.length - 1 ? LAST : SMALL).map((s, i) => s.replace('{w}', T.who[i])); };
export const titleOf = (q, QUESTS = []) => QUESTS.find(o => o.id === q)?.title ?? TALE[q]?.who ?? null;
