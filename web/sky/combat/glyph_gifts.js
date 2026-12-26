// An own picture for every lasting gift in the skill tree, for the six roots, and small marks that say which weapon a skill asks for.
// The same two inks as glyph.js: a filled shape and a line over it, 48 x 48. No picture is used twice.
const dot = (x, y, r = 2.4) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
export const GIFT_ART = {
  hand: ['M12 25H31A5 5 0 0 1 36 30V35A6 6 0 0 1 30 41H18A7 7 0 0 1 11 34Z', 'M26 25 37 4M31 25 41 7M11 30H31M12 35H31M17 41 14 46', '#ffc36b'], // a fist round a grip
  wrist: ['M22 4 29 13 26 32H18L15 13Z', 'M13 32H31M22 32V42M35 11Q44 22 36 35M36 35 36 27M36 35 43 32M9 11Q0 22 8 35', '#ffd98f'], // a blade that turns
  swing: ['M4 33C4 13 22 3 43 9C28 12 18 21 17 37Z', 'M19 44 38 25M31 18 45 32M10 40 6 44', '#ff9f5a'], // a wide heavy arc
  spark: ['M24 5 28 20 43 24 28 28 24 43 20 28 5 24 20 20Z', 'M39 6V14M35 10H43M9 35V43M5 39H13', '#80ccff'],
  staff: ['M24 3 32 12 24 22 16 12Z', 'M24 22V46M13 7Q6 19 18 26M35 7Q42 19 30 26M19 38H29', '#9fd4ff'], // a stone held by two branches
  tough: ['M18 4H29V44H18Z', 'M16 17H31M16 31H31M29 16Q38 15 42 7M42 7Q34 6 30 12M18 30Q9 29 5 21M5 21Q13 20 17 26', '#a8d98c'], // bamboo
  arm: ['M29 7A15 15 0 1 1 28.900 7Z', 'M29 14V30M21 22H37M3 37 15 28M6 44 20 35' + dot(29, 22, 3), '#fadd8a'], // a shield on an arm
  stand: ['M24 5 42 35H6Z', 'M18 17 24 23 30 17M10 35V43M24 35V45M38 35V43M4 35H44', '#c9b48a'], // a mountain with roots
  thick: ['M6 32A18 18 0 0 1 42 32Z', 'M24 14 17 23 20 32M24 14 31 23 28 32M17 23H31M2 32H46M11 32V39M37 32V39', '#8fcfa4'], // a shell
  eye: ['M4 24Q24 5 44 24Q24 43 4 24Z', dot(24, 24, 7) + 'M24 3V9M24 39V45' + dot(24, 24, 1.5), '#cba9ff'],
  gap: ['M24 6A18 18 0 1 1 23.900 6Z', 'M27 6 20 17 28 23 19 32 24 42M35 14 44 5M44 5H37M44 5V12', '#e2a3c4'], // a crack
  string: ['M13 4C36 7 44 27 41 44C34 29 27 14 13 4Z', 'M13 4 14 34 41 44M14 34 32 16M25 15 33 15 33 23', '#76f4c7'], // a string drawn tight
  calm: ['M24 5A15 15 0 0 1 39 20C39 31 31 34 31 43H17C17 34 9 31 9 20A15 15 0 0 1 24 5Z', 'M14 20Q19 15 24 20T34 20M17 28Q24 33 31 28', '#8ceaff'],
  feet: ['M16 5H27V24Q41 27 42 37H14Z', 'M12 43H44M3 16H11M1 24H11M4 32H10M16 11H27', '#9be8c8'], // a boot that runs
  start: ['M7 26H41A17 17 0 0 1 7 26Z', 'M24 8A17 17 0 1 0 24.100 8M24 3V13M14 26Q19 22 24 26T34 26', '#ffe996'], // a bowl that is half full already
  skin: ['M5 29Q9 13 26 13Q41 13 43 27Q33 20 26 28Q17 38 5 29Z', 'M8 40Q24 46 40 35M35 3 43 6 36 12M43 6Q33 4 26 8', '#b5e0d8'], // a blow that slides off
  drink: ['M4 9Q33 2 42 25Q14 33 4 9Z', 'M4 9Q22 15 42 25M34 33C39 39 40 41 40 42A5 5 0 0 1 29 42C29 40 30 38 34 33', '#ff9c9c'], // dew on a leaf
  long: ['M24 15A9 9 0 1 1 23.900 15Z', 'M7 36Q3 8 24 5Q43 6 43 24Q43 42 24 43Q14 43 7 36M7 36V44M7 36H15', '#ffe07a'], // round and round, always fuller
  bond: ['M24 22Q34 24 35 33Q34 43 24 40Q14 43 13 33Q14 24 24 22Z' + dot(9, 23, 4) + dot(39, 23, 4), 'M24 16C17 11 19 4 24 8C29 4 31 11 24 16M20 32Q24 36 28 32', '#ffb3a0'], // a paw and a heart
};
export const ROOT_ART = {
  dance: ['M39 5 43 4 42 9 19 32 15 28ZM9 5 5 4 6 9 29 32 33 28Z', 'M10 27 21 38M38 27 27 38M15 33 8 41M33 33 40 41', '#ffc36b'],
  storm: ['M28 3 12 26H22L17 45 38 19H27L34 3Z', 'M9 10 4 20 11 19M36 29 44 26 32 41', '#80ccff'],
  guard: ['M24 4Q32 10 42 10Q42 34 24 44Q6 34 6 10Q16 10 24 4Z', 'M24 13Q30 17 35 17Q34 29 24 35Q14 29 13 17Q18 17 24 13Z', '#fadd8a'],
  shade: ['M31 5C5 14 26 46 42 25C36 50 6 46 6 24Q6 7 31 5Z', 'M33 10 35 16 41 18 35 20 33 26 31 20 25 18 31 16Z', '#cba9ff'],
  wind: ['M4 20Q22 24 30 12Q27 24 15 28Q26 31 40 20Q34 38 12 38Q17 34 18 31Q7 30 4 20Z', 'M34 5Q43 6 41 13Q38 18 34 13M20 7Q28 3 28 8M22 44Q38 43 44 30', '#76f4c7'],
  life: ['M24 6Q33 19 24 34Q15 19 24 6ZM5 17Q18 17 23 34Q8 35 5 17ZM43 17Q30 17 25 34Q40 35 43 17Z', 'M7 41Q24 35 41 41M15 45Q24 42 33 45', '#ff9c9c'],
};
const draw = ([ink, line, color], cls = '') => `<svg class="rt-art ${cls}" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#fff9db" stroke-linecap="round" stroke-linejoin="round"><path fill="${color}" stroke-width="1.15" d="${ink}"/><path stroke-width="2.4" d="${line}"/></svg>`;
export const giftArt = key => (GIFT_ART[key] ? draw(GIFT_ART[key]) : '');
export const rootArt = id => (ROOT_ART[id] ? draw(ROOT_ART[id]) : '');

// Which weapon a skill asks for, small enough for the corner of a sign: 24 x 24, one line.
const NEED = {
  magic: 'M7 22 14 9M12 5 17 2 20 6 18 11 13 10Z', blade: 'M4 20 9 15M6 13 11 18M9 15 19 3 21 5 11 17', shield: 'M3 19 7 15M5 12 9 17M7 14 13 3M15 8Q18 10 22 10Q22 18 17 22Q13 19 12 15',
  bow: 'M6 3Q21 5 21 20M6 3V18H21M6 18 17 7', melee: 'M6 10H16A3 3 0 0 1 19 13V16A4 4 0 0 1 15 20H9A4 4 0 0 1 5 16V12M8 10V7M12 10V6M16 10V8M5 14H13',
};
export const needArt = k => (NEED[k] ? `<svg class="sk-need" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="${NEED[k]}"/></svg>` : '');
