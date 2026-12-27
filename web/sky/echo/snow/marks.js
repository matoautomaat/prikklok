// WOLKENTUIN, the snow quest: three small marks on both maps, once somebody told you: the cage, the bowl of the snowman, the lattice window of her home.
import { isStanding } from '../rules/snow.js';
import { PLACES } from './places.js';
const CAGE = [['M9 27V14C9 9 12 6.500 16 6.500S23 9 23 14V27Z', 2.2], ['M13.500 8V27M18.500 8V27', 1.6], ['M16 6.500V3M7.500 27H24.500', 2.2]], BOWL = [['M5 13H27C27 20 22.500 25 16 25S5 20 5 13Z', 2.4], ['M12.500 27.500H19.500', 2.2], ['M16 13C16 9 18 6 21.500 5', 1.8]], PANE = [['M16 4 26.500 10V22L16 28 5.500 22V10Z', 2.2], ['M16 4V28M5.500 10 26.500 22M26.500 10 5.500 22', 1.4]];
const icon = l => `<svg class="sky-i" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${l.map(([d, w]) => `<path d="${d}" style="stroke-width:${w}"/>`).join('')}</svg>`;
export function createMarks({ C, store, save }, { land, state }) {
  const told = k => save.told('sn.' + k), up = () => isStanding(state(), store.now()), make = (id, q, lines, on) => ({ id: 'sn_' + id, x: q.x, z: q.z, icon: icon(lines), lines, on });
  const list = land === 'peak' ? [make('cage', PLACES.cage, CAGE, () => told('hint') && state().e === 0 && !up())] : land === 'isles' ? [make('pal', PLACES.stones, BOWL, () => told('stones') && state().b === 0 && !up()), make('trail', PLACES.trail[0], BOWL, () => told('pal') && !told('stones') && state().b === 0 && !up())] : [make('home', PLACES.open, PANE, up /* the owner: you discover her home yourself, no mark before the palace stands */)];
  (C.marks ||= []).push(...list); return { dispose() { C.marks = C.marks.filter(q => !list.includes(q)); } };
}
