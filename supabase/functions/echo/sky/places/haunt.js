// WOLKENTUIN, the lands: the haunted house on its own lion turtle. Half an old Flemish mansion, half a Chinese one, in a garden where it is always
// dusk. This file is the plan: rooms, doors, stairs, candles, ghosts, all plain numbers. The course (what you stand on and bump into) is made from
// it here, the picture from the same numbers in art/sky/haunt.py, and echo/haunt.js brings it to life.
// x east, z south (the gate), y up. The front door looks to +z.
import { Math } from '../combat/rt_exact.js'; // SPEED: the same last digit on every phone
import { createKit, hideFood, PARK } from '../kit.js'; // PARK: a game left open from before the parks misses it, so the crossing stops on the jetty (travel.js: fail) and not halfway
import { lay } from './discover.js';
import { turtle, lawn } from './turtle.js';
import { shore } from './rim.js';
import { harbour } from './harbour.js'; // ship
import { layFoes } from './foes.js';
import { GIANT } from '../echo/rules/giants.js';

export const WORLD = 1, PACK = null, PIECES = {}; // the house has a pack of its own, assets/haunt.pack: echo/haunt.js loads it when you come

// ------------------------------------------------------------------ the plan
export const LEVEL = { cellar: -3.6, ground: 0.6, first: 5.0, attic: 9.2 };
const G = LEVEL.ground, F = LEVEL.first, A = LEVEL.attic, B = LEVEL.cellar;
// inner sides of every room: x0 x1 z0 z1 y0 y1. free: sides without a wall
export const ROOMS = {
  hall:    { x0: -5, x1: 5, z0: -20, z1: -8, y0: G, y1: 8.8 },
  dining:  { x0: -15, x1: -5.3, z0: -17, z1: -8, y0: G, y1: 4.6 },
  kitchen: { x0: -15, x1: -5.3, z0: -26, z1: -17.3, y0: G, y1: 4.6 },
  library: { x0: 5.3, x1: 15, z0: -17, z1: -8, y0: G, y1: 4.6 },
  music:   { x0: 5.3, x1: 15, z0: -26, z1: -17.3, y0: G, y1: 4.6 },
  back:    { x0: -5, x1: 5, z0: -26, z1: -20.3, y0: G, y1: 4.6 },
  west:    { x0: -15, x1: -5.3, z0: -20, z1: -18, y0: F, y1: 9.2 },          // the stairs to the attic
  run1:    { x0: 5.3, x1: 7.7, z0: -20.3, z1: -17.7, y0: F, y1: 8.7, free: 'e' }, // the corridor: every piece a little lower and narrower than the one before
  run2:    { x0: 7.7, x1: 10.1, z0: -20.15, z1: -17.85, y0: F, y1: 8.3, free: 'ew' },
  run3:    { x0: 10.1, x1: 12.5, z0: -20.0, z1: -18.0, y0: F, y1: 7.9, free: 'ew' },
  run4:    { x0: 12.5, x1: 15, z0: -19.86, z1: -18.14, y0: F, y1: 7.55, free: 'w' },
  child:   { x0: 5.3, x1: 15, z0: -17, z1: -8, y0: F, y1: 8.8 },
  attic:   { x0: -15, x1: 6, z0: -23.5, z1: -10.5, y0: A, y1: 15.2, knee: 1.6 },
  nook:    { x0: -3.4, x1: 3.4, z0: -10.5, z1: -8.3, y0: A, y1: 14.4, knee: 2.0 },   // the front gable with the round window
  jars:    { x0: -15, x1: -4.6, z0: -26, z1: -18.2, y0: B, y1: 0.2 },
  vault:   { x0: -15, x1: -4.6, z0: -17.9, z1: -8.6, y0: B, y1: 0.2 },
  down:    { x0: -4.6, x1: 3.2, z0: -26, z1: -24, y0: B, y1: 0.2, free: 'w' },      // the stairs to the cellar
  trench:  { x0: -10, x1: -8, z0: -8.3, z1: -0.6, y0: B, y1: 0.0, free: 's', open: true }, // from the cellar up into the garden, under the open sky
};
// doors: the middle of the hole; ax: the direction you walk through; w, h: the hole; deep: how thick the wall is there; a, b: the rooms at the low and the high side
const door = (id, a, b, x, z, y, ax, w, h, o = {}) => ({ id, a, b, x, z, y, ax, w, h, deep: 0.3, ...o });
export const DOORS = [
  door('front', 'hall', 'garden', 0, -7.85, G, 'z', 2.3, 3.1, { front: true }),
  door('dining', 'dining', 'hall', -5.15, -12.5, G, 'x', 1.9, 2.8), door('library', 'hall', 'library', 5.15, -12.5, G, 'x', 1.9, 2.8),
  door('back', 'back', 'hall', 3.2, -20.15, G, 'z', 1.8, 2.7), door('kitchen', 'kitchen', 'dining', -12, -17.15, G, 'z', 1.8, 2.7),
  door('scullery', 'kitchen', 'back', -5.15, -22, G, 'x', 1.8, 2.7), door('music', 'back', 'music', 5.15, -22, G, 'x', 1.8, 2.7),
  door('secret', 'music', 'library', 12, -17.15, G, 'z', 1.8, 2.7, { secret: true }),
  door('west', 'west', 'hall', -5.15, -19, F, 'x', 1.7, 2.7), door('run', 'hall', 'run1', 5.15, -19, F, 'x', 1.7, 2.7),
  door('child', 'run2', 'child', 8.9, -17.425, F, 'z', 1.8, 2.7, { deep: 0.85 }),
  door('jars', 'jars', 'vault', -10, -18.05, B, 'z', 1.8, 2.6), door('hatch', 'vault', 'trench', -9, -8.45, B, 'z', 1.8, 2.6, { locked: true }),
];
// windows: room, side, middle along that side, width, sill, top (from the floor)
export const WINDOWS = [
  ['hall', 's', 0, 3.6, 4.6, 7.4], ['hall', 's', -3.5, 1.3, 1.0, 3.4], ['hall', 's', 3.5, 1.3, 1.0, 3.4],
  ['dining', 's', -12.6, 1.6, 0.9, 3.4], ['dining', 's', -8, 1.6, 0.9, 3.4], ['dining', 'w', -12.5, 1.8, 0.9, 3.4],
  ['library', 's', 8, 1.6, 0.9, 3.4], ['library', 's', 12.6, 1.6, 0.9, 3.4],
  ['kitchen', 'w', -21.5, 1.6, 1.1, 3.0], ['kitchen', 'n', -10, 1.6, 1.3, 3.0], ['music', 'e', -21.6, 2.4, 0.5, 3.6], ['music', 'n', 10, 1.6, 0.9, 3.4],
  ['child', 's', 8, 1.6, 0.8, 3.1], ['child', 's', 12.6, 1.6, 0.8, 3.1], ['back', 'n', 0, 1.6, 1.4, 3.4],
];
export const STAIRS = [ // from the foot to the head: x z y, x z y, half the width
  { id: 'main', a: [0, -11.2, G], b: [0, -18, F], w: 1.5 }, { id: 'attic', a: [-6.3, -19, F], b: [-13.7, -19, A], w: 1.0 },
  { id: 'cellar', a: [-4.6, -25, B], b: [3.2, -25, G], w: 1.0 }, { id: 'out', a: [-9, -8.1, B], b: [-9, -0.6, 0], w: 1.0 }, { id: 'porch', a: [0, -3.4, 0], b: [0, -4.9, G], w: 2.6 },
];
export const PORCH = { x0: -3.4, x1: 3.4, z0: -7.7, z1: -4.9, y: G }, ROUND = { x: 0, y: 11.75, z: -8.3, r: 1.35 }; // the window in the gable
export const SEAT = { x: 0, y: 74, z: -112, r: 17 }; // THE UNINVITED: the round floor at the top of the dream (echo/rose/places.js: arena), the empty chair in the middle of it. High in the open air: nobody comes there on foot
export const LAND = lawn(1), POND = { x: 17, z: 5, r: 5.6, y: -0.28 }, GATE = { x: 0, z: 23, w: 3.4 };
// the five candles, from the cellar to the attic: where the candle stands (y: its foot) and where you stand to light it
export const CANDLES = [
  { id: 'vault', room: 'vault', x: -13.6, y: B + 0.95, z: -10.2 }, { id: 'library', room: 'library', x: 11.2, y: G + 0.82, z: -13.4 }, { id: 'music', room: 'music', x: 12.6, y: G + 1.02, z: -23.6 },
  { id: 'child', room: 'child', x: 13.9, y: F + 0.95, z: -12.6 }, { id: 'attic', room: 'nook', x: 1.9, y: A + 0.62, z: -9.2 },
];
export const WARMS = { vault: ['jars', 'vault', 'down', 'trench'], library: ['library', 'hall'], music: ['music', 'back', 'kitchen'], child: ['child', 'run1', 'run2', 'run3', 'run4'], attic: ['attic', 'nook', 'west'] }; // which rooms a candle brings back to life; the dining room waits for all five
export const TABLE = { x: -10.2, z: -12.7, hx: 3.1, hz: 0.72, y: G + 0.78 };
export const SEATS = [ // yaw: where you look. The first one is for you, the others are for the ghosts
  { x: -6.45, z: -12.7, yaw: -Math.PI / 2, you: true }, { x: -8, z: -14.05, yaw: 0 }, { x: -8, z: -11.35, yaw: Math.PI }, { x: -10.2, z: -14.05, yaw: 0 }, { x: -10.2, z: -11.35, yaw: Math.PI }, { x: -12.4, z: -14.05, yaw: 0 }, { x: -12.4, z: -11.35, yaw: Math.PI }, { x: -13.95, z: -12.7, yaw: Math.PI / 2 },
].map(s => ({ ...s, y: G }));
// what stands in the rooms and stops you: x z half sizes, bottom, height; yaw only for the picture. The model has the same name in the pack
// what stands under a dust sheet (ghostsheet() in art/sky/haunt.py): x z, half its width and depth, y, h. You walked through all three
export const SHEETS = [[-9.5, -21.4, 0.7, 0.6, A, 1.15], [-12.6, -13.2, 0.9, 0.7, A, 0.9], [6.6, -19.4, 0.5, 0.5, G, 1]];
export const THINGS = [
  ['table', TABLE.x, TABLE.z, 3.1, 0.72, G, 0.8], ['sideboard', -14.55, -9.6, 0.4, 1.1, G, 1.0, 1.571], ['hearth', -8.9, -16.7, 1.35, 0.32, G, 2.4],
  ['clock', -4.6, -9.6, 0.36, 0.42, G, 2.5, 1.571], ['armour', 4.5, -9.4, 0.4, 0.4, G, 1.9, -1.571],
  ['shelf', 14.7, -10, 0.3, 1.5, G, 3.0, -1.571], ['shelf', 14.7, -14.6, 0.3, 1.5, G, 3.0, -1.571], ['shelf', 7.4, -16.7, 1.5, 0.3, G, 3.0], ['shelf', 5.65, -9.6, 0.3, 1.5, G, 3.0, 1.571], ['desk', 11.2, -13.4, 0.95, 0.5, G, 0.8], ['armchair', 8.1, -11, 0.45, 0.45, G, 0.9, 0.7], ['globe', 13.2, -9, 0.42, 0.42, G, 1.1],
  ['stove', -10.2, -25.6, 1.3, 0.4, G, 2.0], ['worktop', -9.6, -21.4, 1.3, 0.6, G, 0.9], ['dresser', -14.6, -24.6, 0.35, 1.1, G, 2.2, 1.571], ['sink', -14.6, -19.2, 0.35, 0.8, G, 0.9, 1.571],
  ['piano', 12.6, -23.9, 1.15, 0.95, G, 1.0], ['harp', 7.0, -25, 0.4, 0.55, G, 1.7], ['sofa', 9.5, -18.0, 1.1, 0.42, G, 0.9],
  ['bed', 13.6, -15.3, 1.05, 0.7, F, 0.7], ['dollhouse', 14.3, -12.6, 0.5, 0.7, F, 0.92, -1.571], ['rocker', 7.2, -9.6, 0.4, 0.5, F, 0.9, 0.6], ['toybox', 6.0, -14.6, 0.4, 0.6, F, 0.55, 1.571], ['horse', 10.4, -10.2, 0.3, 0.6, F, 0.8, 0.9],
  ['trunk', -3.6, -21.6, 0.65, 0.42, A, 0.6], ['trunk', 3.6, -21.9, 0.65, 0.42, A, 0.6], ['trunk', 4.9, -14.2, 0.42, 0.65, A, 0.6, -1.571], ['trunk', -4.4, -11.6, 0.65, 0.42, A, 0.6, 3.1416], ['mannequin', -2.2, -22.4, 0.3, 0.3, A, 1.6], ['mirror', 5.5, -18.2, 0.2, 0.6, A, 1.9, -1.571], ['stool', 1.9, -9.2, 0.3, 0.3, A, 0.6],
  ['armchair', -8.4, -21.9, 0.45, 0.45, A, 0.9, 0.5], ['mannequin', -9.8, -12.2, 0.3, 0.3, A, 1.6], ['mannequin', -11.2, -11.7, 0.3, 0.3, A, 1.6], ['trunk', -12.6, -21.8, 0.65, 0.42, A, 0.6, 0.12], ['globe', -7.6, -11.8, 0.42, 0.42, A, 1.1], ['harp', -14.2, -20.8, 0.4, 0.55, A, 1.7, 0.9], ['barrel', 2.4, -11.6, 0.5, 0.5, A, 0.95], ['horse', 0.6, -22.2, 0.3, 0.6, A, 0.8, 0.5],
  ['rack', -14.6, -21.6, 0.4, 2.6, B, 2.2, 1.571], ['rack', -9.8, -25.65, 2.6, 0.4, B, 2.2], ['bigjar', -6.0, -19.4, 0.55, 0.55, B, 1.3], ['bigjar', -7.3, -19.2, 0.5, 0.5, B, 1.2], ['bigjar', -5.6, -20.8, 0.5, 0.5, B, 1.2],
  ['barrel', -13.6, -10.2, 0.5, 0.5, B, 0.95], ['barrel', -14.4, -11.6, 0.5, 0.5, B, 0.95], ['barrel', -5.3, -9.5, 0.5, 0.5, B, 0.95], ['barrel', -5.3, -10.7, 0.5, 0.5, B, 0.95], ['rack', -14.6, -15, 0.4, 2.0, B, 2.2, 1.571], ['pier', -9.8, -13.2, 0.42, 0.42, B, 3.8], ['pier', -9.8, -22, 0.42, 0.42, B, 3.8],
];
// ------------------------------------------------------------------ the garden: name, x, z, yaw, size
const R0 = s => { let a = s; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
export const GROVE = (() => { const r = R0(77), l = [], keep = (x, z, d) => l.every(q => Math.hypot(q[1] - x, q[2] - z) > d); const away = (x, z) => Math.abs(x) > 4.5 && !(Math.abs(x) < 19 && z < -1) && Math.hypot(x - POND.x, z - POND.z) > 8.5 && !(x > -13 && x < -5 && z < 3);
  for (const q of [['tree_a', -8.5, 13, 0.4, 1.15], ['tree_b', 9.5, 16, 2.1, 1.05], ['tree_a', 25, 8, 3.2, 1.3], ['tree_b', -17, 3, 1.1, 1.25], ['tree_b', 21, -8, 4.4, 1.2], ['tree_a', -21, -12, 5.2, 1.3], ['tree_a', -12, 30, 2.6, 1.1], ['tree_b', 13, 31, 0.2, 1.2]]) l.push(q);
  for (let i = 0; i < 400 && l.length < 26; i++) { const a = r() * 6.283, d = 20 + r() * 24, x = Math.cos(a) * d * 1.15, z = 2 + Math.sin(a) * d; if (away(x, z) && inland(x, z) < -3 && keep(x, z, 7)) l.push([r() < 0.5 ? 'tree_a' : 'tree_b', x, z, r() * 6.283, 0.9 + r() * 0.6]); } return l; })();
function inland(x, z) { let d = 1e9; for (const [bx, bz, r] of LAND) d = Math.min(d, Math.hypot(x - bx, z - bz) - r); return d; }
export const STONES = [[-2.6, 19], [2.6, 14.5], [-2.7, 9.5], [2.7, 4], [-4.6, -2.6], [4.6, -2.6], [11.5, 9.5], [21.6, 0.6]]; // stone lanterns
export const FENCE = [-1, 1].flatMap(s => Array.from({ length: 9 }, (_, i) => ({ x: s * (4.1 + i * 2.4), z: GATE.z + Math.sin(i * 0.9) * 0.18 })));

// ------------------------------------------------------------------ the ghosts, as creatures: for the duels, and later in the book of creatures
export const GHOSTS = [
  { key: 'lampion', kind: 'lantern', name: ['Lantern Ghost', '灯笼鬼'], element: 'fire', shy: true, likes: 'dumpling', size: 1.2, voice: 'hoo', hp: 40, power: 9, speed: 8, moves: ['flicker', 'warm', 'boo'], about: ['Afraid of the dark. That is why it glows.', '它怕黑，所以会发光。'] },
  { key: 'sluier', kind: 'lady', name: ['Mist Lady', '雾夫人'], element: 'water', shy: false, likes: 'crystal', size: 2.3, voice: 'ooh', hp: 58, power: 12, speed: 6, moves: ['mist', 'chill', 'sigh'], about: ['Has looked for her fan for a hundred years.', '她找扇子找了一百年。'] },
  { key: 'knipoog', kind: 'imp', name: ['Winky', '眨眼小鬼'], element: 'wind', shy: false, likes: 'crystal', size: 0.85, voice: 'hihi', hp: 32, power: 8, speed: 12, moves: ['tickle', 'hide', 'boo'], about: ['Hides socks. Always just one.', '专门藏袜子，每次只藏一只。'] },
  { key: 'schuifel', kind: 'follower', name: ['Shuffler', '跟影'], element: 'dark', shy: true, likes: 'dumpling', size: 2.35, voice: '...', hp: 64, power: 14, speed: 4, moves: ['creep', 'freeze', 'shadow'], about: ['Only moves when you are not looking.', '你不看它，它才会动。'] },
  { key: 'butler', kind: 'butler', name: ['Mister Silver', '银管家'], element: 'light', shy: false, likes: 'crystal', size: 1.85, voice: 'ahem', hp: 60, power: 11, speed: 7, moves: ['polish', 'serve', 'bow'], about: ['Sets the table every evening.', '每晚都会摆好餐桌。'] },
];

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 11, level }), { C } = K; C.seed = WORLD; C.open = true;
  C.homes = []; C.finds = []; C.stones = []; C.perches = []; C.spots = []; C.wonders = []; C.trails = []; C.guards = []; C.ghosts = GHOSTS;
  C.live = ['./echo/haunt.js', 'createHaunt']; C.texts = TEXTS;
  const none = { look: 'none' }, wall = (x0, x1, z0, z1, y0, y1, o = {}) => (x1 - x0 > 0.02 && z1 - z0 > 0.02 && y1 - y0 > 0.02 ? K.box((x0 + x1) / 2, y1, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, { ...none, h: y1 - y0, wall: true, ...o }) : null);
  // ---- the garden: one lawn with a hole where the cellar is
  const g = K.land({ x: 0, y: 0, z: 0, blobs: [...LAND, ...shore('haunt', 3.5, 4.5)], hills: [[POND.x, POND.z, POND.r + 2.6, -0.95], [-30, 14, 13, 1.7], [33, -20, 14, 1.9], [-28, -26, 12, 1.4], [28, 24, 10, 1.1]], h: 7, ragged: 0.6 }); g.area = 'haunt';
  { const sd = g.sd, box = (x, z, x0, x1, z0, z1) => Math.max(x0 - x, x - x1, z0 - z, z - z1); g.sd = (x, z) => Math.max(sd(x, z), -box(x, z, -15.2, 15.2, -26.2, -7.9), -box(x, z, -10.15, -7.85, -9, -0.55)); }
  K.water(POND.x, POND.y, POND.z, [[0, 0, POND.r], [-3.2, 2.2, 3.6], [3, -2.4, 3.4]]);
  K.path(3, [0, 52], [0, 45], [0.4, 34], [0, 23], [-0.9, 15], [0.8, 7], [0, -3.2]); K.path(1.8, [0.6, 8], [6, 8.6], [10.4, 7]); K.path(1.6, [-0.5, 3], [-5.5, 3.4], [-9, 0.4]);
  // ---- the house: floors, walls with their holes, ceilings
  const T = 0.3, half = 0.15, inner = new Set(); for (const d of DOORS) if (d.a !== 'garden' && d.b !== 'garden') { inner.add(d.a); inner.add(d.b); }
  const slab = (x0, x1, z0, z1, y, h = 0.36) => wall(x0, x1, z0, z1, y - h, y, { look: 'none', floor: undefined });
  for (const [name, r] of Object.entries(ROOMS)) {
    if (name === 'attic' || name === 'nook') continue; const free = r.free || '';
    const out = name === 'trench' ? 0.25 : half;
    for (const side of 'nsew') { if (free.includes(side)) continue;
      const ns = side === 'n' || side === 's', at = side === 'n' ? r.z0 : side === 's' ? r.z1 : side === 'e' ? r.x1 : r.x0, sg = side === 'n' || side === 'w' ? -1 : 1, thick = (ns ? at === -26 || at === -8 : Math.abs(at) === 15) ? T : out, lo = ns ? r.x0 - half : r.z0 - half, hi = ns ? r.x1 + half : r.z1 + half;
      const holes = DOORS.filter(d => (d.ax === 'z') === ns && (d.a === name || d.b === name) && Math.abs((ns ? d.z : d.x) - at) < d.deep / 2 + 0.2).map(d => ({ a: (ns ? d.x : d.z) - d.w / 2, b: (ns ? d.x : d.z) + d.w / 2, y0: d.y, y1: d.y + d.h })).sort((p, q) => p.a - q.a); if (name === 'jars' && side === 'e') holes.unshift({ a: ROOMS.down.z0, b: ROOMS.down.z1, y0: r.y0, y1: r.y1 }); // the foot of the cellar stairs: always open
      const put = (a, b, y0, y1) => { const u = Math.min(at, at + sg * thick), v = Math.max(at, at + sg * thick); return ns ? wall(a, b, u, v, y0, y1) : wall(u, v, a, b, y0, y1); };
      let x = lo; const stacks = []; for (const h of holes) { const s = stacks.find(q => Math.abs(q.a - h.a) < 0.3); if (s) s.l.push(h); else stacks.push({ a: h.a, b: h.b, l: [h] }); }
      for (const s of stacks) { put(x, s.a, r.y0 - 0.3, r.y1); let y = r.y0 - 0.3; for (const h of s.l.sort((p, q) => p.y0 - q.y0)) { if (h.y0 > r.y0 + 0.1) put(s.a, s.b, y, h.y0); y = h.y1; } put(s.a, s.b, y, r.y1); x = s.b; } put(x, hi, r.y0 - 0.3, r.y1);
    }
    if (!r.open) { const y = r.y1; if (name !== 'west' && name !== 'down') wall(r.x0 - half, r.x1 + half, r.z0 - half, r.z1 + half, y, y + 0.24, { name: 'ceiling' }); }
  }
  for (const d of DOORS) if (d.deep > 0.4) for (const s of [-1, 1]) wall(d.x + s * (d.w / 2 + 0.1) - 0.1, d.x + s * (d.w / 2 + 0.1) + 0.1, d.z - d.deep / 2, d.z + d.deep / 2, d.y - 0.3, d.y + 3.4); // a deep wall has sides
  slab(-15.3, 15.3, -24, -7.7, G); slab(-15.3, -4.6, -26.3, -24, G); slab(3.2, 15.3, -26.3, -24, G);          // ground floor, with the hole for the cellar stairs
  slab(-15.3, 5.3, -26.3, -8.3, B); slab(-10.3, -7.7, -8.4, -8.0, B);                                          // cellar
  slab(-5.15, 5.15, -20.3, -18, F); slab(5, 15.3, -20.6, -7.7, F); slab(-6.4, -5, -20.3, -17.7, F);              // first floor
  slab(-15.3, 6.15, -23.8, -20, A); slab(-15.3, 6.15, -18, -8, A); slab(-15.3, -13.7, -20, -18, A); slab(-6, 6.15, -20, -18, A); // attic; to the middle of the wall at x 6.15: a floor as far as the outside is a step you cannot see
  slab(PORCH.x0, PORCH.x1, PORCH.z0, PORCH.z1, G, 0.6);
  // rails: around the holes and along the landing
  const rail = (x0, x1, z0, z1, y, h = 1) => K.box((x0 + x1) / 2, y + h, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, { ...none, h, name: 'rail' });
  rail(-5, -1.5, -18.06, -17.94, F); rail(1.5, 5, -18.06, -17.94, F); for (const s of [-1, 1]) rail(s * 1.56 - 0.06, s * 1.56 + 0.06, -18, -14.4, G + 2.2, 3.2);
  rail(-4.6, 3.1, -24.06, -23.94, G); rail(-4.66, -4.54, -26, -24, G); rail(-13.7, -5.94, -20.06, -19.94, A); rail(-13.7, -5.94, -18.06, -17.94, A); rail(-6.06, -5.94, -20, -18, A);
  for (const s of [-1, 1]) for (const z of [-7.2, -5.2]) K.cyl(s * 3.0, G + 3.4, z, 0.2, { ...none, h: 3.4 });
  // stairs: smooth to walk on, with steps in the picture; under the big ones it is closed
  for (const q of STAIRS) { const [ax, az, ay] = q.a, [bx, bz, by] = q.b, along = Math.abs(bx - ax) > Math.abs(bz - az), l = Math.hypot(bx - ax, bz - az) / 2, s = K.ramp((ax + bx) / 2, (az + bz) / 2, along ? l : q.w, along ? q.w : l, ay, by, { ...none, h: 0.35, name: 'stairs' }); s.lhx = q.w; s.lhz = l; s.ux = Math.sign(Math.round(bx - ax)); s.uz = Math.sign(Math.round(bz - az)); if (along) s.uz = 0; else s.ux = 0; }
  for (let i = 1; i < 6; i++) { const z0 = -11.2 - i * 6.8 / 6, y = G + (i - 0.15) * 4.4 / 6; wall(-1.5, 1.5, z0 - 6.8 / 6, z0, G, y - 0.1); }
  for (const s of [-1, 1]) wall(-15.3, -5.3, -19 + s * 1.0 - (s < 0 ? 0.15 : 0), -19 + s * 1.0 + (s < 0 ? 0 : 0.15), F, A - 0.3);
  // the attic: a low wall at both sides, the slope of the roof as four steps above your head, and the gable with the round window
  { const r = ROOMS.attic, n = ROOMS.nook, roof = z => r.y0 + r.knee + (r.y1 - r.y0 - r.knee) * (1 - Math.abs(z + 17) / 6.5); wall(r.x0, r.x1, r.z0 - T, r.z0, A, A + 3); wall(r.x0, n.x0, r.z1, r.z1 + T, A, A + 3); wall(n.x1, r.x1, r.z1, r.z1 + T, A, A + 3); wall(r.x0 - T, r.x0, r.z0, r.z1, A, 15.4); wall(r.x1, r.x1 + T, r.z0, r.z1, A, 15.4);
    for (let i = 0; i < 6; i++) { const a = 6.5 * i / 6, b = 6.5 * (i + 1) / 6, y = roof(-17 + b) + 0.12; for (const s of [-1, 1]) { const z0 = -17 + Math.min(s * a, s * b), z1 = -17 + Math.max(s * a, s * b); if (s > 0 && i > 2) { wall(r.x0, n.x0, z0, z1, y, y + 1.2); wall(n.x1, r.x1, z0, z1, y, y + 1.2); } else wall(r.x0, r.x1, z0, z1, y, y + 1.2); } }
    wall(n.x0 - T, n.x0, n.z0, n.z1, A, A + 4); wall(n.x1, n.x1 + T, n.z0, n.z1, A, A + 4); wall(n.x0, n.x1, n.z1, n.z1 + T, A, 14.6); for (let i = 0; i < 4; i++) { const a = 3.4 * i / 4, b = 3.4 * (i + 1) / 4, y = n.y0 + n.knee + (n.y1 - n.y0 - n.knee) * (1 - b / 3.4) + 0.1; for (const s of [-1, 1]) wall(Math.min(s * a, s * b), Math.max(s * a, s * b), n.z0 - 3.2, n.z1, y, y + 1); } }
  // what stands in the rooms
  for (const [name, x, z, hx, hz, y, h] of THINGS) { const round = /globe|barrel|bigjar|mannequin|stool/.test(name); round ? K.cyl(x, y + h, z, hx, { ...none, h, name }) : K.box(x, y + h, z, hx, hz, { ...none, h, name, lens: h > 2.05 || undefined }); }
  for (const [x, z, hx, hz, y, h] of SHEETS) K.box(x, y + h, z, hx * 0.85, hz * 0.85, { ...none, h, name: 'sheet' });
  for (const s of SEATS) if (!s.you) K.cyl(s.x, s.y + 0.9, s.z, 0.26, { ...none, h: 0.9, name: 'chair' });
  // ---- the garden: gate, fence, trees, lanterns
  for (const s of [-1, 1]) K.box(GATE.x + s * 2.35, 3.2, GATE.z, 0.5, 0.5, { ...none, h: 3.4, name: 'gate' }); for (const f of FENCE) K.box(f.x, 1.7, f.z, 1.2, 0.12, { ...none, h: 1.9, name: 'fence' });
  for (const [, x, z, , s] of GROVE) K.cyl(x, g.top(x, z) + 3, z, 0.34 * s, { ...none, h: 3.4, name: 'tree' }); for (const [x, z] of STONES) K.cyl(x, g.top(x, z) + 1.5, z, 0.32, { ...none, h: 1.6, name: 'stone' });
  // the roofs of the porch and of the gate carry you; big mushrooms throw you up there. And places for ten small lucky cats and two chests (only the places: echo/finds.js, when it is there)
  K.ramp(0, -5.9, 4.1, 1.65, 4.5, 5.86, { ...none, h: 0.3, name: 'roof' }); K.box(GATE.x, 3.95, GATE.z, 3.3, 0.55, { ...none, h: 0.4, name: 'roof' });
  for (const [x, z, v] of [[6.7, -4.2, 15], [-5.4, 20.6, 14], [-33, 16.5, 15]]) K.cyl(x, g.top(x, z) + 1.1, z, 1.5, { look: 'shroom_l', h: 1.1, bounce: v });
  C.cats = []; C.treasures = []; const hide = (l, k, x, y, z, yaw = 0) => l.push({ id: `${k}_haunt${l.length + 1}`, area: 'haunt', x, y, z, yaw }), low = (x, z) => [x, g.top(x, z), z];
  for (const q of [[2.3, G, -7.0, 0.3], [...low(-3.4, 24.2), 0.4], [-13.9, G, -16.2, 0.8], [13.6, G, -16.2, -0.8], [5.9, G, -18.0, 0.9], [14.2, F, -9.2, -2.2], [-12.9, B, -24.4, 0.6], [-14.2, A, -12.0, 1.9], [1.2, 3.95, GATE.z, 2.8], [...low(24.5, 6.2), -1.9]]) hide(C.cats, 'k', ...q);
  hide(C.treasures, 't', -2.6, 4.9, -5.2, 0); hide(C.treasures, 't', -14.0, A, -17.6, 1.571);
  C.start = { x: 0, y: 0, z: 40, yaw: Math.PI }; K.checkpoint({ x: 0, y: 0, z: 40, hx: 3, hz: 3 }); K.checkpoint({ x: 0, y: G, z: -9.6, hx: 2, hz: 1 });
  C.jetty = { x: 0, y: 0, z: 50, yaw: 0 }; harbour(C, 'haunt'); turtle(C, { x: 0, y: 0, z: 0, size: 1, yaw: 0 });
  C.areas = [{ key: 'haunt', x: 0, y: 0, z: 0, r: 60, mood: 'haunted', name: 'area_haunt' }]; C.areaAt = () => C.areas[0];
  // MONSTERS: in the garden round the house, and one or two in the rooms, away from the doors, the candles and the table that is laid
  const home = (n, x, z, y, r, slots, kind) => C.homes.push({ id: 'hn_' + n, area: 'haunt', x, y, z, r, slots, kind, busy: 1 }); // busy: never empty, and always back (echo/rules/wilds.js)
  for (const [n, x, z, slots] of [['gate_w', -13, 25, 2], ['gate_e', 11, 21, 2], ['lawn_w', -6, 16, 1], ['pond', 24, 13, 2], ['hill', -27, 6, 3], ['front_w', -21, 36, 2], ['front_e', 22, 32, 2], ['side_e', 35, 0, 3], ['side_w', -30, -9, 2], ['back_w', -22, -22, 2], ['back_e', 20, -23, 2], ['back', -3, -31, 2], ['graves', 10, -36, 2], ['wood', -23, -43, 3], ['far_w', -46, 12, 2], ['far_e', 53, 14, 1]]) home(n, x, z, g.top(x, z), 2.6, slots, 'grass');
  for (const [n, x, z, y, r, slots] of [['back_hall', 2, -22, G, 1.2, 2], ['library', 8, -13.4, G, 1.1, 1], ['music', 9.4, -21, G, 1.4, 2], ['kitchen', -12.4, -21.6, G, 1.2, 1], ['child', 9.6, -13.6, F, 1.4, 2], ['attic_w', -9.5, -14, A, 1.6, 2], ['attic_e', -0.5, -14, A, 1.6, 2], ['jars', -12.2, -21, B, 1.2, 1], ['vault', -7.4, -13.6, B, 1.4, 2]]) home(n, x, z, y, r, slots, 'wood'); // weaker by the gate, stronger beside and behind the house, strongest inside (echo/rules/wilds.js)
  C.guards.push({ id: 'haunt_butler', x: -7.0, y: G, z: -19.6, yaw: 0.6, kind: 'butler', name: ['Mister Silver', '银管家'], ring: { x: -7.7, y: G, z: -18.7, a: 1.37 } }); // his team: echo/rules/guards.js
  { const { x, y, z, r } = SEAT, G = GIANT.uninvited; K.cyl(x, y, z, r, { ...none, h: 1.4 }); for (let i = 2; i < 39; i++) { const a = i * Math.PI / 20; K.cyl(x + (r - .3) * Math.sin(a), y + 6, z + (r - .3) * Math.cos(a), 1.45, { ...none, h: 6.6 }); } // the hedge round it: nobody is pushed over the edge; open where the dream arrives (+z: dream_plan.js), there dream_climb.js brings you back
    C.guards.push({ id: G.id, giant: true, wild: true, x, y, z, yaw: 0, stand: { x, y, z: z + 11.5, yaw: Math.PI }, r: r - 3, name: G.name, team: [[G.id, G.level]], notice: 15, begins: 17 }); } // she only stands there when the story says so (echo/rose/boss.js)
  // things to discover (docs/echo-isles/DISCOVER.md): round the back, on the hill and along the edge, away from the road, the doors and the monsters
  lay(K, C, 'cave', { id: 'hn_cave', x: -56, y: 0, z: -17.5, yaw: 2.9, hue: 'basalt', level: 15 }); lay(K, C, 'ruin', { id: 'hn_ruin', x: 45, y: 0, z: 31, yaw: -2.17, hue: 'basalt', level: 15 }); lay(K, C, 'tree', { id: 'hn_tree', x: 28, y: 0, z: -40, yaw: -.61, level: 18 });
  lay(K, C, 'park', { id: 'hn_park', x: 30, y: 0, z: 40, yaw: -Math.PI / 2, hue: 'basalt', leaf: [.95, .62, 1.25] }); // the stone tables
  lay(K, C, 'nest', { id: 'hn_nest', x: 33.5, y: g.top(33.5, -19), z: -19, yaw: 1.2 }); lay(K, C, 'harp', { id: 'hn_harp', x: -64, y: 0, z: 7, yaw: Math.PI / 2, hue: 'basalt' }); lay(K, C, 'bench', { id: 'hn_bench', x: 66, y: 0, z: 4, yaw: Math.PI / 2 });
  lay(K, C, 'flock', { id: 'hn_birds', x: -40, y: 0, z: 34 }); lay(K, C, 'spring', { id: 'hn_spring', x: -1, y: 0, z: -46, yaw: .4, hue: 'basalt' });
  layFoes(C, 'haunt', g.top); // ONLY TO FIGHT
  K.seal({ finish: { x: 0, y: 1e9, z: -500 }, sea: () => -45, wide: 200, zones: [{ key: 'haunt', z1: 200, z0: -200 }] });
  hideFood(C, 'haunt', g.top); // FOOD
  return C;
}

