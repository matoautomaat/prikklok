// WOLKENTUIN, the Hundred-Year Night, a part: THE UNINVITED on the round floor at the top of the dream. Owner: the battle session.
//   create(K) -> { start(won, lost), stop(), kneel(), lair, body, update(dt), dispose() }
//   start(won, lost): you stand on PLACES.arena and stepped closer: her entrance (combat/entrance_lands.js) and the fight (combat/rt_uninvited.js) come by themselves, as with every
//       giant that lives outside: combat/lair.js asks `lair`, through echo/haunt.js. won() once when she is beaten; lost() when you lost or left: she mends on, and start may come again
//   kneel(): she kneels on the floor now, also when nobody fought (the page was opened again)
// She does not die: beaten she sinks on her knees and stays there, and the empty chair with her, until you wake up beside Elowen (run.js); what follows is on the lawn (house.js). The page decides nothing: `threadFell` in rules/rose.js turns the step.
import { STEP } from '../rules/rose.js';
import { repose } from '../../combat/entrance_lands.js';
import { createChair } from './boss_chair.js';
import { giantVoice } from '../../combat/giant_voice.js';
const ASKS = ['', 'I am so tired, dear. Would you bring me a chair?', '我好累啊，亲爱的。给我搬把椅子，好吗？']; // no triumph: she grows small and asks
const { sin, cos, hypot, min, max } = Math, ID = 'uninvited', PATIENCE = 14, ROOM = 3, BEHIND = 3.6, soft = k => { k = min(1, max(0, k)); return k * k * (3 - 2 * k); }; // seconds a start may wait for the service; metres between her and the chair
export function create(K) {
  const { X, C, w } = K, me = K.me, store = X.store, g = C.guards.find(q => q.id === ID), crowd = () => X.crowd?.() || X.beasts || X.parts?.beasts || null, clock = () => performance.now() / 1000;
  const chair = createChair(K); let S = null, T = 0, on = false, since = 0, fighting = false, lent = false, gone = false, down = 0, cb = null, call = { at: -1e9, ok: false, on: false }, up = 0, act3 = 0, asks = 0;
  const step = () => K.state().s, rests = () => { down = 0; if (!S) return; S.stop(); S.glow(0).walk(0); S.fade(1); S.place(g.x, g.y, g.z, g.yaw); S.lookAt(null); };
  const over = k => { on = false; const f = cb; cb = null; f?.[k]?.(); };
  const lair = {
    lend(v) { lent = !!v; }, lent: () => (S?.body && lent && !fighting && !gone ? S : null), body: () => (S?.body && on && !lent && !gone ? S : null), awake: () => on && !fighting && !!S?.body,
    heard() { const n = clock(); if (call.ok && n - call.at < 240 || call.on || n - call.at < 4) return call.ok; call.at = n; call.on = true; Promise.resolve(store?.do?.('lair', { id: ID })).then(() => { call.ok = true; }, () => { call.ok = false; }).finally(() => { call.on = false; }); return call.ok; },
    forget() { call.at = -1e9; call.ok = false; }, notice() {}, calm() {},
    take() { fighting = true; lent = false; down = 0; S.fade(1); S.root.visible = true; S.stop(); return S; },
    back() { fighting = false; if (gone) return; rests(); over('lost'); },
    won() { if (gone || !fighting) return; fighting = false; kneel(); asks = .8; over('won'); }, // she stays where she fell
  };
  function kneel() { down = T || .001; if (!S) return; S.walk(0).glow(0).lookAt(null); S.do('kneel'); S.time = 3.55; S.mood('closed'); }
  function make() {
    const B = crowd(); if (S || !B) return; S = B.make(ID, 1, {}); S.root.visible = true; w.scene.add(S.root); S.place(g.x, g.y, g.z, g.yaw); S.fade(1);
  }
  const R = {
    lair, chair, get body() { return S; }, get fighting() { return fighting; },
    start(won, lost) { cb = { won, lost }; on = true; since = T; lair.forget(); },
    stop() { on = false; cb = null; }, kneel() { if (S?.body && !down && !fighting && !lent) kneel(); },
    update(dt) {
      if (gone) return; T += dt; const s = step(), here = hypot(me.x - g.x, me.z - g.z) < 90; if (s === STEP.boss || s === STEP.chair || lent) make();
      if (on && !fighting) { if (s === STEP.chair) over('won'); /* it counted already */ else if (T - since > PATIENCE) { X.ui?.say?.(X.t?.('say.offline'), { icon: 'offline' }); over('lost'); } }
      if (!S) return;
      if (asks > 0 && (asks -= dt) <= 0) giantVoice(X.audio).under(ASKS, globalThis.document?.querySelector?.('.sky')?.lang === 'zh', 4);
      const F = X.parts?.combat?.tale?.F, she = fighting && F?.primary?.boss === ID ? F.primary : null; S.root.visible = here && !lent;
      if (fighting) { act3 = she && she.phase === 3 || act3 && she; } else act3 = 0;
      const P = S.root.position, close = hypot(P.x - chair.at.x, P.z - chair.at.z) < ROOM, want = down ? !close : act3 && !(close && she?.cue?.id !== 'unravel') || s === STEP.chair ? 1 : 0; if (up <= 0) { const y = S.root.rotation.y, aside = down && hypot(P.x - g.x, P.z - g.z) < ROOM; chair.at.x = aside ? P.x - sin(y) * BEHIND : g.x; chair.at.z = aside ? P.z - cos(y) * BEHIND : g.z; } /* never through her: it goes down when she walks there, and comes up behind her when she kneels there */ up += max(-dt, min(dt / 1.6, want - up)); chair.show(here ? soft(up) : 0); chair.update(dt); // the empty chair comes up out of the floor in the third act, and stays
      if (fighting || lent || !S.body) return;
      if (s === STEP.chair && !down) { S.place(g.x, g.y, g.z + 3.4, 0); kneel(); }  // you come back to her later
      if (down && s === STEP.boss && T - down > 8) rests(); // the service did not count it: she mends on
      if (!down && S.what !== 'repose' && S.what !== 'enter') repose(S, ID);
    },
    dispose() { gone = true; chair.dispose(); if (S) { S.root.removeFromParent(); crowd()?.free?.(S); S = null; } },
  };
  return R;
}
