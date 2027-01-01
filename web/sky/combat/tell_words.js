// The first move of every kind in words: what it is called and what you can do about it. Only words; who shows them:
// interface.js. The first of each pair is Dutch, the second Chinese.
export const TELLS = {
  wick: [['Flat fuse', '火芯伏倒'], ['When its fuse goes flat, step aside.', '火芯一倒，就往旁边走。']],
  spout: [['Rattling lid', '壶盖轻响'], ['If the lid rattles twice, walk around the spout.', '壶盖响两下后，绕开壶嘴。']],
  snap: [['Claw up', '举起蟹钳'], ['If the claw clicks twice, step back at an angle.', '蟹钳响两下，就往斜后方退。']],
  ribbon: [['Curling ribbon', '卷起飘带'], ['Move away from the shadow, then along the ribbon.', '离开影子，再沿着飘带靠近。']],
  hops: [['Two little hops', '两下小跳'], ['Count the ears. When both stand up, step away.', '数耳朵，两只都竖起就走开。']],
  caps: [['Two little hats', '两顶菌帽'], ['When the second hat snaps shut, step back.', '第二顶菌帽合上时，往后退。']],
  bank: [['Wing down', '压低翅膀'], ['Closed wings: step to the low side.', '翅膀一收，往低的那边走。']],
  chime: [['Last little bell', '最后一声铃'], ['The last bell shows the line. Step out of it.', '最后响的铃指着那条线，走开。']],
  tile: [['Loose roof tile', '松动的瓦片'], ['When the front tile clicks shut, walk past its nose.', '前面的瓦一合，就从它鼻前走过。']],
  ram: [['Scraping hoof', '蹄子刨地'], ['Stand in front of a rock and step aside.', '站到岩石前，再闪到旁边。']],
  pause: [['Two steps back', '后退两步'], ['Wait a moment. Then it comes to you.', '等一等，它会自己过来。']],
  whisker: [['Tight whiskers', '绷直的胡须'], ['Cross the line once and stay there.', '穿过那条线一次，别再回去。']],
  throat: [['Round throat', '鼓起喉咙'], ['Walk to the side where its paw goes up.', '往它抬脚的那一边走。']],
  bells: [['Little bells up', '檐铃升起'], ['Jump over the ring when the little house falls.', '壳一落，就跳过圆环。']],
  bloom: [['Lotus opens', '莲花绽放'], ['When the flower is open, wait for the water and jump.', '花全开后，等水来了再跳。']],
  stamps: [['Folded mane', '折起鬃毛'], ['Three stamps. Walk to the spot that was hit already.', '三个脚印，走向已经踩过的那个。']],
  offbeat: [['Two taps', '两下轻敲'], ['Two taps do nothing. The third one does.', '前两下没事，第三下才危险。']],
  eyes: [['Eyes closed', '闭上眼睛'], ['When its eyes close, step aside.', '它一闭眼，就往旁边走。']],
  lunge: [['Drawn bill', '收紧长喙'], ['Bill back: step aside, and strike while it is stuck.', '长喙一收就闪开，等喙卡住时再出手。']],
  cleave: [['Raised cleaver', '高举大刀'], ['Step out of the line. Strike while the blade is stuck.', '闪出那条线，趁刀卡住时出手。']],
  pike: [['Spear drawn back', '收枪蓄力'], ['A long thin line. One step aside, then strike.', '又长又细的一条线。闪开一步，再出手。']],
  maul: [['Hammer up high', '高举巨锤'], ['Walk out of the circle. Then the hammer is stuck.', '走出圆圈，锤子会卡住很久。']],
  moonfall: [['Moon blade low', '月刀低垂'], ['Go in close, under the pole, or get behind it.', '贴近它钻到杆下，或者绕到它背后。']],
  saltleap: [['Crouching hound', '伏身欲扑'], ['It lies flat and shakes. Step aside, then strike.', '它伏低发抖时往旁边闪，再出手。']],
  anchorfall: [['Claw over the mast', '巨钳高举'], ['Step out of the line. Strike while the claw is stuck.', '闪出那条线，趁巨钳卡住时出手。']],
  reedspear: [['Folded neck', '收颈蓄势'], ['Neck folded: step aside. Strike while the bill is stuck.', '脖子一收就闪开，趁长喙卡住时出手。']],
  reaping: [['Open sickles', '双镰大张'], ['Both sickles open: step back. Then it is your turn.', '双镰一张就往后退，然后轮到你。']],
  bramblerun: [['Scraping hoof', '刨地蓄力'], ['Head down, it scrapes twice. Step out of its line.', '它低头刨地两下，就从那条线上闪开。']],
  stonefall: [['Spread stone wings', '石翼高展'], ['Wings wide, then it falls on you. Step aside.', '石翼张开，它就会砸下来，往旁边闪。']],
  shroudsweep: [['Four pale eyes', '四只苍白的眼'], ['Wings far back: step away before they shut.', '翅膀拉到最后面时退开，别等它合上。']],
  weirlunge: [['Neck drawn back', '缩颈蓄势'], ['Its neck bends back like a spring. Step out of its line.', '脖子像弹簧一样往后弯时，从那条线上闪开。']],
  shearcross: [['Open shears', '剪刀大张'], ['Snip, snip, then they cross. Step well back.', '咔嚓两声后，两把剪刀会交叉剪来，往后退。']],
  carousel: [['Up and down', '上下起伏'], ['Up, down, ever faster. Then it runs: step aside.', '它上下起伏越来越快，然后冲过来，往旁边闪。']],
  tassel: [['Swinging lamp', '摇晃的灯穗'], ['When the lamp swings, step back at an angle.', '灯穗一摆，就往斜后方退。']],
};
// The other heavy blows of a kind that has more than one of its own.
export const MORE = {
  brinebreath: [['Salt breath', '咸水吐息'], ['Its head goes far back. Walk round to its side.', '它的头往后仰时，绕到它侧面去。']],
  hulldrop: [['Rising wreck', '沉船起身'], ['It stands up on its legs. Get out from under it.', '它撑高身子时，快从下面走开。']],
  reedrise: [['Stamping reeds', '踏地生苇'], ['Keep walking. The reeds come up three times.', '一直走，芦苇会冒出来三次。']],
  leafdive: [['Trembling leaves', '枫翅颤动'], ['It sinks and comes down on you. Step aside.', '它蹲低后会扑下来，往旁边闪。']],
  thornburst: [['Shaking thorns', '荆棘颤动'], ['It curls up and shakes. Step well back.', '它缩成一团发抖时，往后退远些。']],
  gutterjet: [['Gurgling spout', '水口咕噜'], ['It gurgles, neck back. Step out of the line.', '它仰起脖子咕噜响时，从那条线上闪开。']],
  duskdust: [['Trembling wings', '翅膀急颤'], ['It rises and trembles. Walk round behind it.', '它升高发抖时，绕到它身后去。']],
  lampshock: [['Burning lamps', '灯火渐亮'], ['Its lamps burn brighter. Get well away from it.', '它身侧的灯越来越亮时，离它远一点。']],
  hedgepounce: [['Low hedge', '伏成矮篱'], ['Flat on the ground, then it leaps. Step aside.', '它趴平在地上后会扑来，往旁边闪。']],
  lampbreath: [['Red inside', '体内泛红'], ['The jaw falls open and glows. Walk round behind it.', '它下巴大张、里面发红时，绕到它身后去。']],
  reap: [['Low sweep', '贴地横扫'], ['Go in close, under the pole, or stay far away.', '贴近它钻到杆下，或者远远退开。']],
  stampede: [['Scraping hoof', '蹄子刨地'], ['It runs straight. Step aside and it stumbles.', '它只会直冲，闪开它就会绊倒。']],
};
// The name of the first move that is being made right now, or nothing.
export const tellOf = e => e?.cue && (e.cue.own && TELLS[e.cue.id] || MORE[e.cue.id])?.[0] || null;
// When to say what to do: calmly, after its first move is over, in the first fight with this kind since you opened the game;
// and once more in any fight in which that move has hit you. Never while you still have to get away.
const known = new Set();
export function createTeacher() {
  let fight = null, open = null, said = false, hurt = false, told = false;
  return (F, events = F.events) => {
    if (fight !== F) { fight = F; open = null; said = hurt = told = false; }
    const e = F.primary, q = e.cue; if (e.boss || F.result) return null;
    for (const v of events) if (v.type === 'hurt' && v.from === e && !v.plain && open) hurt = true;
    if (q?.own && TELLS[q.id]) { open = q; return null; }
    if (!open || q || F.enemies?.some(o => o.cue)) return null; // also not while its Echo is winding up
    const id = open.id, done = open.t >= open.duration; open = null;
    if (!done) return null;
    if (!(!said && !known.has(e.species) || hurt && !told)) { hurt = false; return null; }
    if (hurt) told = true; said = true; hurt = false; known.add(e.species);
    return TELLS[id][1];
  };
}
