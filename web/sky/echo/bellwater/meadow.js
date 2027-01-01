// Bellwater Reach, the picture of the meadow behind the wharf (places/bellwater_meadow.js): stepping stones, a place to sit by the brook, and the name of the land on the small gate.
//   meadow(M, C, COL, low)     flowers, stones and seat, into the drawing of the land           const B = board({ w, lang })   B.mesh   B.update(me)   B.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
const { PI, sin, cos, hypot } = Math, TAU = PI * 2;
export function meadow(M, C, COL, low) {
  const flat = new T.CylinderGeometry(1, 1.08, 1, low ? 7 : 10), { stones, rest: q } = C.meadow, tone = [COL.stone, 0xdcd2ba, COL.stone2];
  stones.forEach(([x, y, z], i) => M.put(flat, tone[i % 3], x, y + .02, z, { yaw: i * 1.7, s: [.5 + (i * 3 % 4) * .05, .12, .42 + (i * 5 % 3) * .05] }));
  M.put(flat, 0xdcd2ba, q.x, q.y + .01, q.z, { s: [.8, .12, .8] }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M.put(flat, tone[(i * 2) % 3], q.x + sin(a) * 1.45, q.y, q.z + cos(a) * 1.45, { yaw: a, s: [.56, .12, .5] }); }
  // a low table with a pot and two cups, three cushions
  const x = q.x + .1, z = q.z, y = q.y + .07; M.put(flat, COL.plank, x, y + .36, z, { s: [.62, .07, .62] }); M.put(flat, COL.dark, x, y + .17, z, { s: [.2, .34, .2] }); M.ball(COL.jade, x, y + .52, z, [.16, .13, .16]); M.ball(COL.ridge, x, y + .66, z, .04); for (const s of [-1, 1]) M.put(flat, COL.cream, x + s * .34, y + .43, z + .14, { s: [.065, .08, .065] });
  [COL.red, COL.ridge, COL.tile2].forEach((c, i) => { const a = i / 3 * TAU + .5; M.put(flat, c, x + sin(a) * 1.2, y + .08, z + cos(a) * 1.2, { yaw: a, s: [.34, .15, .34] }); });
}
// The bands of flowers: open blossoms that stand above the grass, a dozen to a bed. The meadow's own flowers (nature.js) are too few and small on a weak phone to show a colour from afar
export function beds(M, C, low) {
  const petal = new T.CircleGeometry(1, 5).rotateX(-PI / 2), heart = new T.CircleGeometry(1, 3).rotateX(-PI / 2), n = low ? 15 : 22, white = 0xfff6e6;
  C.meadow.beds.forEach(([x, z, hue], j) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + j * 1.3, r = Math.sqrt((i + .5) / n) * 1.25, u = x + sin(a) * r, v = z + cos(a) * r, h = C.ground(u, v) + .3 + (i * 7 % 5) * .035, k = .135 + (i * 3 % 4) * .018, o = { yaw: a, rx: .35 * sin(i * 1.9 + j), rz: .35 * cos(i * 2.7) }; M.put(petal, i % 6 ? hue : white, u, h, v, { ...o, s: k }); M.put(heart, i % 6 ? 0xfff0b0 : 0xffc93c, u, h + .012, v, { ...o, s: k * .36 }); } });
}
// The board of the small gate: the name of the land on both sides. One drawing, and only while you are near enough to read it
const AT = [-1.4, 3.15, 33], FACE = [1.8, .6];
export function board({ w, lang }) {
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 128; const g = cv.getContext('2d'), zh = lang === 'zh', s = zh ? '钟水湾' : 'Bellwater Reach'; let n = zh ? 78 : 54;
  g.fillStyle = '#f7ecd2'; g.fillRect(0, 0, 384, 128); g.strokeStyle = 'rgba(158,62,46,.8)'; g.lineWidth = 4; g.strokeRect(8, 8, 368, 112); g.fillStyle = '#3b2c2c'; g.textAlign = 'center'; g.textBaseline = 'middle';
  do g.font = `600 ${n}px "Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Songti SC","Noto Serif SC","Noto Serif CJK SC",serif`; while (g.measureText(s).width > 336 && --n > 20); g.fillText(s, 192, 67);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const P = [], N = [], U = [], K = []; for (const s of [1, -1]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(AT[0] + s * a * FACE[0] / 2, AT[1] + b * FACE[1] / 2, AT[2] + s * .068); N.push(0, 0, s); U.push((a + 1) / 2, (b + 1) / 2); K.push(1, 1, 1); }
  const o = new T.BufferGeometry(); for (const [k, a, i] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', K, 3]]) o.setAttribute(k, new T.Float32BufferAttribute(a, i)); o.setIndex(P.map((_, i) => i).slice(0, 12));
  const mesh = new T.Mesh(o, w.look.toon({ kind: 'cloth', map: t, vertexColors: true, glow: .22, rim: .2 })); mesh.name = 'bw_board'; mesh.receiveShadow = true;
  return { mesh, update(me) { mesh.visible = hypot(me.x - AT[0], me.z - AT[2]) < 60; }, dispose() { t.dispose(); } };
}
