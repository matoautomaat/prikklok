// The brush marks of the spells 23 43 29 45 46, for the common sheet of spell_kit.js.
import { cell, blob, noise } from './spell_kit.js';
const { sin, cos, PI, min, max, abs } = Math, TAU = PI * 2;
const G = (a, v = 255) => `rgba(${v},${v},${v},${a})`;

// cloth: four soft folds that run on along the ribbon, with a clear hem
cell('silk', 64, 256, function* (g, w, h) { // dot by dot: with a breath now and then
  for (let y = 0; y < h; y++) { const t = y / h * TAU; for (let x = 0; x < w; x++) {
    const u = x / (w - 1), e = min(1, min(u, 1 - u) * 14), fold = .5 + .5 * sin(u * 15 + sin(t) * 1.7 + sin(t * 2 + u * 4) * .8), hem = Math.exp(-(((min(u, 1 - u) - .07) * 26) ** 2));
    g.fillStyle = G(e * min(1, .2 + .5 * fold ** 2 + .5 * hem)); g.fillRect(x, y, 1, 1); } if (y % 12 === 11) yield; }
});
// moving air: long thin strands at different heights, open between them. Left and right fit together.
cell('air', 256, 96, function* (g, w, h) {
  for (let i = 0; i < 26; i++) { const y0 = h * (.08 + .86 * noise(i * 3.1)), k = 1 + i % 3, amp = h * (.03 + .05 * noise(i + 9)), from = noise(i + 40) * w, long = w * (.35 + .5 * noise(i + 70)), thick = .8 + 2.4 * noise(i + 100);
    for (let s = 0; s < long; s++) { const x = (from + s) % w, u = s / long, y = y0 + amp * sin(x / w * TAU * k + i); g.fillStyle = G(sin(u * PI) * (.35 + .6 * noise(i + 20))); g.fillRect(x, y - thick / 2, 1.2, thick * sin(u * PI)); } if (i % 4 === 3) yield; }
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, G(.0)); q.addColorStop(.12, G(.42)); q.addColorStop(.3, G(.16)); q.addColorStop(1, G(0)); g.fillStyle = q; g.fillRect(0, 0, w, h);
});
// a leaf with its nerve; the tip at the top
cell('leaf', 72, 72, (g, W, h) => { const w = W * .42; g.translate(W * .29, 0); g.fillStyle = G(.62); g.beginPath(); g.moveTo(w / 2, 3); g.bezierCurveTo(w * 1.02, h * .3, w * .92, h * .72, w / 2, h * .92); g.bezierCurveTo(w * .08, h * .72, -w * .02, h * .3, w / 2, 3); g.fill(); g.strokeStyle = G(1); g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, 14); g.lineTo(w / 2, h - 2); g.stroke(); });
// a petal: clear edge, pale heart; the tip at the top
cell('petal3', 64, 96, (g, w, h) => { const p = k => { g.beginPath(); g.moveTo(w / 2, h * (1 - k) * .5 + 3); g.bezierCurveTo(w * (.5 + .56 * k), h * .3, w * (.5 + .4 * k), h * .86, w / 2, h * .97); g.bezierCurveTo(w * (.5 - .4 * k), h * .86, w * (.5 - .56 * k), h * .3, w / 2, h * (1 - k) * .5 + 3); };
  g.fillStyle = G(.42); p(1); g.fill(); g.strokeStyle = G(.95); g.lineWidth = 2.6; p(.96); g.stroke(); const q = g.createLinearGradient(0, h, 0, 0); q.addColorStop(0, G(.75)); q.addColorStop(.6, G(.12)); q.addColorStop(1, G(0)); g.fillStyle = q; p(.8); g.fill(); });
cell('petalq', 64, 64, (g, W, h) => { const w = W * .62; g.translate(W * .19, 0); g.fillStyle = G(.5); g.beginPath(); g.moveTo(w / 2, 3); g.bezierCurveTo(w * 1.1, h * .3, w * .9, h * .9, w / 2, h * .97); g.bezierCurveTo(w * .1, h * .9, -w * .1, h * .3, w / 2, 3); g.fill(); g.strokeStyle = G(.9); g.lineWidth = 2.4; g.stroke(); });
// the print of a paw: four toes and a pad, a soft light round it
cell('paw', 128, 128, (g, w) => { blob(g, w / 2, w * .56, w * .5, .3); g.fillStyle = G(.95); const e = (x, y, a, b, r) => { g.beginPath(); g.ellipse(w * x, w * y, w * a, w * b, r, 0, TAU); g.fill(); };
  e(.5, .67, .145, .115, 0); e(.42, .73, .07, .07, 0); e(.58, .73, .07, .07, 0); e(.27, .5, .058, .088, -.42); e(.41, .33, .062, .096, -.12); e(.59, .33, .062, .096, .12); e(.73, .5, .058, .088, .42); });
