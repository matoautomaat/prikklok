// WOLKENTUIN, the harbour of the great ship: the quay with a small sign for every other land, the red gate over the way to it, and the signposts that point there.
//   const D = harbourWood(C)            what you bump into and stand on, for C.more (quay, gangway and the ship itself: ship.js DECK)
//   const Q = createHarbour({ C, here, lang, ship, look })  ->  { group, lands: [{ key, x, z }], ready (promise: the pictures are painted), dispose }
//   plates(H, here)                     the signs on the quay: one for every other land of LANDS. One more land: nothing to do here, there is room for eight
// All pictures and words of the harbour stand on one small sheet that the browser paints itself (land pictures: assets/lands/<key>.webp), so all signs are one stroke for the card.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { HERD } from '../places/turtle.js';
import { LANDS } from '../courses.js';
import { DECK } from './ship.js';

const { sin, cos, PI, max, atan2, hypot, abs } = Math, url = p => new URL(p, import.meta.url).href, wrap = a => a - 2 * PI * Math.round(a / (2 * PI));
const ROOM = [1.78, 2.96, 4.14, -1.62, 2.37, 3.55, 4.73, -1.0], TEXT = { ship: ['Reisschip', '云上大船'], more: ['Naar andere landen', '去别的天空之地'] }; // where they stand along the quay; the second four in a row before it
export const plates = (H, here) => LANDS.filter(k => k !== here).slice(0, 8).map((key, i) => { const s = sin(H.yaw), c = cos(H.yaw), a = ROOM[i], b = i < 4 ? 1.12 : -1.28; return { key, i, x: H.x + a * c + b * s, y: H.y, z: H.z + b * c - a * s, yaw: H.yaw + PI, fx: H.x + a * c + (b - 0.8) * s, fz: H.z + (b - 0.8) * c - a * s }; }); // fx, fz: where you stand to read it
export const floor = (C, x, z) => { let y = -1e9; for (const s of C.solids) if (s.kind === 'land' && abs(x - s.x) < s.hx + 1 && abs(z - s.z) < s.hz + 1 && !s.wall && s.sd(x, z) < 0) y = max(y, s.top(x, z)); return y > -1e8 ? y : 0; };
export const posts = C => { const g = C.harbour.gate; return C.harbour.signs.map(s => { const y = floor(C, s.x, s.z), to = atan2(g.x - s.x, g.z - s.z); return { ...s, y, turn: wrap(s.yaw + PI - to) }; }); }; // turn: 0 = straight on for who reads it, above 0 = to the right, about PI = behind you

export function harbourWood(C, here) {
  const H = C.harbour, g = H.gate, gy = floor(C, g.x, g.z), out = DECK(H), q = o => out.push({ look: 'none', kind: 'cyl', ...o });
  for (const s of [-1, 1]) q({ x: g.x + s * 1.75 * cos(g.yaw), y: gy + 3.6, z: g.z - s * 1.75 * sin(g.yaw), r: 0.24, h: 3.9, name: 'gate' });
  for (const p of posts(C)) q({ x: p.x, y: p.y + 2.5, z: p.z, r: 0.17, h: 2.7, name: 'post' }); for (const p of plates(H, here)) q({ x: p.x, y: p.y + 1.7, z: p.z, r: 0.34, h: 1.75, name: 'plate' });
  return out;
}

