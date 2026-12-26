// WOLKENTUIN: pictures of what you wear and carry, drawn from their own shapes: a sword in your bag is the sword in your hand.
// What never shows on the body (helmet, harness, jewels) has a small shape here of its own. Painted once on a small canvas, without the
// graphics card, then kept: no waiting, no light to put back, and sharp on the cream paper.
//   itemArt(id)     html of a picture of 96 dots; paintItems(element) paints the empty ones in there, gives how many
//   meshOf(item)    the shape itself (view_gear.js throws it away again)
import { ITEMS } from './rules/hero.js';
import { forge, weapon, disposeMesh } from '../combat/view_gear.js';

const { sin, cos, PI, min, max } = Math, PX = 112, gold = 0xf0ac4e, dark = 0x293d66, ink = 0x18223d, white = 0xf6ffff, leather = 0x7a4f3a;
const mix = (a, b, k) => { const n = parseInt(a.slice(1), 16), f = i => Math.round((n >> i & 255) * (1 - k) + (b >> i & 255) * k); return f(16) << 16 | f(8) << 8 | f(0); };
const SHAPE = {
  helmet({ loft, gem, tri }, c) {
    const low = mix(c, ink, .35); loft([[-.3, .31, .3], [-.02, .36, .36], [.2, .31, .32], [.36, .17, .18], [.42, 0, 0]], c, 10); loft([[.34, .03, .05], [.62, .012, .03], [.66, 0, 0]], gold, 5);
    loft([[-.04, .385, .385], [.05, .375, .375]], gold, 10); tri([-.2, -.02, .36], [.2, -.02, .36], [0, -.34, .4], ink, 1); // the dark opening for the face
    loft([[-.02, .03, .03, 0, .4], [-.26, .018, .02, 0, .4]], gold, 4); loft([[-.42, .05, .1, -.3, .1], [.0, .07, .16, -.33, .1]], low, 5); loft([[-.42, .05, .1, .3, .1], [.0, .07, .16, .33, .1]], low, 5); gem(0, .15, .37, .06, .08, white);
  },
  chest({ loft, gem }, c) {
    const low = mix(c, ink, .3); loft([[-.42, .27, .18], [-.18, .24, .17], [.08, .34, .22], [.28, .36, .2], [.4, .2, .14]], c, 12); loft([[-.44, .3, .2], [-.36, .27, .185]], gold, 12); loft([[-.16, .26, .19], [-.11, .265, .195]], gold, 12);
    for (const s of [-1, 1]) { loft([[.12, .08, .13, s * .42], [.27, .16, .18, s * .38], [.4, .1, .13, s * .32], [.43, 0, 0, s * .3]], low, 8); loft([[.1, .1, .14, s * .43], [.14, .11, .15, s * .425]], gold, 8); } gem(0, .12, .23, .08, .11, white);
  },
  gloves({ loft, gem }, c) {
    for (const s of [-1, 1]) { const x = s * .24, low = mix(c, ink, .3); loft([[-.4, .15, .13, x], [-.12, .1, .09, x]], low, 8); loft([[-.42, .165, .145, x], [-.36, .16, .14, x]], gold, 8); loft([[-.12, .1, .09, x], [.02, .13, .09, x], [.16, .12, .08, x]], c, 8);
      for (let i = 0; i < 4; i++) loft([[.14, .032, .045, x - .09 + i * .06], [.3 + (i === 1 || i === 2 ? .06 : 0), .028, .04, x - .1 + i * .066], [.34 + (i === 1 || i === 2 ? .06 : 0), 0, 0, x - .1 + i * .066]], c, 5);
      loft([[-.02, .04, .05, x - s * .12], [.14, .032, .04, x - s * .2], [.18, 0, 0, x - s * .21]], low, 5); gem(x, .04, .1, .045, .06, gold); }
  },
  boots({ loft }, c) {
    for (const s of [-1, 1]) { const x = s * .19, z = s * .05, low = mix(c, ink, .35); loft([[-.3, .1, .12, x, z], [.02, .095, .11, x, z], [.34, .135, .14, x, z]], c, 9); loft([[.32, .155, .16, x, z], [.4, .15, .155, x, z]], gold, 9); loft([[-.05, .112, .125, x, z], [0, .112, .125, x, z]], gold, 9);
      loft([[-.4, .115, .27, x, z + .13], [-.3, .11, .24, x, z + .12], [-.2, .085, .13, x, z + .06], [-.16, 0, 0, x, z]], low, 10); loft([[-.44, .125, .285, x, z + .13], [-.4, .125, .28, x, z + .13]], ink, 10); }
  },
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
  cloak({ tri, gem }, c) { // folds that hang from a clasp
    const n = 14, row = (y, w, d) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n * 2 - 1; return [u * w, y + .035 * cos(i * PI) * (y < 0 ? 1 : 0) - Math.abs(u) * .04, d * (i % 2 ? 1 : .35) - u * u * .06]; }), rows = [row(.38, .13, .05), row(.22, .27, .07), row(-.1, .33, .09), row(-.42, .41, .11)];
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const l = i % 2 ? .98 : .68, a = rows[k], b = rows[k + 1], col = k === 2 && i % 2 ? mix(c, white, .12) : c; tri(a[i], a[i + 1], b[i + 1], col, l); tri(a[i], b[i + 1], b[i], col, l); }
    for (let i = 0; i < n; i++) { const a = rows[3], up = q => [q[0], q[1] + .05, q[2] + .004]; tri(a[i], a[i + 1], up(a[i + 1]), gold, i % 2 ? 1 : .8); tri(a[i], up(a[i + 1]), up(a[i]), gold, i % 2 ? 1 : .8); } gem(-.1, .36, .12, .055, .06, gold); gem(.1, .36, .12, .055, .06, gold); gem(0, .33, .13, .05, .055, white);
  },
};
export function meshOf(i) { const f = SHAPE[i.slot]; if (!f) return weapon(i.family, i.tint); const F = forge(); f(F, i.tint); return F.build('item-' + i.family); }
// how a thing lies in its picture: turned round its length, and leaning
const LIE = { shield: [.45, .08], helmet: [.5, 0], chest: [.4, 0], gloves: [.18, .1], boots: [.75, 0], necklace: [0, 0], ring: [.55, .12], artifact: [.35, 0], cloak: [.25, 0], bow: [PI / 2, -.62], book: [.5, -.16], gauntlets: [.5, -.35], hammer: [.35, -.72], staff: [.5, -.78], dual: [.5, -.6], wand: [.5, -.7] };

