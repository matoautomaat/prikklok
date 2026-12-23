// people through a day: watch jumps, appearing/vanishing in sight, inside solids, crowding
const X = await run(`await __day(.02); const V = P.village, out = [], was = {}; let cam = g.w.camera; const T3 = g.w.camera.position.constructor; const v = new T3(); let jumps = 0, vanish = 0, appear = 0, most = 0, mostAt = '', inside = {}, stuck = {}, n = 0; const near = [];
  const spots = [[1,3,8,3.14],[-3,3,-22,2.6],[-56,0,15,-1.6],[-3,2,-52,3.14],[50,2,30,.8],[2,3,44,0]]; const S = g.C.solids || [];
  for (let h = 0.0; h < 1; h += 0.04) { await __day(h); const s = spots[(h * 25 | 0) % 6]; await __put(...s); await go(1.5); for (const q of V.folk) was[q.id] = null;
    for (let k = 0; k < 150; k++) { await go(0.2, false, 0.05); n++; let c = 0; for (const q of V.folk) { const p = q.P; v.set(p.x, p.y + 1, p.z).project(cam); const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z); const inn = Math.abs(v.x) < .95 && Math.abs(v.y) < .95 && v.z < 1 && d < 45; const now = { x: p.x, y: p.y, z: p.z, on: p.on, inn, d, key: q.key }; const w = was[q.id];
        if (p.on && inn && d < 30) c++;
        if (w) { const m = Math.hypot(p.x - w.x, p.z - w.z); if (m > 1.6 && p.on && w.on && (inn || w.inn)) { jumps++; out.push('JUMP ' + [h.toFixed(2), q.id, w.key, '>', q.key, m.toFixed(1), 'd', d.toFixed(0), w.d.toFixed(0)].join(' ')); } if (w.on !== p.on && inn && p.seen) { (p.on ? appear++ : vanish++); out.push((p.on ? 'APPEAR ' : 'VANISH ') + [h.toFixed(2), q.id, q.key, d.toFixed(0)].join(' ')); } }
        was[q.id] = now; if (p.on) for (const s of S) { if (s.r && !s.pts) { const r = Math.hypot(p.x - s.x, p.z - s.z); if (r < s.r - 0.12 && p.y < (s.top ?? s.y + (s.h || 2)) - .3 && p.y > (s.y ?? -99) - 1) { const kk = q.id + ' ' + q.key + ' ' + (s.name || s.kind || ''); inside[kk] = (inside[kk] || 0) + 1; } } } }
      if (c > most) { most = c; mostAt = h.toFixed(2) + ' ' + s; } }
    near.push(h.toFixed(2) + ':' + V.folk.filter(q => q.P.on && Math.hypot(q.P.x - s[0], q.P.z - s[2]) < 14).length); }
  return JSON.stringify({ n, jumps, vanish, appear, most, mostAt, near, inside, solids: S.length, keys: Object.keys(S[0] || {}) }) + '\\n' + out.slice(0, 60).join('\\n');`); log(X);
