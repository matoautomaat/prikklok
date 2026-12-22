// WOK WARS: everything flat on the glass: the menus, the counter with your
// place and time, and all the drawings. The 3D kitchen lives underneath.

import { CATALOG, SLOTS } from './profile.js';

// ==================================================================== drawings
const K = '#2B0B0E', RED = '#DE2A30', DRED = '#A3121C', GOLD = '#FFC23D', DGOLD = '#D98A16', JADE = '#2DB185', DJADE = '#12795A', CREAM = '#FFF3D9', STEEL = '#C3D3DA', DSTEEL = '#8AA0AC', BROWN = '#8A4A24', TAN = '#EDB96A';
const p = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
const c = (x, y, r, f = 'none', o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
const e = (x, y, rx, ry, f = 'none', o = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${o}/>`;
const r = (x, y, w, h, q, f = 'none', o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${o}/>`;
const hi = (d, w = 2.4) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="${w}"/>`;
const ln = (d, col = K, w = 2.8) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
const fat = (d, col, w = 4.5) => ln(d, K, w + 5) + ln(d, col, w); // a coloured line with an outline
const turn = (a, s) => `<g transform="rotate(${a} 24 24)">${s}</g>`;
const NO = 'stroke="none"';
const star = (x, y, R0, q = 0.45, n = 5, a0 = -90) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = (a0 + i * 180 / n) * Math.PI / 180, l = i % 2 ? R0 * q : R0; return (x + Math.cos(a) * l).toFixed(1) + ' ' + (y + Math.sin(a) * l).toFixed(1); }).join('L') + 'z';

const chiliArt = (dx = 0, dy = 0, s = 1, col = RED) => `<g transform="translate(${dx} ${dy}) scale(${s})">` + p('M34 14c5 11-3 27-24 30-4 .5-5-3-1-4.5 11-4 14-12 13-22C22 10 32 8 34 14z', col) + hi('M29 17c1 8-2 15-9 19') + p('M19 17c1-8 14-9 17-2-3 2-5 0-8 2.5-3-1.5-5 1-9-.5z', JADE) + fat('M27 10c0-3 2-5 5-6', JADE, 2) + '</g>';
const bao = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">` + p('M4 24C4 12 13 6 24 6s20 6 20 18c0 6-8 8-20 8S4 30 4 24z', CREAM) + ln('M24 7c-1 5-5 8-9 9M24 7c1 5 5 8 9 9M24 7v9', K, 2.2) + e(24, 7, 3.5, 2.5, CREAM) + '</g>';

const ART = {
  // ---- ingredients
  empty: () => p('M7 22h34c0 10-6 18-17 18S7 32 7 22z', 'none', 'stroke-dasharray="4 4.5" stroke-opacity=".7"') + ln('M20 14c-3-3 2-4 0-8M28 14c-3-3 2-4 0-8', K, 2.4),
  soy: () => r(17.5, 4, 13, 8, 2, RED) + p('M19 12h10v5c6 3 9 8 9 14v9a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-9c0-6 3-11 9-14z', '#5C2B1C') + r(10, 26, 28, 12, 0, CREAM) + p('M24 28c3 3 4 5 2.5 7-1.5 1.5-3.5 1.5-5 0C20 33 21 31 24 28z', RED, NO) + hi('M15 23c1-2 2-3 4-4'),
  shield: () => p('M5 32C6 19 14 13 24 13s18 6 19 19z', STEEL) + r(3, 31, 42, 8, 4, DSTEEL) + r(20, 9, 8, 5, 1, DSTEEL) + c(24, 7, 4.5, RED) + hi('M11 27c1-5 4-8 8-9.5', 3),
  chili: () => chiliArt(1, 0),
  bounce: () => fat('M14 28h20l-20 6h20l-20 6h20', STEEL, 2.6) + r(9, 41, 30, 4.5, 2, RED) + bao(4.5, -2.5, 0.81),
  rice: () => p('M24 5c5 0 20 21 18 30-1 6-7 8-18 8S7 41 6 35C4 26 19 5 24 5z', '#FFFDF5') + p('M16 29h16v14c-5 .8-11 .8-16 0z', '#1F4A41') + ln('M21 14l1.5 2M28 18l-1 2.2M18 22l2 1M31 25l-1.5 1.5', '#C9B690', 2.2),
  whirl: () => turn(40, fat('M24 27v17', RED, 4) + p('M24 28C10 24 12 3 24 3s14 21 0 25z', 'none') + p('M24 28c-7-5-6-25 0-25s7 20 0 25z', 'none') + ln('M24 3v25')) + ln('M5 20c0-6 3-10 7-13M43 28c0 6-3 10-7 13', JADE, 3.2),
  dash: () => turn(45, p('M18 36c-3 4-1 8 0 10 2-3 4-3 6-1 2-2 4-2 6 1 1-2 3-6 0-10z', GOLD) + p('M16 34V16c0-4 4-8 8-12 4 4 8 8 8 12v18z', RED) + p('M16 17c1-5 4-9 8-13 4 4 7 8 8 13z', GOLD) + r(16, 24, 16, 5, 0, CREAM) + hi('M20 32v-1')),
  cookie: () => p('M19 24h10l3 19-8 2-8-2z', '#fff') + ln('M20 34h8M20 39h8', RED, 2) + p('M24 6c14 0 22 10 21 22-1 8-9 10-13 4l-8-11-8 11c-4 6-12 4-13-4C2 16 10 6 24 6z', TAN) + ln('M24 21c-2-4-2-7 0-10', K, 2.4) + hi('M9 22c1-5 4-8 8-10', 3),

  // ---- the six zones
  z0: () => r(11, 5, 26, 8, 2.5, RED) + p('M12 13h24c4 4 5 7 5 11v15a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V24c0-4 1-7 5-11z', '#CDEBE4') + p('M7 27c6-3 11 3 17 0s11-3 17 0v12a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5z', GOLD) + c(16, 35, 2, K, NO) + c(25, 37, 2, K, NO) + c(33, 34, 2, K, NO),
  z1: () => r(3, 28, 42, 15, 7.5, '#5A5560') + c(11, 35.5, 3.5, GOLD) + c(24, 35.5, 3.5, GOLD) + c(37, 35.5, 3.5, GOLD) + e(24, 25, 15, 4, CREAM) + p('M14 23c0-6 4-10 10-10s10 4 10 10c-4 3-16 3-20 0z', JADE) + ln('M20 9c-2-2 2-3 0-6M28 9c-2-2 2-3 0-6', K, 2.2),
  z2: () => r(5, 31, 38, 12, 3, TAN) + r(7, 19, 34, 12, 3, TAN) + p('M8 19c1-6 8-9 16-9s15 3 16 9z', '#F7D79B') + ln('M13 31v12M21 31v12M29 31v12M36 31v12M15 19v12M24 19v12M33 19v12', BROWN, 2.2) + c(24, 8, 2.8, RED),
  z3: () => p('M3 27c5-6 9-6 14 0s9 6 14 0 9-6 14 0v13a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z', '#B5401F') + ln('M9 37c4-4 7-4 10 0s7 4 10 0 6-3 9-1', '#F58A4A', 2.8) + p('M24 3c5 6 7 9 5 13-2 4-8 4-10 0-2-4 0-7 5-13z', '#E0632F'),
  z4: () => p('M24 4l18 9v21l-18 10L6 34V13z', '#A9E1F5') + p('M6 13l18 9 18-9-18-9z', '#E4F8FF') + ln('M24 22v22') + hi('M11 21v9', 3) + ln('M31 29l5 5M36 28l-5 7', '#fff', 2.4),
  z5: () => r(9, 20, 7, 24, 1, RED) + r(32, 20, 7, 24, 1, RED) + p('M16 28h16v16H16z', '#4A1015') + p('M2 21c6-1 9-4 11-9h22c2 5 5 8 11 9-1 3-3 4-6 4H8c-3 0-5-1-6-4z', JADE) + p('M16 12c1-3 3-5 8-8 5 3 7 5 8 8z', GOLD) + c(24, 31, 0, K),

  // ---- buttons
  coin: () => c(24, 24, 20, GOLD) + c(24, 24, 14.5, '#FFDB79', 'stroke-width="2" stroke="#B66E0E"') + r(18, 18, 12, 12, 1.5, '#8E4A08') + hi('M9.5 20c1-4 4-7.5 8-9'),
  pause: () => r(11, 9, 9, 30, 3, CREAM) + r(28, 9, 9, 30, 3, CREAM),
  play: () => p('M14 7c0-2 2-3 4-2l21 16c2 2 2 4 0 6L18 43c-2 1-4 0-4-2z', CREAM),
  back: () => p('M22 7c2-2 5 0 5 3v7h11c4 0 6 2 6 6v3c0 4-2 6-6 6H27v7c0 3-3 5-5 3L5 27c-2-2-2-4 0-6z', CREAM),
  gear: () => p(gearPath(), DSTEEL) + c(24, 24, 7, CREAM),
  question: () => fat('M16 17c0-6 4-9 8.5-9 5 0 8.5 3 8.5 8 0 6-8.5 7-8.5 14', CREAM, 5) + c(24.5, 40, 4, CREAM),
  hanger: () => fat('M24 19v-3c5-1 6-9 0-9-3 0-5 2-5 4', STEEL, 2.6) + p('M24 18l19 13c3 2 2 6-2 6H7c-4 0-5-4-2-6z', TAN) + p('M24 25l-10 7h20z', K, 'stroke-width="1.5"'),
  clock: () => r(19, 2, 10, 6, 2, RED) + c(24, 27, 18, CREAM) + ln('M24 27V16', K, 3.6) + ln('M24 27l7 5', RED, 3.6) + ln('M37 10l4 4', K, 3.6),
  calendar: () => r(5, 9, 38, 35, 5, CREAM) + p('M5 14a5 5 0 0 1 5-5h28a5 5 0 0 1 5 5v7H5z', RED) + fat('M15 5v7M33 5v7', GOLD, 1.8) + p('M14 28h20c0 7-4 11-10 11s-10-4-10-11z', JADE) ,
  people: () => mini(15, 0.86, JADE) + mini(33, 1, RED),
  hat: () => p('M13 28C5 26 4 14 13 13c2-9 20-9 22 0 9 1 8 13 0 15v12H13z', '#fff') + r(13, 34, 22, 8, 2, RED) + ln('M20 28v-5M28 28v-5', '#CDBFA6', 2.2),
  copy: () => r(15, 5, 26, 30, 4, STEEL) + r(7, 13, 26, 30, 4, CREAM) + ln('M13 22h14M13 29h14M13 36h8', K, 2.6),
  check: () => fat('M9 25l10 11 20-24', JADE, 6),
  tick: () => fat('M9 25l10 11 20-24', '#fff', 6),
  lock: () => fat('M15 22v-6c0-12 18-12 18 0v6', STEEL, 3) + r(9, 21, 30, 23, 5, GOLD) + c(24, 31, 3.2, K, NO) + ln('M24 31v6', K, 3.6),
  star: () => p(star(24, 25, 21, 0.5), GOLD) + hi('M16 21l5-1'),
  crown: () => p('M6 14l9 9 9-15 9 15 9-9-3 26H9z', GOLD) + c(24, 32, 3.6, RED) + c(14.5, 32, 2.4, JADE) + c(33.5, 32, 2.4, JADE),
  jump: () => p('M24 3l12 13h-7v7H19v-7h-7z', GOLD) + p('M12 28h11c1 5 5 6 11 7 5 1 8 3 8 7v2H12c-2-5-2-11 0-16z', CREAM) + p('M10 40h32v4.5H10z', RED) + ln('M26 32l3-3M30 34.5l3-3', K, 2.2),
  slide: () => c(33, 12, 7, '#F6C79C') + p('M26 9c-2-6 10-9 13-3l3 5z', '#fff') + p('M29 18c-6 0-8 4-10 9L5 33c-3 2-1 6 2 5.5L23 36l7-6 6 1c5-1 5-12-7-13z', RED) + ln('M4 44h27M36 44h8', K, 3),
  sprint: () => p('M22 9h9c1 6 4 8 9 10 5 2 6 5 6 9v4H22c-3-7-3-15 0-23z', CREAM) + p('M20 30h26v5.5H20z', RED) + ln('M3 13h12M7 22h8M2 31h12', K, 3.6) + ln('M35 20l-3 4M40 22.5l-3 4', K, 2.2),
  emote: () => c(24, 24, 19, GOLD) + p('M13 26h22c0 8-5 12-11 12s-11-4-11-12z', '#7A1018') + p('M17 34c4-3 10-3 14 0-2 3-4 4-7 4s-5-1-7-4z', '#FF8A8A', NO) + ln('M12 19c1-3 5-3 6 0M30 19c1-3 5-3 6 0', K, 3),
  door: () => r(9, 4, 30, 40, 3, BROWN) + r(14, 9, 20, 13, 2, '#C9793F') + r(14, 27, 20, 12, 2, '#C9793F') + c(33, 24.5, 2.2, GOLD, 'stroke-width="2"') + p('M20 14h8v3h-8z', CREAM, NO),
  exit: () => p('M6 5h20a3 3 0 0 1 3 3v32a3 3 0 0 1-3 3H6z', BROWN) + p('M31 14l13 10-13 10v-6H18v-8h13z', CREAM),
  plus: () => fat('M24 9v30M9 24h30', CREAM, 5.5),
  minus: () => fat('M10 24h28', CREAM, 5.5),
  x: () => fat('M12 12l24 24M36 12L12 36', CREAM, 5.5),
  left: () => p('M33 6c2 1 2 3 2 5v26c0 3-3 4-5 3L10 27c-2-2-2-4 0-6L29 7c1-1 3-2 4-1z', CREAM),
  right: () => `<g transform="translate(48 0) scale(-1 1)">${p('M33 6c2 1 2 3 2 5v26c0 3-3 4-5 3L10 27c-2-2-2-4 0-6L29 7c1-1 3-2 4-1z', CREAM)}</g>`,
  ghost: () => p('M8 42V22C8 11 15 5 24 5s16 6 16 17v20l-5.5-4-5 5-5.5-5-5.5 5-5-5z', '#E9F7F4') + c(18, 21, 2.8, K, NO) + c(30, 21, 2.8, K, NO) + e(24, 29, 3, 3.6, K, NO),
  again: () => fat('M38 17A16 16 0 1 0 40 28', CREAM, 4.5) + p('M42 6v14H28z', CREAM),
  flag: () => fat('M11 5v39', TAN, 2.4) + p('M12 7c10-5 16 5 28 0v20c-12 5-18-5-28 0z', RED) + p('M19 12h7v7h-7zM30 14h6v6h-6z', CREAM, NO),
  eye: () => p('M3 24C9 14 16 10 24 10s15 4 21 14c-6 10-13 14-21 14S9 34 3 24z', '#fff') + c(24, 24, 8.5, JADE) + c(24, 24, 3.6, K, NO) + hi('M20 20l1-1'),
  sound: () => p('M5 18h8L25 8v32L13 30H5z', CREAM) + fat('M31 18c3 3 3 9 0 12M36.5 12c7 6 7 18 0 24', GOLD, 2),
  note: () => p('M17 9l24-5v27', 'none') + p('M17 9l24-5v8l-24 5z', RED) + ln('M17 13v23M41 9v22', K, 3.4) + e(12, 37, 7, 5.5, RED) + e(36, 32, 7, 5.5, RED),
  camera: () => c(24, 24, 9, CREAM) + c(24, 24, 3, K, NO) + p('M24 2l6 7H18zM24 46l6-7H18zM2 24l7-6v12zM46 24l-7-6v12z', GOLD),
  picture: () => r(4, 8, 40, 32, 5, '#9ADCF2') + p('M5 34l11-13 9 10 6-6 12 11v1a4 4 0 0 1-4 3H9a4 4 0 0 1-4-4z', JADE) + c(34, 17, 4, GOLD),
  shake: () => turn(-12, r(12, 9, 24, 30, 4, CREAM)) + ln('M6 14l-3 5 4 4-3 5M42 20l3 5-4 4 3 5', RED, 3.2),
  flip: () => p('M17 4l11 12h-7v13h-8V16H6z', CREAM) + p('M31 44l11-12h-7V19h-8v13h-7z', GOLD),
  globe: () => e(24, 34, 19, 9, TAN) + p('M8 31c0-14 7-22 16-22s16 8 16 22c-8 6-24 6-32 0z', CREAM),

  // ---- hats
  'hat:none': () => c(24, 24, 17, '#F6C79C') + p('M7 24C6 10 16 5 25 6c10 0 17 8 16 18-4-1-7-4-8-8-6 6-18 5-22 4-2 1-3 2-4 4z', '#4A2C22') + c(18, 28, 2.2, K, NO) + c(30, 28, 2.2, K, NO) + ln('M20 35c2 2 6 2 8 0', K, 2.4),
  'hat:toque': () => ART.hat(),
  'hat:bamboo': () => p('M24 7L45 33c-7 7-35 7-42 0z', TAN) + ln('M24 8L14 36M24 8l10 28M24 8v30M13 21c7 4 15 4 22 0', BROWN, 2) + ln('M15 38c2 6 16 6 18 0', RED, 2.8),
  'hat:flower': () => p('M24 40C10 40 4 32 4 24c5 0 8 1 11 4-2-7-1-12 2-17 3 2 5 5 7 9 2-4 4-7 7-9 3 5 4 10 2 17 3-3 6-4 11-4 0 8-6 16-20 16z', '#FF9DBE') + p('M24 40c-7-5-9-11-9-12M24 40c7-5 9-11 9-12M24 40c-3-7-3-14 0-20 3 6 3 13 0 20z', '#FFD3E0') + c(24, 41, 3, GOLD),
  'hat:beanie': () => c(24, 8, 5.5, CREAM) + p('M7 34C6 20 13 12 24 12s18 8 17 22z', '#3F7BEA') + p('M9 24c8 4 22 4 30 0', 'none', `stroke="${CREAM}" stroke-width="3.5"`) + r(5, 31, 38, 11, 5, CREAM) + ln('M14 32v9M21 32v9M28 32v9M35 32v9', '#C9B690', 2),
  'hat:party': () => p('M24 8l14 34c-7 4-21 4-28 0z', '#8E5CE0') + ln('M20 19l9 4M16 28l17 6', GOLD, 4) + p(star(24, 8, 7, 0.5), GOLD),
  'hat:steamer': () => r(6, 26, 36, 15, 3, TAN) + p('M7 26c1-8 8-12 17-12s16 4 17 12z', '#F7D79B') + ln('M15 26v15M24 26v15M33 26v15', BROWN, 2.2) + r(6, 31, 36, 4, 0, BROWN, NO) + c(24, 12, 3.2, RED) + ln('M14 9c-2-2 2-3 0-6M34 9c-2-2 2-3 0-6', K, 2.2),
  'hat:wok': () => fat('M39 30l8-4', BROWN, 3) + p('M4 31C5 17 13 9 24 9s19 8 20 22c-9 5-31 5-40 0z', '#4D4653') + hi('M11 25c1-6 4-9 8-11', 3) + p('M3 30c10 6 32 6 42 0v4c-10 6-32 6-42 0z', '#6D6575') + r(20, 6, 8, 4, 1, '#6D6575'),
  'hat:panda': () => c(11, 13, 7, K) + c(37, 13, 7, K) + p('M5 30C5 17 13 10 24 10s19 7 19 20-8 13-19 13S5 43 5 30z', '#fff') + e(16, 27, 5, 6, K, 'transform="rotate(20 16 27)" stroke="none"') + e(32, 27, 5, 6, K, 'transform="rotate(-20 32 27)" stroke="none"') + c(17, 26, 1.8, '#fff', NO) + c(31, 26, 1.8, '#fff', NO) + e(24, 34, 3, 2, K, NO),
  'hat:crown': () => ART.crown(),
  'hat:dragon': () => ln('M14 14C9 11 8 7 9 3M34 14c5-3 6-7 5-11', K, 7) + ln('M14 14C9 11 8 7 9 3M34 14c5-3 6-7 5-11', GOLD, 3) + p('M6 27c-3-3-4-7-3-10 4 0 6 1 8 3 3-5 7-8 13-8s10 3 13 8c2-2 4-3 8-3 1 3 0 7-3 10 1 10-6 17-18 17S5 37 6 27z', JADE) + e(24, 35, 11, 7, '#8CE0BC') + c(16, 24, 4, '#fff') + c(32, 24, 4, '#fff') + c(17, 24, 1.6, K, NO) + c(31, 24, 1.6, K, NO) + c(20, 34, 1.6, K, NO) + c(28, 34, 1.6, K, NO) + p('M20 14l4-6 4 6-4 4z', RED),

  // ---- backs
  'back:none': () => ART.nothing(), 'trail:none': () => ART.nothing(),
  nothing: () => c(24, 24, 17, 'none', 'stroke-width="4" stroke-opacity=".45"') + ln('M12.5 12.5l23 23', K, 4).replace('/>', ' stroke-opacity=".45"/>'),
  'back:basket': () => ln('M10 20C10 2 38 2 38 20', K, 7) + ln('M10 20C10 2 38 2 38 20', BROWN, 2.6) + p('M7 18h34l-4 25H11z', TAN) + ln('M9 26h30M10.5 34h27M17 18l2 25M24 18v25M31 18l-2 25', BROWN, 2) + r(5, 15, 38, 6, 3, '#F7D79B'),
  'back:noodle': () => fat('M22 14L36 2M27 14L42 5', BROWN, 1.8) + p('M13 16c-2-8 6-9 8-5 3-5 11-3 9 5z', GOLD) + p('M6 15h36l-5 29H11z', '#fff') + p('M8 25l3 19h26l3-19c-10 6-22 6-32 0z', RED) + ln('M6 15h36', K, 3),
  'back:cookie': () => ART.cookie(),
  'back:wok': () => ln('M3 24h42', K, 9) + ln('M4 24h40', BROWN, 4) + c(24, 24, 17, '#4D4653') + c(24, 24, 11.5, '#6D6575') + hi('M12 19c1-3 4-6 7-7', 3),
  'back:koi': () => p('M16 32c0 5 2 8 6 10 3-3 4-6 4-10z', '#FF7A2E') + p('M3 25C7 13 20 9 31 17l12-9c3 6 2 12-2 17 4 5 5 11 2 17l-12-9C20 41 7 37 3 25z', '#FFF6E6') + p('M13 14c6-3 13-2 18 3-1 7-15 8-18-3zM31 33c1-6 5-8 10-8 4 5 5 11 2 17z', '#FF7A2E', 'stroke-width="2.2"') + c(10, 23, 2.4, K, NO) + ln('M18 20c3 3 3 7 0 10', K, 2.2),

  // ---- trails
  'trail:flour': () => c(14, 30, 9, '#fff') + c(33, 31, 10, '#fff') + c(24, 21, 11, '#fff') + p('M12 27h26v11H12z', '#fff', NO) + ln('M8 38c4 3 28 4 32 1', K) + ln('M20 21c1-3 5-4 7-2M12 30c0-2 2-3 4-3', '#CDBFA6', 2.2),
  'trail:steam': () => ['M13 42c-7-9 7-13 0-22-3-5-1-9 1-12', 'M25 44c-7-9 7-14 0-24-3-5-1-10 1-14', 'M37 42c-7-9 7-13 0-22-3-5-1-9 1-12'].map(d => fat(d, '#E9F7F4', 3)).join(''),
  'trail:petals': () => p('M8 30C6 20 12 14 20 14c1 9-3 15-12 16z', '#FF9DBE') + p('M27 23c1-9 8-13 17-11 0 9-7 14-17 11z', '#FFC4D8') + p('M21 41c1-8 7-11 15-9 0 8-6 12-15 9z', '#FF9DBE') + ln('M10 28c2-5 5-8 8-11M30 21c3-3 7-6 11-7M24 39c3-3 6-4 9-5', '#D45C88', 2),
  'trail:stars': () => p(star(28, 21, 17, 0.42, 8), '#B3622A') + c(28, 21, 4, TAN, 'stroke-width="2"') + p(star(10, 38, 8, 0.42, 8), TAN),
  'trail:sparks': () => p('M25 3c3 8 14 13 14 25 0 10-7 16-15 16S9 38 9 29c0-6 3-9 5-13 2 3 3 4 5 5 0-7 2-13 6-18z', '#FF7A2E') + p('M24 23c2 5 7 7 7 13 0 5-3 8-7 8s-7-3-7-8c0-5 5-7 7-13z', GOLD) + p(star(41, 10, 5.5, 0.4, 4), GOLD, 'stroke-width="2"'),
  'trail:rainbow': () => ln('M5 40C5 14 43 14 43 40', K, 18).replace(/M5 40C5 14 43 14 43 40/, 'M10 40C10 16 38 16 38 40') + ln('M5 40C5 8 43 8 43 40', RED, 5) + ln('M9.5 40C9.5 14 38.5 14 38.5 40', GOLD, 5) + ln('M14 40C14 20 34 20 34 40', JADE, 5) + ln('M18.5 40C18.5 26 29.5 26 29.5 40', '#4C8DF0', 5) + ln('M2 40C2 4 46 4 46 40M21.5 40c0-9 5-9 5 0', K, 2.6),

  // ---- heads
  'head:chef': () => c(24, 27, 17, '#F6C79C') + p('M7 27C6 12 15 8 24 8s18 4 17 19c-5-2-8-5-9-9-6 4-16 5-21 3-2 1-3 3-4 6z', '#4A2C22') + c(17, 29, 2.3, K, NO) + c(31, 29, 2.3, K, NO) + ln('M19 36c3 3 7 3 10 0', K, 2.6),
  'head:bao': () => p('M4 30C4 15 13 7 24 7s20 8 20 23c0 9-8 13-20 13S4 39 4 30z', CREAM) + ln('M24 8c-1 5-5 8-9 9M24 8c1 5 5 8 9 9', K, 2.2) + e(24, 8, 4, 3, CREAM) + c(16, 29, 2.5, K, NO) + c(32, 29, 2.5, K, NO) + ln('M20 34c2 2.5 6 2.5 8 0', K, 2.6) + e(11, 33, 3, 2, '#FFB3A8', NO) + e(37, 33, 3, 2, '#FFB3A8', NO),

  // ---- dances: a stick of a chef
  'dance:dance1': () => cook('M17 26L6 20M31 26l10 6', 'M20 36l-6 8M28 36l3 8'),
  'dance:dance2': () => cook('M17 26c-8 0-5 8-11 8M31 26c8 0 5-8 11-8', 'M20 36c-6 2 1 6-6 8M28 36c6 2-1 6 6 8'),
  'dance:cheer': () => cook('M17 26L8 12M31 26l9-14', 'M20 36l-3 8M28 36l3 8'),
  'dance:wave': () => cook('M17 26l-7 8M31 26l9-13', 'M20 36l-2 8M28 36l2 8') + ln('M44 8l2-3M46 14l2-1', K, 2.4),
  'dance:laugh': () => ART.emote(),
};
function gearPath() {
  let d = '';
  for (let i = 0; i < 8; i++) for (const [da, l] of [[-0.2, 15.5], [-0.14, 21], [0.14, 21], [0.2, 15.5]]) { const a = i * Math.PI / 4 + da; d += (d ? 'L' : 'M') + (24 + Math.cos(a) * l).toFixed(1) + ' ' + (24 + Math.sin(a) * l).toFixed(1); }
  return d + 'z';
}
function mini(x, s, col) { return `<g transform="translate(${x - 24 * s} ${44 - 44 * s}) scale(${s})">` + p('M10 44c0-10 5-15 14-15s14 5 14 15z', col) + c(24, 22, 9, '#F6C79C') + p('M15 17c-6-2-5-10 2-9 2-6 12-6 14 0 7-1 8 7 2 9z', '#fff') + '</g>'; }
function cook(arms, legs) { return fat(legs, '#3A2A33', 3) + fat(arms, CREAM, 3) + p('M17 24h14l1 13H16z', RED) + c(24, 17, 6.5, '#F6C79C') + p('M18 13c-4-1-4-7 1-7 2-4 8-4 10 0 5 0 5 6 1 7z', '#fff'); }
const jacket = o => p('M15 8l9 4 9-4 11 9-6 9-4-3v21H14V23l-4 3-6-9z', o.jacket) + p('M17 22h14v22H17z', o.apron, 'stroke-width="2.2"') + ln('M19 9l5 13 5-13', K, 2.4) + p('M18 38h12v6H18z', o.pants, 'stroke-width="2.2"');
const scarfArt = col => p('M29 24l9 17-8 3-8-18z', col) + p('M7 15c9 5 25 5 34 0 4 5 2 11-3 13-8 3-20 3-28 0-5-2-7-8-3-13z', col) + hi('M12 22c5 2 10 2.5 15 2');

// An icon by name: 'coin', 'chili', 'hat:wok' …
export function icon(name, cls = '') {
  const a = ART[name];
  return `<svg class="wk-i ${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g fill="none" stroke="${K}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">${a ? a() : ''}</g></svg>`;
}
const wrapArt = s => icon('').replace('></g>', '>' + s + '</g>');
export const itemIcon = i => (i.slot === 'outfit' ? wrapArt(jacket(i)) : i.slot === 'scarf' ? wrapArt(scarfArt(i.color)) : icon(i.key));
const peppers = n => wrapArt(n === 1 ? chiliArt(1, 0) : n === 2 ? chiliArt(-3, 7, 0.82) + chiliArt(13, 2, 0.82) : chiliArt(-3, 15, 0.64) + chiliArt(18, 14, 0.64) + chiliArt(7, 0, 0.7));

const W1 = 'M0 6L32 0l7 54L52 14l22-2 9 42L95 2l31 6-24 92-31-2-11-38-14 41-29-2z', K1 = 'M0 4L31 0v36L56 0l37 5-34 41 36 52-39 3-23-37-3 5v32H2z';
const A1 = 'M34 3l38-3 34 98-32 3-6-19-31 2-6 18-31-2zM44 58l18-1-9-29z', R1 = 'M0 4l52-4c32 0 42 17 39 35-2 14-11 22-22 26l27 37-36 3-21-34-9 1v33H2zM30 24v21l19-1c12-1 12-21 0-21z', S1 = 'M84 10l-7 27C60 27 35 22 33 31c-1 9 56 6 55 38-1 30-49 38-88 21l9-29c18 13 45 17 46 8 0-9-56-7-54-37C4 0 52-8 84 10z';
export function logo() {
  const top = `<path d="${W1}" transform="translate(6 12) rotate(-3)"/><path d="${K1}" transform="translate(246 2) rotate(4)"/>`;
  const low = [[W1, 0], [A1, 126], [R1, 236], [S1, 336]].map(([d, x]) => `<path fill-rule="evenodd" d="${d}" transform="translate(${x} 0)"/>`).join('');
  const lay = (s, tr, fill, st, w) => `<g transform="${tr}" fill="${fill}" stroke="${st}" stroke-width="${w}" stroke-linejoin="round">${s}</g>`;
  const wok = `<g transform="translate(187 62)"><path d="M-66-7h14v16h-14c-9 0-9-16 0-16zM66-7H52V9h14c9 0 9-16 0-16z" fill="#8A4A24"/><circle r="54" fill="#3C3440"/><circle r="44" fill="#5B5162"/><path d="M-30-30a42 42 0 0 1 24-12" fill="none" stroke="#A99DB2" stroke-width="7" stroke-linecap="round"/></g>`;
  const fire = `<g transform="translate(187 62)" stroke-linejoin="round"><path d="M2-82c5 20 36 32 36 66 0 26-16 42-38 42s-38-15-38-40c0-14 8-22 12-33 5 6 8 9 13 11-1-18 4-33 15-46z" fill="#F0441F" stroke="#2B0B0E" stroke-width="7"/><path d="M1-42c4 15 22 20 22 40 0 15-9 23-23 23S-22 12-22-2c0-9 5-13 8-20 3 4 5 5 8 6 0-10 2-18 7-26z" fill="#FFC23D"/><path d="M1-14c2 8 10 11 10 20 0 8-4 12-11 12S-10 13-10 6s8-11 11-20z" fill="#FFF3D9"/></g>`;
  return `<svg class="wk-logo-svg" viewBox="0 -14 452 280" role="img" aria-label="WOK WARS"><defs><linearGradient id="wkg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".5" stop-color="#FFC93F"/><stop offset="1" stop-color="#F08A1C"/></linearGradient><linearGradient id="wkr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF5A48"/><stop offset=".55" stop-color="#DE2A30"/><stop offset="1" stop-color="#A3121C"/></linearGradient></defs>`
    + `<g stroke-linecap="round" fill="none"><path d="M20 236L424 26M52 250L436 62" stroke="${K}" stroke-width="21"/><path d="M20 236L424 26M52 250L436 62" stroke="#E9A94E" stroke-width="10"/><path d="M20 236l70-36M52 250l68-33" stroke="#DE2A30" stroke-width="10"/></g>`
    + `<g transform="translate(34 22) rotate(-2 187 60)">${lay(top, 'translate(0 7)', K, K, 26)}<g stroke="${K}" stroke-width="22" stroke-linejoin="round">${wok}</g>${lay(top, 'translate(0 9)', '#9A4A08', '#9A4A08', 8)}${wok}${lay(top, '', 'url(#wkg)', '#FFF3D9', 3)}${fire}</g>`
    + `<g transform="translate(24 140) rotate(-3 200 50) scale(.93)">${lay(low, 'translate(0 7)', K, K, 27)}${lay(low, 'translate(0 9)', '#5E0A12', '#5E0A12', 12)}${lay(low, '', 'url(#wkr)', '#FFF3D9', 9)}${lay(low, '', 'url(#wkr)', 'none', 0)}</g></svg>`;
}

// ==================================================================== small tools
const kids = (n, l) => { for (const k of l.flat(4)) if (k != null && k !== false) n.append(k.nodeType ? k : String(k)); return n; };
function h(tag, a, ...l) {
  const [name, ...cls] = tag.split('.'), n = document.createElement(name || 'div');
  if (cls.length) n.className = cls.join(' ');
  for (const [k, v] of Object.entries(a || {})) {
    if (v == null || v === false) continue;
    if (k === 'html') n.innerHTML = v; // our own drawings only, never a name
    else if (k === 'class') n.className += ' ' + v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'css') n.style.cssText = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  return kids(n, l);
}
const ico = (name, cls = '') => h('span.wk-ico', { html: icon(name), class: cls });
const raw = (html, cls = '') => h('span.wk-ico', { html, class: cls });
const FOCUS = 'button:not([disabled]),input:not([disabled]),[tabindex="0"]';

// What the keys are called here. The keys themselves go by their place.
function keyNames(t, map) {
  const az = !map && (t.lang === 'nl' || t.lang === 'fr'), g = (c, d) => (map?.get(c) || d).toUpperCase();
  return {
    move: [g('KeyW', az ? 'Z' : 'W'), g('KeyA', az ? 'Q' : 'A'), g('KeyS', 'S'), g('KeyD', 'D')],
    sprint: [t('key.shift')], jump: [t('key.space')], slide: [g('KeyC', 'C')], use: [g('KeyE', 'E')], emote: [g('KeyQ', az ? 'A' : 'Q'), g('KeyR', 'R')],
  };
}

export function createUI(root, { t, profile, on = {} }) {
  root.classList.add('wok');
  root.lang = { nl: 'nl-BE', zh: 'zh-Hans', hu: 'hu', fr: 'fr-BE' }[t.lang] || 'nl-BE';
  const coarse = matchMedia('(pointer: coarse)').matches;
  root.classList.toggle('is-touch', coarse);
  const touch = () => root.classList.contains('is-touch');
  const call = (k, ...a) => (typeof on[k] === 'function' ? (on[k](...a), true) : false);
  let keys = keyNames(t, null);
  try { navigator.keyboard?.getLayoutMap?.().then(m => { keys = keyNames(t, m); }).catch(() => {}); } catch { /* not here */ }
  const caps = l => h('span.wk-keys', null, l.map(k => h('kbd', { class: k.length > 1 ? 'is-long' : '' }, k)));
  // a sentence with keys in it
  const rich = (key, vars = {}) => t(key).split(/(\{\w+\})/).map(s => { const m = s.match(/^\{(\w+)\}$/); return m ? vars[m[1]] ?? '' : s; });

  const hudL = h('div.wk-hud', { hidden: true }), popL = h('div.wk-pop', { 'aria-live': 'polite' }), scrL = h('div.wk-screens');
  root.append(hudL, popL, scrL);

  // ------------------------------------------------------------ screens, one on top of the other
  const stack = []; // { name, el, esc, last }
  let openedAt = 0;
  const top = () => stack[stack.length - 1];
  const inert = () => { stack.forEach((s, i) => { s.el.inert = i < stack.length - 1; s.el.classList.toggle('is-under', i < stack.length - 1); }); root.dataset.screen = top()?.name || ''; };
  function put(name, el, { esc = null, over = false, focus = null } = {}) {
    const same = !over && stack[0]?.name === name, old = same ? stack[0].el : null; // a refresh keeps the place, and what lies on top
    const key = same && old.contains(document.activeElement) && document.activeElement.dataset.k, sc = same && old.querySelector('.wk-scroll')?.scrollTop;
    const s = { name, el, esc, last: over ? document.activeElement : null };
    el.classList.add('wk-screen', 'wk-s-' + name);
    el.setAttribute('role', over ? 'dialog' : 'region');
    if (over) el.setAttribute('aria-modal', 'true');
    if (same) { el.classList.add('is-same'); old.replaceWith(el); stack[0] = s; }
    else { if (!over) while (stack.length) stack.pop().el.remove(); scrL.append(el); stack.push(s); openedAt = performance.now(); }
    inert();
    const f = same ? key && el.querySelector(`[data-k="${key}"]`) : focus || el.querySelector('[data-first]');
    if (f) f.focus({ preventScroll: true, focusVisible: usedKeys });
    if (sc) el.querySelector('.wk-scroll').scrollTop = sc;
    return s;
  }
  function pull(s) {
    const i = stack.indexOf(s);
    if (i < 0) return;
    stack.splice(i, 1); s.el.remove(); inert();
    if (s.last?.isConnected) s.last.focus({ preventScroll: true });
  }
  function clear() { while (stack.length) stack.pop().el.remove(); inert(); }

  let usedKeys = false;
  const onPtr = () => { usedKeys = false; };
  function onKey(e) {
    const s = top();
    if (!s) return;
    usedKeys = true;
    if (e.defaultPrevented || e.timeStamp <= openedAt) return;
    if (e.key === 'Escape') { e.preventDefault(); if (s.esc) s.esc(); return; }
    const typing = e.target?.tagName === 'INPUT';
    if (e.key === 'Tab') { // stays inside the top screen
      const l = [...s.el.querySelectorAll(FOCUS)].filter(x => x.offsetParent), i = l.indexOf(document.activeElement);
      if (!l.length) return;
      if (i < 0 || (e.shiftKey ? i === 0 : i === l.length - 1)) { e.preventDefault(); l[i < 0 ? 0 : e.shiftKey ? l.length - 1 : 0].focus(); }
      return;
    }
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!d || (typing && d[0])) return;
    e.preventDefault();
    const a = document.activeElement, l = [...s.el.querySelectorAll(FOCUS)].filter(x => x.offsetParent && x !== a);
    if (!s.el.contains(a)) { (s.el.querySelector('[data-first]') || l[0])?.focus(); return; }
    const A = a.getBoundingClientRect(), ax = A.left + A.width / 2, ay = A.top + A.height / 2;
    let best = null, bd = 1e9;
    for (const x of l) {
      const B = x.getBoundingClientRect(), dx = B.left + B.width / 2 - ax, dy = B.top + B.height / 2 - ay, along = dx * d[0] + dy * d[1], side = Math.abs(dx * d[1]) + Math.abs(dy * d[0]);
      if (along < 6) continue;
      const q = along + side * 2.2;
      if (q < bd) { bd = q; best = x; }
    }
    best?.focus();
    best?.scrollIntoView({ block: 'nearest' });
  }
  window.addEventListener('keydown', onKey); window.addEventListener('pointerdown', onPtr, true);
  const noZoom = e => e.preventDefault();
  root.addEventListener('gesturestart', noZoom); root.addEventListener('contextmenu', noZoom);

  // ------------------------------------------------------------ building blocks
  const btn = (label, fn, { kind = 'red', art = null, first = false, cls = '', k = null, off = false, sub = null, aria = null } = {}) =>
    h('button.wk-btn', { type: 'button', class: `is-${kind} ${cls}`, 'data-first': first, 'data-k': k, disabled: off, 'aria-label': aria, onclick: () => { call('tap'); fn(); } },
      art && (art.nodeType ? art : ico(art)), h('span.wk-btn-t', null, h('b', null, label), sub && h('small', null, sub)));
  const round = (art, label, fn, { kind = 'red', cls = '', first = false, k = null } = {}) =>
    h('button.wk-round', { type: 'button', class: `is-${kind} ${cls}`, 'aria-label': label, title: label, 'data-first': first, 'data-k': k, onclick: () => { call('tap'); fn(); } }, ico(art));
  const purse = n => h('div.wk-purse', { 'aria-label': `${n} ${t('coins')}` }, ico('coin'), h('b', null, n));
  const plate = (title, art) => h('header.wk-plate', null, art && ico(art), h('h2', null, title));
  const sheet = (title, art, onBack, body, foot, cls = '') => h('div.wk-sheet', { class: cls }, plate(title, art), onBack && round('x', t('close'), onBack, { cls: 'wk-sheet-x' }), h('div.wk-scroll', null, body), foot && h('footer.wk-foot', null, foot));
  let lastMenu = null, api = null;
  const toMenu = () => { if (!call('menu') && lastMenu) api.menu(lastMenu); };
  const online = () => lastMenu?.online !== false;

  // three peppers to choose from
  function heat(level, pick, best) {
    const el = h('div.wk-heat', { role: 'radiogroup', 'aria-label': t('heat') });
    [1, 2, 3].forEach(n => el.append(h('button.wk-heat-b', { type: 'button', role: 'radio', 'data-k': 'heat' + n, 'data-n': n, 'aria-checked': String(n === level), onclick: () => {
      call('tap'); for (const x of el.children) x.setAttribute('aria-checked', String(+x.dataset.n === n)); pick(n);
    } }, raw(peppers(n)), h('b', null, t('heat.' + n)), best && h('small', null, best(n) == null ? '–:––' : t.time(best(n))))));
    return el;
  }

  // ------------------------------------------------------------ loading
  let load = null;
  function loading(v) {
    if (v == null || v >= 1) { if (load) { const l = load; load = null; clearInterval(l.timer); l.el.classList.add('is-out'); setTimeout(() => l.el.remove(), 380); } return; }
    if (!load) {
      let i = Math.floor(Math.random() * 8);
      const tip = h('p.wk-load-tip', null, t('tip.' + i)), fill = h('i'), pct = h('b', null, '0');
      const el = h('div.wk-load', { role: 'progressbar', 'aria-label': t('loading'), 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('div.wk-logo', { html: logo() }), h('div.wk-load-row', null, h('span', null, t('loading')), pct), h('div.wk-load-bar', null, fill), tip);
      root.append(el);
      load = { el, fill, pct, v: -1, timer: setInterval(() => { i = (i + 1) % 8; tip.classList.add('is-off'); setTimeout(() => { tip.textContent = t('tip.' + i); tip.classList.remove('is-off'); }, 180); }, 4200) };
    }
    const n = Math.round(Math.max(0, v) * 100);
    if (n !== load.v) { load.v = n; load.pct.textContent = n + '%'; load.fill.style.transform = `scaleX(${n / 100})`; load.el.setAttribute('aria-valuenow', n); }
  }

  // ------------------------------------------------------------ the menu
  let level = 1;
  function menu(m = {}) {
    lastMenu = m;
    loading(null); hud(false); clearPops();
    if (m.level) level = m.level;
    const best = n => (m.best && typeof m.best === 'object' ? m.best[n] ?? m.best['l' + n] ?? null : profile?.bestOf?.(n) ?? null);
    const card = (k, art, sub, fn, off) => h('button.wk-card', { type: 'button', class: 'is-' + k, disabled: off, 'data-k': k, onclick: () => { call('tap'); fn(); } }, ico(art), h('b', null, t(k)), h('small', null, sub));
    const el = h('div', { 'aria-label': 'WOK WARS' },
      h('div.wk-menu-top', null, round('exit', t('exit'), () => call('exit'), { k: 'exit' }), h('div.wk-gap'), purse(m.coins ?? profile?.coins ?? 0), round('question', t('howto'), howto, { kind: 'jade', k: 'howto' }), round('gear', t('settings'), settings, { kind: 'paper', k: 'gear' })),
      h('div.wk-menu-title', null, h('div.wk-logo', { html: logo() }), h('p.wk-ribbon', null, t('subtitle'))),
      h('button.wk-hang', { type: 'button', 'data-k': 'wardrobe', onclick: () => { call('tap'); if (!call('wardrobe')) wardrobe(); } }, ico('hanger'), h('b', null, t('wardrobe'))),
      m.name && h('div.wk-nametag', null, m.name),
      h('div.wk-menu-play', null,
        heat(level, n => { level = n; call('level', n); }, best),
        h('button.wk-race', { type: 'button', 'data-first': true, 'data-k': 'race', onclick: () => { call('tap'); call('play', { mode: 'race', level }); } }, ico('flag'), h('b', null, t('race'))),
        h('div.wk-cards', null,
          card('trial', 'ghost', t('trialSub'), () => call('play', { mode: 'trial', level })),
          card('daily', 'calendar', m.dailyBest != null ? t.time(m.dailyBest) : t('dailySub'), () => call('play', { mode: 'daily', level })),
          card('colleagues', 'people', m.online === false ? t('offline') : t('colleaguesSub'), () => call('rooms'), m.online === false))));
    put('menu', el, { esc: () => call('exit') });
  }

  // ------------------------------------------------------------ the wardrobe
  let tab = 'hat';
  function wardrobe({ slot } = {}) {
    if (slot) tab = slot;
    let sel = null; // the piece in your hands
    const look = () => ({ ...profile.equipped, ...(sel ? { [sel.slot]: sel.id } : {}) });
    const show = () => call('preview', look());
    const leave = () => { sel = null; show(); toMenu(); };
    const coins = h('div.wk-purse-hold'), tabs = h('div.wk-tabs', { role: 'tablist' }), grid = h('div.wk-grid.wk-scroll'), act = h('div.wk-act');
    const spin = h('div.wk-spin', { 'aria-hidden': 'true' }, h('span.wk-spin-tip', null, t('spin')));
    let sx = null;
    spin.addEventListener('pointerdown', e => { sx = e.clientX; try { spin.setPointerCapture(e.pointerId); } catch { /* gone */ } spin.classList.add('is-used'); });
    spin.addEventListener('pointermove', e => { if (sx != null) { call('spin', e.clientX - sx); sx = e.clientX; } });
    for (const n of ['pointerup', 'pointercancel']) spin.addEventListener(n, () => { sx = null; });

    const state = i => (profile.equipped[i.slot] === i.id ? 'on' : profile.owns(i.slot, i.id) ? 'own' : profile.coins >= i.price ? 'buy' : 'far');
    function wearIt(i) { profile.equip(i.slot, i.id); sel = null; show(); call('equip', i.slot, i.id); draw(); }
    function buyIt(i) {
      const name = t(i.key.replace(':', '.'));
      message(t('buyTitle', { item: name }), t('buyText', { coins: profile.coins, left: profile.coins - i.price }), [
        { label: t('buyYes'), kind: 'gold', art: 'coin', do: () => { if (profile.buy(i.key)) { call('buy', i.key); toast(t('bought', { item: name }), 'gold'); wearIt(i); } } },
        { label: t('cancel'), kind: 'paper' },
      ], { art: raw(itemIcon(i)) });
    }
    function draw() {
      const a = document.activeElement?.dataset?.k;
      coins.replaceChildren(purse(profile.coins));
      tabs.replaceChildren(...SLOTS.map(s => h('button.wk-tab', { type: 'button', role: 'tab', 'data-k': 'tab-' + s, 'aria-selected': String(s === tab), 'aria-label': t('slot.' + s), onclick: () => { call('tap'); tab = s; sel = null; show(); draw(); grid.scrollTop = grid.scrollLeft = 0; } }, raw(itemIcon(CATALOG[s].find(i => i.id === profile.equipped[s]) || CATALOG[s][0])), h('b', null, t('slot.' + s)))));
      grid.replaceChildren(...CATALOG[tab].map(i => {
        const st = state(i), cur = sel ? sel.key === i.key : st === 'on';
        return h('button.wk-item', { type: 'button', class: `is-${st}${cur ? ' is-sel' : ''}`, 'data-k': i.key, 'aria-pressed': String(cur), onclick: () => { call('tap'); sel = i; show(); draw(); } },
          raw(itemIcon(i)), h('b', null, t(i.key.replace(':', '.'))),
          h('span.wk-item-s', null, st === 'on' ? [ico('check'), t('wearing')] : st === 'own' ? t('yours') : [ico('coin'), i.price]));
      }));
      const i = sel || CATALOG[tab].find(x => x.id === profile.equipped[tab]), st = state(i);
      act.replaceChildren(h('div.wk-act-n', null, h('small', null, t('slot.' + tab)), h('b', null, t(i.key.replace(':', '.')))),
        st === 'on' ? btn(t('wearing'), () => {}, { kind: 'jade', art: 'tick', off: true, k: 'act' })
          : st === 'own' ? btn(t('wear'), () => wearIt(i), { kind: 'gold', k: 'act' })
            : st === 'buy' ? btn(t('buyFor', { n: i.price }), () => buyIt(i), { kind: 'gold', art: 'coin', k: 'act' })
              : btn(t('short', { n: i.price - profile.coins }), () => {}, { kind: 'paper', art: 'lock', off: true, k: 'act' }));
      if (a) root.querySelector(`.wk-s-wardrobe [data-k="${a}"]`)?.focus({ preventScroll: true });
    }
    const el = h('div', { 'aria-label': t('wardrobe') }, spin, h('div.wk-menu-top', null, round('back', t('back'), leave, { k: 'back', first: true }), plate(t('wardrobe')), h('div.wk-gap'), coins), h('div.wk-ward', null, tabs, grid, act));
    put('wardrobe', el, { esc: () => { if (sel) { sel = null; show(); draw(); } else leave(); } });
    draw(); show();
    tabs.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  // ------------------------------------------------------------ with colleagues
  const RM = { level: 1, public: true, code: '' };
  function rooms({ rooms: list = [], busy = false, error = null } = {}) {
    const code = h('input.wk-code', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', placeholder: '····', 'aria-label': t('codeLabel'), 'data-k': 'code', value: RM.code });
    const go = btn(t('join'), () => join(), { kind: 'jade', k: 'join', off: RM.code.length < 4 || busy });
    const join = () => { if (RM.code.length === 4) { code.blur(); call('join', RM.code); } };
    code.addEventListener('input', () => { RM.code = code.value = code.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); go.disabled = RM.code.length < 4; });
    code.addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
    const pub = h('div.wk-seg', { role: 'radiogroup' }, [[true, 'roomOpen', 'door'], [false, 'roomClosed', 'lock']].map(([v, k, a]) => h('button', { type: 'button', role: 'radio', 'data-k': k, 'aria-checked': String(RM.public === v), onclick: ev => { call('tap'); RM.public = v; for (const x of ev.currentTarget.parentNode.children) x.setAttribute('aria-checked', String(x === ev.currentTarget)); } }, ico(a), t(k))));
    const rows = list.length ? h('ul.wk-rooms', null, list.map(r => {
      const full = r.count >= r.max;
      return h('li', null, h('button.wk-room', { type: 'button', disabled: full || busy, 'data-k': 'r' + r.code, onclick: () => { call('tap'); call('join', r.code); } }, raw(peppers(r.level || 1)), h('span.wk-room-n', null, h('b', null, t('kitchenOf', { name: r.host })), h('small', null, r.code)), h('span.wk-room-c', null, full ? t('roomFull') : [ico('hat'), `${r.count}/${r.max}`])));
    })) : h('p.wk-empty', null, ico('empty'), t('noRooms'));
    const el = h('div', { 'aria-label': t('colleagues') }, sheet(t('colleagues'), 'people', toMenu, h('div.wk-two', null,
      h('section', null, h('h3', null, t('newRoom')), heat(RM.level, n => { RM.level = n; }), pub, btn(t('create'), () => call('create', { level: RM.level, public: RM.public }), { kind: 'gold', art: 'flag', cls: 'is-wide', k: 'create', first: true, off: busy })),
      h('section', null, h('h3', null, t('haveCode')), h('div.wk-join', null, code, go), error && h('p.wk-error', { role: 'alert' }, error), h('h3', null, t('openRooms')), rows))));
    put('rooms', el, { esc: toMenu });
  }

  let lobbySig = '';
  function lobby(L) {
    const sig = JSON.stringify(L);
    if (stack[0]?.name === 'lobby' && sig === lobbySig) return;
    lobbySig = sig;
    const { code, players = [], level: lv = 1, isHost = false, max = 8 } = L, me = players.find(q => q.me), host = players.find(q => q.host);
    const all = players.every(q => q.ready || q.host);
    const seats = h('ul.wk-seats', null, Array.from({ length: max }, (_, i) => {
      const q = players[i];
      return q ? h('li.wk-seat', { class: `${q.ready || q.host ? 'is-ready' : ''} ${q.me ? 'is-me' : ''}`, 'data-id': q.id }, h('span.wk-seat-p', null, ico(q.host ? 'crown' : 'hat')), h('b', null, q.name), h('small', null, q.host ? t('host') : q.ready ? t('ready') : t('waiting')))
        : h('li.wk-seat.is-free', null, h('span.wk-seat-p'), h('small', null, t('freeSeat')));
    }));
    const copy = async () => { let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch { /* no clipboard: the code is big enough to read */ } if (ok) toast(t('copied')); call('copy', code, ok); };
    const emotes = [...new Set(['wave', 'cheer', 'laugh', 'dance1', 'dance2'])].filter(d => ['wave', 'laugh', 'cheer'].includes(d) || !profile || profile.owns('dance', d)).slice(0, 5);
    const el = h('div', { 'aria-label': t('room') }, sheet(t('room'), 'people', null, [
      h('div.wk-lobby-top', null, h('button.wk-ticket', { type: 'button', 'aria-label': `${t('copy')}: ${code}`, 'data-k': 'copy', onclick: copy }, h('b', null, code), ico('copy')),
        isHost ? heat(lv, n => call('level', n)) : h('div.wk-lv', null, raw(peppers(lv)), h('b', null, t('heat.' + lv)))),
      seats,
      h('div.wk-emotes', { role: 'group', 'aria-label': t('emotes') }, emotes.map(d => round('dance:' + d, t('dance.' + d), () => call('emote', d), { kind: 'paper', k: 'em' + d }))),
    ], [
      btn(t('leave'), () => call('leave'), { kind: 'paper', art: 'exit', k: 'leave', cls: 'is-slim' }),
      isHost ? btn(t('start'), () => call('start'), { kind: 'gold', art: 'flag', first: true, k: 'start', off: !all, cls: 'is-grow' })
        : btn(me?.ready ? t('notReady') : t('iAmReady'), () => call('ready', !me?.ready), { kind: me?.ready ? 'paper' : 'gold', art: me?.ready ? null : 'tick', first: true, k: 'ready', cls: 'is-grow' }),
      h('p.wk-foot-n', null, !isHost && me?.ready ? t('waitHost', { name: host?.name || t('host') }) : t('botsFill')),
    ]));
    put('lobby', el, { esc: () => message(t('leave') + '?', '', [{ label: t('leave'), kind: 'red', do: () => call('leave') }, { label: t('cancel'), kind: 'paper' }]) });
  }
  function lobbyEmote(id, k) {
    const seat = [...root.querySelectorAll('.wk-seat[data-id]')].find(s => s.dataset.id === String(id));
    if (!seat) return;
    seat.querySelector('.wk-bubble')?.remove();
    const b = h('span.wk-bubble', null, ico('dance:' + k)); seat.append(b); setTimeout(() => b.remove(), 1900);
  }

  // 'lost' while looking for the room again, 'closed' when it is gone, 'ok' when all is well
  let conn = null;
  function connection(s) {
    if (conn) { conn(); conn = null; }
    if (s === 'lost') conn = message(t('reconnecting'), t('reconnectingText'), [{ label: t('leave'), kind: 'paper', do: () => call('leave') }], { art: h('span.wk-boil', null, ico('hat:wok')), esc: false });
    if (s === 'closed') conn = message(t('closed'), t('closedText'), [{ label: t('ok'), kind: 'gold', do: () => call('leave') }], { art: ico('door') });
  }

  // ------------------------------------------------------------ in the race
  let H = null;
  const ZCOL = ['#E9A94E', '#8C93A8', '#F7D79B', '#D4532A', '#8FD9F2', '#2DB185'];
  function buildHud() {
    const place = h('div.wk-place', { hidden: true }, h('small'), h('b'), h('sup'), h('span'));
    const dots = h('div.wk-dots'), segs = h('div.wk-segs', null, ZCOL.map((col, k) => h('i', { css: `--c:${col}`, 'data-z': k }, ico('z' + k))));
    const route = h('div.wk-route', { 'aria-hidden': 'true' }, segs, dots, h('span.wk-route-end', null, ico('flag')));
    const time = h('b', null, t.time(0)), best = h('small', { hidden: true });
    const coins = h('b', null, '0');
    const fx = h('div.wk-fx', null, ['chili', 'shield', 'sticky'].map(k => h('span', { hidden: true, 'data-fx': k }, ico(k === 'sticky' ? 'rice' : k), h('u', null, h('i')))));
    const slot = h('div.wk-slot', null, h('svg.wk-none'), h('span.wk-slot-i', { html: icon('empty') }), caps(keys.use));
    slot.firstChild.replaceWith(raw('<svg class="wk-arc" viewBox="0 0 100 100"><path class="a" d="M14.6 85.4A50 50 0 1 1 85.4 85.4" pathLength="100"/><path class="b" d="M14.6 85.4A50 50 0 1 1 85.4 85.4" pathLength="100"/></svg>', 'wk-arc-h'));
    hudL.replaceChildren(place, h('div.wk-mid', null, route, h('div.wk-time', null, time, best)), h('div.wk-tr', null, round('pause', t('pause'), () => call('pause'), { cls: 'wk-pause' }), h('div.wk-got', null, ico('coin'), coins)), fx, slot);
    H = { place, num: place.children[1], pre: place.children[0], suf: place.children[2], of: place.children[3], dots, segs, time, best, coins, slot, art: slot.children[1], arc: slot.querySelector('.b'), fx: Object.fromEntries([...fx.children].map(x => [x.dataset.fx, { el: x, bar: x.querySelector('u i'), on: false, max: 1 }])), d: new Map(), last: {} };
  }
  function hud(show) {
    if (show) { clear(); buildHud(); H.last = {}; hudL.hidden = false; } else { hudL.hidden = true; }
    root.classList.toggle('is-racing', !!show);
  }
  function hudUpdate(s) {
    if (!H) buildHud();
    const L = H.last, ch = (k, v) => (L[k] === v ? false : ((L[k] = v), true));
    if (s.zones && ch('zones', s.zones.join())) [...H.segs.children].forEach((x, i) => { x.style.flexGrow = ((s.zones[i + 1] ?? 1) - s.zones[i]).toFixed(3); });
    if ('place' in s && ch('place', s.place + '/' + s.total)) {
      const show = s.place != null && s.total > 1, o = t.ord(s.place ?? 1), was = L.pl;
      H.place.hidden = !show;
      H.pre.textContent = o[0]; H.num.textContent = o[1]; H.suf.textContent = o[2]; H.suf.className = o[2] === '.' ? 'is-dot' : ''; H.of.textContent = '/' + s.total;
      H.place.dataset.p = Math.min(4, s.place || 4);
      if (was && was !== s.place) bump(H.place, s.place < was ? 'is-upp' : 'is-dwn');
      L.pl = s.place;
    }
    if ('time' in s) { const v = t.time(Math.max(0, s.time || 0)); if (ch('time', v)) H.time.textContent = v; }
    if ('best' in s && ch('best', s.best)) { H.best.hidden = s.best == null; H.best.textContent = `${t('best')} ${t.time(s.best)}`; }
    if (s.zone != null) { const z = typeof s.zone === 'number' ? s.zone : ZONES.indexOf(s.zone); if (ch('zone', z)) [...H.segs.children].forEach((x, i) => { x.classList.toggle('is-now', i === z); x.classList.toggle('is-done', i < z); }); }
    if ('coins' in s && ch('coins', s.coins)) { H.coins.textContent = s.coins; if (s.coins) bump(H.coins.parentNode, 'is-upp'); }
    if ('power' in s && ch('power', s.power || null)) { H.art.innerHTML = icon(s.power || 'empty'); H.slot.classList.toggle('has', !!s.power); if (s.power) bump(H.slot, 'is-upp'); }
    if ('stamina' in s) { const v = Math.round(s.stamina * 50) * 2; if (ch('stam', v)) H.arc.style.strokeDashoffset = 100 - v; }
    if ('tired' in s && ch('tired', !!s.tired)) H.slot.classList.toggle('is-tired', !!s.tired);
    if ('finished' in s && ch('fin', !!s.finished)) hudL.classList.toggle('is-finished', !!s.finished);
    if (s.active) for (const k in H.fx) {
      const f = H.fx[k], v = s.active[k] === true ? 1 : +s.active[k] || 0, show = v > 0.05;
      if (show !== f.on) { f.on = show; f.max = Math.max(v, 0.5); f.el.hidden = !show; }
      if (show) { f.max = Math.max(f.max, v); const q = Math.round(v / f.max * 40) / 40; if (q !== f.q) { f.q = q; f.bar.style.transform = `scaleX(${q})`; } }
    }
    if (s.progress) {
      const seen = new Set();
      for (const q of s.progress) {
        let d = H.d.get(q.id); seen.add(q.id);
        if (!d) { d = { el: h('i', { class: q.me ? 'is-me' : q.ghost ? 'is-ghost' : '', css: `--c:${/^#[0-9a-f]{3,8}$/i.test(q.color || '') ? q.color : '#fff'}` }), s: -1 }; H.d.set(q.id, d); H.dots.append(d.el); }
        const v = Math.round(Math.min(1, Math.max(0, q.s)) * 400) / 4;
        if (v !== d.s) { d.s = v; d.el.style.transform = `translateX(${v}%)`; }
      }
      if (seen.size !== H.d.size) for (const [id, d] of H.d) if (!seen.has(id)) { d.el.remove(); H.d.delete(id); }
    }
    root.dispatchEvent(new CustomEvent('wok-hud', { detail: s })); // the thumb buttons show the same
  }
  function bump(el, cls) { el.classList.remove('is-upp', 'is-dwn'); void el.offsetWidth; el.classList.add(cls); }

  // ------------------------------------------------------------ things that pop up and go
  const pops = {};
  function pop(slot, el, ms) {
    if (pops[slot]) { clearTimeout(pops[slot].t); pops[slot].el.remove(); }
    pops[slot] = null;
    if (!el) return;
    (slot === 'toast' && hudL.hidden ? popL : slots[slot] || popL).append(el);
    const o = pops[slot] = { el, t: 0 };
    if (ms) o.t = setTimeout(() => { el.classList.add('is-out'); o.t = setTimeout(() => { el.remove(); if (pops[slot] === o) pops[slot] = null; }, 240); }, ms);
  }
  function clearPops() { for (const k in pops) pop(k, null); feedL.replaceChildren(); root.dataset.tut = ''; }
  // what comes under the clock stands in one column, so nothing lands on anything
  const feedL = h('div.wk-feed'), slots = { tut: h('div'), zone: h('div'), banner: h('div'), toast: h('div') };
  popL.append(h('div.wk-col', null, slots.tut, slots.zone, slots.banner, slots.toast, feedL));
  const ZONES = ['pantry', 'conveyor', 'steamers', 'river', 'freezer', 'gate'];
  const countdown = n => pop('count', n == null ? null : n > 0 ? h('div.wk-count', { 'data-n': n }, h('b', null, n)) : h('div.wk-count.is-go', null, h('b', null, t('go'))), n > 0 ? 960 : 800);
  const zone = k => { const i = typeof k === 'number' ? k : ZONES.indexOf(k); if (ZONES[i]) pop('zone', h('div.wk-zone', { css: `--c:${ZCOL[i]}` }, ico('z' + i), h('span', null, h('small', null, t('zoneN', { n: i + 1 })), h('b', null, t('zone.' + ZONES[i])))), 1900); };
  const banner = (text, kind = 'red', art = null) => pop('banner', h('div.wk-banner', { class: 'is-' + kind }, (art || { check: 'flag', power: null, gold: 'star', warn: null }[kind]) && ico(art || { check: 'flag', gold: 'star' }[kind]), h('b', null, text)), 1500);
  const toast = (text, kind = '') => pop('toast', h('div.wk-toast', { role: 'status', class: kind && 'is-' + kind }, text), 2600);
  const hurt = () => pop('hurt', h('div.wk-hurt'), 360);
  function feed({ who, what, me = false }) {
    const key = 'feed.' + what, el = h('div.wk-feed-l', { class: me ? 'is-me' : '' }, t.has(key) ? t(key, { who }) : `${who || ''} ${what || ''}`.trim());
    feedL.append(el);
    while (feedL.children.length > 3) feedL.firstChild.remove();
    setTimeout(() => { el.classList.add('is-out'); setTimeout(() => el.remove(), 240); }, 3400);
  }

  // ------------------------------------------------------------ hints: 'move', 'look', 'jump', 'slide', 'power', 'check', 'done', null
  function tutorial(step) {
    root.dataset.tut = step && step !== 'done' ? step : '';
    if (!step) return pop('tut', null);
    if (step === 'done') return pop('tut', h('div.wk-tut.is-done', null, ico('check'), h('p', null, t('tutDone'))), 1800);
    const by = touch() ? 'touch' : 'keys', v = Object.fromEntries(Object.entries(keys).map(([k, l]) => [k, caps(l)]));
    const art = { move: 'sprint', look: 'eye', jump: 'jump', slide: 'slide', power: 'cookie', check: 'flag' }[step];
    pop('tut', h('div.wk-tut', { role: 'status' }, ico(art), h('p', null, h('b', null, t('tut.' + step)), h('span', null, step === 'check' ? t('tut.check.text') : rich(`tut.${step}.${by}`, v)))));
  }

  // ------------------------------------------------------------ watching the others
  function spectate(s) {
    pop('spec', s ? h('div.wk-spec', null, round('left', t('prev'), () => call('spectate', -1)), h('div', null, h('small', null, ico('eye'), t('watching')), h('b', null, s.name)), round('right', t('next'), () => call('spectate', 1))) : null);
  }

  // ------------------------------------------------------------ pause
  function pause({ mode = 'race', online: live = false } = {}) {
    let s = null;
    const resume = () => { pull(s); call('resume'); };
    const quit = () => message(t('quitTitle'), t('quitText'), [{ label: t('stay'), kind: 'gold', do: resume }, { label: t('quitYes'), kind: 'paper', do: () => { pull(s); toMenu(); } }]);
    const el = h('div', { 'aria-label': t('pause') }, h('div.wk-scrim'), h('div.wk-pausebox', null, plate(t('pause')), live && h('p.wk-note', null, t('onlinePause')),
      btn(t('resume'), resume, { kind: 'gold', art: 'play', first: true, cls: 'is-wide is-big' }),
      !live && mode !== 'rooms' && btn(t('restart'), () => { pull(s); call('restart'); }, { kind: 'red', art: 'again', cls: 'is-wide' }),
      h('div.wk-row', null, btn(t('settings'), settings, { kind: 'paper', art: 'gear' }), btn(t('howto'), howto, { kind: 'paper', art: 'question' })),
      btn(t('quit'), quit, { kind: 'paper', art: 'exit', cls: 'is-wide' })));
    s = put('pause', el, { esc: resume, over: true });
    return () => pull(s);
  }

  // ------------------------------------------------------------ the result
  function result({ mode = 'race', time = null, best = null, isBest = false, place = null, rows = [], reward = null, coins = null, canRematch = false, votes = null } = {}) {
    clearPops(); hudL.hidden = true; root.classList.remove('is-racing');
    const solo = rows.length < 2, o = t.ord(place || 1), away = place == null && !solo;
    const parts = reward?.parts || [];
    const el = h('div', { 'aria-label': t('banner.finish') },
      h('div.wk-res', null,
        h('div.wk-res-head', null,
          !solo && !away ? h('div.wk-place.is-res', { 'data-p': Math.min(4, place) }, h('small', null, o[0]), h('b', null, o[1]), h('sup', { class: o[2] === '.' && 'is-dot' }, o[2])) : h('div.wk-res-ico', null, ico(away ? 'hat' : 'clock')),
          h('div.wk-res-t', null, h('small', null, away ? '' : t('yourTime')), h('b', null, away ? t('notHome') : t.time(time)), isBest ? h('span.wk-stamp', null, ico('star'), t('banner.best')) : best != null && h('span.wk-res-b', null, `${t('best')} ${t.time(best)}`))),
        !solo && h('ol.wk-rows.wk-scroll', null, rows.map((q, i) => h('li', { class: q.me ? 'is-me' : '', css: `--i:${i}` }, h('i', null, q.dnf ? '–' : q.place), h('b', null, q.name), h('span', null, q.dnf ? t('dnf') : t.time(q.time))))),
        reward && h('div.wk-earn', { role: 'status', 'aria-label': `${t('earned')}: ${reward.total}` }, h('ul', null, parts.map(q => h('li', null, h('span', null, t('reward.' + q.key)), h('b', null, '+' + q.n)))), h('div.wk-earn-t', null, ico('coin'), h('b', null, '+' + reward.total), coins != null && h('small', null, coins))),
        h('div.wk-res-go', null,
          btn(t('menu'), toMenu, { kind: 'paper', art: 'back', cls: 'is-slim', k: 'menu' }),
          canRematch ? btn(t('rematch'), () => call('rematch'), { kind: 'gold', art: 'again', first: true, cls: 'is-grow is-big', k: 'again' }) : btn(t('again'), () => call('again'), { kind: 'gold', art: 'again', first: true, cls: 'is-grow is-big', k: 'again' }),
          votes && h('p.wk-foot-n', null, typeof votes === 'object' ? t('votes', votes) : t('votes', { n: votes, max: rows.length })))));
    put('result', el, { esc: toMenu });
    el.querySelector('.is-me')?.scrollIntoView({ block: 'nearest' });
  }

  // ------------------------------------------------------------ settings and how to play
  function settings() {
    const S = profile.settings, save = patch => { profile.setSettings(patch); call('settings', profile.settings, patch); };
    const steps = (k, art, min, max) => {
      const N = 5, at = () => Math.round((S[k] - min) / (max - min) * N), row = h('div.wk-pips', { 'aria-hidden': 'true' }, Array.from({ length: N }, () => h('i')));
      const val = h('span.wk-sr', { role: 'status' });
      const draw = () => { const n = at(); [...row.children].forEach((x, i) => x.classList.toggle('is-on', i < n)); val.textContent = `${n}/${N}`; };
      const go = d => { const n = Math.min(N, Math.max(0, at() + d)); save({ [k]: +(min + n / N * (max - min)).toFixed(3) }); draw(); };
      draw();
      return h('div.wk-set', null, ico(art), h('b', null, t(k)), h('div.wk-steps', null, round('minus', `${t(k)}: ${t('less')}`, () => go(-1), { k: k + '-' }), row, val, round('plus', `${t(k)}: ${t('more')}`, () => go(1), { k: k + '+' })));
    };
    const flag = (k, art) => h('button.wk-set.is-flag', { type: 'button', role: 'switch', 'aria-checked': String(!!S[k]), 'data-k': k, onclick: ev => { call('tap'); save({ [k]: !S[k] }); ev.currentTarget.setAttribute('aria-checked', String(!!S[k])); ev.currentTarget.querySelector('.wk-sw b').textContent = t(S[k] ? 'on' : 'off'); } }, ico(art), h('b', null, t(k)), h('span.wk-sw', null, h('b', null, t(S[k] ? 'on' : 'off')), h('i')));
    const q = h('div.wk-seg.is-4', { role: 'radiogroup', 'aria-label': t('quality') }, ['auto', 'low', 'medium', 'high'].map(v => h('button', { type: 'button', role: 'radio', 'aria-checked': String(S.quality === v), 'data-k': 'q' + v, onclick: ev => { call('tap'); save({ quality: v }); for (const x of ev.currentTarget.parentNode.children) x.setAttribute('aria-checked', String(x === ev.currentTarget)); } }, t('quality.' + v))));
    let s = null;
    const shut = () => pull(s);
    const el = h('div', { 'aria-label': t('settings') }, h('div.wk-scrim'), sheet(t('settings'), 'gear', shut, h('div.wk-sets', null,
      steps('sfx', 'sound', 0, 1), steps('music', 'note', 0, 1), steps('sens', 'camera', 0.25, 1.75),
      h('div.wk-set.is-col', null, ico('picture'), h('b', null, t('quality')), q),
      flag('shake', 'shake'), flag('invertY', 'flip'),
      btn(t('tutorialAgain'), () => { save({ tutorialDone: false }); toast(t('tutorialSet')); }, { kind: 'paper', art: 'question', cls: 'is-wide', k: 'tut' }))));
    s = put('settings', el, { esc: shut, over: true, focus: null });
  }
  function howto() {
    let s = null;
    const shut = () => pull(s), tch = touch();
    const ctl = (k, art, v) => h('li', null, ico(art), h('b', null, t('how.' + k)), v);
    const word = k => h('span.wk-word', null, t(k));
    const list = tch ? [ctl('move', 'hat', word('how.move.touch')), ctl('sprint', 'sprint', word('how.sprint.touch')), ctl('look', 'eye', word('how.look.touch')), ctl('jump', 'jump'), ctl('slide', 'slide'), ctl('use', 'cookie')]
      : [ctl('move', 'hat', caps(keys.move)), ctl('sprint', 'sprint', caps(keys.sprint)), ctl('look', 'eye', word('how.look.keys')), ctl('jump', 'jump', caps(keys.jump)), ctl('slide', 'slide', caps(keys.slide)), ctl('use', 'cookie', caps(keys.use)), ctl('emote', 'emote', caps(keys.emote))];
    const el = h('div', { 'aria-label': t('howto') }, h('div.wk-scrim'), sheet(t('howto'), 'question', shut, [
      h('p.wk-goal', null, ico('z5'), h('span', null, t('how.goal'))),
      h('div.wk-two', null, h('section', null, h('h3', null, t('how.controls')), h('ul.wk-ctl', { class: tch ? 'is-tch' : '' }, list)),
        h('section', null, h('h3', null, t('how.powers')), h('ul.wk-pow', null, ['soy', 'shield', 'chili', 'bounce', 'rice', 'whirl', 'dash', 'cookie'].map(k => h('li', null, ico(k), h('span', null, h('b', null, t('power.' + k)), h('small', null, t('how.' + k)))))))),
    ], null, 'is-wide'));
    s = put('howto', el, { esc: shut, over: true });
  }

  // ------------------------------------------------------------ a question
  function message(title, text, buttons = [{ label: t('ok'), kind: 'gold' }], { art = null, esc = true } = {}) {
    let s = null;
    const shut = () => pull(s), last = buttons[buttons.length - 1];
    const el = h('div', { 'aria-label': title }, h('div.wk-scrim'), h('div.wk-msg', null, art && h('div.wk-msg-i', null, art), h('h2', null, title), text && h('p', null, text), h('div.wk-msg-b', null, buttons.map((b, i) => btn(b.label, () => { shut(); b.do?.(); }, { kind: b.kind || (i ? 'paper' : 'gold'), art: b.art, first: !i, cls: 'is-wide' })))));
    s = put('message', el, { over: true, esc: esc ? () => { shut(); if (buttons.length < 2) last?.do?.(); } : null });
    return shut;
  }

  function destroy() {
    window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onPtr, true);
    root.removeEventListener('gesturestart', noZoom); root.removeEventListener('contextmenu', noZoom);
    clearPops(); clear(); if (load) { clearInterval(load.timer); load.el.remove(); load = null; }
    hudL.remove(); popL.remove(); scrL.remove();
  }

  api = { loading, menu, wardrobe, rooms, lobby, lobbyEmote, connection, hud, hudUpdate, countdown, zone, banner, toast, hurt, feed, tutorial, spectate, pause, result, settings, howto, message, clear, destroy, get screen() { return top()?.name || null; }, get level() { return level; } };
  return api;
}
