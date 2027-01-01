// CLOUD GARDEN: the couriers on screen. Shapes, bones, pictures and faces are made in Blender (art/sky/people.py), the
// movements in art/sky/moves.py. Here they come together: somebody is built, dressed, moved, their hair and cloth swing,
// the face changes and the paper umbrella goes from the back to the hand.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { loadPack } from './look.js';
import { bytes } from './fetch.js';
import { hasOwn, loadMoves, readOwn, createMotion, SHAFT } from './moves.js';
import { createWear, LOOSE, HOLD } from './wear.js';
import { cleanOwn } from './echo/rules/wear.js'; // your own hero: own/figure.js, which only comes when somebody has one
import { WEAR_ID } from './echo/rules/wear.js';
import { cleanWing } from './profile.js'; // PRINCESS WINGS: in place of the umbrella. wings/wings.js only comes when somebody wears them

// the six colours of everybody: [the main cloth, what goes with it], for the dots in the menu
export const PEOPLE = {
  lan: { name: 'Lan', palettes: 6, colors: [['#EBDABC', '#64A68C'], ['#C4D4EA', '#C45C56'], ['#F4C8BE', '#8E60A0'], ['#BADAC6', '#DE9E46'], ['#546286', '#ECC478'], ['#F2CE84', '#48769E']] },
  bo: { name: 'Bo', palettes: 6, colors: [['#3C5B78', '#CA3828'], ['#843432', '#ECB24A'], ['#36705E', '#E27834'], ['#5C4680', '#409E96'], ['#424450', '#CE3E2A'], ['#CEBEA0', '#3A6098']] },
  xin: { name: 'Xin', palettes: 6, colors: [['#2B2A2E', '#3A393F'], ['#7C2E3C', '#A9C4DC'], ['#2F5D50', '#F1EBDC'], ['#34466E', '#F4F1EA'], ['#B98A4A', '#3C3A44'], ['#6A5A86', '#D9D3E6']] },
  asami: { name: 'Asami', palettes: 6, colors: [['#C41A2C', '#DEA646'], ['#18705C', '#DEA646'], ['#2C4286', '#DEA646'], ['#DEB05C', '#7A4A34'], ['#7E3A80', '#DEA646'], ['#F0E2D4', '#B08C7E']] },
  masker: { name: 'The Mask King', palettes: 6, colors: [['#4E224E', '#86141E'], ['#223062', '#925C1E'], ['#7A1820', '#2C2834'], ['#2C2A32', '#84161E'], ['#C4BAB0', '#582454'], ['#BA7A28', '#6E1422']] },
};
// who you can be and who also walks about in the restaurant and the village: the same person is never there twice
export const TWINS = { asami: 'g02' }, twin = { away: '' }; // away: who stays away now, because it is you
const APART = { xin: './assets/xin.pack', asami: './assets/asami.pack', masker: './assets/masker.pack' }, OWNMOVES = { xin: './assets/people/xin_moves.pack', asami: './assets/people/asami_moves.pack', masker: './assets/people/masker_moves.pack' }, LIKE = { xin: '_bo', masker: '_bo' }; // who has a pack of his own: it comes only when somebody wears him
export const UMBRELLAS = 12, PALETTES = 8; // the first six of both are everybody's; the others are found (echo/rules/wear.js)
export const UMBRELLA_COLOURS = [['#C8402E', '#F3D79C'], ['#2E8E7C', '#F4ECCE'], ['#EDB23E', '#B4431F'], ['#2F559C', '#E2EDF7'], ['#E294A8', '#FFF4EE'], ['#574782', '#EBCF84'], ['#BFE3E4', '#E4572E'], ['#6B3F52', '#FFB45A'], ['#1F2C5E', '#F6EBB8'], ['#F6F1E6', '#C8322B'], ['#F0A7BC', '#7FB08A'], ['#2F8F6B', '#E9BE4E']];

const { Vector3, Quaternion, Matrix4 } = THREE, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const Q = 1 / 8192, RAD = Math.PI / 180, url = p => new URL(p, import.meta.url).href, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// their places on the sheet: the eyes of one drawing, and the mouth of the same or of another one. Eight drawings give all of these
export const FACES = { open: [0, 0], half: [1, 1], shut: [2, 2], happy: [3, 3], wow: [4, 4], effort: [5, 5], angry: [5, 5], dizzy: [6, 6], sad: [7, 7], smile: [0, 3], firm: [5, 0], sleepy: [1, 0], yawn: [2, 4], squeeze: [2, 5], hup: [0, 4], puff: [1, 4] };
// where the eyes are in one drawing (half the distance, how high, half as wide, half as high) and where the mouth begins; shares of the drawing, from the top. From FACE in art/sky/people_parts
const EYES = { lan: [0.2595, 0.374, 0.143, 0.112, 0.655], bo: [0.238, 0.326, 0.138, 0.0786, 0.615], xin: [0.18, 0.418, 0.099, 0.0377, 0.684], asami: [0.1874, 0.4774, 0.1418, 0.0775, 0.71], masker: [0.1687, 0.4659, 0.117, 0.0625, 0.75] };
const CLOSED = { lan: 0b1001100, bo: 0b1001100, xin: 0b1000100, asami: 0b1000100, masker: 0b1001100 }; // the drawings whose eyes look nowhere

