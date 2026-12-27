// SMALL GAMES: BELL SKIP. You stand at the end of a jetty; ripples of light come over the water on a beat, and you hop over each one as it reaches your feet.
// Everything you need to see: the next ripple is gold, the one behind it pale, the third only comes when the first has gone by. The camera never moves.
import { createMoment } from './kit.js';
import { createStage, bring, THREE } from './stage.js';
import { start, step, hop, shown, HOP, SPEED, rival } from './rules/bell.js';
import { rng } from '../rules/rand.js';

export const need = ['lily', 'lantern_float', 'pagoda', 'moongate', 'deck'];
export function createRipple(v, root, { X, say, notes }) {
  const St = createStage(X), S = St.root, camera = new THREE.PerspectiveCamera(50, 1, 0.2, 700), R = rng(9 + v), you = St.you, some = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  St.water(-0.16); St.put('deck', [[0, 0, 1.55, 0, [0.8, 1, 1]]]);
  St.put('lantern_float', [-1, 1].flatMap(s => some(8, i => [s * (4.6 + i * 0.35 + R() * 0.8), 0.25, -2 - i * 6.2, R() * 6, 1.7])), { lo: true }); // two rows of floating lanterns: the lane
  St.put('lily', some(22, i => { const s = i % 2 ? 1 : -1; return [s * (6.6 + R() * 13), -0.13, -1 - i * 2.2 - R() * 2, R() * 6, 0.45 + R() * 0.5]; }), { lo: true });
  const isle = some(7, i => { const s = i % 2 ? 1 : -1; return [s * (17 + R() * 10 + i * 2), -14 - i * 9, 1 + R()]; }); St.put('rock_a', isle.map(([x, z, k]) => [x, -0.7, z, R() * 6, 2.6 * k]), { lo: true }); St.put(v ? 'tree_round' : 'tree_maple', isle.map(([x, z, k]) => [x, 1.1 * k, z, R() * 6, 1.5 * k])); St.put('reeds', isle.flatMap(([x, z]) => some(3, () => [x + (R() - 0.5) * 9, -0.2, z + 3 + R() * 3, R() * 6, 1.6])));
  St.put('moongate', [[0, -0.6, -52, 0, 1.75]], { lo: true }); St.put('pagoda', [[-30, -1, -92, 0.4, 1.5], [38, -1, -120, 0.2, 1.2]], { lo: true });
  // a ripple: a soft long wave with a lit crest. Which one is next is in the colour and in the size
  const wave = (crest, body, glow) => { const h = St.heap(), n = 22, W = 3.9, L = [[0.5, -0.2, 0], [0.36, 0.02, 0.1], [0.2, 0.26, 0.35], [0.1, 0.4, 0.95], [-0.02, 0.46, 1], [-0.16, 0.4, 0.75], [-0.42, 0.18, 0.2], [-0.95, -0.2, 0]], a = new THREE.Color(body), b = new THREE.Color(crest), c = k => '#' + a.clone().lerp(b, k).getHexString(), p = (i, j) => { const u = i / n * 2 - 1, e = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6)); return [u * W, L[j][1] < 0 ? -0.2 : L[j][1] * e - 0.2 * (1 - e), L[j][0] - u * u * 0.9]; }; for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < n; i++) h.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), c((L[j][2] + L[j + 1][2]) / 2)); return St.clay(h, { glow, sharp: -0.2, cast: false }); };
  const near = wave('#fff3c4', '#f2a62e', 0.55), next = wave('#f4ffff', '#4fb4bd', 0.3);
  const spot = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.76, 28), new THREE.MeshBasicMaterial({ color: '#fffaea', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })), shade = new THREE.Mesh(new THREE.CircleGeometry(0.46, 16), new THREE.MeshBasicMaterial({ color: '#10272e', transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false })); spot.rotation.x = shade.rotation.x = -Math.PI / 2; spot.position.y = 0.03; shade.position.y = 0.035; S.add(spot, shade);
  const D = 14, drops = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#eaffff', size: 0.17, transparent: true, depthWrite: false, toneMapped: false })), dp = new Float32Array(D * 3), dv = new Float32Array(D * 3); drops.geometry.setAttribute('position', new THREE.BufferAttribute(dp, 3)); drops.frustumCulled = false; drops.visible = false; S.add(drops); let wet = 9;
  const tag = document.createElement('div'); tag.className = 'gm-verdict'; root.append(tag); const P = new THREE.Vector3(); let g = null, r = null, T = -3, over = false, pop = 0; const mo = createMoment();
  const word = v => { tag.textContent = say(v === 'late' ? 'late_' : v); tag.style.color = { fine: '#ffe08a', good: '#eafff2' }[v] || '#ffc7b0'; tag.classList.remove('is-on'); void tag.offsetWidth; tag.classList.add('is-on'); };
  const splash = () => { wet = 0; drops.visible = true; for (let i = 0; i < D; i++) { dp[i * 3] = (Math.random() - 0.5) * 0.8; dp[i * 3 + 1] = 0.1; dp[i * 3 + 2] = (Math.random() - 0.5) * 0.5; dv[i * 3] = (Math.random() - 0.5) * 2.4; dv[i * 3 + 1] = 2 + Math.random() * 2; dv[i * 3 + 2] = Math.random() * 1.6; } };
  const jump = when => { if (!g || over || T < 0) return; const i = g.i, v = hop(g, mo.now(when)); if (!v) return; word(v); if (v === 'fine' || v === 'good') { notes.note(i % 4 + (g.row > 8 ? 4 : 0) + (v === 'fine' ? 1 : 0), 0.24, 0.6); X.input?.tick?.(8); pop = v === 'fine' ? 1 : 0.5; } else { splash(); notes.low(0.15); } };
  const down = e => { if (e.target.closest?.('button, .gm-end, .gm-ask')) return; e.preventDefault(); jump(e.timeStamp || undefined); }, key = e => { if (e.repeat || !['Space', 'ArrowUp', 'KeyW', 'KeyE', 'Enter'].includes(e.code) || document.activeElement?.closest?.('.gm button') && e.code === 'Enter') return; e.preventDefault(); jump(); }; root.addEventListener('pointerdown', down); window.addEventListener('keydown', key);
  return {
    stage: St, camera, get state() { return g; }, jump, get at() { return T; }, get now() { return mo.now(); },
    begin(q) { r = q; g = start(q.seed); over = false; T = -3; wet = 9; drops.visible = false; },
    frame(dt, t) {
      if (!g) return; T = t; mo.see(t); const was = g.i, w = step(g, t); if (w) { word(w); splash(); notes.low(0.12); } void was;
      const tall = camera.aspect < 0.8; camera.fov = tall ? 60 : 44; camera.position.set(0, tall ? 4.5 : 3.7, tall ? 6.6 : 6.2); camera.lookAt(0, tall ? 0.2 : 0.5, tall ? -5.5 : -5); camera.updateProjectionMatrix();
      const l = t < -0.01 ? [] : shown(g), put = (m, i, big) => { m.visible = i != null; if (i == null) return; const z = -(g.at[i] - t) * SPEED, k = Math.min(1, Math.max(0.05, (46 + z) / 12)); m.position.set(0, 0.02, z); m.scale.set(1, Math.max(0.02, big * k * (z > 0 ? 1 - z / 1.7 : 1)), big); }; put(near, l[0], 1.15); put(next, l[1], 0.72);
      const u = (t - g.hop) / HOP, y = u >= 0 && u < 1 ? 4 * u * (1 - u) * 1.05 : 0, sq = u >= 1 && u < 1.4 ? 1 - 0.18 * Math.sin((u - 1) / 0.4 * Math.PI) : 1; you.y = y; you.s = 0.94 + 0.06 * sq; you.anim = u >= 0 && u < 1 ? 'cheer' : 'idle'; shade.scale.setScalar(1 - y * 0.35); pop = Math.max(0, pop - dt * 3); const due = g.at[g.i] - t; spot.scale.setScalar(1 + pop * 0.35 + (due > 0 && due < 0.5 ? due * 1.6 : 0)); spot.material.color.set(due < 0.5 ? '#ffd45e' : '#fffaea'); // the ring closes round your feet: now
      if (wet < 1) { wet += dt; for (let i = 0; i < D; i++) { dv[i * 3 + 1] -= 9 * dt; for (let k = 0; k < 3; k++) dp[i * 3 + k] += dv[i * 3 + k] * dt; } drops.geometry.attributes.position.needsUpdate = true; if (wet >= 0.8) drops.visible = false; }
      P.set(0, 0, 0.9).project(camera); tag.style.left = (P.x * 0.5 + 0.5) * 100 + '%'; tag.style.top = (0.5 - P.y * 0.5) * 100 + '%'; if (g.over && !over) { over = true; notes.win(); r.done({ p: g.points, row: g.long }); }
    },
    word() {}, text() { return g ? `${g.points} · ${g.row} ${say('row')}` : ''; }, rival: () => rival(r.seed),
    stop() { root.removeEventListener('pointerdown', down); window.removeEventListener('keydown', key); tag.remove(); St.stop(); },
  };
}
