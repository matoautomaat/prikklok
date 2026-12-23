// the sign of a family: one simple shape, readable at 18 points (duel_ui.js, duel_info.js)
export const svg = (d, line = '') => `<svg class="sky-i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${d}"/>${line ? `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="${line}"/>` : ''}</svg>`;
const petals = [0, 1, 2, 3, 4].map(i => { const a = i * Math.PI * 0.4 - Math.PI / 2, x = 12 + Math.cos(a) * 5, y = 12.3 + Math.sin(a) * 5, n = v => v.toFixed(2); return `M${n(x - 3.9)} ${n(y)}a3.900 3.900 0 1 0 7.800 0a3.900 3.900 0 1 0-7.800 0Z`; }).join('');
export const SIGNS = { // the sign of a family: one simple shape, readable at 18 points
  ember: svg('M12.500 1.500c.6 4.300 6.300 6.400 6.300 12.800a6.800 6.800 0 0 1-13.600 0c0-2.500 1.100-4.300 2.500-5.500.2 1.700.8 2.700 1.900 3.100C9.200 8 9.900 4.300 12.500 1.500Z'), bloom: svg(petals),
  stone: svg('M7.200 3.500h9.600L21.500 9.500 12 21.500 2.500 9.500Z'), storm: svg('', 'M3 8.500h9.500a2.800 2.800 0 1 0-2.700-3.500M3 12.700h14.500a3 3 0 1 1-2.900 3.800M3 17h6.500'),
  tide: svg('M12 2c4.200 5.300 6.900 8.500 6.900 12.300a6.900 6.900 0 0 1-13.800 0C5.100 10.500 7.800 7.300 12 2Z'), dusk: svg('M14.500 2.500A9.600 9.600 0 1 0 21.700 15 8.200 8.200 0 0 1 14.500 2.500Z'), none: svg('', 'M8 17c-3-2.500 1.500-4.500 0-8M12.500 17c-3-3.500 1.500-6 0-11M17 17c-3-2.500 1.500-4.500 0-8M5 20.500h14'),
};