// ------------------------------------------------------------------ what swings
// tip: from the bone to the end of what hangs there (chains find it themselves); stiff: how much it wants to be as it was
// drawn; drag: how fast it comes to rest; g: weight; wind; max: how far it may turn, degrees; r: its thickness; off: what it
// may not go through (see BODY)
const hair = (x, y, z, o) => ({ tip: [x, y, z], stiff: 1.5, drag: 0.3, g: 0.12, wind: 0.5, max: 24, r: 0.02, off: 'n', ...o });
const SWING = {
  lan: {
    x_hl: hair(0.02, -0.13, 0), x_hr: hair(-0.02, -0.13, 0), x_hbl: hair(0.015, -0.13, -0.03), x_hbr: hair(-0.015, -0.13, -0.03),
    x_ahoge: hair(0.02, 0.05, 0.05, { stiff: 0.9, drag: 0.12, g: 0, max: 34, off: '' }),
    x_b1: { stiff: 1.6, drag: 0.28, g: 0.35, wind: 0.2, max: 22, r: 0.02, off: 'c' }, x_b2: { stiff: 0.95, drag: 0.26, g: 0.4, wind: 0.3, max: 40, r: 0.024, off: 'c' }, x_b3: { stiff: 0.75, drag: 0.24, g: 0.45, wind: 0.4, max: 46, r: 0.026, off: 'c' }, x_b4: { tip: [-0.008, -0.06, -0.03], stiff: 0.7, drag: 0.22, g: 0.45, wind: 0.5, max: 50, r: 0.024, off: 'c' },
    ...Object.fromEntries(['l', 'r'].flatMap((s, k) => [1, 2, 3].map(i => [`x_s${s}${i}`, { stiff: [0.75, 0.42, 0.3][i - 1] * (k ? 1.1 : 1), drag: 0.2 - 0.02 * i, g: 0.36, wind: 0.85, max: [62, 66, 70][i - 1], r: 0.012, off: 'htu', flap: i === 1 ? [3, 3] : null }]))),
    x_bell: { tip: [0, -0.075, 0.012], stiff: 0.55, drag: 0.1, g: 0.5, wind: 0.08, max: 46, r: 0.026, off: 'ht', flap: [1, 1] },
  },
  bo: {
    x_hl: hair(0.03, -0.1, -0.02, { stiff: 1.7 }), x_hr: hair(-0.03, -0.1, -0.02, { stiff: 1.7 }), x_hb: hair(0, -0.1, -0.05, { max: 26, off: 'nl' }), x_bun: hair(0, 0.08, 0.01, { stiff: 1.9, drag: 0.16, g: 0, max: 13, off: '' }),
    ...Object.fromEntries([1, 2, 3].map(i => [`x_sb${i}`, { stiff: [0.6, 0.36, 0.26][i - 1], drag: 0.18 - 0.02 * i, g: 0.42, wind: 0.75, max: [64, 66, 70][i - 1], r: 0.014, off: 'htu' }])),
    x_gourd: { tip: [-0.01, -0.12, 0], stiff: 0.8, drag: 0.12, g: 0.6, wind: 0.04, max: 34, r: 0.045, off: 'ht', flap: [4, 5] },
    x_cord1: { stiff: 0.35, drag: 0.14, g: 0.5, wind: 0.5, max: 55, r: 0.01, off: 'ht', flap: [4, 5] }, x_cord2: { stiff: 0.25, drag: 0.12, g: 0.5, wind: 0.6, max: 60, r: 0.012, off: 'ht' },
    x_lid: { tip: [0, -0.16, -0.02], stiff: 2.6, drag: 0.14, g: 0.4, wind: 0, max: 6, r: 0, off: '' },
  },
  xin: { // short hair: only the locks on the forehead and the crown give way a little
    x_hl: hair(0.03, -0.07, 0.03, { stiff: 1.9, max: 16, off: '' }), x_hr: hair(-0.03, -0.07, 0.03, { stiff: 1.9, max: 16, off: '' }), x_hb: hair(0, -0.09, -0.03, { stiff: 2.2, max: 12, off: '' }), x_top: hair(0, 0.05, 0.02, { stiff: 2.2, drag: 0.2, g: 0, max: 12, off: '' }),
  },
  asami: { // long waves: two bones a bundle, before the shoulders and behind; the lower half of her dress hangs straight down from a lifted knee
    ...Object.fromEntries(['fl', 'fr', 'bl', 'br', 'bm'].flatMap((n, i) => [[`x_${n}1`, { stiff: 1.5, drag: 0.27, g: 0.3, wind: 0.22, max: i < 2 ? 20 : 26, r: i < 2 ? 0.016 : 0.022, off: i < 2 ? 'ncd' : 'nc' }], [`x_${n}2`, { tip: [0, i < 2 ? -0.13 : -0.165, i < 2 ? 0.02 : 0], stiff: 0.85, drag: 0.22, g: 0.42, wind: 0.42, max: i < 2 ? 34 : 44, r: i < 2 ? 0.02 : 0.026, off: i < 2 ? 'cd' : 'c' }]])),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [`x_m${i}`, { tip: [Math.sin(i * Math.PI / 3) * 0.022, -0.17, Math.cos(i * Math.PI / 3) * 0.022], stiff: 1.15, drag: 0.24, g: 0.3, wind: 0.3, max: 74, r: 0.016, off: 'tu', down: 0.8 }])),
  },
  masker: { // a heavy cloak in three widths of three bones; the lower half of his robe hangs from a lifted knee; the ribbons of the knot
    ...Object.fromEntries(['l', 'm', 'r'].flatMap(n => [1, 2, 3].map(i => [`x_c${n}${i}`, { ...(i === 3 ? { tip: [n === 'l' ? 0.02 : n === 'r' ? -0.02 : 0, -0.3, -0.03] } : {}), stiff: [1.5, 0.8, 0.55][i - 1], drag: 0.24 - 0.03 * i, g: 0.42, wind: [0.10, 0.20, 0.30][i - 1], max: [34, 40, 46][i - 1], r: 0.035, off: 'cbhtu' }]))),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [`x_m${i}`, { tip: [Math.sin(i * Math.PI / 3) * 0.03, -0.19, Math.cos(i * Math.PI / 3) * 0.03], stiff: 1.2, drag: 0.25, g: 0.32, wind: 0.22, max: 74, r: 0.045, off: 'tv', down: 0.8 }])),
    x_t1: hair(0, -0.075, -0.061, { stiff: 1.0, max: 40, off: 'n', r: 0.012 }), x_t2: hair(0, -0.1, -0.03, { stiff: 0.6, max: 52, off: 'n', r: 0.012 }),
  },
};
// the shapes nothing goes through: [name, bone a, place, bone b, place, thickness]
const BODY = {
  lan: [['n', 'neck', [0, -0.02, 0.005], 'head', [0, 0.06, 0], 0.062], ['c', 'chest', [0.05, 0.05, -0.012], 'spine', [0.045, 0.05, -0.012], 0.092], ['h', 'hips', [-0.045, -0.02, -0.006], 'hips', [0.045, -0.02, -0.006], 0.098], ['t', 'thigh_l', [0, -0.02, 0], 'shin_l', [0, 0.02, 0], 0.076], ['t', 'thigh_r', [0, -0.02, 0], 'shin_r', [0, 0.02, 0], 0.076], ['u', 'shin_l', [0, 0, 0], 'foot_l', [0, 0.05, 0], 0.062], ['u', 'shin_r', [0, 0, 0], 'foot_r', [0, 0.05, 0], 0.062]],
  xin: [['h', 'hips', [-0.045, -0.01, -0.006], 'hips', [0.045, -0.01, -0.006], 0.1], ['t', 'thigh_l', [0, -0.02, 0], 'shin_l', [0, 0.02, 0], 0.08], ['t', 'thigh_r', [0, -0.02, 0], 'shin_r', [0, 0.02, 0], 0.08]],
  asami: [['n', 'neck', [0, -0.02, 0.005], 'head', [0, 0.05, 0], 0.058], ['c', 'chest', [0.045, 0.05, -0.012], 'chest', [-0.045, 0.05, -0.012], 0.088], ['d', 'chest', [0.05, 0, 0.012], 'chest', [-0.05, 0, 0.012], 0.088], ['h', 'hips', [-0.04, -0.01, -0.006], 'hips', [0.04, -0.01, -0.006], 0.094], ['t', 'thigh_l', [0, -0.02, 0], 'shin_l', [0, 0.02, 0], 0.074], ['t', 'thigh_r', [0, -0.02, 0], 'shin_r', [0, 0.02, 0], 0.074], ['u', 'shin_l', [0, 0, 0], 'foot_l', [0, 0.05, 0], 0.056], ['u', 'shin_r', [0, 0, 0], 'foot_r', [0, 0.05, 0], 0.056]],
  masker: [['b', 'hips', [0, -0.12, -0.01], 'hips', [0, -0.66, -0.012], 0.178], ['n', 'head', [0, 0.02, -0.01], 'head', [0, 0.10, -0.01], 0.11], ['c', 'chest', [0.05, 0.02, -0.015], 'chest', [-0.05, 0.02, -0.015], 0.105], ['h', 'hips', [-0.045, -0.01, -0.01], 'hips', [0.045, -0.01, -0.01], 0.13], ['t', 'thigh_l', [0, -0.02, 0], 'shin_l', [0, 0.02, 0], 0.084], ['t', 'thigh_r', [0, -0.02, 0], 'shin_r', [0, 0.02, 0], 0.084], ['u', 'shin_l', [0, 0, 0], 'foot_l', [0, 0.05, 0], 0.07], ['u', 'shin_r', [0, 0, 0], 'foot_r', [0, 0.05, 0], 0.07], ['v', 'shin_l', [0, 0, 0], 'foot_l', [0, 0.05, 0], 0.118], ['v', 'shin_r', [0, 0, 0], 'foot_r', [0, 0.05, 0], 0.118]],
  bo: [['n', 'neck', [0, -0.02, 0.005], 'head', [0, 0.05, 0], 0.07], ['l', 'chest', [0, 0.1, -0.05], 'chest', [0, 0, -0.05], 0.06], ['h', 'hips', [-0.045, -0.01, -0.006], 'hips', [0.045, -0.01, -0.006], 0.104], ['t', 'thigh_l', [0, -0.02, 0], 'shin_l', [0, 0.02, 0], 0.086], ['t', 'thigh_r', [0, -0.02, 0], 'shin_r', [0, 0.02, 0], 0.086], ['u', 'shin_l', [0, 0, 0], 'foot_l', [0, 0.05, 0], 0.066], ['u', 'shin_r', [0, 0, 0], 'foot_r', [0, 0.05, 0], 0.066]],
};
// the folded umbrella on the back, in the axes of the chest: where the hand would hold it, and which way it points
const BACK = {
  lan: { at: V(-0.155, 0.19, -0.168), dir: V(0.655, -0.755, 0.015).normalize(), turn: 0.4 },
  bo: { at: V(-0.21, 0.09, -0.150), dir: V(0.60, -0.80, -0.03).normalize(), turn: 0.4 },
  xin: { at: V(-0.165, 0.17, -0.152), dir: V(0.64, -0.768, 0.01).normalize(), turn: 0.4 },
  asami: { at: V(-0.165, 0.13, -0.182), dir: V(0.62, -0.784, 0.02).normalize(), turn: 0.4 }, // outside her hair
  masker: { at: V(-0.12, 0.12, -0.215), dir: V(0.42, -0.905, -0.06).normalize(), turn: 0.4 }, // where it comes from when he opens it: folded it is under his cloak, so not seen
};
const SLIM = { asami: 0.34, masker: 0.5 }, UNDER = { masker: true }, LAP = { asami: { r: 0.085, under: 0.05, tight: 0.35 } } /* a long skirt lies on the thighs (echo/skirt_lap.js) */, GATHER = { masker: { x_cl2: 0.16, x_cm2: 0.16, x_cr2: 0.16, x_k3: 0.10, x_k2: 0.34, x_k4: 0.34, x_m2: 0.5, x_m3: 0.2, x_m4: 0.5, x_k0: [0.5, 0.7, 0.6], x_k1: [0.5, 0.7, 0.6], x_k5: [0.5, 0.7, 0.6], x_m0: [0.7, 0.7, 0.7], x_m1: [0.7, 0.7, 0.7], x_m5: [0.7, 0.7, 0.7] } }; // under: the folded umbrella is not seen; gather: who sits or rides holds his cloak and the back of his robe together (how long each part stays), so that it lies on no seat and in no back. // a long skirt: the panels at the sides follow the legs forward more than outward
const UP = V(0, 1, 0), HAND = { at: V(...SHAFT.at), q: new Quaternion().setFromUnitVectors(UP, V(...SHAFT.dir).normalize()) };
for (const b of Object.values(BACK)) b.q = new Quaternion().setFromUnitVectors(UP, b.dir).multiply(new Quaternion().setFromAxisAngle(UP, b.turn));

