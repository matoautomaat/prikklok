// ECHO ISLES: the map in the book, painted from the world itself: every isle has its real shape. Places where
// you have not been yet lie under a thin cloud. The land is painted once and kept; you and what lives there go over it.
//   const M = createMap(C); M.draw(canvas, { areas, me: { x, z, yaw }, goal: { x, z } | null, dots: [{ x, z, color }], zh })
const TINT = { camp: ['#d9dca0', '#b9c178'], meadow: ['#cfdb9a', '#a9bf74'], grove: ['#a9c39a', '#7e9f7c'], falls: ['#bfd9c8', '#8fb9ab'], ember: ['#e8c793', '#d0a067'], crags: ['#d2cbe0', '#a99fc6'], moon: ['#c3c8dc', '#8f97b8'], resto: ['#cfd9a2', '#a8bd7c'], peak: ['#b4bacb', '#868da6'], under: ['#b4bacb', '#868da6'] };
const K = 4, EDGE = 5; // dots of the painting per metre; metres of air round it
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

export function createMap(C) {
  const lands = C.solids.filter(s => s.kind === 'land' && s.y > -30 && !s.wall).map(s => (s.x1 > s.x0 ? s : Object.assign(Object.create(s), { x0: s.x - s.hx, x1: s.x + s.hx, z0: s.z - s.hz, z1: s.z + s.hz }))), box = [1e9, -1e9, 1e9, -1e9]; for (const s of lands) { box[0] = Math.min(box[0], s.x0); box[1] = Math.max(box[1], s.x1); box[2] = Math.min(box[2], s.z0); box[3] = Math.max(box[3], s.z1); }
  const X0 = box[0] - EDGE, Z0 = box[2] - EDGE, W = box[1] - box[0] + EDGE * 2, H = box[3] - box[2] + EDGE * 2; let art = null, seen = '';
  const keyOf = s => (TINT[s.area] ? s.area : C.areaAt(s.x, s.z)?.key) || 'meadow';
  function paint(areas) { // low isles first, so what floats higher lies over them with a soft shadow
    const e = document.createElement('canvas'), n = K / 2; e.width = Math.ceil(W * K); e.height = Math.ceil(H * K); const g = e.getContext('2d');
    for (const s of lands.slice().sort((a, b) => a.y - b.y)) {
      const w = Math.ceil((s.x1 - s.x0) * n) + 2, h = Math.ceil((s.z1 - s.z0) * n) + 2, k = keyOf(s), been = areas.includes(k), a = hex(been ? (TINT[k] || TINT.meadow)[0] : '#e9e2cc'), b = hex(been ? (TINT[k] || TINT.meadow)[1] : '#ddd4ba'), q = document.createElement('canvas'), c = (q.width = w, q.height = h, q.getContext('2d')), im = c.createImageData(w, h), d = im.data;
      for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) { const x = s.x0 + (i + 0.5) / n, z = s.z0 + (j + 0.5) / n, v = s.sd(x, z); if (v > 0.5) continue; const up = Math.min(1, Math.max(0, (s.top(x, z) - s.y) / 3)), m = Math.max(0, Math.min(1, 1 + v / 5)) * 0.75, f = m * (1 - up); for (let r = 0; r < 3; r++) d[o + r] = a[r] + (b[r] - a[r]) * f + up * 10; d[o + 3] = 255 * Math.min(1, 0.5 - v) ; }
      c.putImageData(im, 0, 0); g.save(); g.shadowColor = 'rgba(70,84,72,.42)'; g.shadowBlur = 5; g.shadowOffsetY = 3 + Math.max(0, s.y) * 0.5; g.imageSmoothingQuality = 'high'; g.drawImage(q, (s.x0 - X0) * K, (s.z0 - Z0) * K, w / n * K, h / n * K); g.restore();
    }
    g.lineCap = 'round'; g.lineJoin = 'round'; const p = (x, z) => [(x - X0) * K, (z - Z0) * K];
    g.globalAlpha = 0.85; g.fillStyle = '#8fc7cf'; for (const q of C.water || []) if (areas.includes(C.areaAt(q.x, q.z)?.key)) { g.beginPath(); for (const [bx, bz, r] of q.blobs || []) { const [x, y] = p(q.x + bx, q.z + bz); g.moveTo(x + r * K, y); g.arc(x, y, r * K, 0, 7); } g.fill(); } g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,250,232,.85)'; g.lineWidth = 7; for (const t of C.trails || []) { g.beginPath(); t.pts.forEach(([x, , z], i) => g[i ? 'lineTo' : 'moveTo'](...p(x, z))); g.stroke(); }
    g.strokeStyle = 'rgba(150,118,66,.62)'; g.lineWidth = 1.8; g.setLineDash([5, 6]); for (const t of C.trails || []) { g.beginPath(); t.pts.forEach(([x, , z], i) => g[i ? 'lineTo' : 'moveTo'](...p(x, z))); g.stroke(); } g.setLineDash([]);
    for (const s of C.stones || []) if (areas.includes(s.area) || s.area === 'camp') { const [x, y] = p(s.x, s.z); g.fillStyle = '#fbf5e6'; g.strokeStyle = '#8a6a2c'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(x, y, 4, 0, 7); g.stroke(); }
    return e;
  }
  return {
    get size() { return [W, H]; },
    draw(e, o) {
      const r = e.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1); if (r.width < 4) return; const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (e.width !== w || e.height !== h) { e.width = w; e.height = h; }
      const k = o.areas.join(); if (!art || k !== seen) { art = paint(o.areas); seen = k; } const g = e.getContext('2d'), m = Math.min(w / W, h / H), ox = (w - W * m) / 2, oy = (h - H * m) / 2, p = (x, z) => [ox + (x - X0) * m, oy + (z - Z0) * m];
      g.clearRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(art, ox, oy, W * m, H * m); const dot = (x, z, s, c, line = '#fffaea') => { const [a, b] = p(x, z); g.beginPath(); g.arc(a, b, s * dpr, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 1.4 * dpr; g.strokeStyle = line; g.stroke(); };
      for (const q of C.temples || []) if (o.areas.includes(q.area)) { // a small roof; it is gold when the lanterns burn
        const [a, b] = p(q.x, q.z), u = 5.6 * dpr, on = o.temples?.[q.id + '.hard']; g.beginPath(); g.moveTo(a - u * 1.45, b); g.quadraticCurveTo(a - u * 0.5, b - u * 0.25, a, b - u * 1.35); g.quadraticCurveTo(a + u * 0.5, b - u * 0.25, a + u * 1.45, b); g.closePath(); g.rect(a - u * 0.8, b + u * 0.1, u * 1.6, u * 0.85); g.lineJoin = 'round'; g.lineWidth = 2.4 * dpr; g.strokeStyle = '#fffaea'; g.stroke(); g.fillStyle = on ? '#d9962a' : '#2f7f78'; g.fill(); }
      for (const q of C.trials || []) if (o.areas.includes(q.area)) { // a small board or a small flag; gold when you have done it
        const [a, b] = p((q.flag || q).x, (q.flag || q).z), u = 3.4 * dpr; g.beginPath(); if (q.flag) { g.moveTo(a - u, b + u * 1.3); g.lineTo(a - u, b - u * 1.5); g.lineTo(a + u * 1.3, b - u * 0.7); g.lineTo(a - u * 0.5, b + u * 0.1); g.lineTo(a - u * 0.5, b + u * 1.3); g.closePath(); } else g.rect(a - u, b - u, u * 2, u * 2); g.lineJoin = 'round'; g.lineWidth = 2 * dpr; g.strokeStyle = '#fffaea'; g.stroke(); g.fillStyle = o.trials?.[q.id] ? '#d9962a' : '#7a5c8e'; g.fill(); }
      for (const q of o.dots || []) dot(q.x, q.z, q.r || 3.2, q.color); if (o.goal) { const [a, b] = p(o.goal.x, o.goal.z); g.lineWidth = 2 * dpr; g.strokeStyle = '#b98f3f'; for (const s of [6, 10]) { g.beginPath(); g.arc(a, b, s * dpr, 0, 7); g.stroke(); } }
      const [a, b] = p(o.me.x, o.me.z), s = 6.5 * dpr; g.save(); g.translate(a, b); g.rotate(Math.PI - o.me.yaw); g.beginPath(); g.moveTo(0, -s * 1.5); g.lineTo(s, s); g.lineTo(0, s * 0.45); g.lineTo(-s, s); g.closePath(); g.fillStyle = '#b5402f'; g.strokeStyle = '#fffaea'; g.lineWidth = 1.8 * dpr; g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore();
    },
    at(e, cx, cy) { const r = e.getBoundingClientRect(), m = Math.min(r.width / W, r.height / H); return { x: (cx - r.left - (r.width - W * m) / 2) / m + X0, z: (cy - r.top - (r.height - H * m) / 2) / m + Z0 }; }, // where a tap on it is
  };
}
