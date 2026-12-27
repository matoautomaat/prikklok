// WOLKENTUIN, the snow quest: the princess of the ice in your arms (../carry.js), on the way home, by the sea and in her palace. Set down on the way she walks
// on with you. At home she stands beside you for a moment and then walks back to her place by herself (home_walk.js). Nothing is asked of the service.
//   const A = createArms(K, f, { ready, lift, home, talks })     f: her part of the conductor (run.js)     ready() may you now    lift() somebody has her now    home() her place { x, y, z, yaw }
//   A.free -> for carry.js, or null     f.arms  she lies in your arms     A.on  she stands or walks after it     A.going     A.update(dt, still)     A.stay()     A.fades(dt) her ice is gone: true while she says goodbye     A.stop()
import { createHomeWalk, FAR, WAY } from './home_walk.js';
export const LINGER = 9, NEAR = 3, STUCK = 5; // seconds she stays beside you, or until you are so many metres away; seconds before she gives up a way
const { hypot, max, min } = Math;
export function createArms(K, f, { ready, lift, home, talks = () => false }) {
  const { me } = K, q = { id: 'ice', kind: 'snow', a: null, B: null, name: '', still: false, hold }; let S = null, bye = 1;
  const far = () => { const o = f.B.root.position; return hypot(o.x - me.x, o.z - me.z); };
  function hold(on) {
    if (on) { if (f.arms || !A.free) return false; if (f.mode === 'follow') { if (!f.follow.lift(true)) return false; f.held = false; } else { A.stop(); lift(); f.B.fade(1); } return f.arms = true; }
    if (!f.arms) return false; f.arms = false; const P = f.B.P; f.B.place(P.x, P.y, P.z, P.yaw); if (f.mode === 'follow') f.follow.lift(false); else A.stay(); return true;
  }
  const A = {
    get on() { return !!S; }, get going() { return !!S?.H; },
    get free() { const P = f.B?.P; if (!P?.on || f.arms || f.bye || !['follow', 'home', 'palace'].includes(f.mode) || f.mode === 'follow' && !f.follow.can || S?.out || !ready()) return null; q.a = P; q.B = f.B; q.name = K.t(f.mode === 'palace' ? 'name' : 'girl_name'); q.still = f.mode === 'follow'; return q; },
    update(dt, still) {
      if (!S || f.arms) return; if (!f.B || f.mode !== S.mode) return A.stop(); const to = home(); if (!to) return; S.t += dt;
      if (S.out) { S.k = max(0, S.k - dt * 2.5); f.B.fade(S.k); if (S.k) return; A.stop(); f.B.place(to.x, to.y, to.z, to.yaw || 0); f.B.P.born = true; f.B.fade(1); return; } // not in sight, or she cannot go on
      if (far() > FAR || S.H?.b.stuck > STUCK) { S.H?.dispose(); S.H = null; S.out = true; return; } if (still) return;
      if (S.H) { if (S.H.update(dt, talks() && far() < NEAR)) A.stop(); else f.B.lookAt(null); } else { f.B.lookAt(me.x, me.y + 1.4, me.z); if (!talks() && (far() > NEAR || S.t > LINGER)) S.H = createHomeWalk(K, f.B, to, S.mode === 'palace' ? WAY : []); }
    },
    fades(dt) { // never out of your arms: she goes when you have set her down
      if (f.arms) { bye = 1; return true; } if (!S || !f.B) { bye = 1; return false; } S.H?.dispose(); S.H = null; const o = f.B.root.position, was = bye; bye = max(0, bye - min(dt, .1) / 1.6); f.B.lookAt(me.x, me.y + 1.4, me.z); f.B.fade(min(1, bye * 1.6)); if (Math.floor(was * 7) !== Math.floor(bye * 7)) K.w?.fx?.burst?.('glow', o.x, o.y + 1.4 - bye, o.z, { n: 5, scale: .8 }); if (bye > 0) return true; bye = 1; A.stop(); return false;
    },
    stay() { if (!f.B) return; const o = f.B.root.position; f.B.place(o.x, o.y, o.z, f.B.yaw); S = { t: 0, k: 1, mode: f.mode, H: null, out: false }; }, // she stands here, and goes to her place in a while
    stop() { S?.H?.dispose(); S = null; },
  }; return A;
}
