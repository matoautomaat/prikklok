// BOARD GAMES: what stands on the stone table in the world: every piece of a board in one drawing, made anew when something moved. Pieces: art/sky/parks.py.
//   const B = createBoard3d(H, o, table)      B.show(game, text, turned, stools)      B.visible      B.dispose()       text: what the view of the game says in paint()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const LIGHT = [1, .93, .78], DARK = [.20, .47, .43], GOLD = [1, .74, .22], TOP = .8015, SQ = .09;
export const EMPTY = { chess: 'RNBQKBNRPPPPPPPP' + '.'.repeat(32) + 'pppppppprnbqkbnr' + String.fromCharCode(104, 104), four: '.'.repeat(42) + 'z' };
const FOUR = { C: .078, Y: .075 }, AMBER = [1, .62, .20], TEAL = [.16, .50, .55], RACK = [.50, .30, .20], BRIGHT = [1.5, 1.45, 1.3]; // the measures of fo_rack in art/sky/parks.py
function heap() { // triangles of many things
  const pos = [], nor = [], col = [], idx = []; return { pos, nor, col, idx,
    add(g, x, y, z, yaw, k, tint) { const c = Math.cos(yaw) * k, s = Math.sin(yaw) * k; for (const m of g.children) { const a = m.geometry.attributes, n = pos.length / 3, ix = m.geometry.index, l = a.position.count; for (let i = 0; i < l; i++) { const px = a.position.getX(i), pz = a.position.getZ(i), nx = a.normal.getX(i), nz = a.normal.getZ(i); pos.push(x + px * c + pz * s, y + a.position.getY(i) * k, z + pz * c - px * s); nor.push((nx * c + nz * s) / k, a.normal.getY(i), (nz * c - nx * s) / k); const q = a.color ? [a.color.getX(i), a.color.getY(i), a.color.getZ(i)] : [1, 1, 1]; col.push(q[0] * tint[0], q[1] * tint[1], q[2] * tint[2]); } for (let i = 0; i < (ix ? ix.count : l); i++) idx.push((ix ? ix.getX(i) : i) + n); } },
    slab(x, y, z, yaw, w, l, t, tint) { const c = Math.cos(yaw), s = Math.sin(yaw), P = (a, b, v) => [x + a * c + b * s, y + v, z + b * c - a * s]; for (const [q, n] of [[[P(-w, l, t), P(w, l, t), P(w, -l, t), P(-w, -l, t)], [0, 1, 0]], [[P(-w, l, 0), P(w, l, 0), P(w, l, t), P(-w, l, t)], [s, 0, c]], [[P(w, l, 0), P(w, -l, 0), P(w, -l, t), P(w, l, t)], [c, 0, -s]], [[P(w, -l, 0), P(-w, -l, 0), P(-w, -l, t), P(w, -l, t)], [-s, 0, -c]], [[P(-w, -l, 0), P(-w, l, 0), P(-w, l, t), P(-w, -l, t)], [-c, 0, s]]]) { const i = pos.length / 3; for (const v of q) { pos.push(...v); nor.push(...n); col.push(...tint); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); } }, // a card, or a heap of them
    flat(x, y, z, h, tint) { const n = pos.length / 3; for (const [a, b] of [[-h, -h], [h, -h], [h, h], [-h, h]]) { pos.push(x + a, y, z + b); nor.push(0, 1, 0); col.push(...tint); } idx.push(n, n + 2, n + 1, n, n + 3, n + 2); } };
}
const BUILD = {
  chess(h, s, turned, get) { // white sits at -x, or turned: at +x
    const k = turned ? -1 : 1, at = q => [((q >> 3) - 3.5) * SQ * k, ((q & 7) - 3.5) * SQ * k]; for (const i of [64, 65]) { const q = s.charCodeAt(i) - 40; if (q < 64 && q >= 0) h.flat(at(q)[0], TOP, at(q)[1], SQ / 2, GOLD); }
    for (let q = 0; q < 64; q++) { const c = s[q], l = c.toLowerCase(); if (!'pnbrqk'.includes(l)) continue; const white = c !== l, [x, z] = at(q); h.add(get('ch_' + l), x, TOP, z, white === !turned ? 0 : Math.PI, 1, white ? LIGHT : DARK); }
  },
  four(h, s, turned, get) { // left is left from the first stool, where the camera is
    const last = s.charCodeAt(42) - 40; h.add(get('fo_rack'), 0, TOP, 0, 0, 1, RACK);
    for (let i = 0; i < 42; i++) if (s[i] === '0' || s[i] === '1') h.add(get('fo_disc'), 0, TOP + FOUR.Y + Math.floor(i / 7) * FOUR.C, (i % 7 - 3) * FOUR.C, 0, 1, (s[i] === '0' ? AMBER : TEAL).map((v, q) => v * (i === last ? BRIGHT[q] : 1)));
  },
};
const INK = [[.85, .28, .20], [.16, .42, .78], [.20, .55, .28], [.50, .32, .72]], CREAM = [1, .95, .82], BACK = [.13, .36, .38], RTOP = .8015;
BUILD.cards = (h, s, turned, get, stools, t) => { // the heap, the pile with the element on top, and everybody's cards in a fan before him
  if (!s) { h.slab(-.10, RTOP, 0, .1, .055, .08, .05, BACK); return; } const c = +s[0], top = +s.slice(1 + c, 3 + c), el = INK[+s[3 + c]] || CREAM; h.slab(-.12, RTOP, 0, .1, .055, .08, .05, BACK); h.slab(.08, RTOP, .01, -.2, .055, .08, .012, CREAM); h.slab(.07, RTOP + .012, 0, (top * 37 % 17 - 8) / 40, .055, .08, .003, CREAM); h.slab(.07, RTOP + .0151, 0, (top * 37 % 17 - 8) / 40, .045, .068, .0006, el); h.slab(.07, RTOP + .0158, 0, (top * 37 % 17 - 8) / 40, .018, .024, .0005, CREAM);
  for (let i = 0; i < c; i++) { const q = t.stools[stools[i]]; if (!q) continue; const n = Math.min(14, s.charCodeAt(1 + i) - 40), a = Math.atan2(q.x - t.x, q.z - t.z); for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * Math.min(.055, .5 / n), x = Math.cos(a) * u + Math.sin(a) * (.58 - u * u * .4), z = -Math.sin(a) * u + Math.cos(a) * (.58 - u * u * .4); h.slab(x, RTOP + k * .0016, z, a - u * .9, .038, .056, .0015, BACK.map(v => v * (.86 + .28 * (k % 2)))); } }
};
const ROOMS = [[.37, .62, .63], [.79, .31, .24], [.66, .41, .23], [.25, .29, .53], [.95, .87, .66], [.56, .70, .79], [.73, .54, .35]], PAWN = [[.94, .63, .2], [.17, .5, .53], [.79, .35, .54], [.42, .56, .23], [.48, .39, .72]], NIGHT = [.10, .15, .30], MOON = [1, .9, .58];
BUILD.moon = (h, s, turned, get, stools, t) => { // the seven places in a ring around the lamp that is gone, everybody's marker where he asked last, and the cards before him
  for (let k = 0; k < 4; k++) h.slab(0, RTOP, 0, k * Math.PI / 8, .33, .33, .002, NIGHT); h.slab(0, RTOP + .0025, 0, .4, .05, .05, .004, MOON); h.slab(0, RTOP + .0025, 0, .4 + Math.PI / 4, .05, .05, .004, MOON); const c = +s?.[0] || 0;
  for (let r = 0; r < 7; r++) { const a = r / 7 * Math.PI * 2, x = Math.sin(a) * .22, z = Math.cos(a) * .22; h.slab(x, RTOP + .0025, z, a, .058, .046, .006, ROOMS[r]); for (let i = 0; i < c; i++) if (s.charCodeAt(3 + i) - 65 - 6 === r) { const u = (i - (c - 1) / 2) * .026; h.slab(x + Math.cos(a) * u, RTOP + .0085, z - Math.sin(a) * u, a, .012, .012, .045, PAWN[i]); } }
  for (let i = 0; i < c; i++) { const q = t.stools[stools[i]]; if (!q) continue; const n = Math.floor(16 / c), a = Math.atan2(q.x - t.x, q.z - t.z); for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * .05, x = Math.cos(a) * u + Math.sin(a) * (.6 - u * u * .4), z = -Math.sin(a) * u + Math.cos(a) * (.6 - u * u * .4); h.slab(x, RTOP + k * .0016, z, a - u * .9, .036, .054, .0015, NIGHT.map(v => v * (1.3 + .5 * (k % 2)))); } }
};
export function createBoard3d(H, o, t) {
  const kinds = new Map(), get = n => { if (!kinds.has(n)) kinds.set(n, H.kit.w.pieces.make(H.low ? n + '_lo' : n)); return kinds.get(n); }, mat = H.kit.w.look.toon({ vertexColors: true, kind: 'plain' }).clone(); let mesh = null, last = '';
  return {
    show(g_, text, turned = false, stools = []) {
      const key = g_ + text + turned + stools; if (key === last) return; last = key; const h = heap(); BUILD[g_ === 'round' ? 'cards' : g_](h, text, turned, get, stools, t); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(h.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(h.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(h.col, 3)); g.setIndex(h.idx); g.computeBoundingSphere();
      if (!mesh) { mesh = new THREE.Mesh(g, mat); H.place(mesh, o, t.x, 0, t.z); H.mesh(mesh, o); mesh.receiveShadow = true; mesh.onBeforeRender = () => {}; } else { mesh.geometry.dispose(); mesh.geometry = g; }
    },
    get mesh() { return mesh; }, get visible() { return !!mesh?.visible; }, set visible(v) { if (mesh) mesh.visible = v; },
  };
}
