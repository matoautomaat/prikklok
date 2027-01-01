// GUESTS: the words of the page itself, and the few lines of the game that speak of colleagues or of the staff app, for somebody who has neither. [English, Chinese]
export const WORDS = {
  hello: ['You are invited', '你收到了邀请'], lead: ['Walk over islands in the sky, make friends with what lives there, and play together.', '漫步空中群岛，和岛上的生灵做朋友，一起玩。'],
  name: ['Pick a play name', '取一个游戏名'], nameWhat: ['2 to 14 letters. The other guests see it, so better not your full name.', '2到14个字。其他客人会看到，最好不要用全名。'],
  kept: ['What is kept', '会保存什么'], keptWhat: ['Who invited you sees your play name and when you last played. Your play name and your game are kept so you can come back. If you are removed, or do not play for 60 days, your link stops. The name and the game are erased 28 days after that, the next time somebody opens the game. If the game was closed for guests, the 60 days start again when it opens. Chat and where you walk are not saved.', '邀请你的人能看到你的游戏名和上次玩的时间。游戏名和进度会保存，方便你回来继续玩。如果你被移除，或60天没玩，链接就会失效；再过28天，等下次有人打开游戏时，游戏名和进度就会被删除。如果游戏曾暂停对客人开放，重新开放后60天重新计算。聊天和位置不会保存。'],
  go: ['Start playing', '开始玩'],
  back: ['Welcome back, {n}', '欢迎回来，{n}'], play: ['Play', '开始'], more: ['Play on another device', '在其他设备上玩'],
  moreWhat: ['This link is only for you: whoever has it plays as you. Open it on your other phone or computer. If you put the game on your home screen and it asks for a link, paste this one.', '这个链接只给你自己：拿到它的人就能用你的身份玩。在另一台手机或电脑上打开即可。如果把游戏放到主屏幕后它要你输入链接，就粘贴这个。'],
  copy: ['Copy my link', '复制我的链接'], copied: ['Copied', '已复制'], share: ['Send to myself', '发给自己'],
  need: ['You need a link to play', '需要链接才能玩'], needWhat: ['Paste the link you were sent, or your own link from your other device.', '粘贴别人发给你的链接，或你在其他设备上的个人链接。'], paste: ['Your link', '你的链接'], open: ['Open', '打开'],
  no_invite: ['This link does not work (any more). Ask for a new one.', '这个链接无效或已失效，请再要一个新的。'], bad_name: ['Use 2 to 14 letters, please: Latin, Greek, Cyrillic or Chinese.', '请用2到14个字（中文、拉丁、希腊或西里尔字母）。'], slow: ['Too many tries. Wait ten minutes and try again.', '尝试次数太多了，请等十分钟再试。'],
  network: ['No connection. Try again in a moment.', '没有网络，请稍后再试。'], out: ['This invitation has ended, so the game does not open any more. Did you get a new link? Paste it here.', '这份邀请已结束，游戏打不开了。有新链接吗？粘贴在这里。'],
  forget: ['Forget me on this device', '在此设备上忘记我'], forgetWhat: ['This signs you out here. Only your own link opens your game again, so copy it first if you want to come back.', '你会在此设备上退出。之后只有你的个人链接才能再打开你的游戏，想回来请先复制。'], forgetYes: ['Forget me here', '忘记我'], keep: ['Go back', '返回'],
  name_taken: ['Somebody already has this name, or one that looks like it. Pick another one.', '这个名字（或很像的名字）已经有人用了，请换一个。'], closed: ['The game is closed for guests right now. Nothing is lost: try again later.', '游戏暂时不对客人开放。进度都在，请稍后再来。'],
  second: ['A new invitation', '新的邀请'], secondWhat: ['You already play here as {n}. The new invitation begins a new game; to keep the old one as well, copy your own link first.', '你已在这里以{n}的身份玩。用新邀请会开始新的游戏；想保留原来的，请先复制你的个人链接。'], keepOn: ['Go on as {n}', '继续用{n}'], use: ['Use this invitation', '使用这份邀请'],
  other: ['You already play here as {n}. Go on as {m} on this device?', '你已在这台设备上以{n}的身份玩。要换成{m}吗？'], swap: ['Play as {m}', '换成{m}'], stay: ['Stay {n}', '继续用{n}'], wait: ['One moment', '请稍等'], lang: ['中文', 'English'],
};
export const GAME = {
  'together.what': ['You see who else is playing now, and they see you: your play name and where you walk. You can also chat: the other guests and whoever invited you can read it. Chat and where you walk are not saved. When you are not playing, the others who play together see roughly how long ago you last played.', '你能看到此刻也在玩的人，他们也能看到你：只有游戏名和位置。你们还可以聊天：其他客人和邀请你的人都能看到，聊天和位置不会保存。你不在时，其他一起玩的人能看到你大概多久前玩过。'],
  'together.with': ['Here now: {n}. You can chat, the chat is not saved.', '现在在这里：{n}。可以互相聊天，聊天不会保存。'],
  'chat.all': ['The other guests and whoever invited you can read this now. Names are not checked. Tap a name to mute it.', '其他客人和邀请你的人现在都能看到聊天。名字没有经过核实。点一下名字可以静音。'],
  'duel.share': ['Other guests may challenge my team', '其他客人可以挑战我的队伍'],
  'online.off': ['Play together is off. Turn it on to see friends and be seen: your play name, where you walk and roughly when you last played.', '一起玩还没打开。打开后你能看到朋友，朋友也能看到你：游戏名、位置和大概的上次在线时间。'],
  'who.xin': ['Kestrel', '小隼'], // one of the heroes has another name here
  leave: ['Stop playing', '退出游戏'],
};
