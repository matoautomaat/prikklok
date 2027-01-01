// The great Ebbstone Coast on the map (echo/map.js reads C.chart): each country in its own colour, the plank path over the lagoon, and the names of the main places.
import { TONES, toneAt } from './skerry_ground.js';
import { LAMP } from './skerry_plan.js';

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), INK = Object.fromEntries(Object.entries(TONES).map(([k, [c]]) => [k, rgb(c)]));
Object.assign(INK, { snow: rgb('#EEF4FF'), thin: rgb('#D3DDF6'), sk_pines: rgb('#7F9A66') }); for (const k of ['sk_lamp', 'heath_pale', 'heath_deep', 'heath_grass']) INK[k] = rgb('#C3A3CB'); for (const k of ['sk_stones', 'stones_moss', 'stones_heath']) INK[k] = rgb('#A3A88F'); // one calm colour for each country; on paper snow is white, not blue as in its own light
// planks: { x0, z0, x1, z1 }; names: [x, z, English, Chinese]
export const chartOf = ({ planks, den }) => ({ tone: (x, z) => INK[toneAt(x, z)] || INK.sand, planks: [planks], names: [[170, 34, 'Wharf', '码头'], [-60, 47, 'Coral Beach', '珊瑚海滩'], [-83, -204, 'Ice Palace', '冰宫'], [den.x, den.z, 'Skerrok', '礁古蜥'], [LAMP.x, LAMP.z, 'Lighthouse', '灯塔']] });
