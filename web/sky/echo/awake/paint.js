// WOLKENTUIN: the flowers of the waking garden, painted here on one small sheet: sixteen pictures of 128 dots. No file, no download.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, abs, PI } = Math;
export const CELLS = { blue: 0, yellow: 1, white: 2, rose: 3, spray: 4, ivy: 5, lupin: 6, fern: 7, wing: 8, koi: 9, wing2: 10, lily: 11, mixed: 12, blush: 13, moss: 14, tall: 15 };
const S = 128;
export function flowerSheet(low) {
  const k = low ? 1 : 2, c = document.createElement('canvas'); c.width = c.height = S * 4 * k; const g = c.getContext('2d'); g.scale(k, k); let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);
  const cell = (i, f) => { g.save(); g.translate(i % 4 * S, (i >> 2) * S); g.beginPath(); g.rect(1, 1, S - 2, S - 2); g.clip(); f(); g.restore(); };
  const oval = (x, y, a, b, t, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, t, 0, PI * 2); g.fill(); };
  const stem = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + (x1 - x0) * .15, (y0 + y1) / 2, x1, y1); g.stroke(); };
  const blade = (x, h, lean, w, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w, S); g.quadraticCurveTo(x + lean * .3 - w * .4, S - h * .6, x + lean, S - h); g.quadraticCurveTo(x + lean * .3 + w, S - h * .55, x + w, S); g.fill(); };
  const GREEN = ['#5f9a30', '#7db53a', '#9ccb48', '#4d8a30'], tuft = (n, h) => { for (let i = 0; i < n; i++) blade(rr(24, 104), h * rr(.6, 1), rr(-22, 22), rr(1.6, 3), GREEN[i % 4]); };
  const bloom = (x, y, r, n, petal, light, heart, w = .42) => { const a0 = R() * 3; for (let i = 0; i < n; i++) { const a = a0 + i / n * PI * 2; oval(x + cos(a) * r * .6, y + sin(a) * r * .56, r * .46, r * w * .62, a, i % 2 ? petal : light); } oval(x, y, r * .27, r * .24, 0, heart); };
  const rose = (x, y, r, dark, mid, light) => { oval(x, y, r, r * .94, 0, dark); for (let i = 0; i < 5; i++) { const a = i * 1.26 + x; oval(x + cos(a) * r * .42, y + sin(a) * r * .38, r * .58, r * .44, a + 1.4, mid); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + y; oval(x + cos(a) * r * .22, y + sin(a) * r * .2 - r * .06, r * .42, r * .3, a + 1.3, light); } g.strokeStyle = dark; g.lineWidth = r * .1; g.beginPath(); for (let t = 0; t < 9; t += .3) { const q = r * .045 * t; g.lineTo(x + cos(t + x) * q, y - r * .06 + sin(t + x) * q * .85); } g.stroke(); };
  const leaves = (n, x0, x1, y0, y1, a = 9) => { for (let i = 0; i < n; i++) { const x = rr(x0, x1), y = rr(y0, y1), t = rr(0, 3.1), z = rr(.7, 1.15) * a; oval(x, y, z, z * .52, t, GREEN[(i * 7) % 4]); g.strokeStyle = 'rgba(210,240,140,.45)'; g.lineWidth = .9; g.beginPath(); g.moveTo(x - cos(t) * z * .8, y - sin(t) * z * .8); g.lineTo(x + cos(t) * z * .8, y + sin(t) * z * .8); g.stroke(); } };
  const field = (i, n, f, h = 62) => cell(i, () => { tuft(13, h); const l = Array.from({ length: n }, (_, j) => [17 + 94 * ((j * .618 + .13) % 1), 18 + 56 * ((j * .4142 + i * .23) % 1) + 10 * abs((j * .618 + .13) % 1 - .5)]).sort((a, b) => a[1] - b[1]); for (const [x, y] of l) stem(64 + (x - 64) * .35, S, x, y, 1.9, '#5d9a35'); for (const [x, y] of l) f(x, y); });
  field(0, 9, (x, y) => bloom(x, y, rr(11, 14), 9, '#2f63d8', '#5d92f4', '#1d3a9c'));
  field(1, 10, (x, y) => bloom(x, y, rr(10, 13), 5, '#ffc81e', '#ffe352', '#e89a12', .75));
  field(2, 8, (x, y) => { oval(x, y + 1, 13, 12, 0, '#b9c6dc'); bloom(x, y, rr(12, 14.5), 10, '#f4f6fb', '#dfe6f4', '#f5b01e', .36); oval(x, y, 4.6, 4.2, 0, '#f5b01e'); });
  cell(3, () => { leaves(64, 14, 114, 26, 126, 10); for (let i = 0; i < 11; i++) { const q = i % 3; rose(18 + 92 * ((i * .618 + .2) % 1), 22 + 82 * ((i * .37 + .1) % 1), rr(10, 14.5), ['#b01238', '#d63a68', '#e8809c'][q], ['#d92a52', '#ee6a90', '#f8a8bc'][q], ['#f4587a', '#ff9fb8', '#ffd3dc'][q]); } });
  cell(4, () => { leaves(46, 8, 120, 10, 118, 9); for (let i = 0; i < 13; i++) { const q = i % 3; rose(12 + 104 * ((i * .618 + .4) % 1), 12 + 104 * ((i * .43 + .2) % 1), rr(8.5, 12.5), ['#d13a66', '#e98aa6', '#c21f48'][q], ['#ee6d92', '#f9b6c8', '#e2446c'][q], ['#ffabc2', '#ffe3ea', '#f9809e'][q]); } });
  cell(5, () => leaves(84, 6, 122, 6, 122, 10));
  cell(6, () => { tuft(9, 50); for (let j = 0; j < 5; j++) { const x = 18 + j * 23 + rr(-4, 4), y0 = rr(12, 30); stem(64 + (x - 64) * .5, S, x, y0, 2, '#5d9a35'); for (let i = 0; i < 15; i++) { const y = y0 + i * 4.3, w = 3 + i * .36; for (const s of [-1, 1]) oval(x + s * w * .62, y + rr(-1, 1), w * .74, 3.1, s * .5, ['#5a49c8', '#7f74e6', '#a69cf6'][(i + (s > 0)) % 3]); } } });
  cell(7, () => { for (let j = 0; j < 9; j++) { const a = -PI / 2 + (j - 4) * .3, l = rr(76, 104); for (let i = 3; i < 17; i++) { const u = i / 17, x = 64 + cos(a) * l * u, y = 122 + sin(a) * l * u + u * u * 22, w = 11 * (1 - u) + 2; for (const s of [-1, 1]) oval(x + cos(a + s * 1.2) * w * .7, y + sin(a + s * 1.2) * w * .7, w * .72, 2.3, a + s * 1.0, GREEN[(i + j) % 3]); } } });
  const wing = (i, a, b, d) => cell(i, () => { oval(70, 44, 52, 34, -.5, d); oval(58, 92, 38, 26, .55, d); oval(72, 43, 44, 26, -.5, a); oval(58, 91, 30, 19, .55, a); oval(80, 38, 22, 13, -.5, b); oval(60, 92, 14, 9, .55, b); for (const [x, y] of [[112, 24], [118, 40], [92, 104]]) oval(x, y, 3.4, 3.4, 0, '#fff6d8'); });
  wing(8, '#4f9cf0', '#a8d8ff', '#1d3f8f'); wing(10, '#ffb42e', '#ffe58a', '#8a4312');
  cell(9, () => { oval(56, 64, 40, 15, 0, '#fff4e6'); oval(82, 64, 18, 13, 0, '#f26a24'); oval(48, 60, 15, 10, .2, '#f0591c'); oval(28, 65, 9, 7, 0, '#f58238'); g.fillStyle = 'rgba(255,214,176,.95)'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(20, 64); g.quadraticCurveTo(8, 64 + s * 6, 2, 64 + s * 20); g.quadraticCurveTo(16, 64 + s * 12, 24, 64); g.fill(); oval(70, 64 + s * 17, 11, 5, s * .8, 'rgba(255,214,176,.95)'); } oval(92, 58, 2, 2, 0, '#2b1a12'); oval(92, 70, 2, 2, 0, '#2b1a12'); });
  cell(11, () => { for (const [n, r, col, y] of [[9, 46, '#f7a8c4', 74], [8, 36, '#ffd0de', 68], [6, 24, '#fff0f4', 62]]) for (let i = 0; i < n; i++) { const a = -PI + (i + .5) / n * PI; oval(64 + cos(a) * r * .8, y + sin(a) * r * .72, r * .62, r * .25, a, col); } oval(64, 70, 11, 7, 0, '#ffc93a'); });
  field(12, 11, (x, y) => { const q = (x * 7 | 0) % 4; bloom(x, y, rr(9, 13), q === 1 ? 5 : 9, ['#2f63d8', '#ffc81e', '#ffffff', '#f0628c'][q], ['#5d92f4', '#ffe352', '#f1f4ff', '#ff9ab6'][q], q === 2 ? '#ffc02c' : '#7a4a12'); });
  field(13, 8, (x, y) => rose(x, y, rr(9, 12), '#e98aa6', '#f9b6c8', '#fff0f3'), 70);
  cell(14, () => { for (let i = 0; i < 420; i++) { const a = R() * 6.3, d = Math.sqrt(R()) * 58, x = 64 + cos(a) * d, y = 64 + sin(a) * d; oval(x, y, rr(2, 4.4), rr(1.6, 3), a, ['#5f9a2a', '#82b837', '#a8d24a', '#4c8328'][i % 4]); } });
  cell(15, () => { tuft(30, 118); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 2 : 4; t.flipY = false; return t;
}
// where a picture lies on the sheet: [u, v, size] (v from above)
export const at = i => [i % 4 / 4, (i >> 2) / 4, 1 / 4];
