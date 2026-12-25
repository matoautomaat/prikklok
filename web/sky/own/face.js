// ECHO ISLES, your own hero: the face, painted while you choose. The same eight drawings on one sheet as every other figure has (people.js, FACES), so blinking,
// looking about and every mood work for it too. Everything is measured in shares of one drawing: 0,0 is its left top. No hair is painted: what grows is in hair.js.
import { SKIN, TONE, IRIS } from './record.js';

export const EYES = [0.18, 0.43, 0.112, 0.056, 0.665], CLOSED = 0b1001100, EYE_Y = 1.3925; // half the distance between the eyes, how high, half as wide, half as high, where the mouth begins; the drawings with shut eyes; how high the eyes are, metres
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.max(0, Math.min(255, v)))).join()},${a})`;
export const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), mul = (a, b) => a.map((v, i) => v * b[i]);
export const colours = o => { const s = hex(SKIN[o.skin]), h = hex(TONE[o.tone]), dark = 1 - (s[0] * 0.3 + s[1] * 0.6 + s[2] * 0.1) / 255; return { skin: s, hair: h, dark, shade: mul(s, [0.86, 0.72, 0.66]), line: mul(s, [0.36, 0.24, 0.22]), lip: mix(mul(s, [0.93, 0.62, 0.60]), [150, 52, 58], 0.18 + dark * 0.12), cheek: mix(s, [226, 96, 84], 0.34), brow: mix(h, [22, 18, 18], o.tone > 4 ? 0.42 : 0.2) }; };
// eyes: [half as wide, how far the upper lid goes up, the lower one down, how much higher the outer corner is, lashes]
const SHAPE = [[0.104, 0.050, 0.030, 0.008, 0.5], [0.100, 0.062, 0.037, 0.000, 0.8], [0.106, 0.036, 0.022, 0.006, 0.15], [0.106, 0.049, 0.026, 0.024, 1]];
const BROW = [[0.022, 0.006, 0.0], [0.020, 0.026, 0.0], [0.033, 0.012, 0.004], [0.012, 0.018, 0.0]]; // thick, bow, lower
const MOUTH = [[0.082, 1.0], [0.076, 1.75], [0.108, 1.1]];
const LOOKS = [ // the eight: how far the eyes are open, the brows (up, tilt), the mouth
  { open: 1, up: 0, tilt: 0, mouth: 'calm' }, { open: 0.5, up: -0.004, tilt: 0, mouth: 'calm' }, { open: 0, up: -0.006, tilt: 0, mouth: 'calm' }, { open: -1, up: 0.016, tilt: 0, mouth: 'smile' },
  { open: 1.22, up: 0.034, tilt: 0, mouth: 'oh' }, { open: 0.72, up: -0.018, tilt: 0.030, mouth: 'grit' }, { open: -2, up: 0.008, tilt: -0.022, mouth: 'wavy' }, { open: 0.8, up: 0.006, tilt: -0.030, mouth: 'down' },
];

function drawing(g, o, C, L, rnd) { // one of the eight; g is scaled to one drawing = 1 x 1
  const [W, UPP, LOW, OUT, LASH] = SHAPE[o.eye], [ex, ey] = EYES, soft = (x, y, rx, ry, c, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, css(c, a)); q.addColorStop(0.55, css(c, a * 0.55)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  g.fillStyle = css(C.skin); g.fillRect(0, 0, 1, 1);
  soft(0.5, 0.20, 0.5, 0.16, C.shade, 0.32); soft(0.12, 0.62, 0.14, 0.34, C.shade, 0.30); soft(0.88, 0.62, 0.14, 0.34, C.shade, 0.30); for (const s of [-1, 1]) { soft(0.5 + s * 0.215, 0.575, 0.105, 0.062, C.cheek, 0.62); soft(0.5 + s * 0.17, 0.375, 0.12, 0.055, C.shade, 0.42); } soft(0.5, 0.875, 0.10, 0.03, C.shade, 0.75); soft(0.5, 0.97, 0.4, 0.05, C.shade, 0.9);
  { const q = g.createLinearGradient(0, 0, 0, 0.16); q.addColorStop(0, css(C.shade, 0.75)); q.addColorStop(1, css(C.shade, 0)); g.fillStyle = q; g.fillRect(0, 0, 1, 0.16); } // in the shadow of the hair
  g.lineCap = 'round'; g.lineJoin = 'round';
  // freckles, a scar, a beard: under the features
  if (o.dots) for (let i = 0; i < [0, 16, 42][o.dots]; i++) { const s = i & 1 ? 1 : -1, r = rnd(), t = rnd(); g.fillStyle = css(mix(C.skin, C.line, 0.42), 0.75); g.beginPath(); g.arc(0.5 + s * (0.03 + r * 0.235), 0.53 + t * 0.10 + r * 0.02, 0.0042 + rnd() * 0.0034, 0, 7); g.fill(); }
  const mw = MOUTH[o.mouth][0], full = MOUTH[o.mouth][1], my = 0.745;
  if (o.beard) {
    const c = C.brow, ragged = (P, a) => { g.fillStyle = css(c, a); g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, both = l => [...l.map(([x, y]) => [0.5 - x, y]), ...l.slice().reverse().map(([x, y]) => [0.5 + x, y])];
    const lip = () => { g.fillStyle = css(c, 0.94); g.beginPath(); g.moveTo(0.5, 0.692); g.bezierCurveTo(0.45, 0.680, 0.41, 0.705, 0.385, 0.765); g.bezierCurveTo(0.43, 0.728, 0.47, 0.724, 0.5, 0.727); g.bezierCurveTo(0.53, 0.724, 0.57, 0.728, 0.615, 0.765); g.bezierCurveTo(0.59, 0.705, 0.55, 0.680, 0.5, 0.692); g.fill(); };
    if (o.beard === 1) { for (let i = 0; i < 420; i++) { const x = (rnd() - 0.5) * 0.86, y = 0.67 + rnd() * 0.33, k = Math.abs(x); if (y < 0.70 && k > 0.12 && k < 0.30 || y < 0.60 + k * 0.2 || Math.hypot(x / mw / 1.2, (y - my) / 0.028) < 1) continue; g.fillStyle = css(c, 0.34); g.fillRect(0.5 + x, y, 0.0035, 0.006); } soft(0.5, 0.86, 0.36, 0.15, mix(C.skin, c, 0.5), 0.42); }
    if (o.beard >= 2) lip();
    if (o.beard === 3) ragged(both([[0, 0.800], [0.045, 0.806], [0.075, 0.850], [0.085, 0.93], [0.05, 1.0], [0, 1.0]]), 0.94);
    if (o.beard === 4) { ragged(both([[0, 0.800], [0.05, 0.806], [0.105, 0.785], [0.128, 0.735], [0.20, 0.755], [0.30, 0.70], [0.365, 0.58], [0.40, 0.44], [0.46, 0.42], [0.52, 0.55], [0.52, 1.0], [0, 1.0]]), 0.94); g.strokeStyle = css(mix(c, C.skin, 0.25), 0.5); g.lineWidth = 0.004; for (let i = 0; i < 26; i++) { const x = (i / 25 - 0.5) * 0.72, y = 0.86 + Math.abs(x) * -0.12; g.beginPath(); g.moveTo(0.5 + x, y); g.quadraticCurveTo(0.5 + x * 0.98, y + 0.03, 0.5 + x * 0.93, y + 0.065); g.stroke(); } }
  }
  // the nose: a light on its bridge, a little shade beside and under it
  soft(0.5, 0.56, 0.018, 0.09, mix(C.skin, [255, 244, 226], 0.5), 0.55); soft(0.5, 0.652, [0.062, 0.050, 0.074][o.nose], 0.022, C.shade, 0.85); g.strokeStyle = css(mix(C.line, C.skin, 0.25), 0.8); g.lineWidth = 0.0065; const nw = [0.036, 0.028, 0.045][o.nose]; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0.5 + s * nw, 0.633); g.quadraticCurveTo(0.5 + s * (nw + 0.006), 0.650, 0.5 + s * (nw - 0.018), 0.652); g.stroke(); }
  // the eyes
  for (const s of [-1, 1]) {
    const cx = 0.5 + s * ex, at = (k, y) => [cx + s * k * W, ey + y], ink = css(mix(C.line, [16, 12, 14], 0.72)), open = L.open;
    if (open > 0) {
      const up = UPP * open, lo = LOW * Math.min(1, 0.45 + open * 0.55), I = at(-1, 0.012), O = at(1, -OUT), top = () => g.bezierCurveTo(...at(-0.55, -up * 1.12), ...at(0.45, -up * 1.42 - OUT * 0.5), ...O), under = () => g.bezierCurveTo(...at(0.62, lo * 1.25), ...at(-0.35, lo * 1.35), ...I), hole = () => { g.beginPath(); g.moveTo(...I); top(); under(); g.closePath(); };
      g.save(); hole(); g.clip(); g.fillStyle = '#FBF6EF'; g.fillRect(0, 0, 1, 1); const r = 0.050 * (L.mouth === 'oh' ? 0.88 : 1), iy = ey - 0.006, ir = hex(IRIS[o.iris]);
      g.fillStyle = css(mul(ir, [0.38, 0.38, 0.42])); g.beginPath(); g.ellipse(cx, iy, r, r * 1.08, 0, 0, 7); g.fill(); { const q = g.createLinearGradient(0, iy - r, 0, iy + r); q.addColorStop(0, css(mul(ir, [0.55, 0.55, 0.6]))); q.addColorStop(1, css(mix(ir, [255, 240, 214], 0.36))); g.fillStyle = q; g.beginPath(); g.ellipse(cx, iy, r * 0.86, r * 0.94, 0, 0, 7); g.fill(); }
      g.fillStyle = '#120D10'; g.beginPath(); g.ellipse(cx, iy, r * 0.42, r * 0.48, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.96)'; g.beginPath(); g.arc(cx - 0.018, iy - 0.018, 0.0115, 0, 7); g.fill(); g.beginPath(); g.arc(cx + 0.017, iy + 0.020, 0.0055, 0, 7); g.fill();
      { const q = g.createLinearGradient(0, ey - up * 1.1, 0, ey - up * 0.1); q.addColorStop(0, 'rgba(60,34,52,.55)'); q.addColorStop(1, 'rgba(60,34,52,0)'); g.fillStyle = q; g.fillRect(0, 0, 1, 1); } g.restore();
      g.strokeStyle = css(C.line, 0.75); g.lineWidth = 0.0045; g.beginPath(); g.moveTo(...O); under(); g.stroke();
      const th = 0.011 + LASH * 0.007; g.fillStyle = ink; g.beginPath(); g.moveTo(...I); top(); g.lineTo(...at(1.10 + LASH * 0.10, -OUT - 0.010 - LASH * 0.012)); g.bezierCurveTo(...at(0.62, -up * 1.42 - OUT * 0.5 - th), ...at(-0.5, -up * 1.12 - th), ...at(-1.03, 0.006)); g.closePath(); g.fill();
      g.strokeStyle = css(C.line, 0.55); g.lineWidth = 0.0048; g.beginPath(); g.moveTo(...at(-0.72, -up * 0.92 - 0.022)); g.bezierCurveTo(...at(-0.2, -up * 1.35 - 0.022), ...at(0.5, -up * 1.35 - 0.024 - OUT * 0.5), ...at(0.98, -OUT - 0.026)); g.stroke();
    } else {
      g.strokeStyle = ink; g.lineWidth = 0.0125; g.beginPath(); const c = open === -1 ? -0.050 : 0.034; if (open === -2) { g.moveTo(...at(-0.6, -0.030)); g.lineTo(...at(0.55, 0.002)); g.lineTo(...at(-0.6, 0.034)); } else { g.moveTo(...at(-0.98, open === -1 ? 0.016 : 0.004)); g.bezierCurveTo(...at(-0.45, c), ...at(0.5, c - OUT * 0.4), ...at(1.03, (open === -1 ? 0.010 : -0.002) - OUT * 0.5)); } g.stroke();
      if (open > -2 && LASH > 0.4) { g.lineWidth = 0.006; for (const k of [0.62, 0.9]) { const y = open === -1 ? -0.018 * (1.2 - k) : 0.022 * (1.25 - k); g.beginPath(); g.moveTo(...at(k, y)); g.lineTo(...at(k + 0.16, y + (open === -1 ? -0.014 : 0.016))); g.stroke(); } }
    }
    // the brow
    const [bt, bow, low] = BROW[o.brow], by = ey - 0.112 - L.up + low, P = [[-0.92, by + L.tilt * 1.0 + 0.006], [0.0, by - bow - L.tilt * 0.1], [1.12, by + 0.010 - L.tilt * 0.55 - OUT * 0.5]]; g.fillStyle = css(C.brow, 0.97); g.beginPath(); g.moveTo(...bat(P[0], bt * 0.42)); g.quadraticCurveTo(...bat(P[1], bt * 0.62, 1), ...bat(P[2], 0)); g.quadraticCurveTo(...bat(P[1], -bt * 0.52, 1), ...bat(P[0], -bt * 0.5)); g.closePath(); g.fill();
    function bat([k, y], d, mid) { return [cx + s * k * W, y + d - (mid ? bow * 0.7 : 0)]; }
    if (o.scar === 1 && s === 1) { g.strokeStyle = css(mix(C.skin, [255, 214, 204], 0.45)); g.lineWidth = 0.013; g.beginPath(); g.moveTo(cx + 0.050, ey - 0.165); g.lineTo(cx + 0.028, ey - 0.075); g.stroke(); }
  }
  if (o.scar === 2 || o.scar === 3) { const l = o.scar === 2 ? [[0.735, 0.525], [0.700, 0.585], [0.650, 0.640]] : [[0.420, 0.515], [0.495, 0.530], [0.575, 0.508]]; g.strokeStyle = css(mul(C.skin, [0.80, 0.55, 0.52]), 0.55); g.lineWidth = 0.016; line(); g.strokeStyle = css(mix(C.skin, [255, 206, 196], 0.55)); g.lineWidth = 0.008; line(); function line() { g.beginPath(); g.moveTo(...l[0]); g.quadraticCurveTo(...l[1], ...l[2]); g.stroke(); } }
  // the mouth
  const ink = css(mix(C.line, [40, 14, 16], 0.5)), lipT = 0.011 * full, lipB = 0.019 * full, lips = (dy, bend, k = 1) => { g.fillStyle = css(C.lip, 0.86); const w = mw * k * 0.86; g.beginPath(); g.moveTo(0.5 - w, my + dy - bend); g.quadraticCurveTo(0.5 - w * 0.4, my + dy - lipT * 1.8, 0.5, my + dy - lipT * 0.7); g.quadraticCurveTo(0.5 + w * 0.4, my + dy - lipT * 1.8, 0.5 + w, my + dy - bend); g.quadraticCurveTo(0.5, my + dy + bend + lipB * 2.0, 0.5 - w, my + dy - bend); g.fill(); }, stroke = (a, b, c, d = 0.0085) => { g.strokeStyle = ink; g.lineWidth = d; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); };
  const gape = (h, w, teeth) => { g.save(); g.beginPath(); g.moveTo(0.5 - w, my - 0.012); g.quadraticCurveTo(0.5, my - 0.004, 0.5 + w, my - 0.012); g.bezierCurveTo(0.5 + w * 0.9, my + h, 0.5 - w * 0.9, my + h, 0.5 - w, my - 0.012); g.closePath(); g.strokeStyle = css(C.lip); g.lineWidth = 0.016 * full; g.stroke(); g.fillStyle = '#4A1620'; g.fill(); g.clip(); if (teeth) { g.fillStyle = '#FFF9F0'; g.fillRect(0, my - 0.03, 1, 0.03 + h * 0.24); } g.fillStyle = '#D9706C'; g.beginPath(); g.ellipse(0.5, my + h * 0.82, w * 0.6, h * 0.34, 0, 0, 7); g.fill(); g.restore(); };
  if (L.mouth === 'calm') { lips(0, 0.007); stroke([0.5 - mw, my - 0.010], [0.5, my + 0.011], [0.5 + mw, my - 0.010]); }
  else if (L.mouth === 'smile') gape(0.075, mw * 1.05, true);
  else if (L.mouth === 'oh') { g.fillStyle = css(C.lip); g.beginPath(); g.ellipse(0.5, my + 0.014, mw * 0.52 + 0.007 * full, 0.048 + 0.006 * full, 0, 0, 7); g.fill(); g.fillStyle = '#4A1620'; g.beginPath(); g.ellipse(0.5, my + 0.014, mw * 0.46, 0.042, 0, 0, 7); g.fill(); }
  else if (L.mouth === 'grit') { const w = mw * 0.92; g.beginPath(); g.moveTo(0.5 - w, my + 0.014); g.quadraticCurveTo(0.5, my - 0.032, 0.5 + w, my + 0.014); g.quadraticCurveTo(0.5, my + 0.036, 0.5 - w, my + 0.014); g.closePath(); g.fillStyle = '#FFF9F0'; g.fill(); g.strokeStyle = ink; g.lineWidth = 0.0085; g.stroke(); stroke([0.5 - w * 0.9, my + 0.010], [0.5, my + 0.002], [0.5 + w * 0.9, my + 0.010], 0.004); }
  else if (L.mouth === 'wavy') { g.strokeStyle = ink; g.lineWidth = 0.009; g.beginPath(); g.moveTo(0.5 - mw, my); for (let i = 1; i <= 24; i++) g.lineTo(0.5 - mw + mw * 2 * i / 24, my + Math.sin(i / 24 * Math.PI * 4) * 0.011); g.stroke(); }
  else { lips(0.004, -0.004); stroke([0.5 - mw * 0.9, my + 0.014], [0.5, my - 0.012], [0.5 + mw * 0.9, my + 0.014]); }
}

export function paintFace(canvas, o, cell = 512) { // the whole sheet, 4 x 2
  canvas.width = cell * 4; canvas.height = cell * 2; const g = canvas.getContext('2d'), C = colours(o);
  LOOKS.forEach((L, i) => {
    let seed = 4711; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, x = i & 3, y = i >> 2; g.save(); g.beginPath(); g.rect(x * cell, y * cell, cell, cell); g.clip(); g.translate(x * cell, y * cell); g.scale(cell, cell); g.blurOf = cell; drawing(g, o, C, L, rnd);
    // three plain places at the top: the scalp, an ear, the neck (that is how the head was laid out)
    g.fillStyle = css(mix(C.skin, C.shade, 0.3)); g.fillRect(0, 0, 0.045, 0.045); g.fillStyle = css(C.skin); g.fillRect(0.05, 0, 0.108, 0.137); g.fillStyle = css(mix(C.skin, C.shade, 0.35)); g.fillRect(0.955, 0, 0.045, 0.045); g.restore();
  }); return canvas;
}
