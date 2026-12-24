// ECHO ISLES: nine more homes of visitors, rows for HABITATS (what every field means: habitat.js). Their pictures: echo/habitat/<id>.js.
// Each one asks something else, in its own land. Whoever comes back later gets the short part again (again), a little different.
const HALL = [[13, -47.7], [13.1, -49.4], [13.2, -51.1]], ISLET = [13.4, -53.6]; // Kwaki: three leaves on the pond, and the islet
const LOGS = [{ at: [64.2, -49.9], note: 0, on: 'pp' }, { at: [66.4, -50.6], note: 3, on: 'pp' }, { at: [68.5, -48.8], note: 6, on: 'pp' }]; // Trommo
const CHIMES = [[-76.9, -6], [-75.3, -6], [-73.7, -6]], BOWLS = [[22.4, 28.5], [25, 27], [27.6, 28.5]], PERCH = [[-46, -4.8], [-44.2, -8.6], [-39.8, -8.8], [-37.9, -5]];
const chimes = order => ({ kind: 'light', spots: CHIMES.map((at, i) => ({ at, note: [0, 4, 7][i], on: 'bl' })), order, r: 1.8, label: ['Laat klinken', '拨响'] });
const bowls = order => ({ kind: 'light', spots: BOWLS.map((at, i) => ({ at, note: [2, 0, 5][i], on: 'gz' })), order, r: 1.9, label: ['Raak het water aan', '轻点水面'] });
const perches = order => ({ kind: 'light', spots: PERCH.map((at, i) => ({ at, note: i * 2, on: 'fl' })), order, look: true, r: 1.9, label: ['Hier kijken', '看看这里'] });
const twigs = { kind: 'place', any: true, things: [{ at: [38.3, 1.9] }, { at: [40.2, 0.8] }, { at: [42.1, 1.6] }], holes: [{ at: [37.2, 5], takes: 0, y: 0.34 }, { at: [40, 6], takes: 1, y: 0.34 }, { at: [42.8, 5], takes: 2, y: 0.34 }], r: 1.7 };
const lamps = from => ({ kind: 'turn', parts: [{ at: [-20.4, -75.6], n: 4, from: from[0], goal: 0 }, { at: [-24, -77.4], n: 4, from: from[1], goal: 0 }, { at: [-20.7, -79.6], n: 4, from: from[2], goal: 0 }], r: 1.9, label: ['Draai het licht', '转动灯光'], sound: { name: 'tap', done: 'find' } });

