// What stands out on both maps (minimap.js, map.js): the travel ship, and the animals you can tame. An animal joins you at its home (rules/habitat.js), so there it is on the map, with its own head,
// painted from its own model (tests/sky/tools/animal_icons.cjs writes assets/animal_icons.webp). Once it is yours it leaves the small map; on the big one it stays, small and pale with a heart.
//   animalsOf(land, state)  [{ id, x, z, area, mine }]      animalIcon(id)  html      SHIP  html
//   bossesOf(C)  [{ id, x, z, name: [en, zh], level }]     BOSS  html     drawBoss(g, x, y, r)   the giants of a land: where they live, always to be found
//   drawShip(g, x, y, r)     drawAnimal(g, q, x, y, r, again)   r: half its size in dots; again: called when the picture has come in
import { HABITAT, homeOf } from './rules/habitat.js';
import { BY_ID, FAMILIES } from './rules/species.js';

const IDS = ['vonkel', 'theepo', 'porsela', 'zijdra', 'bambas', 'mosso', 'vliero', 'tingel', 'dakko', 'geodor', 'lumi', 'inkra', 'kwaki', 'zegella', 'lotil', 'snippo', 'trommo', 'oeli', 'lampio', 'sleet'], CELL = 96;
export const hasIcon = id => IDS.includes(id), tint = id => FAMILIES[BY_ID[id].family].color;
export const animalIcon = id => { const i = IDS.indexOf(id); return `<i class="sky-animal" style="background-position:${i % 5 * 25}% ${Math.floor(i / 5) * 100 / 3}%"></i>`; };
export const homeAt = id => { const q = HABITAT[id]; return q && { id, land: q.land, x: q.at[0], z: q.at[1], area: q.area }; };
export function animalsOf(land, s) { const have = new Set((s?.creatures || []).map(c => c.species)); return IDS.map(homeAt).filter(q => q?.land === land).map(q => ({ ...q, mine: have.has(q.id) || homeOf(s?.homes, q.id).n > 0 })); }

// the ship of the harbour: a brown hull, two full sails. [the lines, the colour]
const HULL = [['M15 3.500C21 5.500 24.500 10.500 24.800 17L15 18Z', '#ff6a45'], ['M13 6.500C8.500 9 6 12.500 5.600 17.500L13 18Z', '#fff0c8'], ['M2.500 18.800C8 21 23 21 29.800 17.200L26.600 25.400C26 26.900 25 27.600 23.400 27.600H9.800C7.800 27.600 6.400 26.800 5.400 25Z', '#d08a45'], ['M4.200 22.300C10 24 22 24 28 21.500', '']], INK = '#3a1f0c';
export const SHIP = `<svg viewBox="0 0 32 32" aria-hidden="true" stroke="${INK}" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round">${HULL.map(([d, c]) => `<path d="${d}" fill="${c || 'none'}"/>`).join('')}</svg>`;
export function drawShip(g, x, y, r) { // a blue round with a golden ring: nothing else on the map is as big
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#1d6fa8'; g.shadowColor = 'rgba(20,40,60,.45)'; g.shadowBlur = r * 0.35; g.shadowOffsetY = r * 0.12; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = r * 0.3; g.strokeStyle = '#f0b23c'; g.stroke(); g.lineWidth = r * 0.13; g.strokeStyle = '#fffaea'; g.stroke();
  g.translate(x - r * 0.86, y - r * 0.9); g.scale(r * 1.72 / 32, r * 1.72 / 32); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 1.7; g.strokeStyle = INK; for (const [d, c] of HULL) { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p); } g.stroke(p); } g.restore();
}

// the giants: a red round with two horns. On the big map with a name and a level, on the small one only when it is near. Not the lady of the haunted house: she is there only in her story
const HORNS = ['M6.500 5C5 11 7 15 11.500 16.500L13 12.500C10 11.500 8 9 6.500 5Z', 'M25.500 5C27 11 25 15 20.500 16.500L19 12.500C22 11.500 24 9 25.500 5Z', 'M9 15C9 11 12 9.500 16 9.500C20 9.500 23 11 23 15C23 20 20 27 16 27C12 27 9 20 9 15Z'], EYES = 'M11.800 16.200L15 18.200M20.200 16.200L17 18.200', RED = '#a8282f', BONE = '#fff0d4';
export const BOSS = `<svg viewBox="0 0 32 32" aria-hidden="true" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round">${HORNS.map(d => `<path d="${d}" fill="${BONE}"/>`).join('')}<path d="${EYES}" fill="none" stroke-width="2.600"/></svg>`;
const short = ([en, zh]) => [en.split(',')[0], zh.split('·').at(-1)];
export const bossesOf = C => (C.key === 'haunt' ? [] : C.guards || []).filter(q => q.giant).map(q => ({ id: q.id, x: q.x, z: q.z, name: short(q.name), level: q.team?.[0]?.[1] || 0 }));
export function drawBoss(g, x, y, r) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = RED; g.shadowColor = 'rgba(40,20,20,.45)'; g.shadowBlur = r * 0.35; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = r * 0.17; g.strokeStyle = '#fffaea'; g.stroke();
  g.translate(x - r * 0.84, y - r * 0.84); g.scale(r * 1.68 / 32, r * 1.68 / 32); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 1.5; g.strokeStyle = INK; g.fillStyle = BONE; for (const d of HORNS) { const p = new Path2D(d); g.fill(p); g.stroke(p); } g.lineWidth = 2.6; g.stroke(new Path2D(EYES)); g.restore();
}

let pic = null; const late = new Set();
function picture(again) { if (!pic) { pic = new Image(); pic.onload = () => { for (const f of late) f(); late.clear(); }; pic.src = new URL('../assets/animal_icons.webp', import.meta.url).href; } if (pic.complete && pic.naturalWidth) return pic; if (again) late.add(again); return null; }
export function drawAnimal(g, q, x, y, r, again) {
  const i = IDS.indexOf(q.id), p = picture(again); g.save(); if (q.mine) g.globalAlpha = 0.62; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = q.mine ? '#dfe3cf' : tint(q.id); g.shadowColor = 'rgba(40,40,30,.4)'; g.shadowBlur = q.mine ? 0 : r * 0.3; g.fill(); g.shadowColor = 'transparent';
  if (p) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(p, i % 5 * CELL, Math.floor(i / 5) * CELL, CELL, CELL, x - r, y - r, r * 2, r * 2); g.restore(); }
  g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = r * 0.17; g.strokeStyle = '#fffaea'; g.stroke(); g.globalAlpha = 1;
  if (q.mine) { const s = r * 0.075, a = x + r * 0.35, b = y + r * 0.25; g.beginPath(); g.moveTo(a + 6 * s, b + 11 * s); g.bezierCurveTo(a - 5 * s, b + 4 * s, a + 1 * s, b - 4 * s, a + 6 * s, b + 1.5 * s); g.bezierCurveTo(a + 11 * s, b - 4 * s, a + 17 * s, b + 4 * s, a + 6 * s, b + 11 * s); g.fillStyle = '#d6455a'; g.fill(); g.lineWidth = r * 0.1; g.stroke(); }
  g.restore();
}
