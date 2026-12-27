// Coral Beach, the match: what it says, [English, Chinese]. Here and not in places/, because the service has a copy of that folder and needs none of this.
export const TEXTS = {
  'vb.play': ['Play', '打球'], 'vb.how': ['Swipe when the ball is there: sideways aims, faster is harder', '球到了就滑动：左右定方向，越快越有力'], 'vb.full': ['All four places are taken', '四个位置都有人了'], 'vb.leave': ['Leave the court', '离开球场'], 'vb.look': ['Look back · tap to go on', '回放 · 点一下继续'], 'vb.again': ['Again', '再来一局'],
  'vb.dig': ['Dig', '垫球'], 'vb.set': ['Set', '传球'], 'vb.jump': ['Jump', '起跳'], 'vb.smash': ['Smash', '扣球'], 'vb.block': ['Block', '拦网'], 'vb.dive': ['Dive', '鱼跃'], 'vb.serve': ['Serve', '发球'],
  'vb.perfect': ['Perfect', '完美'], 'vb.good': ['Good', '不错'], 'vb.early': ['Early', '早了'], 'vb.late': ['Late', '晚了'], 'vb.miss': ['Missed', '没碰到'],
  'vb.p_us': ['Our point!', '我们得分！'], 'vb.p_them': ['Their point', '对方得分'], 'vb.p_smash': ['What a smash!', '漂亮的扣杀！'], 'vb.p_block': ['Blocked!', '拦住了！'], 'vb.p_long': ['{n} strokes!', '{n} 个回合！'], 'vb.out': ['Out!', '出界！'], 'vb.net': ['Into the net', '下网了'], 'vb.win': ['You win {a}–{b}!', '{a}–{b}，你们赢了！'], 'vb.lose': ['{b}–{a}. Well played!', '{b}–{a}，打得不错！'],
};
export const sayer = t => (k, o = {}) => t.of(TEXTS[k]).replace(/\{(\w+)\}/g, (_, n) => o[n] ?? '');
