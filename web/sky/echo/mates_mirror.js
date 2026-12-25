// WOLKENTUIN, playing together: the reflection of a friend (55 Mirror Self), as the others see it. His page tells where it stands when it strikes, casts, jumps and is
// gone (mates_say.js, the spell events of 55); here a figure of cold light in his own shape walks from one place to the next (combat/spell_doubles.js: one thing to
// draw), and the mirror and the light of what it casts go in the ink that all friends share. Only a picture: nothing here touches a fight.
//   const M = createMirrors(w, ink)     M.event(F, e, foe)     M.draw(dt, shown, low): between ink.start and ink.finish     M.drop(F)   M.hide()   M.dispose()
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { createDoubles } from '../combat/spell_doubles.js';
const { sin, cos, atan2, exp, min, max, hypot, PI } = Math, TAU = PI * 2, EDGE = 0x8fc4ee, WHITE = 0xf6fbff, a = new Vector3(), b = new Vector3(), x = new Vector3();
export const LONGEST = 21; // seconds: so long after its beginning it is gone, also when nobody told us
export function createMirrors(w, ink) {
  const all = new Map();
  function drop(F) { const q = all.get(F); if (!q) return; q.D.dispose(); all.delete(F); }
  function event(F, e, foe) {
    let q = all.get(F); const s = e.stage; if (!q) { if (s !== 'start' && s !== 'pulse' && s !== 'peak') return; all.set(F, q = { D: null, kit: { you: F.c, scene: w.scene, low: true }, x: e.x, y: e.y, z: e.z, yaw: e.yaw, to: null, t: 0, open: 9, act: 9, cast: false, left: 0, gone: false, foe: null }); q.D = createDoubles(q.kit, 0); }
    if (s === 'wind') return; q.to = { x: e.x, y: e.y, z: e.z, yaw: e.yaw };
    if (s === 'start') { Object.assign(q, q.to, { t: 0, open: 0, gone: false }); } else if (s === 'land') Object.assign(q, q.to, { open: .5 }); else if (s === 'end') { q.gone = true; q.left = .5; } else if (s === 'pulse' || s === 'peak') { q.act = 0; q.cast = s === 'peak'; q.foe = foe && Number.isFinite(foe.x) ? foe : null; }
  }
  function draw(dt, shown, low) {
    for (const [F, q] of all) {
      q.t += dt; q.open += dt; q.act += dt; if (q.gone && (q.left -= dt) <= 0 || q.t > LONGEST || !F.fight || F.fight.over && !q.gone) { drop(F); continue; }
      q.kit.you = F.c; if (!shown(F) || !F.c?.away) { q.D.step(dt); continue; }
      const k = 1 - exp(-7 * dt), o = q.to; q.x += (o.x - q.x) * k; q.y += (o.y - q.y) * k; q.z += (o.z - q.z) * k; q.yaw += atan2(sin(o.yaw - q.yaw), cos(o.yaw - q.yaw)) * k;
      const r = F.c.root, p = r.position, far = min(1, max(0, hypot(w.camera.position.x - q.x, w.camera.position.z - q.z) - 1.2)), s = q.gone ? q.left / .5 : min(1, q.open / .35) * far;
      q.D.beside(q.x - p.x, q.y - p.y, q.z - p.z, EDGE, 1.15 * s, q.yaw - r.rotation.y || 1e-6); q.D.step(dt); const at = { x: q.x, y: q.y, z: q.z };
      if (q.open < .7) { x.setFromMatrixColumn(w.camera.matrixWorld, 0).setY(0).normalize(); const u = q.open / .7, n = low ? 12 : 20, on = (i, g, v) => v.set(q.x, q.y + 1.15 + sin(i / n * TAU) * 1.1 * g - 1.4 * u * u, q.z).addScaledVector(x, cos(i / n * TAU) * .65 * g); for (let i = 0; i < n; i++) { on(i, 1 + u * .5, a); on(i + .75 - u * .4, 1 + u * .5, b); ink.stroke(a, b, .09 * (1 - u) + .015, i % 3 ? EDGE : WHITE, 1 - u, 1); } } // the oval, that comes apart
      if (q.gone) for (let i = 0; i < (low ? 6 : 10); i++) { const u = 1 - q.left / .5, h = i * 2.4; a.set(q.x + sin(h) * (.2 + u), q.y + .3 + i % 5 * .35 - u * .5, q.z + cos(h) * (.2 + u)); b.copy(a); b.y += .16; ink.stroke(a, b, .1 * (1 - u), i % 2 ? EDGE : WHITE, 1 - u, .3); }
      if (q.act < .34 && q.foe) { const u = q.act / .34, f = q.foe; b.set(f.x, f.y + .6 + (f.lift || 0), f.z); a.set(q.x, q.y + 1.1, q.z); if (q.cast) { x.lerpVectors(a, b, min(1, u * 1.3)); a.lerpVectors(a, b, max(0, u * 1.3 - .35)); ink.stroke(a, x, .2, EDGE, .85, 1); ink.stroke(a, x, .07, WHITE, 1, 1); if (u < .5) ink.loop(at, .07, .4 + u, .1, WHITE, 1 - u * 2); } else { const g = q.yaw - .9 + 1.8 * u; for (let i = 0; i < 4; i++) { const v = g - i * .22; a.set(q.x + sin(v) * 1.05, q.y + 1.15 - i * .05, q.z + cos(v) * 1.05); b.set(q.x + sin(v + .22) * 1.05, q.y + 1.15, q.z + cos(v + .22) * 1.05); ink.stroke(a, b, .13 * (1 - i / 4), i ? EDGE : WHITE, .9 * (1 - u), 1); } } }
    }
  }
  return { event, draw, drop, all, hide() { for (const q of all.values()) q.D.clear(); }, dispose() { for (const F of [...all.keys()]) drop(F); } };
}
