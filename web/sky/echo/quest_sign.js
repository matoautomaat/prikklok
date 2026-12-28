// WOLKENTUIN: the signs of the quests, drawn by hand: one for each story (rules/quests.js: sign). snow: a feather of frost under a small crown.
const S = l => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${l.map(([d, w]) => `<path d="${d}"${w ? ` stroke-width="${w}"` : ''}/>`).join('')}</svg>`;
export const SIGNS = { snow: S([['M10.500 9.500 9 3.500 13 6 16 2.500 19 6 23 3.500 21.500 9.500Z', 1.8], ['M16 13V30', 2], ['M16 13C10 16 8.500 21 11 26.500M16 13C22 16 23.500 21 21 26.500', 1.8], ['M16 19 11.500 17M16 19 20.500 17M16 24 11 22M16 24 21 22', 1.5]]) };
export const GOLD = '#ffc53a';
// the sign of the marker that shows where the quest is (quest_mark.js): a drop that points down, with a mark in it. The big map draws the same lines (map.js)
export const DROP = 'M16 31C10 23 5 18.500 5 12.500A11 11 0 0 1 27 12.500C27 18.500 22 23 16 31Z', MARK = ['M16 6.500V13.500', 'M16 18V18.200'];
export const PIN = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${DROP}" fill="${GOLD}" stroke="#5a3606" stroke-width="1.6" stroke-linejoin="round"/>${MARK.map(d => `<path d="${d}" fill="none" stroke="#4a2b04" stroke-width="3.600" stroke-linecap="round"/>`).join('')}</svg>`;
