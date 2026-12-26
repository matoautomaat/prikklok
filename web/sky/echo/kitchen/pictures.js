// WOK TOGETHER: every small picture of the kitchen game, drawn by us: foods, dishes, signs, what the buttons do. One list of shapes for two uses:
//   svg(name) -> text for the cards and buttons      draw(ctx, name, x, y, size) -> the same picture on a canvas (the signs above the pans)
// A shape is [path, fill, line, width] in a box of 64 x 64. No line named: the dark one, so a picture can be read on any ground. 0: no line.
const L = '#3a2620', W = 3, f = v => +v.toFixed(1);
const E = (x, y, a, b = a) => `M${f(x - a)} ${f(y)}a${a} ${b} 0 1 0 ${f(a * 2)} 0a${a} ${b} 0 1 0 ${f(-a * 2)} 0Z`; // round
const R = (x, y, w, h, r) => `M${x + r} ${y}h${f(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${f(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${f(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${f(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}Z`; // a box with soft corners
const line = (d, c, w = 3) => [d, 0, c, w]; // only a line
const dots = (l, r, c) => [l.map(([x, y]) => E(x, y, r)).join(''), c, 0];
const move = (l, x, y, k = 1) => l.map(([d, a, b, w]) => [d, a, b, w, x, y, k]); // the same shapes smaller, somewhere else

const DUMP = [['M6 43C7 27 18 17 32 17s25 10 26 26c0 5-4 7-8 7H14c-4 0-8-2-8-7Z', '#fff3da'], ['M10 46c10 3 34 3 44 0-1 3-3 4-6 4H16c-3 0-5-1-6-4Z', '#e8cfa0', 0], line('M17 27c2 3 3 6 3 9M27 21c1 4 1 7 1 11M37 21c-1 4-1 7-1 11M47 27c-2 3-3 6-3 9', '#c79a62')];
const PLATE = [[E(32, 44, 29, 13), '#ffffff'], [E(32, 42.5, 20, 7.5), '#e3ecee', 0]];
const BOWL = (c, d) => [['M5 33h54c0 15-10 24-20 25H25C15 57 5 48 5 33Z', c], ['M9 40c3 8 8 13 16 15h14c8-2 13-7 16-15-2 14-12 17-17 18H26C20 57 11 54 9 40Z', d, 0]];
const FLAME = 'M32 4c4 11 18 17 18 34 0 12-8 21-18 21S14 50 14 38c0-8 5-12 7-19 3 3 5 5 6 9 4-7 6-14 5-24Z';
const STAR = 'M32 5l8.300 17.300 19 2.600-13.900 13.200 3.400 18.900L32 47.800 15.200 57l3.400-18.900L4.700 24.900l19-2.600Z';
const LEAF = '#5fb04f', IV = '#fff8e6';

