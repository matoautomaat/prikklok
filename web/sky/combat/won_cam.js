// The lens after you have beaten a giant. The fight lets go of everything at once (integration.js, leave), but the giant still lies there until the service has
// counted it: the ordinary lens came in to half the distance, and upright its body then filled the whole picture with you behind it. So the lens of the fight stays
// as it was, you and the giant both in the picture, until it has gone. You can walk and do as you like; turn the view yourself or walk away, and it is yours at once.
const { sin, cos, atan2, hypot, max, min } = Math, turn = a => atan2(sin(a), cos(a));
export const WON = { walk: 3, jump: 6, seen: .06, rest: .35, turn: 1.7, most: 24 }; // walk: so far you go before it is the ordinary lens again; jump: you were carried off: no gliding; rest: seconds after it has gone; most: and never longer than this
// lens: giantLens(); view: what cam.view gets; balls: B => its body as balls
export function createWonCam({ cam, C, me, lens, view, balls }) {
  let B = null, back = null, to = null, x = 0, z = 0, gone = 0, t = 0;
  const stop = (soft = true) => { if (!B) return; B = null; lens.won = false; lens.reset(); if (!soft) return; if (back != null) cam.pitch = back; cam.glide(1.1); };
  return {
    get on() { return !!B; }, get view() { return B ? view : null; }, stop,
    // it stays where you saw it fall: in the fight it is drawn a step away from you, and it used to jump back over you
    // pitch: how the lens looks down now; before: how it did before the fight
    begin(body, pitch, before) { const R = body?.root; if (!R?.visible || !body.body) return false; B = body; back = before; cam.pitch = pitch; body.place(R.position.x, R.position.y, R.position.z, R.rotation.y); x = me.x; z = me.z; gone = t = 0; to = null; lens.won = true; return true; },
    step(dt, L) {
      if (!B || !(dt > 0)) return; t += dt; const far = hypot(me.x - x, me.z - z);
      if (far > WON.jump) return stop(false); if (L.lookX || L.lookY || far > WON.walk || t > WON.most) return stop();
      const here = B.body && B.root.visible && B.root.parent !== null && B.veil > WON.seen, R = B.root.position; if (!here && (gone += dt) > WON.rest) { if (to !== null && lens.open(C, me, to) > .8) cam.yaw = to; /* the lens went round by itself to have you both in the picture, and goes back behind you: in the quarry it was left standing behind a bare tree. Not with a rock at your back: there it came so close that you saw only your helmet */ return stop(); } if (!here) return;
      gone = 0; const body = balls(B), n = body.length; if (!n) return; let ax = 0, az = 0, top = 0; for (const b of body) { ax += b.x / n; az += b.z / n; top = max(top, b.y + b.r - R.y); }
      const line = atan2(ax - me.x, az - me.z), d = hypot(ax - me.x, az - me.z); to = line; lens.round(view, dt, C, me, line, d, false, body, d);
      cam.yaw = turn(cam.yaw + max(-WON.turn, min(WON.turn, turn((lens.line ?? line) + lens.side - cam.yaw) * 4)) * dt); lens.aim(view, dt, d, top, false, me); view.through = !!C.under;
    },
  };
}
