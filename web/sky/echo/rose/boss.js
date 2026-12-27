// WOLKENTUIN, the Hundred-Year Night, a part: THE UNINVITED on the round floor at the top of the dream. Owner: the battle session.
//   create(K) -> { start(won, lost), stop(), sit(), knees, lair, update(dt), dispose(), body, chair }
//   start(won, lost): you stand on PLACES.arena and stepped closer: her entrance (combat/entrance_lands.js) and the fight (combat/rt_uninvited.js) come by themselves, as with every
//       giant that lives outside: combat/lair.js asks `lair`, through echo/haunt.js. won() once when she is beaten; lost() when you lost or left: she mends on, and start may come again
//   sit(): the choice. The empty chair goes to her and she sits down on it. -> a promise, about seven seconds
// She does not die: beaten she sinks on her knees and stays there, also when you come back later, until sit(). The page decides nothing: `threadFell` in rules/rose.js turns the step.
import { STEP } from '../rules/rose.js';
import { repose } from '../../combat/entrance_lands.js';
import { createChair } from './chair.js';
const { sin, cos, hypot, atan2, min, max } = Math, ID = 'uninvited', PATIENCE = 14, BEHIND = .175, soft = k => { k = min(1, max(0, k)); return k * k * (3 - 2 * k); }; // seconds a start may wait for the service; how far her hips go back when she sits, in heights
export function create(K) {
  const { X, C, w } = K, me = K.me, store = X.store, g = C.guards.find(q => q.id === ID), crowd = () => X.crowd?.() || X.beasts || X.parts?.beasts || null, clock = () => performance.now() / 1000;
  const chair = createChair(K); let S = null, T = 0, on = false, since = 0, fighting = false, lent = false, gone = false, down = 0, seated = null, cb = null, call = { at: -1e9, ok: false, on: false }, up = 0, act3 = 0;
  const step = () => K.state().s, rests = () => { down = 0; if (!S) return; S.stop(); S.glow(0).walk(0); S.fade(1); S.place(g.x, g.y, g.z, g.yaw); S.lookAt(null); };
  const over = k => { on = false; const f = cb; cb = null; f?.[k]?.(); };
  const lair = {
    lend(v) { lent = !!v; }, lent: () => (S?.body && lent && !fighting && !gone ? S : null), body: () => (S?.body && on && !lent && !gone ? S : null), awake: () => on && !fighting && !!S?.body,
    heard() { const n = clock(); if (call.ok && n - call.at < 240 || call.on || n - call.at < 4) return call.ok; call.at = n; call.on = true; Promise.resolve(store?.do?.('lair', { id: ID })).then(() => { call.ok = true; }, () => { call.ok = false; }).finally(() => { call.on = false; }); return call.ok; },
    forget() { call.at = -1e9; call.ok = false; }, notice() {}, calm() {},
    take() { fighting = true; lent = false; down = 0; S.fade(1); S.root.visible = true; S.stop(); return S; },
    back() { fighting = false; if (gone) return; rests(); over('lost'); },
    won() { if (gone || !fighting) return; fighting = false; kneel(); over('won'); }, // she stays where she fell
  };
  function kneel() { down = T || .001; if (!S) return; S.walk(0).glow(0).lookAt(null); S.do('kneel'); S.time = 3.55; S.mood('closed'); }
  function make() {
    const B = crowd(); if (S || !B) return; S = B.make(ID, 1, {}); S.root.visible = true; w.scene.add(S.root); S.place(g.x, g.y, g.z, g.yaw); S.fade(1);
  }
  const R = {
    lair, chair, get body() { return S; }, get fighting() { return fighting; }, get knees() { const q = S?.root.position; return q && down ? { x: q.x, y: g.y, z: q.z } : null; }, // where she kneels: the button for the chair is there
    start(won, lost) { cb = { won, lost }; on = true; since = T; lair.forget(); },
    stop() { on = false; cb = null; },
    // The chair stands up behind her; she gets up from her knees, looks round, and sits
    sit() {
      if (seated) return seated.done; if (!S?.body) return Promise.resolve(); let end; const h = S.h, yaw = S.root.rotation.y, P = S.root.position, to = { x: P.x - sin(yaw) * h * BEHIND, z: P.z - cos(yaw) * h * BEHIND };
      seated = { t: 0, from: { x: chair.at.x, z: chair.at.z, yaw: chair.at.yaw }, to: { ...to, yaw }, go: min(2.6, 1 + hypot(chair.at.x - to.x, chair.at.z - to.z) / 6), end: () => end() }; seated.done = new Promise(r => { end = r; }); return seated.done;
    },
    update(dt) {
      if (gone) return; T += dt; const s = step(), here = hypot(me.x - g.x, me.z - g.z) < 90; if (s === STEP.boss || s === STEP.chair || lent) make(); if (!S) return;
      const F = X.parts?.combat?.tale?.F, she = fighting && F?.primary?.boss === ID ? F.primary : null; S.root.visible = here && !lent;
      if (fighting) { act3 = she && she.phase === 3 || act3 && she; } else act3 = 0;
      const want = act3 || down || seated || s === STEP.chair ? 1 : 0; up += max(-dt, min(dt / 1.6, want - up)); chair.show(here ? soft(up) : 0); chair.update(dt); // the empty chair comes up out of the floor in the third act, and stays
      if (seated) {
        const q = seated, k = soft(q.t / q.go), was = q.t; q.t += dt; let turn = q.to.yaw - q.from.yaw; turn = atan2(sin(turn), cos(turn)); chair.place(q.from.x + (q.to.x - q.from.x) * k, q.from.z + (q.to.z - q.from.z) * k, q.from.yaw + turn * k, .5 * sin(k * Math.PI));
        if (was < q.go && q.t >= q.go) { S.do('chair'); S.mood('calm'); } if (was < q.go + 5.2 && q.t >= q.go + 5.2) q.end(); return;
      }
      if (fighting || lent || !S.body) return;
      if (on && T - since > PATIENCE) { K.X.ui?.say?.(X.t('say.offline'), { icon: 'offline' }); over('lost'); }
      if (s === STEP.chair && !down) { S.place(g.x, g.y, g.z + 3.4, 0); kneel(); }  // you come back to her later
      if (down && s === STEP.boss && T - down > 8) rests(); // the service did not count it: she mends on
      if (!down && S.what !== 'repose' && S.what !== 'enter') repose(S, ID);
    },
    dispose() { gone = true; chair.dispose(); if (S) { S.root.removeFromParent(); crowd()?.free?.(S); S = null; } seated?.end(); },
  };
  return R;
}
