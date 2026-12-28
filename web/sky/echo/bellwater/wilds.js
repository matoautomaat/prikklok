// WOLKENTUIN, the lands: a big one that sits somewhere in Bellwater Reach until you come. The same promises to combat/lair.js as the stag keeps
// (echo/bellwater.js), for as many as there are. The body is fetched when you are not far, and given back when you are gone.
//   createWild(X, { id, g (its line in C.guards), rest: what it does alone (none: it sleeps, combat/entrance_lands.js), make(B), away: seconds until it is there again, notice(play, at), won(r), hold(): true = it stays away for now })
//   -> { lair, update(dt, other: another one fights), get body, dispose }     part: what make gives: { update, reset, dispose }
import { afar, restful } from '../cells.js';
import { AGAIN } from '../../combat/lair.js';
import { restOf } from '../../combat/giant_rest.js'; // what is left of its time since you beat it, also after opening the page again
import { repose } from '../../combat/entrance_lands.js'; // ENTRANCE: how it sleeps
const { sin, cos, hypot, atan2, min, max, abs } = Math;
export function createWild(X, { id, g, rest, key, make, away: AWAY = AGAIN, notice, won, hold = () => false, absent = () => false /* VESPER: it is beaten and stays away until you ask for the fight again */, needed = () => false /* a quest asks for this fight now: then a win from before keeps it away from nobody */ }) {
  const { w, p, store } = X, me = X.me, crowd = () => X.crowd?.() || X.beasts || null, clock = () => performance.now() / 1000;
  let S = null, T = 0, gone = false, fighting = false, lent = false, back = restOf(id, store?.now?.() ?? Date.now()), counted = true, state = 'rest', call = { at: -1e9, ok: false, on: false };
  const away = () => back > T && !(counted && needed());
  const calm = () => { state = 'rest'; if (!S) return; S.stop(); S.glow(0).walk(0); S.place(g.x, g.y, g.z, g.yaw); S[key]?.reset(); };
  let plain = null; const drop = () => { if (!S) return; plain?.(); plain = null; S[key]?.dispose(); S.root.removeFromParent(); crowd()?.free?.(S); S = null; };
  const lair = {
    lend(on) { lent = !!on; }, lent: () => (S?.body && lent && !fighting && !gone && (away() || S.in >= 1 || absent()) ? S : null), /* TOGETHER: the one that a friend fights, to join in with */ body: () => (S?.body && !lent && !hold() && !away() && !gone && S.in >= 1 && (fighting || !absent()) ? S : null), awake: () => !fighting && !hold() && !!S?.body && !away() && !absent(), free: () => !fighting && counted && needed(),
    heard() { const n = clock(); if (call.ok && n - call.at < 1500 || call.on || n - call.at < 4) return call.ok; call.at = n; call.on = true; Promise.resolve(store?.do?.('lair', { id })).then(() => { call.ok = true; }, () => { call.ok = false; }).finally(() => { call.on = false; }); return call.ok; },
    forget() { call.at = -1e9; call.ok = false; }, // the service remembers one lair at a time: another one was asked for
    notice() { if (!S) return; state = 'alert'; S.do('alert'); S.mood('keen').glow(.3); notice?.(); }, calm,
    take() { fighting = true; lent = false; S.in = 1; S.fade(1); S.root.visible = true; S.stop(); return S; }, back() { fighting = false; if (!gone) { S?.fade(1); calm(); } },
    won(r) { fighting = false; back = T + (r ? AWAY : 60); counted = !!r; /* a win that is not counted yet: soon */ if (gone) return; calm(); if (S) { S.fade(0); S.in = 0; } won?.(r); },
  };
  return {
    lair, get body() { return S; }, get away() { return back > T; }, /* beaten, and not back yet (echo/arrival.js) */ get fighting() { return fighting; },
    update(dt) {
      T += dt; const d = hypot(me.x - g.x, me.z - g.z), K = crowd();
      if (!S && K && d < 52 && (!away() && !hold() || lent)) { S = K.make(id, 1, {}); S.place(g.x, g.y, g.z, g.yaw); S[key] = make(S); w.scene.add(S.root); S.fade(0); S.in = 0; state = 'rest'; }
      if (!S) return; if (!fighting) S[key].update(dt); if (fighting) return;
      if (d > 70 && !lent) return drop();
      const off = away() || hold() || absent(); S.root.visible = !lent && !off; if (off) { if (S.in && !lent) { S.fade(0); S.in = 0; } return; }
      if (S.body && !plain) plain = afar(S, () => (fighting || lent || state !== 'rest' ? 0 : restful(hypot(me.x - g.x, me.z - g.z), w.tier === 'low')));
      if (S.in < 1 && S.body) { S.in = min(1, S.in + dt * 1.6); S.fade(S.in); }
      if (state === 'rest') { if (S.body && S.what !== (rest || 'repose') && S.what !== 'enter') rest ? S.do(rest) : repose(S, id); d < 20 && rest ? S.lookAt(me.x, me.y + 1.4, me.z) : S.lookAt(null); S.mood('calm'); } // awake: only its eyes go with you
      else { S.lookAt(me.x, me.y + 1.4, me.z); const y = S.root.rotation.y, a = atan2(me.x - g.x, me.z - g.z) - y, q = atan2(sin(a), cos(a)); S.place(g.x, g.y, g.z, y + max(-1.6 * dt, min(1.6 * dt, q))); S.walk(0, abs(q) > .1 ? .5 : 0); }
      if (d < 2.2 && d > .01 && !p.rail && !X.parts?.combat?.on /* nor in a fight with another */ && abs(me.y - g.y) < 4 /* on its own floor: a lord upstairs pushed you aside in the yard below, and the service, which knows no push, saw another fight */) { const k = min(2.2 - d, 6 * dt); p.x += (me.x - g.x) / d * k; p.z += (me.z - g.z) / d * k; } // nobody walks through it
    },
    dispose() { gone = true; drop(); },
  };
}