const kept = new Map();
function paint(id) {
  const i = ITEMS[id], key = i.family + i.tint, had = kept.get(key); if (had) return had;
  const e = document.createElement('canvas'); e.width = e.height = PX; const g = e.getContext('2d'), m = meshOf(i), P = m.geometry.attributes.position.array, C = m.geometry.attributes.color, [turn, lean] = LIE[i.slot === 'weapon' || i.slot === 'offhand' ? i.family : i.slot] || [.5, -.78], cy = cos(turn), sy = sin(turn), cz = cos(lean), sz = sin(lean), tip = .22, ct = cos(tip), st = sin(tip);
  const F = []; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (let k = 0; k < P.length; k += 9) { const f = { p: [], z: 0, c: '' }; for (let v = 0; v < 9; v += 3) { const x = P[k + v] * cy + P[k + v + 2] * sy, z0 = P[k + v + 2] * cy - P[k + v] * sy, y = P[k + v + 1] * ct - z0 * st, z = z0 * ct + P[k + v + 1] * st, X = x * cz - y * sz, Y = x * sz + y * cz; f.p.push(X, Y); f.z += z; x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); }
    const n = k / 3, q = v => Math.round(255 * Math.pow(min(1, max(0, v)), 1 / 2.2)); f.c = `rgb(${q(C.getX(n))},${q(C.getY(n))},${q(C.getZ(n))})`; F.push(f); }
  disposeMesh(m); F.sort((a, b) => a.z - b.z); const s = PX * .86 / max(x1 - x0, y1 - y0), ox = PX / 2 - (x0 + x1) / 2 * s, oy = PX / 2 + (y0 + y1) / 2 * s, path = f => { g.beginPath(); for (let v = 0; v < 6; v += 2) g.lineTo(ox + f.p[v] * s, oy - f.p[v + 1] * s); g.closePath(); };
  g.lineJoin = 'round'; g.strokeStyle = '#24383b'; g.lineWidth = 5; for (const f of F) { path(f); g.stroke(); } // one ink line round the whole
  g.lineWidth = .9; for (const f of F) { path(f); g.fillStyle = g.strokeStyle = f.c; g.fill(); g.stroke(); }
  kept.set(key, e); return e;
}
export const itemArt = id => `<canvas class="it-art" width="${PX}" height="${PX}" data-item-art="${id}"></canvas>`;
export function paintItems(root) { let n = 0; for (const e of root.querySelectorAll('canvas[data-item-art]')) { const id = e.dataset.itemArt; e.removeAttribute('data-item-art'); if (ITEMS[id]) { e.getContext('2d').drawImage(paint(id), 0, 0); n++; } } return n; }
export const warmItems = ids => { const t = performance.now(); for (const id of ids) { if (ITEMS[id]) paint(id); if (performance.now() - t > 5) return false; } return true; }; // a few at a time, before the page is opened
