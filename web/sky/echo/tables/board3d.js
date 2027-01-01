// BOARD GAMES: what stands on the stone table in the world: every piece of a board in one drawing, made anew when something moved. Pieces: art/sky/parks.py.
//   const B = createBoard3d(H, o, table)      B.show(text, turned)      B.visible      B.dispose()       text: what the view of the game says in paint()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const LIGHT = [1, .93, .78], DARK = [.20, .47, .43], GOLD = [1, .74, .22], TOP = .8015, SQ = .09;
export const EMPTY = { chess: 'RNBQKBNRPPPPPPPP' + '.'.repeat(32) + 'pppppppprnbqkbnr' + String.fromCharCode(104, 104), four: '.'.repeat(42) + 'z' };
const FOUR = { C: .078, Y: .075 }, AMBER = [1, .62, .20], TEAL = [.16, .50, .55], RACK = [.50, .30, .20], BRIGHT = [1.5, 1.45, 1.3]; // the measures of fo_rack in art/sky/parks.py
function heap() { // triangles of many things
  const pos = [], nor = [], col = [], idx = []; return { pos, nor, col, idx,
    add(g, x, y, z, yaw, k, tint) { const c = Math.cos(yaw) * k, s = Math.sin(yaw) * k; for (const m of g.children) { const a = m.geometry.attributes, n = pos.length / 3, ix = m.geometry.index, l = a.position.count; for (let i = 0; i < l; i++) { const px = a.position.getX(i), pz = a.position.getZ(i), nx = a.normal.getX(i), nz = a.normal.getZ(i); pos.push(x + px * c + pz * s, y + a.position.getY(i) * k, z + pz * c - px * s); nor.push((nx * c + nz * s) / k, a.normal.getY(i), (nz * c - nx * s) / k); const q = a.color ? [a.color.getX(i), a.color.getY(i), a.color.getZ(i)] : [1, 1, 1]; col.push(q[0] * tint[0], q[1] * tint[1], q[2] * tint[2]); } for (let i = 0; i < (ix ? ix.count : l); i++) idx.push((ix ? ix.getX(i) : i) + n); } },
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
export function createBoard3d(H, o, t) {
  const kinds = new Map(), get = n => { if (!kinds.has(n)) kinds.set(n, H.kit.w.pieces.make(H.low ? n + '_lo' : n)); return kinds.get(n); }, mat = H.kit.w.look.toon({ vertexColors: true, kind: 'plain' }).clone(); let mesh = null, last = '';
  return {
    show(text, turned = false) {
      const key = text + turned; if (key === last) return; last = key; const h = heap(); BUILD[t.g](h, text, turned, get); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(h.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(h.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(h.col, 3)); g.setIndex(h.idx); g.computeBoundingSphere();
      if (!mesh) { mesh = new THREE.Mesh(g, mat); H.place(mesh, o, t.x, 0, t.z); H.mesh(mesh, o); mesh.receiveShadow = true; mesh.onBeforeRender = () => {}; } else { mesh.geometry.dispose(); mesh.geometry = g; }
    },
    get mesh() { return mesh; }, get visible() { return !!mesh?.visible; }, set visible(v) { if (mesh) mesh.visible = v; },
  };
}
