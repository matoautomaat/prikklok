// CARD CASTLE: the small paintings. Every card, thing and room has its own, drawn here and nowhere else: warm paper, a wash
// of colour, one ink line. 120 x 100, made to be read at 66 points wide: one big shape in the middle, nothing small.
//
//   pic(id, cls)   -> '<img ...>' (an unknown id gets the picture of its kind: pic('attack'), 'skill', 'spell')
//   hasPic(id)     warm(ids)   makes the browser draw them before they are needed
const INK = '#2c2b30';
const p = (d, f = 'none', w = 3, s = INK, o = '') => `<path d="${d}" fill="${f}"${w ? ` stroke="${s}" stroke-width="${w}"` : ''}${o}/>`;
const c = (x, y, r, f = 'none', w = 3, s = INK, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${w ? ` stroke="${s}" stroke-width="${w}"` : ''}${o}/>`;
const l = (d, s = INK, w = 3, o = '') => p(d, 'none', w, s, o), at = (x, y, r, s, body) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
const soft = (x, y, r, k, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${k})" opacity="${o}"/>`;
const wind = (d, w = 9, s = '#fffdf2') => l(d, INK, w + 4.500, ' opacity=".2"') + l(d, s, w);                       // a stroke through the air
const star = (x, y, r, f = '#fff3b8', n = 8, w = 2.6) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * 0.42 : r; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; } return p(d + 'Z', f, w); };