export const HOMES_B = [
  // ---------------------------------------------------------------------------------------------- the grass of the haunted house, by the glow
  {
    id: 'lumi', land: 'haunt', area: 'haunt', at: [35, 9.5], r: 10, wait: [32.2, 10.6], print: { kind: 'paw', color: '#8fe6c8', size: 0.2 }, call: { name: 'note', n: 9, on: 'bl', vol: 0.4 },
    name: ['Het lichthol', '微光小窝'],
    find: ['Lichtgevende pootjes lopen naar het stille gras ten oosten van het oude huis.', '老宅东边安静的草地上，有一串发光的小脚印。'],
    line: ['Je stond heel stil, en samen vonden jullie het licht terug naar haar hol.', '你静静站着，然后陪它顺着微光找到了小窝。'],
    steps: [
      { kind: 'follow', marks: [[2.6, 17], [11, 17.6], [20, 16.4], [28.2, 12.8]], r: 2.5, say: null },
      { kind: 'still', at: [30, 12.4], r: 2.4, s: 3, say: ['Haar oren gaan omhoog. Sta even heel stil.', '它竖起了耳朵，先静静站一会儿。'] },
      { kind: 'route', points: [[32.4, 7.2], [35.6, 5], [38.8, 6.6], [39.4, 10]], order: true, r: 1.6, stand: [38.4, 12.2], keeps: 'den', say: ['Er gaat een licht aan in het gras. Loop er maar heen.', '草丛里亮起了一点光，走过去看看。'] },
    ],
    again: [[{ kind: 'still', at: [30, 12.4], r: 2.4, s: 3, say: null }], [{ kind: 'route', points: [[39.4, 10], [38.8, 6.6], [35.6, 5]], order: true, r: 1.6, stand: [36.2, 9.8], say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the mountain, three bowls full of night
  {
    id: 'inkra', land: 'peak', area: 'peak', at: [25, 30.5], r: 10, wait: [25, 29.9], print: { kind: 'light', color: '#7f86ff', size: 0.3 }, call: { name: 'note', n: -5, on: 'gz', vol: 0.5 },
    name: ['De sterrenkommen', '星星水碗'],
    find: ['Donkere inktspatten met een glans lopen op de berg van het pad naar het oosten.', '山上有一串闪光的墨点，从小路一直向东。'],
    line: ['Je haalde het sterrenlicht in drie kommen water. Nu staat er altijd een sterrenbeeld boven.', '你把星光引进三碗水里，从此上方一直有星座。'],
    steps: [
      { kind: 'follow', marks: [[11.6, 36.6], [15.6, 35], [20.6, 32.6]], r: 2.5, say: null },
      { kind: 'turn', parts: [{ at: [21.2, 31], n: 4, from: 2, goal: 0 }], r: 1.9, keeps: 'light', label: ['Draai de spiegel', '转动镜子'], sound: { name: 'tap', done: 'find' }, say: ['De kommen zijn donker. De spiegel kijkt de verkeerde kant op.', '水碗暗暗的，镜子朝错了方向。'] },
      { ...bowls([1, 0, 2]), keeps: 'stars', say: ['Een ster, twee sterren, drie sterren. Ze wijst ze aan.', '一颗星，两颗星，三颗星。它正指给你看。'] },
    ],
    again: [[{ ...bowls([2, 0, 1]), say: null }], [{ ...bowls([0, 2, 1]), say: null }], [{ ...bowls([1, 2, 0]), say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the pond behind the sky castle
  {
    id: 'kwaki', land: 'castle', area: 'castle', at: [12.6, -46.2], r: 10.5, wait: [13.4, -53.3], isle: true, print: { kind: 'leaf', color: '#5fae62', size: 0.27 }, call: { name: 'note', n: 2, on: 'fl', vol: 0.5 }, face: 0,
    name: ['De bladerbrug', '荷叶桥'],
    find: ['Natte blaadjes liggen op een rij naar de vijver achter het luchtkasteel.', '湿湿的叶子排成一串，通向天空城堡后面的池塘。'],
    line: ['Je legde de bladeren recht en liep over de brug naar zijn eilandje.', '你把荷叶摆正，踩着叶桥走到了它的小岛。'],
    steps: [
      { kind: 'follow', marks: [[1.6, -47.6], [6, -45.2], [10, -44.3]], r: 2.4, say: null },
      { kind: 'turn', parts: HALL.map((at, i) => ({ at, n: 6, from: [4, 5, 4][i], goal: 0, high: -0.06 })), r: 1.9, keeps: 'bridge', label: ['Draai het blad', '转动荷叶'], sound: { name: 'splash', done: 'splash' }, say: ['Hij houdt niet van natte poten. De bladeren liggen scheef.', '它不喜欢弄湿脚，可是荷叶都歪着。'] },
      { kind: 'route', points: [...HALL, [13.3, -52.6]], order: true, r: 1.2, say: ['De brug ligt er. Kom maar.', '桥搭好了，过来吧。'] },
    ],
    again: [[{ kind: 'route', points: [...HALL, [13.3, -52.6]], order: true, r: 1.2, say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the grove, where the wind goes through the trees
  {
    id: 'zegella', land: 'isles', area: 'grove', at: [-75.4, -3.6], y: -2.4, r: 8, wait: [-75.2, -4], print: { kind: 'stamp', color: '#c8402f', size: 0.2 }, call: { name: 'note', n: 4, on: 'bl', vol: 0.45 },
    name: ['De windbel van schelpen', '贝壳风铃'],
    find: ['Kleine rode stempels staan in het gras van het bos in het westen.', '西边树林的草地上，印着一个个小红章。'],
    line: ['Je hing de schelpenbellen op de wind. Ze klinken nog elke dag.', '你把贝壳铃挂在风里，它们每天都在响。'],
    steps: [
      { kind: 'follow', marks: [[-64.6, -1.6], [-68.6, -0.4], [-72.2, -1.6]], r: 2.5, say: null },
      { kind: 'place', things: [{ at: [-78, -2.9] }, { at: [-76.3, -0.9] }, { at: [-72.8, -3.4] }], holes: [{ at: CHIMES[0], takes: 1, y: -1.35 }, { at: CHIMES[1], takes: 2, y: -1.15 }, { at: CHIMES[2], takes: 0, y: -0.95 }], r: 1.8, keeps: 'chimes', say: ['De bellen zijn gevallen. Groot, middel, klein: elk haakje heeft zijn eigen maat.', '铃铛掉下来了。大、中、小，每个挂钩都有自己的尺寸。'] },
      { ...chimes([0, 1, 2]), keeps: 'wind', say: ['Kijk waar de wind vandaan komt en laat ze op die volgorde klinken.', '看看风从哪边来，按顺序让它们响起来。'] },
    ],
    again: [[{ ...chimes([2, 1, 0]), say: null }], [{ ...chimes([0, 1, 2]), say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the meadow, a small pond with a shady side
  {
    id: 'lotil', land: 'isles', area: 'meadow', at: [-25.5, -20.6], r: 9, wait: [-22, -16.2], print: { kind: 'leaf', color: '#ff9fc4', size: 0.25 }, call: { name: 'note', n: 7, on: 'pp', vol: 0.5 }, tap: 'call',
    name: ['De zonnige vijver', '晒太阳的池塘'],
    find: ['Roze blaadjes liggen in het gras, van het pad ten noorden van het kamp naar het westen.', '营地北边的小路旁，粉色花瓣一路向西。'],
    line: ['Je bracht een knop naar het zonnige water. Nu bloeit daar een grote lotus.', '你把花苞带到有阳光的水面，现在那里开着一朵大莲花。'],
    bare: [[-25.5, -20.6, 3.3]],
    steps: [
      { kind: 'follow', marks: [[-2.4, -19], [-9.5, -18], [-16, -17.4], [-20.6, -16.8]], r: 2.5, say: null },
      { kind: 'light', spots: [{ at: [-27.2, -17.6], note: 0, on: 'pp' }, { at: [-28.6, -19], note: 2, on: 'pp' }, { at: [-29, -21], note: 4, on: 'pp' }], order: null, r: 1.8, label: ['Opzij buigen', '拨开'], say: ['De knop zit vast tussen het riet, in de schaduw.', '花苞卡在芦苇里，晒不到太阳。'] },
      { kind: 'route', points: [[-28.6, -23.6], [-25.6, -24.9], [-22.4, -23.6], [-21.2, -20.8]], order: true, r: 1.5, stand: [-20.8, -18.2], keeps: 'bloom', say: ['Loop rustig om de vijver. De knop drijft met je mee.', '慢慢绕着池塘走，花苞会跟着你漂。'] },
    ],
    again: [[{ kind: 'route', points: [[-21.2, -20.8], [-22.4, -23.6], [-25.6, -24.9]], order: true, r: 1.5, stand: [-24.6, -16.4], say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the theme park, in the grass behind the rides
  {
    id: 'snippo', land: 'fair', area: 'fair', at: [40, 3], r: 9, wait: [36.6, 2.9], print: { kind: 'paw', color: '#d9532f', size: 0.22 }, call: { name: 'note', n: 6, on: 'gz', vol: 0.45 },
    name: ['De warme stenen', '暖石小路'],
    find: ['Rode pootjes lopen in het pretpark van het pad in het oosten het gras in.', '游乐园东边的小路旁，红色小脚印走进了草地。'],
    line: ['Je ruimde de takjes op. Nu brandt er licht tussen haar twee warme stenen.', '你收拾好了小树枝，两块暖石之间亮起了灯。'],
    steps: [
      { kind: 'follow', marks: [[28.4, 13.2], [33.6, 11.4], [38, 8.6]], r: 2.4, say: null },
      { ...twigs, keeps: 'warm', say: ['Losse takjes liggen in de weg. In de schalen worden ze warm.', '小树枝挡住了路，放进碗里就会暖起来。'] },
      { kind: 'route', points: [[38.3, 1.9], [40.2, 0.8], [42.1, 1.6]], order: true, r: 1.4, stand: [43.4, 2.8], keeps: 'path', say: ['De weg is vrij. Loop maar mee naar de andere steen.', '路通了，一起走到另一块石头那边吧。'] },
    ],
    again: [[{ kind: 'route', points: [[42.1, 1.6], [40.2, 0.8], [38.3, 1.9]], order: true, r: 1.4, stand: [36.6, 2.9], say: null }], [{ ...twigs, say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the cliffs, three hollow logs
  {
    id: 'trommo', land: 'isles', area: 'crags', at: [66.4, -48], y: 9, r: 7, wait: [66.3, -48.2], print: { kind: 'hoof', color: '#6a5a8c', size: 0.3 }, call: { name: 'tap', vol: 0.9, pitch: 0.5 }, tap: 'attack',
    name: ['De holle stammen', '空心木鼓'],
    find: ['Diepe ronde stappen lopen langs de weg omhoog naar de groene rotsen in het oosten.', '通往东边绿色山崖的路旁，有一串圆圆的深脚印。'],
    line: ['Je klopte zijn ritme na op drie holle stammen. Zijn grote trom staat er nog.', '你在三根空心木上敲出了它的节奏，它的大鼓还在那里。'],
    steps: [
      { kind: 'follow', marks: [[64.2, -36.6], [65, -40.6], [66, -44.6]], r: 2.4, say: null },
      { kind: 'repeat', spots: LOGS, tune: [0, 2], r: 1.7, keeps: 'moss', say: ['Hij klopt op twee stammen. Doe het na, zo langzaam als je wilt.', '它敲了两根木头。跟着敲，多慢都可以。'] },
      { kind: 'repeat', spots: LOGS, tune: [0, 1, 2, 1], r: 1.7, keeps: 'drum', say: ['Nu een langer stukje.', '再来一段长一点的。'] },
    ],
    again: [[{ kind: 'repeat', spots: LOGS, tune: [1, 0, 2], r: 1.7, say: null }], [{ kind: 'repeat', spots: LOGS, tune: [2, 1, 0, 0], r: 1.7, say: null }], [{ kind: 'repeat', spots: LOGS, tune: [0, 0, 2, 1], r: 1.7, say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- the old trees on the other side of the haunted house
  {
    id: 'oeli', land: 'haunt', area: 'haunt', at: [-42, -5.6], r: 9.5, wait: [-42, -5], print: { kind: 'bird', color: '#cfd8ff', size: 0.24 }, call: { name: 'note', n: -2, on: 'fl', vol: 0.55 },
    name: ['De stille tak', '安静的枝头'],
    find: ['Vogelpootjes lopen van het pad naar de oude boomstronken ten westen van het huis.', '一串鸟爪印从小路通向老宅西边的旧树桩。'],
    line: ['Je keek waar zij keek, en zo vonden jullie de stilste tak voor haar nest.', '你顺着它的目光看去，找到了最安静的枝头来做窝。'],
    steps: [
      { kind: 'follow', marks: [[-9.4, 3.2], [-18, 2], [-27, -1], [-36.4, -3.4]], r: 2.5, say: null },
      { ...perches([2, 0, 3]), say: ['Ze zegt niets. Kijk maar naar welke tak haar kop draait.', '它不出声。看看它的头转向哪根树枝。'] },
      { kind: 'place', any: true, things: [{ at: [-46.6, -1.6] }, { at: [-38.8, -1.4] }], holes: [{ at: [-42.8, -10], takes: 0, y: 0.5 }, { at: [-41.2, -10], takes: 1, y: 0.5 }], r: 1.8, keeps: 'nest', say: ['Daar is het stil. Nu nog twee zachte veren in het nest.', '那里很安静。再放两根软软的羽毛就好了。'] },
    ],
    again: [[{ ...perches([1, 3]), say: null }], [{ ...perches([3, 0, 1]), say: null }], [{ ...perches([0, 2]), say: null }]],
  },
  // ---------------------------------------------------------------------------------------------- high at the waterfalls
  {
    id: 'lampio', land: 'isles', area: 'falls', at: [-22.2, -78.4], y: 5.2, r: 8, wait: [-22.2, -78.6], print: { kind: 'light', color: '#ffc56b', size: 0.32 }, call: { name: 'note', n: 5, on: 'bl', vol: 0.45 }, tap: 'call',
    name: ['Het lampenhuisje', '灯火小屋'],
    find: ['Lichtjes liggen hoog bij de watervallen, van het einde van de weg naar het westen.', '瀑布高处，小路尽头往西，地上有点点灯光。'],
    line: ['Je draaide de drijvende lampen naar huis. Hun licht wijst nog steeds de weg.', '你把漂浮的灯转向家的方向，灯光至今还指着路。'],
    steps: [
      { kind: 'follow', marks: [[-12.6, -77.4], [-15.4, -78.2], [-18.6, -77.6]], r: 2.4, say: null },
      { ...lamps([3, 2, 1]), keeps: 'lane', say: ['Elke lamp schijnt een andere kant op. Laat ze naar elkaar wijzen, tot bij het huisje.', '每盏灯都照着别处。让它们一盏接一盏，一直照到小屋。'] },
      { kind: 'light', spots: [{ at: [-24.6, -80.9], note: 2, on: 'bl' }, { at: [-22.7, -81.6], note: 6, on: 'bl' }], order: null, r: 1.8, label: ['Aansteken', '点亮'], keeps: 'home', say: ['Nog twee lampjes bij de deur.', '门口还有两盏小灯。'] },
    ],
    again: [[{ ...lamps([3, 0, 2]), say: null }], [{ ...lamps([0, 3, 2]), say: null }]],
  },
];
