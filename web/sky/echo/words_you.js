// ECHO ISLES: the words of the pages Jij, Krachten and Tas. One list, so nobody writes a word twice. [Dutch, Chinese]
export const WORDS = {
  'tab.you': ['Jij', '角色'], 'tab.skills': ['Krachten', '技能'], 'tab.bag': ['Tas', '背包'], 'tab.set': ['Instellingen', '设置'],
  'you.gear': ['Uitrusting', '装备'], 'you.wear': ['Kleding', '服装'], 'you.hands': ['In je handen', '手持'], 'you.four': ['Je vier krachten met {w}', '{w}的四个技能'],
  'you.empty': ['Nog leeg', '空'], 'you.rest': ['in je tas', '在包里'], 'you.two': ['Twee handen', '双手'], 'you.one': ['Eén hand', '单手'],
  'you.twoShield': ['Twee handen · je schild rust in je tas', '双手 · 盾牌收在包里'], 'you.oneShield': ['Eén hand · met je schild erbij', '单手 · 可持盾'],
  'you.wearIt': ['Omdoen', '装备'], 'you.off': ['Afdoen', '卸下'], 'you.worn': ['Heb je om', '已装备'], 'you.back': ['Terughalen · {n} stof', '找回 · {n} 尘'],
  'you.break': ['Losmaken · {n} stof', '分解 · {n} 尘'], 'you.sure': ['Weet je het zeker? Tik nog eens', '确定吗？再点一次'], 'you.count': ['{n} in je tas', '包里 {n} 件'],
  'sk.points': ['{n} punten', '{n} 点'], 'sk.point': ['1 punt', '1 点'], 'sk.learn': ['Leer · 1 punt', '学习 · 1 点'], 'sk.less': ['Neem terug', '收回'], 'sk.all': ['Alles terugnemen', '全部收回'],
  'sk.full': ['Helemaal geleerd', '已学满'], 'sk.at': ['niveau {n}', '{n} 级'], 'sk.now': ['Nu', '当前'], 'sk.rank': ['Rang {n}', '{n} 阶'], 'sk.win': ['Of win nog {n} keer met deze kracht', '或用它再胜 {n} 次'],
  'sk.first': ['Leer eerst {w}', '先学{w}'], 'sk.short': ['Bij je volgende niveau krijg je een punt', '升级后获得 1 点'], 'sk.put': ['Zet bij je vier', '放入四格'], 'sk.where': ['Op welke plek?', '放在哪一格？'],
  'sk.breath': ['{n} adem', '{n} 息'], 'sk.lesson': ['Dit is je leer', '当前流派'], 'sk.choose': ['Kies deze leer', '选择此流派'], 'sk.some': ['{n} geleerd', '已学 {n}'], 'sk.none': ['nog niets', '尚未学习'],
  'sk.hold': ['Pak {w}', '换上{w}'], 'sk.wait': ['Nog even, leren kan zo weer', '稍等，马上可以学习'], 'sk.again': ['Nog eens', '重播'], 'sk.try': ['Probeer het op de strooman', '去稻草人处试试'],
  'need.magic': ['Met staf of boek', '需法杖或书'], 'need.blade': ['Met zwaard, katana of twee klingen', '需剑、武士刀或双刃'], 'need.melee': ['Met een wapen van dichtbij', '需近战武器'], 'need.shield': ['Met zwaard en schild', '需剑与盾'], 'need.bow': ['Met een boog', '需弓'],
  'need.any': ['Met elk wapen', '任何武器'], 'bag.stuff': ['Stoffen', '材料'], 'bag.use': ['Gebruiken', '消耗品'], 'bag.dear': ['Bijzonder', '特别'], 'bag.make': ['Maak er een', '制作一个'], 'bag.light': ['Aansteken', '点亮'], 'bag.place': ['Zet neer', '摆放'], 'bag.give': ['Geef aan een vriend', '喂给伙伴'],
  'kind.sword': ['zwaard', '剑'], 'kind.greatsword': ['groot zwaard', '巨剑'], 'kind.dual': ['twee klingen', '双刃'], 'kind.katana': ['katana', '武士刀'], 'kind.spear': ['speer', '长枪'], 'kind.staff': ['staf', '法杖'], 'kind.bow': ['boog', '弓'], 'kind.hammer': ['hamer', '战锤'], 'kind.gauntlets': ['handschoenen', '拳套'], 'kind.book': ['boek', '魔法书'],
  'up.level': ['Niveau {n} · 1 punt', '{n} 级 · 1 点'],
};
export const say = (zh, k, o = {}) => (WORDS[k]?.[zh ? 1 : 0] || k).replace(/\{(\w+)\}/g, (_, q) => o[q] ?? '');
