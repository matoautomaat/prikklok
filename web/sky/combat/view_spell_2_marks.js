// The brush marks of the second six spells (8 16 40 41 25 42): white on black, the top is the end of a mark (spell_kit.js).
import { blob, cell, noise } from './spell_kit.js';
const { sin, cos, min, max, PI } = Math, TAU = PI * 2;
const grey = v => `rgb(${v},${v},${v})`;
// A crooked line that gets thinner, with side branches: how stone tears.
function crack(g, x, y, a, len, w, seed, depth = 0) {
  const n = 7; g.strokeStyle = '#fff';
  for (let i = 0; i < n; i++) {
    const b = a + (noise(seed + i * 3) - .5) * 1.15, s = len / n, X = x + sin(b) * s, Y = y - cos(b) * s; g.lineWidth = max(.8, w * (1 - i / n * .8)); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
    if (depth < 2 && noise(seed + i * 7 + 1) > .42) crack(g, X, Y, b + (noise(seed + i) > .5 ? .85 : -.85), len * .36, w * .55, seed + i * 13 + 5, depth + 1);
    x = X; y = Y;
  }
}
const halo = (g, w, h, px) => { g.globalAlpha = .5; g.filter = `blur(${px}px)`; g.drawImage(g.canvas, 0, 0, w, h, 0, 0, w, h); g.filter = 'none'; g.globalAlpha = 1; }; // Safari has no filter: then only the soft light is missing