// ------------------------------------------------------------ the sheet: 4 x 2 lands of 256 x 220, below them the board of the gate, the board of the posts and two arrows
const W = 1024, HIGH = 660, CELL = { gate: [0, 440, 640, 188], post: [644, 440, 250, 116], arrow: [900, 440, 100, 100], back: [770, 558, 100, 100] };
CELL.arrow = [648, 562, 96, 96]; CELL.back = [748, 562, 96, 96];
const land = i => [(i % 4) * 256, (i >> 2) * 220, 256, 220];
export function paintShip(g, x, y, k) { // the ship as a small picture; k: how wide / 100
  g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = g.lineCap = 'round'; const f = (c, d, l = 2.2) => { const p = new Path2D(d); g.fillStyle = c; g.fill(p); if (l) { g.lineWidth = l; g.strokeStyle = '#4b2f2a'; g.stroke(p); } };
  f('none', 'M0 0'); g.lineWidth = 3; g.strokeStyle = '#4b2f2a'; g.stroke(new Path2D('M34 62V20M56 62V4M80 58V26')); f('#fff1d6', 'M36 54C28 44 27 32 35 22 47 26 51 36 50 54Z'); f('#fff1d6', 'M58 56C48 40 48 22 57 6 74 14 80 34 76 56Z'); f('#fff1d6', 'M81 54C78 44 78 36 81 28 90 32 93 42 92 54Z'); f('#f2a184', 'M31.500 34C36 30 42 32 48 38L46 32C43 27 39 24 35 22ZM52 26C60 20 70 24 77 34L74 25C70 16 64 10 57 6Z', 0);
  f('#a8693f', 'M12 60C24 66 78 68 97 56 95 74 84 84 58 84 34 84 20 78 12 60Z'); f('#3f8f8c', 'M12 60C24 66 78 68 97 56L96 62C78 73 26 72 14.500 65Z', 1.6); f('#fdf6e4', 'M14 62C4 58 2 48 7 40L1 38C5 31 14 32 15 39 15 46 14 50 21 63Z'); g.fillStyle = '#ffd877'; for (const [a, b] of [[30, 75], [44, 78], [58, 78.500], [72, 76]]) { g.beginPath(); g.arc(a, b, 2.6, 0, 7); g.fill(); } g.restore();
}
function paper(g, [x, y, w, h], tone = '#f7ecd2') { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = tone; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(150,104,60,.08)'; for (let i = 0; i < 9; i++) g.fillRect(x, y + ((i * 47) % h), w, 1.5); g.strokeStyle = 'rgba(158,62,46,.75)'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.restore(); }
function words(g, s, x, y, size, wide, color = '#3b2c2c') { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; let n = size; do g.font = `600 ${n}px "Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Songti SC","Noto Serif SC","Noto Serif CJK SC",serif`; while (g.measureText(s).width > wide && --n > 12); g.fillText(s, x, y); }
function sheetOf(keys, zh, done) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = HIGH; const g = cv.getContext('2d');
  keys.forEach((k, i) => { const [x, y, w, h] = land(i), v = HERD[k].veil; paper(g, land(i)); const sky = g.createLinearGradient(0, y + 12, 0, y + 164); sky.addColorStop(0, v[0]); sky.addColorStop(0.7, v[1]); sky.addColorStop(1, v[2]); g.fillStyle = sky; g.fillRect(x + 12, y + 12, w - 24, 150); words(g, HERD[k].name[zh], x + w / 2, y + 189, 35, w - 26); });
  { const c = CELL.gate, [x, y, w, h] = c; paper(g, c); paintShip(g, x + 22, y + 14, 1.86); words(g, TEXT.ship[zh], x + 422, y + 74, 66, 390); words(g, TEXT.more[zh], x + 422, y + 134, 32, 390, '#a2402f'); }
  { const c = CELL.post, [x, y, w, h] = c; paper(g, c); paintShip(g, x + 14, y + 10, 1.06); words(g, TEXT.ship[zh], x + 182, y + h / 2, 40, 116); }
  for (const [k, d] of [['arrow', 'M48 12 82 50H62V84H34V50H14Z'], ['back', 'M30 86V44C30 20 72 20 72 44V54H88L62 84 36 54H52V44C52 40 48 40 48 44V86Z']]) { const [x, y] = CELL[k]; g.save(); g.translate(x, y); g.fillStyle = '#f3e3c0'; g.fillRect(0, 0, CELL[k][2], CELL[k][3]); const p = new Path2D(d); g.fillStyle = '#c8452f'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#fff6df'; g.stroke(p); g.fill(p); g.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4;
  const ready = Promise.all(keys.map((k, i) => new Promise(r => { const m = new Image(); m.onload = () => { const [x, y, w] = land(i), a = 196; g.save(); g.beginPath(); g.rect(x + 12, y + 12, w - 24, 150); g.clip(); g.drawImage(m, x + (w - a) / 2, y + 14, a, a * 19 / 26); g.restore(); r(); }; m.onerror = r; m.src = url(`../assets/lands/${k}.webp`); }))).then(() => { t.needsUpdate = true; done?.(); });
  return { t, ready };
}

export function createHarbour({ C, here, lang, ship, look }) {
  const H = C.harbour, group = new THREE.Group(), zh = lang === 'zh' ? 1 : 0, keys = LANDS.filter(k => k !== here), all = plates(H, here), signs = posts(C); group.name = 'lt_jetty'; // castle.js knows it by this name
  // everything of wood in one mesh for each kind of paint
  const bag = {}, M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), E = new THREE.Euler(), made = [];
  const put = (kind, g, m) => { const b = bag[kind] ||= { p: [], n: [], c: [], u: [], i: [] }, k = b.p.length / 3, a = g.attributes; N.getNormalMatrix(m); for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize(); b.n.push(v.x, v.y, v.z); b.c.push(a.color ? a.color.getX(i) : 1, a.color ? a.color.getY(i) : 1, a.color ? a.color.getZ(i) : 1); b.u.push(a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0); } for (let i = 0; i < g.index.count; i++) b.i.push(g.index.getX(i) + k); };
  const at = (x, y, z, yaw) => M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E.set(0, yaw, 0)), new THREE.Vector3(1, 1, 1)), model = (name, m) => { for (const p of ship.parts(name)) put(p.name, p.geometry, m); };
  const face = (m, [cx, cy, cw, ch], x, y, z, w, h, { turn = 0, back = false, round = false } = {}) => { // a flat picture on a board, seen from +z (back: from -z)
    const b = bag.face ||= { p: [], n: [], c: [], u: [], i: [] }, k = b.p.length / 3, s = back ? -1 : 1, rim = round ? Array.from({ length: 14 }, (_, i) => [cos(i / 7 * PI), sin(-i / 7 * PI)]) : [[-1, 1], [1, 1], [1, -1], [-1, -1]]; for (const [a, d] of rim) { const px = a * w / 2, py = d * h / 2; v.set(x + s * (px * cos(turn) + py * sin(turn)), y + py * cos(turn) - px * sin(turn), z).applyMatrix4(m); b.p.push(v.x, v.y, v.z); v.set(0, 0, s).transformDirection(m); b.n.push(v.x, v.y, v.z); b.c.push(1, 1, 1); b.u.push((cx + 1.5 + (a + 1) / 2 * (cw - 3)) / W, (cy + 1.5 + (1 - d) / 2 * (ch - 3)) / HIGH); } for (let i = 1; i < rim.length - 1; i++) b.i.push(k, k + i + 1, k + i);
  };
  model('ship_quay', at(H.x, H.y, H.z, H.yaw).clone()); for (const p of all) { const m = at(p.x, p.y, p.z, p.yaw).clone(); model('ship_plate', m); face(m, land(p.i), 0, 1.29, 0.032, 0.94, 0.94 * 220 / 256); }
  { const g = H.gate, m = at(g.x, floor(C, g.x, g.z), g.z, g.yaw).clone(); model('ship_gate', m); face(m, CELL.gate, 0, 3.32, 0.056, 2.62, 0.77); face(m, CELL.gate, 0, 3.32, -0.056, 2.62, 0.77, { back: true }); }
  const plank = new THREE.BoxGeometry(1.46, 0.6, 0.07), plankC = new Float32Array(24 * 3).map((_, i) => [0.78, 0.62, 0.46][i % 3]); plank.setAttribute('color', new THREE.BufferAttribute(plankC, 3)); { const u = plank.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.9, u.getY(i) * 0.3); }
  for (const s of signs) { const m = at(s.x, s.y, s.z, s.yaw).clone(); model('ship_post', m); put('wood', plank, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 1.95, 0.09))); // the front and, for who comes from the other side, the back
    for (const back of [false, true]) { const z = back ? 0.05 : 0.13, k = wrap(s.turn + (back ? PI : 0)), behind = abs(k) > 2.4; face(m, CELL.post, (back ? 1 : -1) * 0.19, 1.95, z, 1.02, 0.5, { back }); face(m, behind ? CELL.back : CELL.arrow, (back ? -1 : 1) * 0.52, 1.95, z, 0.36, 0.36, { back, turn: behind ? 0 : k, round: true }); } }
  const pic = sheetOf(keys, zh), sign = look.toon({ kind: 'cloth', map: pic.t, vertexColors: true, glow: 0.22, rim: 0.2 });
  for (const [k, b] of Object.entries(bag)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setIndex(b.i); const m = new THREE.Mesh(g, k === 'face' ? sign : ship.M[k] || ship.M.paint); m.name = k; m.castShadow = k === 'paint' || k === 'wood'; m.receiveShadow = true; made.push(g); group.add(m); if (k === 'paint' || k === 'wood') look.outline?.(m, 1); }
  plank.dispose(); return { group, quay: group, lands: all, signs, ready: pic.ready, dispose() { group.removeFromParent(); for (const g of made) g.dispose(); pic.t.dispose(); } };
}
