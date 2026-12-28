// TWIN FRIENDS: how it looks. A round table under a cloth, sixteen thick cards, eight round friends (all drawn here, nothing is loaded). Whoever opens a card gives it an edge in their colour.
import { THREE } from '../games/stage.js';
import { moods, place } from './bits.js';
import { CARD, N, FALL, holder } from './rules/memory.js';
export const packs = [], tune = 'memory', demo = 3;
const V = new THREE.Vector3(), M = new THREE.Matrix4(), CELL = 128;
// eight friends: ground, fur, ears (round, long, sharp, none), and what makes them who they are
const FRIENDS = [['#8fd6ff', '#ffffff', 'round', 'panda'], ['#ffe07a', '#f08a3c', 'sharp', 'fox'], ['#ffc2d6', '#fff4ea', 'long', 'rabbit'], ['#d9c2ff', '#7ec95a', 'eyes', 'frog'], ['#a8ecc8', '#ff9fb8', 'flap', 'pig'], ['#ff9d86', '#ffdf4d', 'tuft', 'chick'], ['#fff0b8', '#7a8fc9', 'sharp', 'cat'], ['#bfe8a0', '#a8714a', 'round', 'bear']];
function face(g, x, y, [ground, fur, ears, who]) {
  const O = (a, b, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + a, y + b, rx, ry, 0, 0, 7); g.fill(); }, T = (l, c) => { g.fillStyle = c; g.beginPath(); l.forEach(([a, b], i) => (i ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b))); g.closePath(); g.fill(); }, two = f => { f(-1); f(1); }, ink = '#2b2433', line = (l, w = 4) => { g.strokeStyle = ink; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); l.forEach(([a, b], i) => (i ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b))); g.stroke(); };
  g.fillStyle = ground; g.fillRect(x - CELL / 2, y - CELL / 2, CELL, CELL); const dark = who === 'panda' ? ink : who === 'cat' ? '#5a6da6' : who === 'bear' ? '#8a5836' : fur;
  if (ears === 'round') two(s => { O(s * 32, -30, 16, 16, dark); if (who === 'bear') O(s * 32, -30, 8, 8, '#f0c79a'); }); if (ears === 'long') two(s => { O(s * 17, -40, 11, 25, fur); O(s * 17, -38, 5, 17, '#ff9fb8'); }); if (ears === 'sharp') two(s => { T([[s * 44, -52], [s * 6, -34], [s * 42, -4]], dark); T([[s * 38, -42], [s * 18, -30], [s * 37, -14]], '#fff0e0'); }); if (ears === 'flap') two(s => T([[s * 46, -44], [s * 10, -36], [s * 40, -12]], '#f07f9d')); if (ears === 'eyes') two(s => O(s * 22, -32, 19, 19, fur)); if (ears === 'tuft') { two(s => O(s * 7, -46, 5, 13, '#ff9a2e')); O(0, -48, 5, 14, '#ff9a2e'); }
  O(0, 6, 46, 41, fur); const e = ears === 'eyes' ? [22, -33] : [18, 0]; if (who === 'panda') two(s => O(s * 20, 0, 13, 15, ink)); if (who === 'fox') { two(s => O(s * 26, 20, 19, 17, '#fff4e4')); } if (who === 'bear') O(0, 20, 20, 15, '#f0c79a'); if (ears === 'eyes') two(s => O(s * 22, -33, 13, 13, '#ffffff'));
  two(s => { O(s * e[0], e[1], 7, 8, who === 'panda' ? '#ffffff' : ink); O(s * e[0] + (who === 'panda' ? 0 : 2.5), e[1] - (who === 'panda' ? 0 : 3), who === 'panda' ? 4 : 2.6, who === 'panda' ? 5 : 2.6, who === 'panda' ? ink : '#ffffff'); }); two(s => O(s * 33, 17, 7, 5, 'rgba(255,90,110,.45)'));
  if (who === 'pig') { O(0, 17, 17, 12, '#f07f9d'); two(s => O(s * 6, 17, 3, 5, '#9c3f5c')); line([[-7, 35], [0, 38], [7, 35]]); } else if (who === 'chick') T([[-13, 12], [13, 12], [0, 27]], '#ff8a1f'); else if (who === 'frog') line([[-24, 14], [-12, 24], [0, 27], [12, 24], [24, 14]], 5); else { O(0, 13, 6, 4.5, who === 'rabbit' ? '#ff7f9d' : ink); line([[-10, 23], [-5, 27], [0, 23], [5, 27], [10, 23]]); if (who === 'cat') two(s => { line([[s * 28, 12], [s * 46, 8]], 3); line([[s * 28, 19], [s * 46, 21]], 3); }); }
}
function sheet() { // 4 x 4: the friends, and the back of a card
  const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = CELL * 4; k.height = CELL * 4; FRIENDS.forEach((f, i) => { g.save(); g.beginPath(); g.rect(i % 4 * CELL, Math.floor(i / 4) * CELL, CELL, CELL); g.clip(); face(g, (i % 4 + 0.5) * CELL, (Math.floor(i / 4) + 0.5) * CELL, f); g.restore(); });
  g.fillStyle = '#d8432f'; g.fillRect(0, 2 * CELL, CELL, CELL); g.strokeStyle = '#ffd98a'; g.lineWidth = 5; g.strokeRect(10, 2 * CELL + 10, CELL - 20, CELL - 20); g.fillStyle = '#ffd98a'; const y = 2.5 * CELL + 8, x = CELL / 2; for (const [a, b, r, q] of [[0, 10, 19, 15], [-24, -10, 9, 11], [24, -10, 9, 11], [-9, -25, 9, 11], [9, -25, 9, 11]]) { g.beginPath(); g.ellipse(x + a, y + b, r, q, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function create(St, env) {
  const h = St.heap(); h.tube(0, -0.5, 0, 5.35, 5.35, 0.42, 44, '#b9773f').tube(0, -0.08, 0, 5.2, 5.2, 0.06, 44, '#2f9c86').tube(0, -0.015, 0, 4.92, 4.92, 0.012, 44, '#48b89f').tube(0, -2.4, 0, 1.1, 0.7, 1.95, 16, '#8a5630'); h.tube(0, -2.9, 0, 17, 17, 0.5, 40, '#8fcf6b');
  for (let k = 0; k < 14; k++) { const a = k * 0.449 + 0.2, r = 9 + k % 3 * 1.7, x = Math.cos(a) * r, z = Math.sin(a) * r, c = ['#ff9fb8', '#ffe07a', '#ffffff', '#c7a4ff'][k % 4]; for (const [u, v] of [[0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]]) h.ball(x + u, -2.3, z + v, 0.17, c, 6, 0.6); h.ball(x, -2.24, z, 0.15, '#ffb52e', 6, 0.7); }
  for (const x of [-4.1, -1.4, 1.4, 4.1]) h.tube(x, -0.55, -4.85, 0.78, 0.78, 0.53, 18, '#e8b36a'); St.clay(h, { cast: false, sharp: 0.85 }); St.put('tree_round', [[-10.5, -2.4, -8.5, 1, 0.95], [10.8, -2.4, -8, 3, 1]], { lo: true }); St.put('bush', [[-6, -2.4, -10, 0, 0.9], [5.4, -2.4, -10.4, 2, 1], [-11, -2.4, 0, 1, 0.8], [11.2, -2.4, 0.6, 4, 0.8]], { lo: true });
  const b = St.heap(); b.box(0, -0.055, 0, 1.46, 0.11, 1.46, '#fff6e2').quad([-0.73, -0.055, -0.73], [0.73, -0.055, -0.73], [0.73, -0.055, 0.73], [-0.73, -0.055, 0.73], '#fff6e2'); const body = turnable(flockOf(St, b, 24)), map = sheet(), mat = new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false });
  function flockOf(St, heap, n) { const one = St.clay(heap, { to: null, cast: false, sharp: 0.3 }), m = new THREE.InstancedMesh(one.geometry, one.material, n); return m; }
  function turnable(m) { let k = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); St.root.add(m); return { m, clear() { k = 0; }, add() { if (k < m.instanceMatrix.count) m.setMatrixAt(k++, M); }, done() { m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; } }; }
  const quad = (cell, up) => { const g = new THREE.PlaneGeometry(1.32, 1.32).rotateX(up ? -Math.PI / 2 : Math.PI / 2), uv = g.attributes.uv; g.translate(0, up ? 0.062 : -0.062, 0); for (let i = 0; i < uv.count; i++) uv.setXY(i, (cell % 4 + 0.02 + uv.getX(i) * 0.96) / 4, 1 - (Math.floor(cell / 4) + 0.02 + (up ? 1 - uv.getY(i) : uv.getY(i)) * 0.96) / 4); return g; };
  const faces = FRIENDS.map((_, k) => turnable(new THREE.InstancedMesh(quad(k, false), mat, 6))), back = turnable(new THREE.InstancedMesh(quad(8, true), mat, 24)), edge = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.72, 1.72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), N), col = new THREE.Color(), mood = moods(); edge.frustumCulled = false; St.root.add(edge);
  const turn = Array(N).fill(0), was = Array(N).fill(-1), own = Array(N).fill(-1), fly = [];
  const card = (kind, x, y, z, f, s, yaw = 0) => { place(M, x, y + Math.sin(f * Math.PI) * 0.75, z, 0, yaw, f * Math.PI, s); body.add(); if (f > 0.04) faces[kind].add(); if (f < 0.96) back.add(); };
  return {
    box: { x: 4.7, back: -6.1, front: 3.9, high: 2.5 }, tilt: 0.95, above: 1.9,
    pick(x, y, s, cam) { let best = null, d = 0.34; for (let c = 0; c < N; c++) { if (s.k[c] < 0) continue; V.set(CARD[c][0], 0.05, CARD[c][1]).project(cam); const e = Math.hypot((V.x - x) * Math.min(1, cam.aspect), (V.y - y) * Math.min(1, 1 / cam.aspect)); if (e < d) { d = e; best = c; } } return best; },
    draw(s, t, dt, act) {
      for (const m of [body, back, ...faces]) m.clear(); let e = 0;
      for (let c = 0; c < N; c++) {
        const by = holder(s, c), [x, z] = CARD[c]; if (s.k[c] !== was[c]) { if (was[c] >= 0) { const who = own[c]; fly.push({ kind: was[c], x, z, f: turn[c], t: 0, i: who }); } was[c] = s.k[c]; turn[c] = 0; own[c] = -1; } if (by >= 0) own[c] = by; if (s.k[c] < 0) continue;
        turn[c] += ((by >= 0 ? 1 : 0) - turn[c]) * (1 - Math.exp(-dt * 16)); if (turn[c] < 0.004) turn[c] = 0; const fall = Math.max(0, (s.w[c] - t) / FALL); card(s.k[c], x, 0.12 + fall * fall * 7, z, turn[c], 1, fall * 1.2);
        if (by >= 0) { M.makeTranslation(x, 0.02 + turn[c] * 0.02, z); edge.setMatrixAt(e, M); edge.setColorAt(e++, col.set(env.colours[by])); }
      }
      for (let j = fly.length - 1; j >= 0; j--) { const q = fly[j]; q.t += dt; q.f += (1 - q.f) * (1 - Math.exp(-dt * 20)); if (q.t > 0.85) { fly.splice(j, 1); continue; } const k = Math.min(1, Math.max(0, (q.t - 0.32) / 0.5)), a = act[q.i] || { x: q.x, z: q.z }; card(q.kind, q.x + (a.x - q.x) * k, 0.3 + Math.sin(k * Math.PI) * 1.6 + k * 0.8, q.z + (a.z - q.z) * k, q.f, 1.12 * (1 - k * 0.75), k * 3); }
      edge.count = e; edge.visible = e > 0; edge.instanceMatrix.needsUpdate = true; if (edge.instanceColor) edge.instanceColor.needsUpdate = true;
      act.forEach((a, i) => { a.s = 1.5; a.y = -0.02; a.vx = a.vz = 0; const o = s.o[i], c = o[1] >= 0 ? o[1] : o[0]; a.yaw = c >= 0 ? Math.atan2(CARD[c][0] - a.x, CARD[c][1] - a.z) * 0.55 : 0; if (o[1] >= 0) a.face = 'sad'; }); mood.draw(act, dt); for (const m of [body, back, ...faces]) m.done();
    },
    on(k, i, x, z) {
      const S = env.sound, me = i === env.mine;
      if (k === 'turn') { if (me) S.tone(620, { to: 880, len: 0.07, vol: 0.14, type: 'sine' }); env.wobble(i, -0.3); } else if (k === 'pair' || k === 'snatch') { own.forEach((v, c) => { if (Math.abs(CARD[c][0] - x) + Math.abs(CARD[c][1] - z) < 0.1) own[c] = i; }); for (const q of fly) if (q.t < 0.1 && (q.i < 0 || Math.abs(q.x - x) + Math.abs(q.z - z) < 0.1)) q.i = i; env.word(i, '+1'); if (me) S.gold(); else S.pop(3); env.puff(x, 0.5, z, '#ffd45e', me ? 14 : 7); mood.set(i, 'cheer', 0.9, 'happy'); if (k === 'snatch') { env.voice(i, 'ha'); S.whoosh(); } }
      else if (k === 'lost') { env.voice(i, 'oh'); env.wobble(i, -0.8); mood.set(i, 'sad', 0.9, 'sad'); if (me) { env.word(i, '!'); env.shake(); } } else if (k === 'wrong') { if (me) S.tone(300, { to: 210, len: 0.14, vol: 0.13, type: 'sine' }); } else if (k === 'deal') S.hiss({ f: 1500, to: 600, len: 0.25, vol: 0.12 });
    },
    stop() { for (const q of [body, back, ...faces]) { q.m.removeFromParent(); q.m.dispose(); if (q !== body) q.m.geometry.dispose(); } edge.removeFromParent(); edge.geometry.dispose(); edge.material.dispose(); edge.dispose(); map.dispose(); mat.dispose(); },
  };
}