// ---- things that come back
const sword = (blade = '#eef3f1', hilt = '#c08a3a', grip = '#7c3b32') => p('M-4-6.500H42L57 0 42 6.500H-4Z', blade) + l('M2 0.500H44', '#9fb3b5', 2.200) + p('M-27-4H-10V4H-27Z', grip) + p('M-11-14.500Q-3-13-4 0-3 13-11 14.500Q-14 0-11-14.500Z', hilt) + c(-30, 0, 5, hilt);
const flame = (a = '#f2913d', b = '#ffe08a') => p('M2-34C6-20 24-14 23 6 22 21 11 29 0 29S-22 21-22 6C-22-4-17-10-12-15-11-8-8-5-5-5-8-16-6-27 2-34Z', a) + p('M1-9C3-1 12 3 11 13 10 21 5 24 0 24S-11 20-10 12C-9 5-1 1 1-9Z', b, 0);
const heart = (f = '#d9594c') => p('M0 26C-30 6-31-10-25-18-18-27-5-25 0-13 5-25 18-27 25-18 31-10 30 6 0 26Z', f) + l('M-18-9Q-16-16-9-16', '#ffd9cc', 4);
const leaf = (f = '#6fae5e') => p('M0 0C6-12 20-15 32-10 27 2 14 9 0 0Z', f, 2.6) + l('M4-1.500Q15-5 25-8', INK, 1.600);
const paw = (f = '#8a5a3c') => p('M0-3C10-3 19 7 18 15 17 23 8 22 0 22S-17 23-18 15C-19 7-10-3 0-3Z', f) + [[-20, -5, -24], [-8, -18, -8], [8, -18, 8], [20, -5, 24]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="8" transform="rotate(${r} ${x} ${y})" fill="${f}" stroke="${INK}" stroke-width="2.800"/>`).join('');
const bolt = (f = '#ffd45c') => p('M6-26-14 4H-2L-7 26 15-7H3Z', f);
const PUP = 'M-17-6-16-26-6-17Q0-19 6-17L16-26 17-6C25 6 19 22 0 22S-25 6-17-6Z';
const petal = (r, x, y, s = 1, f = '#f6a9ba') => at(x, y, r, s, p('M0 0C-9-8-8-20-2-22L0-18 2-22C8-20 9-8 0 0Z', f, 2.600));
const bloom = f => [0, 72, 144, 216, 288].map(r => petal(r, 0, 0, 1, f)).join('') + c(0, 0, 5, '#ffe08a', 2.400);
const plate = (f = '#a9b7bd') => p('M0-36Q18-27 32-29 35 14 0 38-35 14-32-29-18-27 0-36Z', f);
const helm = (f = '#9aa9b1', eye = '#ffd45c') => p('M-26 30V-2C-26-22-14-32 0-32S26-22 26-2V30L10 24H-10Z', f) + p('M-20-3H20L15 8H4L0 20-4 8H-15Z', '#2b3138') + (eye ? c(-9, 2, 3, eye, 0) + c(9, 2, 3, eye, 0) : '');

// ---- the paintings: [wash above, wash below, picture]
const A = {
  slash: ['#a9d2cf', '#5fa39f', wind('M14 76C30 24 74 8 110 26', 13) + at(56, 54, -38, 1, sword())],
  guard: ['#ecd9a4', '#c79c55', at(60, 50, 0, 1.080, plate('#aebbc0') + p('M0-36Q18-27 32-29 35 14 0 38Z', '#8b9ca4', 0) + plate() .replace(/fill="[^"]+"/, 'fill="none"') + c(0, 0, 11, '#e0b04e') + [[-22, -18], [22, -18], [0, 26]].map(q => c(...q, 3, '#e0b04e', 2)).join(''))],
  twin: ['#f0cfae', '#cf7f55', wind('M12 24Q58 34 106 82', 8) + wind('M108 24Q62 34 14 82', 8) + at(60, 55, -45, .86, sword('#eef3f1', '#4d8f86', '#2f4f55')) + at(60, 55, -135, .86, sword('#eef3f1', '#4d8f86', '#2f4f55'))],
  draw: ['#fbe7ac', '#e2a54a', soft(60, 36, 44, 'warm') + p('M26 54H88C88 78 76 90 57 90S26 78 26 54Z', '#5fa39f') + p('M88 60C104 58 104 78 84 78', 'none', 5) + p('M26 54Q57 63 88 54', '#a9d2cf') + at(58, 30, 6, 1.050, bolt())],
  flame: ['#f7c68e', '#c4502f', at(57, 46, 0, 1.520, flame()) + at(57, 60, -90, .98, sword('#fff6dc', '#c08a3a'))],
  execute: ['#cfd6dc', '#69788a', star(38, 78, 26, '#ffe08a', 7) + at(62, 48, 34, 1, p('M-5-40H5V44H-5Z', '#8a5a3c') + p('M5-34C26-42 40-30 42-10 28-14 16-12 5-6Z', '#eef3f1') + p('M-5-34C-26-42-40-30-42-10-28-14-16-12-5-6Z', '#d3dde0') + c(0, -21, 5, '#e0b04e'))],
  mirror: ['#cfe6ea', '#7fb1c4', at(46, 44, 0, 1.040, c(0, 0, 34, '#d8a548') + c(0, 0, 25, '#e6f7f8') + p('M-6 34H6L8 52H-8Z', '#d8a548') + l('M-14-6-3-17M-15 7 8-16', '#fff', 5)) + p('M54 40 84 20 78 12 112 8 104 40 97 31 66 52Z', '#e2604f')],
  offer: ['#f7d3c4', '#c96f62', soft(60, 40, 46, 'warm') + p('M20 66Q60 78 100 66 96 90 60 90T20 66Z', '#8a5a3c') + at(60, 40, 0, .96, heart()) + star(22, 30, 11, '#ffe08a', 4) + star(98, 30, 11, '#ffe08a', 4)],
  moon: ['#7d93b8', '#38476f', soft(62, 40, 48, 'pale') + p('M72 8A35 35 0 1 0 96 62 30 30 0 0 1 72 8Z', '#ffeeb6') + wind('M10 84Q58 78 112 34', 7) + c(26, 22, 2.500, '#fff', 0) + c(100, 18, 2.500, '#fff', 0)],
  counter: ['#d5e5cf', '#7fa678', at(38, 66, -48, 1.020, sword('#eef3f1', '#c08a3a')) + at(94, 76, -146, 1.020, sword('#b9c6cc', '#6d4a52', '#3b3540')) + star(63, 38, 25)],
  petals: ['#fbe3e4', '#dc93a4', wind('M12 72C24 28 66 14 82 36S62 74 50 58', 7) + at(74, 62, 12, 1.150, bloom('#f6a9ba')) + petal(-50, 34, 34, 1.050) + petal(60, 92, 20, .95, '#fbd0d6') + petal(-110, 24, 84, .9, '#fbd0d6')],
  dance: ['#e6d3ea', '#9a78ae', soft(60, 82, 50, 'pale') + [-140, -90, -40].map(r => at(60, 80, r, 1, `<g transform="translate(22 0) scale(.92)">${sword('#f4f7f4', '#d8a548', '#5a3f78')}</g>`)).join('') + p('M36 88Q60 66 84 88Z', '#d8595b')],
  silent: ['#6c7a86', '#2c3743', p('M8 60C28 52 46 22 60 16 74 22 92 52 112 60 84 72 36 72 8 60Z', '#d9b26a') + l('M60 16 40 66M60 16 80 66M60 16V69', '#8d6a34', 2.200) + l('M10 86H104', '#fffdf2', 6) + star(98, 86, 12, '#fff', 4, 0)],
  ember: ['#f5d7a5', '#b9673b', soft(60, 60, 40, 'fire') + p('M60 92C40 92 34 74 42 62 48 54 72 54 78 62 86 74 80 92 60 92Z', '#7c4a34') + l('M50 72 58 80 66 70 74 80', '#ffb648', 4) + at(60, 36, 0, .8, flame())],
  solar: ['#fde2a0', '#e58a35', star(60, 50, 47, '#f2913d', 11) + c(60, 50, 23, '#ffe08a') + p('M60 38C64 46 72 48 70 56 68 63 52 63 50 56 49 50 56 47 60 38Z', '#f2913d', 0)],
  wild: ['#f3cf97', '#a5552e', at(28, 56, -8, .86, flame('#e2703a')) + at(92, 58, 8, .8, flame('#e2703a')) + at(60, 46, 0, 1.250, flame()) + p('M4 96Q10 78 16 92 22 76 30 92 38 80 46 93 54 78 62 93 70 80 78 93 86 78 94 92 102 78 116 96Z', '#5d7a45')],
  pact: ['#efc9a4', '#93414a', p('M28 16H92V78H28Z', '#fbf0d2') + p('M20 10H100V22H20ZM20 74H100V86H20Z', '#c08a3a') + l('M40 34H80M40 44H70', '#a5977b', 3) + at(66, 60, 0, .62, flame('#d8493c'))],
  meteor: ['#8d6f94', '#3a2c4d', p('M116 2 62 34 40 74 78 66Z', '#f2913d', 0) + p('M112 6 72 40 56 66 76 58Z', '#ffe08a', 0) + c(44, 66, 23, '#6b4a48') + c(38, 60, 5, '#8f6a62', 2) + c(52, 72, 4, '#8f6a62', 2) + l('M24 74Q30 90 48 89', '#ff9a4a', 4) + l('M34 10 20 24M104 60 90 76', '#ffcf7a', 6) + c(18, 27, 5, '#6b4a48', 2.400) + c(87, 80, 5, '#6b4a48', 2.400)],
  crimson: ['#f4cbbd', '#b04a48', wind('M10 60C32 14 84 6 112 30', 8, '#ffe3da') + p('M22 86C26 50 60 22 106 22 92 34 74 66 34 90Z', '#d9594c') + l('M34 80Q58 48 88 32', '#ffc4b4', 4) + p('M10 92 28 78 36 88 18 100Z', '#5b3a3a') + at(94, 74, 0, .5, heart('#f08a78'))],
  price: ['#f0d6c0', '#a8655a', l('M60 14V86M22 30H98', INK, 6) + p('M40 86H80L74 94H46Z', '#c08a3a') + c(60, 14, 6, '#e0b04e') + l('M22 30 10 58M22 30 36 58M98 30 84 46M98 30 112 46', INK, 2.200) + p('M4 58H42Q38 74 23 74T4 58Z', '#d8a548') + p('M79 46H117Q113 62 98 62T79 46Z', '#d8a548') + at(23, 44, 0, .52, heart()) + at(98, 34, 0, .5, bolt())],
  stand: ['#d9e2ea', '#7f8fa4', p('M10 96 34 70 58 76 84 64 112 96Z', '#8d8577') + l('M50 82V8', '#6b4630', 6) + p('M53 12C70 4 82 22 108 12L98 30 108 48C84 56 70 38 53 48Z', '#c8483f') + at(76, 30, 0, .36, heart('#ffe3b8')) + c(50, 8, 5, '#e0b04e')],
  vow: ['#f6dfbe', '#b98a6a', l('M60 4V20', '#b7352f', 5) + at(60, 42, 45, 1, p('M-17-17H17V17H-17Z', '#d8493c') + l('M-17-6H17M-17 6H17M-6-17V17M6-17V17', '#8f2420', 2.400) + [[-17, -17], [17, -17], [17, 17], [-17, 17]].map(([x, y]) => c(x, y, 7.500, '#d8493c')).join('')) + p('M52 72H68L72 98H48Z', '#d8493c') + l('M56 78 54 96M64 78 66 96', '#8f2420', 2.200) + c(60, 71, 6, '#e0b04e')],
  pack: ['#f0e0b4', '#b98d4a', at(60, 54, 0, 1.420, paw()) + l('M14 30Q4 50 14 72M106 30Q116 50 106 72', '#fffdf2', 6)],
  vine: ['#dcebc2', '#79a35f', c(60, 52, 32, '#c9a66a', 0) + c(60, 52, 32, 'none', 9, '#4d7a3f') + c(60, 52, 32, 'none', 2, '#2f4f2a') + [0, 45, 90, 135, 180, 225, 270, 315].map(a => at(60 + Math.cos(a * Math.PI / 180) * 31, 52 + Math.sin(a * Math.PI / 180) * 31, a - 60, .82, leaf(a % 90 ? '#8cc56f' : '#5f9f52'))).join('') + at(60, 52, 0, .82, bloom('#fbd0d6'))],
  fang: ['#efd9c0', '#a4664a', [[8, 10], [34, 4], [60, 10]].map(([x, y]) => p(`M${x} ${y}Q${x + 26} ${y + 36} ${x + 6} ${y + 84} ${x + 6} ${y + 38} ${x} ${y}Z`, '#e2604f')).join('') + p('M74 30Q96 14 116 30 116 64 90 94 88 62 74 30Z', '#fffaf0') + p('M72 32Q94 10 118 30L113 41Q96 28 78 43Z', '#d8a548')],
  evolve: ['#cfeee2', '#4f9088', soft(60, 48, 58, 'pale') + at(60, 56, 0, 2.050, p(PUP, '#ffe9a0', 1.500, '#d8a548')) + at(60, 68, 0, 1.080, p(PUP, '#7cc0b0') + c(-7, 0, 3.200, INK, 0) + c(7, 0, 3.200, INK, 0) + l('M-4 7Q0 11 4 7', INK, 2.400)) + star(16, 24, 12, '#fff', 4, 0) + star(104, 26, 12, '#fff', 4, 0)],
  future: ['#cfd8f0', '#6474a8', c(60, 50, 40, '#fbf0d2') + [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(a => at(60, 50, a, 1, l('M0-35V-30', INK, a % 90 ? 2 : 4))).join('') + at(54, 57, -45, .72, sword('#a9c4ec', '#d8a548', '#3f4a78')) + l('M22 14A48 48 0 0 1 40 5M22 14 21 2M22 14 34 16', '#fffdf2', 4)],
  dumpling: ['#f4e6c4', '#c9955a', l('M40 22Q34 14 41 5M60 18Q54 10 61 1M80 22Q74 14 81 5', '#fffdf2', 5) + p('M10 78C10 48 34 30 60 30S110 48 110 78C96 90 24 90 10 78Z', '#fff4da') + p('M10 78C18 60 26 60 32 66 38 56 48 54 54 62 60 52 70 54 74 62 82 54 90 58 94 66 102 62 106 68 110 78 96 90 24 90 10 78Z', '#f3dcae') + c(48, 74, 3.500, INK, 0) + c(74, 74, 3.500, INK, 0) + l('M56 78Q61 83 66 78', INK, 2.600)],

  // a card nobody painted yet
  attack: ['#dfe3dc', '#8fa09a', at(56, 54, -38, 1, sword())], skill: ['#ecd9a4', '#c79c55', at(60, 50, 0, 1, plate())], spell: ['#f7d8b0', '#c4702f', at(60, 52, 0, 1.250, flame())],

  // ---- the ten old things
  heart: ['#f4c7b4', '#9c3a38', at(60, 50, 0, 1.250, heart('#c23f38')) + p('M34 26 22 4 48 18ZM86 26 98 4 72 18Z', '#e0b04e') + l('M50 48 58 58 66 46 74 58', '#ffd45c', 5)],
  phoenix: ['#fde2a0', '#d8703a', p('M26 96C30 60 44 20 96 4 104 40 82 72 40 82Z', '#e2703a') + p('M96 4C104 40 82 72 40 82 60 60 78 34 96 4Z', '#ffc45c', 0) + l('M22 98C40 66 60 38 92 10', INK, 3) + c(78, 34, 7, '#5fa39f')],
  hourglass: ['#e4dcc6', '#9b8a63', p('M36 16H84C84 38 66 44 66 50S84 62 84 84H36C36 62 54 56 54 50S36 38 36 16Z', '#e3f3f2') + p('M42 30H78C74 40 62 44 60 50 58 44 46 40 42 30ZM42 82C46 70 56 70 60 62 64 70 74 70 78 82Z', '#e6b04a', 0) + p('M28 8H92V18H28ZM28 82H92V92H28Z', '#8a5a3c')],
  pouch: ['#e6ddb8', '#8d8a4c', p('M42 30C14 50 12 92 60 92S106 50 78 30Z', '#a4703f') + p('M36 12Q60 24 84 12L76 32H44Z', '#c08a52') + l('M40 32H80', '#ffd45c', 6) + at(60, 64, 0, .72, bolt())],
  banner: ['#e2dcea', '#74618f', l('M24 12H96', '#c08a3a', 7) + p('M32 14H88V86L60 70 32 86Z', '#7a4f9c') + star(60, 42, 17, '#ffd45c', 5)],
  crown: ['#dff0f4', '#7fa9bb', p('M18 82 12 28 38 50 60 14 82 50 108 28 102 82Z', '#d7f2f7') + l('M26 34 34 72M60 26V72', '#fff', 5) + c(60, 66, 7, '#d9594c') + c(12, 26, 5, '#fff') + c(60, 12, 5, '#fff') + c(108, 26, 5, '#fff')],
  bell: ['#d9dcec', '#66709c', p('M60 12C84 12 84 44 88 60L98 74H22L32 60C36 44 36 12 60 12Z', '#d8a548') + c(60, 82, 8, '#8a5a3c') + at(60, 44, 0, .72, bolt('#fff3b8'))],
  pocket: ['#d6cdea', '#54407c', c(60, 50, 40, '#3a2c5c') + l('M60 50C60 40 76 42 74 56 70 74 40 70 40 48 42 22 84 20 90 48', '#c9a4f0', 7) + c(60, 50, 4, '#fff', 0) + c(36, 30, 3, '#fff', 0) + c(82, 72, 3, '#fff', 0)],
  coin: ['#f0e2b8', '#a8803c', soft(60, 50, 50, 'warm') + c(60, 50, 34, '#e6b04a') + c(60, 50, 26, 'none', 2.400) + p('M50 40H70V60H50Z', '#a8803c')],
  mimic: ['#ead6b8', '#8f5f3a', p('M14 44C14 20 30 10 60 10S106 20 106 44L100 52H20Z', '#a4703f') + p('M18 60H102V92H18Z', '#8a5a3c') + p('M20 50 30 62 40 50 50 62 60 50 70 62 80 50 90 62 100 50 102 72H18Z', '#fffaf0', 2.400) + c(44, 32, 7, '#fff') + c(76, 32, 7, '#fff') + c(45, 33, 3, INK, 0) + c(75, 33, 3, INK, 0)],

  // ---- the rooms on the map
  'r.fight': ['#f2dcc0', '#c88558', at(60, 56, -45, .98, sword()) + at(60, 56, -135, .98, sword())],
  'r.elite': ['#dfe3ea', '#7e8ca2', at(60, 52, 0, 1.250, helm())],
  'r.boss': ['#e9cfd2', '#8c3e4a', at(60, 60, 0, 1.180, helm('#78848f', '#ff9a4a')) + p('M34 26 30 2 46 14 60 0 74 14 90 2 86 26Z', '#e6b04a')],
  'r.fire': ['#fbe0b4', '#d07a3e', soft(60, 56, 52, 'fire') + l('M26 88 94 74M26 74 94 88', '#7c4a34', 12) + at(60, 46, 0, 1.180, flame())],
  'r.library': ['#dce9e4', '#6d9d94', p('M60 26C46 12 22 14 10 18V82C24 78 46 78 60 90Z', '#fffaf0') + p('M60 26C74 12 98 14 110 18V82C96 78 74 78 60 90Z', '#f6ead0') + l('M22 34Q36 31 48 38M22 48Q36 45 48 52M72 38Q84 31 98 34M72 52Q84 45 98 48', '#8d9a92', 3.500)],
  'r.treasure': ['#f4e2ae', '#b98a3c', p('M14 46C14 22 30 14 60 14S106 22 106 46Z', '#a4703f') + p('M14 46H106V88H14Z', '#8a5a3c') + l('M14 46H106M36 18V88M84 18V88', '#e6b04a', 6) + c(60, 52, 10, '#ffd45c')],
  'r.shop': ['#f6d9c0', '#b9604a', p('M18 40H102V92H18Z', '#c98f56') + p('M28 58H92V92H28Z', '#fbf0d2') + p('M10 40 22 12H98L110 40Q100 52 90 42 80 52 70 42 60 52 50 42 40 52 30 42 20 52 10 40Z', '#d8493c') + p('M37 12 30 42Q40 52 50 42L52 12ZM68 12 70 42Q80 52 90 42L83 12Z', '#fffaf0', 0) + c(60, 74, 9, '#e6b04a')],
  'r.smith': ['#dadfe0', '#74838a', p('M12 42H88C88 52 104 50 110 40 108 62 84 64 76 66L82 86H34L42 66C22 64 14 56 12 42Z', '#69788a') + at(62, 22, -24, .9, p('M-8 0H40V8H-8Z', '#8a5a3c') + p('M-26-10H-6V18H-26Z', '#c7d2d6'))],
  'r.event': ['#d9dcf0', '#6a6ea6', p('M30 94V44C30 20 44 8 60 8S90 20 90 44V94Z', '#8a5a3c') + p('M38 94V46C38 28 48 18 60 18S82 28 82 46V94Z', '#ffe7a6') + l('M50 44C50 34 70 34 70 45 70 54 60 54 60 64', INK, 6) + c(60, 77, 4, INK, 0)],
  'r.gate': ['#e2ecee', '#8fb0b4', p('M12 94V30H34V94ZM86 94V30H108V94Z', '#c9bca0') + p('M34 94V56C34 36 86 36 86 56V94Z', '#ffe7a6') + p('M8 30 23 8 38 30ZM82 30 97 8 112 30Z', '#5fa39f') + p('M34 46C38 26 82 26 86 46V34H34Z', '#c9bca0')],
};
Object.assign(A, { 'd.ronin': A.silent, 'd.pyro': A.solar, 'd.heart': ['#f4cbbd', '#a8453f', at(60, 50, 0, 1.180, plate('#c7d2d6')) + at(60, 50, 0, .74, heart())], 'd.beast': A.pack });

const G = { warm: '#fff2be', pale: '#ffffff', fire: '#ffb648' };
const DEFS = Object.entries(G).map(([k, v]) => `<radialGradient id="${k}"><stop offset="0" stop-color="${v}" stop-opacity=".95"/><stop offset="1" stop-color="${v}" stop-opacity="0"/></radialGradient>`).join('')
  // the hand of the painter: every edge a little off, and the paper through the paint
  + `<filter id="hand" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4.200" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".045 .06" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .96  0 0 0 0 .82  .8 .5 0 0 -.560"/><feComposite in2="d" operator="in" result="g"/><feMerge><feMergeNode in="d"/><feMergeNode in="g"/></feMerge></filter>`
  + `<filter id="wash" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".022 .035" numOctaves="4" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="34" xChannelSelector="R" yChannelSelector="G"/></filter>`;
const made = new Map();
function url(id) {
  let u = made.get(id); if (u) return u; const [a, b, body] = A[id];
  // the wash: light above, deep below, and the bare paper at the edges
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100" width="360" height="300"><defs>${DEFS}<linearGradient id="w" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M0 0H120V100H0Z" fill="#f9f0da"/><path d="M-20-20H140V120H-20Z" fill="${a}" opacity=".5"/><g filter="url(#wash)"><path d="M7 8H115V96H7Z" fill="url(#w)"/><path d="M-6 74Q40 58 70 72T130 66V112H-6Z" fill="${b}" opacity=".5"/></g><g filter="url(#hand)" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
  made.set(id, u = 'data:image/svg+xml,' + encodeURIComponent(svg)); return u;
}
export const hasPic = id => !!A[id], PICS = Object.keys(A);
export const pic = (id, cls = '') => `<img class="cc-pic ${cls}" src="${url(A[id] ? id : 'attack')}" alt="" draggable="false" decoding="async">`;
export const warm = (ids, doc = document) => ids.filter(hasPic).map(id => { const i = doc.createElement('img'); i.src = url(id); i.decode?.().catch(() => {}); return i; });
