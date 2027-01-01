// WOLKENTUIN: the signs of the quests, drawn by hand: one for each story (rules/quests.js: sign). snow: a feather of frost under a small crown. rose: a rose on a stem with two leaves.
// hidden: a crown behind two leaves. lights: a door with four lights round it. embers: a flame over a gate.
const S = l => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${l.map(([d, w]) => `<path d="${d}"${w ? ` stroke-width="${w}"` : ''}/>`).join('')}</svg>`;
export const SIGNS = { rose: S([['M16 13.500C12 13.500 10 10.500 11 7 13 8 14.500 6.500 16 3 17.500 6.500 19 8 21 7 22 10.500 20 13.500 16 13.500Z', 1.8], ['M16 13.500V30', 2], ['M16 22C12 22.500 9.500 20.500 8.500 17.500 12 17 15 18.500 16 22M16 26C20 26.500 22.500 24.500 23.500 21.500 20 21 17 22.500 16 26', 1.7]]), snow: S([['M10.500 9.500 9 3.500 13 6 16 2.500 19 6 23 3.500 21.500 9.500Z', 1.8], ['M16 13V30', 2], ['M16 13C10 16 8.500 21 11 26.500M16 13C22 16 23.500 21 21 26.500', 1.8], ['M16 19 11.500 17M16 19 20.500 17M16 24 11 22M16 24 21 22', 1.5]]),
  hidden: S([['M8.500 16 6.500 6 12 10.500 16 4 20 10.500 25.500 6 23.500 16', 2], ['M16 28C8 28 4.500 23.500 4 18.500 11 18.500 15 21.500 16 28ZM16 28C24 28 27.500 23.500 28 18.500 21 18.500 17 21.500 16 28Z', 1.8]]),
  lights: S([['M9.500 28V17A6.500 6.500 0 0 1 22.500 17V28Z', 2], ['M16 11V28', 1.6], ['M4.500 17.500V18.500M8 7.500 8.500 8.200M24 7.500 23.500 8.200M27.500 17.500V18.500', 3.2]]),
  embers: S([['M16 3.500C17 8.500 22.500 10.500 22.500 16A6.500 6.500 0 0 1 9.500 16C9.500 13 11.500 12 12 9.500 14 10.500 15.500 7.500 16 3.500Z', 2], ['M5 28V24H27V28M11.500 24V28M16 24V28M20.500 24V28', 1.8]]),
};
export const GOLD = '#ffc53a';
// the sign of the marker that shows where the quest is (quest_mark.js): a drop that points down, with a mark in it. The big map draws the same lines (map.js)
export const DROP = 'M16 31C10 23 5 18.500 5 12.500A11 11 0 0 1 27 12.500C27 18.500 22 23 16 31Z', MARK = ['M16 6.500V13.500', 'M16 18V18.200'];
export const PIN = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${DROP}" fill="${GOLD}" stroke="#5a3606" stroke-width="1.6" stroke-linejoin="round"/>${MARK.map(d => `<path d="${d}" fill="none" stroke="#4a2b04" stroke-width="3.600" stroke-linecap="round"/>`).join('')}</svg>`;
