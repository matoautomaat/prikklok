// WOLKENTUIN: a small closed smile and a real blink for a painted face (art/sky/tales3d.py). The mouth is part of the picture, so nothing is painted again: when a pack is read, the corners
// round the mouth hang partly on the bone 'smile', which these faces never used. folk.js (mimic) lifts that bone a little; at rest it goes exactly with the head.
//   P.face = 'soft' (or P.mood('soft')): the smile, whoever wants it. By itself: in somebody's arms, and while they wave.
//   The blink: art/sky/tales_lids.py grew the skin round her eyes over them, one small picture (3 kB). It is laid in an empty corner of her own picture, and only the lids look there.
import { picture } from '../../fetch.js';
const { abs, round, min, max } = Math, step = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const FREE = { shuo: [72, 1448], eira: [376, 1536], una: [368, 1584] }, W = 256, H = 96, WIDE = 1024, HIGH = 1792, PAD = 0.06; // where nothing of her looks, in the large picture; whoever stands here smiles and blinks like this
export const LIFT = 0.0055, WIDER = 0.10;
export const wants = (P, face) => (P.cradle ? (face === 'happy' || face === 'soft' ? 1 : 0.45) : face === 'soft' || (P.move === 'wave' && P.t > 0.15 && P.t < 2) ? 1 : 0);
export function smiles(extras, parts) {
  const N = extras.bones?.human?.map(b => b[0]); if (!N) return; const head = N.indexOf('head'), bone = N.indexOf('smile');
  for (const key in extras.folk) { const F = extras.folk[key]; if (!F.lids || !FREE[key]) continue; const m = F.rest[bone];
    for (const q of [parts[key], parts[key + '~'], parts[key + '-']]) { if (!q) continue; const { P, J, W } = q;
      for (let i = 0; i < q.v; i++) {
        const dx = abs(P[i * 3] - m[0]), dy = abs(P[i * 3 + 1] - m[1]); if (dx > 0.045 || dy > 0.03 || P[i * 3 + 2] < m[2] - 0.05) continue;
        let h = -1, free = -1; for (let j = 0; j < 4; j++) { if (J[i * 4 + j] === head && W[i * 4 + j] > 250) h = i * 4 + j; else if (!W[i * 4 + j]) free = i * 4 + j; } if (h < 0 || free < 0) continue; // only what is all face
        const w = round(W[h] * step(0.003, 0.017, dx) * step(0.045, 0.022, dx) * step(0.03, 0.006, dy)); if (w < 4) continue; J[free] = bone; W[free] = w; W[h] -= w; // together as heavy as before
      }
    } }
}
export async function closed(img, extras, parts, here) { // -> her picture with the closed eyes in it. When that cannot be, she keeps the plain lids
  const who = Object.keys(extras.folk).find(k => FREE[k] && parts[k]), q = parts[who]; if (!q || Object.keys(extras.folk).length > 1) return img; let own = null;
  try { own = await picture(here(`../assets/tales/lid_${who}.webp`)); } catch { return img; } if (!own) return img;
  const cv = document.createElement('canvas'), k = img.width / WIDE, [x0, y0] = FREE[who], g = (cv.width = img.width, cv.height = img.height, cv.getContext('2d')); if (!g) return img; g.drawImage(img, 0, 0); g.drawImage(own, x0 * k, y0 * k, W * k, H * k);
  const lid = extras.bones.human.findIndex(b => b[0] === 'eyes'), mid = extras.folk[who].rest[lid][0], { P, N, U, C, J } = q, eyes = [[], []], skin = [];
  for (let i = 0; i < q.v; i++) if (J[i * 4] === lid) eyes[P[i * 3] > mid ? 0 : 1].push(i); else if (abs(P[i * 3] - mid) < 0.06 && abs(P[i * 3 + 1] - extras.folk[who].rest[lid][1]) < 0.04 && P[i * 3 + 2] > extras.folk[who].rest[lid][2] - 0.05 && abs(C[i * 4 + 3] - 153) < 6) skin.push(i);
  eyes.forEach((l, n) => { const e = [9, -9, 9, -9]; for (const i of l) { const x = P[i * 3], y = P[i * 3 + 1]; e[0] = min(e[0], x); e[1] = max(e[1], x); e[2] = min(e[2], y); e[3] = max(e[3], y); } const w = e[1] - e[0], h = e[3] - e[2];
    for (const i of l) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; U[i * 2] = round((x0 + (n + ((x - e[0]) / w + PAD) / (1 + 2 * PAD)) * W / 2) / WIDE * 65535); U[i * 2 + 1] = round((y0 + ((e[3] - y) / h + PAD) / (1 + 2 * PAD) * H) / HIGH * 65535);
      let b = -1, d = 9; for (const j of skin) { const r = (P[j * 3] - x) ** 2 + (P[j * 3 + 1] - y) ** 2 + (P[j * 3 + 2] - z) ** 2; if (r < d) { d = r; b = j; } } if (b >= 0) { for (let j = 0; j < 3; j++) N[i * 4 + j] = N[b * 4 + j]; C[i * 4] = C[b * 4]; } C[i * 4 + 3] = 153; } }); // lit as the skin beside it
  return cv;
}