// with something else on the back it hangs beside it, straight down
const SIDE = {}; for (const k in BACK) { const s = SIDE[k] = { at: V(-0.165, 0.2, BACK[k].at.z - 0.012), dir: V(0.06, -0.997, 0.03).normalize() }; s.q = new Quaternion().setFromUnitVectors(UP, s.dir); s.stick = [{ end: s.at.clone().addScaledVector(s.dir, -0.1), dir: s.dir, far: 0.2, r: 0.18 }]; }
const LIT = new Set([7, 8]); // the umbrellas that give light

// a head thrown back would meet what sticks up from the back: then it slides down along itself. In the axes of the chest:
// the end of the stick, which way it can go, how far, how near the head may come
const HEAD = V(0, 0.15, -0.01), STICKS = { masker: [], asami: [{ end: BACK.asami.at.clone().addScaledVector(BACK.asami.dir, -0.1), dir: BACK.asami.dir, far: 0.26, r: 0.19 }], xin: [{ end: BACK.xin.at.clone().addScaledVector(BACK.xin.dir, -0.1), dir: BACK.xin.dir, far: 0.26, r: 0.19 }], lan: [{ end: BACK.lan.at.clone().addScaledVector(BACK.lan.dir, -0.1), dir: BACK.lan.dir, far: 0.26, r: 0.2 }], bo: [{ end: BACK.bo.at.clone().addScaledVector(BACK.bo.dir, -0.1), dir: BACK.bo.dir, far: 0.24, r: 0.18 }, { end: V(0.199, 0.314, -0.077), dir: V(-0.62, -0.78, -0.05).normalize(), far: 0.1, r: 0.15 }] };

// the pack keeps places in steps of 1/8192 m: back to plain metres
export function unpack(g) {
  if (g.userData.plain) return g; g.userData.plain = true; // the pack stays in memory when the game is built again (another land, a lost graphics card): done once, not twice
  const real = a => { const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { o[i * 3] = a.getX(i) * Q; o[i * 3 + 1] = a.getY(i) * Q; o[i * 3 + 2] = a.getZ(i) * Q; } return new THREE.BufferAttribute(o, 3); };
  g.setAttribute('position', real(g.attributes.position));
  const m = g.morphAttributes; if (m.position) {
    m.position = m.position.map(a => Object.assign(real(a), { name: a.name })); g.morphTargetsRelative = true;
    if (m.normal) m.normal = m.normal.map(a => { const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { o[i * 3] = a.getX(i) * 2; o[i * 3 + 1] = a.getY(i) * 2; o[i * 3 + 2] = a.getZ(i) * 2; } return Object.assign(new THREE.BufferAttribute(o, 3), { name: a.name }); }); // -2..2, kept as halves
  }
  g.boundingSphere = new THREE.Sphere(new Vector3(0, 0.8, 0), 1.7);
  return g;
}

