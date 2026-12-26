import { SPELL_ART as OLD_ART } from './glyph_spells.js';
import { MORE_ART } from './glyph_spells_more.js';
import { hueOf } from './own_colour.js';
const SPELL_ART = { ...OLD_ART, ...MORE_ART };
// Painted in two inks so the silhouette survives a small button or a dark cooldown.
const art = {
  blade: ['M15 29 34 8 42 6 40 14 19 33Z', 'M16 32 40 8M9 25 23 39M13 35 6 42M8 40l2 2'],
  dodge: ['M27 7a5 5 0 1 0 .01 0Z M23 19 34 23 31 32 24 30Z','M24 19 16 25M31 21 40 27M27 31 33 37 32 44M24 30 18 37 9 37M5 14H16M3 21H12M5 28H11'],
  fire: ['M23 4C26 16 11 16 16 28L10 22C4 48 40 50 39 25L33 13C33 21 29 22 29 22Q29 9 23 4Z','M21 39Q16 34 24 24Q34 34 27 39'],
  lightning: ['M26 4 11 26 22 25 16 44 38 18 26 20 34 4Z','M15 9 6 22 12 20M34 28 41 25 30 39'],
  wind: ['M7 16Q25 23 33 8Q28 22 17 26L22 28Q29 26 37 19Q30 34 10 34L15 28Q8 25 7 16Z', 'M15 41Q35 41 41 21M20 10 27 5'],
  ice: ['M24 4 31 16 24 44 17 16Z','M6 14 42 34M6 34 42 14M12 9 13 17 6 21M36 9 35 17 42 21M11 40 13 32 6 29M37 39 35 32 42 29'],
  gravity: ['M36 24A12 12 0 1 1 12 24A12 12 0 1 1 36 24','M6 23C-4 44 45 26 43 14Q41 9 29 12M9 37 19 36M22 6 30 5'],
  shadow: ['M31 6C5 15 26 46 41 25C35 49 6 45 6 24Q6 7 31 6Z','M31 11 33 17 39 19 33 21 31 27 29 21 23 19 29 17Z'],
  light: ['M24 14A10 10 0 1 1 23.900 14Z','M24 4V9M24 39V44M4 24H9M39 24H44M10 10 13.500 13.500M34.500 34.500 38 38M38 10 34.500 13.500M13.500 34.500 10 38'], water: ['M24 4C32 16 38 23 38 31A14 14 0 0 1 10 31C10 23 16 16 24 4Z','M17 31A7 7 0 0 0 24 38'], // BAG: their own sign
  shield: ['M24 5Q31 10 40 10Q40 34 24 43Q8 34 8 10Q15 10 24 5Z','M24 10V36M15 17 25 25 34 16'],
  bow: ['M9 8C16 9 28 16 30 18Q38 28 40 40Q30 26 26 24Q21 17 9 8Z','M9 8 7 41 40 40M7 41 40 8 38 15M40 8 32 9'],
  staff: ['M32 4 43 14 33 23 23 14Z','M25 21 6 41M34 28Q19 27 19 11M10 31 16 37'],
  wand: ['M34 4 37 11 44 14 37 17 34 24 31 17 24 14 31 11Z', 'M30 18 8 40M5 37 11 43M14 12 17 15M40 28 43 31M20 6V10'],
  spear: ['M29 12 43 5 36 20 29 23 25 19Z','M27 21 6 43M20 20 29 29'],
  greatsword: ['M11 29 32 7 45 3 41 16 19 37Z', 'M20 28 36 12M5 25 23 43M12 36 5 43M3 40 8 45'],
  katana: ['M14 31Q34 23 43 4Q43 27 19 36Z', 'M22 30Q34 24 40 12M11 28 22 39M15 34 5 44M8 37 12 41'],
  dual: ['M13 32 32 10 42 4 38 15 19 38ZM35 32 16 10 6 4 10 15 29 38Z', 'M9 30 21 42M39 30 27 42M14 37 8 43M34 37 40 43'],
  gauntlets: ['M11 21Q10 12 17 12Q20 7 25 10Q30 7 33 12Q40 12 39 20L38 29Q36 34 32 35L33 44H16L17 35Q11 31 11 21Z', 'M18 13V20M25 11V20M32 13V20M11 24Q20 20 25 26L20 31M16 39H32'],
  hammer: ['M23 3 45 25 36 34 14 12Z','M25 23 7 41M20 27 12 37M20 16 29 7M33 29 41 21'],
  book: ['M5 10 21 14 24 18 27 14 43 10 43 36 26 40 22 40 5 36Z','M24 18V40M9 18 18 21M9 24 18 27M30 22 39 19M30 28 39 25'],
  ring: ['M24 4 33 12 24 19 15 12Z','M15 15A15 15 0 1 0 33 15M18 20A10 10 0 1 0 30 20'],
  helm: ['M6 24Q6 5 24 6Q42 5 42 24L39 39 31 42 30 27 26 30 24 37 20 30 16 27 16 42 9 39Z','M9 22 21 25M27 25 39 22M24 6V20'],
  profile: ['M8 43Q10 35 19 33L20 30C12 28 14 18 14 18L9 20Q7 7 23 6L20 3Q36 4 38 17L35 16 35 26 29 31 30 34Q39 34 41 43Z','M14 20Q24 19 27 12L34 18M21 23h1M30 22h1M18 35l8 6 6-5'],
};
const hues = { lightning: '#80ccff', fire: '#ff9257', wind: '#76f4c7', ice: '#8ceaff', gravity: '#d3a6ff', shadow: '#cba9ff', shield: '#fadd8a', light: '#ffe996', water: '#7fe0ff', physical: '#ffc36b', defence: '#ffe398' };
for (const [id, a] of Object.entries(SPELL_ART)) art['spell' + id] = a;
export function glyph(k, color, decoration = 0) {
  const [ink, line] = art[k] || art[({ offhand:'shield', helmet:'helm', cloak:'wind', necklace:'ring', chest:'shield', boots:'wind', artifact:'gravity', gloves:'fire' })[k]] || art.blade;
  return `<svg class="rt-art" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#fff9db" stroke-linecap="round" stroke-linejoin="round"><path fill="${color || hues[k] || '#f4c56f'}" stroke-width="1.15" d="${ink}"/><path stroke-width="2.4" d="${line}"/>${decoration ? '<path stroke-width="2.5" d="' + ['M5 11 9 6','M5 11 9 6M4 17 14 5','M8 4V12M4 8H12','M8 4 12 8 8 12 4 8Z'][decoration % 4] + '"/>' : ''}</svg>`;
}
// The colour a spell shows: that of its element, only the river of light is blue.
export const toneOf = s => s.id === 53 ? 'water' : s.element;
// who: who casts it. The three of a character have his own colour in his own hands (own_colour.js).
export const skillArt = (s, who) => glyph(SPELL_ART[s.id] ? 'spell' + s.id : s.element, hueOf(who, s.id) || hues[toneOf(s)]);
