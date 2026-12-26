// The signs of the page Equipment: one for every kind of weapon, so that you look for a bow by its shape and not by a word. 24 x 24, one ink.
const turn = (d, a = 45, x = 0) => `<g transform="translate(${x} 0) rotate(${a} 12 12)">${d}</g>`, p = d => `<path d="${d}"/>`, l = (d, w = 2) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`;
const SIGN = {
  sword: turn(p('M12-2 14.200 1V14H9.800V1ZM6.500 14.800H17.500V17.200H6.500ZM10.900 17.200H13.100V22H10.900Z') + '<circle cx="12" cy="23.400" r="1.900"/>'),
  dual: [-40, 40].map(a => turn(p('M12-1 13.600 2V14.500H10.400V2ZM8 15H16V17H8ZM11 17H13V23H11Z'), a)).join(''),
  greatsword: turn(p('M12-4.500 16.500 1V14H7.500V1ZM4 14.500H20V17.500H4ZM10.700 17.500H13.300V26H10.700Z')),
  katana: p('M22 1.500C20.500 9 15.500 14.500 9.300 17.300L7.600 15C13.500 12.500 18.500 8 22 1.500Z') + l('M6.500 13.500 11 19.200', 2.200) + l('M7.800 17.200 2.800 20.800', 2.800),
  spear: turn(p('M12-5.500 15.600 1.500 12 7.500 8.400 1.500Z') + l('M12 7V29', 1.900) + l('M8.800 9H15.200', 1.900)),
  staff: turn('<circle cx="12" cy="1.500" r="3.200"/>' + l('M12 8V28', 2.300) + l('M6.500-2C4.500 4 7.500 8.500 12 8.500S19.500 4 17.500-2', 1.900)),
  wand: turn(l('M12 5V22', 2.600) + l('M12 17V22', 3.800)) + p('M18.500-1 19.900 3.100 24 4.500 19.900 5.900 18.500 10 17.100 5.900 13 4.500 17.100 3.100Z') + '<circle cx="11.500" cy="3" r="1.200"/><circle cx="21" cy="12.500" r="1.200"/>',
  bow: l('M7 2C20 3.500 20.500 4 22 17', 2.500) + l('M7 2 22 17', 1.200) + l('M4 20 17.500 6.500', 1.700) + p('M20 4 18.800 9 15 5.200Z') + l('M2.500 18 6 21.500', 1.700),
  hammer: turn(p('M4-1.500H20V7.500H4Z') + l('M12 7V27', 2.700)),
  gauntlets: p('M5 9.500A2 2 0 0 1 8.700 8.300 2 2 0 0 1 12.300 7.800 2 2 0 0 1 15.900 8.300 2 2 0 0 1 19.500 9.700V14C19.500 16.600 18 18 16.500 18.500H8.500C6.500 17.500 5 16 5 13.500ZM8 19.800H17V22.500H8Z') + `<path d="M8.700 9V12.500M12.300 8.500V12.500M15.900 9V12.500" fill="none" stroke="#fbf5e6" stroke-width="1.100"/>`,
  book: p('M11.300 6.500C8.500 4.300 5 4 2 4.500V18.500C5 18 8.500 18.300 11.300 20.500ZM12.700 6.500C15.500 4.300 19 4 22 4.500V18.500C19 18 15.500 18.300 12.700 20.500Z'),
};
export const kindSign = k => (SIGN[k] ? `<svg class="kd-sign" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke-linecap="round" stroke-linejoin="round">${SIGN[k]}</svg>` : '');
