// WOLKENTUIN, playing together: the golden figure of a friend (61 Summon Enlightenment), as the others see it. The same figure as his own (combat/palm_figure.js), fetched when the first friend
// calls it, really there behind him, twelve metres high: its arms open, one heavy palm comes down, then the palms of light. It is his moment and not yours: no other sky, no dark, no cloud, and your lens
// stays yours. One at a time: the last who called. The figure is always gold; the circles on the ground are in his own colour. Only a picture: nothing here touches a fight.
//   const D = createPalms(w, ink)     D.event(F, e)     D.draw(dt, shown, col): between ink.start and ink.finish; col(F): his colour     D.drop(F)   D.hide()   D.dispose()
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { createFigure, turnWheel, pressPalm } from '../combat/palm_figure.js';
import { short, state, palms, PALMS, landsAt } from '../combat/palms_when.js';
import { SPELLS } from './rules/spells.js';
const { sin, cos, min, max, hypot, atan2 } = Math, R = SPELLS[61], B = short(R), W = R.wind / 60, TALL = 12, BACK = 8.5, PALE = 0xffe9b0, c = new Vector3();
export function createPalms(w, ink) {
  const kit = { scene: w.scene, camera: w.camera, low: true }; let G = null, on = null;
  const stop = () => { on = null; G?.hide(); };
  function event(F, e) {
    if (e.stage === 'wind' || e.stage === 'start') { G ||= createFigure(kit); G.load(); if (e.stage === 'start') { G.near = 1e4; on = { F, t: W, me: { x: e.x, y: e.y, z: e.z }, yaw: e.yaw || 0, foe: null, reach: R.blast[max(0, min(3, (e.rank || 1) - 1))] }; } return; }
    if (on?.F !== F) return; if (e.stage === 'break') return stop();
    if (e.stage === 'peak') on.t = max(on.t, B.first); if (e.stage === 'pulse' || e.stage === 'peak' || e.stage === 'land') { on.foe = { x: e.x, y: e.y, z: e.z }; if (hypot(e.x - on.me.x, e.z - on.me.z) > .5 && on.t < B.first) on.yaw = atan2(e.x - on.me.x, e.z - on.me.z); }
  }
  function draw(dt, shown, col = () => PALE) {
    if (!on) return; const t = on.t += dt, o = on; if (t > B.end || !o.F.fight || o.F.fight.over && t < B.first) return stop(); if (!shown(o.F)) return G.hide();
    const s = state(t, B), hue = col(o.F) ?? PALE; G.show({ x: o.me.x - sin(o.yaw) * BACK, y: o.me.y - .4, z: o.me.z - cos(o.yaw) * BACK, yaw: o.yaw, size: TALL, plain: true, k: s.k, lit: s.lit, sky: 0, glow: s.k * s.lit, time: t }); turnWheel(G, s, t, B, o.yaw);
    const ring = s.sky * (1 - s.gone); if (ring > .02) { ink.loop(c.set(o.me.x, o.me.y, o.me.z), .07, 1.5, .10, hue, .7 * ring, t * .4); ink.loop(c, .08, 1.05, .05, PALE, .7 * ring, -t * .4); }
    if (o.foe) { const f = o.foe, r = o.reach; if (s.first?.k > .02) pressPalm(G, c.set(f.x, f.y + .1, f.z), o.yaw, r * 3.2, .16, s.first.y * 16, true, s.first.k);
      for (let i = 0; i < PALMS; i += 2) { const q = palms[i], h = t - landsAt(B, i); if (h < -B.fall || h > B.gone) continue; pressPalm(G, c.set(f.x + q.x * r, f.y + .08, f.z + q.z * r), o.yaw + q.turn, r * 1.7 * q.size, q.lean, h < 0 ? (-h / B.fall) ** 1.7 * 12 : 0, false, (h < 0 ? min(1, (h + B.fall) / (B.fall * .3)) : 1 - h / B.gone) * .7, 0); }
      if (s.hit >= 0) { const u = min(1, s.hit / .5), k = 1 - s.gone; c.set(f.x, f.y, f.z); ink.loop(c, .06, r * (.4 + .8 * u), .5 * (1 - u) + .06, hue, .8 * k); if (s.all > .02) ink.loop(c, .08, r * (1 + .3 * s.all), .3, PALE, .8 * s.all); } }
    G.done();
  }
  return { event, draw, get on() { return on; }, get figure() { return G; }, drop(F) { if (on?.F === F) stop(); }, hide: stop, dispose() { on = null; G?.dispose(); G = null; } };
}
