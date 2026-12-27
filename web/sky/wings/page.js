// PRINCESS WINGS on the page of your clothes (echo/you.js): one button for each pair, behind the umbrellas. Whose they are follows from the story (list.js).
import { WINGS, WING_ID, wingsOf } from './list.js';
export const ROW = ['Umbrella or wings', '伞或翅膀'];
const SHAPE = 'M15.200 25C14.500 18 11 11 2.500 5.500c-.4 3 .4 5.600 1.800 7.700-.8 0-1.500.1-2.100.4.700 2.300 2.300 4.100 4.200 5.300-.6.100-1.100.4-1.500.8 2.300 3.200 6.300 5.100 10.300 5.300ZM16.800 25c.7-7 4.200-14 12.700-19.500.4 3-.4 5.600-1.800 7.700.8 0 1.500.1 2.100.4-.7 2.300-2.300 4.100-4.200 5.300.6.100 1.100.4 1.500.8-2.300 3.200-6.300 5.100-10.300 5.300Z';
export const sign = (q, open) => `<svg viewBox="0 0 32 32" aria-hidden="true" width="${open ? 42 : 32}" height="${open ? 42 : 32}">${open ? `<defs><linearGradient id="wg-${q.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${q.dot[0]}"/><stop offset="1" stop-color="${q.dot[1]}"/></linearGradient></defs>` : ''}<path d="${SHAPE}" fill="${open ? `url(#wg-${q.id})` : 'currentColor'}"${open ? ` stroke="${q.dot[1]}" stroke-width=".9" stroke-linejoin="round"` : ''}/></svg>`;
export function wingRow(look, state, ask, of, esc) {
  const got = wingsOf(state); return WINGS.map(q => got.includes(q.id) ? `<button type="button" class="sky-wear is-wing" data-wing="${q.id}" aria-pressed="${look.wing === q.id}" aria-label="${esc(of(q.name))}"><i style="background:none;display:grid;place-items:center">${sign(q, true)}</i></button>`
    : `<button type="button" class="sky-wear is-shut" data-wing="${q.id}" aria-expanded="${ask === 'w:' + q.id}" aria-label="?">${sign(q)}</button>`).join('');
}
export const wingName = (look, of) => (WING_ID[look.wing] ? of(WING_ID[look.wing].name) : ''), wingHow = (ask, state, of) => { const q = ask?.startsWith('w:') && WING_ID[ask.slice(2)]; return q && !wingsOf(state).includes(q.id) ? of(q.how) : ''; };
// a tap on one -> { look, ask, near }: what changes; again on the one you wear: back to your umbrella
export function wingTap(id, look, state, ask) { if (!WING_ID[id]) return null; if (!wingsOf(state).includes(id)) return { ask: ask === 'w:' + id ? '' : 'w:' + id }; const on = look.wing === id; return { ask: '', look: { wing: on ? '' : id }, near: on ? 'umbrella' : 'wings' }; }
