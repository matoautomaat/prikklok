// VESPER: every word of the choice, the film and the locked row. [English, Chinese]
export const WORDS = {
  won: ['Pale Vesper has fallen. One skill is yours.', '白面祭司已败。选一个技能归你。'], left: ['Pale Vesper fell again. The other skill is yours too.', '白面祭司再次败北。另一个技能也归你。'],
  choose: ['Choose {w}', '选择{w}'], tap: ['Tap one to look', '点一个看看'], later: ['Later', '以后再选'], not: ['Not now', '暂不'], wait: ['One moment…', '请稍候…'],
  offline: ['No connection. Your choice waits for you.', '没有网络。你的选择会一直保留。'], failed: ['That did not arrive. Your choice is still here.', '没有送达。你的选择还在。'],
  yours: ['Yours now', '归你了'], put: ['Put it on your bar', '装入技能栏'], on: ['On your bar', '已装入技能栏'], over: ['Takes the place of {w}', '将替换{w}'], free: ['Takes your ultimate place', '放入终极技能格'],
  notput: ['Not now. You can do it on your skill page too.', '暂未装入，也可以在技能页里装入。'], done: ['Done', '完成'], close: ['Close', '关闭'],
  film: ['Watch the film', '观看影片'], again: ['Try again', '再试一次'], lost: ['The film does not come now. The skill is yours all the same. The film stays on your skill page.', '影片暂时无法加载。技能已归你，影片可在技能页观看。'], skip: ['Skip', '跳过'],
  lock: ['Defeat Pale Vesper at the top of the Demon Castle', '击败魔王城顶层的白面祭司'], short: ['Pale Vesper', '白面祭司'], ready: ['Choose it now', '现在就选'],
};
export const wordsOf = zh => (k, o = {}) => WORDS[k][zh ? 1 : 0].replace(/\{(\w+)\}/g, (_, q) => o[q] ?? '');
