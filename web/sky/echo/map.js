// ECHO ISLES: the map in the book, painted from the world itself: every isle has its real shape. Places where
// you have not been yet lie under a thin cloud. The land is painted once and kept; you and what lives there go over it.
//   const M = createMap(C); M.draw(canvas, { areas, me: { x, z, yaw }, goal: { x, z } | null, dots: [{ x, z, color }], zh })
//   M.art(areas, k, clear)   the painting alone (clear: deep colours, light rims and broad roads, for the small map), k dots per metre, a bit at a time (a generator: the small map paints while you walk, echo/minimap.js); M.box = [x0, z0, wide, long]
const TINT = { camp: ['#d9dca0', '#b9c178'], meadow: ['#cfdb9a', '#a9bf74'], grove: ['#a9c39a', '#7e9f7c'], falls: ['#bfd9c8', '#8fb9ab'], ember: ['#e8c793', '#d0a067'], crags: ['#d2cbe0', '#a99fc6'], moon: ['#c3c8dc', '#8f97b8'], resto: ['#cfd9a2', '#a8bd7c'], peak: ['#b4bacb', '#868da6'], under: ['#b4bacb', '#868da6'] };
// the lands on the other turtles (C.key): the colours of the ground, what fills the hole in it (a house, a mountain), and what stands there from above: [x0, z0, x1, z1, colour] or [x, z, r, colour, stripes]
const RED = '#c0604c', BLUE = '#6f88a6', GREY = '#a7a3ac', WOOD = '#94705a', LAND = {
  isles: { on: [...[[-5.25, -10.9, 0, 10.9], [-16.25, 5.4, -5.25, 11.9], [-37.5, -5.25, -18.75, 2], [-35.75, -12.75, -20.5, -6.25], [-18.75, -10.9, -5.25, 5.4]].map(([a, b, c, d], i) => [a - 4.5, b + 90, c - 4.5, d + 90, ['#a5836b', '#c9a57c', '#77736f', '#77736f', '#6c7680'][i]]), [-9, -10.6, 3.6, '#3f8d84', 4]] },
  castle: { tint: ['#cfdf9f', '#a6c078'], on: [[-26.5, 30.5, -19.5, 37.5, BLUE], [18.5, 29.5, 25.5, 36.5, RED], [10.5, 43.5, 17.5, 50.5, BLUE], [-17.5, 44.5, -10.5, 51.5, RED], [-32.5, 39.5, -25.5, 46.5, RED], [24.5, 38.5, 31.5, 45.5, RED], [-5, 19.5, 5, 23, GREY], [28, -19, 5, GREY], [-28, -26, 5, GREY], [28, -64, 5, GREY], [-14, -92, 14, -66, GREY], [-14, -66, 4, BLUE], [14, -66, 4, BLUE], [-14, -92, 4, BLUE], [14, -92, 4, BLUE]] },
  haunt: { tint: ['#b4c2ab', '#849680'], hole: ['#7d7080', '#645868'], on: [] },
  fair: { tint: ['#ead9a2', '#cdb676'], on: [[-27, 5, 7, RED, 8], [27, 5, 7, BLUE, 8], [41, 19, 3.5, GREY], [30, -29, 42, -19, '#6d5c86'], [-10, -36, 10, -32, RED], [-4, 29.5, 4, 32.5, RED], ...[[-7, 24], [-7, 17], [-7, 11], [7, 24], [7, 17], [7, 11]].map(([x, z], i) => [x * 1.15, z, 2, i % 2 ? RED : '#3f8d84', 6]), [0, -3, 3.4, '#8fc7cf']] },
  peak: { tint: ['#bcc6b4', '#93a08f'], hole: ['#a09fb0', '#6d6d80'], on: [] },
  park: { tint: ['#cfdb9a', '#a9bf74'], on: [] },
  bellwater: { tint: ['#d3da96', '#a8bb70'], on: [[-24, -46, -18, -40, '#f4e2bf'], [-6, 2.4, 14, 7.6, RED], [6, 43.5, 11, 46.5, GREY]] },
  skerry: { tint: ['#dccfa0', '#a9b887'], on: [[6, -24, 20, '#a8a48e'], [-4.5, -18.5, 3, GREY], [17, -20, 3, GREY], [5, -36, 3, GREY]] },
}, WOODS = { tree_round: ['#8fae5c', 2.4], tree_gold: ['#dfb04c', 2.4], tree_maple: ['#d08a4c', 2.4], elder_a: ['#5f8a5e', 4.4], elder_b: ['#5f8a5e', 4.4], bamboo: ['#9fbf62', 1.6] };
// the small map is read in a blink: the ground deeper and fuller of colour, so roads, water and houses stand out
const deep = ([r, g, b]) => { const m = (r + g + b) / 3; return [r, g, b].map(v => Math.max(0, Math.min(255, (m + (v - m) * 1.55) * 0.66))); };
const K = 4, EDGE = 5; // dots of the painting per metre; metres of air round it
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