// one clear thin ring, and one of water: a bright front with two weak ones behind it
cell('ring', 128, 128, (g, w) => { for (const [r, a, l] of [[.46, .3, 7], [.46, 1, 2.6]]) { g.strokeStyle = G(a); g.lineWidth = l; g.beginPath(); g.arc(w / 2, w / 2, w * r, 0, TAU); g.stroke(); } });
cell('water', 16, 128, (g, w, h) => { const line = (y, a, b) => { const q = g.createLinearGradient(0, h * (y - b), 0, h * (y + b)); q.addColorStop(0, G(0)); q.addColorStop(.5, G(a)); q.addColorStop(1, G(0)); g.fillStyle = q; g.fillRect(0, h * (y - b), w, h * b * 2); }; line(.1, 1, .05); line(.13, .4, .12); line(.42, .55, .045); line(.7, .32, .04); });
// a pane of glass that is struck: rings from the middle, fine cracks, a clear rim
cell('pane', 192, 192, (g, w) => { const m = w / 2; const q = g.createRadialGradient(m, m, 0, m, m, m); q.addColorStop(0, G(1)); q.addColorStop(.12, G(.7)); q.addColorStop(.35, G(.28)); q.addColorStop(.8, G(.2)); q.addColorStop(.97, G(.0)); g.fillStyle = q; g.beginPath(); g.arc(m, m, m * .97, 0, TAU); g.fill();
  for (const [r, a, l] of [[.28, .7, 3], [.5, .5, 2.2], [.72, .8, 3.4]]) { g.strokeStyle = G(a); g.lineWidth = l; g.beginPath(); for (let i = 0; i <= 12; i++) { const t = i / 12 * TAU, R = m * r * (1 + (noise(i % 12 + r * 90) - .5) * .16); g[i ? 'lineTo' : 'moveTo'](m + sin(t) * R, m + cos(t) * R); } g.stroke(); }
  g.lineWidth = 1.6; for (let i = 0; i < 11; i++) { const t = i / 11 * TAU + noise(i) * .3; g.strokeStyle = G(.75); g.beginPath(); g.moveTo(m, m); g.lineTo(m + sin(t) * m * .4, m + cos(t) * m * .4); g.lineTo(m + sin(t + .13) * m * (.6 + noise(i + 5) * .3), m + cos(t + .13) * m * (.6 + noise(i + 5) * .3)); g.stroke(); } });
cell('shard', 64, 64, (g, W, h) => { const w = W * .44; g.translate(W * .28, 0); g.fillStyle = G(.42); g.strokeStyle = G(1); g.lineWidth = 2.4; g.beginPath(); g.moveTo(w * .55, 3); g.lineTo(w * .92, h * .55); g.lineTo(w * .4, h - 4); g.lineTo(w * .08, h * .4); g.closePath(); g.fill(); g.stroke(); });
// a stroke of grass pressed flat; the tip at the top
cell('blade3', 24, 96, (g, w, h) => { const q = g.createLinearGradient(0, h, 0, 0); q.addColorStop(0, G(0)); q.addColorStop(.25, G(.8)); q.addColorStop(1, G(.5)); g.fillStyle = q; g.beginPath(); g.moveTo(w * .5, 2); g.quadraticCurveTo(w * .95, h * .5, w * .62, h); g.lineTo(w * .38, h); g.quadraticCurveTo(w * .3, h * .5, w * .5, 2); g.fill(); });
// a claw through the air
cell('claw', 192, 64, (g, w, h) => { for (let i = 0; i < 3; i++) for (let x = 0; x < w; x++) { const u = x / w, y = h * (.2 + i * .24) + h * .16 * (1 - (2 * u - 1) ** 2) * -1 + h * .12, r = 3.6 * sin(u * PI) ** .8 * (.35 + .65 * u); g.fillStyle = G(min(1, .35 + u)); g.fillRect(x, y - r, 1, r * 2); } });
// a small crest: a flower of five points with a round heart, gold when it is drawn
cell('crest', 128, 96, (g, w, h) => { const c = [w / 2, h * .84]; for (const [t, l, b] of [[-1.12, .56, 11], [1.12, .56, 11], [-.58, .7, 12], [.58, .7, 12], [0, .8, 14]]) { g.save(); g.translate(...c); g.rotate(t); const L = h * l; g.beginPath(); g.moveTo(0, -L); g.bezierCurveTo(b * 1.3, -L * .55, b, -L * .12, 0, 0); g.bezierCurveTo(-b, -L * .12, -b * 1.3, -L * .55, 0, -L); g.fillStyle = G(1, 140); g.fill(); g.strokeStyle = G(1); g.lineWidth = 2.6; g.stroke(); g.restore(); } blob(g, c[0], c[1] - 4, 12, 1, .4); });
// a point of light with four rays
cell('star3', 64, 64, (g, w) => { const m = w / 2; blob(g, m, m, m * .5, .9); for (let i = 0; i < 4; i++) { g.save(); g.translate(m, m); g.rotate(i * PI / 2); const q = g.createLinearGradient(0, 0, 0, -m); q.addColorStop(0, G(1)); q.addColorStop(1, G(0)); g.fillStyle = q; g.beginPath(); g.moveTo(-3.4, 0); g.lineTo(0, -m); g.lineTo(3.4, 0); g.fill(); g.restore(); } });
// a drop that hangs still
cell('drop', 32, 48, (g, w, h) => { g.fillStyle = G(.4); g.beginPath(); g.moveTo(w / 2, 2); g.bezierCurveTo(w * .6, h * .3, w * .95, h * .45, w * .92, h * .68); g.arc(w / 2, h * .68, w * .42, 0, PI); g.bezierCurveTo(w * .05, h * .45, w * .4, h * .3, w / 2, 2); g.fill(); g.strokeStyle = G(.8); g.lineWidth = 2; g.stroke(); blob(g, w * .38, h * .62, 6, 1, .3); });
