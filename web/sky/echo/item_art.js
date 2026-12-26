// WOLKENTUIN: pictures of what you wear and carry, drawn from their own shapes: a sword in your bag is the sword in your hand.
// Helmet, harness, gloves, boots and cloak: the thing on your body too (item_worn.js), so every set has its own outline here. Jewels have a small shape here. Painted once on a small canvas, without the
// graphics card, then kept: no waiting, no light to put back, and sharp on the cream paper.
//   itemArt(id)     html of a picture of 96 dots; paintItems(element) paints the empty ones in there, gives how many
//   meshOf(item)    the shape itself of a weapon or a jewel (view_gear.js throws it away again)
import { ITEMS } from './rules/hero.js';
import { styleOf } from './helm.js';
import { wornShape } from './item_worn.js';
import { forge, weapon, disposeMesh } from '../combat/view_gear.js';

const { sin, cos, PI, min, max } = Math, PX = 112, gold = 0xf0ac4e, dark = 0x293d66, ink = 0x18223d, white = 0xf6ffff, leather = 0x7a4f3a;
const mix = (a, b, k) => { const n = parseInt(a.slice(1), 16), f = i => Math.round((n >> i & 255) * (1 - k) + (b >> i & 255) * k); return f(16) << 16 | f(8) << 8 | f(0); };
const SHAPE = {
  necklace({ loft, gem }, c) {
    for (let i = 0; i <= 22; i++) { const a = PI * (.12 + .76 * i / 22) + PI, x = .36 * cos(a), y = .16 + .42 * sin(a) * (1 + .12 * sin(a)); if (i % 1 === 0) loft([[y - .035, 0, 0, x], [y, .033, .033, x], [y + .035, 0, 0, x]], i % 4 ? gold : 0xffec98, 6); }
    gem(0, -.4, .02, .13, .19, c); loft([[-.2, 0, 0, 0, .02], [-.225, .1, .06, 0, .02], [-.26, 0, 0, 0, .02]], gold, 7); gem(0, -.38, .12, .045, .07, mix(c, white, .75));
  },
  ring({ tri, gem, loft }, c) {
    const n = 20, m = 6, R = .27, r = .058, q = (i, j) => { const a = i / n * 2 * PI, b = j / m * 2 * PI, d = R + r * cos(b); return [d * cos(a), -.12 + d * sin(a), r * 1.35 * sin(b)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const l = .62 + .38 * Math.abs(cos((j + .5) / m * 2 * PI - .8)); tri(q(i, j), q(i + 1, j), q(i + 1, j + 1), gold, l); tri(q(i, j), q(i + 1, j + 1), q(i, j + 1), gold, l); }
    loft([[.12, .06, .06], [.21, .125, .1]], gold, 6); gem(0, .28, 0, .155, .14, c); gem(-.03, .31, .1, .05, .05, mix(c, white, .8));
  },
  artifact({ tri, loft, gem }, c) { // a compass on its stand
    const disc = (r, z, col, n = 18) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI; tri([0, .04, z], [r * cos(a), .04 + r * sin(a), z], [r * cos(b), .04 + r * sin(b), z], col, 1); } };
    loft([[-.46, .24, .16], [-.4, .24, .16], [-.36, .07, .06], [-.26, .05, .05]], gold, 10); disc(.37, -.03, 0xc98a34); disc(.345, 0, gold); disc(.285, .02, dark); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; gem(.24 * cos(a), .04 + .24 * sin(a), .04, .016, i % 2 ? .016 : .03, 0xffec98); }
    const s = .52, d = (r, a) => [r * cos(a + s), .04 + r * sin(a + s), .05]; tri(d(.23, PI / 2), d(.05, 0), d(.05, PI), c, 1); tri(d(.23, -PI / 2), d(.05, 0), d(.05, PI), white, .92); gem(0, .04, .07, .035, .035, gold); loft([[.4, .03, .02], [.46, .05, .03], [.5, 0, 0]], gold, 6);
  },
};
export function meshOf(i) { const f = SHAPE[i.slot]; if (!f) return weapon(i.family, i.tint); const F = forge(); f(F, i.tint); return F.build('item-' + i.family); }
// how a thing lies in its picture: turned round its length, and leaning
const LIE = { shield: [.45, .08], helmet: [.5, 0], chest: [.4, 0], gloves: [.12, 0], boots: [.8, 0], necklace: [0, 0], ring: [.55, .12], artifact: [.35, 0], cloak: [PI + .3, 0], bow: [PI / 2, -.62], book: [.5, -.16], gauntlets: [.5, -.35], hammer: [.35, -.72], staff: [.5, -.78], dual: [.5, -.6], wand: [.5, -.7] };

const kept = new Map();
function paint(id) {
  const i = ITEMS[id], [turn, lean] = LIE[i.slot === 'weapon' || i.slot === 'offhand' ? i.family : i.slot] || [.5, -.78], key = styleOf(id) === null ? i.family + i.tint : id, had = kept.get(key); if (had) return had;
  const e = document.createElement('canvas'); e.width = e.height = PX; const g = e.getContext('2d'), on = wornShape(id, turn), m = on ? null : meshOf(i), P = on ? on.position : m.geometry.attributes.position.array, C = on ? on.color : m.geometry.attributes.color.array, cy = cos(turn), sy = sin(turn), cz = cos(lean), sz = sin(lean), tip = .22, ct = cos(tip), st = sin(tip);
  const F = []; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (let k = 0; k < P.length; k += 9) { const f = { p: [], z: 0, c: '' }; for (let v = 0; v < 9; v += 3) { const x = P[k + v] * cy + P[k + v + 2] * sy, z0 = P[k + v + 2] * cy - P[k + v] * sy, y = P[k + v + 1] * ct - z0 * st, z = z0 * ct + P[k + v + 1] * st, X = x * cz - y * sz, Y = x * sz + y * cz; f.p.push(X, Y); f.z += z; x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); }
    const q = v => Math.round(255 * Math.pow(min(1, max(0, v)), 1 / 2.2)); f.c = `rgb(${q(C[k])},${q(C[k + 1])},${q(C[k + 2])})`; if (on && k >= on.own) f.z -= .13; F.push(f); }
  if (m) disposeMesh(m); F.sort((a, b) => a.z - b.z); const s = PX * .86 / max(x1 - x0, y1 - y0), ox = PX / 2 - (x0 + x1) / 2 * s, oy = PX / 2 + (y0 + y1) / 2 * s, path = f => { g.beginPath(); for (let v = 0; v < 6; v += 2) g.lineTo(ox + f.p[v] * s, oy - f.p[v + 1] * s); g.closePath(); };
  g.lineJoin = 'round'; g.strokeStyle = '#24383b'; g.lineWidth = 5; for (const f of F) { path(f); g.stroke(); } // one ink line round the whole
  g.lineWidth = .9; for (const f of F) { path(f); g.fillStyle = g.strokeStyle = f.c; g.fill(); g.stroke(); }
  kept.set(key, e); return e;
}
export const itemArt = id => `<canvas class="it-art" width="${PX}" height="${PX}" data-item-art="${id}"></canvas>`;
export function paintItems(root) { let n = 0; for (const e of root.querySelectorAll('canvas[data-item-art]')) { const id = e.dataset.itemArt; e.removeAttribute('data-item-art'); if (ITEMS[id]) { e.getContext('2d').drawImage(paint(id), 0, 0); n++; } } return n; }
export const warmItems = ids => { const t = performance.now(); for (const id of ids) { if (ITEMS[id]) paint(id); if (performance.now() - t > 5) return false; } return true; }; // a few at a time, before the page is opened