export function createMap(C) {
  const lands = C.solids.filter(s => s.kind === 'land' && s.y > -30 && !s.wall).map(s => (s.x1 > s.x0 ? s : Object.assign(Object.create(s), { x0: s.x - s.hx, x1: s.x + s.hx, z0: s.z - s.hz, z1: s.z + s.hz }))), box = [1e9, -1e9, 1e9, -1e9]; for (const s of lands) { box[0] = Math.min(box[0], s.x0); box[1] = Math.max(box[1], s.x1); box[2] = Math.min(box[2], s.z0); box[3] = Math.max(box[3], s.z1); }
  const X0 = box[0] - EDGE, Z0 = box[2] - EDGE, W = box[1] - box[0] + EDGE * 2, H = box[3] - box[2] + EDGE * 2; let art = null, seen = '';
  const keyOf = s => (TINT[s.area] ? s.area : C.areaAt(s.x, s.z)?.key) || 'meadow';
  const land = LAND[C.key] || {}, TWO = (k, been) => (land.tint && been ? land.tint : been ? TINT[k] || TINT.meadow : ['#e9e2cc', '#ddd4ba']);
  function* paint(areas, K, clear = false) { // low isles first, so what floats higher lies over them with a soft shadow
    K = Math.min(K, Math.sqrt(9.8e5 / (W * H))); // the park is ten times as big as the rest: never more than four megabytes, a phone has to hold it
    const e = document.createElement('canvas'), n = K / 2, u = K / 4; e.width = Math.ceil(W * K); e.height = Math.ceil(H * K); const g = e.getContext('2d'), p = (x, z) => [(x - X0) * K, (z - Z0) * K];
    for (const s of lands.slice().sort((a, b) => a.y - b.y)) {
      const w = Math.ceil((s.x1 - s.x0) * n) + 2, h = Math.ceil((s.z1 - s.z0) * n) + 2, k = keyOf(s), [a, b] = TWO(k, land.tint || areas.includes(k)).map(hex).map(clear ? deep : v => v), q = document.createElement('canvas'), c = (q.width = w, q.height = h, q.getContext('2d')), im = c.createImageData(w, h), d = im.data, V = land.hole && new Float32Array(w * h);
      for (let j = 0, o = 0; j < h; j++) { for (let i = 0; i < w; i++, o += 4) { const x = s.x0 + (i + 0.5) / n, z = s.z0 + (j + 0.5) / n, v = s.sd(x, z); if (V) V[o / 4] = v; if (v > 0.5) continue; const up = Math.min(1, Math.max(0, (s.top(x, z) - s.y) / 3)), m = Math.max(0, Math.min(1, 1 + v / 5)) * 0.75, f = m * (1 - up); for (let r = 0; r < 3; r++) d[o + r] = clear && v > -0.7 ? 236 - r * 14 : a[r] + (b[r] - a[r]) * f + up * 10; d[o + 3] = 255 * Math.min(1, 0.5 - v); if (C.bay?.(x, z)) { const q = clear ? [92, 195, 230] : [143, 199, 207]; for (let r = 0; r < 3; r++) d[o + r] = q[r]; } /* a real sea on the land: Coral Beach */ } if (j % 24 === 23) yield; }
      if (V) { // a hole with ground on all four sides: there stands the house, or the mountain. The middle is light, its foot dark
        const [a, b] = land.hole.map(hex), edge = (at, l) => { let i = 0; while (i < l && V[at(i)] > 0) i++; let m = l - 1; while (m > i && V[at(m)] > 0) m--; return [i, m]; }, row = Array.from({ length: h }, (_, j) => edge(i => j * w + i, w)), col = Array.from({ length: w }, (_, i) => edge(j => j * w + i, h));
        for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) if (V[o] > -0.5 && i > row[j][0] && i < row[j][1] && j > col[i][0] && j < col[i][1]) { const f = Math.max(0, 1 - V[o] / 14); for (let r = 0; r < 3; r++) d[o * 4 + r] = a[r] + (b[r] - a[r]) * f; d[o * 4 + 3] = 255; }
      }
      c.putImageData(im, 0, 0); g.save(); g.shadowColor = 'rgba(70,84,72,.42)'; g.shadowBlur = 5 * u; g.shadowOffsetY = (3 + Math.min(16, Math.max(0, s.y)) * 0.5) * u; g.imageSmoothingQuality = 'high'; g.drawImage(q, (s.x0 - X0) * K, (s.z0 - Z0) * K, w / n * K, h / n * K); g.restore(); q.width = q.height = 0; yield;
    }
    g.lineCap = 'round'; g.lineJoin = 'round'; const line = pts => { g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](...p(x, z))); g.stroke(); };
    g.globalAlpha = clear ? 1 : 0.85; g.fillStyle = clear ? '#5cc3e6' : '#8fc7cf'; for (const q of C.water || []) if (land.tint || areas.includes(C.areaAt(q.x, q.z)?.key)) { g.beginPath(); for (const [bx, bz, r] of q.blobs || []) { const [x, y] = p(q.x + bx, q.z + bz); g.moveTo(x + r * K, y); g.arc(x, y, r * K, 0, 7); } g.fill(); } g.globalAlpha = 1;
    const roads = (C.trails || []).map(t => t.pts.map(([x, , z]) => [x, z])); if (land.tint) for (const q of C.paths || []) roads.push(q.pts);
    if (clear) { g.strokeStyle = 'rgba(52,44,24,.45)'; g.lineWidth = 12 * u; roads.forEach(line); g.strokeStyle = '#f6e3ab'; g.lineWidth = 8 * u; roads.forEach(line); } else { g.strokeStyle = 'rgba(255,250,232,.85)'; g.lineWidth = 7 * u; roads.forEach(line); g.strokeStyle = 'rgba(150,118,66,.62)'; g.lineWidth = 1.8 * u; g.setLineDash([5 * u, 6 * u]); roads.forEach(line); g.setLineDash([]); } yield;
    for (const q of C.decor || []) { const t = WOODS[q.name]; if (!t || !land.tint && !areas.includes(C.areaAt(q.x, q.z)?.key)) continue; const [x, y] = p(q.x, q.z), r = t[1] * (q.s || 1) * (clear ? 0.5 : 0.62) * K; g.fillStyle = 'rgba(60,78,60,.22)'; g.beginPath(); g.arc(x, y + r * 0.35, r, 0, 7); g.fill(); g.fillStyle = t[0]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,230,.26)'; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.3, r * 0.55, 0, 7); g.fill(); }
    for (const q of land.on || []) { g.save(); g.shadowColor = 'rgba(60,60,60,.4)'; g.shadowBlur = 4 * u; g.shadowOffsetY = 3 * u; g.strokeStyle = 'rgba(255,250,234,.8)'; g.lineWidth = 1.6 * u; g.beginPath();
      if (typeof q[3] === 'string') { const [cx, cz, r, c, n] = q, [x, y] = p(cx, cz); g.fillStyle = c; g.arc(x, y, r * K, 0, 7); g.fill(); g.shadowColor = 'transparent'; if (n) { g.fillStyle = 'rgba(255,248,230,.75)'; g.beginPath(); for (let i = 0; i < n; i++) { g.moveTo(x, y); g.arc(x, y, r * K, i / n * 2 * Math.PI, (i + 0.5) / n * 2 * Math.PI); } g.fill(); g.beginPath(); g.arc(x, y, r * K, 0, 7); } g.stroke(); }
      else { const [a, b] = p(q[0], q[1]), w = (q[2] - q[0]) * K, h = (q[3] - q[1]) * K, long = h > w; g.fillStyle = q[4]; g.rect(a, b, w, h); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(a, b, long ? w / 2 : w, long ? h : h / 2); g.stroke(); } g.restore(); }
    for (const s of C.stones || []) if (areas.includes(s.area) || s.area === 'camp') { const [x, y] = p(s.x, s.z); g.fillStyle = '#fbf5e6'; g.strokeStyle = '#8a6a2c'; g.lineWidth = 2 * u; g.beginPath(); g.arc(x, y, 9 * u, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(x, y, 4 * u, 0, 7); g.stroke(); }
    return e;
  }
  const whole = areas => { const j = paint(areas, K); for (;;) { const r = j.next(); if (r.done) return r.value; } };
  return {
    get size() { return [W, H]; }, box: [X0, Z0, W, H], art: paint,
    draw(e, o) {
      const r = e.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1); if (r.width < 4) return; const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (e.width !== w || e.height !== h) { e.width = w; e.height = h; }
      const k = o.areas.join(); if (!art || k !== seen) { art = whole(o.areas); seen = k; } const g = e.getContext('2d'), m = Math.min(w / W, h / H), ox = (w - W * m) / 2, oy = (h - H * m) / 2, p = (x, z) => [ox + (x - X0) * m, oy + (z - Z0) * m];
      g.clearRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(art, ox, oy, W * m, H * m); const dot = (x, z, s, c, line = '#fffaea') => { const [a, b] = p(x, z); g.beginPath(); g.arc(a, b, s * dpr, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 1.4 * dpr; g.strokeStyle = line; g.stroke(); };
      for (const q of C.temples || []) if (o.areas.includes(q.area)) { // a small roof; it is gold when the lanterns burn
        const [a, b] = p(q.x, q.z), u = 5.6 * dpr, on = o.temples?.[q.id + '.hard']; g.beginPath(); g.moveTo(a - u * 1.45, b); g.quadraticCurveTo(a - u * 0.5, b - u * 0.25, a, b - u * 1.35); g.quadraticCurveTo(a + u * 0.5, b - u * 0.25, a + u * 1.45, b); g.closePath(); g.rect(a - u * 0.8, b + u * 0.1, u * 1.6, u * 0.85); g.lineJoin = 'round'; g.lineWidth = 2.4 * dpr; g.strokeStyle = '#fffaea'; g.stroke(); g.fillStyle = on ? '#d9962a' : '#2f7f78'; g.fill(); }
      for (const q of C.trials || []) if (o.areas.includes(q.area)) { // a small board or a small flag; gold when you have done it
        const [a, b] = p((q.flag || q).x, (q.flag || q).z), u = 3.4 * dpr; g.beginPath(); if (q.flag) { g.moveTo(a - u, b + u * 1.3); g.lineTo(a - u, b - u * 1.5); g.lineTo(a + u * 1.3, b - u * 0.7); g.lineTo(a - u * 0.5, b + u * 0.1); g.lineTo(a - u * 0.5, b + u * 1.3); g.closePath(); } else g.rect(a - u, b - u, u * 2, u * 2); g.lineJoin = 'round'; g.lineWidth = 2 * dpr; g.strokeStyle = '#fffaea'; g.stroke(); g.fillStyle = o.trials?.[q.id] ? '#d9962a' : '#7a5c8e'; g.fill(); }
      for (const q of C.marks || []) if (q.on()) { const [a, b] = p(q.x, q.z), u = 9 * dpr; g.beginPath(); g.arc(a, b, u, 0, 7); g.fillStyle = '#4a2a6b'; g.fill(); g.lineWidth = 1.4 * dpr; g.strokeStyle = '#fffaea'; g.stroke(); g.save(); g.translate(a - u * .75, b - u * .75); g.scale(u * 1.5 / 32, u * 1.5 / 32); g.lineCap = 'round'; for (const [d, w] of q.lines) { g.lineWidth = w * 1.15; g.stroke(new Path2D(d)); } g.restore(); }
      for (const q of o.dots || []) dot(q.x, q.z, q.r || 3.2, q.color); if (o.goal) { const [a, b] = p(o.goal.x, o.goal.z); g.lineWidth = 2 * dpr; g.strokeStyle = '#b98f3f'; for (const s of [6, 10]) { g.beginPath(); g.arc(a, b, s * dpr, 0, 7); g.stroke(); } }
      const [a, b] = p(o.me.x, o.me.z), s = 6.5 * dpr; g.save(); g.translate(a, b); g.rotate(Math.PI - o.me.yaw); g.beginPath(); g.moveTo(0, -s * 1.5); g.lineTo(s, s); g.lineTo(0, s * 0.45); g.lineTo(-s, s); g.closePath(); g.fillStyle = '#b5402f'; g.strokeStyle = '#fffaea'; g.lineWidth = 1.8 * dpr; g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore();
    },
    at(e, cx, cy) { const r = e.getBoundingClientRect(), m = Math.min(r.width / W, r.height / H); return { x: (cx - r.left - (r.width - W * m) / 2) / m + X0, z: (cy - r.top - (r.height - H * m) / 2) / m + Z0 }; }, // where a tap on it is
  };
}
