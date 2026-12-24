// The first move of every kind in words: what it is called and what you can do about it. Only words; who shows them:
// interface.js. The first of each pair is Dutch, the second Chinese.
export const TELLS = {
  wick: [['Lont plat', '火芯伏倒'], ['Valt zijn lont plat, stap dan opzij.', '火芯一倒，就往旁边走。']],
  spout: [['Rammelend deksel', '壶盖轻响'], ['Rammelt het deksel twee keer, loop dan om de tuit heen.', '壶盖响两下后，绕开壶嘴。']],
  snap: [['Schaar omhoog', '举起蟹钳'], ['Klikt de schaar twee keer, stap schuin naar achteren.', '蟹钳响两下，就往斜后方退。']],
  ribbon: [['Krullend lint', '卷起飘带'], ['Ga weg van de schaduw, dan langs het lint.', '离开影子，再沿着飘带靠近。']],
  hops: [['Twee hupjes', '两下小跳'], ['Tel de oren. Staan ze allebei, stap dan weg.', '数耳朵，两只都竖起就走开。']],
  caps: [['Twee hoedjes', '两顶菌帽'], ['Klapt het tweede hoedje dicht, stap dan achteruit.', '第二顶菌帽合上时，往后退。']],
  bank: [['Vleugel omlaag', '压低翅膀'], ['Dichte vleugels: stap naar de lage kant.', '翅膀一收，往低的那边走。']],
  chime: [['Laatste belletje', '最后一声铃'], ['Het laatste belletje wijst de lijn. Stap eruit.', '最后响的铃指着那条线，走开。']],
  tile: [['Losse dakpan', '松动的瓦片'], ['Klikt de voorste pan dicht, loop dan langs zijn neus.', '前面的瓦一合，就从它鼻前走过。']],
  ram: [['Schrapende hoef', '蹄子刨地'], ['Ga voor een rots staan en stap opzij.', '站到岩石前，再闪到旁边。']],
  pause: [['Twee stapjes terug', '后退两步'], ['Wacht even. Dan komt hij zelf.', '等一等，它会自己过来。']],
  whisker: [['Strakke snorharen', '绷直的胡须'], ['Steek de lijn één keer over en blijf daar.', '穿过那条线一次，别再回去。']],
  throat: [['Bolle keel', '鼓起喉咙'], ['Loop naar de kant waar zijn poot omhoog gaat.', '往它抬脚的那一边走。']],
  bells: [['Klokjes omhoog', '檐铃升起'], ['Spring over de ring als het huisje valt.', '壳一落，就跳过圆环。']],
  bloom: [['Lotus gaat open', '莲花绽放'], ['Is de bloem open, wacht dan op het water en spring.', '花全开后，等水来了再跳。']],
  stamps: [['Gevouwen manen', '折起鬃毛'], ['Drie stempels. Loop naar de plek die al is geweest.', '三个脚印，走向已经踩过的那个。']],
  offbeat: [['Twee tikken', '两下轻敲'], ['Twee tikken doen niets. De derde wel.', '前两下没事，第三下才危险。']],
  eyes: [['Ogen dicht', '闭上眼睛'], ['Gaan zijn ogen dicht, stap dan opzij.', '它一闭眼，就往旁边走。']],
  tassel: [['Zwaaiend lampje', '摇晃的灯穗'], ['Zwaait het lampje, stap dan schuin naar achteren.', '灯穗一摆，就往斜后方退。']],
};
// The name of the first move that is being made right now, or nothing.
export const tellOf = e => e?.cue?.own && TELLS[e.cue.id]?.[0] || null;
// When to say what to do: calmly, after its first move is over, in the first fight with this kind since you opened the game;
// and once more in any fight in which that move has hit you. Never while you still have to get away.
const known = new Set();
export function createTeacher() {
  let fight = null, open = null, said = false, hurt = false, told = false;
  return (F, events = F.events) => {
    if (fight !== F) { fight = F; open = null; said = hurt = told = false; }
    const e = F.primary, q = e.cue; if (e.boss || F.result) return null;
    for (const v of events) if (v.type === 'hurt' && v.from === e && open) hurt = true;
    if (q?.own && TELLS[q.id]) { open = q; return null; }
    if (!open || q || F.enemies?.some(o => o.cue)) return null; // also not while its Echo is winding up
    const id = open.id, done = open.t >= open.duration; open = null;
    if (!done) return null;
    if (!(!said && !known.has(e.species) || hurt && !told)) { hurt = false; return null; }
    if (hurt) told = true; said = true; hurt = false; known.add(e.species);
    return TELLS[id][1];
  };
}
