// WOLKENTUIN, playing together: the hound of a friend (57 Hound of the Deep), as the others see it: the same beast (combat/hound_body.js, one shape for everybody), a simple
// sign on the floor, its beam and the line it burns, in the ink that all friends share. No darkness and no lens: those are for who called it.
//   const G = createHounds(w, ink)     G.event(F, e, foes)     G.draw(dt, shown, low): between ink.start and ink.finish     G.drop(F)   G.hide()   G.dispose()
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { createHound, TIMES as N } from '../combat/hound_body.js';
const { sin, cos, atan2, abs, exp, min, max, hypot, PI } = Math, TAU = PI * 2, LAVA = 0xff5a12, HOT = 0xffd27a, WHITE = 0xfff6e0, DARK = 0x1a0a0c, a = new Vector3(), b = new Vector3(), c = new Vector3(), turn = x => atan2(sin(x), cos(x)), part = (n, p, q) => { const x = min(1, max(0, (n - p) / (q - p))); return x * x * (3 - 2 * x); };
const WAIT = 4; // seconds: his phone or the line may lag, the beast holds its breath until he tells that the beam begins
export function createHounds(w, ink) {
  const all = new Map();
  function drop(F) { const q = all.get(F); if (!q) return; q.H.dispose(); all.delete(F); }
  function event(F, e, foes = []) {
    let q = all.get(F); const s = e.stage; if (s === 'wind') return;
    if (s === 'start') { if (!q) all.set(F, q = { H: createHound(w.scene) }); const big = foes.some(f => f?.boss && f.life > 0) ? 1.5 : 1; Object.assign(q, { n: 8, wait: 0, t: 0, x: e.x, y: e.y, z: e.z, yaw: e.yaw, big, aim: 0, lo: e.yaw, sweep: 0, far: 6, fire: false, scar: [] }); return; }
    if (!q) return; if (s === 'pulse') q.yaw = e.yaw; if (s !== 'peak') return;
    q.n = max(q.n, N.beam - 2); q.fire = true; q.lo = e.yaw; q.sweep = .6; const hit = foes.filter((f, i) => f && (e.targets >> i) & 1 && Number.isFinite(f.x)); let far = 0; // he tells where it begins; how far it goes follows from whom it finds
    for (const f of hit) { const o = turn(atan2(f.x - q.x, f.z - q.z) - q.lo), to = o + (o < 0 ? -.3 : .3); if (abs(to) > abs(q.sweep) || q.sweep * to < 0) q.sweep = to; far += hypot(f.x - q.x, f.z - q.z); } if (hit.length) q.far = far / hit.length;
  }
  function draw(dt, shown, low) {
    for (const [F, q] of all) {
      q.n += dt * 60; q.t += dt; if (!q.fire && q.n > N.beam - 3 && (q.wait = (q.wait || 0) + dt) < WAIT) q.n = N.beam - 3; const n = q.n, g = q.big; if (n > N.gone + 100) { drop(F); continue; } if (!shown(F)) { q.H.hide(); continue; }
      const u = min(1, max(0, (n - N.beam) / (N.over - N.beam))), yaw = q.lo + q.sweep * u; q.aim += ((q.fire && n > N.beam - 4 && n < N.over + 6 ? turn(yaw - q.yaw) : 0) - q.aim) * (1 - exp(-dt * 12)); q.H.pose(n, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, big: g, aim: q.aim, dip: .1, time: q.t });
      const open = part(n, 42, 62) * (1 - part(n, N.sink + 10, N.gone)), r = 2.6 * g * open, spin = q.yaw + q.t * .22, at = i => [sin(spin + i / 5 * TAU), cos(spin + i / 5 * TAU)];
      if (open > .02) for (const [k, wide, col, o] of low ? [[1, .16, LAVA, .9]] : [[.98, .5, DARK, .7], [1, .16, LAVA, .9], [.55, .1, HOT, .7]]) for (let i = 0; i < 5; i++) { const [x, z] = at(i), [X, Z] = at(i + 1); ink.stroke(a.set(q.x + x * r * k, q.y + .08, q.z + z * r * k), b.set(q.x + X * r * k, q.y + .08, q.z + Z * r * k), wide * g, col, o); }
      if (n > N.crack && n < N.gone) ink.loop({ x: q.x, y: q.y, z: q.z }, .1, 1.7 * g * open, .5, LAVA, .7 * open, q.t);
      for (const [t, k] of [[N.paw, 3], [N.up, 4.6]]) { const v = (n - t) / 26; if (v > 0 && v < 1) ink.loop({ x: q.x, y: q.y, z: q.z }, .12, k * g * (1 - (1 - v) ** 2), .4, HOT, .8 * (1 - v)); }
      if (n > N.up && n < N.sink && dt) for (let i = 0; i < (low ? 3 : 6); i++) { const h = i * 2.4 + q.t * .5, v = (q.t * .9 + i * .37) % 1; a.set(q.x + sin(h) * 1.8 * g, q.y + v * 2.2 * g, q.z + cos(h) * 1.8 * g); b.copy(a); b.y += .3; ink.stroke(a, b, .09 * (1 - v) * g, i % 2 ? LAVA : HOT, 1 - v, .3); }
      const fire = q.fire ? part(n, N.beam - 1, N.beam + 3) * (1 - part(n, N.over - 1, N.over + 6)) : 0;
      if (fire > .02) {
        if (q.H.ready) q.H.mouth(a); else a.set(q.x, q.y + 2.2 * g, q.z); b.set(q.x + sin(yaw) * q.far, q.y + (g > 1 ? 1.2 : .15), q.z + cos(yaw) * q.far); const f = fire * (1 + .1 * sin(n * 2.9));
        for (const [wide, col, o] of [[1.5, LAVA, .55], [.85, HOT, .8], [.42, WHITE, 1]]) ink.stroke(a, b, wide * g * f, col, o * fire, 1.25); const l = q.scar.at(-1); if (!l || hypot(l.x - b.x, l.z - b.z) > .5) q.scar.push({ x: b.x, z: b.z, t: 0 });
      }
      for (let i = 0; i < q.scar.length; i++) { const p = q.scar[i], o = q.scar[i + 1]; p.t += dt; const k = 1 - part(p.t, 1.1, 2); if (o && k > 0) ink.stroke(a.set(p.x, q.y + .09, p.z), c.set(o.x, q.y + .09, o.z), .34 * g, LAVA, .9 * k); }
    }
  }
  return { event, draw, drop, all, hide() { for (const q of all.values()) q.H.hide(); }, dispose() { for (const F of [...all.keys()]) drop(F); } };
}