cell('b_crack', 64, 192, (g, w, h) => { crack(g, w / 2, h - 2, 0, h * .92, 6, 4); crack(g, w / 2, h * .7, .3, h * .4, 3.5, 9); halo(g, w, h, 3); });
cell('b_web', 192, 192, (g, w) => { const c = w / 2; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + noise(i) * .3; crack(g, c, c, a, w * .47, 6.5, i * 11 + 2); } g.lineWidth = 2.5; for (let r = .3; r < .95; r += .3) for (let i = 0; i < 12; i++) { if (noise(i + r * 50) < .35) continue; const a = i / 12 * TAU, b = a + .42; g.beginPath(); g.moveTo(c + sin(a) * c * r, c + cos(a) * c * r); g.lineTo(c + sin((a + b) / 2) * c * r * .9, c + cos((a + b) / 2) * c * r * .9); g.lineTo(c + sin(b) * c * r * 1.05, c + cos(b) * c * r * 1.05); g.stroke(); } halo(g, w, w, 3); });
// The seal in the ground: a broken brush ring, a mountain in it, and tears that run out of it.
cell('b_seal', 192, 192, (g, w) => {
  const c = w / 2, r = w * .33;
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, k = .55 + .45 * sin(a * 2 + 1) + noise(i) * .3; if (noise(i * 3 + 1) < .06) continue; g.lineWidth = 2 + 7 * k; g.beginPath(); g.arc(c, c, r + (noise(i) - .5) * 3, a, a + TAU / 90 * 1.5); g.stroke(); }
  g.lineWidth = 2; g.beginPath(); g.arc(c, c, r * .78, .4, TAU - .5); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(c - r * .56, c + r * .32); g.lineTo(c - r * .2, c - r * .24); g.lineTo(c, c + r * .06); g.lineTo(c + r * .2, c - r * .46); g.lineTo(c + r * .56, c + r * .32); g.stroke();
  for (let i = 0; i < 7; i++) crack(g, c + sin(i / 7 * TAU + .3) * r, c - cos(i / 7 * TAU + .3) * r, i / 7 * TAU + .3, w * .17, 4, i * 5 + 3); halo(g, w, w, 4);
});
cell('b_rock', 64, 64, (g, w) => { // light from above, dark below
  const p = [[.5, .06], [.84, .2], [.95, .55], [.72, .9], [.3, .94], [.06, .62], [.16, .22]].map(([x, y]) => [x * w, y * w]), m = [.47 * w, .46 * w];
  const lit = [250, 215, 150, 128, 122, 140, 225]; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; g.fillStyle = grey(lit[i]); g.beginPath(); g.moveTo(...m); g.lineTo(...a); g.lineTo(...b); g.fill(); });
});
// A cut through the air: one hard edge, behind it fine scratches. The left side is the edge.
cell('b_cut', 48, 192, (g, w, h) => { for (let x = 0; x < w; x++) { const u = x / w, k = u < .09 ? u / .09 : (1 - u) ** 1.7 * (.45 + .55 * noise(x * 3 + 1)); const q = g.createLinearGradient(0, h, 0, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.2 + .3 * u, `rgba(255,255,255,${k * .55})`); q.addColorStop(.72, `rgba(255,255,255,${k})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x, 0, 1, h); } });
cell('b_star', 64, 64, (g, w) => { const c = w / 2; blob(g, c, c, w * .24, 1, .2); g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? w * .035 : i % 4 ? w * .16 : w * .49, a = i / 16 * TAU; g.lineTo(c + sin(a) * r, c + cos(a) * r); } g.fill(); });
// A tuft of light with hairs, for a mane.
cell('b_fur', 64, 128, (g, w, h) => { for (let i = 0; i < 13; i++) { const x = w * (.5 + (i - 6) * .045), top = h * (.05 + Math.abs(i - 6) * .075 + noise(i) * .12), bend = (i - 6) * 3.2 + (noise(i + 9) - .5) * 14, n = 24; for (let j = 0; j <= n; j++) { const u = j / n, r = max(.7, w * .1 * (1 - u) ** .8); g.globalAlpha = .2 + .16 * u; g.beginPath(); g.arc(x + bend * u * u, h * .97 + (top - h * .97) * u, r, 0, TAU); g.fill(); } } g.globalAlpha = 1; const q = g.createLinearGradient(0, h, 0, h * .8); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, h * .8, w, h * .2); });
// Torn teeth that run outward on the ground.
cell('b_teeth', 128, 64, (g, w, h) => { for (let i = 0; i < 9; i++) { const x = (i + .5) / 9 * w, t = h * (.06 + noise(i) * .42), r = w / 9 * .62; const q = g.createLinearGradient(0, t, 0, h); q.addColorStop(0, '#fff'); q.addColorStop(.45, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - r, h); g.quadraticCurveTo(x - r * .2, h * .6, x + r * .4, t); g.quadraticCurveTo(x + r * .5, h * .6, x + r, h); g.fill(); } });
// Four claws tore through the ground here.
cell('b_claw', 128, 160, (g, w, h) => { for (let i = 0; i < 4; i++) { const x = w * (.17 + i * .22), y0 = h * (.93 - [.1, 0, .03, .16][i]), y1 = h * [.2, .05, .07, .24][i], n = 40; for (let j = 0; j <= n; j++) { const u = j / n, r = w * .052 * Math.sin(Math.min(1, u * 1.04) * PI) ** .7 * (.75 + .5 * noise(i * 50 + j)); g.beginPath(); g.arc(x + w * .11 * sin(u * 2.2) + (noise(j + i * 31) - .5) * 4, y0 + (y1 - y0) * u, max(.6, r), 0, TAU); g.fill(); } } halo(g, w, h, 4); });
// A narrow leaf-shaped blade: glass in the middle, light on both edges and on the ridge.
const leafBlade = (g, w, h, k) => { g.beginPath(); g.moveTo(w * .5, h * .01); g.bezierCurveTo(w * (.5 + .52 * k), h * .3, w * (.5 + .44 * k), h * .55, w * (.5 + .17 * k), h * .99); g.lineTo(w * (.5 - .17 * k), h * .99); g.bezierCurveTo(w * (.5 - .44 * k), h * .55, w * (.5 - .52 * k), h * .3, w * .5, h * .01); };
cell('b_blade', 48, 192, (g, w, h) => { leafBlade(g, w, h, .9); g.fillStyle = grey(118); g.fill(); g.save(); g.clip(); const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(.1, 'rgba(255,255,255,.35)'); q.addColorStop(.5, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.lineWidth = 6; leafBlade(g, w, h, .9); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, h * .04); g.lineTo(w / 2, h); g.stroke(); g.restore(); });
cell('b_hilt', 64, 64, (g, w, h) => { g.fillStyle = grey(200); g.fillRect(w * .43, h * .3, w * .14, h * .56); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h * .9, w * .085, 0, TAU); g.fill(); g.beginPath(); g.moveTo(w * .06, h * .1); g.quadraticCurveTo(w * .5, h * .52, w * .94, h * .1); g.quadraticCurveTo(w * .7, h * .16, w * .5, h * .04); g.quadraticCurveTo(w * .3, h * .16, w * .06, h * .1); g.fill(); });
cell('b_leaf', 48, 64, (g, w, h) => { g.fillStyle = grey(165); g.beginPath(); g.moveTo(w * .5, h * .02); g.bezierCurveTo(w * 1.02, h * .35, w * .86, h * .78, w * .5, h * .9); g.bezierCurveTo(w * .14, h * .78, w * -.02, h * .35, w * .5, h * .02); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(w * .5, h * .99); g.lineTo(w * .5, h * .12); for (let i = 0; i < 3; i++) { const y = h * (.72 - i * .18); g.moveTo(w * .5, y); g.lineTo(w * .74, y - h * .13); g.moveTo(w * .5, y); g.lineTo(w * .26, y - h * .13); } g.stroke(); });
// A garland: leaves side by side, tips outward, on a thin line. Left and right fit together.
cell('b_wreath', 128, 64, (g, w, h) => { const l = g.createLinearGradient(0, h, 0, h * .55); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.8, 'rgba(255,255,255,.75)'); l.addColorStop(1, 'rgba(255,255,255,.2)'); g.fillStyle = l; g.fillRect(0, h * .5, w, h * .5); for (let i = 0; i < 6; i++) { const x = (i + .5) / 6 * w, t = i % 2 ? h * .2 : h * .03, r = w * .058; g.fillStyle = grey(i % 2 ? 175 : 245); g.beginPath(); g.moveTo(x + 5, t); g.bezierCurveTo(x + r * 1.9, h * .38, x + r, h * .56, x - 2, h * .66); g.bezierCurveTo(x - r * 1.3, h * .5, x - r * .7, h * .26, x + 5, t); g.fill(); } });
// A small bird from the side, wings up and wings down.
const bird = up => (g, w, h) => { g.fillStyle = grey(235); g.beginPath(); g.ellipse(w * .5, h * .58, w * .2, h * .1, -.25, 0, TAU); g.fill(); g.beginPath(); g.arc(w * .69, h * .49, w * .085, 0, TAU); g.fill(); g.beginPath(); g.moveTo(w * .76, h * .46); g.lineTo(w * .88, h * .5); g.lineTo(w * .76, h * .53); g.fill();
  g.beginPath(); g.moveTo(w * .36, h * .58); g.lineTo(w * .04, h * .56); g.lineTo(w * .2, h * .64); g.lineTo(w * .05, h * .78); g.lineTo(w * .4, h * .66); g.fill(); g.fillStyle = grey(150); g.beginPath(); if (up) { g.moveTo(w * .6, h * .54); g.quadraticCurveTo(w * .56, h * .2, w * .3, h * .04); g.quadraticCurveTo(w * .28, h * .34, w * .42, h * .58); } else { g.moveTo(w * .58, h * .54); g.quadraticCurveTo(w * .5, h * .82, w * .22, h * .97); g.quadraticCurveTo(w * .3, h * .66, w * .4, h * .55); } g.fill(); };
cell('b_bird1', 64, 64, bird(true)); cell('b_bird2', 64, 64, bird(false));
// A slim arrow: point at the top, below it a tail that forks like a swallow's.
cell('b_arrow', 48, 160, (g, w, h) => { const c = w / 2; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(c, 0); g.quadraticCurveTo(c + w * .2, h * .13, c + w * .07, h * .26); g.lineTo(c + 2, h * .7); g.quadraticCurveTo(c + w * .16, h * .82, c + w * .46, h); g.quadraticCurveTo(c + w * .12, h * .92, c, h * .84); g.quadraticCurveTo(c - w * .12, h * .92, c - w * .46, h); g.quadraticCurveTo(c - w * .16, h * .82, c - 2, h * .7); g.lineTo(c - w * .07, h * .26); g.quadraticCurveTo(c - w * .2, h * .13, c, 0); g.fill(); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.moveTo(c + 1, h * .72); g.quadraticCurveTo(c + w * .16, h * .84, c + w * .4, h * .97); g.quadraticCurveTo(c + w * .1, h * .9, c, h * .82); g.fill(); });