export const PICTURES = {
  // ------------------------------------------------ food
  dough: DUMP,
  rice: [['M9 34C11 19 20 9 32 9s21 10 23 25Z', '#ffffff'], line('M23 24l3 3M33 16l4 2M42 25l-2 4M31 27l-4 2', '#b9ad92', 2.6), ['M4 32h56c0 15-9 23-18 25H22C13 55 4 47 4 32Z', '#4f86d9'], line('M13 40c2 5 5 8 9 10', '#b9d4ff', 4)], // in a blue bowl: white rice, white eggs and white dough look alike from far
  egg: [['M41 22c9 1 16 14 15 23-1 7-7 11-14 11S28 51 28 43c0-9 5-21 13-21Z', '#d98a4e'], ['M23 10c10 0 18 17 18 28 0 10-8 16-18 16S5 48 5 38c0-11 8-28 18-28Z', '#f0ab6c'], line('M13 31c2-7 5-11 8-13', '#ffe3c2', 4.5)],
  chicken: [['M41 41l9 9c4-1 8 2 7 6-1 3-4 3-4 3s0 3-3 4c-4 1-7-3-6-7l-9-9Z', '#fffdf4'], ['M10 12C19 3 34 5 42 15c8 10 7 22 0 28s-20 6-28-2S1 21 10 12Z', '#f0a07f'], line('M14 20c3-6 9-8 14-7', '#ffd3bd', 4.5)],
  pepper: [['M31 20c8-8 25-4 26 12 1 14-10 27-17 27-4 0-6-2-8-2s-4 2-8 2C17 59 6 46 7 32 8 16 23 12 31 20Z', '#e8432f'], line('M16 29c1-5 4-7 8-7', '#ffb09b', 4.5), line('M32 24c-1 8-1 16 0 22', '#b52a1d'), ['M23 18c3-5 7-5 8-5 0-5 2-8 6-9l3 4c-3 1-4 3-4 6 4 0 6 2 7 5-6 4-13 4-20-1Z', LEAF]],
  beef: [['M8 26C10 12 27 8 41 12c13 3 19 13 16 24-3 13-18 18-31 17C13 52 6 40 8 26Z', '#fbe3d6'], ['M14 27c2-9 14-12 25-9 9 2 14 9 12 17-2 9-13 13-23 12-10 0-16-10-14-20Z', '#cf4040', 0], line('M22 28c5-4 10 2 15-2M24 38c4-3 8 2 14-1', '#f6b3a4')],
  broccoli: [['M25 38h14l3 18c-4 4-16 4-20 0Z', '#a9d17c'], ['M12 41C3 38 3 25 13 23c0-12 14-17 21-10 9-5 20 2 18 12 10 3 9 15 0 17-7 3-10-1-13-1s-5 4-9 3-10 0-18-3Z', '#46a147'], line('M19 27c2-2 5-2 7 0M34 21c2-2 5-2 7 0M37 33c2-2 5-2 7 0', '#8fd673')],
  fish: [['M42 32l17-13c1 9 1 17 0 26Z', '#6b9db6'], ['M4 33C12 17 32 12 48 32 32 52 12 49 4 33Z', '#93c4d8'], ['M8 38c10 9 26 8 37-3C32 49 15 47 8 38Z', '#d8edf3', 0], line('M24 23c4 6 4 13 0 20', '#5a8ba5'), dots([[14, 30]], 2.8, L)],
  scallion: [line('M20 58C22 40 22 26 12 7M31 58c1-20 1-34-1-52M43 58c-1-18 0-32 10-49', L, 12), line('M20 40C21 28 19 19 12 7M31 40c0-14 0-24-1-34M42 40c1-14 3-22 11-31', '#4fae48', 6.5), line('M20 57c1-6 1.500-11 1.500-17M31 57V40M43 57c-.500-6-.500-11 0-17', '#f3f9e4', 6.5), line('M14 45c12 3 24 3 36 0', '#e8543a', 4.5)],
  noodle: [['M14 6c9-4 27-4 36 0-5 9-7 16-7 24s4 17 10 26c-10 5-32 5-42 0 6-9 10-18 10-26S19 15 14 6Z', '#ffdc78'], line('M23 8c4 8 5 14 5 21M33 7c-1 8-1 14-1 22M42 8c-4 8-5 14-5 21M27 35c-1 8-4 14-8 20M33 35c0 8 0 14 1 21M38 35c2 8 4 13 8 20', '#d1973a'), [R(17, 26, 30, 9, 4), '#e8543a']],
  duck: [['M44 40l11 10c4 0 6 3 4 6-2 2-4 1-4 1s0 3-3 4c-4 0-5-4-4-6L37 46Z', '#ffe9c4'], ['M7 31C8 16 23 9 38 13c14 4 20 15 16 24S36 52 24 50 6 42 7 31Z', '#b4562a'], ['M20 30c4-8 15-9 20-4 4 5 0 13-8 14-6 1-14-2-12-10Z', '#d67a3d', 0], line('M14 27c2-6 7-9 12-10', '#f0b078', 4.5), ['M9 25C4 22 3 15 7 11l8 9Z', '#b4562a']],
  pancake: [[E(32, 45, 27, 10), '#e9cf98'], [E(32, 37, 27, 10), '#f4e0b3'], [E(32, 28, 27, 10.5), '#fff2d0'], dots([[20, 27], [31, 31], [42, 26], [33, 23]], 2.1, '#d3a15c')],
  cucumber: [['M8 42C16 22 32 9 48 6c6-1 11 5 9 11C52 32 36 47 20 54 11 57 5 50 8 42Z', '#3f9a4c'], line('M17 40c7-13 17-22 30-28', '#8fd673', 4), [E(43, 46, 14), '#3f9a4c'], [E(43, 46, 10), '#dcf3bd', 0], dots([[43, 40], [48, 45], [46, 51], [39, 51], [37, 44]], 1.7, '#8dba63')],
  // ------------------------------------------------ dishes
  dumplings: [[R(5, 34, 54, 22, 6), '#dba55b'], [E(32, 34, 27, 10), '#f1ca86'], line('M5 46h54', '#a56f31', 3), ...move(DUMP, 5, 12, 0.42), ...move(DUMP, 32, 12, 0.42), ...move(DUMP, 17, 18, 0.48)],
  friedrice: [...PLATE, ['M10 42c1-16 10-26 22-26s21 10 22 26c-6 5-38 5-44 0Z', '#ffdf7e'], dots([[20, 32], [33, 23], [43, 34], [27, 41]], 3, '#5fb04f'), dots([[28, 30], [38, 41], [17, 41], [40, 26]], 3, '#ee7a3a'), line('M23 24l4 1M34 33l4 2M46 41l-3 1M31 37l-3-1', '#ffffff', 3)],
  sweetsour: [...PLATE, [E(20, 36, 10, 8.5), '#e8743b'], [E(43, 36, 10, 8.5), '#e8743b'], [E(32, 26, 11, 9), '#f08c45'], ['M25 39l9-5 8 6-8 6Z', '#e23b2e'], ['M10 28l6-6 7 4-5 6Z', LEAF], line('M27 23c2-2 5-3 7-2M15 33c1-1 3-2 5-2', '#ffd2a0', 3)],
  beefgreen: [...PLATE, ['M9 33C4 30 6 20 13 20c1-8 12-9 15-3 7-1 10 8 5 12-3 5-9 3-11 3s-9 4-13 1Z', '#46a147'], ['M38 32c-4-3-2-11 4-11 2-6 12-5 13 1 6 2 5 11-1 12-6 1-10 1-16-2Z', '#46a147'], ['M15 39c2-7 12-8 17-4 4 4 1 9-5 9s-14 1-12-5Z', '#8f4a2a'], ['M33 41c1-7 11-9 16-5 4 4 1 9-4 9s-13 1-12-4Z', '#a4582f'], line('M20 38c2-1 4-1 6 0M38 39c2-1 4-1 6 0', '#dc9464', 2.6)],
  soup: [[E(32, 33, 27, 11), '#f3b65c'], line('M12 33c6-7 12 4 18-2s12 4 20-1M16 38c8-3 14 2 22-1', '#fff0b8', 3.4), dots([[22, 28], [36, 27], [44, 35], [29, 38]], 2.7, '#4fae48'), ...BOWL('#3e8f9c', '#2f7482'), line('M50 26L60 6M44 25l8-20', '#8c4a24', 3.6)],
  fishginger: [...PLATE, ['M46 33l14-10c1 8 1 14 0 22Z', '#a9c9d5'], ['M4 36c8-15 28-18 44-2-14 17-36 17-44 2Z', '#dfeff3'], line('M22 28l6 5M30 25l5 7M17 35l8 1M34 36l6-3', LEAF, 3.4), line('M25 38l7-2M37 29l3-3', '#ffc93d', 3), dots([[12, 34]], 2.5, L)],
  duckroll: [...PLATE, ['M7 38C8 27 17 19 26 20c7 1 8 9 3 14-5 6-14 11-19 9-2-1-3-3-3-5Z', '#fff0cc'], ['M27 43c0-12 11-22 22-21 8 1 9 9 4 15-6 7-16 12-22 11-3-1-4-3-4-5Z', '#fff0cc'], [E(25, 26.5, 6, 5.5), '#c4632f'], [E(48, 29, 6.500, 6), '#c4632f'], line('M23 25l5 3M46 27l6 3', '#8ed06c', 3)],
  // ------------------------------------------------ how it is prepared
  cut: [['M8 39C20 20 38 9 58 6c-3 16-9 27-20 37Z', '#eaf1f4'], line('M17 38C27 24 39 15 52 11', '#ffffff', 4), ['M8 39l19 7-12 13c-3 2-9-1-10-5s0-10 3-15Z', '#a5562a']],
  steam: [[R(6, 28, 52, 26, 6), '#dba55b'], line('M6 41h52', '#a56f31'), line('M20 20c-5-5 4-7 0-13M32 20c-5-5 4-7 0-13M44 20c-5-5 4-7 0-13', '#6fb7cf', 4.5)],
  wok: [['M3 27h46c0 15-9 25-23 25S3 42 3 27Z', '#4a5560'], line('M49 31l12-9', L, 7.5), line('M10 33c2 7 7 12 13 13', '#8b98a3', 3.6), line('M14 18c3-4 7 2 11-3s7 1 11-2', '#ee7a3a', 4.5)],
  pot: [line('M3 32h9M52 32h9', L, 6), [R(9, 25, 46, 30, 8), '#7fa3b4'], [R(6, 17, 52, 9, 4), '#a9c6d2'], [R(27, 8, 10, 9, 4), '#e8543a'], line('M17 34v11', '#d5e8ef', 4.5)],
  // ------------------------------------------------ what a button would do
  hand: [['M21 35V14c0-6 8-6 8 0v-4c0-6 8-6 8 0v5c0-5 8-5 8 0v7c0-5 7-5 7 0v18c0 12-6 19-17 19-9 0-13-4-17-11L8 37c-3-6 4-9 8-5Z', IV], line('M29 15v14M37 15v14M45 23v7', '#cdb58d', 2.6)],
  put: [['M25 5h14v20h11L32 43 14 25h11Z', IV], line('M9 46c4 8 12 12 23 12s19-4 23-12', L, 9), line('M9 46c4 8 12 12 23 12s19-4 23-12', IV, 4)],
  plate: [[E(32, 32, 27), '#ffffff'], [E(32, 32, 17), '#dfeaed', '#b7cbd1', 2.5], line('M14 27c2-6 6-9 11-11', '#ffffff', 4)],
  dirty: [[E(32, 32, 27), '#efe6d3'], [E(32, 32, 17), '#dccdaf', '#b9a684', 2.5], ['M23 30c4-7 12-4 14 0 6 1 5 9-1 9-7 1-15-1-13-9Z', '#9a5a2e', 0], dots([[22, 43], [43, 24]], 3, '#6fa54e')],
  bell: [[R(7, 48, 50, 9, 4.500), '#c98a25'], ['M10 48c0-18 8-28 22-28s22 10 22 28Z', '#ffcf4a'], line('M18 40c1-6 4-10 9-12', '#fff3bf', 4.5), [E(32, 15, 5), '#ffcf4a']],
  bin: [['M13 22h38l-4 36H17Z', '#8fb0a5'], [R(8, 13, 48, 9, 4), '#b4cfc6'], line('M25 30l1 20M39 30l-1 20', '#5f8478', 3.6), line('M25 12c0-7 14-7 14 0', L, 3.4)],
  toss: [line('M6 50C14 22 34 12 50 24', L, 10), line('M6 50C14 22 34 12 50 24', IV, 5), ['M58 40L37 32 56 12Z', IV], dots([[7, 52]], 5, '#ffcf4a')],
  dash: [['M30 12l24 20-24 20V40H18V24h12Z', IV], line('M4 24h8M2 32h10M4 40h8', L, 7), line('M4 24h8M2 32h10M4 40h8', IV, 3.4)],
  wash: [[E(23, 38, 17), '#bfe9f5'], [E(45, 25, 12), '#d9f3fa'], [E(47, 48, 8), '#eafaff'], line('M13 34c1-4 4-7 8-8M38 22c1-2 3-4 5-4', '#ffffff', 4)],
  spray: [[R(16, 24, 25, 35, 8), '#e8432f'], [R(21, 13, 14, 11, 3), '#59656e'], line('M23 13V7h16', L, 5), line('M22 33v14', '#ffa391', 4.5), line('M46 12l12-6M47 17h14M46 22l12 6', '#d8f2fa', 4.5)],
  swap: [['M8 26C10 12 27 4 42 13l5-6 5 20-20-3 5-5c-8-4-16-1-19 7Z', IV], ['M56 38C54 52 37 60 22 51l-5 6-5-20 20 3-5 5c8 4 16 1 19-7Z', '#ffcf4a']],
  // ------------------------------------------------ signs
  coin: [[E(32, 32, 27), '#ffcf4a'], [E(32, 32, 18.5), '#ffe08a', '#d99a24', 3], [R(25, 25, 14, 14, 2), '#d99a24', 0]],
  star: [[STAR, '#ffcf4a'], line('M25 25l4-1 3-7', '#fff3bf', 3.6)],
  star0: [[STAR, '#e9dcc0', '#c6b48f']],
  tick: [[E(32, 32, 27), '#4fb455'], line('M19 33l9 9 17-19', '#ffffff', 7)],
  warn: [['M32 6c3 0 5 2 7 5l18 35c3 6 0 11-6 11H13c-6 0-9-5-6-11l18-35c2-3 4-5 7-5Z', '#ff5a3c'], line('M32 22v14', '#ffffff', 7), dots([[32, 47]], 4, '#ffffff')],
  burnt: [['M10 44C6 32 14 30 16 23c4-9 14-10 19-5 9-3 18 4 17 13 7 6 3 19-7 19H20c-5 1-9-2-10-6Z', '#40393a'], line('M22 34l6 6M28 34l-6 6M38 34l6 6M44 34l-6 6', '#c9bcb6', 3.4), line('M24 12c-3-3 2-5 0-8M38 11c-3-3 2-5 0-8', '#8d8785', 3.4)],
  fire: [[FLAME, '#f2542d'], ['M32 28c3 7 10 9 10 18 0 7-4 11-10 11s-10-4-10-11c0-6 7-9 10-18Z', '#ffcf4a', 0]],
  clock: [[E(32, 34, 24), IV], line('M32 20v14l9 6', '#e8543a', 5), [R(26, 3, 12, 7, 3), '#ffcf4a']],
  lock: [line('M20 29V20c0-16 24-16 24 0v9', L, 9), line('M20 29V20c0-16 24-16 24 0v9', '#d8d2c2', 4), [R(12, 28, 40, 29, 7), '#c6b48f'], dots([[32, 42]], 4.5, L)],
  cart: [[R(7, 15, 50, 27, 5), '#b9763b'], [R(4, 11, 56, 9, 4), '#efcf97'], [E(17, 49, 7.500), '#59656e'], [E(47, 49, 7.500), '#59656e']],
  hat: [['M17 38C4 37 4 20 17 19c2-14 28-14 30 0 13 1 13 18 0 19v17H17Z', '#ffffff'], line('M17 46h30', '#d5dee0', 3.4), line('M27 37v-8M37 37v-8', '#d5dee0', 3)],
  arrow: [['M24 6h16v24h13L32 57 11 30h13Z', '#ffcf4a']],
};
export const NAMES = Object.keys(PICTURES);
export const RINGS = ['#2f8fe0', '#e8503a', '#3fae5a', '#e0a21f']; // the colour of person 0..3 (index.js has the same): the ring under the cook and the dot beside the name
const round = 'stroke-linecap="round" stroke-linejoin="round"', known = {};
const shape = ([d, a, b = L, w = W, x, y, k]) => `<path d="${d}" fill="${a || 'none'}"${b ? ` stroke="${b}" stroke-width="${k ? f(w / k * 0.8) : w}"` : ''}${k ? ` transform="translate(${x} ${y}) scale(${k})"` : ''}/>`;
export const svg = (name, cls = '') => `<svg class="kp ${cls}" viewBox="0 0 64 64" aria-hidden="true" ${round}>${known[name] ||= (PICTURES[name] || []).map(shape).join('')}</svg>`;
// on a canvas; x, y: the middle
export function draw(ctx, name, x, y, size) {
  const l = PICTURES[name]; if (!l) return false; ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 64, size / 64); ctx.lineCap = ctx.lineJoin = 'round';
  for (const [d, a, b = L, w = W, dx, dy, k] of l) { const p = new Path2D(d); ctx.save(); if (k) { ctx.translate(dx, dy); ctx.scale(k, k); } if (a) { ctx.fillStyle = a; ctx.fill(p); } if (b) { ctx.strokeStyle = b; ctx.lineWidth = k ? w / k * 0.8 : w; ctx.stroke(p); } ctx.restore(); }
  ctx.restore(); return true;
}