// ------------------------------------------------------------------ pictures: only what somebody wears is loaded
const shelf = new Map(); // address -> { t, on, users, ready }
async function fetchPicture(u) {
  if (typeof createImageBitmap === 'function') return createImageBitmap(new Blob([await bytes(u)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); // unpacked beside the game, not in it
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
}
function picture(name) {
  let p = shelf.get(name); if (!p) { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.name = name; p = { t, on: false, users: 0, ready: null, at: 0 }; shelf.set(name, p); }
  if (!p.ready) p.ready = fetchPicture(url(`./assets/people/${name}.webp`)).then(i => { p.t.image = i; p.t.needsUpdate = true; p.on = true; return p; }).catch(e => { p.ready = null; throw e; });
  return p;
}
function release(p) { // two that nobody wears may stay for who changes their mind, the others leave the graphics memory
  p.users--; p.at = performance.now(); const idle = [...shelf.values()].filter(q => q.on && !q.users).sort((a, b) => b.at - a.at);
  for (const q of idle.slice(2)) { q.t.dispose(); q.t.image?.close?.(); q.t.image = null; q.on = false; q.ready = null; }
}

// ------------------------------------------------------------------ cloth, skin and brass in one picture
// The painted shading of look.js, with two additions. The clothes: the fourth channel of the picture says what a dot is
// made of (1 cloth, .8 shining like brass, .6 skin), so hands, boots and the bell need no mesh of their own. The hair: its
// own ragged shadow is left out, only that of the world falls on it.
const EYE = { lan: 1.3455, bo: 1.3635, xin: 1.3941, asami: 1.3457, masker: 1.3450 }; // how high the eyes are
const SWAP = {
  worn: [[], [
    ['float h = dot( N, L ) * 0.5 + 0.5 + br', 'float skA = diffuseColor.a / max( opacity, 0.01 ), skK = smoothstep( 0.76, 0.66, skA ), skG = clamp( ( 1.0 - skA ) * 5.0, 0.0, 1.0 ) * ( 1.0 - skK );\n  float h = dot( N, L ) * 0.5 + 0.5 + br'],
    ['  vec3 sun = skSunCol', '  { vec3 k = skShade * vec3( 1.36, 1.02, 0.90 ) * mix( vec3( 1.0 ), amb * 1.55, 0.55 ) * mix( skQ.z, 1.0, half1 * 0.75 + 0.25 * sh ); k = mix( k, vec3( 1.07, 0.91, 0.88 ) * dot( k, vec3( 0.3, 0.5, 0.2 ) ), 0.60 ) * 1.34 + vec3( 0.05, 0.02, 0.02 ); shade = mix( shade, k, skK ); }\n  vec3 sun = skSunCol'],
    ['skQ.w * sat )', 'skQ.w * sat * ( 1.0 - skK ) )'],
    ['* skSunCol * p * lit * skP.x', '* skSunCol * p * lit * ( skP.x + skG * 1.1 )'],
    ['skP.y * ( pow( nh, 5.0 )', '( skP.y + skG * 0.45 ) * ( pow( nh, 5.0 )'],
  ]],
  // the face: where light and shade meet runs as an artist would draw it, with a small light on the cheek of the dark side
  face: [[], [
    ['float lit = smoothstep(', '{ vec2 c = vec2( skO.x * sign( dot( L, S ) ), skO.y - skEye ), g = ( c - vec2( - 0.040, - 0.030 ) ) / vec2( 0.021, 0.017 ); g.x += g.y * 0.35; h += ( 0.26 * smoothstep( 1.25, 0.35, dot( g, g ) ) * smoothstep( -0.1, 0.35, dot( L, F ) ) + 0.07 * smoothstep( -0.005, 0.045, c.y ) - 0.05 * smoothstep( -0.035, -0.09, c.y ) ) * step( h, 0.62 ); }\n  float lit = smoothstep('],
    ['uniform vec4 skP;', 'uniform vec4 skP; uniform float skEye;'],
  ]],
  hair: [[['#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += skSun * 0.36;\n#endif\n#include <shadowmap_vertex>']], []],
};
// Xin wears black: in the shade it stays a warm black instead of turning navy, his hair has one soft band of light, and his face is lit evenly and keeps its own tone in the evening sun
const COAL = ['  vec3 sun = skSunCol', '  shade = mix( shade, vec3( 1.12, 0.97, 0.92 ) * dot( shade, vec3( 0.3, 0.5, 0.2 ) ) * 1.30, 0.88 * smoothstep( 0.20, 0.06, dot( alb, vec3( 0.3, 0.6, 0.1 ) ) ) );\n  vec3 sun = skSunCol'];
SWAP.coal = [[], [...SWAP.worn[1], COAL, ['float lit = smoothstep(', 'h = mix( h, h * 0.72 + 0.29, skK );\n  float lit = smoothstep(']]]; // his arms, and his face from afar, are lit as softly as his face near by
SWAP.tress = [SWAP.hair[0], [COAL, ['smoothstep( 0.982, 0.994, ring + st * 0.006 )', 'smoothstep( 0.950, 1.0, ring + st * 0.030 )']]];
SWAP.lit = [[], [...SWAP.worn[1], ['col += alb * skP.w', 'col += alb * vec3( 1.2, 1.0, 0.8 ) * smoothstep( 0.52, 0.44, skA ) * ( 0.05 + 1.5 * skEve );\n  col += alb * skP.w']]]; // paper with stars or lanterns on it: they burn in the dark
// The eyes look aside and up and down: the picture slides a little under the lids, most in the middle of an eye, not at its corners. And the mouth may come from another drawing than the eyes
const gaze = sharp => [['uniform vec4 skP;', 'uniform vec4 skP; uniform float skEye, skMouth; uniform vec4 skEyes, skCell; uniform vec2 skLook;'], ['#include <map_fragment>', `#ifdef USE_MAP
 { vec2 fc = vMapUv * vec2( 4.0, 2.0 ) - skCell.xy, fa = abs( vec2( abs( fc.x - 0.5 ) - skEyes.x, fc.y - skEyes.y ) / skEyes.zw );
 vec2 fu = vMapUv - skLook * skEyes.zw * vec2( ( 1.0 - smoothstep( 0.3, 1.0, fa.x ) ) * ( 1.0 - smoothstep( 0.7, 1.25, fa.y ) ), ( 1.0 - smoothstep( 0.3, 1.05, fa.x ) ) * ( 1.0 - smoothstep( 0.3, 1.0, fa.y ) ) );
 diffuseColor *= mix( texture2D( map, fu, ${sharp} ), texture2D( map, vMapUv + skCell.zw, ${sharp} ), smoothstep( skMouth - 0.012, skMouth + 0.012, fc.y ) ); }
#endif`]];
SWAP.face[1].splice(1, 1, ...gaze('0.0'));
SWAP.calm = [[], [['float lit = smoothstep(', 'h = h * 0.72 + 0.29 + 0.05 * smoothstep( -0.005, 0.045, skO.y - skEye ) - 0.04 * smoothstep( -0.035, -0.09, skO.y - skEye );\n  float lit = smoothstep('], ['vec3 sun = skSunCol', 'vec3 sun = mix( skSunCol, vec3( dot( skSunCol, vec3( 0.4, 0.5, 0.1 ) ) ), 0.55 )'], ['vec3( 1.0, 0.72, 0.5 ) * edge * 0.30', 'vec3( 1.0, 0.72, 0.5 ) * edge * 0.12'], ['smoothstep( 1.0, 0.45, lit ) * 0.16', 'smoothstep( 1.0, 0.45, lit ) * 0.07'], ...gaze('- 1.1')]]; // sharp from afar too: his eyes are narrow
// what burns behind the mask: softly by day, clearly in the dark. The mask itself is lacquer and shines
const EMBER = ['col += alb * skP.w', 'col += alb * vec3( 1.25, 0.95, 0.7 ) * smoothstep( 0.54, 0.46, skA ) * ( 0.26 + 0.85 * skEve );\n  col += alb * skP.w'];
SWAP.armour = [[], [...SWAP.coal[1], EMBER]];
SWAP.lacquer = [[], [...SWAP.worn[1].map(([x, y]) => [x, y.replace('skP.x + skG * 1.1', 'skP.x + 0.55 * ( 1.0 - skK ) + skG * 1.1').replace('skP.y + skG * 0.45', 'skP.y + 0.25 * ( 1.0 - skK ) + skG * 0.45')]), COAL, EMBER, ...gaze('- 1.1')]];
const KINDS = { masker: { worn: 'armour', hair: 'tress', face: 'lacquer' }, xin: { worn: 'coal', hair: 'tress', face: 'calm' }, asami: { worn: 'coal', hair: 'tress', face: 'calm' }, lan: { face: 'calm' }, bo: { face: 'calm' } }, kindOf = (who, k) => KINDS[who]?.[k] || k;
function special(m, kind, eye, own) { // own: what only this face has (which drawing, where it looks)
  const base = Object.getPrototypeOf(m), [vs, fs] = SWAP[kind], swap = (t, l) => { for (const [x, y] of l) t = t.replace(x, y); return t; };
  m.onBeforeCompile = function (p) { base.onBeforeCompile.call(this, p); if (vs.every(([x]) => p.vertexShader.includes(x)) && fs.every(([x]) => p.fragmentShader.includes(x))) { p.vertexShader = swap(p.vertexShader, vs); p.fragmentShader = swap(p.fragmentShader, fs); if (eye) p.uniforms.skEye = { value: eye }; if (own) Object.assign(p.uniforms, own); } else console.warn('sky: people without', kind); };
  m.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + kind; };
  return m;
}

// ------------------------------------------------------------------ names to calculate with (nothing is made while playing)
const a = V(), b = V(), d = V(), e = V(), n = V(), o1 = V(), s1 = V(), q1 = new Quaternion(), q2 = new Quaternion(), qi = new Quaternion(), M = new Matrix4(), M2 = new Matrix4(), M3 = new Matrix4();

export async function createPeople(scene, look) {
  const [pack, clips, ...faces] = await Promise.all([loadPack(url('./assets/people.pack')), loadMoves(loadPack), ...['lan', 'bo'].map(w => picture(`face_${w}`).ready)]);
  const geo = {}, info = pack.scene.userData, list = new Map(), lines = new Map(), wind = look.U?.wind?.value, skins = new Map(), free = Object.fromEntries(Object.keys(PEOPLE).map(k => [k, []])), base = { lan: faces[0].t, bo: faces[1].t }, coming = {};
  faces.forEach(f => { f.users++; });
  const take = p => { p.scene.traverse(o => { if (o.isMesh) geo[o.name] = geo[o.name] || unpack(o.geometry); }); Object.assign(info, p.scene.userData); };
  take(pack);
  // who has a pack of his own is fetched the first time somebody wears him
  const here = who => !!base[who], moves = {}, fetchPerson = who => coming[who] ||= Promise.all([loadPack(url(APART[who])), picture(`face_${who}`).ready, loadMoves(() => loadPack(url(OWNMOVES[who]))).catch(() => null)]).then(([p, f, own]) => { f.users++; take(p);
    const q = moves[who] = { ...clips }; for (const k in clips) if (LIKE[who] && k.endsWith(LIKE[who])) q[`${k.slice(0, -3)}_${who}`] = clips[k]; if (own) for (const k in own) { q[k] = own[k]; q[`${k}_${who}`] = own[k]; } // his own ways to stand and walk; the rest he does like Bo
    base[who] = f.t; }).catch(e => { coming[who] = null; throw e; });

  // --- OWN MOVES (claude/own-moves): how this person jumps, slides, lands and glides. A small file of its own, asked for when somebody wears them; nobody waits for it, until it is there they do it the general way
  const ways = {}, asked = {}, unzip = async b => { const u = new Uint8Array(b); return u[0] !== 0x1f || u[1] !== 0x8b ? u : typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(u); };
  const own = who => asked[who] ||= !hasOwn(who) ? Promise.resolve(null) : bytes(url(`./assets/people/${who}_own.pack`)).then(unzip).then(u => { const l = ways[who] = readOwn(u); for (const c of list.values()) if (c.who === who) c.motion?.learn(l); return l; }).catch(e => { asked[who] = null; console.warn('sky: no own moves of', who, e?.message); return null; });

  const veil = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });

  // everybody has their own window on the sheet of faces; it is one picture for the graphics chip
  function faceOf(who) { const t = free[who].pop() || base[who].clone(); t.repeat.set(0.25, 0.5); t.offset.set(0, 0); t.needsUpdate = t.version === 0; return t; }
  const worn = createWear(look, { info, geo }); let armour = null, mine = null, making = null; const need = L => (!L.own || mine?.ready() ? null : (making ||= import('./own/figure.js').then(m => { mine ||= m.createOwn(look, { info, geo, unpack }); }).catch(e => { making = null; console.warn('sky: no hero of your own', e?.message || e); })).then(() => mine?.need(L)));
  const sight = who => ({ skEye: { value: EYE[who] }, skEyes: { value: new THREE.Vector4(...EYES[who]) }, skMouth: { value: EYES[who][4] }, skCell: { value: new THREE.Vector4(0, 0, 0, 0) }, skLook: { value: new THREE.Vector2() } });
  const setFace = (c, k, m = k) => { if (c.cell === k && c.lips === m) return; c.cell = k; c.lips = m; c.face.offset.set((k & 3) * 0.25, k > 3 ? 0.5 : 0); c.sight.skCell.value.set(k & 3, k >> 2, ((m & 3) - (k & 3)) * 0.25, ((m >> 2) - (k >> 2)) * 0.5); };

  let fly = null, flying = null; const winged = c => { const id = c.mist ? '' : c.trying || cleanWing(c.look?.wing); /* trying: only the figure on the page of your clothes */ if (!id && !c.wings) return; if (fly) return fly.dress(c, id); flying ||= import('./wings/wings.js').then(m => { fly = m.createWings(look); }).catch(e => { flying = null; console.warn('sky: no wings', e?.message || e); }); return flying.then(() => (fly && !c.gone && c.model ? winged(c) : 0)); }; // until they are there you have your umbrella
  const strip = c => { fly?.off(c); mine?.off(c); worn.off(c); c.wear = null; c.skeleton.dispose(); c.head.userData.mine.dispose(); free[c.who].push(c.face); }; // what only this figure had
  const past = c => { const b = c.before; if (!b) return; c.before = null; c.umb.visible = true; b.model.removeFromParent(); b.skeleton.dispose(); b.head.userData.mine.dispose(); free[b.who].push(b.face); };
  function build(c, who, unseen = false) { // unseen: only a body to hold the place, its own moves are not asked for
    if (c.model && c.me && c.model.visible && c.who !== who && look.isWaiting) { past(c); worn.off(c); c.wear = null; c.before = { model: c.model, skeleton: c.skeleton, head: c.head, face: c.face, who: c.who, n: 0 }; } // you: who you were stays until the paint of who you become is made (look.js), so you are never gone
    else if (c.model) { c.model.removeFromParent(); strip(c); }
    const model = c.model = new THREE.Group(), by = {}, all = info[who].bones;
    const bones = all.map(([k, p, x, y, z]) => { const q = by[k] = new THREE.Bone(); q.name = k; q.position.set(x, y, z); if (p < 0) model.add(q); else { q.position.sub(new Vector3(all[p][2], all[p][3], all[p][4])); by[all[p][0]].add(q); } return q; }); for (const k of LOOSE) { const q = by[k] = new THREE.Bone(); q.name = k; by[HOLD[k]].add(q); bones.push(q); }
    model.updateMatrixWorld(true); c.skeleton = new THREE.Skeleton(bones); c.bones = by; c.who = who; c.face = faceOf(who); c.cell = c.lips = 0; c.tilt.add(model);
    const wear = (k, m, shadow) => { const q = new THREE.SkinnedMesh(geo[`${who}_${k}`], m); q.bind(c.skeleton, new Matrix4()); q.castShadow = shadow; q.receiveShadow = true; q.frustumCulled = false; q.name = k; model.add(q); return q; };
    const plain = look.toon({ kind: 'cloth' });
    c.body = wear('body', plain, true); c.hair = wear('hair', plain, true); c.head = wear('head', special(look.toon({ kind: 'skin', map: c.face, face: true }).clone(), kindOf(who, 'face'), EYE[who], c.sight = sight(who)), false); c.away = wear('far', plain, true); c.away.visible = false; c.head.userData.mine = c.head.material; if (kindOf(who, 'face') === 'calm') c.head.material.sk.u.skQ.value.x = 0.26;
    c.umb = new THREE.Mesh(geo.umbrella, plain); c.umb.castShadow = true; c.umb.receiveShadow = true; c.umb.frustumCulled = false; c.umb.name = 'umbrella'; c.umb.morphTargetInfluences[0] = 0; model.add(c.umb);
    if (c.mist) for (const m of [c.away, c.umb]) { // a figure of mist: first only its depth, so that you never look through the face at the back of the head
      const v = m === c.umb ? new THREE.Mesh(m.geometry, veil) : new THREE.SkinnedMesh(m.geometry, veil); if (m === c.umb) { v.morphTargetInfluences = m.morphTargetInfluences; m.add(v); } else { v.bind(c.skeleton, new Matrix4()); model.add(v); }
      v.frustumCulled = false; v.name = 'veil'; Object.defineProperty(v, 'renderOrder', { get: () => 4, set() {} }); // before the colours, whoever fades it
    }
    c.near = [c.body, c.hair, c.head]; c.lines = null; swingOf(c, who); c.motion = createMotion(by, moves[who] || clips, { who, own: ways[who] }); if (!ways[who] && !unseen) own(who); c.fresh = true; c.open = c.openV = c.hand = 0; c.slip = [0, 0]; c.lid = by.x_lid ? by.x_lid.position.clone() : null;
  }
  function skin(kind, map, o) { const k = `${kind} ${map.uuid}`; let m = skins.get(k); if (!m) skins.set(k, m = special(look.toon({ kind: kind === 'hair' || kind === 'tress' ? 'hair' : 'cloth', map, ...(kind === 'tress' ? { gloss: 0.6, rim: 0.4 } : kind === 'coal' || kind === 'armour' ? { rim: 0.4 } : 0), ...o }).clone(), kind)); return m; }
  const silk = (i, map) => skin(LIT.has(i) ? 'lit' : 'worn', map, { rim: 0.7 });
  function put(m, mat) { // who gave this figure another skin (your ghost is thin as mist) keeps it, with the new picture
    if (!m.userData.mine || m.material === m.userData.mine) m.material = mat; else m.material.map = mat.map; m.userData.mine = mat;
    const l = m.userData.edge; if (l) { let k = lines.get(mat.map); if (!k) { k = l.material.clone(); k.map = mat.map; lines.set(mat.map, k); } l.material = k; }
  }
  function drawLines(c) { if (c.lined || !look.outline) return; c.lined = true; for (const m of [c.body, c.hair, c.head, c.umb]) { const k = look.outline(m, m === c.head ? 0.7 : m === c.umb ? 0.8 : 1); if (k) m.userData.edge = k; } }

  // ---------------------------------------------------------------- clothes
  function paint(c) { // everything he wears in its colours, and over it what is his own
    const L = c.look, [p, f, u] = c.pics.filter(q => q.t), own = mine?.ready() ? L.own : null, cloth = t => { const m = skin(kindOf(L.who, 'worn'), t); return own ? mine.skinned(m, own, L.who) : m; };
    put(c.body, cloth(p.t)); if (!own) put(c.hair, skin(kindOf(L.who, 'hair'), p.t)); put(c.away, cloth(f.t)); put(c.umb, silk(L.umbrella, u.t)); mine?.dress(c, L, { skin, put, big: c.me && look.tier !== 'low' ? 512 : 320 });
  }
  function dress(c, l = {}) {
    const L = { who: 'lan', palette: 0, umbrella: 0, ...l }; if (!PEOPLE[L.who]) L.who = 'lan'; L.palette = clamp(L.palette | 0, 0, PALETTES - 1); L.umbrella = clamp(L.umbrella | 0, 0, UMBRELLAS - 1); L.own = L.who !== 'masker' && !c.mist ? cleanOwn(L.own) : null;
    if (c.me) twin.away = TWINS[L.who] || '';
    c.want = L; if (!here(L.who)) { // the old clothes stay on, somebody new is not seen yet, until he is there. If he does not come, it is Lan
      if (!c.model) { build(c, 'lan', true); c.model.visible = false; }
      const old = c.pics; c.pics = [...(old || []), { users: 1, ready: fetchPerson(L.who).then(() => L, () => ({ ...L, who: 'lan' })).then(l2 => { if (c.gone || c.want !== L) return; c.pics = old; dress(c, l2); return Promise.all(c.pics.map(p => p.ready)); }) }]; return;
    }
    const head = need(L); if (head) { if (!c.model) { build(c, 'lan', true); c.model.visible = false; } const old = c.pics; c.pics = [...(old || []), { users: 1, ready: head.then(() => { if (c.gone || c.want !== L) return; c.pics = old; dress(c, mine?.ready() ? L : { ...L, own: null }); return Promise.all((c.pics || []).map(p => p.ready)); }) }]; return; } // the head of your own hero is still under way
    if (c.look && c.look.who === L.who && c.look.palette === L.palette && c.look.umbrella === L.umbrella) { c.look = L; if (c.model) { if (c.pics?.every(p => !p.t || p.on)) paint(c); dressMore(c); } return; }
    const first = c.look?.who !== L.who; if (first) { build(c, L.who); c.lined = false; } c.look = L;
    const big = c.me && look.tier !== 'low' ? '' : 's', pics = [picture(`${L.who}_${L.palette}${big}`), picture(`${L.who}_${L.palette}f`), picture(`silk_${L.umbrella}`)], old = c.pics; pics.forEach(p => { p.users++; }); c.pics = pics;
    const on = () => paint(c);
    const done = () => { old?.forEach(release); };
    if (pics.every(p => p.on)) { on(); done(); c.model.visible = true; }
    else { if (first) { on(); c.model.visible = false; } Promise.all(pics.map(p => p.ready)).then(() => { if (c.pics === pics && !c.gone) { on(); c.model.visible = true; } done(); }, () => { if (c.pics === pics) c.model.visible = true; }); } // the old clothes stay on until the new ones are there
    if (first) drawLines(c); detail(c, c.isFar); dressMore(c);
  }
  function dressMore(c) { worn.dress(c); const f = winged(c), l = c.pics, i = l?.findIndex(p => !p.t); if (i >= 0) l.splice(i, 1); if (l && c.wearing) l.push({ users: 1, ready: c.wearing }); if (l && f) l.push({ users: 1, ready: f }); } // whoever waits for the clothes waits for the hat as well

  // ---------------------------------------------------------------- hair, cloth and what hangs on the belt
  function swingOf(c, who) {
    const by = c.bones, spec = SWING[who], all = c.loose = [];
    for (const k in spec) {
      const q = by[k]; if (!q) continue; const s = spec[k], kid = q.children.find(x => x.isBone), tip = s.tip ? V(...s.tip) : kid ? kid.position.clone() : q.position.clone(), len = tip.length();
      all.push({ q, len, rest: tip.normalize(), cur: V(), was: V(), stiff: s.stiff, drag: s.drag, g: s.g, wind: s.wind, max: s.max * RAD, r: s.r, off: s.off || '', flap: s.flap || null, down: s.down || 0, hit: null, ph: all.length * 1.7 });
    }
    c.solid = BODY[who].map(([k, p, x, q, y, r]) => ({ k, p: by[p], x: V(...x), q: by[q], y: V(...y), r, a: V(), b: V() }));
    for (const s of all) s.hit = c.solid.filter(x => s.off.includes(x.k));
    c.leg = Math.max(...BODY[who].filter(x => x[0] === 't').map(x => x[5])); // the skirt of the coat: six flaps round the hips, each with one hinge
    c.flaps = []; for (let i = 0; i < 6; i++) { const q = by[`x_k${i}`]; if (!q) continue; const t = i * Math.PI / 3, out = V(Math.sin(t) * (SLIM[who] || 1), 0, Math.cos(t)).normalize(); const l = clamp(0.5 + Math.sin(t) * 1.2, 0, 1), mid = by.thigh_r.position.clone().lerp(by.thigh_l.position, l); const far = (q.position.x - mid.x) * out.x + (q.position.z - mid.z) * out.z; c.flaps.push({ q, out, far, free: Math.max(0, c.leg + 0.012 - far), at: q.position.clone(), up: q.position.y - mid.y, axis: V(-out.z, 0, out.x), x: 0, v: 0, ph: i * 2.1, l }); }
    c.at0 = V(); c.vel = V(); c.gather = Object.entries(GATHER[who] || {}).map(([k, y]) => [by[k], y]).filter(o => o[0]); c.held = 0; c.lap = null; if (LAP[who]) import('./echo/skirt_lap.js').then(m => { c.lap = m.createLap(by, LAP[who]); }).catch(() => {});
  }
  const leg = (bone, out) => { d.set(0, -1, 0.02).applyQuaternion(bone.quaternion); return Math.atan2(d.x * out.x + d.z * out.z, Math.max(0.12, -d.y)); };
  const FRONT = V(0, 0, 1);
  function gather(c, dt) { // both legs forward: he sits
    const on = Math.min(leg(c.bones.thigh_l, FRONT), leg(c.bones.thigh_r, FRONT)) > 0.75; c.held = c.fresh ? +on : clamp(c.held + (on ? 5 : -3) * dt, 0, 1); const k = c.held * c.held * (3 - 2 * c.held); const lap = c.sat ? 0.55 : 1; for (const [q, y] of c.gather) if (y.length) q.scale.set(1 - (1 - y[0]) * k, 1 - (1 - y[1] * (y[1] > 1 ? lap : 1)) * k, 1 - (1 - y[2]) * k); else q.scale.set(1 - (y < 1 ? 0.08 : 0.34) * k, 1 - (1 - y) * k, 1 - 0.08 * k);
  }
  const LOW = new Set(['belly', 'slide', 'roll', 'land_hard']);
  function swing(c, dt, t) {
    const jump = c.fresh || c.at0.distanceToSquared(c.root.position) > 9; if (jump) c.at0.copy(c.root.position);
    a.copy(c.root.position).sub(c.at0); c.at0.copy(c.root.position); const h = Math.max(dt, 1e-3); c.vel.lerp(s1.copy(a).divideScalar(h), 1 - Math.exp(-h * 14));
    const wx = wind ? wind.x * wind.z : 0.3, wz = wind ? wind.y * wind.z : 0, k60 = h * 60, own = 0.66 + 0.32 * (c.behind || 0), cx = a.x * own, cy = a.y * 0.6, cz = a.z * own; /* behind: somebody sits behind you on your animal (echo/ride_two.js), your hair and cloak stay out of that face */ // a third of the speed is felt: enough to stream, not to stand on end
    // flaps first: they follow the legs, a little late
    qi.setFromRotationMatrix(M.extractRotation(c.bones.hips.matrixWorld)).invert(); s1.copy(c.vel).applyQuaternion(qi);
    for (const f of c.flaps) {
      const L = leg(c.bones.thigh_l, f.out), R = leg(c.bones.thigh_r, f.out), most = L * f.l + R * (1 - f.l), top = f.l > 0.3 && f.l < 0.7 ? Math.max(L, R) : most;
      let want = Math.max(0, top - 0.02) * 1.02 + Math.min(0, top) * 0.12; want += clamp(-(s1.x * f.out.x + s1.z * f.out.z) * 0.022, -0.05, 0.22) + clamp(-s1.y * 0.03, -0.04, 0.42) + Math.sin(t * 2.3 + f.ph) * 0.018;
      if (jump) { f.x = want; f.v = 0; } f.v += ((want - f.x) * 210 - f.v * 19) * h; f.x = clamp(f.x + f.v * h, Math.max(-0.1, top - 0.16), 1.5); f.q.quaternion.setFromAxisAngle(f.axis, f.x); const co = Math.cos(f.x), si = Math.sin(f.x), lift = Math.max(0, c.leg + 0.012 - f.far * co - f.up * si - f.free); f.q.position.copy(f.at).addScaledVector(f.out, lift * co); f.q.position.y += lift * si; // the hinge moves up when the leg would come through the cloth
    }
    const blown = c.whip?.k > 0.02 ? c.whip : null, puff = blown ? blown.k * h : 0; if (blown) blown.k *= Math.exp(-h * 12); // the wind of your own blow (combat/view.js): it runs on while the body stands still on the hit
    for (const s of c.solid) { s.a.copy(s.x).applyMatrix4(s.p.matrixWorld); s.b.copy(s.y).applyMatrix4(s.q.matrixWorld); }
    const low = LOW.has(c.motion.kind) ? c.root.position.y : -1e9; // OWN MOVES: close to the ground the cloak and the sash lie on it, not in it
    for (const s of c.loose) {
      const q = s.q; q.quaternion.identity(); q.updateWorldMatrix(false, false); o1.setFromMatrixPosition(q.matrixWorld); q1.setFromRotationMatrix(M.extractRotation(q.matrixWorld)); e.copy(s.rest); if (s.flap) { const f = c.flaps[s.flap[0]], g = c.flaps[s.flap[1]]; if (f.x > 0.02 || g.x > 0.02) e.applyQuaternion(f.x > g.x ? f.q.quaternion : g.q.quaternion); } e.applyQuaternion(q1); // e: where it wants to point
      if (s.down) { e.y -= s.down * clamp((-s.rest.y + e.y - 0.02) * 4, 0, 6); e.normalize(); } // cloth below a lifted knee
      if (jump) { s.cur.copy(o1).addScaledVector(e, s.len); s.was.copy(s.cur); }
      s.cur.x += cx; s.cur.y += cy; s.cur.z += cz; s.was.x += cx; s.was.y += cy; s.was.z += cz;
      const keep = Math.pow(1 - s.drag, k60), gust = s.wind * (0.32 + 0.26 * Math.sin(t * 1.9 + s.ph * 0.6) + 0.16 * Math.sin(t * 5.3 + s.ph)) * h;
      b.copy(s.cur).sub(s.was).multiplyScalar(keep); s.was.copy(s.cur); s.cur.add(b).addScaledVector(e, s.stiff * h); s.cur.x += wx * gust; s.cur.z += wz * gust; if (blown) { const p = puff * (0.35 + s.wind); s.cur.x += blown.x * p; s.cur.y += blown.y * p; s.cur.z += blown.z * p; } n.set(0, -1, 0).applyQuaternion(q1); s.cur.addScaledVector(n, -s.g * h).y -= s.g * h; // the weight as drawn is in the shape already: only what is different counts
      for (const x of s.hit) { // out of the body
        n.copy(x.b).sub(x.a); const l = n.lengthSq(), k = l > 1e-8 ? clamp(d.copy(s.cur).sub(x.a).dot(n) / l, 0, 1) : 0; n.multiplyScalar(k).add(x.a); d.copy(s.cur).sub(n); const far = d.length(), r = x.r + s.r; if (far < r && far > 1e-5) s.cur.addScaledVector(d, (r - far) / far);
      }
      if (s.cur.y < low + s.r) s.cur.y = low + s.r;
      d.copy(s.cur).sub(o1); const l = d.length() || 1; d.divideScalar(l); const cos = clamp(d.dot(e), -1, 1);
      if (cos < Math.cos(s.max)) { n.copy(d).addScaledVector(e, -cos); const m = n.length(); if (m > 1e-5) d.copy(e).multiplyScalar(Math.cos(s.max)).addScaledVector(n, Math.sin(s.max) / m); else d.copy(e); }
      s.cur.copy(o1).addScaledVector(d, s.len); d.applyQuaternion(q2.copy(q1).invert()); q.quaternion.setFromUnitVectors(s.rest, d); q.updateWorldMatrix(false, false);
    }
    c.fresh = false;
  }

  // ---------------------------------------------------------------- the umbrella: on the back, or open in the right hand
  function duck(c, dt) {
    c.bones.chest.worldToLocal(a.copy(HEAD).applyMatrix4(c.bones.head.matrixWorld)); const w = c.aside ? SIDE[c.who].stick : STICKS[c.who], k = c.fresh ? 1 : Math.min(1, dt * 16);
    for (let i = 0; i < w.length; i++) { const s = w[i], u = b.copy(s.end).sub(a).dot(s.dir), v = u * u - b.lengthSq() + s.r * s.r, t = v > 0 ? clamp(Math.sqrt(v) - u, 0, s.far) : 0; c.slip[i] += (t - c.slip[i]) * k; }
  }
  const LONG = 0.72; // from where the hand would hold the folded umbrella to its lower end
  function umbrella(c, up, dt, flat) {
    const h = Math.min(dt, 1 / 30), want = up ? 1 : 0;
    if (up && c.hand < 0.35) c.openV = 0; else { c.openV += ((want - c.open) * (up ? 330 : 420) - c.openV * (up ? 17 : 34)) * h; c.open = clamp(c.open + c.openV * h, 0, 1.12); } // it pops open once it is in the hand
    c.hand = clamp(c.hand + (up || c.open > 0.25 ? 10 : -6) * dt, 0, 1); const k = c.hand * c.hand * (3 - 2 * c.hand), g = c.umb, B = c.aside ? SIDE[c.who] : BACK[c.who];
    M2.copy(c.model.matrixWorld).invert(); M3.multiplyMatrices(M2, c.bones.chest.matrixWorld); a.copy(B.at).addScaledVector(B.dir, c.slip[0]).applyMatrix4(M3); q1.setFromRotationMatrix(M.extractRotation(M3));
    // a back bent hollow (flat on the belly, a dive): the lower end is lifted over the coat
    d.copy(B.dir).applyQuaternion(q1); q1.multiply(B.q); M3.multiplyMatrices(M2, c.bones.hips.matrixWorld); n.setFromMatrixColumn(M3, 2).normalize().negate(); e.setFromMatrixPosition(M3);
    const lack = 0.15 - (b.copy(a).addScaledVector(d, 0.66).sub(e).dot(n)); if (lack > 0) q1.premultiply(q2.setFromUnitVectors(d, b.copy(d).multiplyScalar(0.66).addScaledVector(n, Math.min(lack, 0.5)).normalize()));
    if (flat && k < 1) { // OWN MOVES: with your back near the ground (a slide, a roll) the lower end lies on the ground, not in it
      d.set(0, 1, 0).applyQuaternion(q1); const low = a.y + d.y * LONG, y = clamp((0.03 - a.y) / LONG, -0.98, 0.7), w = Math.hypot(d.x, d.z); if (low < 0.03 && w > 0.05) { const m = Math.sqrt(1 - y * y) / w; q1.premultiply(q2.setFromUnitVectors(d, b.set(d.x * m, y, d.z * m))); }
    }
    if (k > 0) { M3.multiplyMatrices(M2, c.bones[SHAFT.bone].matrixWorld); b.copy(HAND.at).applyMatrix4(M3); q2.setFromRotationMatrix(M.extractRotation(M3)).multiply(HAND.q); if (c.lend) { b.copy(c.lend); q2.set(0, 0, 0, 1); } /* your arms are full: who you carry holds it (echo/carry_pose.js) */ a.lerp(b, k); a.y += Math.sin(k * Math.PI) * 0.12; q1.slerp(q2, k); }
    const winged_ = c.mounted || c.wings && !c.wings.away; if (winged_) g.visible = false; else if (g.visible === false && c.hadWings) g.visible = true; c.hadWings = !!winged_; // PRINCESS WINGS
    if (!winged_ && (UNDER[c.who] || c.caped || c.full !== undefined)) g.visible = !c.before && (k > 0.04 || !UNDER[c.who] && !c.caped && !c.full); /* full: somebody lies in your arms, nothing sticks through them (echo/carry_pose.js) */ // caped: a cloak lies over it (combat/view_worn.js)
    g.position.copy(a); g.quaternion.copy(q1); g.morphTargetInfluences[0] = c.open;
  }

  // the face. extra.face goes first, then a moment (extra.feel.now, echo/feel.js), what belongs to the movement, and a mood. No change is a jump: the lids half close on the way
  const dice = c => (c.seed = (c.seed * 16807) % 2147483647) / 2147483647, SOFT = 0b10110001; // SOFT: the drawings with open eyes, they blink
  function mood(c, extra, dt) {
    const F = extra.feel, f = extra.face || F?.now || c.motion.face || F?.mood || 'open', [e0, m] = FACES[f] || FACES.open; let k = e0;
    if (e0 !== c.eyes) { if (SOFT >> e0 & 1 && SOFT >> c.eyes & 1 && f !== 'wow' && f !== 'hup') c.lid2 = 0.06; c.eyes = e0; } c.lid2 -= dt;
    c.blink -= dt; if (e0 === 1 && m === 0) { if (c.blink < 0.5) k = 2; } // heavy eyes fall shut for a while
    else if (SOFT >> e0 & 1) { if (c.blink < 0.16) k = c.blink < 0.04 || c.blink > 0.12 ? (e0 ? k : 1) : 2; else if (c.lid2 > 0) k = 1; }
    if (c.blink <= 0) c.blink = dice(c) < 0.14 ? 0.24 : 1.6 + dice(c) * 3.6; // sometimes twice
    setFace(c, k, m); if (!c.isFar) sees(c, extra, dt, k);
  }
  // the eyes go first, the head follows (moves.js). With nothing to see they wander a little by themselves
  function sees(c, extra, dt, k) {
    const at = extra.look ? s1.fromArray(extra.look) : extra.feel?.at ? s1.copy(extra.feel.at) : null, E = c.gaze; let x = 0, y = 0;
    if (at && Number.isFinite(at.x + at.y + at.z)) { c.bones.head.worldToLocal(at); at.y -= 0.09; at.z -= 0.07; const a = Math.atan2(at.x, at.z); if (Math.abs(a) < 1.9) { x = clamp(a / 0.62, -1, 1); y = clamp(-Math.atan2(at.y, Math.hypot(at.x, at.z)) / 0.55, -1, 1); } }
    else { if ((E.t -= dt) < 0) { const off = dice(c) < 0.45; E.t = off ? 0.5 + dice(c) * 1.1 : 1.2 + dice(c) * 2.6; E.wx = off ? dice(c) * 1.3 - 0.65 : 0; E.wy = off ? dice(c) * 0.5 - 0.2 : 0; } x = E.wx; y = E.wy; }
    if (Math.abs(x - E.x) > 0.75 && c.blink > 0.3 && k === 0 && dice(c) < 0.05) c.blink = 0.16;
    const q = c.fresh ? 1 : 1 - Math.exp(-dt * 22); E.x += (x - E.x) * q; E.y += (y - E.y) * q; const on = (c.closed ?? CLOSED[c.who]) >> k & 1 ? 0 : 1; c.sight.skLook.value.set(E.x * 0.23 * on / 4, E.y * 0.2 * on / 2); // shares of an eye, then of the whole sheet
  }

  // ---------------------------------------------------------------- the contract
  function make(id, l = {}, { label = null, me = false } = {}) {
    remove(id);
    const c = { id, me, root: new THREE.Group(), tilt: new THREE.Group(), look: null, isFar: false, clip: null, fade: 0.2, squash: 0, squashV: 0, label: null, blink: 2, eyes: 0, lid2: 0, gaze: { x: 0, y: 0, wx: 0, wy: 0, t: 1 }, seed: 7 + list.size * 911, gone: false, mist: id === 'ghost', frame: () => ({ bones: info[c.who].bones, eye: c.sight.skEye.value, paint: armour ||= look.toon({ kind: 'metal', vertexColors: true, side: THREE.DoubleSide, rim: 0.8 }), outline: look.outline, waiting: () => !!look.isWaiting?.(c.root), far: () => worn.far(c) }), helmet: f => worn.helmet(c, f) }; // 'ghost': your best run, drawn thin (main.js fades it); the light shape is enough
    c.root.userData.first = !!c.me; c.root.add(c.tilt); scene.add(c.root); dress(c, l); // first: look.js makes the paint of this one before any other
    if (label) { c.label = nameTag(label); c.root.add(c.label); }
    list.set(id, c); return c;
  }
  function play(c, clip, fade = 0.2) { c.clip = clip; c.fade = fade; c.X = clip ? { anim: clip, fade } : null; }
  // p: a runner (or somebody else's, with the same fields); x, y, z, yaw: where to draw
  function pose(c, p, x, y, z, yaw, dt, t, extra = {}) {
    c.root.position.set(x, y, z); c.root.rotation.set(0, yaw, 0); /* all three: a ride of the fair tilts you (echo/fair.js), after it you stand upright again */ c.root.visible = !(p.dead > 0); if (!c.root.visible) { c.fresh = true; return; }
    if (c.before && (++c.before.n > 900 || (c.before.n > 3 && c.model.visible && !look.isWaiting(c.root)))) past(c);
    if (c.before) c.umb.visible = false; // one umbrella is enough
    if (c.X && !extra.anim) { extra = Object.assign(c.X, extra); extra.anim = c.clip; }
    const air = p.glide && !extra.fly || extra.umbrella > 0.5, hold = extra.umbrella; if (c.wings) c.wings.away = c.behind > 0; /* somebody sits behind you on your animal (echo/ride_two.js): the umbrella, as before */ const own = c.wings && !c.wings.away; if (own) extra.umbrella = 0; /* no stick in the hand */ c.motion.update(p, dt, t, extra); if (own) { extra.umbrella = hold; fly.pose(c, p.glide && !extra.anim && !extra.body && !c.full, dt); } c.mounted = false; extra?.body?.(c, dt); /* on an animal (echo/ride_sit.js says so): no umbrella and no wings, only the animal jumps and flies (the owner, 1-1) */ mood(c, extra, dt); // body: who bends down to an animal (echo/touch.js)
    const h = Math.min(dt, 1 / 30); c.squashV += (-c.squash * 260 - c.squashV * 18) * h; c.squash = clamp(c.squash + c.squashV * h, -1, 1); const q = 1 + c.squash * 0.3; c.tilt.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); // a jelly wobble for landing and jumping
    c.tilt.position.y = c.hover || 0; c.root.updateWorldMatrix(false, false); c.tilt.updateWorldMatrix(false, false); c.model.updateWorldMatrix(false, false);
    if (c.lid) c.bones.x_lid.position.copy(c.lid).addScaledVector(STICKS.bo[1].dir, c.slip[1]);
    c.bones.hips.updateMatrixWorld(true); duck(c, dt);
    if (c.gather.length || LAP[c.who]) gather(c, dt);
    if (!c.isFar) swing(c, Math.min(dt, 1 / 24), t); if (c.lap) { c.lap.set(c.held * c.held * (3 - 2 * c.held)); if (c.held > 0) c.bones.hips.updateMatrixWorld(true); } umbrella(c, air && !c.mounted && !(c.wings && !c.wings.away), dt, !!p.ground); if (c.wings) { fly.step(c, air && !c.mounted, dt, p, !!extra.anim || !!extra.body || !!c.busy); c.wings.mesh.visible = !c.before && !c.mounted && !c.wings.away && c.wings.here > 0; } worn.move(c, dt, t, p, !!extra.anim || !!extra.body || !!c.busy);
  }
  function nameTag(text) {
    const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = 256; k.height = 64;
    g.font = '700 34px system-ui, "PingFang SC", "Noto Sans SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s = String(text).slice(0, 14); g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = 'rgba(24,38,52,.8)'; g.strokeText(s, 128, 34, 244); g.fillStyle = '#FFFDF4'; g.fillText(s, 128, 34, 244);
    const tx = new THREE.CanvasTexture(k); tx.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, toneMapped: false })); o.scale.set(1.24, 0.31, 1); o.position.y = 1.92; o.renderOrder = 6; return o;
  }
  function detail(c, v) { v = !!v || c.mist; c.isFar = v; for (const m of c.near) m.visible = !v; c.away.visible = v; const l = c.umb.userData.edge; if (l && !l.userData.gone) l.visible = !v && look.tier !== 'low'; if (v) c.fresh = true; worn.far(c); }
  function remove(id) {
    const c = list.get(id); if (!c) return; c.gone = true; scene.remove(c.root); past(c); strip(c); c.pics?.forEach(release); c.pics = null;
    if (c.label) { c.label.material.map.dispose(); c.label.material.dispose(); } list.delete(id);
  }
  // one thing by itself, for a chest that opens: { group, h, r, update(t), dispose() }, its foot on 0,0,0. null: it did not come
  async function show(id) {
    const k = WEAR_ID[id]; if (!k) return null; if (k.slot !== 'umbrella') return worn.show(id);
    const p = picture(`silk_${k.n}`); p.users++; await p.ready; const m = new THREE.Mesh(geo.umbrella, silk(k.n, p.t)), group = new THREE.Group(), g = geo.umbrella, q = g.morphAttributes.position[0], b = { x: 0, lo: 9, hi: -9 }; for (let i = 0; i < q.count; i++) { b.x = Math.max(b.x, Math.abs(g.attributes.position.getX(i) + q.getX(i))); const y = g.attributes.position.getY(i) + q.getY(i); b.lo = Math.min(b.lo, y); b.hi = Math.max(b.hi, y); }
    m.morphTargetInfluences[0] = 1; m.castShadow = true; m.position.y = -b.lo; group.add(m); look.outline?.(m, 0.8); return { group, h: b.hi - b.lo, r: b.x, update(t) { m.rotation.y = t * 0.3; }, dispose() { group.removeFromParent(); release(p); } };
  }
  return { list, own, make, dress, play, pose, detail, remove, wear: show, set land(C) { worn.land = C; }, clear() { [...list.keys()].forEach(remove); } };
}
