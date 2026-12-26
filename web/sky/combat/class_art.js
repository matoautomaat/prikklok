// The three classes of a skill, the same everywhere: on the page of your skills, in your bar and on the buttons of a fight.
// Each has a colour, a frame of its own shape and a sign, so that nobody has to tell them apart by colour alone.
//   basic: green, a round frame, one chevron · medium: blue, six corners, two chevrons · ultimate: gold, a star of eight points, a star
export const CLASS_LOOK = { basic: { color: '#2f8a55', light: '#8fe3ae' }, medium: { color: '#2a6fb3', light: '#8fc9ff' }, ultimate: { color: '#a8650a', light: '#ffd062' } };
const ring = (n, a, b, turn) => Array.from({ length: n }, (_, i) => { const r = i % 2 ? b : a, w = turn + i * 2 * Math.PI / n; return `${(38 + r * Math.sin(w)).toFixed(1)} ${(38 - r * Math.cos(w)).toFixed(1)}`; }).join('L');
const EDGE = { basic: 'M38 7.500a30.500 30.500 0 1 0 .01 0Z', medium: `M${ring(6, 35, 35, Math.PI / 6)}Z`, ultimate: `M${ring(16, 37, 30.5, 0)}Z` };
const SIGN = { basic: 'M7 14.500 12 9.500 17 14.500', medium: 'M7 12 12 7 17 12M7 17.500 12 12.500 17 17.500', ultimate: 'M12 5.200 14 9.800 19 10.300 15.200 13.600 16.400 18.500 12 15.900 7.600 18.500 8.800 13.600 5 10.300 10 9.800Z' };
// round a sign whose own circle is 58 of these 76 wide
export const frameArt = c => (EDGE[c] ? `<svg class="cl-frame" viewBox="0 0 76 76" aria-hidden="true" fill="none" stroke-linejoin="round"><path d="${EDGE[c]}" stroke="#14202c" stroke-width="5.500"/><path d="${EDGE[c]}" stroke="${CLASS_LOOK[c].light}" stroke-width="3"/></svg>` : '');
export const classSign = c => (SIGN[c] ? `<svg class="cl-sign" viewBox="0 0 24 24" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="11" fill="${CLASS_LOOK[c].color}" stroke="#fbf5e6" stroke-width="1.600"/><path d="${SIGN[c]}" fill="${c === 'ultimate' ? '#fff' : 'none'}" stroke="#fff" stroke-width="${c === 'ultimate' ? .8 : 2.600}"/></svg>` : '');
