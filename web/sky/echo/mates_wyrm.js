// WOLKENTUIN, playing together: the storm dragon of a friend (58 Thunder Wyrm), as the others see it. The same dragon as his own (combat/spell_wyrm.js), fetched when the first
// friend calls it, real in the air above him: two red eyes, a turn over the field, then it dives, rams the ground and its body goes after it, at the bolt of mates_magic.js. One at a time: the last who called.
// Its glow goes in the ink that all friends share. Only a picture: nothing here touches a fight.
//   const D = createWyrms(w, ink)     D.event(F, e)     D.draw(dt, shown): between ink.start and ink.finish     D.drop(F)   D.hide()   D.dispose()
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { createWyrm } from '../combat/spell_wyrm.js';
import { SPELLS } from './rules/spells.js';
const { sin, cos, atan2, exp, min, max, floor } = Math, R = SPELLS[58], DIVE = R.dive / 60, HIT = R.strike / 60, LONGEST = HIT + .4, a = new Vector3(), b = new Vector3(), c = new Vector3();
const span = (t, p, q) => { const x = min(1, max(0, (t - p) / (q - p))); return x * x * (3 - 2 * x); };
export function createWyrms(w, ink) {
  let edge = 0, core = 0, k = 1, D = null, on = null, left = ''; const hit = new Vector3(); // the few things the dragon draws besides itself: eyes and whiskers
  const kit = { V: (...v) => new Vector3(...v), scene: w.scene, camera: w.camera, reduced: false, style(e, o, v) { edge = e; core = o; k = v; return kit; },
    board(n, p, wide, high) { if (n !== 'streak') return kit; c.setFromMatrixColumn(w.camera.matrixWorld, 0).multiplyScalar(high * .32); ink.stroke(a.copy(p).sub(c), b.copy(p).add(c), wide * 4, edge, k, 0); ink.stroke(a, b, wide * 1.6, core, k, 0); return kit; },
    ribbon(n, l, count, width) { for (let i = 0; i + 1 < count; i++) { const v = width(i / count) * 1.5; ink.stroke(l[i], l[i + 1], v, edge, k, 1); ink.stroke(l[i], l[i + 1], v * .4, core, k, 1); } return kit; } };
  const stop = () => { on = null; left = ''; D?.clear(); }, off = () => { if (on?.out && D.ready && D.k > .05) { on = null; left = 'flee'; D.aim(); } else stop(); }; // called off: up and away, never gone in the air
  function aim() { const f = on.foe; if (f) hit.set(f.x, f.y || 0, f.z); else hit.set(on.x + sin(on.h) * 3, on.y, on.z + cos(on.h) * 3); }
  function event(F, e, foe) {
    if (e.stage === 'wind' || e.stage === 'start') { if (!D) { D = createWyrm(kit); D.size = 2; D.thick = 1.25; D.long = 36; D.near = 1e4; } D.load(); if (e.stage === 'start') { left = ''; D.clear(); on = { F, t: R.wind / 60, x: e.x, y: e.y, z: e.z, h: 0, out: false, foe: null }; } }
    else if (on?.F === F && e.stage === 'pulse') on.foe ||= foe && Number.isFinite(foe.x) ? foe : null;
    else if (on?.F === F && e.stage === 'peak') { if (!on.out || !D.ready) return stop(); aim(); if (!on.dive) D.aim(); D.fall(1, hit); D.floor = hit.y - .05; left = 'sink'; on = null; }
    else if (on?.F === F && (e.stage === 'break' || e.stage === 'end')) off();
  }
  function draw(dt, shown) {
    if (left) { if (left === 'sink' ? D.sink(dt, 85) : D.flee(dt)) return stop(); D.step(dt); return; }
    if (!on) return; const t = on.t += dt; if (t > LONGEST || !on.F.fight || on.F.fight.over) return off(); if (t < 1.24) return; if (!shown(on.F)) return D.hide();
    // it comes out behind him, seen from you, and winds once from side to side over the field
    if (!on.out) on.h = atan2(on.x - w.camera.position.x, on.z - w.camera.position.z); const wind = span(t, 1.8, 2.75), h = on.h - 1.15 * sin(wind * 6.283), r = 6.5; /* never over your own head */ a.set(on.x + sin(h) * r, on.y + 8.6 - 1.4 * wind + .3 * sin(t * 3), on.z + cos(h) * r);
    if (on.out && t > DIVE) { if (!on.dive) { on.dive = true; D.aim(); } aim(); D.fall(min(1, (t - DIVE) / (HIT - DIVE)), hit); D.jaw = .6; D.hot = .9; D.step(dt); return; }
    if (!on.out) { on.out = true; D.begin(a, b.set(sin(h), 0, cos(h))); D.look.copy(b).negate(); } b.copy(D.at); D.go(a, 1 - exp(-10 * dt)); b.subVectors(D.at, b); const fast = b.length() / max(dt, .001); if (fast > .01) b.normalize();
    c.copy(w.camera.position).sub(D.at).normalize().lerp(b, .75 * min(1, fast / 9)); D.look.lerp(c.normalize(), 1 - exp(-9 * dt)).normalize();
    D.eyes = span(t, 1.28, 1.42); D.k = span(t, 1.42, 1.72); D.lit = span(t, 1.46, 1.7) * (.8 + .2 * sin(floor(t * 11) * 7)) + .8 * span(t, 2.7, 2.95); D.hot = .8 * span(t, 2.75, 2.95); D.jaw = .6 * span(t, 1.55, 1.72) * (1 - span(t, 2, 2.3)); D.step(dt);
  }
  return { event, draw, get on() { return on; }, get wyrm() { return D; }, drop(F) { if (on?.F === F) off(); }, hide: stop, dispose() { on = null; D?.dispose(); D = null; } };
}
