// The picture of a dodge: where you stood, that it was exact, that you may strike back, and the blow that does it.
// Short strokes of ink, no slow motion and no veil over the animal: its next blow must stay readable.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';

const { sin, cos, PI, min, max, random } = Math;
const LIMBS = [['hips', 'chest', .3], ['chest', 'head', .17], ['hips', 'shin_l', .15], ['shin_l', 'foot_l', .1], ['hips', 'shin_r', .15], ['shin_r', 'foot_r', .1],
  ['chest', 'forearm_l', .1], ['forearm_l', 'hand_l', .075], ['chest', 'forearm_r', .1], ['forearm_r', 'hand_r', .075]];
const FEW = 6; // on a slow phone or with little movement: body and legs
const PALE = 0xd8f6ff, BLUE = 0x3aa9e8, DEEP = 0x1f5f9e, GOLD = 0xffd15c, WARM = 0xfff3cf, DUST = 0xe6d2ab;
export const LASTS = { trace: .3, clear: .26, answer: .24 };
const V = () => new T.Vector3();

export function createDodge({ ink, you, floor }) {
  const a = V(), b = V(), c = V(), d = V(), head = V();
  const figure = { at: LIMBS.map(() => [V(), V()]), top: V(), foot: { x: 0, y: 0, z: 0 }, yaw: 0, seen: false };
  const trace = { left: 0, dir: 0 }, ring = { left: 0, x: 0, y: 0, z: 0 }, cut = { left: 0, at: V(), yaw: 0 };
  let age = 0;
  const ground = p => { const y = floor(p.x, p.z, p.y); return Number.isFinite(y) ? y : p.y; };
  // Remember how you stood, the moment you left.
  function keep(p, from) {
    if (!you.bones) return;
    const dx = (from?.x ?? p.x) - p.x, dz = (from?.z ?? p.z) - p.z;
    LIMBS.forEach(([m, n], i) => { you.bones[m].getWorldPosition(figure.at[i][0]); you.bones[n].getWorldPosition(figure.at[i][1]); for (const v of figure.at[i]) { v.x += dx; v.z += dz; } });
    you.bones.head.getWorldPosition(figure.top); figure.top.x += dx; figure.top.z += dz;
    figure.foot.x = p.x + dx; figure.foot.y = p.y; figure.foot.z = p.z + dz; figure.seen = true;
  }
  function cue(e, F, low, reduced) {
    const p = F.player;
    if (e.type === 'dodge' && e.to === p) {
      keep(p, F.hero.left); trace.dir = e.yaw ?? p.yaw;
      const y = ground(figure.foot);
      for (let i = 0; i < (low || reduced ? 2 : 5); i++) ink.speck(a.set(figure.foot.x + (random() - .5) * .3, y + .06, figure.foot.z + (random() - .5) * .3), b.set(-sin(trace.dir) * (1 + random() * 1.6), .5 + random() * .7, -cos(trace.dir) * (1 + random() * 1.6)), DUST, .3, .09, 3);
    } else if (e.type === 'perfect') { if (figure.seen) trace.left = LASTS.trace; }
    else if (e.type === 'spent') { const y = ground(p); for (let i = 0; i < 2; i++) ink.speck(a.set(p.x, y + .05, p.z), b.set((i - .5) * 1.8, .35, 0), 0x9aa3ad, .2, .07, 2); }
    else if (e.type === 'hit' && e.answer && e.to) { cut.left = LASTS.answer; cut.at.set(e.to.x, 0, e.to.z); cut.yaw = Math.atan2(e.to.x - p.x, e.to.z - p.z); }
  }
  const clear = p => { ring.left = LASTS.clear; ring.x = p.x; ring.y = p.y; ring.z = p.z; };

  function shade(low, reduced) { // you, as you stood: dark edge, pale heart, and it leans away with the wind of you
    const k = trace.left / LASTS.trace, u = 1 - k, o = min(1, k * 1.7), n = low || reduced ? FEW : LIMBS.length, drift = reduced ? 0 : .3 * u * u;
    const dx = sin(trace.dir) * drift, dz = cos(trace.dir) * drift;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
      const [p, q] = figure.at[i], w = LIMBS[i][2] * (1 - .55 * u);
      a.copy(p); b.copy(q); a.x += dx; a.z += dz; b.x += dx; b.z += dz;
      ink.stroke(a, b, pass ? w * .62 : w * 1.35, pass ? PALE : BLUE, pass ? .74 * o : .5 * o, i > 1 ? .7 : .8);
    }
    head.copy(figure.top); head.x += dx; head.z += dz; head.y += .1;
    a.copy(head); a.y -= .1; b.copy(head); b.y += .13 * (1 - .4 * u); ink.stroke(a, b, .27 * (1 - .4 * u), BLUE, .5 * o, .75); ink.stroke(a, b, .17 * (1 - .4 * u), PALE, .72 * o, .75);
    // One stroke of the brush over the ground, from where you stood to where you went.
    const y = figure.foot.y + .07; a.set(figure.foot.x, y, figure.foot.z); b.set(a.x + sin(trace.dir) * 1.7 * min(1, u * 3), y, a.z + cos(trace.dir) * 1.7 * min(1, u * 3));
    ink.stroke(a, b, .34 * k, BLUE, .55 * o, .1);
  }
  // While you may strike back your weapon is lit. Full when the animal is done; weaker while its string goes on.
  function lit(F, m, low) {
    const H = F.hero; if (!(H.answer > 0) || F.result) return;
    const on = F.enemies.some(e => e.hp > 0 && e.cue?.marks?.some(s => !s.started)), k = min(1, H.answer / .35) * (on ? .5 : 1), beat = .82 + .18 * sin(age * 19);
    if (m && m.userData.length) {
      m.updateWorldMatrix(true, false); const top = m.userData.length;
      a.set(0, top < .3 ? -.12 : .12, 0).applyMatrix4(m.matrixWorld); b.set(0, top * 1.03, 0).applyMatrix4(m.matrixWorld);
      ink.stroke(a, b, .2 * beat, BLUE, .5 * k, .35); ink.stroke(a, b, .085, PALE, .9 * k, .3);
      if (!low) { c.lerpVectors(a, b, (age * 2.6) % 1); d.set(0, .9, 0); if (random() < .4) ink.speck(c, d, PALE, .22, .06, 0); }
    } else if (you.bones) { you.bones.hand_r.getWorldPosition(a); ink.loop(a, 0, .24, .1, PALE, .9 * k, age * 8, 4.6, .08); }
  }
  function strike(k, low, reduced) { // the answer lands: two crossing strokes through the animal, the second a breath later
    const y = cut.y, r = reduced ? .8 : 1.15, u = 1 - k;
    for (let i = 0; i < (low ? 1 : 2); i++) {
      const s = i ? -1 : 1, on = min(1, max(0, u * 6 - i * .7)), l = r * on, w = .19 * k * (i ? .7 : 1); if (!on) continue;
      c.set(cos(cut.yaw) * s, .62, -sin(cut.yaw) * s).normalize();
      a.set(cut.at.x, y, cut.at.z).addScaledVector(c, -l); b.set(cut.at.x, y, cut.at.z); d.copy(b).addScaledVector(c, l);
      ink.stroke(b, a, w * 1.7, GOLD, .8 * k, .02); ink.stroke(b, d, w * 1.7, GOLD, .8 * k, .02);
      ink.stroke(b, a, w * .7, WARM, k, .02); ink.stroke(b, d, w * .7, WARM, k, .02);
    }
  }
  function draw(F, dt, { low, reduced, weapon, height }) {
    age += dt;
    if (trace.left > 0) { shade(low, reduced); trace.left -= dt; }
    if (ring.left > 0) { const k = ring.left / LASTS.clear, u = 1 - k; ink.loop(ring, ground(ring) - ring.y + .07, .45 + .5 * u, .07 * k + .01, PALE, .62 * k, trace.dir - 1.1, 2.2); ring.left -= dt; }
    if (cut.left > 0) { cut.y ??= height; strike(cut.left / LASTS.answer, low, reduced); cut.left -= dt; }
    lit(F, weapon, low);
  }
  function reset() { trace.left = ring.left = cut.left = 0; figure.seen = false; }
  return { cue, clear, draw, reset, aim(y) { cut.y = y; } };
}
