// ECHO ISLES: for who is stuck. One short line for every lucky cat (rules/treasures.js, places/isles.js), in the order of their numbers,
// for every chest, and the dark shape of everything that can be found: [Dutch, Chinese].
const L = (...l) => l;
export const HINTS = {
  camp: L(['Bij het water, aan de rand van het gras', '草地边上，靠近水'], ['Naast het paviljoen', '亭子旁边'], ['Onder de ronde boom', '圆圆的树下'], ['Hoog in de oude boom. De trommel helpt.', '老树的高处，鼓能帮你']),
  meadow: L(['Waar de vlinders dansen', '蝴蝶飞舞的地方'], ['Tussen de boom en de maanpoort', '树和月亮门之间'], ['Boven op de maanpoort', '月亮门的顶上'], ['Verstopt in het bamboe', '藏在竹子里'], ['Onder de lange brug, op een steen in de lucht', '长桥下面，浮在空中的石头上'], ['Aan de oostkant, ver in het gras', '东边，草地深处'], ['Bij het vlot, laag boven de wolken', '木筏附近，贴着云海'], ['Achter de rots in het westen', '西边的大石头后面'], ['Op de vliegende rots. Spring op het lotusblad.', '飞在空中的石头上。跳上荷叶吧']),
  grove: L(['Onder een zwevende lantaarn', '一盏飘着的灯笼下'], ['Waar de paddenstoelen zingen', '蘑菇唱歌的地方'], ['In een nest boven de paddenstoelen', '蘑菇上方的鸟窝里'], ['Tegen de dikke stam', '靠着粗粗的树干'], ['Aan de westkant, bij de grote hoed', '西边，大蘑菇旁'], ['Achter de oude boom', '老树后面'], ['Bij de brug in het noorden', '北边的桥旁'], ['In het stille veld tussen twee bruggen', '两座桥之间的安静草地'], ['Op een rots in de lucht. De paddenstoel veert.', '空中的石头上。蘑菇会弹起来']),
  falls: L(['Onder aan de trappen', '台阶下面'], ['Achter het water, op het lage eiland', '水后面，低低的小岛上'], ['Heel hoog: waar het water omhoog valt', '很高的地方：水往上流的那里'], ['Laag bij het water in het westen', '西边低处的水旁'], ['Op het westelijke plateau', '西边的平台上'], ['Onder de gouden boom, bovenaan', '最上面的金色树下'], ['Over de brug in het oosten', '过了东边的桥'], ['Ver in het westen, over de lange brug', '过了长桥，西边很远处'], ['Halverwege de trap, op de rand', '台阶半路，边上']),
  ember: L(['Aan het begin, onder de esdoorns', '入口处，枫树下'], ['Naast de warme oven', '暖暖的窑旁边'], ['Op de grote pot', '大陶罐上面'], ['Boven op de oven', '窑顶上'], ['Achter een esdoorn, bij de rand', '枫树后面，靠近边缘'], ['Bij de hoogste oven', '最高的那座窑旁'], ['Laag, bij de esdoorns aan de noordkant', '北边低处的枫树旁'], ['Op een rots in de lucht. De trommel veert.', '空中的石头上。鼓会弹起来']),
  crags: L(['Aan de voet van de rotspunt', '尖石脚下'], ['Bij de zingende steen', '回音石旁'], ['Op het lage eiland. De wind brengt je weer omhoog.', '低处的小岛上。风会送你回来'], ['Naast het windwiel', '风车旁'], ['Tussen de kristallen in het westen', '西边的水晶之间'], ['Halverwege de treden', '台阶半路'], ['Op de naald. Laat je zweven.', '石针顶上。撑伞飘过去'], ['Hoog in de lucht, boven het blauwe veld', '高空中，蓝色草地上方']),
  moon: L(['In het riet', '芦苇丛里'], ['Op de grote inktsteen', '大墨石上'], ['Achter de inktpoort', '水墨门后面'], ['Op een rots boven de vijver', '池塘上方的石头上'], ['In het riet bij de poort', '门边的芦苇里'], ['Aan de verre oever', '远远的岸边'], ['Aan de westkant, stil bij het water', '西边，安静的水旁'], ['Op de zwevende rots. Spring op het maanblad.', '浮在空中的石头上。跳上月下的荷叶']),
  peak: L(['Bij het laatste vuur', '最后的营火旁'], ['Boven het kamp. Spring op het zachte kussen.', '营地上方。跳上软垫'], ['Aan de voet van de berg, ver naar het oosten', '山脚下，东边很远处'], ['Halverwege de berg, naast het pad', '半山腰，小路旁'], ['In de eerste zaal onder de berg', '山腹的第一个大厅里'], ['Tussen de kristallen, hoog op een plank', '水晶之间，高高的石台上'], ['In de oude groeve, aan de overkant', '老采石场的另一头'], ['In een hoek van het doolhof', '迷宫的角落里'], ['Op het eiland in het donkere meer', '黑湖中的小岛上'], ['Op de top, achter het nest', '山顶，巢的后面']),
  resto: L(['Voor het restaurant, bij de weg', '餐馆前面，路边'], ['Achter in de tuin', '花园最里面'], ['Op de nok van het dak', '屋脊上'], ['Ver naast het huis', '房子旁边，远一点'], ['Op het terras', '露台上']),
};
export const CHEST = {
  t_meadow1: ['Op de vliegende rots boven de weiden', '草地上空的石头上'], t_grove1: ['Boven de paddenstoelen, op een rots in de lucht', '蘑菇上方，空中的石头上'], t_falls1: ['Bovenaan, waar het water begint', '最上面，水开始的地方'], t_ember1: ['Boven de ovens, op een rots in de lucht', '窑的上空，石头上'],
  t_peak1: ['Boven de oude groeve. Het kussen veert.', '老采石场上方。软垫会弹起来'], t_peak2: ['In het donkere meer, over de stenen die zinken', '黑湖里，踩着会下沉的石头过去'],
  t_crags1: ['Bij de kristallen, helemaal achteraan', '水晶旁，最里面'], t_crags2: ['Boven aan de losse treden', '浮空台阶的尽头'], t_moon1: ['Op de zwevende rots in de maantuin', '月亮花园里浮空的石头上'], t_resto1: ['Op het dak. Het zeil voor het huis veert.', '屋顶上。门前的布篷会弹起来'],
};
export const MEET = { asami: ['Ze drinkt thee, hoog bij de rotsen, als de zon zakt. Een vriend van niveau 15 opent haar hart.', '太阳落山时，她在高高的岩石上喝茶。带一位15级的伙伴去见她。'] };

