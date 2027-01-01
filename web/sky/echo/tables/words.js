// BOARD GAMES: every word at the stone tables, English and Chinese.
export const WORDS = {
  chess: ['Chess', '国际象棋'], four: ['Four in a row', '四子连线'],
  play: ['Sit down and play', '坐下来玩'], join: ['Play with {n}', '和{n}一起玩'], watch: ['Watch', '观看'], sit: ['Sit down', '坐下'], bench: ['Bench in the park', '公园长椅'],
  who: ['Who do you play with?', '和谁一起玩？'], calm: ['Calm', '悠闲'], clever: ['Clever', '聪明'], strong: ['Strong', '厉害'], pebble: ['Pebble', '小石头'], withpebble: ['Pebble, the stone lion', '石狮子“小石头”'], friend: ['Wait for a friend', '等朋友来'],
  alone: ['Turn on "Playing together" in the book to play with a friend.', '在书里打开“一起玩”，就能和朋友下棋。'], resume: ['Play on', '继续上一局'],
  waiting: ['Your table is open. A friend can sit down on the other stool.', '桌子已经摆好，朋友可以坐到对面。'], leave: ['Leave', '离开'], draw: ['Draw?', '和棋？'], take: ['Accept draw', '同意和棋'], offered: ['{n} offers a draw.', '{n}提议和棋。'], asked: ['You offered a draw.', '你提议了和棋。'],
  you: ['You', '你'], yours: ['Your turn', '轮到你了'], theirs: ['{n} is thinking', '{n}正在想'], check: ['Check!', '将军！'], pick: ['Your pawn becomes a…', '你的兵升变为……'], again: ['Once more', '再来一局'], noline: ['No connection. The game waits.', '没有网络，棋局会等你。'], late: ['That table is no longer free.', '这张桌子已经有人了。'], gone: ['This game has ended.', '这局已经结束了。'],
  won: ['You won!', '你赢了！'], lost: ['{n} won', '{n}赢了'], even: ['A draw', '平局'], over: ['The game is over', '对局结束'],
  mate: ['Checkmate.', '将死。'], stalemate: ['No move left, and no check.', '无子可动，逼和。'], bare: ['Too few pieces left to win.', '剩下的棋子已无法取胜。'], fifty: ['Fifty moves without a capture or a pawn.', '五十步没有吃子也没有动兵。'], three: ['The same position three times.', '同一局面出现了三次。'], gave: ['Gave up.', '认输。'], agreed: ['You agreed on it.', '双方同意和棋。'],
  left: ['{n} had to go. Nobody lost.', '{n}先离开了，不算输。'], away: ['{n} has been away for a while. Nobody lost.', '{n}离开了一会儿，不算输。'], stuck: ['This game could not go on.', '这局无法继续。'], xp: ['+{n} XP', '+{n} 经验'], wantsagain: ['{n} wants to play again.', '{n}想再来一局。'],
  four4: ['Four in a row!', '四子连成一线！'], full: ['The rack is full.', '棋盘满了。'],
  n: ['Knight', '马'], b: ['Bishop', '象'], r: ['Rook', '车'], q: ['Queen', '后'], white: ['White', '白方'], black: ['Green', '绿方'], failed: ['The board did not come. Try again.', '棋盘没有出现，请再试一次。'],
};
export const say = lang => (k, o) => { const w = WORDS[k]; if (!w) return k; let s = w[lang === 'zh' ? 1 : 0]; for (const q in o || {}) s = s.replaceAll(`{${q}}`, o[q]); return s; };