// ------------------------------------------------------------------ the words
export const TEXTS = {
  'area.haunt': ['The Haunted House', '鬼屋'],
  'haunt.ask': ['How scary may it be?', '想要多吓人？'], 'haunt.scary': ['Scary', '吓人'], 'haunt.soft': ['Gentle', '温和'], 'haunt.scary2': ['Dark, and they follow you', '很黑，它们会跟着你'], 'haunt.soft2': ['Shy ghosts, no scares', '害羞的小鬼，不会吓你'],
  'haunt.sign': ['Sign', '牌子'], 'haunt.choose': ['Choose', '选择'], 'haunt.goal': ['Five candles, from cellar to attic', '五支蜡烛，从地窖到阁楼'], 'haunt.five': ['Find five candles', '找到五支蜡烛'], 'haunt.light': ['Light it', '点亮'], 'haunt.candle': ['Candle', '蜡烛'],
  'haunt.n1': ['One candle is lit', '点亮了一支'], 'haunt.n2': ['Two candles are lit', '点亮了两支'], 'haunt.n3': ['Three candles are lit', '点亮了三支'], 'haunt.n4': ['One more candle', '还差一支'], 'haunt.n5': ['The house is waking up. The table is set!', '房子醒了，餐桌摆好了！'],
  'haunt.sit': ['Take a seat', '坐下'], 'haunt.up': ['Stand up', '起来'], 'haunt.table': ['The long table', '长餐桌'], 'haunt.cold': ['Brrr. A cold breath.', '呼，好冷的一口气。'], 'haunt.locked': ['Locked', '锁着'], 'haunt.play': ['Play', '弹一下'], 'haunt.piano': ['Piano', '钢琴'], 'haunt.wind': ['Wind up', '上发条'], 'haunt.box': ['Music box', '音乐盒'],
  'haunt.again': ['Blow out the candles', '吹灭蜡烛'], 'haunt.b.behind': ['...behind you...', '……后面……'], 'haunt.b.boo': ['Boo?', '呼？'], 'haunt.b.hello': ['Oh! Hello...', '哦！你好……'], 'haunt.b.morning': ['Boo! ...No: good morning!', '呼！……不对，早上好！'], 'haunt.b.shy': ['Do not look!', '别看我！'], 'haunt.b.eat': ['Pull up a chair!', '快坐！'], 'haunt.b.thanks': ['Light at last!', '终于亮了！'], 'haunt.b.soup': ['Nice and warm.', '好暖和。'], 'haunt.b.fan': ['My fan!', '我的扇子！'], 'haunt.b.sock': ['Hee hee. Your sock.', '嘻嘻，你的袜子。'], 'haunt.b.duck': ['Croak!', '嘎！'], 'haunt.b.peek': ['I see you', '我看见你了'], 'haunt.b.bye': ['Will you come back?', '还会来吗？'],
};
