// PRINCESS WINGS on the page of your clothes (echo/you.js): one button for each pair, behind the umbrellas, in its own shape and colours. Whose they are follows from the story (list.js).
// One you do not have has a small lock. A tap shows it on your own figure, on this page only (tryOn): nothing is kept, nobody else sees it, and outside it is gone.
import { WINGS, WING_ID, wingsOf } from './list.js';
import { DRAWN, edge } from './shape.js';
export const ROW = ['Umbrella or wings', '伞或翅膀'], ROWS = WINGS.filter(q => DRAWN[q.id]);
const low = s => s.replace(/^The /, 'the '), SOON = q => [`${q.name[0]}. Unlocks with the story of ${low(q.from[0])}`, `${q.name[1]}：完成${q.from[1]}的故事后解锁`], paths = {}, n = v => +v.toFixed(2);
const path = id => (paths[id] ||= [1, 0].map(i => 'M' + edge(id, i).map(([x, y]) => `${n(x + .03)} ${n(-y)}`).join('L') + 'Z')); // the real outline, metres
const LOCK = '<g transform="translate(1.02 .62)"><circle r=".50" fill="#3a2f28"/><path d="M-.20 -.04V-.16a.20 .20 0 0 1 .40 0V-.04" fill="none" stroke="#fff3d8" stroke-width=".10"/><rect x="-.27" y="-.05" width=".54" height=".36" rx=".07" fill="#fff3d8"/></g>';
export function sign(q, open) {
  const g = `<g fill="url(#wg-${q.id})" stroke="${q.dot[1]}" stroke-width=".05" stroke-linejoin="round">${path(q.id).map(d => `<path d="${d}"/>`).join('')}</g>`;
  return `<svg viewBox="-1.84 -1.42 3.68 2.84" aria-hidden="true" style="width:42px;height:38px"><defs><radialGradient id="wg-${q.id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1.7"><stop offset=".1" stop-color="${q.dot[0]}"/><stop offset="1" stop-color="${q.dot[1]}"/></radialGradient></defs><g${open ? '' : ' style="filter:brightness(.9) saturate(.85)"'}>${g}<g transform="scale(-1 1)">${g}</g></g>${open ? '' : LOCK}</svg>`;
}
export function wingRow(look, state, ask, of, esc) {
  const got = wingsOf(state); return ROWS.map(q => { const has = got.includes(q.id), lock = of([', locked', '，未解锁']); return `<button type="button" class="sky-wear is-wing${has ? '' : ' is-shut'}" data-wing="${q.id}" ${has ? `aria-pressed="${look.wing === q.id}"` : `aria-expanded="${ask === 'w:' + q.id}" style="opacity:1"`} aria-label="${esc(of(q.name) + (has ? '' : lock))}"><i style="background-image:none;display:grid;place-items:center">${sign(q, has)}</i></button>`; }).join('');
}
export const wingName = (look, of) => (WING_ID[look.wing] ? of(WING_ID[look.wing].name) : ''), wingHow = (ask, state, of) => { const q = ask?.startsWith('w:') && WING_ID[ask.slice(2)]; return q && !wingsOf(state).includes(q.id) ? of(q.soon ? SOON(q) : q.how.map((h, i) => q.name[i] + (i ? '：' : '. ') + h)) : ''; };
// a tap on one -> { look, ask, near }: what changes; again on the one you wear: back to your umbrella
export function wingTap(id, look, state, ask) { if (!WING_ID[id]) return null; if (!wingsOf(state).includes(id)) { const open = ask !== 'w:' + id; return { ask: open ? 'w:' + id : '', near: open ? 'wings' : null }; } const on = look.wing === id; return { ask: '', look: { wing: on ? '' : id }, near: on ? 'umbrella' : 'wings' }; }
export function tryOn(w, ask) { const c = w?.people?.list?.get?.('me'), id = ask?.startsWith?.('w:') ? ask.slice(2) : ''; if (!c || (c.trying || '') === id) return; c.trying = id; w.people.dress(c, c.look); }
export function showWings(w, on) { const c = w?.people?.list?.get?.('me'); if (c) c.showing = !!on; } // on this page they lie on your back; outside only who flies shows them (wings.js)
