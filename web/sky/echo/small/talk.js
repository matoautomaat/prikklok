// WOLKENTUIN, small talk: everybody you meet has something to say. Now and then, with long pauses, one cloud appears over somebody close to you: a question about your day, the shift, what you ate.
// You may answer with one of two small buttons, or simply walk on. Who has no words of their own also gets a Talk button (main.js). One cloud at a time, never in a fight, a film, or while somebody else speaks.
//   const M = createSmall(X + { quiet, others, land })     M.update(dt)     M.near for the button     M.did('fished')     nothing is stored, nothing is sent
import { createTalk } from '../tales/talk.js';
import { everybody, speaker } from './who.js';
import { createWords } from './what.js';
export const FIRST = 25, PAUSE = [70, 130], NEAR = 5.5, HAND = 2.5, STAY = 14; // seconds to the first cloud, seconds between two, metres for a cloud, metres for the button, seconds an unanswered question stays
const { hypot, abs } = Math;
export function createSmall({ ui, t, w, me, p, C, parts, sky, land = '', quiet = () => false, team = () => true, rand = Math.random }) {
  const K = createTalk({ ui, t, w, me }), W = createWords({ rand }); let wait = FIRST, tick = 0, near = null, on = null, open = 0, closed = false, turn = 0, was = 0;
  const words = q => W.now({ hour: sky?.()?.hour, weather: sky?.()?.weather, land, area: C?.areaAt?.(me.x, me.z)?.key || '', team: team() }, q.kid ? 'kid' : q.tags);
  const pause = () => { wait = PAUSE[0] + (PAUSE[1] - PAUSE[0]) * rand(); };
  const others = () => !!(parts.guest?.talk?.on || parts.guest?.talk?.asks || parts.snow?.asks || parts.rose?.asks || parts.camp?.says || parts.tales?.talks || parts.resto?.sands?.crowd?.says || parts.resto?.keep?.hall?.scene || parts.carry?.lifts?.talks);
  async function speak(q, asked) {
    if (on || closed || quiet()) return false; const row = W.pick(words(q)); if (!row) return false; const mine = ++turn, who = speaker(q), live = () => !closed && mine === turn; on = q; open = asked ? 40 : STAY; near = null;
    if (q.kind === 'folk') { if (!q.sits && !q.show) q.a.play?.(asked ? 'nod' : 'wave', { once: true }); q.a.look?.(me.x, me.y + 1.45, me.z); } else if (q.Q && 'heed' in q.Q) q.Q.heed = 5;
    const a = await K.ask(who, row[1], [row[2], row[3]]); if (!live()) return false; open = 0;
    if (a !== null) { if (q.kind === 'folk' && !q.sits && !q.show) q.a.play?.('nod', { once: true }); await K.say(who, row[a ? 4 : 5]); } else if (asked && hypot(q.x - me.x, q.z - me.z) < 12 && !quiet()) await K.say(who, W.bye(), 2);
    if (live()) { on = null; pause(); } return true;
  }
  function stop() { if (!on) return; turn++; on = null; open = 0; K.stop(); pause(); }
  function deeds() { // what you did a moment ago, for who wants to hear it
    if (parts.combat?.on) W.did('fought'); if (parts.ride?.on) W.did('rode'); if (p.glide) W.did('flew'); if (p.dive || p.dived) W.did('swam'); if (p.climb > 0) W.did('climbed'); if (parts.carry?.on) W.did('carried');
    const b = parts.resto?.busy; if (typeof b === 'string' && /fish/.test(b)) W.did('fished'); if (parts.resto?.part?.('acts')?.has) W.did('cooked');
  }
  W.did('new'); // you only just came here
  return {
    K, W, speak, stop, did: k => W.did(k), get near() { return on ? null : near; }, get on() { return on; }, get wait() { return wait; }, set wait(v) { wait = v; },
    update(dt) {
      if (closed) return; W.tick(dt); K.update(dt); const no = quiet(); if (no) { stop(); near = null; }
      if (on && open > 0 && (open -= dt) <= 0) K.stop(); // nobody answers: the cloud goes by itself
      if ((tick -= dt) > 0) { if (!no && !on) wait -= dt; return; } tick = 0.3; deeds(); if (no) return; if (!on) wait -= dt;
      const busy = on || others(); near = null; if (busy) { if (!on && wait < 8) wait = 8; return; }
      let b = null, c = null, db = HAND, dc = NEAR; for (const q of everybody(parts)) { const d = hypot(q.x - me.x, q.z - me.z); if (abs(q.y - me.y) > 1.8 || d > NEAR || q.a.taken) continue; if (!q.own && d < db) { db = d; b = q; } if (!q.quest && d < dc && q.key !== was) { dc = d; c = q; } }
      if (b) { const q = b; near = { id: q.key, d: db, x: q.x, y: q.y + 1.2, z: q.z, icon: 'person', label: t('tl.talk'), q, use: () => { speak(q, true); } }; }
      if (c && wait <= 0 && p.ground && hypot(p.vx, p.vz) < 4.5) { was = c.key; speak(c, false); }
    },
    dispose() { closed = true; turn++; K.dispose(); on = near = null; },
  };
}
