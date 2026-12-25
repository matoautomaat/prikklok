// SMALL GAMES: SKY POST. You hang under a balloon above the lake; the mark on the water shows where a letter would land. Tap when it lies in the lit ring.
import { createStage, THREE } from './stage.js';
import { createTag, createSparks, createHands, createMoment, ring, some, soft } from './kit.js';
import { start, step, drop, aim, spot, rival, wind, V, FALL, COUNT, AHEAD } from './rules/post.js';
import { rng } from '../rules/rand.js';

export const need = ['fair_balloon', 'lily', 'lantern_stone', 'pagoda', 'moongate'];
const TREE = ['tree_round', 'tree_maple', 'bamboo'], HIGH = 2.6;
export function createPost(v, root, { X, say, notes }) {
  const St = createStage(X), S = St.root, you = St.you, camera = new THREE.PerspectiveCamera(55, 1, 0.3, 700), R = rng(31 + v), long = COUNT * 17 + 60, tag = createTag(root, camera, say), fizz = createSparks(S);
  St.water(-0.5, -260, 260, -long - 320, 160); const isles = some(20, i => { const s = i % 2 ? 1 : -1; return [s * (11 + R() * 15), -6 - i * long / 19, 0.8 + R() * 0.9]; });
  St.put('rock_a', isles.map(([x, z, k]) => [x, -1.3, z, R() * 6, 2.9 * k]), { lo: true }); St.put(TREE[v % 3], isles.map(([x, z, k]) => [x, 0.9 * k, z, R() * 6, 1.5 * k]), { lo: true }); St.put('lily', some(46, i => [(R() - 0.5) * 34, -0.45, -i * long / 46, R() * 6, 0.45 + R() * 0.6]), { lo: true }); St.put('pagoda', [[-34, -1, -70, 0.3, 1.4], [40, -1, -170, 0.2, 1.7], [-30, -1, -long - 30, 0, 1.9]], { lo: true });
  const rafts = St.put('raft', some(COUNT, () => [0, -99, 0]), { lo: true }), lamps = St.put('lantern_stone', some(COUNT, () => [0, -99, 0]), { lo: true });
  const rings = some(3, i => { const m = ring(1.35, 1.85, i ? '#dff3f0' : '#ffd45e', i ? 0.55 : 1); S.add(m); return m; }), mark = ring(0.0, 0.3, '#ffffff', 1), halo = ring(0.62, 0.8, '#ffffff', 0.9); S.add(mark, halo); mark.material.depthTest = halo.material.depthTest = false; mark.renderOrder = halo.renderOrder = 6;
  const bag = new THREE.Group(); S.add(bag); if (St.has('fair_balloon')) St.put('fair_balloon', [[0, 2.2, 0, 0.2, 0.78]], { to: bag }); else { const h = St.heap(); for (let k = 0; k < 8; k++) h.tube(0, 3.4 + k * 0.01, 0, 0.01, 0.01, 0.01, 3, '#d65a48'); h.ball(0, 4.5, 0, 1.25, '#d65a48', 16, 1.1).tube(0, 3.1, 0, 0.34, 0.5, 0.3, 12, '#ffe7ad'); for (const q of [-0.45, 0.45]) h.tube(q, 0.7, 0, 0.025, 0.025, 2.6, 5, '#8a6242'); h.tube(0, 0.1, 0, 0.55, 0.7, 0.6, 12, '#a8774b').tube(0, 0.62, 0, 0.74, 0.74, 0.1, 12, '#e7c07a'); St.clay(h, { line: 1, to: bag, glow: 0.12 }); }
  const letters = some(3, () => { const h = St.heap(); h.box(0, 0, 0, 0.9, 0.07, 0.6, '#fff8e6').tri([-0.45, 0.08, -0.3], [0, 0.08, 0.06], [0.45, 0.08, -0.3], '#e8d5ae').box(0, 0.08, 0.02, 0.16, 0.04, 0.16, '#d2452f'); const m = St.clay(h, { glow: 0.35, line: 1 }); m.visible = false; return { m, t: 9 }; });
  let g = null, r = null, T = 0, over = false, side = 0, n = 0; const mo = createMoment(), X_ = (i, t) => { void t; return g.rings[i].side; };
  const tap = () => { if (!g || over || T < 0) return; const q = drop(g, mo.now()); if (!q) return; const l = letters[n++ % 3], ok = q.v === 'fine' || q.v === 'good'; Object.assign(l, { t: 0, i: q.i, ok, x: ok ? X_(q.i) : side, s: q.s, from: [side, HIGH - 0.6, -V * T], v: q.v }); l.m.visible = true; tag.say(q.v, side, HIGH - 1.4, -V * T - 1, ok ? (q.v === 'fine' ? 1 : 0) : -1); if (ok) { notes.note(n % 5 + (g.row > 8 ? 4 : 0), 0.22, 0.6); X.input?.tick?.(8); } else notes.low(0.13); };
  const hands = createHands(root, { down: tap, key: (c, on, rep) => ['Space', 'Enter', 'ArrowDown', 'KeyE'].includes(c) && (on && !rep && tap(), true) });
  return {
    stage: St, camera, get state() { return g; }, get at() { return T; },
    begin(q) { r = q; g = start(q.seed, v); over = false; side = 0; for (const l of letters) { l.m.visible = false; l.t = 9; } },
    frame(dt, t) {
      if (!g) return; T = t; mo.see(t); const now = Math.max(0, t), z = -V * now, i = Math.min(g.i, g.rings.length - 1), miss = t > 0 ? step(g, t) : null; if (miss) { tag.say('miss', side, HIGH - 1.4, z - 2, -1); notes.low(0.1); }
      const want = g.rings[i].side; side += (want - side) * (1 - Math.exp(-dt * 2.2)); const sway = Math.sin(t * 1.7) * 0.07; bag.position.set(side, HIGH - 0.2 + sway, z); bag.rotation.z = -wind(g, now) * 0.05; bag.rotation.x = wind(g, now) * 0.04; const lift = St.has('fair_balloon') ? 0.02 : 0.2; Object.assign(you, { x: side, y: HIGH - 0.2 + sway + lift, z, yaw: Math.PI, anim: over ? 'cheer' : 'idle', s: 0.85 });
      for (let k = 0; k < g.rings.length; k++) { if (g.rings[k].s < now * V - 14 || g.rings[k].s > now * V + 120) continue; const s = -spot(g, k, now), x = g.rings[k].side, y = -0.05 + 0.05 * Math.sin(t * 1.6 + k); St.move(rafts, k, x, y, s, k, 1.35); St.move(lamps, k, x + 1.5, y, s - 1.4, 0, 0.8); }
      rings.forEach((m, k) => { const q = g.i + k; m.visible = q < g.rings.length; if (m.visible) { m.position.set(g.rings[q].side, 0.16 + 0.05 * Math.sin(t * 1.6 + q), -spot(g, q, now)); m.scale.setScalar(k ? 1 : 1 + 0.05 * Math.sin(t * 5)); } });
      const a = -(aim(g, now)), on = !over && g.i < g.rings.length && Math.abs(-a - spot(g, g.i, now)) < 0.85; for (const m of [mark, halo]) { m.visible = !over; m.position.set(side, 0.2, a); m.material.color.set(on ? '#7dff9a' : '#ffffff'); } halo.scale.setScalar(on ? 1.25 : 1);
      for (const l of letters) { if (!l.m.visible) continue; l.t += dt; const k = Math.min(1, l.t / FALL), e = l.ok ? -spot(g, l.i, now) : -l.s, x = l.from[0] + (l.x - l.from[0]) * k, y = l.from[1] + (0.2 - l.from[1]) * k * k; l.m.position.set(x, l.ok ? y : k >= 1 ? -0.4 : y, l.from[2] + (e - l.from[2]) * soft(k)); l.m.rotation.set(0, l.t < FALL ? l.t * 5 : 4, k < 1 ? Math.sin(l.t * 9) * 0.4 : 0); if (l.t - dt < FALL && l.t >= FALL) fizz.at(l.x, 0.3, e, l.ok ? '#ffe08a' : '#d8f6ff'); if (l.t > 3) l.m.visible = false; }
      fizz.update(dt); const tall = camera.aspect < 0.8; camera.fov = tall ? 60 : 46; camera.position.set(side * 0.5, tall ? 14 : 11.5, z + (tall ? 5.4 : 5)); camera.lookAt(side * 0.6, 0, z - AHEAD - (tall ? 3.4 : 3)); camera.updateProjectionMatrix(); St.focus.x = side; St.focus.z = z - 5; if (g.over && !over) { over = true; notes.win(); r.done({ p: g.points, row: g.long }); }
    },
    word() {}, text() { return g ? `${g.points} · ${Math.min(g.i, COUNT)}/${COUNT}` : ''; }, rival: () => rival(r.seed), stop() { hands.stop(); tag.stop(); fizz.stop(); St.stop(); },
  };
}
