// SIVARRE AT HOME: the Mirror Court on Ebbstone Coast while nobody fights there. It practises alone in the water, slowly, and when you come near it turns and greets you with
// its blade: then the fight is yours to begin. The fight itself is combat/ (rt_duel.js for the rules, duel/ for the picture); it borrows the body from here, as at Skerrok's shore.
// Its last scene goes on here when you leave it early (one tap), until it has gone into the floor.
import { AGAIN } from '../../combat/lair.js';
import { restOf } from '../../combat/giant_rest.js';
import { COURT } from '../../places/skerry_court.js';
import { createCourt } from '../../combat/duel/court.js';
import { createDuellist } from '../../combat/duel/body.js';
import { createFar } from '../../combat/duel/far.js';
import { BLOWS, CLIPS, END, ending, POSE } from '../../combat/duel/table.js';
import { createWatchLens } from '../../combat/duel/watch_lens.js';
import { farewell, restore } from '../../combat/duel/farewell.js';
const { min, max, hypot, atan2, sin, cos, PI } = Math, ID = 'sivarre';
// slow cuts, one flowing into the next: [name, its rows of poses, from, to, how slowly]
const PRACTICE = [['calm', [[1.6, POSE.calm]], 0, 4.2, 1], ['p0', BLOWS.tide[0], -.92, .45, .36], ['p1', BLOWS.tide[1], -.5, .45, .36], ['p2', BLOWS.tide[2], -.75, .9, .4], ['guard', [[1.4, POSE.guard]], 0, 2.6, 1], ['pn', BLOWS.needle[0], -.95, .9, .4]];
export function createDuelHome(X) {
  const { C, w, ui, t, store } = X, me = X.me, g = C.guards.find(q => q.id === ID), court = createCourt(w, C), lens = createWatchLens({ me, cam: X.cam, camera: w.camera }), play = (n, o) => (X.sound?.has?.(n) ? X.sound.play(n, o) : null);
  let B = null, making = false, gone = false, T = 0, away = restOf(ID, store?.now?.() ?? Date.now()), fighting = false, lent = false, guest = false /* it stands in the fight of a friend: echo/mates_foes.js moves it */, fallen = false, state = 'practice', step = 0, pt = 0, greet = 0, lies = -1, mine = false, told = false, call = null; const eye = { x: 0, y: 0, z: 0 }, there = () => away <= T;
  const lay = yaw => B.place(g.x, g.y, g.z, yaw ?? B.root.rotation.y);
  function beast(dt) {
    const d = hypot(me.x - COURT.x, me.z - COURT.z); court.update(dt, me);
    if (!B && !making && d < 95) { making = true; createDuellist(w).then(b => { making = false; if (gone) return b.dispose(); B = b; B.court = court; lay(g.yaw + 2.4); w.scene.add(B.root); B.in = 0; B.fade(0); }, e => { making = false; console.warn('sky: no duellist', e?.message || e); }); return; }
    if (!B || fighting) return;
    if (guest) { B.hidden = false; court.reflect(d < 34 && B.root.visible ? [B.rig.meshes.body, B.rig.meshes.blade] : []); return; }
    if (d > 110 && !lent && lies < 0) { B.hidden = true; B.fade(0); return; } B.hidden = false;
    if (lies >= 0) { // beaten: what is left of its last scene
      lies += dt; B.deadT = ending(B.deadT || 0, dt); B.clip('death', B.deadT); B.step(dt, { quick: 1 }); if (!mine) lens.step(B.deadT, null, B.root.position); const k = farewell(B, court, B.deadT, dt); court.reflect(d < 34 ? [B.rig.meshes.body, B.rig.meshes.blade] : []); if (k >= 1) { lies = -1; lens.reset(); B.in = 0; B.fade(0); restore(B); calm(); } return;
    }
    if (lent || !there()) { B.root.visible = false; court.reflect([]); return; }
    if (B.in < 1) { B.in = min(1, B.in + dt * 1.1); B.fade(B.in); } else B.root.visible = true;
    if (d > 60) return; let quick = 0, look = null; const R = B.root.position;
    if (state === 'practice') { const [name, rows, a, b, k] = PRACTICE[step]; pt += dt * k; if (pt > b) { step = (step + 1) % PRACTICE.length; pt = PRACTICE[step][2]; } else if (pt < a) pt = a; B.moves.set(name, rows, pt); quick = 0; if (d < 30 && !told) { told = true; ui.say?.(t('court.near'), { icon: 'breeze', ms: 3000 }); } }
    else { greet += dt; const to = atan2(me.x - R.x, me.z - R.z), y = B.root.rotation.y, q = atan2(sin(to - y), cos(to - y)); lay(y + q * (1 - Math.exp(-dt * 4.5))); B.moves.set('greet', CLIPS.turn, greet); look = eye; }
    eye.x = me.x; eye.y = me.y + 1.3; eye.z = me.z; B.step(dt, { eye: look, quick }); court.reflect(d < 34 ? [B.rig.meshes.body, B.rig.meshes.blade, B.rig.meshes.light, X.you?.away || w.you?.away] : []);
  }
  const calm = () => { state = 'practice'; step = 0; pt = 0; if (B && lies < 0) lay(); };
  const lair = {
    guest() { if (!B || fighting || gone || lies >= 0) return null; const A = createFar(B, court); guest = true; fallen = false; B.hidden = false; B.far = (E, q, who, dt) => { if (q.dead) fallen = true; A.step(E, q, who, dt); if (q.dead) lens.step(B.deadT, who, B.root.position); else lens.reset(); }; B.home = dead => { if (!guest) return; guest = fallen = false; if (!dead) lens.reset(); if (gone || fighting) return; court.cracks.close(); if (dead) away = max(away, T + 60); if (dead && B.deadT > 0 && B.deadT < END.over) { lies = 0; mine = false; return; } /* its scene goes on */ restore(B); B.in = 0; B.fade(0); B.moves.reset(); calm(); }; return B; },
    realtime: null, bowed: () => false, lend(id, on) { lent = !!on; }, lent: () => (B && lent && !fighting && !gone ? B : null), body: () => (B && !lent && there() && lies < 0 && !gone && B.in >= 1 ? B : null), awake: () => !fighting && !fallen && !!B && there() && lies < 0, fresh: () => false,
    heard(id) { call ||= { at: -1e9, ok: false, on: false }; const n = performance.now() / 1000; if (call.ok && n - call.at < 1500 || call.on || n - call.at < 4) return call.ok; call.at = n; call.on = true; Promise.resolve(store?.do?.('lair', { id })).then(() => { call.ok = true; }, () => { call.ok = false; }).finally(() => { call.on = false; }); return call.ok; },
    notice() { if (!B) return; state = 'greet'; greet = .3; court.ripple(g.x, g.z, .8); }, calm,
    take() { lens.reset(); fighting = true; lent = guest = fallen = false; B.in = 1; B.hidden = false; restore(B); B.deadT = 0; B.fade(1); return B; },
    back() { fighting = false; if (!gone && B) { restore(B); B.fade(1); lay(g.yaw); B.moves.reset(); calm(); } },
    won(id, r) { if (fighting) { fighting = false; lies = 0; mine = true; } away = T + (r ? AGAIN : 60); if (gone) return; if (!r) return ui.say(t('court.later'), { icon: 'offline', ms: 3600 }); ui.say(t('court.won', { n: r.core || 0 }), { icon: 'crystal', ms: 4200 }); },
  };
  return { lair, court, get view() { return fighting ? null : lens.view; }, get body() { return B; }, update(dt) { T += dt; beast(dt); }, dispose() { gone = true; court.dispose(); B?.dispose(); B = null; } };
}
