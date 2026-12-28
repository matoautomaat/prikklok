// How loud something sounds to people: K-weighting (BS.1770), the loudest tenth of a second. lufs(samples, rate); lufs.weigh(samples, rate) -> the weighted samples
const biquad = (d, [b0, b1, b2, a1, a2]) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return d.map(x => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }); };
const shelf = f => { const g = 10 ** (4 / 40), w = 2 * Math.PI * 1682 / f, c = Math.cos(w), al = Math.sin(w) / 2 / .707, r = 2 * Math.sqrt(g) * al, a0 = g + 1 - (g - 1) * c + r; return [g * (g + 1 + (g - 1) * c + r) / a0, -2 * g * (g - 1 + (g + 1) * c) / a0, g * (g + 1 + (g - 1) * c - r) / a0, 2 * (g - 1 - (g + 1) * c) / a0, (g + 1 - (g - 1) * c - r) / a0]; };
const high = f => { const w = 2 * Math.PI * 38 / f, c = Math.cos(w), al = Math.sin(w) / 2 / .5, a0 = 1 + al; return [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - al) / a0]; };
const weigh = (d, r) => biquad(biquad(Float64Array.from(d), shelf(r)), high(r));
export const lufs = (d, r) => { const k = weigh(d, r), n = Math.min(k.length, r / 10 | 0); let best = 0; for (let i = 0; i + n <= k.length; i += r / 100 | 0) { let e = 0; for (let j = 0; j < n; j++) e += k[i + j] ** 2; best = Math.max(best, e / n); } return -.691 + 10 * Math.log10(best + 1e-12); };
lufs.weigh = weigh;