// the shapes, 32 x 32, filled with one colour
const S = d => `<svg class="fd-s" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${d}</svg>`, p = (d, o = '') => `<path d="${d}"${o}/>`;
const open = ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"', cut = ' fill="var(--fd-cut)"';
const brolly = (mark = '') => p('M3 17C4 8.500 9.500 4 16 4s12 4.500 13 13c-2.200-1.800-4.300-1.800-6.500 0-2.200-1.800-4.300-1.800-6.500 0-2.200-1.800-4.300-1.800-6.500 0C7.300 15.200 5.200 15.200 3 17Z') + p('M16 16v9.500a2.600 2.600 0 0 0 5.200 0', open) + mark;
const roll = (mark = '') => p('M7 7h15a3 3 0 0 1 3 3v15H10a3 3 0 0 1-3-3Z') + p('M25 25a3 3 0 0 0 3-3h-3Z') + mark;
const SHAPE = {
  straw: p('M2.500 21C7 17 11 9.500 16 8c5 1.500 9 9 13.500 13-7 3.500-20 3.500-27 0Z'),
  panda: p('M5 23c0-8 4.500-13 11-13s11 5 11 13c-6 2.500-16 2.500-22 0Z') + p('M8 14a4 4 0 1 1 5-5M24 14a4 4 0 1 0-5-5'),
  draco: p('M5 24c0-8 4.500-12 11-12s11 4 11 12c-6 2.500-16 2.500-22 0Z') + p('M10 13C9 9 7 7 4.500 6 9 5 12.500 7.500 13.500 12M22 13c1-4 3-6 5.500-7-4.500-1-8 1.500-9 6M14 12l2-5 2 5Z'),
  cook: p('M9 18c-4-.5-6-3.300-5.500-6.300S7.500 7 10 7.800C11.500 5 14 4 16 4s4.500 1 6 3.800c2.500-.8 6 .9 6.500 3.900S27 17.500 23 18v8H9Z'),
  flowers: [[5, 18], [9, 12.500], [16, 10.500], [23, 12.500], [27, 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join('') + p('M4 20c4 5.500 20 5.500 24 0', open),
  winter: p('M6 17c0-7 4-11 10-11s10 4 10 11Z') + p('M4.500 16h7v11.500c-4 1-7-2-7-6ZM20.500 16h7v5.500c0 4-3 7-7 6ZM11 15h10v4H11Z'),
  crown: p('M5.500 25V11l5.500 5L16 6.500 21 16l5.500-5v14Z'), shades: p('M3 12h11.500c0 5-1.700 8-5.700 8S3 17 3 12ZM17.500 12H29c0 5-1.800 8-5.800 8s-5.700-3-5.700-8ZM13 11.500h6v2h-6Z'),
  fox: p('M4 5l8 5.500h8L28 5c.5 9-1 13-5 16.500L16 28l-7-6.500C5 18 3.500 14 4 5Z') + p('M9 15.500l5 2M23 15.500l-5 2', ' fill="none" stroke="var(--fd-cut)" stroke-width="2" stroke-linecap="round"'),
  basket: p('M6 13h20v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2ZM5 9.500h22v2.500H5ZM8 8.500C9 5 12 3.500 16 3.500S23 5 24 8.500Z') + p('M6 20h20', ' stroke="var(--fd-cut)" stroke-width="1.500"'),
  lamp: p('M12 5h8v2.500h-8ZM12 24.500h8V27h-8ZM11 8.500h10c4.500 4 4.500 11 0 15H11c-4.500-4-4.500-11 0-15ZM15.200 2h1.600v3h-1.600ZM15.200 27h1.600v4h-1.600Z'),
  wings: p('M15 17C12 8 7 5 2.500 5c0 6 1.500 9.500 5 11.500-1.500 1-2 3-1 6 4-.2 7.500-2 8.500-5.500ZM17 17c3-9 8-12 12.500-12 0 6-1.500 9.500-5 11.500 1.500 1 2 3 1 6-4-.2-7.500-2-8.500-5.500Z'),
  drum: p('M5 10c0-3 5-4.500 11-4.500S27 7 27 10v12c0 3-5 4.500-11 4.500S5 25 5 22Z') + p('M5.500 11c3 3 18 3 21 0', ' fill="none" stroke="var(--fd-cut)" stroke-width="1.600"'),
  kitten: p('M4 21c0-5.500 5-9 12-9 7.500 0 12 4 12 9s-5 7-12 7S4 26 4 21Z') + p('M5 17l-.5-7.500 5 3.500 5-2.500.5 8Z'),
  u_koi: brolly(p('M12 11c2-2.500 5.500-2.500 7.500 0l2-1.800v3.800l-2-1.800c-2 2.500-5.500 2.500-7.500-.2Z', cut)), u_stars: brolly(p('M16 7.500l1 2.200 2.400.2-1.800 1.600.6 2.400-2.200-1.300-2.200 1.300.6-2.400-1.800-1.600 2.400-.2Z', cut)), u_crane: brolly(p('M9.500 12.500c3-3.500 6-3 7-.5 1-2.500 3.500-4 6.500-3.500-2 1-3.500 2.500-5 5.500-2-1.500-5-2-8.500-1.500Z', cut)),
  u_lantern: brolly('<ellipse cx="16" cy="11" rx="3.200" ry="2.600" fill="var(--fd-cut)"/>'), u_lotus: brolly(p('M16 7.500c2 2 2 4 0 6-2-2-2-4 0-6ZM11 10c3 0 4 1.500 4.500 3.500-3 0-4-1.500-4.500-3.500ZM21 10c-3 0-4 1.500-4.500 3.500 3 0 4-1.500 4.500-3.500Z', cut)), u_dragon: brolly(p('M9.500 13c1.500-4 4-4 5.500-1.500s4 1.500 7-3', ' fill="none" stroke="var(--fd-cut)" stroke-width="1.800" stroke-linecap="round"')),
  c_wave: roll(p('M9.500 13c2-2.500 4-2.500 6 0s4 2.500 7 0M9.500 19c2-2.500 4-2.500 6 0s4 2.500 7 0', ' fill="none" stroke="var(--fd-cut)" stroke-width="1.700" stroke-linecap="round"')), c_bloom: roll([[13, 13], [20, 17], [13.500, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.200" fill="var(--fd-cut)"/>`).join('')),
};
export const shapeOf = id => S(SHAPE[id] || '<circle cx="16" cy="16" r="10"/>');
const BUST = { asami: p('M8 20C6.500 10 9 4 16 4s9.500 6 8 16c-1 1.500-2.500 2-4 2v1.500c4 .8 7 2.500 8 6.500H4c1-4 4-5.700 8-6.500V22c-1.500 0-3-.5-4-2Z'), noor: p('M7 23C5 12 8 3.500 16 3.500S27 12 25 23c2 1.500 3 4 3 7H4c0-3 1-5.500 3-7Z'), elias: p('M10 12c-1-5 2-8.500 6-8.500S23 7 22 12c0 4-1.500 7-3.500 8.500V22c5 .8 8.500 3 9.500 8H4c1-5 4.500-7.200 9.500-8v-1.500C11.500 19 10 16 10 12Z') };
export const bustOf = id => S(BUST[id] || p('M10 11a6 6 0 1 1 12 0c0 4-1.500 7-3.500 8.500V22c5 .8 8.500 3 9.500 8H4c1-5 4.500-7.200 9.500-8v-2.500C11.500 18 10 15 10 11Z'));
